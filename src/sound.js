// Game audio: Kenney CC0 sample files (public/sfx) layered with WebAudio synthesis. Separate SFX mute and music toggle.
let ac = null, master = null, musicBus = null;
let muted = localStorage.getItem('arrow-muted') === '1';
let music = localStorage.getItem('arrow-music') === '1';
export const isMuted = () => muted;
export const isMusic = () => music;
const bufs = {}; let loading = false;
const FILES = ['place-a', 'place-b', 'place-c', 'place-d', 'remove-a', 'remove-c', 'click', 'coin', 'break', 'jump', 'land', 'match', 'swap', 'tland'];
const ctx = () => {
  if (!ac) {
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
    master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
    musicBus = ac.createGain(); musicBus.gain.value = 0; musicBus.connect(ac.destination);
    load();
  }
  if (ac.state === 'suspended') ac.resume().catch(() => { });
  return ac;
};
async function load() {
  if (loading) return; loading = true;
  await Promise.all(FILES.map(async (n) => { try { const r = await fetch(`./sfx/${n}.ogg`); bufs[n] = await ac.decodeAudioData(await r.arrayBuffer()); } catch { } }));
}
export const unlock = () => { ctx(); if (music) startMusic(); };
export const setMuted = (m) => { muted = m; localStorage.setItem('arrow-muted', m ? '1' : '0'); applyMusicGain(); };
export const setMusic = (m) => { music = m; localStorage.setItem('arrow-music', m ? '1' : '0'); if (m) { ctx(); startMusic(); } applyMusicGain(); };

function play(name, { vol = 1, rate = 1, at = 0, pan = 0 } = {}) {
  const a = ctx(); if (!a || muted || !bufs[name]) return false;
  const s = a.createBufferSource(); s.buffer = bufs[name]; s.playbackRate.value = rate;
  const g = a.createGain(); g.gain.value = vol; const p = a.createStereoPanner ? a.createStereoPanner() : null;
  if (p) { p.pan.value = pan; s.connect(g).connect(p).connect(master); } else s.connect(g).connect(master);
  s.start(a.currentTime + at); return true;
}
function tone(f, t0, dur, type = 'sine', vol = 0.15, f2) {
  const a = ctx(); if (!a || muted) return; const o = a.createOscillator(), g = a.createGain(); const t = a.currentTime + t0;
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.03);
}
function bell(f, t0, dur, vol = 0.12) { tone(f, t0, dur, 'sine', vol); tone(f * 2.01, t0, dur * 0.6, 'sine', vol * 0.4); tone(f * 3.98, t0, dur * 0.3, 'triangle', vol * 0.15); }
function noise(t0, dur, vol = 0.12, hp = 1500) {
  const a = ctx(); if (!a || muted) return; const n = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
  const s = a.createBufferSource(); s.buffer = b; const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = hp; f.Q.value = 0.8; const g = a.createGain(); g.gain.value = vol;
  s.connect(f).connect(g).connect(master); s.start(a.currentTime + t0);
}
const rnd = (a, b) => a + Math.random() * (b - a);
let stepN = 0;
export const sfx = {
  tap() { play('click', { vol: 0.8, rate: 1.5 }) || tone(700, 0, 0.05, 'sine', 0.1); },
  // slide: airy whoosh + rising blip, pitch varies a little each time
  slide() { stepN = (stepN + 1) % 5; const r = 0.95 + stepN * 0.08; play('jump', { vol: 0.55, rate: r }); play('swap', { vol: 0.5, rate: 1.4 * r, at: 0.03 }); noise(0, 0.28, 0.1, 2200); tone(420 * r, 0, 0.22, 'triangle', 0.06, 900 * r); },
  pop() { play('coin', { vol: 0.35, rate: 1.6 + stepN * 0.05 }); },
  bump() { play('break', { vol: 0.8, rate: 0.75 }); play('land', { vol: 0.9, rate: 0.7, at: 0.02 }); tone(180, 0, 0.25, 'sawtooth', 0.09, 70); noise(0, 0.12, 0.1, 500); },
  heart() { play('remove-c', { vol: 0.8, rate: 0.8, at: 0.1 }); tone(330, 0.12, 0.3, 'triangle', 0.09, 160); },
  hint() { [880, 1175, 1568].forEach((f, i) => bell(f, i * 0.07, 0.5, 0.07)); },
  undo() { play('swap', { vol: 0.7, rate: 0.8 }); tone(600, 0, 0.18, 'triangle', 0.06, 300); },
  star(i = 0) { play('coin', { vol: 0.8, rate: 1 + i * 0.22 }); bell(784 * (1 + i * 0.25), 0, 0.5, 0.1); },
  click() { play('click', { vol: 0.7, rate: 1.2 }) || tone(660, 0, 0.05, 'sine', 0.08); },
  lose() { [392, 330, 262, 196].forEach((f, i) => { tone(f, i * 0.16, 0.4, 'triangle', 0.12); }); play('break', { vol: 0.5, rate: 0.6, at: 0.1 }); },
  win() {
    const seq = [[523, 0], [659, 0.14], [784, 0.28], [1047, 0.42], [784, 0.62], [1047, 0.76], [1319, 0.92], [1568, 1.15]];
    seq.forEach(([f, t]) => { bell(f, t, 0.7, 0.13); tone(f / 2, t, 0.5, 'triangle', 0.07); });
    [0.9, 1.05, 1.2, 1.35, 1.5].forEach((t, i) => play('coin', { vol: 0.6, rate: 0.9 + i * 0.12, at: t }));
    play('match', { vol: 0.8, at: 0.05 });
  },
};

/* soft generative background music: slow pentatonic pad + gentle plucks */
let musicOn = false, mTimer = 0, mStep = 0;
function applyMusicGain() { if (!ac || !musicBus) return; musicBus.gain.setTargetAtTime(music && !muted ? 0.5 : 0, ac.currentTime, 0.3); }
function startMusic() {
  const a = ctx(); if (!a || musicOn) return; musicOn = true; applyMusicGain();
  const chords = [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]];
  const pent = [523.3, 587.3, 659.3, 784, 880, 1046.5];
  const mt = (f, t0, dur, type, vol) => { const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + t0; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.5, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(musicBus); o.start(t); o.stop(t + dur + 0.05); };
  const bar = () => {
    const ch = chords[mStep % 4]; mStep++;
    ch.forEach((f) => { mt(f, 0, 3.8, 'sine', 0.05); mt(f * 2, 0.1, 3.6, 'triangle', 0.015); });
    for (let i = 0; i < 4; i++) if (Math.random() < 0.8) mt(pent[Math.floor(Math.random() * pent.length)], i * 0.95 + 0.2, 1.4, 'sine', 0.04);
    mTimer = setTimeout(bar, 3800);
  };
  bar();
}
