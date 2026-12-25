// Start-up, navigation, Home page and sign-in screens.
import { h, $, $$, raw, icon, btn, pill, toast, A, run, ask, field, readForm, sheet, closeAll, sheetOpen, link, setErr, countUp } from './ui.js';
import { S, ls, all, get, can, may, isOwner, settings, profile, onChange, startDemo, startLive, auth, restoreBackup, Note } from './store.js';
import { rs, inr, today, balance, fdate, addDays, addMonths, monthEnd, fyStart, monthLabel, ROLES, VERT, stamp } from './core.js';
import * as O from './ops.js';
import { go, head, card, row, table, setFilter, clearFilter, byNew } from './common.js';
import * as D from './docs.js';
import * as M from './money.js';
import * as X from './admin.js';
import { reportsPage, reportPage } from './reports.js';
import { startLock, startUpdates, applyLook } from './device.js';
import { banner, festNow } from './festive.js';
import * as T from './staff.js';
import { homePage } from './dash.js';
import { paintLogo, syncLogo, place } from './logo.js';
import { word } from './word.js';
import { canCreate, onMenu } from './touch.js';
import { TERMS_V } from './legal.js';
import { seed } from './demo.js';

document.addEventListener('click', e => { const a = e.target.closest('[data-go]'); if (a) return setFilter(...a.dataset.go.split(':')); const n = e.target.closest('[data-nav]'); if (n) clearFilter(n.dataset.nav); }, true);   // the menu always opens a full list

// ---------- routes ----------
const R = [['home', homePage], ['quotes', D.quotesPage, 'quotes'], ['quote/new', D.editPage('quotes'), 'quotes', 2], ['quote/:id', D.quotePage, 'quotes'], ['quote/:id/edit', D.editPage('quotes'), 'quotes', 2], ['invoices', D.invoicesPage, 'invoices'], ['invoice/new', D.editPage('invoices'), 'invoices', 2], ['invoice/:id', D.invoicePage, 'invoices'], ['invoice/:id/edit', D.editPage('invoices'), 'invoices', 2], ['credits', D.creditsPage, 'invoices'], ['credit/:id', D.creditPage, 'invoices'], ['payments', M.paymentsPage, 'payments'], ['payment/:id', M.paymentPage, 'payments'], ['clients', M.clientsPage], ['client/:id', M.clientPage], ['vendors', M.vendorsPage, 'purchases'], ['vendor/:id', M.vendorPage, 'purchases'], ['purchases', M.purchasesPage, 'purchases'], ['purchase/new', M.purchaseEdit, 'purchases', 2], ['purchase/:id', M.purchasePage, 'purchases'], ['purchase/:id/edit', M.purchaseEdit, 'purchases', 2], ['expenses', M.expensesPage, 'expenses'], ['expense/:id', M.expensePage, 'expenses'], ['services', X.servicesPage], ['screens', X.screensPage], ['reports', reportsPage, 'reports'], ['report/:id', reportPage, 'reports'], ['settings', X.settingsPage], ['settings/:id', X.settingPage], ['users', X.usersPage, 'owner'], ['staff', T.staffPage, 'owner'], ['staff/attendance', T.attendPage, 'owner'], ['staff/month', T.monthPage, 'owner'], ['staff/:id', T.personPage, 'owner'], ['activity', X.activityPage, 'audit'], ['deleted', X.deletedPage, 'del'], ['backup', X.backupPage, 'owner'], ['help', X.helpPage], ['about', X.aboutPage]];
const NAV = [['home', 'Home', 'house'], ['quotes', 'Quotations', 'file-text', 'quotes'], ['invoices', 'Invoices', 'receipt-indian-rupee', 'invoices'], ['payments', 'Payments', 'wallet', 'payments'], ['clients', 'Clients', 'users'], ['purchases', 'Purchases', 'shopping-cart', 'purchases'], ['expenses', 'Expenses', 'banknote', 'expenses'], ['services', 'Services', 'briefcase'], ['screens', 'Screens', 'monitor'], ['reports', 'Reports', 'chart-column', 'reports'], ['staff', 'Staff', 'user-check', 'owner'], ['settings', 'Settings', 'settings']];
const SECTION = { quote: 'quotes', invoice: 'invoices', credit: 'invoices', credits: 'invoices', payment: 'payments', client: 'clients', vendor: 'purchases', vendors: 'purchases', purchase: 'purchases', expense: 'expenses', report: 'reports', users: 'settings', activity: 'settings', deleted: 'settings', backup: 'settings', help: 'settings', about: 'settings' };
let current = null, lastHash = '', depth = 0;
const allowed = r => !r[2] || (r[2] === 'owner' ? isOwner() : r[2] === 'audit' || r[2] === 'del' ? may(r[2]) : can(r[2], r[3] || 1));
const route = () => {
  if (S.state !== 'ready' || !$('#page')) return; const [path, qs = ''] = location.hash.replace(/^#\/?/, '').split('?'), parts = path.split('/').filter(Boolean); if (!parts.length) parts.push('home');
  let params, r = R.find(([p]) => { const a = p.split('/'); if (a.length !== parts.length) return false; params = {}; return a.every((x, i) => x[0] === ':' ? (params[x.slice(1)] = decodeURIComponent(parts[i]), true) : x === parts[i]); });
  const lv = parts.length > 1 ? 1 : 0, root = document.createElement('div'); root.className = 'page ' + (lv > depth ? 'fwd' : lv < depth ? 'bak' : ''); depth = lv; const sec = SECTION[parts[0]] || parts[0]; document.body.dataset.sec = NAV.some(n => n[0] === sec) ? parts[0] in { vendors: 1, vendor: 1 } ? 'vendors' : sec : 'home'; $('#page').replaceChildren(root); current = null;
  if (!r) { r = R[0]; } if (!allowed(r)) { root.innerHTML = h`<div class="empty"><h3>You do not have access to this page</h3><p>Ask the owner if you need it.</p>${link('Go to Home', '#/home')}</div>`.s; }
  else { const f = r[1](root, { ...params, q: new URLSearchParams(qs) }); current = typeof f === 'function' ? f : null; }
  $('.shell').classList.toggle('at-home', parts[0] === 'home'); $$('[data-nav]').forEach(a => { const on = a.dataset.nav === sec; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  const t = $('h1', root)?.textContent; document.title = (t && parts[0] !== 'home' ? t + ' - ' : '') + 'Bullz Ad Invoice'; if (location.hash !== lastHash) scrollTo(0, 0); lastHash = location.hash;
};
addEventListener('hashchange', () => { closeAll(); route(); });
const syncText = () => S.mode === 'demo' ? ['Practice mode', 'monitor-smartphone', ''] : S.syncError ? ['Sync problem', 'circle-alert', 'bad'] : !S.online ? [S.pending ? `Offline, ${S.pending} to sync` : 'Offline', 'cloud-off', 'warn'] : S.pending ? ['Syncing', 'cloud-upload', ''] : ['Synced', 'cloud', ''];
A.sync = () => ask({ title: 'Sync', ok: 'OK', cancel: false, text: S.mode === 'demo' ? 'Practice records stay on this device only.' : h`<p>${S.syncError || (!S.online ? 'You are offline. You can view records and prepare drafts. Changes are sent when the internet is back.' : S.pending ? 'Your changes are being sent.' : 'Everything is up to date.')}</p><p class="hint">Last synced: ${S.synced ? stamp(S.synced) : 'not yet'}</p>` }).then(() => { S.syncError = ''; paint(); });

// ---------- shell ----------
const TAG = 'TARGET. ENGAGE. DOMINATE.';
const brand = () => h`<a class="brand" href="#/home" aria-label="Bullz Ad, Home"><span class="mk" data-logo><img src="icon-192.png" alt=""></span><span class="bt"><span class="bw">${raw(word('BULLZ AD'))}<small>${place()}</small></span><small class="tl">${TAG}</small></span></a>`;
const navOk = n => !n[3] || (n[3] === 'owner' ? isOwner() : can(n[3]));
// Four places in the bar at the bottom of a phone, with the plus button in the middle. All other sections are in the menu at the top left.
const tabBar = () => { const l = ['home', 'quotes', 'invoices', 'payments', 'clients', 'services'].map(k => NAV.find(n => n[0] === k)).filter(navOk).slice(0, 4).map(([k, n, ic]) => h`<a href="#/${k}" data-nav="${k}">${icon(ic)}<span>${n}</span></a>`); if (canCreate()) l.splice(2, 0, h`<button type="button" class="plus" data-a="create" aria-label="Add new">${icon('plus')}</button>`); return l; };
const shell = () => {
  $('#app').innerHTML = h`<aside class="side">${brand()}<nav aria-label="Main">${NAV.filter(navOk).map(([k, l, ic]) => h`<a href="#/${k}" data-nav="${k}" class="k-${k}"><span class="ti">${icon(ic)}</span><span>${l}</span></a>`)}</nav><div class="sf"><button type="button" class="sync" data-a="sync" data-sync></button><a class="me" href="#/settings/account"><span class="av">${(S.me.name || '?')[0].toUpperCase()}</span><span><b>${S.me.name}</b><small>${ROLES[S.me.role]?.[0] || 'Custom'}</small></span></a></div></aside>
  <div class="shell"><header class="top"><button type="button" class="ib ham" data-a="menu" aria-label="Open the menu">${icon('menu')}</button>${brand()}<span class="date">${new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())}</span><span class="sp"></span><button type="button" class="sync" data-a="sync" data-sync="alert"></button><button type="button" class="lookb" data-a="quickLook" aria-label="Look: theme, background and festival">${icon('palette')}<span>Look</span></button></header><div data-banner></div><div class="festbar" data-fest></div><main id="page" tabindex="-1"></main><footer class="foot">© 2026 Pranshu Layek. All rights reserved.</footer></div>
  <nav class="tabs" aria-label="Main">${tabBar()}</nav>`.s;
};
const paint = () => {
  applyLook(); paintLogo(); syncLogo(); const fb = $('[data-fest]'), fk = festNow(); if (fb && fb.dataset.fest !== fk) { fb.dataset.fest = fk; fb.innerHTML = banner(fk).s || ''; }
  const [t, ic, tone] = syncText(); $$('[data-sync]').forEach(b => { b.innerHTML = h`${icon(ic)}<span>${t}</span>`.s; b.className = 'sync ' + tone; if (b.dataset.sync) b.hidden = !tone; }); $$('[data-syncline]').forEach(n => { n.textContent = S.mode === 'demo' ? 'Practice records stay on this device' : tone ? t : S.pending ? 'Sending your changes' : `Everything is up to date${S.synced ? ', ' + stamp(S.synced) : ''}`; });
  const b = $('[data-banner]'); if (b) b.innerHTML = S.mode === 'demo' ? h`<p class="demo"><b>PRACTICE MODE</b><span>Sample data only. Nothing here is a real record.</span>${S.me.id !== 'demo-owner' ? btn(`Viewing as ${S.me.name}. Return to owner`, 'asOwner', { kind: 'small' }) : ''}${btn('Leave', 'signOut', { kind: 'small' })}</p>`.s : S.syncError ? h`<p class="demo bad"><span>${S.syncError}</span></p>`.s : '';
};

onMenu(() => paint());

// ---------- sign-in screens ----------
const gate = (body, cls = '') => { $('#app').innerHTML = h`<div class="gate ${cls}"><div class="gl"><div class="board" role="img" aria-label="Bullz Ad. Target. Engage. Dominate.">${raw(word('BULLZ AD', 'w1'))}${raw(word(TAG, 'w2'))}</div><p>Quotations, invoices and payments for Bullz Ad.</p></div><div class="gr"><div class="gb"><span class="mk" data-logo><img src="icon-192.png" alt=""></span>${body}</div><footer class="foot">© 2026 Pranshu Layek. All rights reserved.</footer></div></div>`.s; paintLogo(); };
const practice = () => h`<p class="or">Only want to try it?</p>${btn('Open practice mode', 'practice', { icon: 'eye' })}`;
A.practice = () => { ls.set('practice', 1); location.hash = ''; location.reload(); };
A.reload = () => location.reload();
const form = (F, fn, sel = 'form') => { const f = $(sel, $('#app')); f.onsubmit = e => { e.preventDefault(); run($('[type=submit]', f), async () => { const v = readForm(f, F); if (v) await fn(v, f); }); }; return f; };
// The owner and the staff have their own side on the sign-in page. The account itself decides the access: the wrong side is refused.
const WHO = { owner: ['Owner', 'crown', 'For the owner of the business.', 'Forgot password?'], staff: ['Staff', 'id-card', 'For people who have been given access by the owner.', 'First time here, or forgot password?'] };
let chosen = '';
const side = () => WHO[ls.get('who')] ? ls.get('who') : 'owner';
if (location.hash === '#staff') { ls.set('who', 'staff'); history.replaceState(null, '', location.pathname); }   // the link that the owner sends to staff
A.who = el => { ls.set('who', el.dataset.v); ls.set('sideNote', null); const w = WHO[el.dataset.v]; $$('.who button').forEach(b => b.setAttribute('aria-pressed', String(b === el))); $('[data-wl]').textContent = w[2]; $('[data-wf]').textContent = w[3]; $('[data-wn]')?.remove(); $('.gate [name=email]').focus(); };
const wrongSide = () => { const owner = isOwner(); chosen = ''; ls.set('who', owner ? 'owner' : 'staff'); ls.set('sideNote', { v: owner ? 'owner' : 'staff', at: Date.now() }); run(null, () => auth.signOut()); };
const login = () => {
  const F = [{ k: 'email', l: 'Email', t: 'email', req: true, w: 2, ac: 'username' }, { k: 'pass', l: 'Password', t: 'password', req: true, w: 2 }], who = side(), sn = ls.get('sideNote'), note = sn && Date.now() - sn.at < 90000 ? sn.v : '';
  gate(h`<h1>Sign in</h1><div class="who" role="group" aria-label="Who is signing in">${Object.entries(WHO).map(([k, w]) => h`<button type="button" data-a="who" data-v="${k}" aria-pressed="${String(k === who)}">${icon(w[1])}<b>${w[0]}</b></button>`)}</div><p class="hint" data-wl>${WHO[who][2]}</p>${note ? h`<p class="note" role="alert" data-wn>${note === 'owner' ? 'This is an owner account, so Owner is selected now. Please sign in again.' : 'This is a staff account, so Staff is selected now. Please sign in again.'}</p>` : ''}${S.syncError ? h`<p class="note bad">${S.syncError}</p>` : ''}<form class="form" novalidate>${F.map(f => field(f))}<div class="w2 fa"><button class="btn main wide" type="submit">Sign in</button></div></form><button type="button" class="lnk" data-a="forgot" data-wf>${WHO[who][3]}</button>${practice()}`);
  form(F, async v => { const w = $('.who [aria-pressed=true]').dataset.v; chosen = w; ls.set('who', w); ls.set('sideNote', null); try { await auth.signIn(v.email, v.pass); } catch (e) { chosen = ''; throw e; } });
};
A.forgot = async () => { const r = await ask({ title: 'Set or reset your password', text: 'Enter your email. If you have access, a link to set the password is sent to it.', ok: 'Send link', fields: [{ k: 'e', l: 'Email', t: 'email', req: true, w: 2, v: $('.gate [name=email]')?.value }] }); if (r) { await auth.resetMail(r.e); toast('If this email has access, the link is on its way. Please check the spam folder too.', { ms: 8000 }); } };
const setup = () => {
  const inn = !!S.email, F = [{ k: 'name', l: 'Your name', req: true, w: 2, max: 80 }, ...(inn ? [] : [{ k: 'email', l: 'Email', t: 'email', req: true, w: 2, ac: 'username' }, { k: 'pass', l: 'Password', t: 'password', ac: 'new-password', req: true, hint: 'At least 8 characters', check: v => v.length < 8 ? 'Use at least 8 characters.' : '' }, { k: 'again', l: 'Password again', t: 'password', ac: 'new-password', req: true, check: (v, r) => v === r.pass ? '' : 'The two passwords do not match.' }]), { k: 'file', l: 'Restore a backup (optional)', t: 'file', accept: '.json,application/json', w: 2, hint: 'Choose this only if you are moving from an earlier database' }, { k: 'ok', l: 'I have read and accept the terms', t: 'check', req: true }];
  gate(h`<h1>Create the owner account</h1><p class="lead">This is done once. After this, only people you add can sign in.</p>${inn ? h`<p class="note">Signed in as ${S.email}</p>` : ''}<form class="form" novalidate>${F.slice(0, -1).map(f => field(f))}<details class="w2 tb"><summary>Privacy, terms and licences</summary>${X.termsBody()}</details>${field(F.at(-1))}<div class="w2 fa"><button class="btn main wide" type="submit">Create account</button></div></form>${practice()}`);
  form(F, async v => { const b = v.file[0] ? await X.readBackup(v.file[0], false) : null; await auth.setupOwner({ email: v.email, pass: v.pass, name: v.name, terms: { at: Date.now(), v: TERMS_V }, restoring: !!b }); if (b) await doRestore(b); });
};
const doRestore = async b => { for (let i = 0; i < 100 && S.state !== 'ready'; i++) await new Promise(r => setTimeout(r, 200)); if (S.state !== 'ready') throw new Note('The database did not respond. Please check the internet and try again.'); toast('Restoring the backup. Please keep this page open.', { ms: 6000 }); await restoreBackup(b); toast('Backup restored.'); location.hash = '#/home'; location.reload(); };
const unfinished = () => { const F = [{ k: 'file', l: 'Backup file', t: 'file', req: true, accept: '.json,application/json', w: 2 }]; gate(h`<h1>Finish the restore</h1><p class="lead">The backup was not restored completely. Choose the same file again.</p><form class="form" novalidate>${F.map(f => field(f))}<div class="w2 fa"><button class="btn main wide" type="submit">Restore</button></div></form>`); form(F, async v => doRestore(await X.readBackup(v.file[0], false))); };
A.copyCode = async () => { await navigator.clipboard.writeText(S.uid); toast('Code copied.'); };
const screens = {
  loading: () => gate(h`<div class="spin" role="status" aria-label="Loading"></div><p class="lead">Opening your records…</p>`, 'load'), login, setup, unfinished,
  noconfig: () => gate(h`<h1>Connect the database</h1><p class="lead">The app is uploaded, but it is not connected to Firebase yet. Follow steps 1 to 5 in the README, then upload firebase-config.js again.</p>${practice()}`),
  noaccess: () => gate(h`<h1>No access yet</h1><p class="lead">You are signed in as ${S.email}, but the owner has not given you access, or has removed it.</p><p class="note">If the owner asks for your user code, send this: <b class="code">${S.uid}</b></p><div class="btns">${btn('Copy code', 'copyCode', { icon: 'copy' })}${btn('Sign out', 'signOut', { icon: 'log-out' })}</div>`),
  offline: () => gate(h`<h1>No connection</h1><p class="lead">The first sign-in on a device needs internet. Please check your connection and try again.</p>${btn('Try again', 'reload', { kind: 'main', icon: 'refresh-cw' })}${practice()}`)
};
let shownState = '', shellKey = '', gone = '';
const render = () => {
  let st = S.state; if (chosen && S.me) { if ((chosen === 'owner') !== isOwner()) return wrongSide(); chosen = ''; }
  if (st === 'ready' && isOwner() && S.mode === 'live' && get('org', 'main')?.restoring && !gone) st = 'unfinished';
  if (st !== 'ready') { const k = st + S.syncError + S.email; if (k !== shownState) { shownState = k; shellKey = ''; closeAll(); screens[st](); } paintLogo(); return; }
  const k = S.me.id + S.me.role + JSON.stringify(S.me.perms) + S.me.name; if (k !== shellKey) { shellKey = k; shownState = 'ready'; shell(); paint(); route(); return; }
  paint(); current?.();
};
onChange(render);
addEventListener('keydown', e => { if (!e.altKey || e.ctrlKey || e.metaKey || S.state !== 'ready' || sheetOpen()) return; const f = { KeyQ: () => can('quotes', 2) && A.newQuote({ dataset: {} }), KeyI: () => can('invoices', 2) && A.newInvoice(), KeyP: () => can('payments', 2) && A.receiveClient({ dataset: {} }), KeyC: () => go('#/clients') }[e.code]; if (f) { e.preventDefault(); run(null, async () => f()); } });
addEventListener('unhandledrejection', e => console.error(e.reason));

applyLook(); startLock(); startUpdates();
const cfg = self.FIREBASE_CONFIG || {}, home = self.APP_HOME;
// If the app has its own address, an older address only forwards to it.
if (home && location.hostname.endsWith('.github.io') && !home.startsWith(location.origin)) location.replace(home + location.hash);
else start();
function start() {
if (ls.get('practice')) startDemo(seed).catch(e => { console.error(e); ls.set('practice', null); toast('Practice mode could not start in this browser.', { tone: 'bad' }); S.state = cfg.apiKey ? 'login' : 'noconfig'; render(); });
else if (!cfg.apiKey) { S.state = 'noconfig'; render(); }
else { render(); startLive(cfg).catch(e => { console.error(e); S.state = 'offline'; render(); }); }
}
