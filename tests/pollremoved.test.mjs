// A player taken out of the squad stops counting in the team's polls (0055; Ethan, 13 December 2026: "it says full when
// not, I deleted a player who had responded"). The app showed 8 of 9 outfield, but the server still counted the removed
// player's "I'm in", so the next "I'm in" was told the outfield spots were all taken.
import { suite } from './lib.mjs';
import { database } from './pg.mjs';
const { eq, done } = suite('database: polls forget removed players');
const d = await database();
const ethan = await d.user('ethan@example.com'), jake = await d.user('jake@example.com'), josh = await d.user('josh@example.com'), reece = await d.user('reece@example.com'), sam = await d.user('sam@example.com');
const sop = await d.rpc(ethan, 'create_team', { p_name: 'Sons of Pitches FC', p_short: 'SOP FC', p_color: '#1f6b4a', p_crest: null, p_settings: { half: 15 }, p_players: ['Spice', 'Jake', 'Josh', 'Reece', 'Sam', 'Kieron'].map((name, i) => ({ pid: i + 1, name })) });
for (const [who, pid] of [[jake, 2], [josh, 3], [reece, 4], [sam, 5]]) eq(await d.rpc(who, 'claim_player', { p_code: sop.code, p_pid: pid, p_last_name: '', p_position: 'mix' }), 'ok', 'player ' + pid + ' claims their place');
const fx = '00000000-0000-4000-8000-000000000055';
await d.as(ethan, `insert into public.fixtures (id, team_id, opp, ko_at, max_outfield) values ('${fx}', '${sop.id}', 'Dog Squad', ${Date.now() + 7 * 86400000}, 2)`);
const vote = (who, choice, pid) => d.rpc(who, 'vote_fixture', Object.assign({ p_fixture: fx, p_choice: choice }, pid ? { p_pid: pid } : {}));
const live = async () => (await d.admin(`select v.pid, v.choice from public.fixture_votes v join public.players p on p.team_id = '${sop.id}' and p.pid = v.pid where v.fixture_id = '${fx}' order by v.pid`)).map((r) => r.pid + ':' + r.choice);
const remove = (pid) => d.as(ethan, `delete from public.players where team_id = '${sop.id}' and pid = ${pid}`);

eq(await vote(ethan, 'gk', 1), 'ok', 'Spice is down as keeper');
eq(await vote(jake, 'in'), 'ok', 'Jake is in');
eq(await vote(ethan, 'in', 6), 'ok', 'the gaffer puts Kieron in: full');
eq(await vote(josh, 'in'), 'full', 'Josh finds it full');

await remove(6);
eq(await vote(josh, 'in'), 'ok', 'once Kieron is taken out of the squad, his spot is free for Josh (it used to say full)');
eq(await vote(reece, 'in'), 'full', 'and with Jake and Josh in, it really is full');
eq(await vote(reece, 'wait'), 'waiting', 'Reece joins the waitlist');
eq(await vote(sam, 'wait'), 'waiting', 'Sam behind him');

await remove(2);
eq(await live(), ['1:gk', '3:in', '4:in', '5:wait'], 'taking Jake out of the squad moves Reece up off the waitlist straight away');

await remove(4);
eq(await live(), ['1:gk', '3:in', '5:in'], 'and taking Reece out moves Sam up');

await remove(1);
eq(await vote(josh, 'gk'), 'ok', 'a removed keeper\'s answer doesn\'t stop someone else going in goal');

await d.as(ethan, `insert into public.players (team_id, pid, name) values ('${sop.id}', 7, 'Chaplin')`);
await d.as(ethan, `insert into public.fixture_votes (fixture_id, pid, choice) values ('${fx}', 9, 'wait')`);
eq(await vote(ethan, 'no', 5), 'ok', 'Sam drops out');
eq((await d.admin(`select choice from public.fixture_votes where fixture_id = '${fx}' and pid = 9`)).map((r) => r.choice), ['wait'], 'a waitlist answer from someone not in the squad is never moved up into a spot');
await done();
