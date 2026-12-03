import '@fontsource/fredoka/latin-500.css';
import '@fontsource/fredoka/latin-700.css';
import './style.css';
import levels from './levels.json';
import { DIRS, blocker, occupancy, rayCells, solve } from './gen.js';
import { SHAPES, drawShape } from './shapes.js';
import { sfx, isMuted, setMuted, isMusic, setMusic, unlock } from './sound.js';

const $ = (s, r = document) => r.querySelector(s);
const ICON = {
  back: '<svg viewBox="0 0 24 24"><path d="M15.5 4.5 8 12l7.5 7.5-2 2L4 12l9.5-9.5z"/></svg>',
  undo: '<svg viewBox="0 0 24 24"><path d="M12.5 5c-2.4 0-4.6.9-6.2 2.4L3 4v8h8L7.8 8.8A7 7 0 0 1 12.5 7c3.2 0 5.9 2.2 6.8 5.2l2.3-.8A9.2 9.2 0 0 0 12.5 5z"/></svg>',
  hint: '<svg viewBox="0 0 24 24"><path d="M12 2a7 7 0 0 0-4 12.7V17a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.3A7 7 0 0 0 12 2zM9 20h6v1.5a1.5 1.5 0 0 1-1.5 1.5h-3A1.5 1.5 0 0 1 9 21.5z"/></svg>',
  restart: '<svg viewBox="0 0 24 24"><path d="M12 4a8 8 0 1 0 7.7 10h-2.1A6 6 0 1 1 12 6c1.7 0 3.1.7 4.2 1.8L13 11h8V3l-2.9 2.9A8 8 0 0 0 12 4z"/></svg>',
  sound: '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 4V5L7 9zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>',
  mute: '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 4V5L7 9zm13.6 3 2.7-2.7-1.4-1.4-2.7 2.7-2.7-2.7-1.4 1.4 2.7 2.7-2.7 2.7 1.4 1.4 2.7-2.7 2.7 2.7 1.4-1.4z"/></svg>',
  music: '<svg viewBox="0 0 24 24"><path d="M12 3v10.6A4 4 0 1 0 14 17V7h4V3z"/></svg>',
  lock: '<svg class="lk" viewBox="0 0 24 24"><path d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5zm-3 8V7a3 3 0 0 1 6 0v3z"/></svg>',
};
const HEART = (cls = '') => `<svg class="${cls}" viewBox="0 0 32 32"><path d="M16 29C5 21 2 15 2 10.5A7.5 7.5 0 0 1 16 7a7.5 7.5 0 0 1 14 3.5C30 15 27 21 16 29z" fill="url(#hg)" stroke="#fff" stroke-opacity=".6" stroke-width="1.5"/><ellipse cx="9.5" cy="10" rx="3" ry="2" fill="#fff" opacity=".5" transform="rotate(-30 9.5 10)"/></svg>`;
const STAR = (cls = '') => `<svg class="${cls}" viewBox="0 0 32 32"><path d="M16 2.5l3.9 8.6 9.4 1-7 6.3 2 9.3L16 22.9 7.7 27.7l2-9.3-7-6.3 9.4-1z" fill="url(#sg)" stroke="#fff" stroke-opacity=".7" stroke-width="1.5" stroke-linejoin="round"/></svg>`;

/* ---------- progress ---------- */
const KEY = 'arrowescape-v1';
let save = { stars: {} };
try { save = Object.assign({ stars: {} }, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { }
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };
const stars = (id) => save.stars[id] || 0;
const unlocked = (id) => id === 1 || stars(id - 1) > 0;
const nextLevel = () => (levels.find((l) => !stars(l.id)) || levels[levels.length - 1]).id;
const totalStars = () => Object.values(save.stars).reduce((a, b) => a + b, 0);

/* ---------- shell ---------- */
const app = $('#app');
app.innerHTML = `
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="hg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8fb8"/><stop offset="1" stop-color="#ff3d7f"/></linearGradient><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe680"/><stop offset="1" stop-color="#ffb21f"/></linearGradient></defs></svg>
<section class="screen" id="menu">
  <div class="logo"><div class="a">Arrow</div><div class="b">Escape</div><small>Tap arrows. Solve the mystery shape.</small></div>
  <div class="hero" id="hero"></div>
  <div class="menubtns"><button class="btn" id="bPlay">Play</button><button class="btn alt" id="bMap">Levels</button>
    <div class="toggles"><button class="ibtn" id="tSnd" aria-label="Sound"></button><button class="ibtn" id="tMus" aria-label="Music"></button></div></div>
  <div class="foot">${levels.length} mystery levels · sounds by Kenney (CC0)</div>
</section>
<section class="screen" id="map">
  <div class="topbar"><button class="ibtn" id="mBack" aria-label="Back">${ICON.back}</button><h2>Mystery Map</h2><div class="pill">${STAR()}<span id="mStars">0</span></div></div>
  <div id="mapscroll"><div id="mapin"></div></div>
</section>
<section class="screen" id="game">
  <div class="hud"><button class="ibtn" id="gBack" aria-label="Back">${ICON.back}</button>
    <div class="mid"><div class="lv" id="gLv">Level 1</div><div class="mys">Mystery shape: ???</div></div>
    <button class="ibtn" id="gSnd" aria-label="Sound"></button></div>
  <div class="hud2"><div class="hearts" id="hearts"></div><div class="prog" id="prog"></div></div>
  <div id="boardwrap"><canvas id="board"></canvas><div id="zoomBox"><button class="ibtn" id="zIn" aria-label="Zoom in">+</button><button class="ibtn" id="zOut" aria-label="Zoom out">&minus;</button></div></div>
  <div class="tip" id="tip"></div>
  <div class="bar">
    <button class="tool" id="bUndo">${ICON.undo}<span>Undo</span></button>
    <button class="tool" id="bHint">${ICON.hint}<span>Hint</span><b class="cnt" id="hintCnt">3</b></button>
    <button class="tool" id="bRestart">${ICON.restart}<span>Restart</span></button>
  </div>
  <div class="modal" id="mWin"><div class="sheet"><div class="sub">Mystery solved!</div><div class="reveal"><canvas id="revCv"></canvas></div><div class="name" id="revName"></div>
    <div class="stars" id="winStars"></div><div class="row"><button class="btn sm alt" id="wMap">Map</button><button class="btn sm" id="wReplay">Replay</button><button class="btn sm green" id="wNext">Next</button></div></div></div>
  <div class="modal" id="mLose"><div class="sheet"><h3>Out of hearts!</h3><div class="sub">The arrows crashed too many times.</div><div style="font-size:64px;margin:6px 0 10px">${HEART().replace('class=""', 'style="width:84px;height:84px;filter:grayscale(1) brightness(.6)"')}</div><div class="row"><button class="btn sm alt" id="lMap">Map</button><button class="btn sm" id="lRetry">Try again</button></div></div></div>
</section>`;
const screens = { menu: $('#menu'), map: $('#map'), game: $('#game') };
function show(name) { for (const [k, el] of Object.entries(screens)) el.classList.toggle('on', k === name); if (name === 'map') buildMap(); if (name === 'menu') refreshMenu(); }
const refreshToggles = () => {
  for (const id of ['#tSnd', '#gSnd']) { const b = $(id); b.innerHTML = isMuted() ? ICON.mute : ICON.sound; b.classList.toggle('off', isMuted()); }
  const m = $('#tMus'); m.innerHTML = ICON.music; m.classList.toggle('off', !isMusic());
};
function refreshMenu() { $('#bPlay').textContent = stars(1) ? `Continue · Level ${nextLevel()}` : 'Play'; refreshToggles(); }
// decorative floating arrows on the menu
const heroCols = ['#ff5c9e', '#7c5cff', '#3ddcb0', '#ffc83d', '#4cc3ff'];
$('#hero').innerHTML = heroCols.map((c, i) => `<i style="background:${c};color:${c};left:${[20, 70, 10, 90, 45][i]}px;top:${i * 38}px;width:${[90, 70, 100, 60, 80][i]}px;animation-delay:${-i * 0.7}s"></i>`).join('');
const click = () => { unlock(); sfx.click(); };
$('#bPlay').onclick = () => { click(); startLevel(nextLevel()); };
$('#bMap').onclick = () => { click(); show('map'); };
$('#mBack').onclick = () => { click(); show('menu'); };
$('#gBack').onclick = () => { click(); show('map'); };
$('#tSnd').onclick = $('#gSnd').onclick = () => { setMuted(!isMuted()); unlock(); refreshToggles(); sfx.click(); };
$('#tMus').onclick = () => { unlock(); setMusic(!isMusic()); refreshToggles(); sfx.click(); };
document.addEventListener('pointerdown', () => unlock(), { once: true });

/* ---------- level map ---------- */
function buildMap() {
  const n = levels.length, gap = 112, top = 70, H = top * 2 + (n - 1) * gap;
  const mapin = $('#mapin'); mapin.style.height = H + 'px';
  const xs = (i) => 50 + Math.sin(i * 0.95) * 27, ys = (i) => H - top - i * gap;
  let d = ''; const W = 460;
  levels.forEach((_, i) => { const x = (xs(i) / 100) * W, y = ys(i); d += (i ? ` Q ${((xs(i - 1) + xs(i)) / 200) * W + (i % 2 ? 40 : -40)} ${(ys(i - 1) + y) / 2} ${x} ${y}` : `M ${x} ${y}`); });
  let html = `<svg class="path" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><path d="${d}" fill="none" stroke="#ffffff30" stroke-width="10" stroke-linecap="round" stroke-dasharray="1 20"/></svg>`;
  const cur = nextLevel();
  levels.forEach((l, i) => {
    const s = stars(l.id), open = unlocked(l.id), st = s ? 'done' : open ? 'cur' : 'lock';
    html += `<button class="node ${st}" data-id="${l.id}" style="left:${xs(i)}%;top:${ys(i)}px" ${open ? '' : 'disabled'} aria-label="Level ${l.id}">${s ? `<canvas width="120" height="120" data-shape="${l.shape}"></canvas>` : open ? l.id : ICON.lock}<span class="num">${l.id}</span>${s ? `<span class="stars">${[0, 1, 2].map((k) => (k < s ? STAR() : STAR('x').replace('<svg', '<svg style="filter:grayscale(1) opacity(.35)"'))).join('')}</span>` : ''}</button>`;
  });
  mapin.innerHTML = html;
  mapin.querySelectorAll('canvas[data-shape]').forEach((c) => drawShape(c.getContext('2d'), c.dataset.shape, 6, 6, 108));
  mapin.querySelectorAll('.node:not(.lock)').forEach((b) => (b.onclick = () => { click(); startLevel(+b.dataset.id); }));
  $('#mStars').textContent = `${totalStars()}/${n * 3}`;
  const sc = $('#mapscroll'); requestAnimationFrame(() => { sc.scrollTop = Math.max(0, ys(cur - 1) - sc.clientHeight / 2); });
}

/* ---------- game ---------- */
const PAL = [[340, 90, 62], [262, 85, 66], [160, 70, 48], [42, 98, 56], [200, 90, 56], [18, 95, 60], [310, 75, 62], [100, 62, 50]];
const hsl = (c, dl = 0, a = 1) => `hsla(${c[0]},${c[1]}%,${Math.max(5, Math.min(95, c[2] + dl))}%,${a})`;
const cv = $('#board'), ctx = cv.getContext('2d'), fx = $('#fx'), fctx = fx.getContext('2d');
let G = null, cell = 40, DPR = 1, parts = [], raf = 0;
const ease = (t) => t * t;

function startLevel(id) {
  const L = levels.find((l) => l.id === id); if (!L) return;
  const arrows = L.arrows.map((a, i) => ({ ...a, i, color: 0, anim: null, gone: false, path: buildPath(a, L) }));
  // colour so touching arrows differ
  const own = new Map(); arrows.forEach((a) => a.cells.forEach(([r, c]) => own.set(r * 1000 + c, a.i)));
  arrows.forEach((a) => { const bad = new Set(); a.cells.forEach(([r, c]) => DIRS.forEach(([dr, dc]) => { const o = own.get((r + dr) * 1000 + c + dc); if (o !== undefined && o < a.i) bad.add(arrows[o].color); })); let k = (a.i * 3) % PAL.length; for (let t = 0; t < PAL.length && bad.has(k); t++) k = (k + 1) % PAL.length; a.color = k; });
  G = { L, arrows, alive: new Set(arrows.map((a) => a.i)), hearts: 3, hints: 3, history: [], over: false, hint: null, hintUntil: 0, shake: 0, flash: null, total: arrows.length };
  $('#gLv').textContent = `Level ${id}`;
  $('#tip').textContent = id <= 3 ? 'Tap an arrow to slide it out the way its big triangle points. Blocked arrows crash and cost a heart! Pinch to zoom, drag to move.' : '';
  $('#mWin').classList.remove('on'); $('#mLose').classList.remove('on');
  show('game'); refreshToggles(); renderHud(); layout(); loop();
}
function buildPath(a, L) {
  const pts = a.cells.map(([r, c]) => [c + 0.5, r + 0.5]); const [dc, dr] = [DIRS[a.dir][1], DIRS[a.dir][0]];
  const head = pts[pts.length - 1];
  if (pts.length === 1) pts.unshift([head[0] - dc * 0.3, head[1] - dr * 0.3]);
  const hi = pts.length - 1; const ray = rayCells(L, a).length; const M = ray + a.cells.length + 3;
  for (let k = 1; k <= M; k++) pts.push([head[0] + dc * k, head[1] + dr * k]);
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, cum, bodyLen: cum[hi], hi, ray, maxD: ray + 0.5 + cum[hi] + 1 };
}
function pointAt(P, s) { const { pts, cum } = P; s = Math.max(0, Math.min(cum[cum.length - 1], s)); let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const t = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]; }
function windowPts(P, d) { const a = d, b = d + P.bodyLen; const out = [pointAt(P, a)]; for (let i = 0; i < P.cum.length; i++) if (P.cum[i] > a + 1e-6 && P.cum[i] < b - 1e-6) out.push(P.pts[i]); out.push(pointAt(P, b)); return out; }

let view = { z: 1, ox: 0, oy: 0 }, cw = 300, ch = 400, W0 = 0, H0 = 0;
function layout() {
  if (!G) return;
  const wrap = $('#boardwrap'); cw = wrap.clientWidth; ch = wrap.clientHeight; if (!cw || !ch) return;
  const { rows, cols } = G.L; cell = Math.max(12, Math.min((cw - 12) / (cols + 1), (ch - 12) / (rows + 1), 64));
  DPR = Math.min(2.5, window.devicePixelRatio || 1);
  W0 = cell * (cols + 1); H0 = cell * (rows + 1);
  cv.style.width = cw + 'px'; cv.style.height = ch + 'px'; cv.width = Math.round(cw * DPR); cv.height = Math.round(ch * DPR);
  fx.width = innerWidth * DPR; fx.height = innerHeight * DPR;
  if (!G.viewInit || G.viewW !== cw || G.viewH !== ch) { view = { z: 1, ox: (cw - W0) / 2, oy: (ch - H0) / 2 }; G.viewInit = true; G.viewW = cw; G.viewH = ch; }
  clampView(); $('#zoomBox').style.display = G.L.rows * G.L.cols > 120 ? 'flex' : 'none';
}
function clampView() {
  const sw = W0 * view.z, sh = H0 * view.z;
  view.ox = sw <= cw ? (cw - sw) / 2 : Math.min(8, Math.max(cw - sw - 8, view.ox));
  view.oy = sh <= ch ? (ch - sh) / 2 : Math.min(8, Math.max(ch - sh - 8, view.oy));
}
function zoomAt(f, px, py) { const nz = Math.max(1, Math.min(4, view.z * f)); const k = nz / view.z; view.ox = px - (px - view.ox) * k; view.oy = py - (py - view.oy) * k; view.z = nz; clampView(); }
const w2p = (x, y) => { const r = cv.getBoundingClientRect(); return [r.left + view.ox + x * view.z, r.top + view.oy + y * view.z]; }; // world px -> page px
new ResizeObserver(layout).observe($('#boardwrap')); addEventListener('resize', layout);

function renderHud() {
  $('#hearts').innerHTML = [0, 1, 2].map((i) => HEART(i >= G.hearts ? 'lost' : '')).join('');
  $('#prog').textContent = `${G.total - G.alive.size}/${G.total}`;
  $('#hintCnt').textContent = G.hints; $('#bHint').disabled = G.hints <= 0 || G.over || !G.alive.size;
  $('#bUndo').disabled = !G.history.length || G.over;
}
const toCanvas = (cx, cy) => [(cx + 0.5) * cell, (cy + 0.5) * cell]; // board cell coords -> css px (0.5 cell margin)

function drawArrow(c, P, d, a, o = {}) {
  const pts = windowPts(P, d); const col = PAL[a.color];
  const px = pts.map(([x, y]) => toCanvas(x, y));
  const dir = DIRS[a.dir]; const hx = px[px.length - 1][0], hy = px[px.length - 1][1], dx = dir[1], dy = dir[0];
  const base = o.flash ? [350, 95, 58] : col;
  // body path stops just behind the head so the tail is a plain thin line
  const body = px.map((p) => p.slice()); body[body.length - 1] = [hx - dx * cell * 0.1, hy - dy * cell * 0.1];
  const line = (w, style) => { c.beginPath(); body.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.lineWidth = w; c.strokeStyle = style; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); };
  c.save(); if (o.alpha !== undefined) c.globalAlpha = o.alpha;
  if (o.glow) { c.shadowColor = '#fff7a8'; c.shadowBlur = cell * 0.9; }
  line(cell * 0.4, hsl(base, -28)); c.shadowBlur = 0;
  line(cell * 0.26, hsl(base, 0));
  // tail cap dot (clearly the back end)
  const t0 = body[0]; c.beginPath(); c.arc(t0[0], t0[1], cell * 0.16, 0, 7); c.fillStyle = hsl(base, -28); c.fill(); c.beginPath(); c.arc(t0[0], t0[1], cell * 0.1, 0, 7); c.fillStyle = hsl(base, 18); c.fill();
  // big, obvious triangular head
  const tipL = cell * 0.5, backL = cell * 0.2, hw = cell * 0.44, bx = hx - dx * backL, by = hy - dy * backL;
  const tri = () => { c.beginPath(); c.moveTo(hx + dx * tipL, hy + dy * tipL); c.lineTo(bx - dy * hw, by + dx * hw); c.lineTo(bx + dy * hw, by - dx * hw); c.closePath(); };
  c.lineJoin = 'round'; if (o.glow) { c.shadowColor = '#fff7a8'; c.shadowBlur = cell * 0.9; } tri(); c.lineWidth = cell * 0.16; c.strokeStyle = hsl(base, -28); c.stroke(); c.shadowBlur = 0;
  tri(); c.fillStyle = hsl(base, 2); c.fill();
  c.beginPath(); c.moveTo(hx + dx * cell * 0.3, hy + dy * cell * 0.3); c.lineTo(hx - dx * cell * 0.02 - dy * cell * 0.2, hy - dy * cell * 0.02 + dx * cell * 0.2); c.lineTo(hx - dx * cell * 0.02 - dy * cell * 0.04, hy - dy * cell * 0.02 + dx * cell * 0.04); c.closePath(); c.fillStyle = hsl(base, 22, 0.5); c.fill();
  c.restore();
}

function draw(now) {
  const { rows, cols } = G.L; const W = W0, H = H0;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, cw, ch);
  ctx.setTransform(DPR * view.z, 0, 0, DPR * view.z, DPR * view.ox, DPR * view.oy);
  // board card
  ctx.save(); ctx.shadowColor = '#0006'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8; const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#33257a'); g.addColorStop(1, '#221960');
  ctx.fillStyle = g; rr(ctx, 2, 2, W - 4, H - 4, cell * 0.55); ctx.fill(); ctx.restore(); ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff26'; rr(ctx, 2, 2, W - 4, H - 4, cell * 0.55); ctx.stroke();
  
  if (G.shake > now) { const k = (G.shake - now) / 300; ctx.save(); ctx.translate(Math.sin(now / 18) * 4 * k, 0); }
  const sx = G.shake > now ? 1 : 0;
  // hint pulse
  const sliding = [], idle = [];
  for (const a of G.arrows) { if (a.gone) continue; (a.anim ? sliding : idle).push(a); }
  for (const a of idle) {
    let o = {}; if (G.hint === a.i && G.hintUntil > now) o.glow = true;
    if (G.flash && G.flash.i === a.i && G.flash.until > now) o.flash = true;
    let off = 0; if (o.glow) off = 0; ctx.save(); if (G.hint === a.i && G.hintUntil > now) { const s = 1 + Math.sin(now / 110) * 0.05; const [cx, cy] = toCanvas(a.cells[a.cells.length - 1][1], a.cells[a.cells.length - 1][0]); ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cx, -cy); }
    if (G.flash && G.flash.i === a.i && G.flash.until > now) ctx.translate(Math.sin(now / 22) * cell * 0.07, 0);
    drawArrow(ctx, a.path, 0, a, o); ctx.restore(); void off;
  }
  for (const a of sliding) {
    const an = a.anim, t = (now - an.t0) / 1000; let d, alpha = 1, jx = 0, jy = 0;
    if (an.type === 'slide') { d = Math.min(a.path.maxD, 55 * t * t + 2 * t); if (!an.popped && d > a.path.ray + 0.2) { an.popped = true; burst(a, 'exit'); sfx.pop(); } if (d >= a.path.maxD) { a.gone = true; a.anim = null; checkWin(); continue; } }
    else { const T = 0.34, k = Math.min(1, t / T), gap = an.gap; const reach = Math.min(gap + 0.12, a.path.ray + 0.1); d = reach * Math.sin((k * Math.PI) / (k < 0.5 ? 1 : 1)) * (k < 0.5 ? 1 : 1); d = k < 0.5 ? reach * (1 - (1 - k * 2) ** 2) : reach * (1 - ((k - 0.5) * 2) ** 2 * 0 - (k - 0.5) * 2); if (!an.hit && k >= 0.5) { an.hit = true; sfx.bump(); burst(a, 'bump', an); G.shake = now + 300; G.flash = { i: an.by, until: now + 500 }; } const sh = k >= 0.5 ? Math.sin(t * 90) * cell * 0.06 * (1 - k) : 0; const dv = DIRS[a.dir]; jx = -dv[0] * sh; jy = dv[1] * sh; if (t > 0.6) { a.anim = null; continue; } }
    ctx.save(); ctx.translate(jx, jy); drawArrow(ctx, a.path, Math.max(0, d), a, { alpha, flash: an.type === 'bump' && t > 0.17 && t < 0.5 }); ctx.restore();
  }
  if (sx) ctx.restore();
}
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

/* particles in page space */
function burst(a, kind, an) {
  const head = a.cells[a.cells.length - 1]; const dv = DIRS[a.dir];
  let bx, by, n = 14, col = hsl(PAL[a.color], 6);
  if (kind === 'exit') { const k = a.path.ray + 0.5; bx = head[1] + 0.5 + dv[1] * k; by = head[0] + 0.5 + dv[0] * k; } else { const k = an.gap + 0.5; bx = head[1] + 0.5 + dv[1] * k; by = head[0] + 0.5 + dv[0] * k; col = '#ff4d6d'; n = 10; }
  const [x, y] = w2p((bx + 0.5) * cell, (by + 0.5) * cell);
  for (let i = 0; i < n; i++) { const ang = Math.random() * 7, sp = 80 + Math.random() * 220; parts.push({ x, y, vx: Math.cos(ang) * sp + dv[1] * 80, vy: Math.sin(ang) * sp + dv[0] * 80, life: 0.6 + Math.random() * 0.4, age: 0, r: 2 + Math.random() * 4, col, star: kind === 'exit' && i % 3 === 0 }); }
}
function confetti() {
  const cols = ['#ff5c9e', '#7c5cff', '#3ddcb0', '#ffc83d', '#4cc3ff', '#ff8a3d'];
  for (let i = 0; i < 160; i++) { const side = i % 2; parts.push({ x: side ? innerWidth : 0, y: innerHeight * 0.7, vx: (side ? -1 : 1) * (150 + Math.random() * 450), vy: -(400 + Math.random() * 700), g: 900, life: 2.4 + Math.random(), age: 0, r: 3 + Math.random() * 5, col: cols[i % cols.length], rect: true, rot: Math.random() * 7, vr: (Math.random() - 0.5) * 12 }); }
}
function stepParts(dt) {
  fctx.setTransform(1, 0, 0, 1, 0, 0); fctx.clearRect(0, 0, fx.width, fx.height); fctx.scale(DPR, DPR);
  parts = parts.filter((p) => (p.age += dt) < p.life);
  for (const p of parts) { p.vy += (p.g || 600) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.99; const al = Math.min(1, (p.life - p.age) * 2); fctx.globalAlpha = al; fctx.fillStyle = p.col;
    if (p.rect) { p.rot += p.vr * dt; fctx.save(); fctx.translate(p.x, p.y); fctx.rotate(p.rot); fctx.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r); fctx.restore(); }
    else if (p.star) { fctx.save(); fctx.translate(p.x, p.y); fctx.rotate(p.age * 6); fctx.fillRect(-p.r, -p.r, p.r * 2, p.r * 2); fctx.restore(); } else { fctx.beginPath(); fctx.arc(p.x, p.y, p.r * (0.6 + al * 0.4), 0, 7); fctx.fill(); } }
  fctx.globalAlpha = 1;
}
let last = 0;
function loop() { if (raf) return; const f = (now) => { const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; if (G && screens.game.classList.contains('on')) draw(now); stepParts(dt); raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); }

/* ---------- interaction ---------- */
function arrowAt(px, py) {
  const wx = (px - view.ox) / view.z, wy = (py - view.oy) / view.z;
  const c = Math.floor(wx / cell - 0.5), r = Math.floor(wy / cell - 0.5); if (r < 0 || c < 0 || r >= G.L.rows || c >= G.L.cols) return -1;
  const occ = occupancy(G.L, G.alive); const o = occ.get(r * 1000 + c); return o === undefined ? -1 : o;
}
// pointer gestures: tap = slide, drag = pan, pinch / wheel = zoom
const ptrs = new Map(); let gest = null;
cv.addEventListener('pointerdown', (e) => {
  if (!G) return; e.preventDefault(); unlock(); cv.setPointerCapture(e.pointerId);
  const r = cv.getBoundingClientRect(); ptrs.set(e.pointerId, { x: e.clientX - r.left, y: e.clientY - r.top });
  gest = ptrs.size === 1 ? { moved: false, sx: e.clientX - r.left, sy: e.clientY - r.top, multi: false } : Object.assign(gest || {}, { multi: true, moved: true });
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; gest.d0 = Math.hypot(a.x - b.x, a.y - b.y); }
});
cv.addEventListener('pointermove', (e) => {
  const p = ptrs.get(e.pointerId); if (!p || !gest) return; const r = cv.getBoundingClientRect(); const nx = e.clientX - r.left, ny = e.clientY - r.top;
  if (ptrs.size === 2) { const o = [...ptrs.values()]; const other = o.find((q) => q !== p); const d0 = Math.hypot(p.x - other.x, p.y - other.y); p.x = nx; p.y = ny; const d1 = Math.hypot(p.x - other.x, p.y - other.y); if (d0 > 5) zoomAt(d1 / d0, (p.x + other.x) / 2, (p.y + other.y) / 2); return; }
  if (!gest.moved && Math.hypot(nx - gest.sx, ny - gest.sy) > 10) gest.moved = true;
  if (gest.moved && !gest.multi) { view.ox += nx - p.x; view.oy += ny - p.y; clampView(); }
  p.x = nx; p.y = ny;
});
const endPtr = (e) => {
  const p = ptrs.get(e.pointerId); if (!p) return; ptrs.delete(e.pointerId);
  if (gest && !gest.moved && !gest.multi && e.type === 'pointerup' && !G.over) { const r = cv.getBoundingClientRect(); tapArrow(arrowAt(e.clientX - r.left, e.clientY - r.top)); }
  if (!ptrs.size) gest = null;
};
cv.addEventListener('pointerup', endPtr); cv.addEventListener('pointercancel', endPtr);
cv.addEventListener('wheel', (e) => { e.preventDefault(); const r = cv.getBoundingClientRect(); zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
$('#zIn').onclick = () => { zoomAt(1.4, cw / 2, ch / 2); sfx.click(); }; $('#zOut').onclick = () => { zoomAt(1 / 1.4, cw / 2, ch / 2); sfx.click(); };
function tapArrow(i) {
  if (i < 0 || !G.alive.has(i)) return; const now = performance.now(); const a = G.arrows[i];
  const b = blocker(G.L, i, G.alive);
  if (G.hint === i) G.hint = null;
  if (b.by === -1) { G.alive.delete(i); G.history.push(i); a.anim = { type: 'slide', t0: now }; sfx.slide(); renderHud(); }
  else {
    sfx.tap(); G.hearts--; a.anim = { type: 'bump', t0: now, gap: b.gap, by: b.by }; renderHud();
    const hs = $('#hearts').children; if (hs[G.hearts]) hs[G.hearts].classList.add('hit'); setTimeout(() => sfx.heart(), 180);
    if (G.hearts <= 0) { G.over = true; setTimeout(() => { sfx.lose(); $('#mLose').classList.add('on'); }, 900); }
  }
}
let winTimer = 0;
function checkWin() {
  if (G.over || G.alive.size || G.arrows.some((a) => !a.gone)) return; G.over = true;
  const s = Math.max(1, G.hearts); save.stars[G.L.id] = Math.max(stars(G.L.id), s); persist();
  setTimeout(() => showWin(s), 250);
}
function showWin(s) {
  const key = G.L.shape; sfx.win(); confetti();
  const rc = $('#revCv'); const S = 190; rc.width = rc.height = Math.round(S * DPR); const c = rc.getContext('2d'); c.scale(DPR, DPR); drawShape(c, key, 12, 12, S - 24);
  $('#revName').textContent = `It's a ${SHAPES[key].name.replace(/^Letter /, 'letter ')}!`.replace("It's a a", "It's an a");
  const nm = SHAPES[key].name; $('#revName').textContent = `${/^[AEIOU]/.test(nm) ? 'An' : 'A'} ${nm}!`;
  $('#winStars').innerHTML = [0, 1, 2].map((i) => (i < s ? STAR('on').replace('<svg', `<svg style="animation-delay:${0.5 + i * 0.35}s"`) : STAR('dim').replace('<svg', '<svg style="transform:scale(.9)"'))).join('');
  for (let i = 0; i < s; i++) setTimeout(() => sfx.star(i), 500 + i * 350);
  const last = G.L.id >= levels.length; $('#wNext').textContent = last ? 'Done!' : 'Next';
  $('#mWin').classList.add('on'); G.won = true;
}
$('#wNext').onclick = () => { click(); const id = G.L.id; if (id >= levels.length) show('map'); else startLevel(id + 1); };
$('#wReplay').onclick = () => { click(); startLevel(G.L.id); };
$('#wMap').onclick = () => { click(); show('map'); };
$('#lRetry').onclick = () => { click(); startLevel(G.L.id); };
$('#lMap').onclick = () => { click(); show('map'); };
$('#bRestart').onclick = () => { sfx.click(); startLevel(G.L.id); };
$('#bUndo').onclick = () => {
  if (!G || G.over || !G.history.length) return; const i = G.history.pop(); const a = G.arrows[i]; a.gone = false; a.anim = null; G.alive.add(i); sfx.undo(); renderHud();
};
$('#bHint').onclick = () => {
  if (!G || G.over || G.hints <= 0) return; const s = solve({ ...G.L, arrows: G.L.arrows.map((a, i) => (G.alive.has(i) ? a : { cells: [[-9, -9]], dir: 0 })) });
  const pick = s.order.find((i) => G.alive.has(i)); if (pick === undefined) return;
  G.hints--; G.hint = pick; G.hintUntil = performance.now() + 3200; sfx.hint(); renderHud();
};
addEventListener('keydown', (e) => { if (e.key === 'Escape') show('map'); });

/* ---------- test hooks (read-only helpers for headless tests) ---------- */
window.__arrow = {
  levels: () => levels.length,
  state: () => (G ? { id: G.L.id, hearts: G.hearts, alive: [...G.alive], total: G.total, over: G.over, hints: G.hints, won: !!G.won } : null),
  // page coordinates of the centre of an arrow's head cell
  headPoint: (i) => { const a = G.arrows[i]; const h = a.cells[a.cells.length - 1]; const [x, y] = w2p((h[1] + 1) * cell, (h[0] + 1) * cell); return { x, y }; },
  view: () => ({ ...view, cell, cw, ch }),
  isFree: (i) => blocker(G.L, i, G.alive).by === -1,
  nextFree: () => { const o = occupancy(G.L, G.alive); return [...G.alive].find((i) => blocker(G.L, i, G.alive, o).by === -1); },
  blocked: () => { const o = occupancy(G.L, G.alive); return [...G.alive].find((i) => blocker(G.L, i, G.alive, o).by !== -1); },
};
show('menu'); loop();
