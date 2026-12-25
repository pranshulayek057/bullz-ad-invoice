// The company logo at the top of the app and on the sign-in page. It follows the logo in Company profile by itself.
// A small copy is kept in brand/logo, because the sign-in page must read it before anyone signs in. It holds nothing but the picture.
import { $$ } from './ui.js';
import { S, get, put, can, profile, loadFile, ls, clearing } from './store.js';
export const place = () => matchMedia('(pointer:coarse)').matches ? 'App' : 'PC version';
const current = () => { const b = get('brand', 'logo'); return S.mode === 'demo' ? b : b || ls.get('logo'); };
export const paintLogo = () => {
  const b = current(); if (S.mode === 'live' && get('brand', 'logo') && ls.get('logo')?.logoId !== b.logoId) ls.set('logo', { logoId: b.logoId, data: b.data, ratio: b.ratio, solid: b.solid });
  const on = !!b?.data; $$('[data-logo]').forEach(m => {
    const im = m.firstElementChild, src = on ? b.data : 'icon-192.png'; if (im.getAttribute('src') !== src) im.src = src;
    m.classList.toggle('own', on); m.classList.toggle('tile2', on && !b.solid); m.parentElement.classList.toggle('wide', on && b.ratio > 1.7);
  });
};
// Cuts empty margins, so that the logo is as large as possible, and makes it small.
const small = async url => {
  const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; }), k = Math.min(1, 900 / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.max(1, Math.round(im.naturalWidth * k)), h = Math.max(1, Math.round(im.naturalHeight * k));
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data, px = (x, y) => (y * w + x) * 4, o = px(0, 0);
  const empty = i => d[i + 3] < 12 || (d[o + 3] > 240 && d[i + 3] > 240 && Math.abs(d[i] - d[o]) + Math.abs(d[i + 1] - d[o + 1]) + Math.abs(d[i + 2] - d[o + 2]) < 30);
  let x0 = w, y0 = h, x1 = -1, y1 = -1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!empty(px(x, y))) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < x0) { x0 = y0 = 0; x1 = w - 1; y1 = h - 1; }
  // A logo on its own coloured background keeps that background. All others are shown on a white tile, as on paper.
  const solid = [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]].every(([x, y]) => d[px(x, y) + 3] > 240) && d[o] + d[o + 1] + d[o + 2] < 690, pad = solid ? Math.round(Math.max(x1 - x0, y1 - y0) * .06) : 0;
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad); const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
  for (const max of [420, 280, 180]) { const q = Math.min(1, max / Math.max(cw, ch)), v = document.createElement('canvas'); v.width = Math.max(1, Math.round(cw * q)); v.height = Math.max(1, Math.round(ch * q)); v.getContext('2d').drawImage(c, x0, y0, cw, ch, 0, 0, v.width, v.height); const data = v.toDataURL('image/png'); if (data.length < 250000 || max === 180) return { data, ratio: +(cw / ch).toFixed(2), solid }; }
};
let busy = false, failed = '';
export const syncLogo = async () => {
  if (busy || S.state !== 'ready' || !can('settings', 2) || (S.mode === 'live' && (!navigator.onLine || clearing() || get('org', 'main')?.restoring))) return; const want = profile().logoId || '', have = get('brand', 'logo')?.logoId || ''; if (want === have || want === failed && want) return;
  busy = true; try { let d = { data: '', ratio: 1, solid: false }; if (want) { const u = await loadFile(want); if (!u) return; d = await small(u); } await put('brand', { id: 'logo', logoId: want, ...d }, false); } catch (e) { failed = want; console.warn('logo', e); } finally { busy = false; }
};
