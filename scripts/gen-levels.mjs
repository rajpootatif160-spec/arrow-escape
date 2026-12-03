// Generates src/levels.json: 40 solvable levels with rising difficulty. Run: node scripts/gen-levels.mjs
import fs from 'fs';
import { generate, solve } from '../src/gen.js';
import { fitCells, raster } from '../src/shapes.js';
// authored ramp: bold, simple silhouettes first, more detailed ones later (grid side grows 18 -> 30 cells)
const ORDER = ['heart', 'star', 'house', 'moon', 'apple', 'tree', 'gem', 'cloud', 'letterT', 'bolt',
  'fish', 'snowman', 'bell', 'mushroom', 'cat', 'crown', 'pawprint', 'key', 'letterH', 'ghost',
  'duck', 'umbrella', 'rocket', 'butterfly', 'flower', 'letterA', 'letterE', 'cat', 'fish', 'mushroom',
  'duck', 'butterfly', 'ghost', 'rocket', 'flower', 'snowman', 'bell', 'pawprint', 'umbrella', 'cat'];
const TOTAL = 40, levels = [];
for (let k = 0; k < TOTAL; k++) {
  const shape = ORDER[k];
  const side = Math.round(18 + (k * 12) / 39);                 // grid side: 18 -> 30 cells
  const N = fitCells(shape, 1e9, side);
  const L = generate({ shape, N, mean: 7 + k * 0.2, cap: Math.round(12 + k * 0.4), bias: -0.3 + (k / TOTAL) * 0.9, seed: 100 + k });
  levels.push({ id: k + 1, ...L });
}
fs.writeFileSync(new URL('../src/levels.json', import.meta.url), JSON.stringify(levels));
for (const L of levels) { const s = solve(L); console.log(String(L.id).padStart(2), L.shape.padEnd(12), `${L.rows}x${L.cols}`.padEnd(6), 'arrows', String(L.arrows.length).padStart(3), 'cells', String(L.arrows.reduce((a, b) => a + b.cells.length, 0)).padStart(3), s.ok ? 'solvable' : 'UNSOLVABLE'); }
