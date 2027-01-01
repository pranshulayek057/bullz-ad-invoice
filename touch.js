// Phone movements: the menu that slides in from the left, rows that slide open, and sliding back to the page before.
import { h, $, $$, raw, icon, btn, sheet, sheetOpen, A, run } from './ui.js';
import { S, all, can, may, isOwner, ls, waiting } from './store.js';
import { opt } from './views.js';
import { ROLES, today, balance } from './core.js';
import { owed, validTill } from './ops.js';
import { word } from './word.js';
const phone = () => innerWidth < 900;

// ---------- the menu ----------
export const SECTIONS = pc => [
  ['', [['home', 'Home', 'house']]],
  ['Billing', [['quotes', 'Quotations', 'file-text', can('quotes')], ['invoices', 'Invoices', 'receipt-indian-rupee', can('invoices')], ['payments', 'Payments', 'wallet', can('payments')], ['clients', 'Clients', 'users']]],
  ['Costs', [['purchases', 'Purchases', 'shopping-cart', can('purchases')], ['vendors', 'Vendors', 'truck', can('purchases')], ['expenses', 'Expenses', 'banknote', can('expenses')], ['staff', 'Staff', 'user-check', isOwner()]]],
  ['Lists and reports', [['services', 'Services', 'briefcase'], ['screens', 'Screens', 'monitor'], ['reports', 'Reports', 'chart-column', can('reports')]]],
  ['App', [['settings', 'Settings', 'settings'], ...(pc ? [] : [['users', 'Users', 'user-plus', isOwner()], ['deleted', 'Deleted items', 'trash-2', may('del')], ['help', 'Help', 'circle-help']])]]
].map(([t, l]) => [t, l.filter(x => x[3] !== false)]).filter(g => g[1].length);
// Small numbers in the menu: [count, red or not, what it means].
const counts = () => {
  const o = {}, t = today(), fin = c => all(c).filter(x => x.status === 'final'); if (S.state !== 'ready') return o;
  if (can('invoices')) { const n = fin('invoices').filter(i => balance(i) > 0 && i.due && i.due < t).length; if (n) o.invoices = [n, 1, 'overdue']; }
  if (can('quotes')) { const n = all('quotes').filter(q => q.status === 'final' && !(validTill(q) && validTill(q) < t)).length; if (n) o.quotes = [n, 0, 'open']; }
  if (can('purchases')) { const n = fin('purchases').filter(p => owed(p) > 0 && p.due && p.due < t).length; if (n) o.purchases = [n, 1, 'overdue']; }
  if (can('expenses')) { const n = fin('expenses').filter(x => x.nextDue && x.nextDue <= t).length; if (n) o.expenses = [n, 1, 'due']; }
  if (isOwner()) { const n = waiting().length; if (n) o.users = o.settings = [n, 1, 'waiting for approval']; } return o;
};
export const navHtml = (pc, now = '') => SECTIONS(pc).map(([t, l]) => h`<div class="mg">${t ? h`<h3>${t}</h3>` : ''}<div class="ml2">${l.map(([k, n, ic]) => h`<a href="#/${k}" ${pc ? raw(`data-nav="${k}" title="${n}"`) : ''} class="k-${k} ${now === k ? 'on' : ''}"><span class="ti">${icon(ic)}</span><span class="mt">${n}</span><i class="mc" data-mc2="${k}" hidden></i></a>`)}</div></div>`);
export const paintCounts = () => { const c = counts(); $$('[data-mc2]').forEach(n => { const v = c[n.dataset.mc2]; n.hidden = !v || (n.dataset.mc2 === 'settings' && !n.closest('.side')); if (v) { n.textContent = v[0] > 99 ? '99+' : v[0]; n.className = 'mc' + (v[1] ? ' red' : ''); n.title = `${v[0]} ${v[2]}`; n.setAttribute('aria-label', `${v[0]} ${v[2]}`); } }); };
let menuNow = null, hook = null;
export const onMenu = f => { hook = f; };   // fills in the logo and the sync line
const width = p => p.offsetWidth || 310;
// The menu follows the finger when it is pulled to the left, and closes.
const pullLeft = (el, me) => {
  const p = $('.sheet', el); let x0 = 0, y0 = 0, t0 = 0, d = 0, on = 0;
  p.addEventListener('touchstart', e => { on = e.touches.length === 1 ? 1 : 0; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now(); d = 0; }, { passive: true });
  p.addEventListener('touchmove', e => { if (!on) return; const x = e.touches[0].clientX - x0, y = Math.abs(e.touches[0].clientY - y0); if (on === 1) { if (y > 9 && y > Math.abs(x)) { on = 0; return; } if (x > -10) return; on = 2; p.style.animation = 'none'; } d = Math.min(0, x + 10); if (e.cancelable) e.preventDefault(); place(el, p, d); }, { passive: false });
  const end = () => { if (on !== 2) { on = 0; return; } on = 0; settle(el, p, me, d < -width(p) * .32 || (d < -30 && -d / (Date.now() - t0) > .45) ? 0 : 1); };
  p.addEventListener('touchend', end); p.addEventListener('touchcancel', end);
};
const place = (el, p, d) => { p.style.transition = ''; p.style.transform = `translateX(${d}px)`; el.style.background = `rgba(0,0,0,${(.62 * (1 + d / width(p))).toFixed(2)})`; };
const settle = (el, p, me, open) => { p.style.transition = 'transform .2s ease-out'; el.style.transition = 'background .2s'; if (open) { p.style.transform = 'none'; el.style.background = ''; } else { p.style.transform = 'translateX(-103%)'; el.style.background = 'rgba(0,0,0,0)'; setTimeout(() => me.close(), 170); } };
export const openMenu = quiet => {
  if (menuNow) return menuNow; const sec = $('.tabs .on, .side .on')?.dataset.nav || document.body.dataset.sec || '';
  const s = menuNow = sheet({
    title: 'Menu', size: 'left', drag: pullLeft, onClose: () => { menuNow = null; },
    head: h`<span class="mhead"><span class="mk" data-logo><img src="icon-192.png" alt=""></span><span class="bt">${raw(word('BULLZ AD'))}<small class="tl">TARGET. ENGAGE. DOMINATE.</small></span></span>`,
    body: h`<a class="mme" href="#/settings/account"><span class="av">${(S.me?.name || '?')[0].toUpperCase()}</span><span><b>${S.me?.name}</b><small>${ROLES[S.me?.role]?.[0] || 'Custom'}</small></span>${icon('chevron-right')}</a><nav aria-label="All sections" class="mnu">${navHtml(false, document.body.dataset.sec || sec)}</nav>`,
    foot: h`<button type="button" class="syncrow" data-a="sync">${icon('cloud')}<small data-syncline></small></button><div class="mft">${[opt('find') && ['findAll', 'search', 'Search', 'Search everything'], ['checkUpd', 'refresh-cw', 'Update', 'Check for app update'], ['quickLook', 'palette', 'Look', 'Look'], ['signOut', 'log-out', S.mode === 'demo' ? 'Leave' : 'Sign out', S.mode === 'demo' ? 'Leave' : 'Sign out']].filter(Boolean).map(([a, ic, l, full]) => h`<button type="button" data-a="${a}" aria-label="${full}">${icon(ic)}<span>${l}</span></button>`)}</div>`
  });
  s.el.addEventListener('click', e => { if (e.target.closest('a[href]')) s.close(); }); if (quiet) $('.sheet', s.el).style.animation = 'none'; hook?.(); paintCounts(); return s;
};
A.menu = () => { openMenu(); };

// ---------- make something new ----------
A.create = () => {
  const l = [['newQuote', 'quotes', 'Quotation', 'file-text', can('quotes', 2)], ['newInvoice', 'invoices', 'Invoice', 'receipt-indian-rupee', can('invoices', 2)], ['receiveClient', 'payments', 'Payment received', 'wallet', can('payments', 2)], ['addParty', 'clients', 'Client', 'users', can('master', 2), 'clients'], ['addExp', 'expenses', 'Expense', 'banknote', can('expenses', 2)], ['newBill', 'purchases', 'Vendor bill', 'shopping-cart', can('purchases', 2)]].filter(x => x[4]);
  const s = sheet({ title: 'Add new', size: 'small', body: h`<div class="quick">${l.map(([a, k, n, ic, , id]) => h`<button type="button" class="k-${k}" data-do="${a}" ${id ? raw(`data-id="${id}"`) : ''}><span class="ti">${icon(ic)}</span><b>${n}</b></button>`)}</div>` });
  s.el.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) { s.close(); run(null, async () => A[b.dataset.do]({ dataset: { ...(b.dataset.id ? { id: b.dataset.id } : {}) } })); } });
};
export const canCreate = () => ['quotes', 'invoices', 'payments', 'master', 'expenses', 'purchases'].some(a => can(a, 2));
A.newBill = () => { location.hash = '#/purchase/new'; };

// ---------- rows and pages ----------
let openRow = null;
const acts = r => $('.swa', r)?.offsetWidth || 0, slideRow = (r, x, soft) => { const a = $('.row', r); a.style.transition = soft ? 'transform .18s ease-out' : ''; a.style.transform = x ? `translateX(${x}px)` : ''; r.classList.toggle('on', !!x); };
export const closeRow = () => { if (openRow) { const r = openRow; openRow = null; const a = $('.row', r); a.style.transition = 'transform .18s ease-out'; a.style.transform = ''; setTimeout(() => { if (openRow !== r) r.classList.remove('on'); }, 180); } };
let g = null;
addEventListener('touchstart', e => {
  g = null; const t = e.target; if (openRow && !openRow.contains(t)) closeRow(); if (!phone() || e.touches.length !== 1 || sheetOpen() || !t.closest?.('.shell') || t.closest('.top,[data-slide],.chips,.tw,input,textarea,select,.seg,.cal,.cls')) return;
  const p = e.touches[0]; g = { x: p.clientX, y: p.clientY, row: t.closest('.swr'), m: '', d: 0 };
}, { passive: true });
addEventListener('touchmove', e => {
  if (!g) return; const p = e.touches[0], x = p.clientX - g.x, y = p.clientY - g.y;
  if (!g.m) {
    if (Math.abs(y) > 10 && Math.abs(y) >= Math.abs(x)) { g = null; return; } if (Math.abs(x) < 12 || Math.abs(x) < 1.3 * Math.abs(y)) return;
    if (g.row && (x < 0 || openRow === g.row)) { g.m = 'row'; g.from = openRow === g.row ? -acts(g.row) : 0; }
    else if (x > 0 && !$('#page .dock')) { const b = $('#page .back'); if (b) { g.m = 'back'; g.link = b; } else { g.m = 'menu'; g.s = openMenu(true); g.p = $('.sheet', g.s.el); } }
    else { g = null; return; } g.x += Math.sign(x) * 12;
  }
  if (e.cancelable) e.preventDefault(); const d = p.clientX - g.x, now = Date.now(); g.d = d; g.log = [...(g.log || []).filter(l => now - l[0] < 110), [now, d]];
  if (g.m === 'row') { const w = acts(g.row), v = Math.min(0, g.from + d); g.at = v < -w ? -w + (v + w) * .25 : v; slideRow(g.row, g.at); if (openRow && openRow !== g.row) closeRow(); }
  else if (g.m === 'menu') place(g.s.el, g.p, Math.min(0, -width(g.p) + Math.max(0, d)));
  else { const r = $('#page .page'); r.style.animation = 'none'; r.style.transform = `translateX(${Math.max(0, d) * .55}px)`; r.style.opacity = Math.max(.45, 1 - d / 500); }
}, { passive: false });
const done = () => {
  if (!g?.m) { g = null; return; } const { m, d, row, s, p, link, log } = g, first = log[0], fast = Math.abs(d - (log.length > 1 ? first[1] : 0)) / Math.max(16, log.at(-1)[0] - first[0]) > .42 && Math.sign(d - first[1] || d) === Math.sign(d), at = g.at; g = null;
  if (m === 'row') { const w = acts(row); if (at < -w * .4 || (fast && d < -24)) { openRow = row; slideRow(row, -w, true); } else { openRow = row; closeRow(); } }
  else if (m === 'menu') settle(s.el, p, s, d > width(p) * .34 || (fast && d > 30) ? 1 : 0);
  else { const r = $('#page .page'); if (d > 95 || (fast && d > 45)) link.click(); else { r.style.transition = 'transform .18s,opacity .18s'; r.style.transform = ''; r.style.opacity = ''; setTimeout(() => { r.style.transition = ''; }, 200); } }
};
addEventListener('touchend', done); addEventListener('touchcancel', done);
document.addEventListener('click', e => { if (e.target.closest('.swa')) setTimeout(closeRow, 60); });
// Shows once on each phone that rows can slide.
export const hintRows = () => { if (!phone() || !matchMedia('(pointer:coarse)').matches || ls.get('slid') || document.documentElement.dataset.motion === 'off') return; const r = $('#page .swr'); if (!r) return; ls.set('slid', 1); setTimeout(() => { if (!r.isConnected || openRow || sheetOpen()) return; slideRow(r, -76, true); setTimeout(() => { openRow = r; closeRow(); }, 900); }, 700); };
