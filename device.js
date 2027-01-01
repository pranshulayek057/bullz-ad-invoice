// Things that belong to this phone or PC only: PIN lock, install, theme and updates.
import { h, $, toast, run, icon, btn, A, saving, ask, formSheet, sheetOpen, keepForms } from './ui.js';
import { ls, S, auth, Note, ping } from './store.js';
import { stamp } from './core.js';
import { paintScene } from './scene.js';

// ---------- PIN lock ----------
const enc = new TextEncoder(), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const hash = async (pin, salt) => hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 150000 }, await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']), 256));
export const pin = () => ls.get('pin');
export const setPin = async (code, mins) => { const salt = hex(crypto.getRandomValues(new Uint8Array(16))); ls.set('pin', { salt, hash: await hash(code, salt), mins, tries: 0, len: code.length }); };
const WAIT = 60000, left = p => Math.ceil(((p.until || 0) - Date.now()) / 1000), waitText = s => `Too many wrong PINs. Please wait ${s} second${s === 1 ? '' : 's'}.`;
// Returns an empty text if the PIN is right, or the message to show. After 5 wrong tries there is a wait of 1 minute.
export const tryPin = async code => {
  const p = pin(); if (!p) return ''; if (left(p) > 0) return waitText(left(p)); if (p.tries >= 5) p.tries = 0;
  p.tries++; p.until = p.tries >= 5 ? Date.now() + WAIT : 0; ls.set('pin', p); if (await hash(code, p.salt) === p.hash) { p.tries = 0; p.until = 0; if (!p.len) p.len = code.length; ls.set('pin', p); return ''; }
  return p.tries >= 5 ? waitText(60) : `Wrong PIN. ${5 - p.tries} ${p.tries === 4 ? 'try' : 'tries'} left.`;
};
let locked = false, last = Date.now();
export const isLocked = () => locked;
export const lock = () => {
  if (locked || !pin()) return; locked = true; ls.set('locked', 1); const el = document.createElement('div'); el.id = 'lock'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'App locked');
  const n = pin().len || 0; let code = '', clock;
  el.innerHTML = h`<div class="lockbox"><span class="mark">${icon('lock')}</span><h1>Enter your PIN</h1><div class="pd" aria-hidden="true"></div><p class="err" role="alert"></p><div class="pad">${['1', '2', '3', '4', '5', '6', '7', '8', '9', 'x', '0', 'ok'].map(k => k === 'x' ? h`<button type="button" data-n="x" aria-label="Delete the last digit">${icon('delete')}</button>` : k === 'ok' ? h`<button type="button" data-n="ok" aria-label="Open" ${n ? 'hidden' : ''}>${icon('check')}</button>` : h`<button type="button" data-n="${k}">${k}</button>`)}</div><button class="lnk" type="button" data-forgot>Forgot PIN?</button></div>`.s;
  document.body.append(el); $('#app').inert = true; $('#sheets').inert = true; const err = $('.err', el), dots = () => { $('.pd', el).innerHTML = [...Array(n || Math.max(4, code.length))].map((_, i) => `<i class="${i < code.length ? 'on' : ''}"></i>`).join(''); }; dots();
  const open = () => { locked = false; ls.set('locked', null); last = Date.now(); hiddenAt = 0; clearInterval(clock); removeEventListener('keydown', key, true); el.classList.add('gone'); setTimeout(() => el.remove(), 220); $('#app').inert = false; $('#sheets').inert = false; unlocked.forEach(f => f()); };
  const hold = () => { clearInterval(clock); const t = () => { const s = left(pin() || {}); el.classList.toggle('wait', s > 0); if (s > 0) err.textContent = waitText(s); else { clearInterval(clock); if (/wait/.test(err.textContent)) err.textContent = ''; } }; t(); clock = setInterval(t, 1000); }; if (left(pin()) > 0) hold();
  let checking = false; const check = async () => { if (checking) return; checking = true; const m = await tryPin(code); checking = false; code = ''; if (!m) return open(); err.textContent = m; el.firstChild.classList.remove('no'); void el.offsetWidth; el.firstChild.classList.add('no'); dots(); if (left(pin()) > 0) hold(); };
  const press = k => { if (el.classList.contains('wait') || checking || el.dataset.pass) return; if (k === 'x') code = code.slice(0, -1); else if (k === 'ok') { if (code.length >= 4) check(); return; } else if (code.length < (n || 6)) code += k; if (code) err.textContent = ''; dots(); if (n && code.length === n) setTimeout(check, 60); };
  const key = e => { if (el.dataset.pass) return; if (/^\d$/.test(e.key)) { e.preventDefault(); press(e.key); } else if (e.key === 'Backspace') { e.preventDefault(); press('x'); } else if (e.key === 'Enter' && !e.target.closest?.('#lock button')) { e.preventDefault(); press('ok'); } }; addEventListener('keydown', key, true);
  $('.pad', el).onclick = e => { const b = e.target.closest('[data-n]'); if (b) press(b.dataset.n); }; setTimeout(() => $('.pad button', el)?.focus({ preventScroll: true }), 50);
  $('[data-forgot]', el).onclick = () => {
    if (S.mode === 'demo') { ls.set('pin', null); open(); toast('Practice mode: the PIN was removed.'); return; }
    el.dataset.pass = 1; clearInterval(clock); el.classList.remove('wait'); el.firstChild.innerHTML = h`<span class="mark">${icon('key-round')}</span><h1>Forgot PIN</h1><p class="lead">Enter the password of your account. The PIN is then removed, and you can set a new one. This needs internet.</p><form novalidate><input type="password" autocomplete="current-password" aria-label="Account password" maxlength="100"><p class="err" role="alert"></p><button class="btn main" type="submit">Remove the PIN</button><button class="lnk" type="button" data-bk>Back</button></form>`.s; const i = $('input', el), er = $('.err', el); i.focus();
    $('[data-bk]', el).onclick = () => { removeEventListener('keydown', key, true); el.remove(); locked = false; lock(); };
    $('form', el).onsubmit = e => { e.preventDefault(); run($('.main', el), async () => { try { await auth.verify(i.value); ls.set('pin', null); open(); toast('The PIN was removed. Set a new one in Settings > This device.'); } catch (x) { i.value = ''; er.textContent = /network/.test(x?.code || '') ? 'Internet is needed for this step.' : /too-many/.test(x?.code || '') ? 'Too many attempts. Please wait a few minutes.' : 'The password is not correct.'; } }); };
  };
};
let hiddenAt = 0; const unlocked = []; export const onUnlock = f => { unlocked.push(f); };
export const startLock = () => {
  const p0 = pin(), up = ls.get('updated'); ls.set('updated', null); if (p0 && !(up && Date.now() - up < 20000 && !ls.get('locked'))) lock();      // no second PIN when the app only restarted for its own update
  ['pointerdown', 'keydown', 'scroll'].forEach(e => addEventListener(e, () => { if (!locked) last = Date.now(); }, { passive: true, capture: true }));
  const check = () => { const p = pin(); if (p && !locked && p.mins && Date.now() - last > p.mins * 60000) lock(); };
  setInterval(check, 5000); document.addEventListener('visibilitychange', () => { if (document.hidden) { hiddenAt = Date.now(); if (pin()?.mins === 0) lock(); } else { const p = pin(); if (p && hiddenAt && Date.now() - hiddenAt > p.mins * 60000) lock(); hiddenAt = 0; check(); } });
  addEventListener('keydown', e => { if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyL' && S.state === 'ready') { e.preventDefault(); A.lockNow(); } });
};
A.lockNow = async () => { if (pin()) return lock(); if (await ask({ title: 'Set a PIN first', text: 'The app can be locked after you choose a 4-digit PIN for this device.', ok: 'Set a PIN' })) { await A.setPin(); } };
const TIMES = [[0, 'As soon as I leave the app'], [1, '1 minute'], [5, '5 minutes'], [30, '30 minutes']];
A.setPin = () => formSheet({
  title: pin() ? 'Change PIN' : 'Set a PIN', ok: 'Save PIN', values: { mins: pin()?.mins ?? 5 }, fields: [...(pin() ? [{ k: 'old', l: 'Current PIN', t: 'password', num: true, req: true, max: 6, w: 2 }] : []), { k: 'a', l: 'New PIN (4 digits)', t: 'password', num: true, ac: 'new-password', req: true, max: 4, check: v => /^\d{4}$/.test(v) ? '' : 'Use 4 digits.' }, { k: 'b', l: 'New PIN again', t: 'password', num: true, ac: 'new-password', req: true, max: 4, check: (v, r) => v === r.a ? '' : 'The two PINs do not match.' }, { k: 'mins', l: 'Ask for the PIN again after', t: 'select', blank: false, w: 2, o: TIMES, hint: 'The PIN is always asked for when the app opens' }],
  onSave: async v => { if (pin()) { const m = await tryPin(v.old); if (m) throw new Note(m); } await setPin(v.a, +v.mins); ls.set('lockHint', 1); toast('PIN saved for this device.'); ping(); }
});
A.pinTime = async () => { const p = pin(), v = p && await ask({ title: 'Lock timing', ok: 'Save', fields: [{ k: 'mins', l: 'Ask for the PIN again after', t: 'select', blank: false, w: 2, o: [...TIMES, ...(TIMES.some(t => t[0] === p.mins) ? [] : [[p.mins, p.mins === 60 ? '1 hour' : p.mins + ' minutes']])], v: p.mins }, { k: 'p', l: 'Current PIN', t: 'password', num: true, req: true, max: 6, w: 2 }], check: v => tryPin(v.p) }); if (v) { ls.set('pin', { ...pin(), mins: +v.mins }); toast('Saved.'); ping(); } };
A.dropPin = async () => { const r = await ask({ title: 'Turn off the app lock?', ok: 'Turn off', danger: true, fields: [{ k: 'p', l: 'Current PIN', t: 'password', num: true, req: true, max: 6 }], check: v => tryPin(v.p) }); if (r) { ls.set('pin', null); toast('The app lock is off.'); ping(); } };

// ---------- look and feel ----------
export const THEMES = [['dark', 'Black and orange'], ['light', 'Light'], ['blue', 'Royal Blue'], ['emerald', 'Emerald'], ['sunset', 'Sunset'], ['rose', 'Rose Gold']];
export const BACKS = [['scene', 'Moving scene'], ['moving', 'Moving colours'], ['gradient', 'Soft gradient'], ['fabric', 'Fabric pattern'], ['', 'Plain']];
const SIDE = { dark: '#0a0a0b', light: '#0a0a0b', blue: '#070d1e', emerald: '#04110c', sunset: '#1a0a18', rose: '#33191d' };
export const theme = () => { const t = ls.get('theme'); return THEMES.some(x => x[0] === t) ? t : 'dark'; };
export const back = () => ls.get('back') ?? 'scene';
// Motion follows the phone or PC: if it asks for less motion, nothing moves here. Otherwise the choice made here counts.
const less = matchMedia('(prefers-reduced-motion:reduce)'); less.addEventListener?.('change', () => { applyLook(); ping(); });
export const lessMotion = () => less.matches;
export const motionOn = () => !less.matches && ls.get('motion') !== false;
export const applyLook = () => {
  const r = document.documentElement, b = back(), m = motionOn(); r.dataset.theme = theme(); b ? r.dataset.bg = b === 'scene' || (b === 'moving' && !m) ? 'gradient' : b : delete r.dataset.bg; r.dataset.motion = m ? 'on' : 'off';
  paintScene(theme(), b === 'scene', m); $('meta[name=theme-color]')?.setAttribute('content', SIDE[theme()]);
};
A.look = el => { const [k, v] = el.dataset.v.split(':'), r = document.documentElement; if (motionOn()) r.classList.add('fade'); ls.set(k, k === 'motion' ? v === 'on' : v); if (k === 'fest') ls.set('festive', null); applyLook(); setTimeout(() => r.classList.remove('fade'), 350); ping(); };

// ---------- install ----------
// On a phone, pop.js shows a window until the app is installed. On a PC, the button is only in Settings.
let bip = null;
export const standalone = () => matchMedia('(display-mode: standalone),(display-mode: window-controls-overlay),(display-mode: minimal-ui)').matches || navigator.standalone === true;
export const ios = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (standalone()) ls.set('installed', 1);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); bip = e; ls.set('installed', null); ping(); });   // the browser offers this only while the app is not installed
addEventListener('appinstalled', () => { bip = null; ls.set('installed', 1); toast('The app is installed. Open it from your home screen or start menu.'); ping(); });
navigator.getInstalledRelatedApps?.().then(a => { if (a.length) { ls.set('installed', 1); ping(); } }).catch(() => { });
export const installState = () => standalone() ? 'inside' : ls.get('installed') ? 'installed' : bip ? 'ready' : ios() ? 'ios' : 'none';
A.install = async () => { if (!bip) { toast(ios() ? 'In Safari, tap Share, then "Add to Home Screen".' : 'Use your browser menu and choose "Install app".', { ms: 7000 }); return; } const e = bip; bip = null; e.prompt(); const r = await e.userChoice; if (r.outcome === 'accepted') ls.set('installed', 1); ping(); };

// ---------- updates ----------
/* Updates are compulsory and need no button.
   At the start: freshStart() asks the server for the newest version before anything is shown, so an old version never opens while there is internet.
   While working: a new version installs in the background. What is being typed is kept, and the app opens again in the new version. */
const V = self.APP_VERSION; let reg = null, checked = 0, going = false, ready = false, starting = true;
const busyNow = () => saving() || !!$('#toasts .busy');
const restart = () => {
  if (going) return; if (busyNow()) { setTimeout(restart, 400); return; } going = true; const t = keepForms(); ls.set('updated', Date.now()); ls.set('updForm', t || null);
  const b = document.createElement('div'); b.className = 'updv'; b.innerHTML = '<div class="spin"></div><b>Opening the new version</b>'; document.body.append(b); setTimeout(() => location.reload(), 500);      // drafts are written within 300 ms
};
const online = async () => { const c = new AbortController(), t = setTimeout(() => c.abort(), 6000); try { const r = await fetch('version.js?' + Date.now(), { cache: 'no-store', signal: c.signal }); return r.ok ? (await r.text()).match(/APP_VERSION = '([^']+)'/)?.[1] || '' : ''; } catch { return ''; } finally { clearTimeout(t); } };
const settled = w => new Promise(r => { if (!w) return r(false); const f = () => { if (w.state === 'activated' || w.state === 'redundant') r(w.state === 'activated'); }; w.addEventListener('statechange', f); f(); });
// True when the app may be shown. If a newer version exists, it is installed first and the page opens again.
export const freshStart = async wait => {
  const sw = navigator.serviceWorker; if (!sw?.controller || !navigator.onLine) { starting = false; return true; }
  const n = await online(); if (!n || n === V) { starting = false; return true; }
  if (ls.get('triedV') === n && Date.now() - (ls.get('triedAt') || 0) < 120000) { starting = false; return true; } wait(n);
  try { const r = reg || await sw.getRegistration(); await r.update(); const w = r.installing || r.waiting, done = await Promise.race([settled(w), new Promise(x => setTimeout(() => x(false), 90000))]); ls.set('triedV', n); ls.set('triedAt', Date.now()); if (done) { going = true; ls.set('updated', Date.now()); location.reload(); return false; } } catch { }
  starting = false; return true;                                  // no connection to finish the download: work goes on, and the update follows by itself
};
// What is new: once for each user of this device, after an update.
export const newsDue = () => { const id = S.me?.id; return !!id && ls.get('news') === V && (ls.get('newsSeen') || {})[id] !== V; };
export const markNews = () => { if (S.me) ls.set('newsSeen', { ...ls.get('newsSeen'), [S.me.id]: V }); };
const label = () => matchMedia('(pointer:coarse)').matches ? 'Check for app update' : 'Check for updates';
export const updBox = () => h`<section class="card updbox"><span class="ti k-services">${icon('refresh-cw')}</span><span class="rm"><b>App version ${V}</b><small>${ls.get('updAt') ? `Last checked: ${stamp(ls.get('updAt'))}` : 'Updates install by themselves.'}</small></span>${btn(label(), 'checkUpd')}</section>`;
A.checkUpd = async () => {
  if (!navigator.onLine) throw new Note('There is no internet. Please connect and try again.');
  if (!reg) { toast('Reload the page to get the latest version. This browser does not keep a copy of the app.', { ms: 7000 }); return; }
  try { await reg.update(); } catch { throw new Note('The check did not work. Please check the internet and try again.'); }
  ls.set('updAt', Date.now()); const w = reg.installing || reg.waiting; if (!w) { const n = await online(); if (n && n !== V) { toast('A new version is being prepared on the server. It opens by itself in a minute or two.', { ms: 8000 }); setTimeout(() => reg.update().catch(() => { }), 60000); } else toast(`You have the latest version, ${V}.`); if (!sheetOpen()) ping(); return; }
  toast('A new version was found. It opens by itself in a moment.', { ms: 20000 }); if (!await Promise.race([settled(w), new Promise(r => setTimeout(() => r(true), 300000))]) && !going) throw new Note('The new version could not be downloaded completely. Please try again in a few minutes.');
};
export const startUpdates = async () => {
  const old = ls.get('version'); if (old !== V) { ls.set('version', V); if (old) ls.set('news', V); } ls.set('opens', (ls.get('opens') || 0) + 1); const kept = ls.get('updForm'); if (kept) { ls.set('updForm', null); setTimeout(() => toast(`The app was updated. What you typed in "${kept}" was kept: open it again to go on.`, { ms: 10000 }), 1500); }
  if (!('serviceWorker' in navigator)) return;
  let had = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had) { had = true; return; } if (!starting) restart(); });
  try {
    reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
    const look = force => { if (!navigator.onLine || (!force && Date.now() - checked < 60000)) return; checked = Date.now(); reg.update().then(() => ls.set('updAt', Date.now())).catch(() => { }); };
    look(true); setInterval(() => look(true), 6e5); addEventListener('online', () => look(true)); addEventListener('focus', () => look()); addEventListener('hashchange', () => look()); document.addEventListener('visibilitychange', () => { if (!document.hidden) look(); });
    navigator.serviceWorker.ready.then(r => r.active?.postMessage('repair'));
  } catch { }
};
