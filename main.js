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
import { startLock, startUpdates, installCard, applyLook } from './device.js';
import { banner, festNow } from './festive.js';
import * as T from './staff.js';
import { TERMS_V } from './legal.js';
import { seed } from './demo.js';

// ---------- home ----------
const checklist = () => { const p = profile(), s = settings(); return [['Company profile', 'Name, address, state and GSTIN', p.name && p.state && p.addr1 && p.gstin, '#/settings/profile'], ['Bank account', 'Printed on your invoices', all('banks').length, '#/settings/banks'], ['Document numbers', 'Continue from the last numbers you used', s.numOk, '#/settings/numbers'], ['GST choices', 'As confirmed by your accountant', s.gstOk, '#/settings/gst'], ['Services', 'With rate, SAC code and GST rate', all('services').length, '#/services']]; };
let period = 'month';
A.period = el => { period = el.dataset.v; $$('[data-a=period]').forEach(b => b.setAttribute('aria-pressed', b === el)); current?.(); };
document.addEventListener('click', e => { const a = e.target.closest('[data-go]'); if (a) return setFilter(...a.dataset.go.split(':')); const n = e.target.closest('[data-nav]'); if (n) clearFilter(n.dataset.nav); }, true);   // the menu always opens a full list
let animated = false;
const homePage = root => {
  const draw = () => {
    const t = today(), [from, to] = period === 'month' ? [t.slice(0, 8) + '01', monthEnd(t)] : [fyStart(t), addDays(addMonths(fyStart(t), 12), -1)], inR = d => d >= from && d <= to, sum = O.sum;
    const inv = all('invoices').filter(i => i.status === 'final'), cur = inv.filter(i => inR(i.date)), cr = all('credits').filter(c => c.status === 'final' && inR(c.date)), pay = all('payments').filter(p => p.status === 'final' && inR(p.date)), due = sum(inv, i => Math.max(0, balance(i)));
    const net = v => sum(cur.filter(i => !v || i.vertical === v), i => i.t.taxable) - sum(cr.filter(c => !v || c.vertical === v), c => c.t.taxable), got = sum(pay, p => p.kind === 'refund' ? -p.amount : p.amount), over = inv.filter(i => O.iStatus(i)[0] === 'Overdue'), qs = all('quotes'), openQ = qs.filter(q => ['final', 'accepted', 'part-billed'].includes(q.status) && O.qStatus(q)[0] !== 'Expired');
    const pur = all('purchases').filter(p => p.status === 'final'), ex = all('expenses').filter(x => x.status === 'final'), pc = pur.filter(p => inR(p.billDate)), ec = ex.filter(x => inR(x.date)), itc = sum(pc.filter(p => p.itc), p => p.t.tax) + sum(ec.filter(x => x.itc), x => x.gst);
    const soon = qs.filter(q => q.status === 'final' && O.validTill(q) >= t && O.validTill(q) <= addDays(t, 5)), exp = M.dueExpenses(), vdue = pur.filter(p => O.owed(p) > 0 && p.due && p.due <= addDays(t, 3)), irn = settings().einv === 'yes' ? inv.filter(i => i.client.gstin && !i.irn?.irn) : [], steps = checklist(), left = steps.filter(x => !x[2]);
    const tile = (l, v, href, f, key, note) => h`<a class="tile" href="${href}" ${f ? raw(`data-go="${key}:${f}"`) : ''}><small>${l}</small><b>${v}</b>${note ? h`<span>${note}</span>` : ''}</a>`;
    const months = [...Array(6)].map((_, i) => addMonths(t.slice(0, 8) + '01', i - 5)), bars = months.map(m => { const k = m.slice(0, 7); return [monthLabel(m), sum(inv.filter(i => i.date.startsWith(k)), i => i.t.total) - sum(all('credits').filter(c => c.status === 'final' && c.date.startsWith(k)), c => c.t.total), sum(all('payments').filter(p => p.status === 'final' && p.date.startsWith(k)), p => p.kind === 'refund' ? -p.amount : p.amount)]; }), top = Math.max(1, ...bars.flatMap(b => [b[1], b[2]]));
    const follow = [...over.sort((a, b) => a.due.localeCompare(b.due)).slice(0, 6).map(i => h`<div class="row"><span class="rm"><a href="#/invoice/${i.id}"><b>${i.no}</b> ${i.client.name}</a><small>Payment was due on ${fdate(i.due)}</small></span><span class="r"><b>${rs(balance(i))}</b>${btn('Remind', 'remind', { kind: 'small', icon: 'bell', id: i.id })}</span></div>`), ...soon.slice(0, 5).map(q => row('#/quote/' + q.id, h`${q.no} <i>${q.client.name}</i>`, `Quotation expires on ${fdate(O.validTill(q))}`, rs(q.t.total))), ...irn.slice(0, 4).map(i => row('#/invoice/' + i.id, h`${i.no} <i>${i.client.name}</i>`, 'E-invoice details are not added', rs(i.t.total))), ...vdue.slice(0, 4).map(p => row('#/purchase/' + p.id, h`${p.vendor.name} <i>${p.billNo}</i>`, `Vendor bill to pay by ${fdate(p.due)}`, rs(O.owed(p)))), ...exp.slice(0, 5).map(x => h`<div class="row"><span class="rm"><a href="#/expense/${x.id}"><b>${x.cat}</b> ${x.payee}</a><small>Expense reminder for ${fdate(x.nextDue)}</small></span><span class="r">${btn('Record now', 'repeatExp', { kind: 'small', id: x.id })}</span></div>`)];
    const hour = +new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }).format(new Date());
    root.innerHTML = h`${head(`${hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'}, ${(S.me?.name || '').split(' ')[0]}`, h`${can('quotes', 2) ? btn('New quotation', 'newQuote', { kind: 'main', icon: 'plus' }) : ''}${can('invoices', 2) ? btn('New invoice', 'newInvoice', { icon: 'plus' }) : ''}${can('payments', 2) ? btn('Receive payment', 'receiveClient', { icon: 'wallet' }) : ''}`)}
      ${installCard()}
      ${left.length && can('settings', 2) ? card('Before the first real document', h`<ol class="steps">${steps.map(([a, b, ok, l]) => h`<li class="${ok ? 'done' : ''}"><a href="${l}">${icon(ok ? 'circle-check' : 'chevron-right')}<span><b>${a}</b><small>${b}</small></span></a></li>`)}</ol>`) : ''}
      ${can('invoices') ? h`<a class="led" href="#/invoices" data-go="invoices:due"><span><small>Outstanding from clients</small><b data-led>${rs(due)}</b><em>${over.length ? `${over.length} overdue, ${rs(sum(over, balance))}` : due ? 'Nothing is overdue' : 'All invoices are settled'}</em></span></a>` : ''}
      <div class="bar"><h2>Overview</h2><div class="chips">${[['month', 'This month'], ['fy', 'This financial year']].map(([k, l]) => h`<button type="button" class="chip" data-a="period" data-v="${k}" aria-pressed="${String(period === k)}">${l}</button>`)}</div></div>
      <div class="tilesm">${can('invoices') ? h`${tile('Billboard revenue, before GST', rs(net('dooh')), '#/invoices', 'dooh', 'invoices')}${tile('Digital marketing revenue, before GST', rs(net('dm')), '#/invoices', 'dm', 'invoices')}${tile('Invoices', cur.length, '#/invoices', '', '', rs(sum(cur, i => i.t.total)) + ' with GST')}` : ''}${can('payments') ? tile('Payments received', rs(got), '#/payments', '', '', sum(pay, p => p.tds) ? `and ${rs(sum(pay, p => p.tds))} TDS` : '') : ''}${can('quotes') ? tile('Open quotations', openQ.length, '#/quotes', 'open', 'quotes', rs(sum(openQ, q => q.t.total))) : ''}${tile('Active clients', all('clients').filter(c => !c.arch).length, '#/clients', 'on', 'clients')}${can('invoices') ? tile('Discount given', rs(sum(cur, i => i.t.lineDisc + i.t.docDisc)), can('reports') ? '#/report/clients' : '#/invoices') : ''}${can('purchases') ? h`${tile('Purchases', rs(sum(pc, p => p.t.total)), '#/purchases')}${tile('To pay vendors', rs(sum(pur, O.owed)), '#/purchases', 'due', 'purchases')}` : ''}${can('expenses') ? tile('Expenses', rs(sum(ec, x => x.amount)), '#/expenses') : ''}${can('purchases') && can('expenses') ? tile('Input GST to claim', rs(itc), can('reports') ? '#/report/gstin' : '#/purchases') : ''}</div>
      <div class="cols even">${follow.length ? card('Needs attention', h`<div class="list flat">${follow}</div>`) : card('Needs attention', h`<p class="none">Nothing is waiting. Overdue payments, expiring quotations and reminders appear here.</p>`)}
      ${can('invoices') && can('payments') ? card('Billed and received', h`<div class="chart" role="img" aria-label="${bars.map(b => `${b[0]}: billed ${rs(b[1])}, received ${rs(b[2])}`).join('. ')}">${bars.map(b => h`<div class="bc"><div class="bp"><i class="b1" style="height:${Math.max(0, b[1] / top * 100).toFixed(1)}%" title="Billed ${rs(b[1])}"></i><i class="b2" style="height:${Math.max(0, b[2] / top * 100).toFixed(1)}%" title="Received ${rs(b[2])}"></i></div><small>${b[0]}</small></div>`)}</div><p class="legend"><span><i class="b1"></i>Billed, with GST</span><span><i class="b2"></i>Received</span><span class="sp"></span><b>${bars[5][0]}: ${rs(bars[5][1])} billed, ${rs(bars[5][2])} received</b></p>`) : ''}</div>
      <p class="thanks">Special thanks to Pranshu Layek for making this project possible.</p>`.s;
    if (!animated && $('[data-led]', root)) { animated = true; countUp($('[data-led]', root), due, rs); }
  }; draw(); return draw;
};

// ---------- routes ----------
const R = [['home', homePage], ['quotes', D.quotesPage, 'quotes'], ['quote/new', D.editPage('quotes'), 'quotes', 2], ['quote/:id', D.quotePage, 'quotes'], ['quote/:id/edit', D.editPage('quotes'), 'quotes', 2], ['invoices', D.invoicesPage, 'invoices'], ['invoice/new', D.editPage('invoices'), 'invoices', 2], ['invoice/:id', D.invoicePage, 'invoices'], ['invoice/:id/edit', D.editPage('invoices'), 'invoices', 2], ['credits', D.creditsPage, 'invoices'], ['credit/:id', D.creditPage, 'invoices'], ['payments', M.paymentsPage, 'payments'], ['payment/:id', M.paymentPage, 'payments'], ['clients', M.clientsPage], ['client/:id', M.clientPage], ['vendors', M.vendorsPage, 'purchases'], ['vendor/:id', M.vendorPage, 'purchases'], ['purchases', M.purchasesPage, 'purchases'], ['purchase/new', M.purchaseEdit, 'purchases', 2], ['purchase/:id', M.purchasePage, 'purchases'], ['purchase/:id/edit', M.purchaseEdit, 'purchases', 2], ['expenses', M.expensesPage, 'expenses'], ['expense/:id', M.expensePage, 'expenses'], ['services', X.servicesPage], ['screens', X.screensPage], ['reports', reportsPage, 'reports'], ['report/:id', reportPage, 'reports'], ['settings', X.settingsPage], ['settings/:id', X.settingPage], ['users', X.usersPage, 'owner'], ['staff', T.staffPage, 'owner'], ['staff/attendance', T.attendPage, 'owner'], ['staff/month', T.monthPage, 'owner'], ['staff/:id', T.personPage, 'owner'], ['activity', X.activityPage, 'audit'], ['backup', X.backupPage, 'owner'], ['help', X.helpPage], ['about', X.aboutPage], ['more', X.morePage]];
const NAV = [['home', 'Home', 'house'], ['quotes', 'Quotations', 'file-text', 'quotes'], ['invoices', 'Invoices', 'receipt-indian-rupee', 'invoices'], ['payments', 'Payments', 'wallet', 'payments'], ['clients', 'Clients', 'users'], ['purchases', 'Purchases', 'shopping-cart', 'purchases'], ['expenses', 'Expenses', 'banknote', 'expenses'], ['services', 'Services', 'briefcase'], ['screens', 'Screens', 'monitor'], ['reports', 'Reports', 'chart-column', 'reports'], ['staff', 'Staff', 'user-check', 'owner'], ['settings', 'Settings', 'settings']];
const SECTION = { quote: 'quotes', invoice: 'invoices', credit: 'invoices', credits: 'invoices', payment: 'payments', client: 'clients', vendor: 'purchases', vendors: 'purchases', purchase: 'purchases', expense: 'expenses', report: 'reports', users: 'settings', activity: 'settings', backup: 'settings', help: 'settings', about: 'settings' };
let current = null, lastHash = '';
const allowed = r => !r[2] || (r[2] === 'owner' ? isOwner() : r[2] === 'audit' ? may('audit') : can(r[2], r[3] || 1));
const route = () => {
  if (S.state !== 'ready' || !$('#page')) return; const [path, qs = ''] = location.hash.replace(/^#\/?/, '').split('?'), parts = path.split('/').filter(Boolean); if (!parts.length) parts.push('home');
  let params, r = R.find(([p]) => { const a = p.split('/'); if (a.length !== parts.length) return false; params = {}; return a.every((x, i) => x[0] === ':' ? (params[x.slice(1)] = decodeURIComponent(parts[i]), true) : x === parts[i]); });
  const root = document.createElement('div'); root.className = 'page'; $('#page').replaceChildren(root); current = null;
  if (!r) { r = R[0]; } if (!allowed(r)) { root.innerHTML = h`<div class="empty"><h3>You do not have access to this page</h3><p>Ask the owner if you need it.</p>${link('Go to Home', '#/home')}</div>`.s; }
  else { const f = r[1](root, { ...params, q: new URLSearchParams(qs) }); current = typeof f === 'function' ? f : null; }
  $('.shell').classList.toggle('at-home', parts[0] === 'home'); const sec = SECTION[parts[0]] || parts[0]; $$('[data-nav]').forEach(a => { const on = a.dataset.nav === sec || (a.dataset.nav === 'more' && !['home', 'quotes', 'invoices', 'payments'].includes(sec)); a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  const t = $('h1', root)?.textContent; document.title = (t && parts[0] !== 'home' ? t + ' - ' : '') + 'Bullz Ad Invoice'; if (location.hash !== lastHash) scrollTo(0, 0); lastHash = location.hash;
};
addEventListener('hashchange', () => { closeAll(); route(); });
const syncText = () => S.mode === 'demo' ? ['Practice mode', 'monitor-smartphone', ''] : S.syncError ? ['Sync problem', 'circle-alert', 'bad'] : !S.online ? [S.pending ? `Offline, ${S.pending} to sync` : 'Offline', 'cloud-off', 'warn'] : S.pending ? ['Syncing', 'cloud-upload', ''] : ['Synced', 'cloud', ''];
A.sync = () => ask({ title: 'Sync', ok: 'OK', cancel: false, text: S.mode === 'demo' ? 'Practice records stay on this device only.' : h`<p>${S.syncError || (!S.online ? 'You are offline. You can view records and prepare drafts. Changes are sent when the internet is back.' : S.pending ? 'Your changes are being sent.' : 'Everything is up to date.')}</p><p class="hint">Last synced: ${S.synced ? stamp(S.synced) : 'not yet'}</p>` }).then(() => { S.syncError = ''; paint(); });

// ---------- shell ----------
const shell = () => {
  $('#app').innerHTML = h`<aside class="side"><a class="brand" href="#/home"><img src="icon-192.png" alt="" width="34" height="34"><span><b>Bullz Ad</b><small>Invoice</small></span></a><nav aria-label="Main">${NAV.filter(n => !n[3] || (n[3] === 'owner' ? isOwner() : can(n[3]))).map(([k, l, ic]) => h`<a href="#/${k}" data-nav="${k}">${icon(ic)}<span>${l}</span></a>`)}</nav><div class="sf"><button type="button" class="sync" data-a="sync" data-sync></button><a class="me" href="#/settings/account"><span class="av">${(S.me.name || '?')[0].toUpperCase()}</span><span><b>${S.me.name}</b><small>${ROLES[S.me.role]?.[0] || 'Custom'}</small></span></a></div></aside>
  <div class="shell"><header class="top"><a class="brand" href="#/home"><img src="icon-192.png" alt="" width="28" height="28"><b>Bullz Ad Invoice</b></a><span class="date">${new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())}</span><span class="sp"></span><button type="button" class="sync" data-a="sync" data-sync></button><button type="button" class="lookb" data-a="quickLook" aria-label="Look: theme, background and festival">${icon('palette')}<span>Look</span></button></header><div data-banner></div><div class="festbar" data-fest></div><main id="page" tabindex="-1"></main><footer class="foot">© 2026 Pranshu Layek. All rights reserved.</footer></div>
  <nav class="tabs" aria-label="Main">${[NAV[0], NAV[1], NAV[2], NAV[3]].filter(n => !n[3] || can(n[3])).map(([k, l, ic]) => h`<a href="#/${k}" data-nav="${k}">${icon(ic)}<span>${l}</span></a>`)}<a href="#/more" data-nav="more">${icon('menu')}<span>More</span></a></nav>`.s;
};
const paint = () => {
  applyLook(); const fb = $('[data-fest]'), fk = festNow(); if (fb && fb.dataset.fest !== fk) { fb.dataset.fest = fk; fb.innerHTML = banner(fk).s || ''; }
  const [t, ic, tone] = syncText(); $$('[data-sync]').forEach(b => { b.innerHTML = h`${icon(ic)}<span>${t}</span>`.s; b.className = 'sync ' + tone; });
  const b = $('[data-banner]'); if (b) b.innerHTML = S.mode === 'demo' ? h`<p class="demo"><b>PRACTICE MODE</b><span>Sample data only. Nothing here is a real record.</span>${S.me.id !== 'demo-owner' ? btn(`Viewing as ${S.me.name}. Return to owner`, 'asOwner', { kind: 'small' }) : ''}${btn('Leave', 'signOut', { kind: 'small' })}</p>`.s : S.syncError ? h`<p class="demo bad"><span>${S.syncError}</span></p>`.s : '';
};

// ---------- sign-in screens ----------
const gate = (body, cls = '') => { $('#app').innerHTML = h`<div class="gate ${cls}"><div class="gl"><div class="board" aria-hidden="true"><span>TARGET.</span><span>ENGAGE.</span><span>DOMINATE.</span></div><p>Quotations, invoices and payments for Bullz Ad.</p></div><div class="gr"><div class="gb"><img src="icon-192.png" alt="" width="56" height="56">${body}</div><footer class="foot">© 2026 Pranshu Layek. All rights reserved.</footer></div></div>`.s; };
const practice = () => h`<p class="or">Only want to try it?</p>${btn('Open practice mode', 'practice', { icon: 'eye' })}`;
A.practice = () => { ls.set('practice', 1); location.hash = ''; location.reload(); };
A.reload = () => location.reload();
const form = (F, fn, sel = 'form') => { const f = $(sel, $('#app')); f.onsubmit = e => { e.preventDefault(); run($('[type=submit]', f), async () => { const v = readForm(f, F); if (v) await fn(v, f); }); }; return f; };
const login = () => {
  const F = [{ k: 'email', l: 'Email', t: 'email', req: true, w: 2, ac: 'username' }, { k: 'pass', l: 'Password', t: 'password', req: true, w: 2 }];
  gate(h`<h1>Sign in</h1>${S.syncError ? h`<p class="note bad">${S.syncError}</p>` : ''}<form class="form" novalidate>${F.map(f => field(f))}<div class="w2 fa"><button class="btn main wide" type="submit">Sign in</button></div></form><button type="button" class="lnk" data-a="forgot">Forgot password, or first sign-in</button>${practice()}`); form(F, v => auth.signIn(v.email, v.pass));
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
  let st = S.state; if (st === 'ready' && isOwner() && S.mode === 'live' && get('org', 'main')?.restoring && !gone) st = 'unfinished';
  if (st !== 'ready') { const k = st + S.syncError + S.email; if (k !== shownState) { shownState = k; shellKey = ''; closeAll(); screens[st](); } return; }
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
