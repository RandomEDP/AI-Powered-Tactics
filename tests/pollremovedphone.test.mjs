// A poll after a player who'd answered is taken out of the squad (Ethan, 13 December 2026, on his iPad: "it says full when
// not, I deleted a player who had responded"). The poll said 8 of 9 outfield, but "I'm in" was told the outfield spots were
// all taken, because the server still counted the removed player. And with one game lined up on an iPad its card took only
// the left half of the screen; now it takes the whole width, the answers on the left and the line-up on the right.
import { world, suite } from './lib.mjs';
const { check, eq, done } = suite('phone: a poll forgets a removed player');
const w = await world();
const out = process.argv[2];

const A = await w.phone({ db: true, native: true, label: 'gaffer (iPad)', viewport: { width: 1194, height: 834 } });
const p = A.page;
await A.click('#createBtn'); await A.signUp('ethan@example.com');
await p.fill('#tName', 'Sons of Pitches FC'); await p.fill('#tShort', 'SOP FC'); await p.fill('#tPlayers', 'Spice\nJake\nChaplin\nHarrison\nPuxley\nIssac\nReece\nEthan'); await A.click('#tCreate'); await A.run(600);
await A.click('#v-code [data-go="home"]');
await A.click('#meCard [data-me="pick"]'); await A.run(300); await A.click('#joinList [data-pid="8"]'); await A.click('#joinList [data-pos="fwd"]'); await A.click('#joinList [data-do="claim"]'); await A.run(600);
await A.click('#tabs [data-tab="games"]'); await A.click('#gamesNew'); await p.fill('#pOpp', 'Rovers'); await p.fill('#pDate', '2026-10-14'); await p.fill('#pTime', '19:30'); await A.click('#pSave'); await A.run(800);
// three outfield spots: Jake, Chaplin and Harrison in, Spice in goal
{ const d = w.db(); const f = d.fixtures[0]; f.max_outfield = 3; d.fixture_votes = [{ fixture_id: f.id, pid: 1, choice: 'gk' }, { fixture_id: f.id, pid: 2, choice: 'in' }, { fixture_id: f.id, pid: 3, choice: 'in' }, { fixture_id: f.id, pid: 4, choice: 'in' }]; w.setDb(d); }
await p.reload(); await A.run(1500); await A.click('#tabs [data-tab="games"]'); await A.run(500);
const card = () => A.text('#gamesTrack .fxc');
check(/3 of 3 outfield \(full\)/.test(await card()), 'the poll is full: ' + (await card()).slice(0, 120));

// the gaffer takes Harrison, who'd said he was in, out of the squad
await A.click('#tabs [data-tab="home"]'); await A.run(300); await A.click('#mOptions'); await A.run(300);
await A.click('#squad [data-rm="4"]'); await A.click('#squad [data-rm="4"]'); await A.run(2500);
eq(w.db().players.some((x) => x.pid === 4), false, 'Harrison is gone from the squad');
await A.click('#optBack'); await A.run(300); await A.click('#tabs [data-tab="games"]'); await A.run(500);
check(/2 of 3 outfield,/.test(await card()), 'the poll says 2 of 3 outfield: ' + (await card()).slice(0, 120));
eq(await A.visible('#gamesTrack .fxc [data-vote="in"]'), true, 'so Ethan gets "I\'m in"');
await A.click('#gamesTrack .fxc [data-vote="in"]'); await A.run(1500);
check(!/outfield spots are all taken/.test(await card()), 'and it isn\'t refused as full (it used to be): ' + (await card()).slice(0, 200));
eq(((w.db().fixture_votes || []).find((v) => v.pid === 8) || {}).choice, 'in', 'Ethan is in, in the database');
if (await A.visible('#askPop')) { await A.click('#askNo'); await A.run(200); }

// ---------- the iPad: one game lined up takes the whole width
const L = await p.evaluate(() => {
  const r = (el) => el.getBoundingClientRect(), t = r(document.getElementById('gamesTrack')), c = document.querySelector('#gamesTrack .fxc'), pm = c.querySelector('.pitchmap'), v = c.querySelector('.vote');
  return { wide: document.documentElement.classList.contains('wide'), track: Math.round(t.width), card: Math.round(r(c).width), pitchLeft: Math.round(r(pm).left - r(c).left), voteLeft: Math.round(r(v).left - r(c).left), pitchW: Math.round(r(pm).width), pitchH: Math.round(r(pm).height), vh: innerHeight };
});
eq(L.wide, true, 'an iPad on its side is a wide screen');
eq(L.card, L.track, `the lone game's card takes the whole width (${L.card} of ${L.track})`);
check(L.voteLeft < L.card / 2 && L.pitchLeft > L.card / 2, `the answers on the left, the line-up on the right (${L.voteLeft}, ${L.pitchLeft} of ${L.card})`);
check(L.pitchW <= 460, `and the pitch isn't blown up to fill it (${L.pitchW}×${L.pitchH})`);
if (out) await p.screenshot({ path: `${out}/ipad-one-game.png` });

// two games lined up: back to two across
await A.click('#gamesNew'); await p.fill('#pOpp', 'Dog Squad'); await p.fill('#pDate', '2026-10-21'); await p.fill('#pTime', '19:30'); await A.click('#pSave'); await A.run(800);
const two = await p.evaluate(() => [...document.querySelectorAll('#gamesTrack .fxc')].map((c) => Math.round(c.getBoundingClientRect().top)));
check(two.length === 2 && two[0] === two[1], `with two games their cards are side by side again (${two})`);
await done();
