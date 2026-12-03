// Generates src/levels.json: 40 solvable levels with rising difficulty. Run: node scripts/gen-levels.mjs
import fs from 'fs';
import { generate, solve } from '../src/gen.js';
import { fitCells, raster } from '../src/shapes.js';
const ORDER1 = ['house', 'heart', 'tree', 'fish', 'star', 'moon', 'cat', 'apple', 'rocket', 'mushroom', 'gem', 'duck', 'cloud', 'crown', 'icecream', 'flower', 'butterfly', 'key', 'umbrella', 'bolt'];
const ORDER2 = ['letterA', 'gem', 'mushroom', 'cloud', 'duck', 'apple', 'heart', 'crown', 'letterH', 'cat', 'flower', 'ghost', 'butterfly', 'house', 'letterE', 'duck', 'heart', 'cat', 'flower', 'butterfly'];
const TOTAL = 40, levels = [];
for (let k = 0; k < TOTAL; k++) {
  const shape = k < 20 ? ORDER1[k] : ORDER2[k - 20];
  const target = Math.round(40 + k * 11);                 // cells in the mask: ~60 -> ~450 (capped by the shape at 20x20)
  const maxSide = Math.min(20, Math.round(14 + k * 0.16));
  const N = fitCells(shape, target, maxSide);
  const lens = k < 14 ? [0.5, 0.4, 0.1] : k < 26 ? [0.6, 0.3, 0.1] : [0.75, 0.2, 0.05]; // arrow lengths 2 / 3 / 4, mostly short
  const bias = -0.3 + (k / TOTAL) * 1.4;
  const L = generate({ shape, N, lens, bias, seed: 100 + k });
  levels.push({ id: k + 1, ...L });
}
const score = (L) => L.arrows.length;
levels.sort((a, b) => score(a) - score(b)); levels.forEach((L, i) => (L.id = i + 1));
fs.writeFileSync(new URL('../src/levels.json', import.meta.url), JSON.stringify(levels));
for (const L of levels) { const s = solve(L); console.log(String(L.id).padStart(2), L.shape.padEnd(12), `${L.rows}x${L.cols}`.padEnd(6), 'arrows', String(L.arrows.length).padStart(3), 'cells', String(L.arrows.reduce((a, b) => a + b.cells.length, 0)).padStart(3), s.ok ? 'solvable' : 'UNSOLVABLE'); }
