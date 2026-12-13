-- A poll forgets the answers of players taken out of the squad (Ethan, 13 December 2026: "it says full when not, I
-- deleted a player who had responded"). Removing a player deletes their `players` row but leaves their answer in
-- `fixture_votes`. The app already ignored it (the poll said 8 of 9 outfield), but the server still counted it, so
-- vote_fixture answered 'full' with a spot free, a removed keeper's answer said 'Someone is already down as keeper',
-- and a removed player on the waitlist could be moved up into a spot. Now only answers from players still in the
-- squad count anywhere. Their rows are left alone (pids are never reused, so they can't come back to life), and
-- removing a player fills any spot they held from the waitlist straight away.

-- an answer counts only while its player is still in the team's squad
create or replace function private.fixture_vote_live(p_team uuid, p_pid integer) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.players p where p.team_id = p_team and p.pid = p_pid);
$$;
revoke all on function private.fixture_vote_live(uuid, integer) from public, anon, authenticated;

create or replace function private.fixture_fill(p_fixture uuid) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare f public.fixtures; v_free integer;
begin
  select * into f from public.fixtures where id = p_fixture;
  if not found or f.status <> 'open' then return; end if;
  v_free := f.max_outfield - (select count(*) from public.fixture_votes v where v.fixture_id = f.id and v.choice = 'in'
    and private.fixture_vote_live(f.team_id, v.pid));
  if v_free <= 0 then return; end if;
  update public.fixture_votes v set choice = 'in', voted_at = clock_timestamp(), moved_at = now(), told_at = null
    where v.fixture_id = f.id and v.pid in (
      select w.pid from public.fixture_votes w where w.fixture_id = f.id and w.choice = 'wait'
        and private.fixture_vote_live(f.team_id, w.pid) order by w.voted_at, w.pid limit v_free);
end $$;
revoke all on function private.fixture_fill(uuid) from public, anon, authenticated;

create or replace function public.vote_fixture(p_fixture uuid, p_choice text, p_pid integer default null) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare uid uuid := auth.uid(); f public.fixtures; v_pid integer; v_choice text := p_choice; v_old text;
begin
  if uid is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if v_choice is null or v_choice not in ('gk', 'in', 'no', 'wait') then return 'invalid'; end if;
  select * into f from public.fixtures where id = p_fixture for update;
  if not found then return 'missing'; end if;
  if f.status <> 'open' then return 'closed'; end if;
  if p_pid is not null and private.is_organiser(f.team_id) then
    select pid into v_pid from public.players where team_id = f.team_id and pid = p_pid;
  else
    select pid into v_pid from public.players where team_id = f.team_id and user_id = uid;
  end if;
  if v_pid is null then return 'not_player'; end if;
  select choice into v_old from public.fixture_votes where fixture_id = f.id and pid = v_pid;
  if v_choice = 'gk' and exists (select 1 from public.fixture_votes v where v.fixture_id = f.id and v.choice = 'gk' and v.pid <> v_pid
    and private.fixture_vote_live(f.team_id, v.pid)) then return 'gk_taken'; end if;
  if v_choice in ('in', 'wait') and (select count(*) from public.fixture_votes v where v.fixture_id = f.id and v.choice = 'in' and v.pid <> v_pid
      and private.fixture_vote_live(f.team_id, v.pid)) < f.max_outfield
    -- a spot is free: but someone already waiting has first claim on it, so a newcomer joins the end of the waitlist
    and (v_old in ('in', 'wait') or not exists (select 1 from public.fixture_votes v where v.fixture_id = f.id and v.choice = 'wait' and v.pid <> v_pid
      and private.fixture_vote_live(f.team_id, v.pid))) then
    v_choice := 'in';
  elsif v_choice = 'in' then return 'full';
  elsif v_choice = 'wait' and v_old = 'in' then return 'ok'; -- already in: stays in
  end if;
  insert into public.fixture_votes (fixture_id, pid, choice) values (f.id, v_pid, v_choice)
    on conflict (fixture_id, pid) do update set choice = excluded.choice, moved_at = null,
      voted_at = case when public.fixture_votes.choice = excluded.choice then public.fixture_votes.voted_at else now() end;
  return case when v_choice = 'wait' then 'waiting' else 'ok' end;
end $$;
revoke all on function public.vote_fixture(uuid, text, integer) from public, anon, authenticated;
grant execute on function public.vote_fixture(uuid, text, integer) to authenticated;

-- taking a player out of the squad frees whatever spot they held in the team's open polls
create or replace function private.players_gone_fill() returns trigger
language plpgsql volatile security definer set search_path = '' as $$
declare r record;
begin
  for r in select f.id from public.fixtures f where f.team_id = old.team_id and f.status = 'open' loop
    perform private.fixture_fill(r.id);
  end loop;
  return null;
end $$;
revoke all on function private.players_gone_fill() from public, anon, authenticated;

create or replace trigger players_gone_fill after delete on public.players
  for each row execute function private.players_gone_fill();
