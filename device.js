// Things that belong to this phone or PC only: PIN lock, install, theme and updates.
import { h, $, sheet, toast, run, icon, btn, A, isDirty, saving, ask, formSheet, sheetOpen } from './ui.js';
import { ls, S, auth, Note, ping } from './store.js';
import { stamp } from './core.js';
import { paintScene } from './scene.js';

// ---------- PIN lock ----------
const enc = new TextEncoder(), hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const hash = async (pin, salt) => hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 150000 }, await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']), 256));
export const pin = () => ls.get('pin');
export const setPin = async (code, mins) => { const salt = hex(crypto.getRandomValues(new Uint8Array(16))); ls.set('pin', { salt, hash: await hash(code, salt), mins, tries: 0 }); };
// Returns an empty text if the PIN is right, or the message to show.
export const tryPin = async code => {
  const p = pin(); if (!p) return ''; if (p.tries >= 5) return 'Too many wrong attempts. Use "Forgot PIN" and your account password.';
  p.tries++; ls.set('pin', p); if (await hash(code, p.salt) === p.hash) { p.tries = 0; ls.set('pin', p); return ''; }
  return p.tries >= 5 ? 'Too many wrong attempts. Use "Forgot PIN" and your account password.' : `Wrong PIN. ${5 - p.tries} attempt${5 - p.tries > 1 ? 's' : ''} left.`;
};
let locked = false, last = Date.now();
export const isLocked = () => locked;
export const lock = () => {
  if (locked || !pin()) return; locked = true; ls.set('locked', 1); const el = document.createElement('div'); el.id = 'lock'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'App locked');
  el.innerHTML = h`<form class="lockbox" novalidate><span class="mark">${icon('lock')}</span><h1>Enter your PIN</h1><input type="password" inputmode="numeric" autocomplete="off" maxlength="6" aria-label="PIN" name="pin"><p class="err" role="alert"></p><button class="btn main" type="submit">Unlock</button><button class="btn ghost" type="button" data-forgot>Forgot PIN</button></form>`.s;
  document.body.append(el); $('#app').inert = true; $('#sheets').inert = true; const inp = $('input', el), err = $('.err', el); setTimeout(() => inp.focus(), 50);
  const open = () => { locked = false; ls.set('locked', null); last = Date.now(); el.remove(); $('#app').inert = false; $('#sheets').inert = false; };
  $('form', el).onsubmit = e => { e.preventDefault(); run($('.main', el), async () => { const m = await tryPin(inp.value); inp.value = ''; if (m) { err.textContent = m; inp.focus(); } else open(); }); };
  $('[data-forgot]', el).onclick = () => {
    if (S.mode === 'demo') { ls.set('pin', null); open(); toast('Practice mode: the PIN was removed.'); return; }
    $('h1', el).textContent = 'Enter your account password'; inp.type = 'password'; inp.inputMode = 'text'; inp.maxLength = 100; inp.setAttribute('aria-label', 'Password'); err.textContent = 'This needs internet. The PIN will be removed, and you can set a new one in Settings.'; $('[data-forgot]', el).remove(); inp.focus();
    $('form', el).onsubmit = e => { e.preventDefault(); run($('.main', el), async () => { try { await auth.verify(inp.value); ls.set('pin', null); open(); toast('PIN removed. Set a new one in Settings > This device.'); } catch (x) { inp.value = ''; err.textContent = /network/.test(x?.code || '') ? 'Internet is needed for this step.' : /too-many/.test(x?.code || '') ? 'Too many attempts. Please wait a few minutes.' : 'The password is not correct.'; } }); };
  };
};
export const startLock = () => {
  if (pin()) lock();
  ['pointerdown', 'keydown', 'scroll'].forEach(e => addEventListener(e, () => { if (!locked) last = Date.now(); }, { passive: true, capture: true }));
  const check = () => { const p = pin(); if (p && !locked && Date.now() - last > p.mins * 60000) lock(); };
  setInterval(check, 5000); document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
};
A.lockNow = () => lock();
A.setPin = () => formSheet({
  title: pin() ? 'Change PIN' : 'Set a PIN', ok: 'Save PIN', values: { mins: pin()?.mins || 5 }, fields: [...(pin() ? [{ k: 'old', l: 'Current PIN', t: 'password', req: true, max: 6 }] : []), { k: 'a', l: 'New PIN (4 to 6 digits)', t: 'password', ac: 'new-password', req: true, max: 6, check: v => /^\d{4,6}$/.test(v) ? '' : 'Use 4 to 6 digits.' }, { k: 'b', l: 'New PIN again', t: 'password', ac: 'new-password', req: true, max: 6, check: (v, r) => v === r.a ? '' : 'The two PINs do not match.' }, { k: 'mins', l: 'Lock automatically after', t: 'select', blank: false, o: [[1, '1 minute'], [5, '5 minutes'], [15, '15 minutes'], [60, '1 hour']] }],
  onSave: async v => { if (pin()) { const m = await tryPin(v.old); if (m) throw new Note(m); } await setPin(v.a, +v.mins); toast('PIN saved for this device.'); ping(); }
});
A.dropPin = async () => { const r = await ask({ title: 'Remove the PIN?', ok: 'Remove', danger: true, fields: [{ k: 'p', l: 'Current PIN', t: 'password', req: true, max: 6 }], check: v => tryPin(v.p) }); if (r) { ls.set('pin', null); toast('PIN removed.'); ping(); } };

// ---------- look and feel ----------
export const THEMES = [['dark', 'Black and orange'], ['light', 'Light'], ['blue', 'Royal Blue'], ['emerald', 'Emerald'], ['sunset', 'Sunset'], ['rose', 'Rose Gold']];
export const BACKS = [['scene', 'Moving scene'], ['moving', 'Moving colours'], ['gradient', 'Soft gradient'], ['fabric', 'Fabric pattern'], ['', 'Plain']];
const SIDE = { dark: '#0a0a0b', light: '#0a0a0b', blue: '#070d1e', emerald: '#04110c', sunset: '#1a0a18', rose: '#33191d' };
export const theme = () => { const t = ls.get('theme'); return THEMES.some(x => x[0] === t) ? t : 'dark'; };
export const back = () => ls.get('back') ?? 'scene';
// Motion is on unless it is switched off here, or the phone or PC itself asks for less motion and nothing was chosen here.
export const motionOn = () => ls.get('motion') ?? !matchMedia('(prefers-reduced-motion:reduce)').matches;
export const applyLook = () => {
  const r = document.documentElement, b = back(), m = motionOn(); r.dataset.theme = theme(); b ? r.dataset.bg = b === 'scene' || (b === 'moving' && !m) ? 'gradient' : b : delete r.dataset.bg; r.dataset.motion = m ? 'on' : 'off';
  paintScene(theme(), b === 'scene', m); $('meta[name=theme-color]')?.setAttribute('content', SIDE[theme()]);
};
A.look = el => { const [k, v] = el.dataset.v.split(':'), r = document.documentElement; if (motionOn()) r.classList.add('fade'); ls.set(k, k === 'motion' ? v === 'on' : v); if (k === 'fest') ls.set('festive', null); applyLook(); setTimeout(() => r.classList.remove('fade'), 350); ping(); };

// ---------- install ----------
// The install card is shown only in a browser tab, only when the app is not installed, and only once.
let bip = null;
const standalone = () => matchMedia('(display-mode: standalone),(display-mode: window-controls-overlay),(display-mode: minimal-ui)').matches || navigator.standalone === true;
const ios = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (standalone()) ls.set('installed', 1);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); bip = e; ls.set('installed', null); ping(); });   // the browser offers this only while the app is not installed
addEventListener('appinstalled', () => { bip = null; ls.set('installed', 1); ls.set('installSeen', 1); toast('The app is installed. Open it from your home screen or start menu.'); ping(); });
navigator.getInstalledRelatedApps?.().then(a => { if (a.length) { ls.set('installed', 1); ping(); } }).catch(() => { });
export const installState = () => standalone() ? 'inside' : ls.get('installed') ? 'installed' : bip ? 'ready' : ios() ? 'ios' : 'none';
export const installCard = () => { const st = installState(); if (!['ready', 'ios'].includes(st) || ls.get('installSeen')) return ''; return h`<section class="install"><img src="icon-192.png" alt="" width="52" height="52"><div><b>Install the app on this ${matchMedia('(pointer:coarse)').matches ? 'phone' : 'computer'}</b><p>${st === 'ios' ? 'In Safari, tap Share, then "Add to Home Screen".' : 'It opens in its own window and keeps your drafts without internet.'}</p></div>${st === 'ready' ? btn('Install', 'install', { kind: 'main', icon: 'download' }) : ''}<button type="button" class="ib" data-a="installHide" aria-label="Close">${icon('x')}</button></section>`; };
A.install = async () => { if (!bip) { toast(ios() ? 'In Safari, tap Share, then "Add to Home Screen".' : 'Use your browser menu and choose "Install app".', { ms: 7000 }); return; } const e = bip; bip = null; e.prompt(); const r = await e.userChoice; ls.set('installSeen', 1); if (r.outcome === 'accepted') ls.set('installed', 1); ping(); };
A.installHide = () => { ls.set('installSeen', 1); toast('You can install it later from Settings > This device.'); ping(); };

// ---------- updates ----------
// Updates are compulsory. They install at once when nothing is being typed, and otherwise after a short countdown.
const GRACE = 60, GRACE_FORM = 180, V = self.APP_VERSION;
let reg = null, since = 0, limit = 0, typed = 0, checked = 0, going = false, asked = false, shown = '', secs = 0;
const typing = () => !!document.activeElement?.matches?.('input,textarea,select') && !locked, form = () => isDirty();
const install = () => { if (going) return; going = true; setTimeout(() => location.reload(), 450); };       // the draft on screen is saved first
const step = () => {
  seen(); if (!since || going || saving()) return;                             // never in the middle of saving
  const resting = !typing() || Date.now() - typed > 20000;
  if (!form() && (asked || document.hidden || locked || (!sheetOpen() && resting))) return install();
  if (!limit) limit = Date.now() + (form() ? GRACE_FORM : GRACE) * 1000;
  const left = Math.ceil((limit - Date.now()) / 1000); if (left <= 0) return install();
  let bar = $('#upd'); if (!bar) { bar = document.createElement('div'); bar.id = 'upd'; bar.setAttribute('role', 'alert'); bar.innerHTML = h`<span></span><button type="button" class="btn small">Update now</button>`.s; $('button', bar).onclick = install; document.body.append(bar); }
  $('span', bar).textContent = `A new version installs in ${left >= 60 ? Math.floor(left / 60) + ' min ' : ''}${left % 60} s. ${form() ? 'Please save this form now.' : 'Your draft is saved.'}`;
};
// The list of changes is shown on Home once for each user of this device. It goes when it is closed, or when the person leaves Home after seeing it.
const seenBy = () => ls.get('newsSeen') || {}, markSeen = () => { if (S.me) ls.set('newsSeen', { ...seenBy(), [S.me.id]: V }); };
const seen = () => { if (!shown || document.hidden || locked || !$('.news')) { secs = 0; return; } if (++secs === 2) markSeen(); };
export const newsCard = () => { const id = S.me?.id; if (!id || ls.get('news') !== V || (seenBy()[id] === V && shown !== id)) return ''; shown = id; return h`<section class="card news"><header><h2>${icon('circle-check')}<span>Updated to version ${V}</span></h2><button type="button" class="ib" data-a="newsHide" aria-label="Close">${icon('x')}</button></header><ul class="probs">${self.APP_CHANGES.map(c => h`<li>${c}</li>`)}</ul></section>`; };
A.newsHide = () => { markSeen(); shown = ''; ping(); };
addEventListener('hashchange', () => { shown = ''; secs = 0; });
const label = () => matchMedia('(pointer:coarse)').matches ? 'Check for app update' : 'Check for updates';
export const updBox = () => h`<section class="card updbox"><span class="ti k-services">${icon('refresh-cw')}</span><span class="rm"><b>App version ${V}</b><small>${ls.get('updAt') ? `Last checked: ${stamp(ls.get('updAt'))}` : 'Updates install by themselves.'}</small></span>${btn(label(), 'checkUpd')}</section>`;
A.checkUpd = async () => {
  if (!navigator.onLine) throw new Note('There is no internet. Please connect and try again.');
  if (since) { asked = true; return; } if (!reg) { toast('Reload the page to get the latest version. This browser does not keep a copy of the app.', { ms: 7000 }); return; }
  try { await reg.update(); } catch { throw new Note('The check did not work. Please check the internet and try again.'); }
  ls.set('updAt', Date.now()); const w = reg.installing || reg.waiting; if (!w) { if (!since) toast(`You have the latest version, ${V}.`); asked = !!since; if (!sheetOpen()) ping(); return; }
  asked = true; toast('A new version was found. It is being installed, and the app then opens again by itself.', { ms: 20000 });
  await new Promise(r => { const f = () => { if (w.state === 'activated' || w.state === 'redundant') r(); }; w.addEventListener('statechange', f); f(); setTimeout(r, 300000); });
  if (w.state === 'redundant' && !since) { asked = false; throw new Note('The new version could not be downloaded completely. Please try again in a few minutes.'); }
};
export const startUpdates = async () => {
  const old = ls.get('version'); if (old !== V) { ls.set('version', V); if (old) ls.set('news', V); }
  setInterval(step, 1000); addEventListener('input', () => { typed = Date.now(); }, true); if (!('serviceWorker' in navigator)) return;
  let had = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had) { had = true; return; } since ||= Date.now(); step(); });
  try {
    reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
    const look = force => { if (!navigator.onLine || (!force && Date.now() - checked < 60000)) return; checked = Date.now(); reg.update().then(() => ls.set('updAt', Date.now())).catch(() => { }); };
    look(true); setInterval(() => look(true), 6e5); addEventListener('online', () => look(true)); addEventListener('focus', () => look()); addEventListener('hashchange', () => look()); document.addEventListener('visibilitychange', () => { if (!document.hidden) look(); else step(); });
    navigator.serviceWorker.ready.then(r => r.active?.postMessage('repair'));
  } catch { }
};
