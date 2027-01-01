// The windows that appear by themselves on Home, one after the other: festival wish, what is new, app lock, install.
import { h, $, raw, icon, btn, sheet, sheetOpen, A, run } from './ui.js';
import { ls, S, all } from './store.js';
import { today } from './core.js';
import { FEST, festival, festPick, wishArt } from './festive.js';
import { opt } from './views.js';
import { pin, isLocked, installState, standalone, ios, newsDue, markNews } from './device.js';
const phone = () => matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 900;
let busy = false, shownInstall = false, timer;
const home = () => S.state === 'ready' && /^(#\/?(home)?)?$/.test(location.hash) && !!$('.shell') && !isLocked() && !sheetOpen() && !document.hidden && !$('.wish');
const next = () => { busy = false; clearTimeout(timer); timer = setTimeout(homePops, 450); };
export const homePops = () => {
  if (busy || !home()) return; const t = today(), f = festival(t);
  if (f && opt('wish') && festPick() !== 'off' && ls.get('wished') !== f + t.slice(0, 4)) { busy = true; return wish(f, t, next); }
  if (newsDue()) { busy = true; return news(next); }
  if (!pin() && !ls.get('lockHint') && (ls.get('opens') || 0) > 1 && all('clients').length) { busy = true; return lockHint(next); }
  if (phone() && !standalone() && !shownInstall && !['inside', 'installed'].includes(installState())) { shownInstall = true; busy = true; return installPop(next); }
};
const wish = (f, t, done) => {
  const el = document.createElement('div'), y = t.slice(0, 4), text = f === 'newyear' ? `Happy New Year ${y}` : FEST[f][1]; el.className = 'wish f-' + f; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', text);
  el.innerHTML = h`<div class="wfall" aria-hidden="true">${wishArt(f, 14)}</div><div class="wbox"><div class="wart" aria-hidden="true">${wishArt(f, 5)}</div><h1>${text}</h1><p>Wishing you joy, good health and a successful year of business.</p><button type="button" class="btn main">Close</button></div>`.s;
  if (f !== 'newyear') $('p', el).textContent = 'Wishing you, your family and your team joy, good health and success.';
  const shut = () => { if (!el.isConnected || el.classList.contains('gone')) return; ls.set('wished', f + y); el.classList.add('gone'); $('#app').inert = false; setTimeout(() => el.remove(), 320); removeEventListener('keydown', key); done(); }, key = e => { if (e.key === 'Escape') shut(); };
  document.body.append(el); $('#app').inert = true; $('button', el).onclick = shut; addEventListener('keydown', key); setTimeout(() => $('button', el).focus(), 60);
};
const news = done => {
  const s = sheet({ title: 'What is new', size: 'news', onClose: () => { markNews(); done(); }, head: h`<span class="nh"><span class="nb">${icon('sparkles')}</span><span><h2>What is new</h2><small>Version ${self.APP_VERSION}</small></span></span>`, body: h`<ul class="nl">${self.APP_CHANGES.slice(0, 5).map(([ic, t, d], i) => h`<li style="--i:${i}"><span class="ti k-${['quotes', 'payments', 'clients', 'purchases', 'services'][i]}">${icon(ic)}</span><span><b>${t}</b><small>${d}</small></span></li>`)}</ul>`, foot: h`<p class="nthx"><i aria-hidden="true">❤️</i> Thank you for using this app. Made with care by <span style="white-space:nowrap"><b>Pranshu Layek</b> <i aria-hidden="true">❤️</i></span></p><button type="button" class="btn main" data-close>Close</button>` });
  return s;
};
const lockHint = done => {
  let go = false; const s = sheet({ title: 'Protect your records', size: 'small', onClose: () => { ls.set('lockHint', 1); done(); if (go) run(null, async () => A.setPin()); }, body: h`<div class="empty tight"><span class="bigb">${icon('lock')}</span><p>Set a 4-digit PIN, so that nobody else who picks up this device can open your invoices and payments.</p></div>`, foot: h`<button type="button" class="btn ghost" data-close>Not now</button><button type="button" class="btn main" data-y>Set a PIN</button>` });
  $('[data-y]', s.el).onclick = () => { go = true; s.close(); };
};
const installPop = done => {
  const st = installState(), step = (n, t) => h`<li><b>${n}</b><span>${t}</span></li>`;
  const s = sheet({ title: 'Install the app', size: 'small', onClose: done, head: h`<span class="nh"><img src="icon-192.png" alt="" width="44" height="44"><span><h2>Install the app</h2><small>Bullz Ad Invoice</small></span></span>`, body: st === 'ready' ? h`<p>It opens from your home screen in its own window, starts faster, and keeps your drafts without internet.</p>` : h`<p>It opens from your home screen in its own window, and keeps your drafts without internet.</p><ol class="steps">${ios() ? h`${step(1, 'Tap Share at the bottom of Safari.')}${step(2, 'Choose "Add to Home Screen".')}${step(3, 'Tap Add.')}` : h`${step(1, 'Open the menu of this browser (three dots).')}${step(2, 'Choose "Install app" or "Add to Home screen".')}${step(3, 'Tap Install.')}`}</ol>`, foot: st === 'ready' ? h`<button type="button" class="btn ghost" data-close>Later</button><button type="button" class="btn main" data-y>${icon('download')}<span>Install</span></button>` : h`<button type="button" class="btn main" data-close>Close</button>` });
  const y = $('[data-y]', s.el); if (y) y.onclick = () => run(y, async () => { await A.install(); s.close(); });
};
addEventListener('hashchange', () => { clearTimeout(timer); timer = setTimeout(homePops, 500); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) { clearTimeout(timer); timer = setTimeout(homePops, 600); } });
export const popSoon = () => { clearTimeout(timer); timer = setTimeout(homePops, 500); };
