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

// Reverse construction ("peeling"): arrows are created in removal order. Each new arrow's head must be exposed
// (its ray crosses only cells already assigned to earlier arrows, or empty space), and its body grows backwards into the
// still-unassigned mask: first a straight run behind the head (so the head never sits right after a bend), then a winding walk.
// Every level is therefore solvable by construction and the mask is covered 100%.
export function generate({ shape, N, mean = 8, cap = 20, bias = 0, seed = 1 }) {
  const ras = raster(shape, N); const rng = mulberry(seed * 7919 + 13);
  const U = new Set(ras.cells.map(([r, c]) => r * 1000 + c)); const owner = new Map(); const arrows = [];
  const inB = (r, c) => r >= 0 && c >= 0 && r < ras.rows && c < ras.cols;
  while (U.size) {
    const cands = []; let tw = 0;
    for (const k of U) {
      const r = Math.floor(k / 1000), c = k % 1000;
      for (let d = 0; d < 4; d++) {
        const [dr, dc] = DIRS[d]; let rr = r + dr, cc = c + dc, ok = true; const seen = new Set();
        while (inB(rr, cc)) { const kk = rr * 1000 + cc; if (U.has(kk)) { ok = false; break; } const o = owner.get(kk); if (o !== undefined) seen.add(o); rr += dr; cc += dc; }
        if (!ok) continue;
        let run = 0; { let br = r - dr, bc = c - dc; while (run < 2 && U.has(br * 1000 + bc)) { run++; br -= dr; bc -= dc; } }
        const w = Math.exp(bias * seen.size) * (run >= 2 ? 1 : run === 1 ? 0.04 : 0.002); cands.push({ r, c, d, run, w }); tw += w;
      }
    }
    let x = rng() * tw, pick = cands[cands.length - 1]; for (const cd of cands) { x -= cd.w; if (x <= 0) { pick = cd; break; } }
    const { r: hr, c: hc, d } = pick; const [dr, dc] = DIRS[d];
    let T = Math.min(cap, 3 + Math.floor(-Math.log(1 - rng()) * Math.max(0.5, mean - 3))); if (pick.run < 2) T = Math.min(T, 1 + pick.run); // no room for a straight run: keep it tiny and straight
    const path = [[hr, hc]]; const inPath = new Set([hr * 1000 + hc]);
    const free = (r, c) => U.has(r * 1000 + c) && !inPath.has(r * 1000 + c);
    const push = (r, c) => { path.push([r, c]); inPath.add(r * 1000 + c); };
    for (let m = 0; m < 2 && path.length < T; m++) { const [lr, lc] = path[path.length - 1]; if (free(lr - dr, lc - dc)) push(lr - dr, lc - dc); else break; }
    let pd = d;
    while (path.length < T) {
      const [lr, lc] = path[path.length - 1]; const opts = [];
      for (let e = 0; e < 4; e++) { if (e === (pd + 2) % 4 && path.length > 1 && false) continue; const nr = lr - DIRS[e][0], nc = lc - DIRS[e][1]; if (!free(nr, nc)) continue; let deg = 0; for (const [ar, ac] of DIRS) if (free(nr + ar, nc + ac) && !(nr + ar === lr && nc + ac === lc)) deg++; opts.push({ nr, nc, e, w: (1 / (1 + deg) ** 2) * (e === pd ? 1 : 0.7) }); }
      if (!opts.length) break;
      let t2 = opts.reduce((a, b) => a + b.w, 0), y = rng() * t2, ch = opts[opts.length - 1]; for (const o of opts) { y -= o.w; if (y <= 0) { ch = o; break; } }
      push(ch.nr, ch.nc); pd = ch.e;
    }
    const cells = path.reverse(); const idx = arrows.length;
    for (const [r, c] of cells) { U.delete(r * 1000 + c); owner.set(r * 1000 + c, idx); }
    arrows.push({ cells, dir: d });
  }
  const level = { shape, N, r0: ras.r0, c0: ras.c0, rows: ras.rows, cols: ras.cols, arrows };
  absorbShort(level);
  return level;
}
// Glue leftover 1-2 cell arrows onto the tail of an adjacent arrow when that keeps the level solvable and the head straight.
function absorbShort(level) {
  const adj = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1;
  for (let pass = 0; pass < 3; pass++) {
    let changed = false;
    for (let i = 0; i < level.arrows.length; i++) {
      const sg = level.arrows[i]; if (!sg || sg.cells.length > 2) continue;
      for (let j = 0; j < level.arrows.length; j++) {
        const t = level.arrows[j]; if (i === j || !t || t.cells.length > 40) continue;
        for (const end of ['tail', 'head']) {
          if (end === 'head' && false) continue;
          if (end === 'tail') {
            // sg's cell nearest to t's tail becomes the new tail; for 2-cell sg, order so that it is a path ending at sg-cell adjacent to tail
            const cand = sg.cells.length === 1 ? [sg.cells] : [sg.cells, [...sg.cells].reverse()];
            for (const cs of cand) {
              if (!adj(cs[cs.length - 1], t.cells[0])) continue;
              const old = t.cells; t.cells = [...cs, ...old]; const saved = level.arrows[i]; level.arrows[i] = null;
              const arrows = level.arrows.filter(Boolean); const test = { ...level, arrows };
              if (headOk(t) && solve(test).ok) { changed = true; level.arrows = arrows; return absorbShort(level); }
              t.cells = old; level.arrows[i] = saved;
            }
          }
        }
      }
    }
    if (!changed) break;
  }
}
// head must continue the last straight run: last two steps share the head direction (len>=3), one step for len 2
export function headOk(a) {
  const n = a.cells.length; if (n === 1) return true; const [dr, dc] = DIRS[a.dir];
  const step = (i) => [a.cells[i][0] - a.cells[i - 1][0], a.cells[i][1] - a.cells[i - 1][1]];
  const ok1 = step(n - 1)[0] === dr && step(n - 1)[1] === dc; if (n === 2) return ok1;
  return ok1 && step(n - 2)[0] === dr && step(n - 2)[1] === dc;
}
