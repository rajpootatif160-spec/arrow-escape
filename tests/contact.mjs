// Start-state screenshot of every level -> contact sheet inputs in OUT/levels/NN.png (phone viewport)
import { chromium } from 'playwright';
import fs from 'fs';
const OUT = process.env.OUT || '/workspace/arrow-shots/v4/'; fs.mkdirSync(OUT + 'levels/', { recursive: true });
const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); const p = await c.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await p.goto(process.env.URL || 'http://localhost:4191/', { waitUntil: 'networkidle' });
const n = await p.evaluate(() => __arrow.levels());
for (let id = 1; id <= n; id++) { await p.evaluate((id) => __arrow.start(id), id); await new Promise((r) => setTimeout(r, 350)); const box = await p.locator('#board').boundingBox(); await p.screenshot({ path: OUT + `levels/${String(id).padStart(2, '0')}.png`, clip: { x: 0, y: box.y, width: 390, height: box.height } }); }
console.log('levels shot', n, 'errors', JSON.stringify(errs)); await b.close();
