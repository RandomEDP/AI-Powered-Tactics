// Players make the subs (Ethan, 30 November 2026): "Can we get rid of the suggested subs, just have this and players will do
// it. All you need to do is do a small prompt every 5". With Suggest the subs off (the default on a new phone) nothing is
// planned: the starting line-up holds until someone changes it on the pitch, a change lasts to the end of the game, and every
// few minutes (the format's subs time) there's a nudge: a tap, "Time for subs?" on the card, and a lock-screen alert.
import { world, suite } from './lib.mjs';
const { check, eq, done } = suite('phone: players make the subs');
const w = await world();
const finish = async (p) => { p.errs.forEach((e) => check(false, 'page error: ' + e)); await p.close(); };
const same = (a, b) => JSON.stringify(a.slice().sort()) === JSON.stringify(b.slice().sort());

const p = await w.phone({ native: true }); await p.localTeam();
// the switch is on the new game screen, per phone; the tests' phones start with it on, as a phone that's used it before
await p.click('#mNew'); await p.page.fill('#opp', 'Dog');
check(await p.visible('#suggestWrap'), 'the new game screen has Suggest the subs');
check(await p.page.isChecked('#suggestSubs'), 'on for this phone (it had it before)');
eq(await p.text('#startGame'), 'Next: minutes', 'with it on, the minutes planner comes next as before');
await p.page.click('#suggestWrap'); await p.run(300);
check(!(await p.page.isChecked('#suggestSubs')), 'switched off');
eq(await p.text('#startGame'), 'Next: kick-off', 'and the button says it goes straight to kick-off');
eq(await p.page.evaluate(() => JSON.parse(localStorage.getItem('apt-app')).suggest), false, 'remembered on this phone');
await p.click('#startGame'); await p.run(500);
eq(await p.view(), 'game', 'no minutes planner: straight to the game');
if (await p.visible('#benchOk')) await p.click('#benchOk');

let m = await p.match(); const s0 = m.segs[0];
check(m.own === true, 'the game is one where players make the subs');
check(s0.bench.length === 3 && m.segs.every((s) => same(s.on, s0.on) && same(s.bench, s0.bench) && s.gk === s0.gk), 'nothing planned: every stretch has the starting line-up');
check(!(await p.visible('#rotaSec')) && !(await p.visible('#edBtn')), 'no rota and no Edit upcoming subs');
eq(await p.text('#swapTitle'), 'First subs at 5:00', 'the card says when the first nudge is');
check(/tap a player, then the one swapping with them\. A nudge comes every 5 minutes/.test(await p.text('#swapBody')), 'and how subs are made');

await p.click('#go'); await p.run(60000);
eq(await p.text('#countLabel'), 'Until the next subs', 'the clock counts to the next subs');
eq(await p.text('#count'), '4:00', 'four minutes to go');
const notes = await p.page.evaluate(() => window.__t.notes.map((n) => n.title + ' | ' + n.body));
check(notes.filter((n) => n.startsWith('Time for subs?')).length === 2 && notes.some((n) => n.includes('5:00.')) && notes.some((n) => n.includes('10:00.')), `the locked phone is told at 5:00 and 10:00 (${notes.join('; ')})`);
check(!notes.some((n) => n.startsWith('Change at')), 'and no planned changes');

await p.haptics();
await p.run(4 * 60000 + 2000); // 5:02
eq(await p.text('#swapTitle'), 'Time for subs?', 'at 5:00 the card asks');
check(await p.page.$eval('#swapCard', (c) => c.classList.contains('soon')), 'picked out like a change coming up');
check((await p.haptics()).length >= 1, 'with a tap');
m = await p.match(); check(m.ok == null || m.ok === 0 || !m.segs.some((s, i) => i > 0 && !same(s.on, s0.on)), 'nothing changed by itself');
eq(await p.text('#countLabel'), 'Until the next subs', 'no "change due" and nothing to confirm');
check(!(await p.visible('#subsDoneBtn')), 'no Subs done to press');

// a swap on the pitch, to the end of the game
const X = s0.on[0], Y = s0.bench[0];
await p.click(`#pitchLive [data-pv="${X}"]`); await p.click(`#pitchLive [data-pv="${Y}"]`);
m = await p.match(); const later = m.segs.filter((s) => s.h === 1 || s.from >= 5);
check(later.length > 0 && later.every((s) => s.on.includes(Y) && s.bench.includes(X)), 'the swap holds to the end of the game, second half too');
check(m.segs.every((s, i) => i === 0 || s.from < 5 && s.h === 0 || (same(s.on, later[0].on) && same(s.bench, later[0].bench))), 'and nothing else is planned around it');
const said = await p.text('#noticeText');
check(/is on for .* now\.$/.test(said) && !/plan/.test(said), `the notice says who's on for who, with no plan talk: "${said}"`);
await p.click('#noticeOk');
await p.click('#nudgeOk');
check((await p.text('#swapTitle')).startsWith('Next subs at 10:00'), 'Got it puts the nudge away: next subs at 10:00');
await p.run(60000);
eq(await p.text('#swapTitle'), 'Next subs at 10:00', 'a nudge nobody answers goes after a minute anyway');
await p.run(4 * 60000);
eq(await p.text('#swapTitle'), 'Time for subs?', 'and the next comes at 10:00');

// half time and the second half
await p.run(5 * 60000); await p.click('#endHalf'); if (await p.visible('#endHalf')) await p.click('#endHalf'); await p.run(500);
eq((await p.match()).phase, 'ht', 'half time');
eq(await p.text('#swapTitle'), 'Half time', 'at half time the card says so');
check(/second half on the pitch below/.test(await p.text('#swapBody')), 'and changes for the second half are made on the pitch');

// the watch is told nothing planned: no changes to buzz for
const ws = await p.watch();
check(ws && !(ws.changes || []).length, 'the watch gets no planned changes');

await finish(p);
done();
