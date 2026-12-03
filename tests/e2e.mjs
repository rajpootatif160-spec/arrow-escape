// Headless e2e with REAL taps. URL=<site> node tests/e2e.mjs   (screenshots -> /workspace/arrow-shots/)
import { chromium } from 'playwright';
import fs from 'fs';
const URL = process.env.URL || 'http://localhost:4191/';
const SHOTS = process.env.SHOTS || '/workspace/arrow-shots/';
fs.mkdirSync(SHOTS, { recursive: true });
const log = (...a) => console.log('[e2e]', ...a);
const errs = []; let fails = 0;
const ok = (n, c, x = '') => { if (!c) fails++; log(c ? 'PASS' : 'FAIL', n, x); };
const b = await chromium.launch();
const watch = (p, tag) => { p.on('pageerror', (e) => errs.push(tag + ': ' + e)); p.on('console', (m) => { if (m.type() === 'error') errs.push(tag + ' console: ' + m.text()); }); p.on('requestfailed', (r) => errs.push(tag + ' reqfail: ' + r.url())); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const mob = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const p = await mob.newPage(); watch(p, 'mobile');
const resp = await p.goto(URL, { waitUntil: 'networkidle' });
ok('HTTP status 200', resp.status() === 200, String(resp.status()));
await p.waitForSelector('#bPlay'); await sleep(400);
ok('menu visible', await p.isVisible('.logo'));
await p.screenshot({ path: SHOTS + '01-menu-mobile.png' });
ok('levels shipped', (await p.evaluate(() => __arrow.levels())) >= 30, String(await p.evaluate(() => __arrow.levels())));

// level map
await p.tap('#bMap'); await p.waitForSelector('.node'); await sleep(300);
await p.screenshot({ path: SHOTS + '02-level-map-fresh.png' });
const nodes = await p.$$eval('.node', (n) => n.map((x) => x.className));
ok('map: level 1 open, level 2 locked', nodes[0].includes('cur') && nodes[1].includes('lock'), nodes.slice(0, 3).join(' | '));

// play level 1 with real taps
await p.tap('.node.cur'); await p.waitForSelector('#board'); await sleep(500);
let st = await p.evaluate(() => __arrow.state()); ok('level 1 loaded', st.id === 1 && st.alive.length === st.total, JSON.stringify(st));
// blocked bump first
const bl = await p.evaluate(() => __arrow.blocked());
const bp = await p.evaluate((i) => __arrow.headPoint(i), bl);
await p.touchscreen.tap(bp.x, bp.y); await sleep(190);
await p.screenshot({ path: SHOTS + '05-blocked-bump-mobile.png' });
await sleep(700);
st = await p.evaluate(() => __arrow.state());
ok('blocked tap loses a heart and keeps the arrow', st.hearts === 2 && st.alive.includes(bl), `hearts=${st.hearts}`);
// hint + undo
await p.tap('#bHint'); await sleep(200); st = await p.evaluate(() => __arrow.state()); ok('hint used', st.hints === 2, `hints=${st.hints}`);
await p.screenshot({ path: SHOTS + '04-hint-mobile.png' });
// slide a few arrows, undo one
for (let k = 0; k < 2; k++) { const i = await p.evaluate(() => __arrow.nextFree()); const q = await p.evaluate((i) => __arrow.headPoint(i), i); await p.touchscreen.tap(q.x, q.y); await sleep(120); }
let n1 = (await p.evaluate(() => __arrow.state())).alive.length;
await p.tap('#bUndo'); await sleep(100); let n2 = (await p.evaluate(() => __arrow.state())).alive.length;
ok('undo restores last arrow', n2 === n1 + 1, `${n1}->${n2}`);
// finish
for (let guard = 0; guard < 60; guard++) {
  const s = await p.evaluate(() => __arrow.state()); if (!s.alive.length) break;
  const i = await p.evaluate(() => __arrow.nextFree()); const q = await p.evaluate((i) => __arrow.headPoint(i), i);
  await p.touchscreen.tap(q.x, q.y); await sleep(260);
}
await p.waitForSelector('#mWin.on', { timeout: 8000 }); await sleep(1900);
st = await p.evaluate(() => __arrow.state());
ok('level 1 cleared to the win/reveal screen with real taps', st.won && st.alive.length === 0 && (await p.isVisible('#revName')), `name="${await p.textContent('#revName')}" hearts=${st.hearts}`);
await p.screenshot({ path: SHOTS + '06-win-reveal-mobile.png' });
const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('arrowescape-v1')));
ok('progress saved to localStorage', saved.stars['1'] === 2, JSON.stringify(saved));
await p.reload({ waitUntil: 'networkidle' }); await p.waitForSelector('#bPlay');
ok('continue button after reload', (await p.textContent('#bPlay')).includes('Level 2'), await p.textContent('#bPlay'));
await p.tap('#bMap'); await p.waitForSelector('.node'); await sleep(400);
await p.screenshot({ path: SHOTS + '03-level-map-progress.png' });
const n3 = await p.$$eval('.node', (n) => n.map((x) => x.className)); ok('map: level 1 done, level 2 current', n3[0].includes('done') && n3[1].includes('cur'), n3.slice(0, 3).join(' | '));

// mid-level on a bigger level (mobile): seed progress so level 12 is open, solve half
await p.evaluate(() => localStorage.setItem('arrowescape-v1', JSON.stringify({ stars: Object.fromEntries(Array.from({ length: 11 }, (_, i) => [i + 1, 3])) })));
await p.reload({ waitUntil: 'networkidle' }); await p.tap('#bMap'); await p.waitForSelector('.node.cur'); await sleep(300);
await p.tap('.node.cur'); await sleep(500);
let total = (await p.evaluate(() => __arrow.state())).total;
for (let k = 0; k < Math.floor(total / 2); k++) { const i = await p.evaluate(() => __arrow.nextFree()); const q = await p.evaluate((i) => __arrow.headPoint(i), i); await p.touchscreen.tap(q.x, q.y); await sleep(140); }
await sleep(700); await p.screenshot({ path: SHOTS + '04-mid-level-mobile.png' });
ok('mid-level 12 screenshot', (await p.evaluate(() => __arrow.state())).id === 12);
// lose by crashing 3 times
for (let k = 0; k < 3; k++) { const bi = await p.evaluate(() => __arrow.blocked()); if (bi === undefined) break; const q = await p.evaluate((i) => __arrow.headPoint(i), bi); await p.touchscreen.tap(q.x, q.y); await sleep(450); }
await p.waitForSelector('#mLose.on', { timeout: 5000 }); ok('3 crashes -> out of hearts modal', true);
await p.screenshot({ path: SHOTS + '07-out-of-hearts-mobile.png' });

// desktop
const dsk = await b.newContext({ viewport: { width: 1280, height: 800 } }); const d = await dsk.newPage(); watch(d, 'desktop');
await d.goto(URL, { waitUntil: 'networkidle' }); await d.waitForSelector('#bPlay'); await sleep(300); await d.screenshot({ path: SHOTS + '08-menu-desktop.png' });
await d.evaluate(() => localStorage.setItem('arrowescape-v1', JSON.stringify({ stars: Object.fromEntries(Array.from({ length: 23 }, (_, i) => [i + 1, 3])) })));
await d.reload({ waitUntil: 'networkidle' }); await d.click('#bMap'); await d.waitForSelector('.node.cur'); await d.click('.node.cur'); await sleep(600);
total = (await d.evaluate(() => __arrow.state())).total;
for (let k = 0; k < Math.floor(total / 3); k++) { const i = await d.evaluate(() => __arrow.nextFree()); const q = await d.evaluate((i) => __arrow.headPoint(i), i); await d.mouse.click(q.x, q.y); await sleep(100); }
await sleep(600); await d.screenshot({ path: SHOTS + '09-game-desktop.png' });
// zoom / pan / dense late levels
await d.evaluate(() => localStorage.setItem('arrowescape-v1', JSON.stringify({ stars: Object.fromEntries(Array.from({ length: 39 }, (_, i) => [i + 1, 3])) })));
await d.reload({ waitUntil: 'networkidle' }); await d.click('#bMap'); await d.waitForSelector('.node.cur'); await d.click('.node.cur'); await sleep(600);
const big = await d.evaluate(() => __arrow.state()); ok('level 40 is dense (>= 100 arrows)', big.total >= 100, `arrows=${big.total}`);
await d.screenshot({ path: SHOTS + '10-level40-dense-desktop.png' });
const v0 = await d.evaluate(() => __arrow.view()); await d.mouse.move(640, 400); for (let k = 0; k < 6; k++) { await d.mouse.wheel(0, -400); await sleep(60); } await sleep(200);
const v1 = await d.evaluate(() => __arrow.view()); ok('wheel zoom works', v1.z > v0.z, `z ${v0.z.toFixed(2)} -> ${v1.z.toFixed(2)}`);
await d.mouse.move(640, 400); await d.mouse.down(); await d.mouse.move(560, 360, { steps: 6 }); await d.mouse.up(); await sleep(100);
const v2 = await d.evaluate(() => __arrow.view()); ok('drag pans the zoomed board', Math.abs(v2.ox - v1.ox) > 20, `ox ${v1.ox.toFixed(0)} -> ${v2.ox.toFixed(0)}`);
await d.screenshot({ path: SHOTS + '11-zoomed-desktop.png' });
{ const q = await d.evaluate(() => { for (const i of __arrow.state().alive) { const o = __arrow.headPoint(i); if (__arrow.isFree(i) && o.x > 20 && o.x < 1260 && o.y > 130 && o.y < 690) return o; } return null; }); ok("a free arrow is visible after zoom+pan", !!q); const before = (await d.evaluate(() => __arrow.state())).alive.length; await d.mouse.click(q.x, q.y); await sleep(200); const after = (await d.evaluate(() => __arrow.state())).alive.length; ok('tap still hits the right arrow when zoomed+panned', after === before - 1, `${before}->${after}`); }
// phone: level 40 and level 20
await p.evaluate(() => localStorage.setItem('arrowescape-v1', JSON.stringify({ stars: Object.fromEntries(Array.from({ length: 39 }, (_, i) => [i + 1, 3])) })));
await p.reload({ waitUntil: 'networkidle' }); await p.tap('#bMap'); await p.waitForSelector('.node.cur'); await sleep(300); await p.tap('.node.cur'); await sleep(700);
await p.screenshot({ path: SHOTS + '12-level40-dense-mobile.png' });
{ const v = await p.evaluate(() => __arrow.view()); const t = (await p.evaluate(() => __arrow.state())).total; log('level 40 on phone: cell', v.cell.toFixed(1), 'px, arrows', t);
  await p.tap('#zIn'); await sleep(200); const v3 = await p.evaluate(() => __arrow.view()); ok('zoom button works on touch', v3.z > 1.3, `z=${v3.z.toFixed(2)}`);
  const q = await p.evaluate(() => { const st = __arrow.state(); for (const i of st.alive) { const o = __arrow.headPoint(i); const fr = __arrow.isFree(i); if (fr && o.x > 20 && o.x < 370 && o.y > 150 && o.y < 650) return o; } return null; });
  ok('a free arrow is on screen after zoom', !!q); if (q) { const b4 = (await p.evaluate(() => __arrow.state())).alive.length; await p.touchscreen.tap(q.x, q.y); await sleep(200); ok('touch tap on zoomed dense board slides an arrow', (await p.evaluate(() => __arrow.state())).alive.length === b4 - 1); } }
await p.screenshot({ path: SHOTS + '13-level40-zoomed-mobile.png' });
ok('no console/page errors', errs.length === 0, JSON.stringify(errs));
await b.close(); log(fails ? 'FAILED ' + fails : 'ALL PASSED'); process.exit(fails ? 1 : 0);
