// Verifies every shipped level: solvable (independent greedy solver), 100% mask coverage, no overlaps, no head right after a bend.
import fs from 'fs';
import { solve, headOk, DIRS } from '../src/gen.js';
import { raster } from '../src/shapes.js';
const levels = JSON.parse(fs.readFileSync(new URL('../src/levels.json', import.meta.url)));
let outside = 0, okN = 0, bad = [], bent = 0, headBad = 0, singles = 0, totalArrows = 0; const lens = [];
for (const L of levels) {
  const mask = new Set(raster(L.shape, L.N).cells.map(([r, c]) => r * 1000 + c)); const seen = new Set(); let valid = true;
  for (const a of L.arrows) {
    lens.push(a.cells.length); if (a.cells.length === 1) singles++;
    for (const [r, c] of a.cells) { const k = r * 1000 + c; if (!mask.has(k)) outside++; if (seen.has(k) || !mask.has(k)) valid = false; seen.add(k); }
    for (let i = 1; i < a.cells.length; i++) if (Math.abs(a.cells[i][0] - a.cells[i - 1][0]) + Math.abs(a.cells[i][1] - a.cells[i - 1][1]) !== 1) valid = false;
    if (!headOk(a)) headBad++;
    const n = a.cells.length; if (n >= 2) { const [dr, dc] = DIRS[a.dir]; const h = a.cells[n - 1], p = a.cells[n - 2]; if (h[0] - p[0] !== dr || h[1] - p[1] !== dc) headBad++; }
  }
  totalArrows += L.arrows.length;
  const coverage = seen.size / mask.size; if (coverage !== 1) valid = false;
  const s = solve(L); if (s.ok && valid) okN++; else bad.push(L.id);
  console.log(`L${String(L.id).padStart(2)} ${L.shape.padEnd(10)} ${L.rows}x${L.cols} mask=${String(mask.size).padStart(3)} arrows=${String(L.arrows.length).padStart(3)} coverage=${(coverage * 100).toFixed(0)}% ${s.ok && valid ? 'SOLVABLE' : 'FAIL'}`);
}
lens.sort((a, b) => a - b); const med = lens[Math.floor(lens.length / 2)], mx = lens[lens.length - 1], avg = lens.reduce((a, b) => a + b, 0) / lens.length;
console.log(`\nsolvable levels with 100% coverage: ${okN}/${levels.length}${bad.length ? ' FAILED: ' + bad : ''}`);
console.log(`arrow cells outside the mask: ${outside}`);
console.log(`heads directly after a bend: ${headBad}  (single-cell arrows: ${singles} of ${totalArrows})`);
console.log(`arrow length (cells): median=${med} mean=${avg.toFixed(1)} max=${mx}  p90=${lens[Math.floor(lens.length * 0.9)]}`);
const byRange = [[1, 10], [11, 20], [21, 30], [31, 40]].map(([a, b]) => { const s = levels.filter((l) => l.id >= a && l.id <= b); const n = s.map((l) => l.arrows.length); return `L${a}-${b}: ${Math.min(...n)}-${Math.max(...n)} arrows, up to ${Math.max(...s.map((l) => Math.max(l.rows, l.cols)))} cells wide`; });
console.log(byRange.join('\n')); console.log('distinct shapes:', new Set(levels.map((l) => l.shape)).size);
console.log('shape order:', levels.map((l) => `${l.id}:${l.shape}`).join(' '));
process.exit(okN === levels.length && headBad === 0 && outside === 0 && levels.length >= 30 ? 0 : 1);
