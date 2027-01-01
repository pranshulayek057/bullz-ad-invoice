// Pieces shared by the pages: lists, pickers and the forms for clients, services, screens and vendors.
import { h, $, $$, raw, icon, btn, pill, sheet, formSheet, field, pick, toast, A, ask, empty, run, setErr, menu } from './ui.js';
import { all, live, get, put, can, may, isOwner, settings, profile, history, Note, S, ls, saveFile, loadFile } from './store.js';
import { pin, tryPin } from './device.js';
import { slides } from './insight.js';
import { hintRows } from './touch.js';
import { monthDash } from './month.js';
import { opt, art, perBox, perRange, inPer, sorted, SORTS, dropBox, dataView, perCard } from './views.js';
export { perCard, opt };
import { stateOpts, stateName, gstinError, panError, uid, bpsStr, rs, today, stamp, STATES, fdate, VERT } from './core.js';
export const go = to => new Promise(r => { if (location.hash === to) return r(); addEventListener('hashchange', () => r(), { once: true }); location.hash = to; });
export const head = (title, actions, o = {}) => h`<div class="ph">${o.back ? h`<a class="ib back" href="${o.back}" aria-label="Back">${icon('arrow-left')}</a>` : ''}<div class="pt"><h1>${title}</h1>${o.sub ? h`<p>${o.sub}</p>` : ''}</div>${o.pill ? pill(...o.pill) : ''}<div class="pa">${actions}</div></div>`;
export const facts = rows => h`<dl class="facts">${rows.filter(r => r && r[1] != null && r[1] !== '' && r[1] !== false).map(([k, v]) => h`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>`;
export const card = (title, body, right) => h`<section class="card">${title ? h`<header><h2>${title}</h2>${right || ''}</header>` : ''}${body}</section>`;
export const table = (cols, rows, o = {}) => h`<div class="tw"><table class="${o.cls || ''}"><thead><tr>${cols.map(c => h`<th class="${c[1] || ''}">${c[0]}</th>`)}</tr></thead><tbody>${rows.map(r => h`<tr>${r.map((v, i) => h`<td class="${cols[i][1] || ''}" data-l="${cols[i][0]}">${v}</td>`)}</tr>`)}</tbody>${o.foot ? h`<tfoot><tr>${o.foot.map((v, i) => h`<td class="${cols[i][1] || ''}">${v}</td>`)}</tr></tfoot>` : ''}</table></div>`;
// k: section colour of the icon. acts: [label, action, id, icon, tone, link] shown when the row is pulled to the left on a phone.
export const slideRow = (r, acts) => { const l = (acts || []).filter(Boolean); return l.length ? h`<div class="swr"><div class="swa">${l.map(([t, a, id, ic, tone, to]) => to ? h`<a class="${tone || ''}" href="${to}">${icon(ic)}<span>${t}</span></a>` : h`<button type="button" class="${tone || ''}" data-a="${a}" data-id="${id}">${icon(ic)}<span>${t}</span></button>`)}</div>${r}</div>` : r; };
export const row = (href, a, sub, right, p, ic, k, acts) => slideRow(h`<a class="row" href="${href}">${ic ? h`<span class="ti k-${k || 'home'}">${icon(ic)}</span>` : ''}<span class="rm"><b>${a}</b><small>${sub}</small></span><span class="r">${right ? h`<b>${right}</b>` : ''}${p ? pill(...p) : ''}</span></a>`, acts);
const mem = {}, short2 = p => rs(p).replace(/\.00$/, ''), out = v => v?.s ?? v ?? '';
export const setFilter = (key, f) => { (mem[key] ||= { q: '', f: '', n: 60 }).f = f; };
export const clearFilter = key => { delete mem[key]; };
// List page with search and filters. o: {key,title,actions,items(),find(x),chips:[[v,label,test]],row(x),none:[title,text,action],ph,top}
// date(x) and amt(x) add the period, the sorting and the total. dash: [[key,label,x=>group]] adds the Dashboard view. bulk: { test(x), acts: [[id,label,icon]], run(id, list) } adds selecting.
export const listPage = (root, o) => {
  const m = mem[o.key] ||= { q: '', f: '', n: 60 }, press = () => $$('[data-chip]', root).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.chip === m.f)));
  const per = o.date && opt('period'), sorts = opt('period') && (o.sorts || (o.amt && o.date ? SORTS : null)), dash = o.dash && opt('dash'), bulk = o.bulk && opt('bulk'); m.sel = null; if (!dash) m.view = ''; else m.view ??= ls.get('mode-' + o.key) || '';
  root.innerHTML = h`${head(o.title, o.actions, { sub: o.sub, back: o.back })}${o.top ? raw('<div data-top></div>') : ''}${dash ? h`<div class="segc lview" role="group" aria-label="View">${[['', 'List', 'layout-list'], ['dash', 'Dashboard', 'chart-column']].map(([v, l, i]) => h`<button type="button" data-view="${v}" aria-pressed="${String(m.view === v)}">${icon(i)}<span>${l}</span></button>`)}</div>` : ''}<div data-ls><div class="tools"><label class="search">${icon('search')}<input type="search" value="${m.q}" placeholder="${o.ph || 'Search'}" aria-label="Search ${o.title}"></label>${o.chips ? h`<div class="chips" role="group" aria-label="Filter">${[['', 'All'], ...o.chips].map(([v, l]) => h`<button type="button" class="chip" data-chip="${v}" aria-pressed="${String(m.f === v)}">${l}</button>`)}</div>` : ''}</div>${per || sorts || bulk ? h`<div class="tools2"><span data-per></span><span class="lsum" data-sum></span>${bulk ? h`<button type="button" class="btn small" data-selmode>${icon('list-checks')}<span>Select</span></button>` : ''}</div>` : ''}<div class="list" data-r></div></div><div data-dv class="card dv" hidden></div>`.s;
  let dv = null, shownL = [];
  const tools = () => { const n = $('[data-per]', root); if (n) n.innerHTML = h`${per ? perBox(m) : ''}${sorts ? dropBox('sort', sorts, m.sort || sorts[0][0], 'Sort') : ''}`.s; };
  const draw = () => {
    if (m.view === 'dash') { const n = $('[data-dv]', root), mon = o.month && opt('month'); n.className = mon ? 'm3d' : 'card dv'; if (!dv && mon) dv = monthDash(n, o.month); else if (!dv) dv = dataView(n, { key: o.key, items: o.dashItems || o.items, by: o.dash, amt: o.amt, date: o.date, row: o.row, period: 'fy', note: o.dashNote }); else dv(); return; }
    const w = m.q.toLowerCase().split(/\s+/).filter(Boolean), chip = o.chips?.find(c => c[0] === m.f), base = o.items(), R = per ? perRange(m.p, m.from, m.to) : null;
    let r = base.filter(x => (!chip || chip[2](x)) && inPer(R, R && o.date(x)) && (!w.length || (t => w.every(y => t.includes(y)))(o.find(x).toLowerCase()))); if (sorts && m.sort) r = o.sorter ? o.sorter(r, m.sort) : sorted(r, m.sort, o); if (m.sel) r = r.filter(o.bulk.test); shownL = r;
    const sum = $('[data-sum]', root); if (sum) sum.innerHTML = (base.length && r.length && (o.amt || m.p) ? h`<b>${r.length}</b> ${r.length === 1 ? 'entry' : 'entries'}${o.amt && o.date ? h` · <b>${short2(r.reduce((n, x) => n + (o.amt(x) || 0), 0))}</b>` : ''}` : h``).s;
    const pickable = x => h`<label class="selr"><input type="checkbox" data-s="${x.id}" ${m.sel.has(x.id) ? raw('checked') : ''} aria-label="Select"><div inert>${o.row(x)}</div></label>`;
    $('[data-r]', root).innerHTML = (!base.length ? empty(...o.none, opt('art') ? art(o.key) : '') : !r.length ? h`<p class="none">${m.sel ? 'No finalised record matches this filter.' : 'Nothing matches this search, filter or period.'}</p>` : h`${r.slice(0, m.n).map(m.sel ? pickable : o.row)}${r.length > m.n ? h`<button type="button" class="btn wide" data-more>Show more (${r.length - m.n})</button>` : ''}`).s;
  };
  const view = () => { const d = m.view === 'dash'; $('[data-ls]', root).hidden = d; $('[data-dv]', root).hidden = !d; $$('[data-view]', root).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === m.view))); };
  const both = () => { const n = $('[data-top]', root); if (n) { slides(n, () => { n.innerHTML = out(o.top()); }); press(); } draw(); };
  // selecting several records
  const bar = () => { let b = $('.selbar', root); if (!m.sel) { b?.remove(); return; } if (!b) { b = document.createElement('div'); b.className = 'dock selbar'; root.append(b); } const n = m.sel.size; b.innerHTML = h`<span class="dt"><small>Selected</small><b>${n}</b></span><button type="button" class="btn small" data-all2>${n && n >= shownL.length ? 'Clear' : 'Select all'}</button>${o.bulk.acts.filter(Boolean).map(([k, l, i]) => h`<button type="button" class="btn small" data-do="${k}" ${n ? '' : raw('disabled')}>${icon(i)}<span>${l}</span></button>`)}<button type="button" class="ib" data-selmode aria-label="Stop selecting">${icon('x')}</button>`.s; };
  const select = on => { m.sel = on ? new Set() : null; $('.tools2 [data-selmode]', root)?.setAttribute('aria-pressed', String(!!on)); root.classList.toggle('selecting', !!on); draw(); bar(); };
  $('.tools input', root).oninput = e => { m.q = e.target.value; m.n = 60; draw(); };
  root.onchange = e => { const s = e.target.closest('[data-s]'); if (s) { s.checked ? m.sel.add(s.dataset.s) : m.sel.delete(s.dataset.s); return bar(); } const n = e.target.closest('[data-ls] [data-drop]'); if (!n) return; m[n.dataset.drop] = n.value; m.n = 60; if (n.dataset.drop === 'p') tools(); draw(); };
  root.onclick = e => {
    const c = e.target.closest('[data-chip]'); if (c) { if (m.view) { m.view = ''; view(); } m.f = c.closest('[data-top]') && m.f === c.dataset.chip ? '' : c.dataset.chip; m.n = 60; press(); $(`.chips [data-chip="${m.f}"]`, root)?.scrollIntoView({ block: 'nearest', inline: 'center' }); draw(); } if (e.target.closest('[data-more]')) { m.n += 100; draw(); }
    const v = e.target.closest('[data-view]'); if (v) { m.view = v.dataset.view; ls.set('mode-' + o.key, m.view); if (m.sel) select(false); view(); draw(); }
    if (e.target.closest('[data-selmode]')) select(!m.sel);
    if (e.target.closest('[data-all2]')) { const all = m.sel.size >= shownL.length; m.sel = new Set(all ? [] : shownL.map(x => x.id)); m.n = Math.max(m.n, shownL.length); draw(); bar(); }
    const d = e.target.closest('[data-do]'); if (d && m.sel?.size) run(d, async () => { const l = shownL.filter(x => m.sel.has(x.id)); if (await o.bulk.run(d.dataset.do, l) === true && root.isConnected) select(false); });
  };
  tools(); view(); both(); hintRows(); return both;
};
export const moneyFind = p => p == null ? '' : `${rs(p)} ${Math.floor(p / 100)}`;
export const byNew = (a, b) => (b.date || '').localeCompare(a.date || '') || (b.seq || 1e9) - (a.seq || 1e9);
export const byName = (a, b) => (a.name || '').localeCompare(b.name || '');
export const needReason = (title, text, ok = 'Confirm') => ask({ title, text, ok, danger: true, cancel: 'Go back', fields: [{ k: 'reason', l: 'Reason', req: true, w: 2, max: 200 }, ...(pin() ? [{ k: 'p', l: 'Your PIN', t: 'password', num: true, req: true, max: 6 }] : [])], check: v => pin() ? tryPin(v.p) : '' }).then(v => v && v.reason);
export const accounts = () => [...live('banks').map(b => [b.id, b.label]), ['cash', 'Cash']];
export const defAccount = () => (live('banks').find(b => b.def) || live('banks')[0])?.id || 'cash';
export { payFields, payValues } from './pay.js';

// ---------- record history ----------
A.history = async el => {
  const [col, id] = el.dataset.id.split(':'); const s = sheet({ title: 'History', body: h`<p class="hint">Loading…</p>` });
  const rows = await history(col, id).catch(() => null); if (!s.el.isConnected) return;
  $('.sb', s.el).innerHTML = (rows === null ? h`<p class="none">History needs internet. Please try again when you are online.</p>` : rows.length ? h`<ol class="hist">${rows.map(auditRow)}</ol>` : h`<p class="none">No history is available.</p>`).s;
};
const LABEL = { name: 'Name', contact: 'Contact person', phone: 'Phone', email: 'Email', addr1: 'Address line 1', addr2: 'Address line 2', city: 'City', pin: 'PIN code', state: 'State', gstin: 'GSTIN', pan: 'PAN', rate: 'Rate', gst: 'GST rate', sac: 'SAC code', unit: 'Unit', desc: 'Description', arch: 'Archived', role: 'Role', perms: 'Permissions', active: 'Active', label: 'Name', def: 'Default', amount: 'Amount', date: 'Date', notes: 'Notes', text: 'Text', job: 'Designation', joined: 'Joined on', left: 'Last working day', payType: 'Paid by', off: 'Weekly day off', basis: 'One day of salary', title: 'Work', due: 'Finish by', pay: 'Pay for this work', doneOn: 'Finished on', base: 'Salary', ot: 'Overtime', bonus: 'Bonus or allowance', cut: 'Cut for absence', pf: 'PF', esi: 'ESI', pt: 'Professional tax', tds: 'TDS', other: 'Other deduction', net: 'Net salary', mode: 'Payment mode', ref: 'Reference', time: 'Time', accountName: 'Account', set: 'Set against', cat: 'Category', payee: 'Paid to' };
const CASH = ['rate', 'amount', 'pay', 'base', 'ot', 'bonus', 'cut', 'pf', 'esi', 'pt', 'tds', 'other', 'net'];
const val = (k, v) => v === '' ? 'blank' : v === 'true' ? 'Yes' : v === 'false' ? 'No' : k === 'state' ? stateName(v) || v : CASH.includes(k) && /^-?\d+$/.test(v) ? rs(+v) : k === 'gst' ? bpsStr(+v) + '%' : v;
export const auditRow = a => h`<li><b>${a.act}</b> ${a.txt}<small>${stamp(a.at)}${a.byName ? ' · ' + a.byName : ''}</small>${a.chg?.length && a.act !== 'Added' ? h`<ul>${a.chg.filter(c => LABEL[c.k]).map(c => h`<li>${LABEL[c.k]}: ${c.b === 'changed' ? 'changed' : h`${val(c.k, c.a)} → ${val(c.k, c.b)}`}</li>`)}</ul>` : ''}</li>`;
export const histBtn = (col, id) => may('audit') ? btn('History', 'history', { icon: 'history', id: col + ':' + id }) : '';

// ---------- master records ----------
const party = (kind, x) => [
  { k: 'name', l: kind === 'clients' ? 'Client name' : 'Vendor name', req: true, w: 2, max: 150 }, { k: 'contact', l: 'Contact person', max: 80 }, { k: 'phone', l: 'Phone (WhatsApp)', t: 'tel', max: 18 }, { k: 'email', l: 'Email', t: 'email', max: 120 },
  { k: 'gstin', l: 'GSTIN', upper: true, max: 15, hint: 'Leave blank if not registered under GST', check: gstinError }, { k: 'pan', l: 'PAN', upper: true, max: 10, check: panError }, { k: 'state', l: 'State', t: 'select', req: true, o: stateOpts },
  { k: 'addr1', l: 'Address line 1', w: 2, max: 150, hint: kind === 'clients' ? 'Required before making a tax invoice' : '' }, { k: 'addr2', l: 'Address line 2', w: 2, max: 150 }, { k: 'city', l: 'City', max: 60 }, { k: 'pin', l: 'PIN code', max: 10 }, { k: 'notes', l: 'Notes (not printed)', t: 'area', rows: 2, max: 1000 }];
export const partyForm = (kind, x, name) => new Promise(res => {
  let id = null; const one = kind === 'clients' ? 'client' : 'vendor';
  formSheet({
    title: x ? `Edit ${one}` : `Add ${one}`, fields: party(kind), values: x || { name: name || '' }, onClose: () => res(id),
    ready: f => { f.elements.gstin.addEventListener('input', () => { const g = f.elements.gstin.value.toUpperCase().trim(); if (g.length === 15 && !gstinError(g)) { f.elements.state.value = g.slice(0, 2); if (!f.elements.pan.value) f.elements.pan.value = g.slice(2, 12); } }); },
    onSave: async (v, s, form) => {
      if (v.gstin && v.state !== '96' && v.gstin.slice(0, 2) !== v.state) { setErr(form, 'state', 'The state does not match the first two digits of the GSTIN.'); return false; }
      if (v.gstin && v.pan && v.gstin.slice(2, 12) !== v.pan) { setErr(form, 'pan', 'The PAN does not match the GSTIN.'); return false; }
      const others = all(kind).filter(o => o.id !== x?.id), dup = v.gstin && others.find(o => o.gstin === v.gstin);
      if (dup) { setErr(form, 'gstin', `This GSTIN is already saved for ${dup.name}${dup.arch ? ' (archived)' : ''}.`); return false; }
      const key = n => n.toLowerCase().replace(/\b(pvt|private|ltd|limited|llp|the|and|co|company)\b/g, '').replace(/[^\p{L}\p{M}\d]/gu, ''), like = others.find(o => key(o.name) === key(v.name) && key(v.name));
      if (like && !(await ask({ title: 'Similar name found', text: `${like.name}${like.city ? ', ' + like.city : ''} is already saved. Do you want to save ${v.name} as a separate ${one}?`, ok: 'Save separately', cancel: 'Go back' }))) return false;
      id = x?.id || uid(); await put(kind, { ...x, ...v, id }); toast(`${v.name} saved.`);
    }
  });
});
const gstOpts = () => settings().gstRates.map(r => [r, bpsStr(r) + '%']);
export { gstOpts };
export const unitOpts = cur => [...new Set([...settings().units, ...(cur ? [cur] : [])])].map(u => [u, u]);
export const sacCheck = v => /^\d{4,8}$/.test(v) ? '' : 'A SAC code has 4 to 8 digits.';
export const serviceForm = (x, vertical) => new Promise(res => {
  let id = null; formSheet({
    title: x ? 'Edit service' : 'Add service', values: x || { vertical }, onClose: () => res(id),
    fields: [{ k: 'name', l: 'Service name', req: true, w: 2, max: 120 }, { k: 'vertical', l: 'Used for', t: 'select', blank: false, o: [['both', 'Both'], ['dooh', VERT.dooh], ['dm', VERT.dm]] }, { k: 'unit', l: 'Unit', t: 'select', req: true, o: unitOpts(x?.unit) }, { k: 'rate', l: 'Rate per unit, before GST', t: 'money', hint: 'Leave blank if it changes each time' }, { k: 'gst', l: 'GST rate', t: 'select', o: gstOpts(), hint: 'As confirmed by your accountant' }, { k: 'sac', l: 'SAC code', max: 8, check: sacCheck }, { k: 'desc', l: 'Description for documents', t: 'area', max: 1000 }],
    onSave: async v => { id = x?.id || uid(); await put('services', { ...x, ...v, gst: v.gst === '' ? null : +v.gst, id }); toast(`${v.name} saved.`); }
  });
});
export const screenForm = x => new Promise(res => {
  let id = null; formSheet({
    title: x ? 'Edit screen' : 'Add screen', values: x || {}, onClose: () => res(id),
    fields: [{ k: 'name', l: 'Screen or location name', req: true, w: 2, max: 120 }, { k: 'city', l: 'City', max: 60 }, { k: 'state', l: 'State where the screen stands', t: 'select', req: true, o: stateOpts.filter(s => s[0] !== '96'), hint: 'Used for GST, if your accountant confirms that rule' }, { k: 'size', l: 'Size or format', max: 60 }, { k: 'rate', l: 'Usual rate', t: 'money' }, { k: 'unit', l: 'Rate is per', t: 'select', o: unitOpts(x?.unit) }, { k: 'notes', l: 'Notes (not printed)', t: 'area', rows: 2, max: 500 }],
    onSave: async v => { id = x?.id || uid(); await put('screens', { ...x, ...v, id }); toast(`${v.name} saved.`); }
  });
});
export const pickParty = async (kind, filter) => {
  const one = kind === 'clients' ? 'client' : 'vendor', edit = can(kind === 'clients' ? 'master' : 'purchases', 2);
  const r = await pick({ title: `Select ${one}`, ph: 'Search by name, phone, city or GSTIN', items: live(kind).filter(filter || (() => true)).sort(byName).map(c => ({ id: c.id, title: c.name, sub: [c.contact, c.phone, c.city].filter(Boolean).join(' · '), find: c.gstin })), add: edit && !filter ? `Add new ${one}` : '', none: `No ${one} added yet.` });
  return r === 'new' ? partyForm(kind) : r;
};
export const archive = async (col, x, on) => { await put(col, { ...x, arch: on }, on ? 'Archived' : 'Unarchived'); toast(on ? `${x.name || x.label} archived.` : `${x.name || x.label} is in use again.`, on ? { undo: () => put(col, { ...get(col, x.id), arch: false }, 'Unarchived') } : {}); };
A.archive = el => { const [c, id] = el.dataset.id.split(':'); return archive(c, get(c, id), !get(c, id).arch); };
// ---------- delete and restore ----------
// A deleted record is hidden everywhere, keeps the name, time and reason, and can be restored from Deleted items. Only an owner can delete it forever there.
export const KIND = { clients: ['Client', 'master'], services: ['Service', 'master'], screens: ['Screen', 'master'], vendors: ['Vendor', 'purchases'], purchases: ['Draft vendor bill', 'purchases'], quotes: ['Quotation', 'quotes'], invoices: ['Draft invoice', 'invoices'], expenses: ['Expense', 'expenses'], banks: ['Bank account', 'settings'], terms: ['Terms', 'settings'], members: ['User', ''], staff: ['Staff', ''], swork: ['Staff work', ''], sslips: ['Salary', ''], payments: ['Payment', 'payments'], vpays: ['Vendor payment', 'purchases'], spays: ['Staff payment', ''] };
// Payments change invoices or bills too, so they bring their own steps: { del(id, why), restore(id) }.
export const PAYDEL = {};
export const canDel = col => may('del') && (KIND[col][1] ? can(KIND[col][1], 2) : isOwner());
export const nameOf = (col, x) => col === 'payments' ? `${x.no}, ${x.client?.name || ''}, ${rs(x.amount)}` : col === 'vpays' ? `${x.vendorName || 'Vendor'}, bill ${x.billNo || ''}, ${rs(x.amount)}` : col === 'spays' ? `${x.no}, ${x.person?.name || 'Staff'}, ${rs(x.amount)}` : col === 'expenses' ? [x.cat, x.payee].filter(Boolean).join(', ') + `, ${rs(x.amount)}` : col === 'sslips' ? `${x.person?.name || 'Staff'}, ${x.month}` : ['quotes', 'invoices', 'purchases'].includes(col) ? [x.no || x.billNo || 'Draft', x.client?.name || get('clients', x.clientId)?.name || get('vendors', x.vendorId)?.name].filter(Boolean).join(', ') : x.name || x.label || x.title || '';
const why = (col, x) => {
  const used = (cols, key) => cols.some(c => all(c).some(d => d[key] === x.id));
  if (col === 'clients' && used(['quotes', 'invoices', 'payments', 'credits'], 'clientId')) return 'This client has quotations, invoices or payments. Archive the client instead, so that those records stay complete.';
  if (col === 'vendors' && used(['purchases', 'vpays'], 'vendorId')) return 'This vendor has bills or payments. Archive the vendor instead, so that those records stay complete.';
  if (col === 'quotes' && x.status !== 'draft') return x.rev > 0 || x.next || x.status === 'revised' ? 'This quotation has more than one version. Mark it as rejected instead.' : !['final', 'accepted', 'rejected'].includes(x.status) ? 'An invoice was made from this quotation, so it must stay in the records.' : '';
  if (['invoices', 'purchases'].includes(col) && x.status !== 'draft') return 'A finalised document is never deleted. Cancel it instead, so that its number stays in the records.';
  if (col === 'expenses' && x.status !== 'final') return 'A cancelled expense stays in the records.';
  if (col === 'members' && x.id === S.uid) return 'You cannot delete your own account.';
  if (col === 'staff' && (used(['spays', 'sslips'], 'staffId'))) return 'This person has salary or payments. Use "Mark as left" instead, so that those records stay complete.';
  if (col === 'swork' && all('spays').some(p => p.status === 'final' && p.workId === x.id)) return 'A payment was made for this work. Delete the payment first.';
  return '';
};
export const restore = async (col, id) => { const x = get(col, id); if (PAYDEL[col]) { await PAYDEL[col].restore(id); toast(`${nameOf(col, x)} restored.`); return; } await put(col, { ...x, gone: '', goneBy: '', goneWhy: '', ...(x.status === 'deleted' ? { status: ['quotes', 'invoices', 'purchases'].includes(col) ? 'draft' : 'final' } : {}) }, 'Restored', nameOf(col, x)); toast(`${nameOf(col, x)} restored.${col === 'members' ? ' To let this person sign in again, open Users and give access.' : ''}`); };
A.del = async el => {
  const [col, id] = el.dataset.id.split(':'), x = get(col, id), stop = why(col, x), name = nameOf(col, x);
  if (stop) { await ask({ title: 'This cannot be deleted', text: stop, ok: 'OK', cancel: false }); return; }
  const r = await ask({ title: 'Delete this record?', text: h`<p><b>${KIND[col][0]}: ${name}</b></p><p>${col === 'members' ? 'The access of this person ends at once. ' : ''}${PAYDEL[col] && x.status !== 'cancelled' ? PAYDEL[col].note + ' ' : ''}It moves to Deleted items with your name and the time, and can be restored from there.</p>`, ok: 'Delete', danger: true, fields: [{ k: 'why', l: 'Reason (optional)', w: 2, max: 200 }] }); if (!r) return;
  if (PAYDEL[col]) { await PAYDEL[col].del(id, r.why); if (location.hash.includes(id)) await go(PAYDEL[col].page || '#/home'); toast(`${name} deleted.`, { undo: () => restore(col, id) }); return; }
  await put(col, { ...x, gone: Date.now(), goneBy: S.me.name, goneWhy: r.why, ...(x.status === 'draft' ? { status: 'deleted' } : {}), ...(col === 'members' ? { active: false } : {}) }, 'Deleted', name + (r.why ? ': ' + r.why : ''));
  if (x.status === 'draft') ls.set(`draft-${col}-${id}`, null); if (location.hash.includes(id)) await go({ clients: '#/clients', vendors: '#/vendors', quotes: '#/quotes', invoices: '#/invoices', purchases: '#/purchases', expenses: '#/expenses', staff: '#/staff' }[col] || '#/home');
  toast(`${name} deleted.`, { undo: () => restore(col, id) });
};
export const canEditPay = area => (area ? can(area, 2) : isOwner()) && may('cancel');
export const delBtn = (col, id) => canDel(col) ? btn('Delete', 'del', { icon: 'trash-2', id: col + ':' + id }) : '';
export const delItem = col => canDel(col) ? [['del', 'Delete', 'trash-2', 'Moves to Deleted items and can be restored']] : [];
// One button for the less used actions of a record.
A.recMore = async el => {
  const [col, id] = el.dataset.id.split(':'), x = get(col, id), ed = can(KIND[col][1], 2), it = { dataset: { id: el.dataset.id } };
  const m = await menu(nameOf(col, x), [...(ed && col !== 'expenses' ? [['arch', x.arch ? 'Unarchive' : 'Archive', x.arch ? 'archive-restore' : 'archive', x.arch ? '' : 'Hidden from new documents. Old documents do not change.']] : []), ...(ed && col === 'expenses' && x.status === 'final' && may('cancel') ? [['cancel', 'Cancel expense', 'ban', 'Stays in the records, marked as cancelled']] : []), ...(may('audit') ? [['hist', 'History', 'history']] : []), ...delItem(col)]);
  if (m === 'arch') return A.archive(it); if (m === 'hist') return A.history(it); if (m === 'cancel') return A.cancelExp({ dataset: { id } }); if (m === 'del') return A.del(it);
};
export const moreBtn = (col, id) => can(KIND[col][1], 2) || may('audit') || canDel(col) ? btn('More', 'recMore', { icon: 'ellipsis', id: col + ':' + id }) : '';
export { h, $, $$, icon, btn, pill, sheet, formSheet, field, pick, toast, A, ask, empty, run, stateOpts, stateName, rs, fdate, today, uid };
