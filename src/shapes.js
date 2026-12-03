// Mystery silhouettes as vector primitives in a unit square (y down). Sequential ops: '+' adds, '-' cuts out.
const star = (cx, cy, R, r, n = 5) => { const p = []; for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + (i * Math.PI) / n, rr = i % 2 ? r : R; p.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); } return p; };
const C = (x, y, r, op = '+') => ({ t: 'c', x, y, r, op });
const E = (x, y, rx, ry, op = '+') => ({ t: 'e', x, y, rx, ry, op });
const P = (pts, op = '+') => ({ t: 'p', pts, op });
const R = (x, y, w, h, op = '+') => ({ t: 'r', x, y, w, h, op });
export const SHAPES = {
  house: { name: 'House', hue: 18, prims: [R(.2, .45, .6, .47), P([[.08, .5], [.5, .1], [.92, .5]]), R(.43, .64, .14, .28, '-'), R(.66, .16, .1, .2)] },
  heart: { name: 'Heart', hue: 346, prims: [C(.3, .36, .22), C(.7, .36, .22), P([[.09, .46], [.5, .93], [.91, .46]])] },
  star: { name: 'Star', hue: 46, prims: [P(star(.5, .54, .5, .22))] },
  moon: { name: 'Crescent Moon', hue: 48, prims: [C(.5, .5, .42), C(.7, .4, .32, '-')] },
  tree: { name: 'Pine Tree', hue: 140, prims: [P([[.5, .04], [.22, .42], [.78, .42]]), P([[.5, .24], [.14, .68], [.86, .68]]), R(.43, .66, .14, .28)] },
  fish: { name: 'Fish', hue: 200, prims: [E(.4, .5, .36, .24), P([[.68, .5], [.96, .24], [.96, .76]]), C(.24, .44, .04, '-')] },
  cat: { name: 'Cat', hue: 28, prims: [C(.5, .6, .33), P([[.17, .46], [.19, .06], [.46, .3]]), P([[.83, .46], [.81, .06], [.54, .3]]), C(.38, .56, .05, '-'), C(.62, .56, .05, '-')] },
  rocket: { name: 'Rocket', hue: 4, prims: [E(.5, .44, .17, .38), P([[.34, .55], [.12, .84], [.36, .78]]), P([[.66, .55], [.88, .84], [.64, .78]]), P([[.4, .8], [.5, .98], [.6, .8]]), C(.5, .33, .075, '-')] },
  mushroom: { name: 'Mushroom', hue: 8, prims: [E(.5, .46, .44, .36), R(0, .5, 1, .5, '-'), R(.35, .48, .3, .44), C(.34, .3, .06, '-'), C(.62, .26, .05, '-'), C(.72, .42, .045, '-')] },
  crown: { name: 'Crown', hue: 45, prims: [P([[.08, .82], [.08, .28], [.3, .5], [.5, .16], [.7, .5], [.92, .28], [.92, .82]])] },
  apple: { name: 'Apple', hue: 356, prims: [E(.5, .6, .4, .34), C(.5, .3, .08, '-'), P([[.5, .3], [.58, .05], [.74, .16]])] },
  butterfly: { name: 'Butterfly', hue: 285, prims: [E(.27, .33, .25, .26), E(.73, .33, .25, .26), E(.3, .72, .18, .2), E(.7, .72, .18, .2), R(.46, .16, .08, .72)] },
  key: { name: 'Golden Key', hue: 44, prims: [C(.25, .5, .22), C(.25, .5, .09, '-'), R(.4, .45, .56, .1), R(.74, .53, .08, .17), R(.87, .53, .08, .12)] },
  flower: { name: 'Flower', hue: 320, prims: [C(.5, .24, .17), C(.74, .4, .17), C(.65, .66, .17), C(.35, .66, .17), C(.26, .4, .17), C(.5, .46, .1, '-'), R(.47, .6, .06, .35), E(.66, .8, .15, .07)] },
  duck: { name: 'Duck', hue: 52, prims: [C(.5, .28, .2), E(.46, .66, .4, .26), P([[.68, .27], [.95, .34], [.68, .42]]), C(.55, .24, .035, '-'), P([[.72, .6], [.98, .42], [.9, .72]])] },
  umbrella: { name: 'Umbrella', hue: 262, prims: [E(.5, .44, .46, .36), R(0, .44, 1, .6, '-'), R(.47, .44, .06, .42), C(.4, .86, .09), C(.4, .86, .035, '-'), R(.31, .8, .09, .1, '-')] },
  icecream: { name: 'Ice Cream', hue: 330, prims: [C(.5, .32, .26), P([[.26, .42], [.74, .42], [.5, .97]]), C(.36, .3, .04, '-'), C(.6, .24, .04, '-')] },
  gem: { name: 'Diamond', hue: 190, prims: [P([[.2, .18], [.8, .18], [.96, .4], [.5, .94], [.04, .4]])] },
  cloud: { name: 'Cloud', hue: 205, prims: [C(.3, .6, .2), C(.5, .42, .25), C(.72, .58, .2), R(.3, .58, .42, .22)] },
  letterA: { name: 'Letter A', hue: 160, prims: [P([[.06, .95], [.4, .05], [.6, .05], [.94, .95], [.72, .95], [.64, .72], [.36, .72], [.28, .95]]), P([[.42, .56], [.58, .56], [.5, .3]], '-')] },
  letterH: { name: 'Letter H', hue: 175, prims: [R(.12, .08, .22, .84), R(.66, .08, .22, .84), R(.12, .4, .76, .2)] },
  letterT: { name: 'Letter T', hue: 120, prims: [R(.08, .1, .84, .22), R(.39, .1, .22, .84)] },
  letterE: { name: 'Letter E', hue: 20, prims: [R(.15, .08, .22, .84), R(.15, .08, .72, .2), R(.15, .4, .56, .2), R(.15, .72, .72, .2)] },
  diamondSuit: { name: 'Kite', hue: 300, prims: [P([[.5, .04], [.86, .4], [.5, .76], [.14, .4]]), R(.47, .76, .06, .2)] },
  bolt: { name: 'Lightning Bolt', hue: 50, prims: [P([[.58, .02], [.2, .56], [.46, .56], [.36, .98], [.8, .4], [.52, .4], [.7, .02]])] },
  ghost: { name: 'Ghost', hue: 255, prims: [C(.5, .4, .38), R(.12, .4, .76, .5), C(.36, .4, .06, '-'), C(.64, .4, .06, '-'), P([[.12, .86], [.2, .96], [.3, .86], [.4, .96], [.5, .86], [.6, .96], [.7, .86], [.8, .96], [.88, .86]])] },
};

function pip(pts, x, y) { let inside = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside; } return inside; }
export function hit(p, x, y) {
  switch (p.t) {
    case 'c': return (x - p.x) ** 2 + (y - p.y) ** 2 <= p.r * p.r;
    case 'e': return ((x - p.x) / p.rx) ** 2 + ((y - p.y) / p.ry) ** 2 <= 1;
    case 'r': return x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h;
    case 'p': return pip(p.pts, x, y);
  }
}
export const inShape = (shape, x, y) => { let v = false; for (const p of shape.prims) if (hit(p, x, y)) v = p.op === '+'; return v; };
// Rasterise to an N x N grid, then crop to the bounding box. Returns {rows, cols, cells:[[r,c]...]}
export function raster(key, N) {
  const sh = SHAPES[key]; const set = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    let n = 0; for (const [dx, dy] of [[.25, .25], [.75, .25], [.25, .75], [.75, .75], [.5, .5]]) if (inShape(sh, (c + dx) / N, (r + dy) / N)) n++;
    if (n >= 3) set.push([r, c]);
  }
  const r0 = Math.min(...set.map((s) => s[0])), c0 = Math.min(...set.map((s) => s[1]));
  const cells = set.map(([r, c]) => [r - r0, c - c0]);
  return { rows: Math.max(...cells.map((s) => s[0])) + 1, cols: Math.max(...cells.map((s) => s[1])) + 1, cells };
}
// Draw the coloured reveal image into a canvas 2D context box (x,y,size).
export function drawShape(g, key, x, y, size, t = 0) {
  const sh = SHAPES[key]; const cv = document.createElement('canvas'); const S = Math.round(size * (window.devicePixelRatio || 1)); cv.width = cv.height = S; const c = cv.getContext('2d');
  const path = (p) => { c.beginPath(); if (p.t === 'c') c.arc(p.x * S, p.y * S, p.r * S, 0, 7); else if (p.t === 'e') c.ellipse(p.x * S, p.y * S, p.rx * S, p.ry * S, 0, 0, 7); else if (p.t === 'r') c.rect(p.x * S, p.y * S, p.w * S, p.h * S); else { p.pts.forEach(([a, b], i) => (i ? c.lineTo(a * S, b * S) : c.moveTo(a * S, b * S))); c.closePath(); } };
  for (const p of sh.prims) { c.globalCompositeOperation = p.op === '+' ? 'source-over' : 'destination-out'; c.fillStyle = '#fff'; path(p); c.fill(); }
  c.globalCompositeOperation = 'source-in'; const gr = c.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, `hsl(${sh.hue},95%,68%)`); gr.addColorStop(1, `hsl(${(sh.hue + 24) % 360},90%,52%)`); c.fillStyle = gr; c.fillRect(0, 0, S, S);
  c.globalCompositeOperation = 'source-atop'; const hl = c.createLinearGradient(0, 0, S, S); hl.addColorStop(0, 'rgba(255,255,255,.55)'); hl.addColorStop(.45, 'rgba(255,255,255,0)'); c.fillStyle = hl; c.fillRect(0, 0, S, S);
  g.drawImage(cv, x, y, size, size);
}
// smallest raster resolution whose cropped bounding box has max side >= D
export function fitN(key, D) { for (let N = 3; N < 60; N++) { const r = raster(key, N); if (Math.max(r.rows, r.cols) >= D) return N; } return 60; }
// smallest resolution giving at least `target` cells, keeping the bounding box within maxSide
export function fitCells(key, target, maxSide = 13) { let best = 3; for (let N = 3; N < 60; N++) { const r = raster(key, N); if (Math.max(r.rows, r.cols) > maxSide) break; best = N; if (r.cells.length >= target) break; } return best; }
