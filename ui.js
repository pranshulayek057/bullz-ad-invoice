// Screen toolkit: safe HTML, forms, sheets, pickers and messages.
import { ICONS } from './icons.js';
import { toPaise, toMilli, toBps, paiseIn, milliStr, bpsStr } from './core.js';
import { friendly, ls } from './store.js';
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = s => new Raw(s);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const out = v => v == null || v === false || v === true ? '' : Array.isArray(v) ? v.map(out).join('') : v instanceof Raw ? v.s : esc(v);
export const h = (st, ...v) => new Raw(st.reduce((a, s, i) => a + s + (i < v.length ? out(v[i]) : ''), ''));
export const $ = (q, r = document) => r.querySelector(q);
export const $$ = (q, r = document) => [...r.querySelectorAll(q)];
export const icon = (n, c = '') => raw(`<svg class="i ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`);
export const btn = (label, act, o = {}) => h`<button type="${o.submit ? 'submit' : 'button'}" class="btn ${o.kind || ''}" ${act ? raw(`data-a="${esc(act)}"`) : ''} ${o.id != null ? raw(`data-id="${esc(o.id)}"`) : ''} ${o.v != null ? raw(`data-v="${esc(o.v)}"`) : ''} ${o.disabled ? raw('disabled') : ''}>${o.icon ? icon(o.icon) : ''}<span>${label}</span></button>`;
export const link = (label, href, o = {}) => h`<a class="btn ${o.kind || ''}" href="${href}">${o.icon ? icon(o.icon) : ''}<span>${label}</span></a>`;
export const pill = (label, tone = '') => h`<span class="pill ${tone}">${label}</span>`;
export const empty = (title, text, action, pic) => h`<div class="empty">${pic}<h3>${title}</h3><p>${text}</p>${action}</div>`;

// ---------- actions ----------
export const A = {};
const busy = new WeakSet();
export const run = async (el, fn) => {
  if (el && busy.has(el)) return;
  if (el) { busy.add(el); el.classList?.add('busy'); }
  try { return await fn(); } catch (e) { if (e?.name !== 'AbortError') toast(friendly(e), { tone: 'bad', ms: 8000 }); }
  finally { if (el) { busy.delete(el); el.classList?.remove('busy'); } }
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el || el.disabled) return;
  const f = A[el.dataset.a]; if (!f) return;
  if (el.tagName === 'A') e.preventDefault();
  run(el, () => f(el, e));
});
export const toast = (msg, o = {}) => {
  let box = $('#toasts'); const t = document.createElement('div');
  t.className = 'toast ' + (o.tone || ''); t.setAttribute('role', o.tone === 'bad' ? 'alert' : 'status');
  t.innerHTML = h`${icon(o.tone === 'bad' ? 'circle-alert' : 'circle-check')}<span>${msg}</span>${o.undo ? h`<button type="button" class="undo">Undo</button>` : ''}<button type="button" class="tx" aria-label="Close message">${icon('x')}</button>`.s;
  const go = () => { t.classList.add('gone'); setTimeout(() => t.remove(), 200); };
  t.querySelector('.tx').onclick = go; if (o.undo) t.querySelector('.undo').onclick = () => { go(); run(null, o.undo); };
  [...box.children].forEach(x => { if (!x.querySelector('.undo') || box.children.length > 1) x.remove(); });
  box.append(t); setTimeout(go, o.ms || (o.undo ? 7000 : 4000)); return t;
};

// ---------- sheets ----------
const stack = [];
export const sheetOpen = () => stack.length > 0;
export const isDirty = () => stack.some(s => s.dirty);
// True only while something is really being saved, not while a window is waiting for the person.
export const saving = () => !!(stack.length ? $('.busy', stack.at(-1).el) : $('.busy'));
// On a phone, a window at the bottom of the screen closes when it is pulled down.
const slide = (el, me) => {
  const p = $('.sheet', el), body = $('.sb', el); let y0 = 0, x0 = 0, t0 = 0, d = 0, on = 0;       // on: 0 no, 1 maybe, 2 sliding
  const back = () => { p.style.transition = 'transform .2s'; p.style.transform = ''; setTimeout(() => { p.style.transition = ''; }, 210); };
  p.addEventListener('touchstart', e => { const t = e.target; on = innerWidth < 900 && e.touches.length === 1 && !t.closest('input,textarea,select,iframe,.tw') && (!body.contains(t) || body.scrollTop <= 0) ? 1 : 0; y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; t0 = Date.now(); d = 0; }, { passive: true });
  p.addEventListener('touchmove', e => {
    if (!on) return; const y = e.touches[0].clientY - y0, x = Math.abs(e.touches[0].clientX - x0);
    if (on === 1) { if (y < -4 || x > 12) { on = 0; return; } if (y < 7) return; on = 2; y0 += 7; p.style.animation = 'none'; }
    d = Math.max(0, e.touches[0].clientY - y0); if (e.cancelable) e.preventDefault(); p.style.transform = `translateY(${d}px)`; el.style.background = `rgba(0,0,0,${(.62 * Math.max(0, 1 - d / p.offsetHeight)).toFixed(2)})`;
  }, { passive: false });
  const end = async () => {
    if (on !== 2) { on = 0; return; } on = 0; const quick = d / Math.max(1, Date.now() - t0) > .55 && d > 40; el.style.background = '';
    if (d < Math.min(130, p.offsetHeight * .3) && !quick) return back(); if (me.dirty) { back(); return me.ask(); }
    p.style.transition = 'transform .16s ease-in'; p.style.transform = 'translateY(105%)'; setTimeout(() => me.close(), 130);
  };
  p.addEventListener('touchend', end); p.addEventListener('touchcancel', end);
};
export const sheet = o => {
  const el = document.createElement('div'), back = document.activeElement;
  el.className = 'veil'; el.innerHTML = h`<section class="sheet ${o.size || ''}" role="dialog" aria-modal="true" aria-label="${o.title}">${o.fixed || o.drag ? '' : raw('<i class="grab" aria-hidden="true"></i>')}<header>${o.head || h`<h2>${o.title}</h2>`}<button type="button" class="ib" data-close aria-label="Close">${icon('x')}</button></header><div class="sb">${o.body}</div>${o.foot ? h`<footer>${o.foot}</footer>` : ''}</section>`.s;
  const me = { el, dirty: false }; let w;
  const watch = () => { if (!window.CloseWatcher) return; try { w = new CloseWatcher(); w.onclose = () => { w = null; me.ask(); if (stack.includes(me) && !w) watch(); }; } catch { } };
  me.close = v => { const i = stack.indexOf(me); if (i < 0) return; stack.splice(i, 1); const x = w; w = null; if (x) { x.onclose = null; x.destroy(); } el.classList.add('gone'); setTimeout(() => el.remove(), 200); if (!stack.length) document.body.classList.remove('locked'); back?.focus?.({ preventScroll: true }); o.onClose?.(v); };
  me.ask = async () => { if (me.dirty && !(await ask({ title: 'Discard your changes?', text: 'What you entered here has not been saved.', ok: 'Discard', cancel: 'Keep editing', danger: true }))) return; me.close(); };
  el.addEventListener('mousedown', e => { if (e.target === el && !o.fixed) me.ask(); });
  el.addEventListener('click', e => { if (e.target.closest('[data-close]')) me.ask(); });
  if (o.fixed) $('[data-close]', el).remove(); else (o.drag || slide)(el, me);
  $('#sheets').append(el); stack.push(me); document.body.classList.add('locked'); if (!o.fixed) watch();
  setTimeout(() => { const f = $('[autofocus]', el) || (matchMedia('(pointer:fine)').matches && $('.sb input:not([type=hidden]):not([type=file]),.sb select,.sb textarea', el)) || $('.sheet', el); if (!el.contains(document.activeElement)) { f.tabIndex < 0 && f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); } }, 30);
  return me;
};
export const closeAll = () => [...stack].forEach(s => s.close());
document.addEventListener('keydown', e => {
  if (!stack.length) return; const top = stack.at(-1);
  if (e.key === 'Escape' && !window.CloseWatcher && $('[data-close]', top.el)) { e.preventDefault(); top.ask(); }
  if (e.key === 'Tab') {
    const f = $$('button:not([disabled]),input:not([type=hidden]),select,textarea,a[href]', top.el).filter(x => x.offsetParent); if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
  }
});
export const ask = o => new Promise(res => {
  let val = false;
  const s = sheet({
    title: o.title, size: 'small', onClose: () => res(val), body: h`${o.text ? h`<div class="lead">${o.text}</div>` : ''}${o.fields ? h`<form class="form" novalidate>${o.fields.map(f => field(f, o.values?.[f.k]))}</form>` : ''}`,
    foot: h`${o.cancel === false ? '' : h`<button type="button" class="btn ghost" data-no>${o.cancel || 'Cancel'}</button>`}<button type="button" class="btn ${o.danger ? 'danger' : 'main'}" data-yes>${o.ok || 'OK'}</button>`
  });
  const yes = $('[data-yes]', s.el);
  const go = () => run(yes, async () => { if (o.fields) { val = readForm($('form', s.el), o.fields); if (!val) return; $$('#toasts .bad').forEach(n => n.remove()); if (o.check) { const e = await o.check(val); if (e) { toast(e, { tone: 'bad', ms: 7000 }); val = false; return; } } } else val = true; s.close(); });
  for (const f of o.fields || []) CUSTOM[f.t]?.init($('form', s.el), f, o.values?.[f.k]); yes.onclick = go; const no = $('[data-no]', s.el); if (no) no.onclick = () => { val = false; s.close(); };
  $('form', s.el)?.addEventListener('submit', e => { e.preventDefault(); go(); });
  if (!o.fields) setTimeout(() => yes.focus(), 40);
});

// ---------- forms ----------
// The eye button shows or hides a password. Sending the form hides it again.
const peek = (b, on) => { const n = b.previousElementSibling; n.type = on ? 'text' : 'password'; b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', b.getAttribute('aria-label').replace(/^\w+/, on ? 'Hide' : 'Show')); b.innerHTML = icon(on ? 'eye-off' : 'eye').s ?? icon(on ? 'eye-off' : 'eye'); };
A.eye = b => { peek(b, b.previousElementSibling.type === 'password'); b.previousElementSibling.focus(); };
addEventListener('submit', e => $$('.eyew button[aria-pressed=true]', e.target).forEach(b => peek(b, false)), true);
let fid = 0;
// Field types that are drawn by other files: { html(f, value), init(form, f, value), read(form, f, result) -> true when correct }.
export const CUSTOM = {};
export const field = (f, v) => {
  if (CUSTOM[f.t]) return CUSTOM[f.t].html(f, v);
  const id = 'f' + (++fid), val = v ?? f.v ?? '', req = f.req ? raw('required aria-required="true"') : '', nm = raw(`id="${id}" name="${esc(f.k)}" aria-describedby="${id}e"`);
  const show = f.t === 'money' ? (typeof val === 'number' ? paiseIn(val) : val) : f.t === 'num' ? (typeof val === 'number' ? milliStr(val) : val) : f.t === 'pct' ? (typeof val === 'number' ? bpsStr(val) : val) : val;
  let c;
  if (f.t === 'select') c = h`<select ${nm} ${req}>${f.blank === false ? '' : h`<option value="">${f.blank || 'Select'}</option>`}${(f.o || []).map(([k, l]) => h`<option value="${k}" ${String(k) === String(val) ? raw('selected') : ''}>${l}</option>`)}</select>`;
  else if (f.t === 'area') c = h`<textarea ${nm} ${req} rows="${f.rows || 3}" maxlength="${f.max || 4000}" placeholder="${f.ph || ''}">${show}</textarea>`;
  else if (f.t === 'check') return h`<label class="check w2" ${f.hide ? raw('hidden') : ''}><input type="checkbox" ${nm} ${val ? raw('checked') : ''}><span><b>${f.l}</b>${f.hint ? h`<small>${f.hint}</small>` : ''}</span></label>`;
  else if (f.t === 'radio') c = h`<div class="radios" role="radiogroup" aria-label="${f.l}">${f.o.map(([k, l, d]) => h`<label class="check"><input type="radio" name="${f.k}" value="${k}" ${String(k) === String(val) ? raw('checked') : ''}><span><b>${l}</b>${d ? h`<small>${d}</small>` : ''}</span></label>`)}</div>`;
  else if (f.t === 'file') c = h`<input type="file" ${nm} accept="${f.accept || 'image/*'}" ${f.multi ? raw('multiple') : ''}>`;
  else {
    const n = ['money', 'num', 'pct'].includes(f.t), type = n ? 'text' : f.t || 'text';
    c = h`<input type="${type}" ${nm} ${req} value="${show}" ${n ? raw('inputmode="decimal" class="num"') : ''} ${f.t === 'int' || f.num ? raw('inputmode="numeric"') : ''} maxlength="${f.max || 200}" placeholder="${f.ph || ''}" ${f.upper ? raw('class="up" autocapitalize="characters"') : ''} ${f.t === 'password' ? raw(`autocomplete="${f.ac || 'current-password'}"`) : raw(`autocomplete="${f.ac || 'off'}"`)} ${f.list ? raw(`list="${id}l"`) : ''}>${f.list ? h`<datalist id="${id}l">${f.list.map(x => h`<option value="${x}">`)}</datalist>` : ''}`;
    if (f.t === 'money') c = h`<span class="pre"><i>₹</i>${c}</span>`; if (f.t === 'pct') c = h`<span class="post">${c}<i>%</i></span>`;
    if (f.t === 'password') c = h`<span class="eyew">${c}<button type="button" data-a="eye" aria-label="Show ${f.l}" aria-pressed="false">${icon('eye')}</button></span>`;
  }
  return h`<div class="fld ${f.w === 2 || f.t === 'area' || f.t === 'radio' ? 'w2' : ''}" data-f="${f.k}" ${f.hide ? raw('hidden') : ''}><label for="${id}">${f.l}${f.req ? h`&nbsp;<em aria-hidden="true">*</em>` : ''}</label>${c}${f.hint ? h`<small>${f.hint}</small>` : ''}<p class="err" id="${id}e" hidden></p></div>`;
};
export const setErr = (form, k, msg) => { const w = $(`[data-f="${k}"]`, form); if (!w) { if (msg) toast(msg, { tone: 'bad' }); return; } const p = $('.err', w); p.textContent = msg || ''; p.hidden = !msg; w.classList.toggle('bad', !!msg); $('input,select,textarea', w)?.setAttribute('aria-invalid', msg ? 'true' : 'false'); };
export const readForm = (form, fields) => {
  const r = {}; let bad = null;
  for (const f of fields) {
    if (CUSTOM[f.t]) { const b = CUSTOM[f.t].read(form, f, r); if (b && !bad) bad = b; continue; }
    const n = form.elements[f.k]; if (!n) continue;
    let v = f.t === 'check' ? n.checked : f.t === 'file' ? [...n.files] : n.value ?? '', e = '';
    if (typeof v === 'string') { v = f.t === 'password' ? v : v.trim(); if (f.upper) v = v.toUpperCase().replace(/\s/g, ''); }
    if (['money', 'num', 'pct'].includes(f.t)) {
      const raw = v; v = f.t === 'money' ? toPaise(raw) : f.t === 'num' ? toMilli(raw) : toBps(raw);
      if (raw === '') { v = f.zero ? 0 : null; if (f.req) e = 'Please enter ' + low(f.l) + '.'; }
      else if (v === null) e = `Please enter a number with up to ${f.t === 'num' ? 3 : 2} decimals.`; else if (v < 0 && !f.neg) e = 'This cannot be negative.'; else if (f.req && v === 0 && !f.zeroOk) e = 'This must be more than zero.'; else if (f.t === 'pct' && v > 10000) e = 'This cannot be more than 100%.';
    } else if (f.t === 'int') { if (v === '' ? f.req : !/^\d{1,7}$/.test(v)) e = 'Please enter a whole number.'; else v = v === '' ? '' : Number(v); }
    else if (f.req && (v === '' || v === false || v?.length === 0)) e = f.t === 'select' || f.t === 'radio' ? `Please select ${low(f.l)}.` : f.t === 'check' ? 'Please tick this box.' : `Please enter ${low(f.l)}.`;
    else if (f.t === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) e = 'Please enter a valid email address.';
    else if (f.t === 'tel' && v && !/^\+?[\d\s()-]{7,18}$/.test(v)) e = 'Please enter a valid phone number.';
    else if (f.t === 'date' && v && !/^(19|20)\d\d-\d\d-\d\d$/.test(v)) e = 'Please enter a valid date.';
    if (!e && f.check && v !== '' && v != null) e = f.check(v, r) || '';
    if (f.t === 'check') { if (e) toast(e, { tone: 'bad' }); } else setErr(form, f.k, e);
    if (e && !bad) bad = n; r[f.k] = v;
  }
  if (bad) { const t = bad.focus ? bad : bad[0]; t?.focus(); t?.scrollIntoView?.({ block: 'center' }); return null; }
  return r;
};
const low = s => /^[A-Z]{2}/.test(s) ? s : s[0].toLowerCase() + s.slice(1);
// What was typed in an open window is kept when the app updates itself, and is filled in when the same window is opened again.
export const keepForms = () => { const o = stack.at(-1), f = o?.dirty && o.formTitle && $('form', o.el); if (!f) return ''; const v = {}; [...f.elements].forEach(n => { if (!n.name || n.type === 'password' || n.type === 'file' || (n.type === 'radio' && !n.checked)) return; v[n.name] = n.type === 'checkbox' ? n.checked : n.value; }); ls.set('keptForm', { title: o.formTitle, at: Date.now(), v }); return o.formTitle; };
const refill = (form, s, title) => { const k = ls.get('keptForm'); if (!k || k.title !== title) return; ls.set('keptForm', null); if (Date.now() - k.at > 864e5) return; for (const [n, v] of Object.entries(k.v)) { const e = form.elements[n]; if (!e) continue; if (e.type === 'checkbox') e.checked = v; else e.value = v; } form.dispatchEvent(new Event('change', { bubbles: true })); s.dirty = true; toast('What you had typed was filled in again.'); };
export const formSheet = o => {
  const s = sheet({ title: o.title, size: o.size, fixed: o.fixed, onClose: o.onClose, body: h`${o.top}<form class="form" novalidate>${o.fields.map(f => field(f, o.values?.[f.k]))}<button type="submit" hidden></button></form>${o.below}`, foot: h`${o.left}<span class="sp"></span>${o.fixed ? '' : h`<button type="button" class="btn ghost" data-close>Cancel</button>`}<button type="button" class="btn main" data-save>${o.ok || 'Save'}</button>` });
  const form = $('form', s.el), save = $('[data-save]', s.el);
  const go = () => run(save, async () => { const v = readForm(form, o.fields); if (!v) return; const r = await o.onSave(v, s, form); if (r !== false) { s.dirty = false; s.close(); } });
  save.onclick = go; form.addEventListener('submit', e => { e.preventDefault(); go(); });
  form.addEventListener('input', () => { s.dirty = true; }); s.formTitle = o.title; for (const f of o.fields) CUSTOM[f.t]?.init(form, f, o.values?.[f.k]); o.ready?.(form, s); refill(form, s, o.title); return s;
};
// Searchable list. items: [{id,title,sub,right}], returns the chosen id, or 'new'
export const pick = o => new Promise(res => {
  let val = null;
  const row = x => h`<button type="button" class="row" data-pick="${x.id}"><span><b>${x.title}</b>${x.sub ? h`<small>${x.sub}</small>` : ''}</span>${x.right ? h`<span class="r">${x.right}</span>` : ''}</button>`;
  const s = sheet({ title: o.title, size: 'tall', onClose: () => res(val), body: h`<label class="search">${icon('search')}<input type="search" placeholder="${o.ph || 'Search'}" aria-label="Search" autofocus></label><div class="list flat" data-l></div>`, foot: o.add ? h`<button type="button" class="btn" data-pick="new">${icon('plus')}<span>${o.add}</span></button>` : '' });
  const draw = q => { const w = q.toLowerCase().split(/\s+/).filter(Boolean), r = o.items.filter(x => { const t = `${x.title} ${x.sub || ''} ${x.find || ''}`.toLowerCase(); return w.every(y => t.includes(y)); }); $('[data-l]', s.el).innerHTML = (r.length ? h`${r.slice(0, 80).map(row)}` : h`<p class="none">${q ? 'No match found.' : o.none || 'Nothing added yet.'}</p>`).s; };
  draw(''); const inp = $('input', s.el); inp.oninput = () => draw(inp.value);
  inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('[data-l] [data-pick]', s.el)?.click(); } };
  s.el.addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (b) { val = b.dataset.pick; s.close(); } });
});
export const menu = (title, items) => pick0(title, items);
const pick0 = (title, items) => new Promise(res => {
  let val = null; const s = sheet({ title, size: 'small', onClose: () => res(val), body: h`<div class="list flat">${items.map(([id, l, ic, sub]) => h`<button type="button" class="row" data-pick="${id}">${icon(ic || 'chevron-right')}<span><b>${l}</b>${sub ? h`<small>${sub}</small>` : ''}</span></button>`)}</div>` });
  s.el.addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (b) { val = b.dataset.pick; s.close(); } });
});

// ---------- files ----------
export const download = (data, name, type) => { const b = data instanceof Blob ? data : new Blob([data], { type: type || 'text/plain;charset=utf-8' }), u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); };
export const readAs = (f, how = 'DataURL') => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r['readAs' + how](f); });
export const shrink = async (file, max = 1600, png = false, q = .82) => {
  const url = URL.createObjectURL(file);
  try {
    const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('image')); i.src = url; });
    const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
    const g = c.getContext('2d'); if (!png) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); } g.drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL(png ? 'image/png' : 'image/jpeg', q);
  } finally { URL.revokeObjectURL(url); }
};
export const countUp = (el, to, fmt) => {
  if (document.documentElement.dataset.motion === 'off' || !to) { el.textContent = fmt(to); return; }
  const t0 = performance.now(), step = n => { const p = Math.min(1, (n - t0) / 600); el.textContent = fmt(p < 1 ? Math.round(to * (1 - (1 - p) ** 3) / 100) * 100 : to); if (p < 1 && el.isConnected) requestAnimationFrame(step); };
  requestAnimationFrame(step);
};
