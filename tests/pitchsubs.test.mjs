// Subs on a pitch (Ethan, 30 November 2026): "instead of just displaying the subs, show a similar field to the one that
// shows who's playing when voting, with a bench at the bottom ... then you just click who's coming off/on and tap with the
// opposite, it should also have a small bubble in the top right of each player showing the mins they've played, 5 mins or
// under green, yellow for 10 or under, red" above that. The pitch is the default under Right now; List is the old names
// with the Change team sheet. A swap made on the pitch is the same change Change team makes (teamNow), from that minute.
import { world, suite } from './lib.mjs';
const { check, eq, done } = suite('phone: subs on a pitch');
const w = await world();
const finish = async (p) => { p.errs.forEach((e) => check(false, 'page error: ' + e)); await p.close(); };
const segAt = (m, h, t) => { let i = -1; m.segs.forEach((s, k) => { if (s.h === h && s.from <= t) i = k; }); return m.segs[i]; };
const nameOf = async (p, id) => (await p.team()).players.find((x) => x.id === id).name;
const start = async () => { const p = await w.phone({ native: true }); await p.localTeam(); await p.newGame(); return p; };
const onPitch = (p) => p.page.$$eval('#pitchLive .pitchmap [data-pv]', (b) => b.map((x) => +x.getAttribute('data-pv')).sort((a, c) => a - c));
const onBench = (p) => p.page.$$eval('#pitchLive .pvbench [data-pv]', (b) => b.map((x) => +x.getAttribute('data-pv')).sort((a, c) => a - c));
const sorted = (a) => a.slice().sort((x, y) => x - y);
const tone = (n) => (n <= 5 ? 'mg' : n <= 10 ? 'my' : 'mr');
// every bubble against the minutes table (Played, m:ss), and its colour against Ethan's bands
const bubbles = async (p) => p.page.evaluate(() => {
  const played = {}; document.querySelectorAll('#minsLive tbody tr').forEach((r) => { played[r.querySelector('.who').textContent.replace(' (GK)', '')] = r.querySelectorAll('td')[1].textContent; });
  return [...document.querySelectorAll('#pitchLive [data-pv]')].map((b) => { const mb = b.querySelector('.mb'); return { name: b.querySelector('span').textContent, n: +mb.textContent, cls: mb.className.replace('mb ', ''), played: played[b.querySelector('span').textContent] }; });
});
const bubblesRight = async (p, when) => {
  const bs = await bubbles(p);
  check(bs.length > 0 && bs.every((b) => b.played && b.n === +b.played.split(':')[0] && b.cls === tone(b.n)), `${when}: each bubble has the whole minutes played, coloured by Ethan's bands (${bs.map((b) => b.name + ' ' + b.n + ' ' + b.cls).join(', ')})`);
  return bs;
};

// ---------- 1. The default: the pitch with the bench along the bottom, a bubble on everyone, and a swap in two taps
{
  const p = await start(); await p.click('#go'); await p.run(2 * 60000 + 30000); // 2:30 played
  let m = await p.match(); const s0 = m.segs[0];
  check(await p.visible('#pitchLive .pitchmap'), 'Right now shows the line-up on a pitch');
  eq(await onPitch(p), sorted(s0.on.concat([s0.gk])), 'everyone on the pitch, the keeper too, stands on it');
  eq(await onBench(p), sorted(s0.bench), 'and the bench is along the bottom');
  check(await p.page.$eval(`#pitchLive [data-pv="${s0.gk}"]`, (b) => b.classList.contains('gk')), 'the keeper looks like a keeper');
  eq([await p.visible('#teamBtn'), await p.visible('#pitchNow')], [false, false], 'no Change team button or list of names alongside it');
  eq(await p.page.$eval('#subView [data-sv="pitch"]', (b) => b.getAttribute('aria-pressed')), 'true', 'Pitch is picked in the Pitch / List switch');
  const bs = await bubblesRight(p, '2:30 in');
  check(bs.filter((b) => s0.on.concat([s0.gk]).map(String).length && b.n === 2).length === s0.on.length + 1 && bs.filter((b) => b.n === 0).length === s0.bench.length, 'those on show 2, the bench 0, all green');

  const X = s0.on[0], Y = s0.bench[0], xn = await nameOf(p, X), yn = await nameOf(p, Y);
  await p.click(`#pitchLive [data-pv="${X}"]`);
  check(await p.page.$eval(`#pitchLive [data-pv="${X}"]`, (b) => b.classList.contains('sel') && b.getAttribute('aria-pressed') === 'true'), `tapping ${xn} picks them out`);
  eq(await p.text('#pvSay'), `Now tap who comes on for ${xn}. Tap ${xn} again to cancel.`, 'and says what to do next');
  check(await p.page.$eval(`#pitchLive [data-pv="${s0.on[1]}"]`, (b) => b.classList.contains('dim')) && await p.page.$eval(`#pitchLive [data-pv="${Y}"]`, (b) => b.classList.contains('tgt')), 'the others on the pitch fade and the bench stands out');
  await p.click(`#pitchLive [data-pv="${s0.on[1]}"]`);
  check(await p.page.$eval(`#pitchLive [data-pv="${s0.on[1]}"]`, (b) => b.classList.contains('sel')) && !(await p.page.$eval(`#pitchLive [data-pv="${X}"]`, (b) => b.classList.contains('sel'))), 'tapping someone else on the pitch picks them instead');
  await p.click(`#pitchLive [data-pv="${s0.on[1]}"]`);
  eq(await p.page.$$eval('#pitchLive .sel', (b) => b.length), 0, 'tapping them again lets go');
  eq(JSON.stringify((await p.match()).segs), JSON.stringify(m.segs), 'none of that changed anything');

  await p.click(`#pitchLive [data-pv="${Y}"]`); // bench first this time
  eq(await p.text('#pvSay'), `Now tap who comes off for ${yn}. Tap ${yn} again to cancel.`, 'a bench player first works the other way round');
  await p.click(`#pitchLive [data-pv="${X}"]`);
  m = await p.match(); const now = segAt(m, 0, 2);
  eq([m.segs[0].to, now.from, now.on.includes(Y), now.bench.includes(X)], [2, 2, true, true], `${yn} is on for ${xn} from the second minute`);
  eq(await onPitch(p), sorted(now.on.concat([now.gk])), 'the pitch shows it straight away');
  check(await onBench(p).then((b) => b.includes(X)), `${xn} is on the bench`);
  check(/is on for .* now\. The plan below is worked out again/.test(await p.text('#noticeText')), `the notice says so, as Change team's does: "${await p.text('#noticeText')}"`);
  check(await p.visible('#noticeUndo'), 'with Undo');
  const ws = await p.watch();
  check(ws.players.find((x) => x.id === Y).on && !ws.players.find((x) => x.id === X).on, 'the watch is told who is on now');
  await p.click('#noticeUndo');
  check((await onPitch(p)).includes(X) && !(await onPitch(p)).includes(Y), 'Undo puts it back');
  await finish(p);
}

// ---------- 2. The keeper swaps with anyone; a change that's due waits for Subs done first
{
  const p = await start(); await p.click('#go'); await p.run(60000 + 10000);
  let m = await p.match(); const s0 = m.segs[0], K = s0.gk, B = s0.bench[0], O = s0.on[0];
  await p.click(`#pitchLive [data-pv="${K}"]`);
  check((await p.text('#pvSay')).startsWith('Now tap who goes in goal instead of'), 'tapping the keeper asks who goes in goal');
  check(await p.page.$eval(`#pitchLive [data-pv="${O}"]`, (b) => b.classList.contains('tgt')) && await p.page.$eval(`#pitchLive [data-pv="${B}"]`, (b) => b.classList.contains('tgt')), 'anyone can');
  await p.click(`#pitchLive [data-pv="${B}"]`);
  m = await p.match(); let now = segAt(m, 0, 1);
  eq([now.gk, now.bench.includes(K), now.on.slice().sort().join()], [B, true, s0.on.slice().sort().join()], 'a bench player goes in goal and the old keeper goes to the bench');
  check(await p.page.$eval(`#pitchLive [data-pv="${B}"]`, (b) => b.classList.contains('gk')), 'and the pitch shows the new keeper in goal');
  await p.click('#noticeOk');
  await p.click(`#pitchLive [data-pv="${O}"]`); await p.click(`#pitchLive [data-pv="${B}"]`);
  m = await p.match(); now = segAt(m, 0, 1);
  eq([now.gk, now.on.includes(B)], [O, true], 'an outfield player picked then the keeper: they swap places');
  await p.click('#noticeOk');

  // run on to the first change and leave it waiting for Subs done
  m = await p.match(); const t = m.segs.findIndex((s, i) => i > 0 && s.h === 0 && s.from > 1 && JSON.stringify(s.on) !== JSON.stringify(m.segs[i - 1].on));
  await p.run((m.segs[t].from * 60000) - 70000 + 5000);
  if (await p.visible('#subPopLater')) await p.click('#subPopLater');
  check(await p.page.$eval('#pitchLive [data-pv]', (b) => b.classList.contains('ro')) && !(await p.visible('#pvSay')), 'with a change due the players can\'t be tapped');
  check(await p.visible('#nowHint'), 'and the hint says to tap Subs done first');
  const before = JSON.stringify((await p.match()).segs);
  const first = await p.page.$eval('#pitchLive [data-pv]', (b) => b.getAttribute('data-pv'));
  await p.click(`#pitchLive [data-pv="${first}"]`);
  eq(JSON.stringify((await p.match()).segs), before, 'a tap changes nothing');
  await bubblesRight(p, 'at the first change');
  await finish(p);
}

// ---------- 3. The bubbles go yellow then red as the minutes go up
{
  const p = await start(); await p.click('#go');
  let was = 0;
  for (const mins of [4, 7, 12]) {
    await p.run(60000 * (mins - was)); was = mins;
    if (await p.visible('#subPopDone')) await p.click('#subPopDone');
    else if (await p.visible('#subsDoneBtn')) await p.click('#subsDoneBtn');
    const bs = await bubblesRight(p, `${mins} minutes in`);
    if (mins === 7) check(bs.some((b) => b.cls === 'my'), 'someone has played 6 to 10: yellow');
    if (mins === 12) check(bs.some((b) => b.cls === 'mr'), 'someone has played more than 10: red');
  }
  check(await p.visible('#pitchLive .pvkey'), 'a key under the pitch says what the colours mean');
  await finish(p);
}

// ---------- 4. List is still there, and remembered on this phone
{
  const p = await start(); await p.click('#go'); await p.run(60000);
  await p.click('#subView [data-sv="list"]');
  eq([await p.visible('#pitchLive .pitchmap'), await p.visible('#teamBtn'), await p.visible('#pitchNow')], [false, true, true], 'List: the names and Change team, as before');
  eq(await p.page.evaluate(() => localStorage.getItem('apt-subview')), 'list', 'kept on the phone');
  await p.click('#teamBtn'); check(await p.visible('#nowPick .picker'), 'Change team still opens its sheet');
  await p.click('#nowPick [data-cancel]');
  await p.click('#subView [data-sv="pitch"]');
  eq([await p.visible('#pitchLive .pitchmap'), await p.visible('#teamBtn')], [true, false], 'and back to the pitch');
  await finish(p);
}

// ---------- 5. A teammate following sees the pitch and the bubbles, but can't change anything
{
  const A = await w.phone({ db: true, native: true, label: 'gaffer' });
  await A.click('#createBtn'); await A.signUp('gaffer@example.com');
  await A.page.fill('#tName', 'Sunday Strikers'); await A.page.fill('#tPlayers', 'Keeper\nAce\nBen\nCal\nDan\nEd\nFin\nGus'); await A.click('#tCreate'); await A.run(600);
  const code = await A.text('#codeBig');
  await A.click('#v-code [data-go="home"]'); await A.newGame(); await A.run(1500);
  await A.click('#go'); await A.run(60000 + 20000);
  const B = await w.phone({ db: true, label: 'follower' });
  await B.page.fill('#joinCode', code.toLowerCase()); await B.click('#joinBtn'); await B.run(500); await B.click('#jFollow'); await B.run(800);
  await B.click('#mResume'); await B.run(21000);
  check(await B.visible('#pitchLive .pitchmap'), 'the follower sees the pitch');
  check(await B.page.$$eval('#pitchLive [data-pv]', (b) => b.length && b.every((x) => x.classList.contains('ro'))), 'with nothing to tap');
  eq(await B.visible('#pvSay'), false, 'and no tap-to-swap note');
  await bubblesRight(B, 'on the follower\'s phone');
  const before = JSON.stringify((await B.match()).segs);
  const any = await B.page.$eval('#pitchLive [data-pv]', (b) => b.getAttribute('data-pv'));
  await B.click(`#pitchLive [data-pv="${any}"]`);
  eq(JSON.stringify((await B.match()).segs), before, 'a tap does nothing');
  await finish(B); await finish(A);
}

await w.close();
done();
