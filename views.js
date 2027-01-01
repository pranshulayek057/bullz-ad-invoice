// Optional features, periods (last 3 days, this month ...) and the graphs that every section can use.
import { h, $, $$, raw, icon, sheet } from './ui.js';
import { ls, ping } from './store.js';
import { today, addDays, addMonths, monthEnd, fyStart, monthLabel, fdate, daysBetween } from './core.js';
import { rz, short, nice, donut } from './insight.js';

// ---------- features that each person can switch on or off on this device ----------
export const OPTS = [
  ['find', 'Search everything', 'One search for clients, documents, payments and expenses. Ctrl+K on a PC.', 'search'],
  ['bell', 'Reminders (bell)', 'Payments due, overdue invoices, quotations without a reply and staff waiting.', 'bell'],
  ['period', 'Period and sorting in lists', 'Today, last 3, 5, 7, 15 or 30 days, this month, or your own dates.', 'calendar-days'],
  ['dash', 'Dashboard in every section', 'A Dashboard button beside the list: cards, bar graph, line graph, pie chart or table.', 'chart-column'],
  ['month', 'Month dashboards', 'Daily bars, running total, budgets, forecast, insights and the entries of a month.', 'chart-both'],
  ['split', 'Split payments', 'One payment in parts, for example some cash and some UPI.', 'split'],
  ['ask', 'Payment requests', 'Ask a client for a payment with a date, and send it as a picture or PDF.', 'message-circle'],
  ['bulk', 'Select several invoices', 'Share, print, download or mark as paid together.', 'list-checks'],
  ['recur', 'Monthly invoices', 'A draft is made by itself on the chosen day. You check it and send it.', 'repeat'],
  ['proof', 'Proof photos on invoices', 'Photos of the billboard or advertisement, also as the last page of the PDF.', 'image'],
  ['export', 'Export for the accountant', 'Sales, purchases and GST of a month as Excel, Word or PDF.', 'file-down'],
  ['plus', 'Quick-add button', 'The round plus button on phones.', 'plus'],
  ['cards', 'Card lists on phones', 'Each record as its own card, with the client first.', 'layout-list'],
  ['skel', 'Loading placeholders', 'Grey shapes instead of an empty page while records load.', 'loader'],
  ['art', 'Pictures on empty pages', 'A small drawing and a first step when a list is empty.', 'palette'],
  ['wish', 'Full-screen festival wish', 'Shown once for each festival on this device.', 'sparkles']
];
export const opt = k => ls.get('opts')?.[k] !== false;
export const setOpt = (k, on) => { ls.set('opts', { ...ls.get('opts'), [k]: on }); applyOpts(); ping(); };
export const applyOpts = () => { const d = document.documentElement.dataset; for (const k of ['cards', 'plus', 'art']) d['o' + k] = opt(k) ? 'on' : 'off'; };

// ---------- periods ----------
export const PERIODS = [['', 'All dates'], ['0', 'Today'], ['1', 'Yesterday'], ['3', 'Last 3 days'], ['5', 'Last 5 days'], ['7', 'Last 7 days'], ['15', 'Last 15 days'], ['30', 'Last 30 days'], ['m', 'This month'], ['l', 'Last month'], ['fy', 'This financial year'], ['x', 'Choose dates']];
export const perRange = (p, a, b) => {
  const t = today(), m0 = t.slice(0, 8) + '01'; if (!p) return null; if (p === '0') return [t, t]; if (p === '1') return [addDays(t, -1), addDays(t, -1)];
  if (p === 'm') return [m0, monthEnd(t)]; if (p === 'l') { const s = addMonths(m0, -1); return [s, monthEnd(s)]; } if (p === 'fy') { const f = fyStart(t); return [f, addDays(addMonths(f, 12), -1)]; }
  if (p === 'x') return [a || '0000', b || '9999']; return [addDays(t, 1 - p), t];
};
export const inPer = (r, d) => !r || (!!d && d >= r[0] && d <= r[1]);
const optList = (list, now) => list.map(([k, l]) => h`<option value="${k}" ${String(k) === String(now) ? raw('selected') : ''}>${l}</option>`);
export const dropBox = (name, list, now, label) => h`<label class="drop"><select data-drop="${name}" aria-label="${label}">${optList(list, now)}</select></label>`;
export const perBox = (m, list = PERIODS) => h`${dropBox('p', list, m.p || '', 'Period')}${m.p === 'x' ? h`<span class="dates"><input type="date" data-drop="from" value="${m.from || ''}" aria-label="From date"><i>to</i><input type="date" data-drop="to" value="${m.to || ''}" aria-label="To date"></span>` : ''}`;
export const SORTS = [['new', 'Newest first'], ['old', 'Oldest first'], ['hi', 'Highest amount'], ['lo', 'Lowest amount']];
export const sorted = (l, how, o) => how === 'old' ? [...l].reverse() : how === 'hi' || how === 'lo' ? [...l].sort((a, b) => (how === 'hi' ? 1 : -1) * ((o.amt(b) || 0) - (o.amt(a) || 0))) : l;

// A card with its own period drop-down, for lists inside other pages (client, vendor, staff).
const pc = {};
document.addEventListener('change', e => { const n = e.target.closest?.('[data-pc]'); if (!n) return; pc[n.dataset.pc] = n.value; ping(); setTimeout(() => $(`[data-pc="${n.dataset.pc}"]`)?.focus({ preventScroll: true }), 30); });
const SHORT = PERIODS.filter(x => x[0] !== 'x');
export const perCard = (title, key, list, o) => {
  const p = pc[key] || '', r = perRange(p), l = list.filter(x => inPer(r, o.date(x))), t = o.amt ? l.reduce((n, x) => n + (o.amt(x) || 0), 0) : 0;
  return h`<section class="card"><header><h2>${title}</h2>${list.length > 2 && opt('period') ? h`<label class="drop sm"><select data-pc="${key}" aria-label="Period for ${title}">${optList(SHORT, p)}</select></label>` : ''}</header>${l.length ? h`${p ? h`<p class="lsum"><b>${l.length}</b> ${l.length === 1 ? 'entry' : 'entries'}${o.amt ? h` · <b>${rz(t)}</b>` : ''}</p>` : ''}<div class="list flat">${l.slice(0, o.max || 30).map(o.row)}</div>` : h`<p class="none">${list.length ? 'Nothing in this period.' : o.none}</p>`}</section>`;
};

// ---------- graphs ----------
export const TYPES = [['cards', 'Cards'], ['bar', 'Bar graph'], ['line', 'Line graph'], ['pie', 'Pie chart'], ['table', 'Table']];
const COL = ['c1', 'c2', 'c3', 'c4', 'c5'], SORTG = [['hi', 'Highest first'], ['lo', 'Lowest first'], ['n', 'Most entries'], ['az', 'A to Z']];
const dd = d => fdate(d).replace(/ \d{4}$/, '');
// Groups a list. by: [key, label, x => name]. day and month are always offered.
const grouped = (list, f, o, parts) => { const m = new Map(); for (const x of list) for (const [n, v] of parts ? parts(x) : [[f(x), o.amt(x)]]) { const k = n || 'Other'; if (!m.has(k)) m.set(k, { k, name: k, v: 0, l: [] }); const g = m.get(k); g.v += v || 0; if (g.l.at(-1) !== x) g.l.push(x); } return [...m.values()]; };
const timeline = (list, o, r) => {
  const ds = list.map(o.date).filter(Boolean).sort(); if (!ds.length) return { pts: [], month: false }; const t = today(); let a = r && r[0] > '1' ? r[0] : ds[0], b = r && r[1] < '9' ? r[1] : ds.at(-1); if (b > t && ds.at(-1) <= t) b = t; if (a > b) a = b;
  const month = daysBetween(a, b) > 62, pts = [], sum = {}; for (const x of list) { const d = o.date(x); if (d) { const k = month ? d.slice(0, 7) : d; (sum[k] ||= { v: 0, l: [] }).v += o.amt(x) || 0; sum[k].l.push(x); } }
  for (let d = month ? a.slice(0, 7) + '-01' : a, i = 0; d <= b && i < 400; d = month ? addMonths(d, 1) : addDays(d, 1), i++) { const k = month ? d.slice(0, 7) : d; pts.push({ k, name: month ? monthLabel(d) : dd(d), v: sum[k]?.v || 0, l: sum[k]?.l || [] }); }
  return { pts, month };
};
const pctOf = (v, t) => t > 0 && v > 0 ? Math.round(v / t * 100) : 0, count = n => `${n} ${n === 1 ? 'entry' : 'entries'}`;
const bars = pts => {
  const hi = Math.max(0, ...pts.map(p => p.v)); if (!hi) return h`<p class="none">There is no amount to draw in this period.</p>`; const ax = nice(hi), many = pts.length > 14;
  return h`<div class="vb ${many ? 'many' : ''}"><div class="vg" aria-hidden="true">${[...Array(Math.round(ax.top / ax.step) + 1)].map((_, i) => h`<span style="bottom:${(i * ax.step / ax.top * 100).toFixed(1)}%"><i>${short(i * ax.step)}</i></span>`)}</div><div class="vs"><div class="vc" style="--n:${pts.length}">${pts.map((p, i) => h`<button type="button" class="vi" data-g="${i}" style="--i:${Math.min(i, 20)}" aria-label="${p.name}: ${rz(p.v)}" title="${p.name}: ${rz(p.v)}"><em>${p.v > 0 && !many ? short(p.v) : ''}</em><i style="height:${Math.max(0, p.v / ax.top * 100).toFixed(1)}%"></i><small>${many && i % Math.ceil(pts.length / 10) ? '' : p.name}</small></button>`)}</div></div></div>`;
};
const line = pts => {
  const hi = Math.max(0, ...pts.map(p => p.v)); if (!hi) return h`<p class="none">There is no amount to draw in this period.</p>`; if (pts.length < 2) return bars(pts); const ax = nice(hi), n = pts.length, X = i => (i * 100 / (n - 1)).toFixed(2), Y = v => (100 - Math.max(0, v) / ax.top * 100).toFixed(2);
  let d = `M${X(0)} ${Y(pts[0].v)}`; for (let i = 1; i < n; i++) { const m = ((+X(i - 1) + +X(i)) / 2).toFixed(2); d += `C${m} ${Y(pts[i - 1].v)} ${m} ${Y(pts[i].v)} ${X(i)} ${Y(pts[i].v)}`; }
  const lab = Math.max(1, Math.ceil(n / (innerWidth < 600 ? 4 : 6)));
  return h`<div class="lg2"><div class="vg" aria-hidden="true">${[...Array(Math.round(ax.top / ax.step) + 1)].map((_, i) => h`<span style="bottom:${(i * ax.step / ax.top * 100).toFixed(1)}%"><i>${short(i * ax.step)}</i></span>`)}</div><div class="lb2">${raw(`<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="fl" d="${d}L100 100L0 100Z"/><path class="ln" d="${d}" vector-effect="non-scaling-stroke"/></svg>`)}<div class="lh">${pts.map((p, i) => h`<button type="button" data-g="${i}" style="left:${X(i)}%;--y:${Y(p.v)}%" aria-label="${p.name}: ${rz(p.v)}"><i></i><span class="tp ${i > n * .7 ? 'r' : i < n * .3 ? 'l' : ''}"><b>${rz(p.v)}</b>${p.name}</span></button>`)}</div></div><div class="lx" aria-hidden="true">${pts.map((p, i) => i % lab === 0 && i <= n - 1 - lab * .75 || i === n - 1 ? h`<small style="left:${X(i)}%" class="${i === 0 ? 'l' : i === n - 1 ? 'r' : ''}">${p.name}</small>` : '')}</div></div>`;
};
const fold = (g, n) => { if (g.length <= n) return g; const a = g.slice(0, n - 1), b = g.slice(n - 1); return [...a, { k: '', name: `Other (${b.length})`, v: b.reduce((s, x) => s + x.v, 0), l: b.flatMap(x => x.l) }]; };
/* Draws a dashboard in host.
   o: { key, items(), by: [[key,label,x=>name]], amt(x), date(x), row(x), period: start period, head: title, fixed: no period box, note } */
export const dataView = (host, o) => {
  const save = 'view-' + o.key, m = { by: o.by[0][0], type: 'cards', sort: 'hi', p: o.period ?? 'm', ...ls.get(save) }; if (!o.by.some(b => b[0] === m.by) && !['day', 'month'].includes(m.by)) m.by = o.by[0][0]; let now = [];
  const draw = () => {
    const r = o.fixed ? o.fixed() : perRange(m.p, m.from, m.to), list = o.items().filter(x => inPer(r, o.date(x))), tot = list.reduce((n, x) => n + (o.amt(x) || 0), 0), time = m.type === 'line' || m.by === 'day' || m.by === 'month';
    let g; if (time) { if (m.by === 'month' && m.type !== 'line') g = grouped(list, x => (o.date(x) || '').slice(0, 7), o).sort((a, b) => a.k.localeCompare(b.k)).map(x => ({ ...x, name: x.k === 'Other' ? x.k : monthLabel(x.k + '-01') })); else g = timeline(list, o, r).pts; if (m.type !== 'line' && m.type !== 'bar') g = g.filter(x => x.l.length).reverse(); }
    else { const B = o.by.find(b => b[0] === m.by); g = grouped(list, B[2], o, B[3]); g.sort(m.sort === 'az' ? (a, b) => a.name.localeCompare(b.name) : m.sort === 'n' ? (a, b) => b.l.length - a.l.length : m.sort === 'lo' ? (a, b) => a.v - b.v : (a, b) => b.v - a.v); }
    now = m.type === 'bar' && !time ? fold(g, 12) : m.type === 'pie' ? fold([...g].filter(x => x.v > 0).sort((a, b) => b.v - a.v), 6) : g; const top = Math.max(1, ...now.map(x => x.v)), few = now.slice(0, m.all ? 1e4 : 24);
    const body = !list.length ? h`<p class="none">${o.items().length ? 'Nothing in this period. Choose a longer one above.' : o.none || 'Nothing recorded yet.'}</p>` : m.type === 'bar' ? bars(now) : m.type === 'line' ? line(now)
      : m.type === 'pie' ? now.length ? h`<div class="dn big3">${donut(now.map((x, i) => [x.v, COL[i] || 'mu']), short(tot), count(list.length), now.map(x => `${x.name} ${pctOf(x.v, tot)} percent`).join(', '))}<div class="keys2">${now.map((x, i) => h`<button type="button" class="ky" data-g="${i}"><i class="${COL[i] || 'mu'}"></i><span>${x.name}</span><b>${rz(x.v)}</b><small>${pctOf(x.v, tot)}%</small></button>`)}</div></div>` : h`<p class="none">There is no amount to draw in this period.</p>`
      : m.type === 'table' ? h`<div class="tw"><table class="gt"><thead><tr><th>${time ? (m.by === 'month' ? 'Month' : 'Day') : o.by.find(b => b[0] === m.by)[1]}</th><th class="n">Entries</th><th class="n">Amount</th><th class="n">Share</th></tr></thead><tbody>${few.map((x, i) => h`<tr data-g="${i}" tabindex="0"><td>${x.name}</td><td class="n">${x.l.length}</td><td class="n">${rz(x.v)}</td><td class="n">${pctOf(x.v, tot)}%</td></tr>`)}</tbody><tfoot><tr><td>Total</td><td class="n">${list.length}</td><td class="n">${rz(tot)}</td><td></td></tr></tfoot></table></div>`
      : h`<div class="gcs">${few.map((x, i) => h`<button type="button" class="gc" data-g="${i}" style="--k:var(--${time ? 'c2' : COL[i % 5]});--i:${Math.min(i, 12)}"><small>${x.name}</small><b>${rz(x.v)}</b><em><i style="width:${Math.max(2, x.v / top * 100).toFixed(0)}%"></i></em><span>${pctOf(x.v, tot)}%, ${count(x.l.length)}</span></button>`)}</div>`;
    host.innerHTML = h`<div class="gtools">${o.fixed ? '' : perBox(m)}${dropBox('by', [...o.by.map(b => [b[0], b[1]]), ['day', 'By day'], ['month', 'By month']], m.by, 'Group by')}${dropBox('type', TYPES, m.type, 'Show as')}${time || m.type === 'pie' ? '' : dropBox('sort', SORTG, m.sort, 'Sort')}</div>${list.length ? h`<p class="lsum"><b>${rz(tot)}</b> in ${count(list.length)}${o.note ? h`<small> ${o.note}</small>` : ''}</p>` : ''}<div class="gbody t-${m.type}">${body}</div>${few.length < now.length && ['cards', 'table'].includes(m.type) ? h`<button type="button" class="lnk" data-all>Show all ${now.length}</button>` : ''}`.s;
  };
  host.onchange = e => { const n = e.target.closest('[data-drop]'); if (!n) return; e.stopPropagation(); m[n.dataset.drop] = n.value; m.all = 0; const { all, ...keep } = m; ls.set(save, keep); draw(); $(`[data-drop="${n.dataset.drop}"]`, host)?.focus({ preventScroll: true }); };
  const open = e => { if (e.target.closest('[data-all]')) { m.all = 1; return draw(); } const b = e.target.closest('[data-g]'); if (!b) return; const g = now[+b.dataset.g]; if (!g || !g.l.length) return; e.stopPropagation(); entries(g.name, g.l, o); };
  host.onclick = open; host.onkeydown = e => { if (e.key === 'Enter' && e.target.matches('tr[data-g]')) open(e); };
  draw(); return draw;
};
// The entries behind one bar, slice, card or line of a table.
export const entries = (title, l, o) => {
  const t = l.reduce((n, x) => n + (o.amt(x) || 0), 0), s = [...l].sort((a, b) => (o.date(b) || '').localeCompare(o.date(a) || ''));
  const w = sheet({ title, size: 'tall', body: h`<p class="lsum"><b>${rz(t)}</b> in ${count(l.length)}</p><div class="list flat">${s.slice(0, 200).map(o.row)}</div>${s.length > 200 ? h`<p class="hint">The latest 200 are shown.</p>` : ''}` });
  w.el.addEventListener('click', e => { if (e.target.closest('a[href^="#"]')) w.close(); }); return w;
};
// Drawings for empty pages.
const ART = {
  doc: '<rect x="34" y="18" width="62" height="80" rx="9" class="p"/><path d="M46 40h38M46 53h38M46 66h24" class="l"/><circle cx="92" cy="86" r="17" class="a"/><path d="M92 78v16M84 86h16" class="w"/>',
  money: '<rect x="20" y="34" width="84" height="54" rx="11" class="p"/><path d="M20 50h84" class="l"/><circle cx="88" cy="80" r="18" class="a"/><path d="M82 72h13M82 78h13M84 72c9 0 9 11 0 11l8 8" class="w"/>',
  people: '<circle cx="50" cy="44" r="16" class="p"/><path d="M22 92c2-20 14-28 28-28s26 8 28 28" class="p"/><circle cx="90" cy="78" r="18" class="a"/><path d="M90 69v18M81 78h18" class="w"/>',
  box: '<path d="M24 46 62 28l38 18-38 18z" class="p"/><path d="M24 46v32l38 18 38-18V46M62 64v32" class="l"/><circle cx="96" cy="84" r="17" class="a"/><path d="M96 76v16M88 84h16" class="w"/>',
  bin: '<path d="M38 42h48l-5 54H43z" class="p"/><path d="M32 42h60M52 42v-9h20v9M54 56l2 28M70 56l-2 28" class="l"/><circle cx="92" cy="40" r="14" class="a"/><path d="m86 40 5 5 8-9" class="w"/>'
};
const KIND = { quotes: 'doc', invoices: 'doc', credits: 'doc', payments: 'money', expenses: 'money', clients: 'people', vendors: 'people', staff: 'people', purchases: 'box', services: 'box', screens: 'box', deleted: 'bin' };
export const art = key => raw(`<svg class="art" viewBox="0 0 124 116" aria-hidden="true"><ellipse cx="62" cy="106" rx="42" ry="5" class="s"/>${ART[KIND[key]] || ART.doc}</svg>`);
