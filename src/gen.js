// Level generation (reverse placement) + solver. Pure JS; runs in node and the browser.
import { raster } from './shapes.js';
export const DIRS = [[-1, 0], [0, 1], [1, 0], [0, -1]]; // 0 up, 1 right, 2 down, 3 left
export function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ray cells from the head cell outward (excluding the head) until the board edge
export function rayCells(level, a) { const [hr, hc] = a.cells[a.cells.length - 1]; const [dr, dc] = DIRS[a.dir]; const out = []; let r = hr + dr, c = hc + dc; while (r >= 0 && c >= 0 && r < level.rows && c < level.cols) { out.push([r, c]); r += dr; c += dc; } return out; }
export function occupancy(level, alive) { const g = new Map(); level.arrows.forEach((a, i) => { if (alive.has(i)) a.cells.forEach(([r, c]) => g.set(r * 1000 + c, i)); }); return g; }
// index of first blocking arrow along the ray (or -1) and number of free cells before it
export function blocker(level, i, alive, occ = occupancy(level, alive)) { const ray = rayCells(level, level.arrows[i]); for (let k = 0; k < ray.length; k++) { const o = occ.get(ray[k][0] * 1000 + ray[k][1]); if (o !== undefined && o !== i) return { by: o, gap: k }; } return { by: -1, gap: ray.length }; }
// An arrow's head cell is cells[last]; its ray must not hit its own body
const selfBlock = (level, a) => { const own = new Set(a.cells.map(([r, c]) => r * 1000 + c)); return rayCells(level, a).some(([r, c]) => own.has(r * 1000 + c)); };

// Greedy solver: removing a free arrow never blocks another one, so greedy completes iff solvable.
export function solve(level) {
  const alive = new Set(level.arrows.map((_, i) => i)); const order = [];
  for (let progress = true; progress && alive.size;) {
    progress = false; const occ = occupancy(level, alive);
    for (const i of [...alive]) if (!selfBlock(level, level.arrows[i]) && blocker(level, i, alive, occ).by === -1) { alive.delete(i); order.push(i); progress = true; for (const [r, c] of level.arrows[i].cells) occ.delete(r * 1000 + c); }
  }
  return { ok: alive.size === 0, order, stuck: [...alive] };
}

function partition(cells, rng, lens) {
  const free = new Set(cells.map(([r, c]) => r * 1000 + c)); const nb = (k) => DIRS.map(([dr, dc]) => (Math.floor(k / 1000) + dr) * 1000 + (k % 1000) + dc).filter((x) => free.has(x));
  const snakes = [];
  while (free.size) {
    let best = [], bn = 9; for (const k of free) { const n = nb(k).length; if (n < bn) { bn = n; best = [k]; } else if (n === bn) best.push(k); }
    let cur = best[Math.floor(rng() * best.length)]; free.delete(cur); const snake = [cur];
    let target = 2; { let x = rng() * (lens[0] + lens[1] + lens[2]); target = x < lens[0] ? 2 : x < lens[0] + lens[1] ? 3 : 4; }
    while (snake.length < target) { const ns = nb(cur); if (!ns.length) break; ns.sort((a, b) => nb(a).length - nb(b).length || rng() - 0.5); cur = rng() < 0.7 ? ns[0] : ns[Math.floor(rng() * ns.length)]; free.delete(cur); snake.push(cur); }
    snakes.push(snake.map((k) => [Math.floor(k / 1000), k % 1000]));
  }
  return snakes;
}

// Build a level: tile the silhouette with snakes, then choose each arrow's head/direction in removal order so it is always solvable.
export function generate({ shape, N, lens = [0.6, 0.3, 0.1], bias = 0, seed = 1 }) {
  const ras = raster(shape, N);
  for (let attempt = 0; attempt < 400; attempt++) {
    const rng = mulberry(seed * 7919 + attempt * 104729);
    const snakes = partition(ras.cells, rng, lens);
    const owner = new Map(); snakes.forEach((s, i) => s.forEach(([r, c]) => owner.set(r * 1000 + c, i)));
    const assigned = new Set(); const arrows = new Array(snakes.length); let fail = false;
    while (assigned.size < snakes.length) {
      const cands = [];
      snakes.forEach((s, i) => {
        if (assigned.has(i)) return;
        const ends = s.length === 1 ? [s] : [s, [...s].reverse()];
        for (const cells of ends) {
          const [hr, hc] = cells[cells.length - 1], prev = cells.length > 1 ? cells[cells.length - 2] : null;
          for (let d = 0; d < 4; d++) {
            const [dr, dc] = DIRS[d]; if (prev && prev[0] === hr + dr && prev[1] === hc + dc) continue;
            let r = hr + dr, c = hc + dc, ok = true, blockers = 0; const seen = new Set();
            while (r >= 0 && c >= 0 && r < ras.rows && c < ras.cols) { const o = owner.get(r * 1000 + c); if (o !== undefined) { if (o === i || !assigned.has(o)) { ok = false; break; } if (!seen.has(o)) { seen.add(o); blockers++; } } r += dr; c += dc; }
            if (ok) cands.push({ i, cells, dir: d, w: Math.exp(bias * blockers) * (1 + rng() * 0.5) });
          }
        }
      });
      if (!cands.length) { fail = true; break; }
      let tot = cands.reduce((a, b) => a + b.w, 0), x = rng() * tot, pick = cands[cands.length - 1]; for (const cd of cands) { x -= cd.w; if (x <= 0) { pick = cd; break; } }
      arrows[pick.i] = { cells: pick.cells, dir: pick.dir }; assigned.add(pick.i);
    }
    if (fail) continue;
    const level = { shape, rows: ras.rows, cols: ras.cols, arrows };
    if (solve(level).ok) return level;
  }
  throw new Error('could not generate ' + shape + ' N=' + N);
}
