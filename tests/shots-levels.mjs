import { chromium } from 'playwright';
const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); const p = await c.newPage();
await p.goto(process.env.URL || 'http://localhost:4191/'); await p.evaluate(() => localStorage.setItem('arrowescape-v1', JSON.stringify({ stars: Object.fromEntries(Array.from({ length: 39 }, (_, i) => [i + 1, 3])) }))); await p.reload();
for (const id of [1, 8, 20, 29, 40]) { if (await p.isVisible('#bMap')) await p.click('#bMap'); await p.waitForSelector('.node'); await p.click(`.node[data-id="${id}"]`, { force: true }); await new Promise((r) => setTimeout(r, 600)); await p.screenshot({ path: `/tmp/lv${id}.png` }); await p.click('#gBack'); }
await b.close();
