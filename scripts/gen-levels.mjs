// Generates src/levels.json: 40 solvable levels with rising difficulty. Run: node scripts/gen-levels.mjs
import fs from 'fs';
import { generate, solve } from '../src/gen.js';
import { fitCells, raster } from '../src/shapes.js';
const ORDER1 = ['house', 'heart', 'tree', 'fish', 'star', 'moon', 'cat', 'apple', 'rocket', 'mushroom', 'gem', 'duck', 'cloud', 'crown', 'icecream', 'flower', 'butterfly', 'key', 'umbrella', 'bolt'];
const ORDER2 = ['letterA', 'ghost', 'rocket', 'cat', 'heart', 'butterfly', 'star', 'fish', 'crown', 'duck', 'letterH', 'flower', 'mushroom', 'key', 'diamondSuit', 'tree', 'house', 'umbrella', 'letterE', 'icecream'];
const TOTAL = 40, levels = [];
for (let k = 0; k < TOTAL; k++) {
  const shape = k < 20 ? ORDER1[k] : ORDER2[k - 20];
  const N = fitCells(shape, Math.round(14 + k * 2.5), 13);
  const maxLen = Math.min(5, 3 + Math.floor(k / 14)), minLen = k < 12 ? 1 : 2;
  const bias = -0.5 + (k / TOTAL) * 1.6;
  const L = generate({ shape, N, maxLen: k === 0 ? 3 : maxLen, minLen: k === 0 ? 1 : minLen, bias: k === 0 ? -0.9 : bias, seed: 100 + k });
  levels.push({ id: k + 1, ...L });
}
const score = (L) => L.arrows.length * 1.0 + L.arrows.reduce((a, b) => a + b.cells.length, 0) * 0.25;
levels.sort((a, b) => score(a) - score(b)); levels.forEach((L, i) => (L.id = i + 1));
fs.writeFileSync(new URL('../src/levels.json', import.meta.url), JSON.stringify(levels));
for (const L of levels) { const s = solve(L); console.log(String(L.id).padStart(2), L.shape.padEnd(12), `${L.rows}x${L.cols}`.padEnd(6), 'arrows', String(L.arrows.length).padStart(3), 'cells', String(L.arrows.reduce((a, b) => a + b.cells.length, 0)).padStart(3), s.ok ? 'solvable' : 'UNSOLVABLE'); }
