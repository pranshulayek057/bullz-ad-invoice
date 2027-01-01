// Search, reminders, profile menu, monthly invoices, proof photos, several invoices together, and the export for the accountant.
import { h, $, $$, raw, icon, btn, pill, sheet, field, readForm, ask, menu, toast, A, run, link, download } from './ui.js';
import { S, all, live, get, put, can, may, isOwner, settings, profile, waiting, ls, ping, Note, loadFile, auth } from './store.js';
import { rs, fdate, today, balance, addDays, addMonths, monthEnd, monthLabel, VERT, ROLES, stamp, uid, clone, phoneDigits, daysBetween } from './core.js';
import * as O from './ops.js';
import { go, head, card, row, moneyFind, payFields, byNew } from './common.js';
import { addFiles, dueExpenses } from './money.js';
import { blankFrom, withDue } from './docs.js';
import { makePdf, pdfName, mergePdf, tablesPdf, showPdf } from './pdf.js';
import { rz } from './insight.js';
import { opt, OPTS, setOpt, perBox, perRange } from './views.js';
import { build } from './reports.js';
import { askNotes } from './send.js';
import { budgetAlerts } from './month.js';
import { xlsx, docx, zip } from './files.js';
const phone = () => matchMedia('(pointer:coarse)').matches, sum = O.sum;

// ---------- search everything ----------
const PAGES = () => [['Home', '#/home', 'house'], ['Quotations', '#/quotes', 'file-text', can('quotes')], ['Invoices', '#/invoices', 'receipt-indian-rupee', can('invoices')], ['Payments', '#/payments', 'wallet', can('payments')], ['Clients', '#/clients', 'users'], ['Purchases', '#/purchases', 'shopping-cart', can('purchases')], ['Vendors', '#/vendors', 'truck', can('purchases')], ['Expenses', '#/expenses', 'banknote', can('expenses')], ['Services', '#/services', 'briefcase'], ['Screens', '#/screens', 'monitor'], ['Reports', '#/reports', 'chart-column', can('reports')], ['Staff', '#/staff', 'user-check', isOwner()], ['Settings', '#/settings', 'settings'], ['Company profile', '#/settings/profile', 'building-2', can('settings')], ['Bank accounts', '#/settings/banks', 'landmark', can('settings')], ['Document numbers', '#/settings/numbers', 'hash', can('settings')], ['GST settings', '#/settings/gst', 'percent', can('settings')], ['PDF design', '#/settings/design', 'file-text', can('settings')], ['Look and feel', '#/settings/look', 'palette'], ['App lock and install', '#/settings/device', 'lock'], ['Features', '#/settings/features', 'sliders-horizontal'], ['My account', '#/settings/account', 'key-round'], ['Users', '#/users', 'user-plus', isOwner()], ['Backup and reset', '#/backup', 'database', isOwner()], ['Help', '#/help', 'circle-help']].filter(x => x[3] !== false);
const index = () => {
  const L = [], add = (g, k, ic, href, title, sub, right, find, d = '') => L.push({ g, k, ic, href, title, sub, right, d, t: [title, sub, find].join(' ').toLowerCase() }), pn = c => [c?.name, c?.contact, c?.phone, phoneDigits(c?.phone), c?.gstin].join(' ');
  all('clients').forEach(c => add('Clients', 'clients', 'users', '#/client/' + c.id, c.name, [c.phone, c.city].filter(Boolean).join(' · '), '', [pn(c), c.email].join(' ')));
  if (can('invoices')) { all('invoices').forEach(i => add('Invoices', 'invoices', 'receipt-indian-rupee', '#/invoice/' + i.id, i.no || 'Draft invoice', [i.client?.name, fdate(i.date), O.iStatus(i)[0]].filter(Boolean).join(' · '), i.t ? rz(i.t.total) : '', [pn(i.client), i.subject, i.po, moneyFind(i.t?.total), i.lines?.map(l => l.desc).join(' ')].join(' '), i.date)); all('credits').forEach(c => add('Credit notes', 'invoices', 'file-minus', '#/credit/' + c.id, c.no, [c.client.name, fdate(c.date)].join(' · '), rz(c.t.total), [c.invNo, moneyFind(c.t.total)].join(' '), c.date)); }
  if (can('quotes')) all('quotes').forEach(q => add('Quotations', 'quotes', 'file-text', '#/quote/' + q.id, q.no || 'Draft quotation', [q.client?.name, fdate(q.date), O.qStatus(q)[0]].filter(Boolean).join(' · '), q.t ? rz(q.t.total) : '', [pn(q.client), q.subject, moneyFind(q.t?.total), q.lines?.map(l => l.desc).join(' ')].join(' '), q.date));
  if (can('payments')) all('payments').forEach(p => add('Payments', 'payments', 'wallet', '#/payment/' + p.id, p.no, [p.client?.name, O.when(p), O.modeText(p)].filter(Boolean).join(' · '), rz(p.amount), [pn(p.client), O.refText(p), moneyFind(p.amount), p.allocs?.map(a => a.no).join(' ')].join(' '), p.date));
  if (can('expenses')) all('expenses').forEach(x => add('Expenses', 'expenses', 'banknote', '#/expense/' + x.id, x.cat, [x.payee, x.desc, fdate(x.date)].filter(Boolean).join(' · '), rz(x.amount), [x.notes, moneyFind(x.amount)].join(' '), x.date));
  if (can('purchases')) { all('purchases').forEach(p => add('Purchases', 'purchases', 'shopping-cart', '#/purchase/' + p.id, p.vendor?.name || 'Draft bill', [p.billNo, fdate(p.billDate)].filter(Boolean).join(' · '), p.t ? rz(p.t.total) : '', [p.no, moneyFind(p.t?.total)].join(' '), p.billDate)); all('vendors').forEach(v => add('Vendors', 'vendors', 'truck', '#/vendor/' + v.id, v.name, [v.phone, v.city].filter(Boolean).join(' · '), '', pn(v))); }
  if (isOwner()) all('staff').forEach(p => add('Staff', 'staff', 'user-check', '#/staff/' + p.id, p.name, [p.job, p.phone].filter(Boolean).join(' · '), ''));
  PAGES().forEach(([l, u, ic]) => add('Pages', 'settings', ic, u, l, '', '')); return L;
};
let finding = null;
A.findAll = () => {
  if (finding || S.state !== 'ready') return; const L = index(); let at = 0, rows = [];
  const s = finding = sheet({ title: 'Search everything', size: 'tall', onClose: () => { finding = null; }, body: h`<label class="search big">${icon('search')}<input type="search" placeholder="Name, number, phone or amount" aria-label="Search everything" autofocus autocomplete="off"></label><div data-f></div>` }), inp = $('input', s.el), box = $('[data-f]', s.el);
  const mark = () => $$('.row', box).forEach((n, i) => { n.classList.toggle('at', i === at); if (i === at) n.scrollIntoView({ block: 'nearest' }); });
  const draw = () => {
    const w = inp.value.toLowerCase().replace(/[₹,]/g, '').split(/\s+/).filter(Boolean); at = 0; if (!w.length) { const last = L.filter(x => x.d).sort((a, b) => b.d.localeCompare(a.d)).slice(0, 5); rows = [...last, ...L.filter(x => x.g === 'Pages').slice(0, 5)]; box.innerHTML = h`${last.length ? h`<h3 class="fg">Latest</h3><div class="list flat">${last.map(one)}</div>` : ''}<h3 class="fg">Go to</h3><div class="list flat">${rows.slice(last.length).map(one)}</div><p class="hint">Type a client, a document number, a phone number or an amount.</p>`.s; return mark(); }
    const hit = L.filter(x => w.every(y => x.t.includes(y) || x.t.replace(/,/g, '').includes(y))), G = [...new Set(hit.map(x => x.g))]; rows = [];
    box.innerHTML = (hit.length ? h`${G.map(g => { const l = hit.filter(x => x.g === g).sort((a, b) => b.d.localeCompare(a.d)), few = l.slice(0, G.length === 1 ? 40 : 6); rows.push(...few); return h`<h3 class="fg">${g} <small>${l.length}</small></h3><div class="list flat">${few.map(one)}</div>`; })}` : h`<p class="none">Nothing was found for "${inp.value}". Try fewer letters, or only a part of the number.</p>`).s; mark();
  };
  const one = x => row(x.href, x.title, x.sub, x.right, null, x.ic, x.k); let t; inp.oninput = () => { clearTimeout(t); t = setTimeout(draw, 90); };
  inp.onkeydown = e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); at = Math.max(0, Math.min(rows.length - 1, at + (e.key === 'ArrowDown' ? 1 : -1))); mark(); } if (e.key === 'Enter') { e.preventDefault(); clearTimeout(t); if (inp.value) draw(); const r = rows[at]; if (r) { s.close(); location.hash = r.href; } } };
  box.onclick = e => { if (e.target.closest('a')) s.close(); }; draw();
};

// ---------- reminders ----------
const KINDS = [['wait', 'Staff waiting for approval'], ['rec', 'Monthly invoices to check'], ['today', 'Payments due today'], ['late', 'Overdue invoices'], ['quote', 'Quotations without a reply for 7 days'], ['bill', 'Vendor bills to pay'], ['exp', 'Expense reminders'], ['ask', 'Payment requests: the date has come'], ['budget', 'Budgets at 80% or more']];
const kindOn = k => ls.get('bellOff')?.[k] !== true;
export const notes = () => {
  if (S.state !== 'ready') return []; const t = today(), N = [], add = (k, id, title, sub, right, href, act) => { if (kindOn(k)) N.push({ k, id: k + ':' + id, title, sub, right, href, act }); }, fin = can('invoices') ? all('invoices').filter(i => i.status === 'final' && balance(i) > 0) : [];
  if (opt('ask')) askNotes().forEach(({ c, q }) => add('ask', q.id, c.name, `Asked to pay before ${fdate(q.before)}${q.what ? ', ' + q.what : ''}`, rz(q.amount), '#/client/' + c.id)); if (opt('month')) budgetAlerts().forEach(b => add('budget', `${b.cat}-${t.slice(0, 7)}-${b.pct >= 100 ? 100 : 80}`, b.cat, `${b.pct}% of the budget of ${rz(b.max)} is used`, rz(b.spent), '#/expenses'));
  if (isOwner()) waiting().forEach(r => add('wait', r.id, r.name, 'Signed up as staff', '', '#/users'));
  if (can('invoices', 2)) all('invoices').filter(i => i.status === 'draft' && i.auto).forEach(i => add('rec', i.id, i.client?.name || 'Monthly invoice', `Draft made on ${fdate(i.date)}. Check it and finalise.`, i.t ? rz(i.t.total) : '', '#/invoice/' + i.id));
  fin.filter(i => i.due === t).forEach(i => add('today', i.id, i.client.name, i.no, rz(balance(i)), '#/invoice/' + i.id, 'remind:' + i.id));
  fin.filter(i => i.due && i.due < t).sort((a, b) => a.due.localeCompare(b.due)).forEach(i => add('late', i.id, i.client.name, `${i.no}, ${daysBetween(i.due, t)} day${daysBetween(i.due, t) === 1 ? '' : 's'} late`, rz(balance(i)), '#/invoice/' + i.id, 'remind:' + i.id));
  if (can('quotes')) all('quotes').filter(q => q.status === 'final' && (q.sent || q.date) <= addDays(t, -7) && O.qStatus(q)[0] !== 'Expired').forEach(q => add('quote', q.id, q.client.name, `${q.no}, ${fdate(q.sent || q.date)}`, rz(q.t.total), '#/quote/' + q.id));
  if (can('purchases')) all('purchases').filter(p => O.owed(p) > 0 && p.due && p.due <= addDays(t, 3)).forEach(p => add('bill', p.id, p.vendor.name, `Bill ${p.billNo}, pay by ${fdate(p.due)}`, rz(O.owed(p)), '#/purchase/' + p.id));
  if (can('expenses')) dueExpenses().forEach(x => add('exp', x.id, x.cat, [x.payee, 'due ' + fdate(x.nextDue)].filter(Boolean).join(', '), rz(x.amount), '#/expense/' + x.id));
  return N;
};
export const unseen = () => { const s = new Set(ls.get('bellSeen') || []); return notes().filter(n => !s.has(n.id)).length; };
A.bell = () => {
  const N = notes(); ls.set('bellSeen', N.map(n => n.id)); ping();
  const s = sheet({ title: 'Reminders', size: 'tall', body: N.length ? h`${KINDS.map(([k, l]) => { const x = N.filter(n => n.k === k); return x.length ? h`<h3 class="fg">${l} <small>${x.length}</small></h3><div class="list flat">${x.slice(0, 50).map(n => h`<div class="row"><span class="rm"><a href="${n.href}"><b>${n.title}</b><small>${n.sub}</small></a></span><span class="r">${n.right ? h`<b>${n.right}</b>` : ''}${n.act ? btn('Remind', 'remind', { kind: 'small', icon: 'message-circle', id: n.act.split(':')[1] }) : ''}</span></div>`)}</div>` : ''; })}` : h`<div class="empty">${icon('circle-check', 'bigi')}<h3>Nothing is waiting</h3><p>Payments due, overdue invoices and quotations without a reply appear here.</p></div>`, foot: h`<button type="button" class="btn ghost" data-k>${icon('sliders-horizontal')}<span>Choose reminders</span></button>` });
  s.el.addEventListener('click', e => { if (e.target.closest('a[href]')) s.close(); }); $('[data-k]', s.el).onclick = async () => { s.close(); const v = await ask({ title: 'Choose reminders', ok: 'Save', fields: KINDS.map(([k, l]) => ({ k, l, t: 'check', v: kindOn(k) })) }); if (v) { ls.set('bellOff', Object.fromEntries(KINDS.map(([k]) => [k, !v[k]]))); toast('Saved for this device.'); ping(); } };
};

// ---------- profile button ----------
A.profile = () => {
  const it = (a, l, ic, more = '') => h`<button type="button" class="row" data-do="${a}">${icon(ic)}<span><b>${l}</b>${more ? h`<small>${more}</small>` : ''}</span></button>`, lk = (u, l, ic, sub) => h`<a class="row" href="${u}">${icon(ic)}<span><b>${l}</b>${sub ? h`<small>${sub}</small>` : ''}</span></a>`;
  const s = sheet({ title: 'Profile', size: 'sidep prof', head: h`<span class="phd"><span class="av">${(S.me.name || '?')[0].toUpperCase()}</span><span><b>${S.me.name}</b><small>${S.mode === 'demo' ? 'Practice mode' : S.email}</small></span></span>`, body: h`<p class="prole">${pill(isOwner() ? 'Owner' : 'Staff', isOwner() ? 'good' : 'info')} ${isOwner() ? '' : ROLES[S.me.role]?.[0] || 'Custom'}</p><div class="list flat">${lk('#/settings/account', 'My account', 'key-round', 'Name, sign-in and password')}${lk('#/settings/device', 'This device', 'monitor-smartphone', 'App lock and install')}${it('lockNow', 'Lock now', 'lock', phone() ? '' : 'Alt + L')}${opt('find') ? it('findAll', 'Search everything', 'search', phone() ? '' : 'Ctrl + K') : ''}${it('quickLook', 'Look', 'palette', 'Theme, background and festival')}${it('checkUpd', 'Check for updates', 'refresh-cw', 'Version ' + self.APP_VERSION)}${it('signOut', S.mode === 'demo' ? 'Leave practice mode' : 'Sign out', 'log-out')}</div>` });
  s.el.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) { s.close(); setTimeout(() => run(null, async () => A[b.dataset.do]({ dataset: {} })), 60); } else if (e.target.closest('a[href]')) s.close(); });
};

// ---------- several invoices together ----------
export const bulkInv = () => ({
  test: i => i.status === 'final', acts: [['share', 'Share', 'share-2'], ['print', 'Print', 'printer'], ['dl', 'Download', 'download'], can('payments', 2) && ['paid', 'Mark as paid', 'circle-check']],
  async run(what, l) {
    if (l.length > 60) throw new Note('Please select up to 60 invoices at one time.'); if (what === 'paid') return markPaid(l);
    if (what === 'print') { toast(`Preparing ${l.length} invoice${l.length === 1 ? '' : 's'}…`); await showPdf(await mergePdf('invoice', l), `Invoices-${today()}.pdf`, true); return; }
    const files = async tick => { const out = []; for (const i of l) { out.push(new File([await makePdf('invoice', i)], pdfName('invoice', i), { type: 'application/pdf' })); tick?.(out.length); } return out; };
    if (what === 'dl') { const m = l.length === 1 ? 'one' : await menu(`Download ${l.length} invoices`, [['one', 'One PDF with all invoices', 'file-text'], ['zip', 'A ZIP file with separate PDFs', 'archive']]); if (!m) return; toast('Preparing the file…'); if (m === 'one') download(l.length === 1 ? (await files())[0] : await mergePdf('invoice', l), l.length === 1 ? pdfName('invoice', l[0]) : `Invoices-${today()}.pdf`); else download(await zip(await Promise.all((await files()).map(async f => [f.name, await f.arrayBuffer()]))), `Invoices-${today()}.zip`); toast('The file was saved.'); return true; }
    const s = sheet({ title: `Share ${l.length} invoice${l.length === 1 ? '' : 's'}`, size: 'small', body: h`<p class="lead" data-st>Preparing the PDFs…</p><div class="pbar"><i style="width:0"></i></div><div class="stackb"></div>` }), F = await files(n => { const b = $('.pbar i', s.el); if (b) b.style.width = n / l.length * 100 + '%'; }); if (!s.el.isConnected) return;
    const ok = phone() && navigator.canShare?.({ files: F }); $('[data-st]', s.el).textContent = ok ? 'The PDFs are ready. Choose WhatsApp, email or any other app in the share menu.' : 'On this device the PDFs are downloaded. Attach them in WhatsApp or email.'; $('.stackb', s.el).innerHTML = h`${btn(ok ? 'Share the PDFs' : 'Download the PDFs', '', { kind: 'main', icon: ok ? 'share-2' : 'download' })}`.s;
    $('.stackb button', s.el).onclick = e => run(e.currentTarget, async () => { if (ok) await navigator.share({ files: F }); else for (const f of F) { download(f, f.name); await new Promise(r => setTimeout(r, 350)); } for (const i of l) await O.markSent('invoices', i)?.catch(() => { }); s.close(); });
  }
});
const markPaid = async l => {
  const due = l.filter(i => balance(i) > 0); if (!due.length) { toast('The selected invoices have no balance.'); return; } const t = sum(due, balance);
  const v = await ask({ title: `Mark ${due.length} invoice${due.length === 1 ? '' : 's'} as paid?`, ok: 'Record the payments', text: h`<p>A payment of the full balance is recorded for each invoice, <b>${rs(t)}</b> in all. Each one gets its own receipt number.</p>${due.length < l.length ? h`<p class="hint">${l.length - due.length} already paid, not counted.</p>` : ''}`, fields: payFields({ single: true }), check: v => v.date > today() ? 'The date cannot be in the future.' : '' }); if (!v) return;
  let n = 0; for (const i of due) { const b = balance(get('invoices', i.id)); if (b > 0) { await O.receive({ clientId: i.clientId, amount: b, tds: 0, date: v.date, time: v.time, mode: v.mode, account: v.account, ref: v.ref, chq: v.chq, allocs: [{ inv: i.id, amt: b }] }); n++; } } toast(`${n} payment${n === 1 ? '' : 's'} recorded.`); return true;
};

// ---------- monthly invoices ----------
const plans = () => settings().plans || [], savePlans = (l, txt) => put('org', { ...(get('org', 'settings') || {}), id: 'settings', plans: l }, txt ? 'Changed' : false, txt);
const EVERY = [['1', 'Every month'], ['3', 'Every 3 months'], ['12', 'Every year']], dayIn = (ym, d) => { const e = monthEnd(ym + '-01'), x = `${ym}-${String(d).padStart(2, '0')}`; return x > e ? e : x; };
const nextOn = (from, day) => { const d = dayIn(from.slice(0, 7), day); return d >= from ? d : dayIn(addMonths(from.slice(0, 7) + '-01', 1).slice(0, 7), day); };
const planFields = () => [{ k: 'day', l: 'Day of the month', t: 'select', req: true, blank: false, o: [...Array(31)].map((_, i) => [i + 1, i === 30 ? '31 (last day in short months)' : i + 1]) }, { k: 'every', l: 'How often', t: 'select', blank: false, o: EVERY }];
export const recurFrom = async i => {
  const v = await ask({ title: `Repeat for ${i.client.name}`, ok: 'Save', text: 'A draft with the same items is made by itself on this day. You check it, finalise it and send it. Nothing is sent by the app.', fields: planFields(), values: { day: +today().slice(8), every: '1' } }); if (!v) return;
  const b = blankFrom(i), next = nextOn(addDays(today(), 1), +v.day); await savePlans([...plans(), { id: uid().slice(0, 10), clientId: i.clientId, name: i.client.name, vertical: i.vertical, day: +v.day, every: +v.every, next, on: true, amount: i.t.total, lastNo: i.no, base: { ...b, date: '', due: '' } }], `Monthly invoice for ${i.client.name}`);
  toast(`Saved. The first draft is made on ${fdate(next)}.`); go('#/recurring');
};
const shiftLine = (l, n) => { const e = l.to && l.to === monthEnd(l.to), f = d => d ? addMonths(d, n) : d, to = f(l.to); return { ...l, id: uid(), from: f(l.from), to: to && e ? monthEnd(to) : to }; };
let working = false;
// Makes the drafts that are due. It runs when a person who may make invoices and change settings opens the app.
export const runPlans = async () => {
  if (working || !opt('recur') || S.state !== 'ready' || !can('invoices', 2) || !can('settings', 2)) return; const t = today(), L = plans(); if (!L.some(p => p.on && p.next <= t)) return; working = true; let made = 0;
  try {
    const out = []; for (const p0 of L) { let p = clone(p0), n = 0; while (p.on && p.next <= t && n++ < 12) { const id = `rec${p.id}${p.next.slice(0, 7).replace('-', '')}`; p.base.lines = p.base.lines.map(l => shiftLine(l, p.every)); if (!S.data.invoices.get(id) && get('clients', p.clientId)) { await O.saveDraft('invoices', withDue({ ...clone(p.base), id, vertical: p.vertical, clientId: p.clientId, date: t, auto: p.id })); made++; } p.next = dayIn(addMonths(p.next.slice(0, 7) + '-01', p.every).slice(0, 7), p.day); } out.push(p); }
    await savePlans(out); if (made) toast(`${made} monthly invoice draft${made === 1 ? ' is' : 's are'} ready to check.`, { ms: 7000 });
  } catch (e) { console.warn('monthly', e); } finally { working = false; }
};
export const recurPage = root => {
  const draw = () => { const l = plans(), ed = can('settings', 2); root.innerHTML = h`${head('Monthly invoices', '', { back: '#/invoices', sub: 'Drafts are made by themselves. You check and send each one.' })}${l.length ? h`<div class="list">${[...l].sort((a, b) => a.next.localeCompare(b.next)).map(p => h`<button type="button" class="row" data-a="planOpen" data-id="${p.id}"><span class="ti k-invoices">${icon('repeat')}</span><span class="rm"><b>${get('clients', p.clientId)?.name || p.name}</b><small>${EVERY.find(e => +e[0] === p.every)?.[1]} on day ${p.day} · like ${p.lastNo} · ${p.on ? 'next on ' + fdate(p.next) : 'stopped'}</small></span><span class="r"><b>${rs(p.amount)}</b>${pill(p.on ? 'On' : 'Stopped', p.on ? 'good' : 'grey')}</span></button>`)}</div>` : h`<div class="list"><div class="empty"><h3>No monthly invoice yet</h3><p>Open an invoice of a monthly client, tap More, and choose "Make this every month".</p>${link('Open invoices', '#/invoices', { kind: 'main' })}</div></div>`}<p class="hint">The draft is made when you, or a person who may make invoices and change settings, opens the app on or after that day.${ed ? '' : ' Only a person with access to settings can change this list.'}</p>`.s; };
  draw(); return draw;
};
A.planOpen = async el => {
  const p = plans().find(x => x.id === el.dataset.id); if (!p || !can('settings', 2)) return; const m = await menu(p.name, [['edit', 'Change the day', 'pencil'], ['on', p.on ? 'Stop' : 'Start again', p.on ? 'ban' : 'repeat'], ['del', 'Remove from the list', 'trash-2', 'Invoices already made are not changed']]); if (!m) return;
  let n = { ...p }; if (m === 'edit') { const v = await ask({ title: p.name, ok: 'Save', fields: planFields(), values: { day: p.day, every: String(p.every) } }); if (!v) return; n = { ...p, day: +v.day, every: +v.every, next: nextOn(addDays(today(), 1), +v.day) }; } if (m === 'on') n = { ...p, on: !p.on, ...(p.on ? {} : { next: nextOn(addDays(today(), 1), p.day) }) };
  await savePlans(m === 'del' ? plans().filter(x => x.id !== p.id) : plans().map(x => x.id === p.id ? n : x), `Monthly invoice for ${p.name}`); toast(m === 'del' ? 'Removed.' : 'Saved.');
};

// ---------- proof photos ----------
export const proofCard = i => {
  const f = i.proof?.files || [], ed = can('invoices', 2) && ['final', 'draft'].includes(i.status); if (i.status === 'draft' || (!f.length && (!opt('proof') || !ed))) return '';
  setTimeout(() => $$('[data-pf]').forEach(async n => { if (n.dataset.on) return; n.dataset.on = 1; const u = await loadFile(n.dataset.pf).catch(() => null); if (u) n.innerHTML = h`<img src="${u}" alt="Proof photo">`.s; else n.textContent = 'Needs internet'; }), 0);
  return card('Proof photos', h`${f.length ? h`<div class="proofs">${f.map(x => h`<div><button type="button" class="pf" data-a="openFile" data-id="${x.id}" data-v="${x.name}" data-pf="${x.id}" aria-label="Open ${x.name}"></button>${ed ? h`<button type="button" class="ib" data-a="proofDel" data-id="${i.id}:${x.id}" aria-label="Remove ${x.name}">${icon('x')}</button>` : ''}</div>`)}</div>${ed ? h`<label class="check"><input type="checkbox" data-proof="${i.id}" ${i.proof.pdf ? raw('checked') : ''}><span><b>Add to the invoice PDF</b><small>As the last page</small></span></label>` : ''}` : h`<p class="hint">Photos of the billboard or advertisement. They are never printed unless you choose it.</p>`}${ed && f.length < 8 ? h`<div class="btns">${btn('Add photos', 'proofAdd', { icon: 'image', id: i.id })}</div>` : ''}`);
};
const setProof = async (id, proof, txt) => { const { tx } = await import('./store.js'); await tx(async t => { t.patch('invoices', id, { proof }); t.log(txt, 'invoices', id, get('invoices', id).no); }); };
A.proofAdd = async el => { const id = el.dataset.id, r = await ask({ title: 'Add proof photos', ok: 'Add', text: 'Up to 8 photos for each invoice.', fields: [{ k: 'f', l: 'Photos', t: 'file', req: true, multi: true, accept: 'image/*', w: 2 }] }); if (!r) return; const p = get('invoices', id).proof || { files: [], pdf: true }; if (p.files.length + r.f.length > 8) throw new Note('Up to 8 photos can be added to one invoice.'); if (r.f.some(x => !x.type.startsWith('image/'))) throw new Note('Please choose photos only.'); const f = await addFiles(r.f, 'invoices', 1280); await setProof(id, { ...p, files: [...p.files, ...f] }, 'Proof photo added'); toast('Photos added.'); };
A.proofDel = async el => { const [id, f] = el.dataset.id.split(':'), p = get('invoices', id).proof; if (await ask({ title: 'Remove this photo?', ok: 'Remove', danger: true })) { await setProof(id, { ...p, files: p.files.filter(x => x.id !== f) }, 'Proof photo removed'); toast('Photo removed.'); } };
document.addEventListener('change', e => { const n = e.target.closest?.('[data-proof]'); if (n) run(n, () => setProof(n.dataset.proof, { ...get('invoices', n.dataset.proof).proof, pdf: n.checked }, n.checked ? 'Proof photos added to the PDF' : 'Proof photos taken off the PDF')); });

// ---------- export for the accountant ----------
const SETS = [['invoices', 'Sales invoices', 'invoices'], ['credits', 'Credit notes', 'invoices'], ['gstout', 'GST on sales', 'invoices'], ['gstpos', 'GST on sales by state', 'invoices'], ['purchases', 'Purchases', 'purchases'], ['gstin', 'Input GST', 'purchases', 'expenses'], ['explist', 'Expenses', 'expenses'], ['collections', 'Payments received', 'payments'], ['tds', 'TDS deducted by clients', 'payments'], ['vtds', 'TDS you deducted', 'purchases']];
// One line for each ledger of each voucher, with the column names of TallyPrime.
export const tallyRows = R => {
  const inR = d => d >= R.from && d <= R.to, out = [], sale = v => v === 'dooh' ? 'Sales - Billboard advertising' : 'Sales - Digital marketing', bank = (x, s) => O.partsOf(x).map(p => [p.accountName || 'Cash', s * p.amount]);
  const V = (type, date, no, lines, note = '') => { const L = lines.filter(l => l[1]); let d = sum(L, l => l[1]); if (d) L.push(['Round Off', -d]); L.forEach(([led, a]) => out.push([date, type, no, led, Math.abs(a), a > 0 ? 'Dr' : 'Cr', note])); };
  const tax = (t, s, on) => on ? [['CGST', s * (t.cgst || 0)], ['SGST', s * (t.sgst || 0)], ['IGST', s * (t.igst || 0)]] : [];
  if (can('invoices')) { all('invoices').filter(i => i.status === 'final' && inR(i.date)).sort((a, b) => a.seq - b.seq).forEach(i => V('Sales', i.date, i.no, [[i.client.name, i.t.total], [sale(i.vertical), -i.t.taxable], ...tax(i.t, -1, !i.rcm)], i.subject || '')); all('credits').filter(c => c.status === 'final' && inR(c.date)).forEach(c => V('Credit Note', c.date, c.no, [[sale(c.vertical), c.t.taxable], ...tax(c.t, 1, !c.rcm), [c.client.name, -c.t.total]], 'Against ' + c.invNo)); }
  const inp = (t, on) => on ? [['Input CGST', t.cgst || 0], ['Input SGST', t.sgst || 0], ['Input IGST', t.igst || 0]] : [];
  if (can('purchases')) { all('purchases').filter(p => p.status === 'final' && inR(p.billDate)).forEach(p => { const claim = p.itc && !p.rcm, cost = p.t.taxable + (claim || p.rcm ? 0 : p.t.tax || 0); V('Purchase', p.billDate, p.billNo, [['Purchases', cost], ...inp(p.t, claim), [p.vendor.name, -p.t.total]], p.no); }); all('vpays').filter(v => v.status === 'final' && inR(v.date)).forEach(v => V('Payment', v.date, '', [[v.vendorName, v.amount + (v.tds || 0)], ...bank(v, -1), ['TDS Payable', -(v.tds || 0)]], `Bill ${v.billNo}${O.isSplit(v) ? ', ' + O.modeText(v, true) : O.refText(v) ? ', ' + O.refText(v) : ''}`)); }
  if (can('payments')) all('payments').filter(p => p.status === 'final' && inR(p.date)).sort((a, b) => a.seq - b.seq).forEach(p => p.kind === 'refund' ? V('Payment', p.date, p.no, [[p.client.name, p.amount], ...bank(p, -1)], 'Refund') : V('Receipt', p.date, p.no, [...bank(p, 1), ['TDS Receivable', p.tds || 0], [p.client.name, -(p.amount + (p.tds || 0))]], O.isSplit(p) ? O.modeText(p, true) : [p.mode, O.refText(p)].filter(Boolean).join(', ')));
  if (can('expenses')) all('expenses').filter(x => x.status === 'final').forEach(x => { const L = [[x.cat, x.amount - (x.itc ? x.gst || 0 : 0)], ...inp(x, x.itc)], P = x.pays || [], one = P.length === 1 && P[0].amount === x.amount && P[0].date === x.date, who = x.payee || 'Expenses payable', note = [x.payee, x.desc].filter(Boolean).join(', '); if (one) { if (inR(x.date)) V('Payment', x.date, '', [...L, ...bank(P[0], -1)], note); return; } if (inR(x.date)) V('Journal', x.date, '', [...L, [who, -x.amount]], note); P.filter(p => inR(p.date)).forEach(p => V('Payment', p.date, '', [[who, p.amount], ...bank(p, -1)], note)); });
  return out.sort((a, b) => a[0].localeCompare(b[0]));
};
const TALLY = [['Voucher Date', 'd'], ['Voucher Type Name'], ['Voucher Number'], ['Ledger Name'], ['Ledger Amount', 'x'], ['Ledger Amount Dr/Cr'], ['Voucher Narration']];
const FMT = [['xlsx', 'Excel', 'One sheet for each list'], ['docx', 'Word', 'Tables that can be edited'], ['pdf', 'PDF', 'For reading and printing'], ['tally', 'Excel for Tally', 'One line for each ledger, with TallyPrime column names']];
export const makeFile = async (fmt, d) => fmt === 'xlsx' ? xlsx(d) : fmt === 'docx' ? docx({ ...d, company: profile().name }) : tablesPdf(d);
export const giveFile = async (blob, name) => {
  const f = new File([blob], name, { type: blob.type }), can2 = phone() && navigator.canShare?.({ files: [f] }); if (!can2) { download(blob, name); toast('File saved: ' + name); return; }
  const s = sheet({ title: 'Your file is ready', size: 'small', body: h`<p class="lead fname">${name}</p><div class="stackb">${btn('Save on this phone', '', { kind: 'main', icon: 'download' })}${btn('Share', '', { icon: 'share-2' })}</div>` }), [a, b] = $$('.stackb button', s.el); a.onclick = () => { download(blob, name); toast('File saved.'); s.close(); }; b.onclick = () => run(b, async () => { await navigator.share({ files: [f] }); s.close(); });
};
A.acctExport = () => {
  const m = { p: 'l', ...ls.get('acct') }, sets = SETS.filter(s => s.slice(2).every(a => can(a))), off = new Set(m.off || []); m.fmt ||= 'xlsx';
  const s = sheet({ title: 'Export for the accountant', body: h`<h3 class="fg">1. Period</h3><div class="tools2" data-p></div><h3 class="fg">2. Lists to include</h3><div class="ckg">${sets.map(([k, l]) => h`<label class="check"><input type="checkbox" value="${k}" ${off.has(k) ? '' : raw('checked')}><span><b>${l}</b></span></label>`)}</div><h3 class="fg">3. Type of file</h3><div class="fmts" role="radiogroup" aria-label="Type of file">${FMT.map(([k, l, d]) => h`<label><input type="radio" name="fmt" value="${k}" ${m.fmt === k ? raw('checked') : ''}><span><b>${l}</b><small>${d}</small></span></label>`)}</div><p class="hint">Drafts are never included. Cancelled invoices are listed with zero amounts. Please let your accountant check the figures before filing.</p>`, foot: h`<button type="button" class="btn ghost" data-close>Cancel</button><button type="button" class="btn main" data-go2>${icon('file-down')}<span>Make the file</span></button>` });
  const box = $('[data-p]', s.el), per = () => { box.innerHTML = perBox(m, [['m', 'This month'], ['l', 'Last month'], ['fy', 'This financial year'], ['x', 'Choose dates']]).s; }; per(); box.onchange = e => { const n = e.target.closest('[data-drop]'); m[n.dataset.drop] = n.value; per(); };
  $('[data-go2]', s.el).onclick = ev => run(ev.currentTarget, async () => {
    if (m.p === 'x' && !(m.from && m.to)) throw new Note('Please choose both dates.'); if (m.p === 'x' && m.from > m.to) throw new Note('The start date is after the end date.'); const [from, to] = perRange(m.p, m.from, m.to), R = { from, to }, fmt = $('[name=fmt]:checked', s.el).value, pick = $$('.ckg input', s.el); ls.set('acct', { p: m.p, from: m.from, to: m.to, fmt, off: pick.filter(x => !x.checked).map(x => x.value) });
    const sub = `${fdate(from)} to ${fdate(to)}`, file = `${fmt === 'tally' ? 'Tally' : 'Accounts'}-${from.slice(0, 7) === to.slice(0, 7) && m.p !== 'x' ? from.slice(0, 7) : from + '-to-' + to}`; let blob;
    if (fmt === 'tally') { const rows = tallyRows(R); if (!rows.length) throw new Note('There are no entries in this period.'); blob = await xlsx({ plain: true, tables: [{ name: 'Accounting Vouchers', title: 'Vouchers', cols: TALLY, rows }] }); }
    else { const use = pick.filter(x => x.checked).map(x => x.value); if (!use.length) throw new Note('Please choose at least one list.'); const tables = use.map(k => { const b = build(k, R); return { ...b, name: sets.find(x => x[0] === k)[1] }; }); if (!tables.some(t => t.rows.length)) throw new Note('There are no entries in this period.'); blob = await makeFile(fmt, { title: `Accounts of ${profile().name || 'the company'}`, sub, tables }); }
    s.close(); await giveFile(blob, `${file}.${fmt === 'tally' ? 'xlsx' : fmt}`);
  });
};

// ---------- settings: features ----------
export const featuresPage = root => {
  const sw = (k, l, d, ic, on, a) => h`<label class="row swl"><span class="ti k-services">${icon(ic)}</span><span class="rm"><b>${l}</b><small>${d}</small></span><input type="checkbox" role="switch" class="sw" data-${raw(a)}="${k}" ${on ? raw('checked') : ''} aria-label="${l}"></label>`;
  const draw = () => { root.innerHTML = h`${head('Features', '', { back: '#/settings', sub: 'Everything here is optional. Your choice is saved for this device only.' })}<div class="list">${OPTS.map(([k, l, d, ic]) => sw(k, l, d, ic, opt(k), 'opt'))}</div><div class="btns">${link('Choose the boxes on Home', '#/settings/home', { icon: 'house' })}</div>`.s; }; draw();
  root.onchange = e => { const n = e.target.closest('[data-opt]'); if (n) { setOpt(n.dataset.opt, n.checked); toast(n.checked ? 'Switched on.' : 'Switched off.', { ms: 1800 }); } }; return null;
};
