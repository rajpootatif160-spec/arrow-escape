import { chromium } from 'playwright';
import fs from 'fs';
const OUT = process.env.OUT || '/workspace/arrow-shots/v3/'; fs.mkdirSync(OUT, { recursive: true });
const URL = process.env.URL || 'http://localhost:4191/';
const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }); const p = await c.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await p.goto(URL, { waitUntil: 'networkidle' }); await p.evaluate(() => localStorage.setItem('arrowescape-v1', JSON.stringify({ stars: Object.fromEntries(Array.from({ length: 39 }, (_, i) => [i + 1, 3])) }))); await p.reload({ waitUntil: 'networkidle' }); await new Promise((r) => setTimeout(r, 400));
await p.screenshot({ path: OUT + 'menu.png' });
const open = async (id) => { if (await p.isVisible('#bMap')) await p.tap('#bMap'); await p.waitForSelector('.node'); await p.evaluate((id) => document.querySelector(`.node[data-id="${id}"]`).click(), id); await new Promise((r) => setTimeout(r, 700)); };
await p.tap('#bMap'); await p.waitForSelector('.node'); await new Promise((r) => setTimeout(r, 300)); await p.screenshot({ path: OUT + 'map.png' });
for (const id of [1, 14, 40]) { await p.evaluate((id) => document.querySelector(`.node[data-id="${id}"]`).click(), id); await new Promise((r) => setTimeout(r, 700)); await p.screenshot({ path: OUT + `level-${id}.png` }); await p.tap('#gBack'); await p.waitForSelector('.node'); }
await p.evaluate(() => document.querySelector('.node[data-id="14"]').click()); await new Promise((r) => setTimeout(r, 600));
const fi = await p.evaluate(() => __arrow.nextFree()); const fq = await p.evaluate((i) => __arrow.headPoint(i), fi);
await p.touchscreen.tap(fq.x, fq.y); await new Promise((r) => setTimeout(r, 140)); await p.screenshot({ path: OUT + 'level-14-sliding.png' });
await new Promise((r) => setTimeout(r, 900));
const bi = await p.evaluate(() => __arrow.blocked()); const bq = await p.evaluate((i) => __arrow.headPoint(i), bi);
await p.touchscreen.tap(bq.x, bq.y); await new Promise((r) => setTimeout(r, 200)); await p.screenshot({ path: OUT + 'level-14-bump.png' });
console.log('errors', JSON.stringify(errs)); await b.close();
