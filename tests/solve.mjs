// Verifies every shipped level is solvable with the independent greedy solver, and structurally valid.
import fs from 'fs';
import { solve, rayCells, DIRS } from '../src/gen.js';
const levels = JSON.parse(fs.readFileSync(new URL('../src/levels.json', import.meta.url)));
let okN = 0, bad = [];
for (const L of levels) {
  let valid = true; const seen = new Set();
  for (const a of L.arrows) for (const [r, c] of a.cells) { const k = r * 1000 + c; if (seen.has(k) || r < 0 || c < 0 || r >= L.rows || c >= L.cols) valid = false; seen.add(k); }
  for (const a of L.arrows) for (let i = 1; i < a.cells.length; i++) if (Math.abs(a.cells[i][0] - a.cells[i - 1][0]) + Math.abs(a.cells[i][1] - a.cells[i - 1][1]) !== 1) valid = false;
  const s = solve(L); if (s.ok && valid) okN++; else bad.push(L.id);
  console.log(`L${String(L.id).padStart(2)} ${L.shape.padEnd(12)} ${L.rows}x${L.cols} arrows=${String(L.arrows.length).padStart(2)} ${s.ok && valid ? 'SOLVABLE' : 'FAIL'}  order=${s.order.slice(0, 6).join(',')}...`);
}
console.log(`\nsolvable levels: ${okN}/${levels.length}${bad.length ? ' FAILED: ' + bad : ''}`);
const uniq = new Set(levels.map((l) => l.shape)); console.log('distinct shapes:', uniq.size);
process.exit(okN === levels.length && levels.length >= 30 ? 0 : 1);
