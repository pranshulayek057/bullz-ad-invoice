// The moving layer behind and lightly in front of every page. It only draws; it never blocks a tap.
import { SP, festNow } from './festive.js';
// Each part: [what, how many on a 1440 x 900 screen, smallest, largest, movement, colours]
const THEME = {
  dark: [['glow', 58, 8, 24, 'rise', ['#ff7a1a', '#ffb35c', '#ff5a1a']], ['glow', 80, 4, 9, 'twinkle', ['#ff9a4a', '#ffd0a0']], ['shoot', 1], ['glow', 4, 320, 520, 'float', ['#7a3208']]],
  light: [['petal', 28, 14, 28, 'fall', ['#ff9f45', '#ffbe80', '#f0913a']], ['glow', 34, 10, 26, 'rise', ['#ffab5e', '#ffc58f']], ['glow', 5, 300, 520, 'float', ['#ffd9b8', '#dcdcf5']]],
  blue: [['glow', 130, 4, 11, 'twinkle', ['#ffffff', '#a9c4ff', '#7fa8ff']], ['shoot', 3], ['glow', 5, 300, 560, 'float', ['#1b3a8f', '#31238a']]],
  emerald: [['leaf', 22, 16, 32, 'fall', ['#34cf92', '#1f9a68', '#7fd36a']], ['glow', 46, 8, 18, 'fly', ['#d6ff8a', '#a8ffcf']], ['glow', 4, 320, 520, 'float', ['#0d5a40']]],
  sunset: [['glow', 58, 7, 22, 'rise', ['#ffb35c', '#ff7f50', '#ff9ac0']], ['cloud', 6, 110, 230, 'drift', ['#8f4568', '#a8506a']], ['glow', 4, 320, 560, 'float', ['#8a2f4a', '#5a2a78']]],
  rose: [['petal', 34, 12, 26, 'fall', ['#eaa695', '#f3bfb2', '#d98a78', '#e9b4c8']], ['glow', 20, 8, 18, 'rise', ['#e6a797']], ['glow', 4, 300, 520, 'float', ['#f5cdc2', '#ead2ea']]]
};
const FESTIVE = {
  sankranti: [['kite1', 5, 44, 84, 'drift'], ['kite2', 4, 40, 74, 'drift'], ['kite3', 5, 44, 84, 'drift'], ['kite4', 4, 40, 70, 'drift'], ['glow', 26, 6, 15, 'rise', ['#ffc23a', '#ff9d1a']]], saraswati: [['marigold', 18, 26, 46, 'fall'], ['palash', 14, 20, 34, 'fall'], ['veena', 3, 90, 130, 'float'], ['glow', 24, 6, 14, 'rise', ['#ffd34d']]],
  shivaratri: [['bel', 24, 24, 44, 'fall'], ['glow', 70, 3, 7, 'twinkle', ['#bcd4ff', '#ffe9a8']], ['trishul', 3, 90, 140, 'float'], ['moon', 1, 110, 130, 'float']], holi: [['puff', 13, 150, 330, 'puff', ['#ff4f8b', '#ffc21a', '#2fc28b', '#7a5cff', '#ff7a1a', '#1fa8ff']], ['glow', 60, 6, 18, 'fall', ['#ff4f8b', '#ffc21a', '#2fc28b', '#7a5cff', '#1fa8ff']], ['splash', 9, 40, 80, 'float', ['#ff4f8b', '#ffc21a', '#2fc28b', '#7a5cff']]],
  ramnavami: [['flag', 9, 44, 76, 'drift'], ['petal', 26, 14, 26, 'fall', ['#ff9dc0', '#ffb35c']], ['lotus', 6, 50, 84, 'float'], ['glow', 24, 6, 14, 'rise', ['#ffb35c']]], rathyatra: [['wheel', 6, 70, 130, 'spin'], ['marigold', 22, 22, 42, 'fall'], ['rath', 2, 120, 170, 'float'], ['glow', 22, 6, 14, 'rise', ['#ffc23a']]],
  rakhi: [['rakhi', 13, 50, 92, 'spin'], ['petal', 26, 12, 24, 'fall', ['#e2394a', '#ffb52e', '#ff9dc0']], ['glow', 26, 6, 14, 'rise', ['#ffd97a']]], janmashtami: [['feather', 20, 34, 66, 'fall'], ['pot', 5, 60, 96, 'float'], ['glow', 34, 5, 13, 'fly', ['#8fe0ff', '#ffd97a']]],
  ganesh: [['hibiscus', 18, 28, 50, 'fall'], ['modak', 12, 30, 52, 'fall'], ['marigold', 10, 22, 36, 'fall'], ['glow', 26, 6, 14, 'rise', ['#ffb35c']]], vishwakarma: [['gear1', 7, 60, 130, 'spin'], ['gear2', 6, 44, 96, 'spin'], ['kite1', 3, 44, 74, 'drift'], ['kite2', 3, 44, 74, 'drift'], ['kite3', 3, 44, 74, 'drift']],
  durga: [['shiuli', 36, 18, 34, 'fall'], ['kash', 12, 50, 92, 'drift'], ['lotus', 4, 56, 90, 'float'], ['glow', 20, 6, 14, 'rise', ['#ffb35c']]], diwali: [['burst', 5, 70, 150, 'burst', ['#ffd34d', '#ff7a5a', '#6fc3ff', '#c79bff', '#5ee0a0', '#ff9ad0']], ['lantern', 11, 34, 68, 'rise'], ['diya', 8, 40, 66, 'float'], ['glow', 46, 5, 14, 'rise', ['#ffc21a', '#ff9d3a']]],
  christmas: [['flake', 34, 12, 34, 'fall', ['#ffffff', '#cfe9ff']], ['bauble', 9, 34, 60, 'float', ['#ff5a4f', '#ffd34d', '#4fd08a', '#5aa9ff']], ['tree', 3, 80, 130, 'float'], ['gift', 4, 40, 64, 'float', ['#e0457b', '#3b82d6']], ['bell', 4, 40, 62, 'float'], ['glow', 40, 5, 12, 'twinkle', ['#ffd97a', '#ff9a8a', '#a8f0c8']]], newyear: [['burst', 6, 70, 160, 'burst', ['#ffd34d', '#ff7a5a', '#6fc3ff', '#c79bff', '#5ee0a0', '#ff9ad0']], ['balloon', 14, 40, 74, 'rise', ['#ff5a7a', '#5aa9ff', '#ffc21a', '#4fd08a', '#c79bff', '#ff7a1a']], ['ribbon', 26, 12, 24, 'fall', ['#ff5a7a', '#5aa9ff', '#ffc21a', '#4fd08a']], ['star', 6, 24, 44, 'spin', ['#ffd34d']], ['glow', 34, 5, 13, 'twinkle', ['#ffe9a8', '#ffffff']]],
  chhath: [['sun', 2, 150, 230, 'spin'], ['diya', 12, 40, 70, 'float'], ['soop', 4, 56, 84, 'float'], ['marigold', 14, 22, 38, 'fall'], ['glow', 26, 6, 14, 'rise', ['#ffb35c']]]
};
const R = (a, b) => a + Math.random() * (b - a), pickOf = a => a[Math.floor(Math.random() * a.length)], sprites = new Map(), TAU = Math.PI * 2;
const glow = c => { const k = 'glow' + c; if (sprites.has(k)) return sprites.get(k); const v = document.createElement('canvas'); v.width = v.height = 128; const g = v.getContext('2d'), n = parseInt(c.slice(1), 16), a = x => `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${x})`, r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, a(1)); r.addColorStop(.28, a(.72)); r.addColorStop(.6, a(.2)); r.addColorStop(1, a(0)); g.fillStyle = r; g.fillRect(0, 0, 128, 128); sprites.set(k, v); return v; };
const sprite = (n, c) => { const k = n + (c || ''); if (sprites.has(k)) return sprites.get(k); const v = document.createElement('canvas'); v.width = v.height = 160; const im = new Image(); im.onload = () => { v.getContext('2d').drawImage(im, 0, 0, 160, 160); if (still) frame(0); }; im.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 64 64">${SP[n](c)}</svg>`); sprites.set(k, v); return v; };
const weak = (navigator.deviceMemory || 8) <= 2 || (navigator.hardwareConcurrency || 8) <= 2;
let back, front, parts = [], W = 0, H = 0, Q = 1, key = '', raf = 0, last = 0, still = false, shown = '';
const place = (p, start) => {
  p.t = start ? R(0, 60) : 0; p.x = R(0, W); p.y = R(0, H); p.a = R(0, TAU);
  if (!start) { if (p.m === 'fall') p.y = -p.s; if (p.m === 'rise') p.y = H + p.s; if (p.m === 'drift') { p.x = p.v > 0 ? -p.s : W + p.s; p.y = R(H * .04, H * .9); } }
};
const build = () => {
  const [th, f] = key.split('|'), list = FESTIVE[f] || THEME[th] || THEME.dark, size = Math.min(1.5, Math.max(.34, W * H / 1296000)) * (weak ? .6 : 1); parts = [];
  for (const [n, count, lo, hi, m, cols] of list) for (let i = 0, k = n === 'shoot' ? count : Math.max(1, Math.round(count * (hi > 200 ? Math.max(.7, size) : size))); i < k; i++) {
    const c = cols ? n === 'flake' && ['light', 'rose'].includes(th) ? '#8fc4ea' : cols[i % cols.length] : '', p = { n, m: m || n, c, s: R(lo || 0, hi || 0), w: R(.35, 1.1), amp: R(12, 40), r: R(-.7, .7), cols, front: hi <= 100 && i % 5 === 0 && m !== 'float' };
    if (W < 700 && n !== 'glow') p.s *= hi > 100 ? .66 : .78;
    p.v = m === 'fall' ? R(20, 52) : m === 'rise' ? R(16, 46) : m === 'drift' ? R(14, 38) * (i % 3 ? 1 : -1) : R(4, 10); p.big = n === 'glow' && lo >= 200; p.img = n === 'glow' ? glow(c) : ['puff', 'burst', 'shoot'].includes(n) ? null : sprite(n, c); place(p, true); parts.push(p);
  }
};
const step = (p, d) => {
  p.t += d;
  if (p.m === 'fall') { p.y += p.v * d; p.a += p.r * d; if (p.y > H + p.s) place(p); } else if (p.m === 'rise') { p.y -= p.v * d; if (p.y < -p.s) place(p); } else if (p.m === 'drift') { p.x += p.v * d; if (p.x > W + p.s * 1.2 || p.x < -p.s * 1.2) place(p); } else if (p.m === 'spin') p.a += p.r * d; if ((p.m === 'float' || p.m === 'spin') && !p.big) { p.x += (p.r > 0 ? 1 : -1) * (p.v + 7) * d; if (p.x > W + p.s) p.x = -p.s; if (p.x < -p.s) p.x = W + p.s; }
};
const draw = (g, p, alpha) => {
  const s = Math.sin(p.t * p.w); let x = p.x, y = p.y, a = 0, o = alpha;
  if (p.n === 'shoot') { const c = p.t % 9, q = c / 1.1; if (q > 1) { if (c > 8.8) { p.x = R(W * .1, W * .8); p.y = R(0, H * .45); } return; } x += q * 420; y += q * 170; g.globalAlpha = Math.sin(q * Math.PI) * .9; g.setTransform(Q, 0, 0, Q, 0, 0); const l = g.createLinearGradient(x - 130, y - 53, x, y); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(1, '#fff'); g.strokeStyle = l; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 130, y - 53); g.lineTo(x, y); g.stroke(); return; }
  if (p.n === 'puff' || p.n === 'burst') {
    const len = p.n === 'puff' ? 5 : 3.2, c = p.t % len / len; if (c < p.c0) { place(p); p.c = pickOf(p.cols); p.t = 0; p.y = R(H * .05, H * (p.n === 'puff' ? .95 : .6)); } p.c0 = c; const e = 1 - (1 - c) ** 3; g.setTransform(Q, 0, 0, Q, 0, 0); g.globalAlpha = (1 - c) * (p.n === 'puff' ? .6 : .95) * Math.min(1, c * 8);
    if (p.n === 'puff') { const z = p.s * (.35 + e); g.drawImage(glow(p.c), p.x - z / 2, p.y - z / 2, z, z); return; }
    g.strokeStyle = p.c; g.lineCap = 'round'; g.lineWidth = 2.6; g.beginPath(); for (let i = 0; i < 14; i++) { const b = i * TAU / 14, cx = Math.cos(b), cy = Math.sin(b), r1 = p.s * e, r0 = r1 * (.55 + c * .35), dr = c * c * 46; g.moveTo(p.x + cx * r0, p.y + cy * r0 + dr); g.lineTo(p.x + cx * r1, p.y + cy * r1 + dr); } g.stroke(); return;
  }
  if (p.m === 'fall') { x += s * p.amp; a = p.a; } else if (p.m === 'rise') { x += s * p.amp * .7; a = s * .1; if (p.n === 'glow') o *= .65 + .35 * Math.sin(p.t * 2.4 + p.a); } else if (p.m === 'drift') { y += s * p.amp * .8; a = p.n === 'cloud' ? 0 : s * .22; } else if (p.m === 'float') { x += s * p.amp * (p.big ? 3 : .8); y += Math.cos(p.t * p.w * .8) * p.amp * (p.big ? 2 : .7); a = p.big ? 0 : s * .12; } else if (p.m === 'fly') { x += s * p.amp * 2.4; y += Math.sin(p.t * p.w * 1.7 + p.a) * p.amp * 1.5; o *= .35 + .65 * Math.max(0, Math.sin(p.t * 1.6 + p.a)); } else if (p.m === 'twinkle') o *= .25 + .75 * Math.abs(Math.sin(p.t * p.w + p.a)); else if (p.m === 'spin') { a = p.a; y += s * p.amp * .6; }
  if (p.n === 'cloud') o *= .55; if (p.big) o *= .8; const c = Math.cos(a) * Q, z = Math.sin(a) * Q; g.globalAlpha = o; g.setTransform(c, z, -z, c, x * Q, y * Q); g.drawImage(p.img, -p.s / 2, -p.s / 2, p.s, p.s);
};
const frame = d => {
  for (const v of [back, front]) { const g = v.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, v.width, v.height); }
  const b = back.getContext('2d'), f = front.getContext('2d'); for (const p of parts) { if (d) step(p, d); draw(p.front ? f : b, p, p.front ? (W < 900 ? .28 : .36) : p.n === 'glow' ? .85 : W < 900 ? .46 : .7); }
};
const loop = n => { raf = requestAnimationFrame(loop); const gap = n - last; if (gap < (weak ? 48 : 31)) return; last = n; frame(Math.min(.1, gap / 1000)); };
const fit = () => { W = innerWidth; H = innerHeight; Q = Math.min(1.5, devicePixelRatio || 1); for (const v of [back, front]) { v.width = Math.round(W * Q); v.height = Math.round(H * Q); } };
// on: show the layer. move: animate it.
export const paintScene = (th, on, move) => {
  const f = festNow(), k = on || f ? th + '|' + f : '', r = document.documentElement; k ? r.dataset.scene = f || 'theme' : delete r.dataset.scene;
  if (k + move === shown) return; shown = k + move; cancelAnimationFrame(raf); raf = 0; still = !!k && !move;
  if (!k) { back?.remove(); front?.remove(); back = front = null; key = ''; parts = []; return; }
  if (!back) {
    [back, front] = ['back', 'front'].map(n => { const v = document.createElement('canvas'); v.className = 'scene ' + n; v.setAttribute('aria-hidden', 'true'); document.body.append(v); return v; });
    if (!paintScene.bound) { paintScene.bound = true; let t; addEventListener('resize', () => { if (!back) return; clearTimeout(t); t = setTimeout(() => { if (!back || (innerWidth === W && Math.abs(innerHeight - H) < 120)) return; fit(); build(); if (still) frame(0); }, 160); }); }
    fit();
  }
  key = k; build(); if (move) { last = 0; raf = requestAnimationFrame(loop); } else frame(0);
};
