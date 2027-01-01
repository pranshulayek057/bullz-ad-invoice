// Staff section, for the owner only: attendance, work, salary, payments and receipts.
import { h, $, $$, icon, btn, pill, sheet, formSheet, field, pick, toast, A, ask, run, go, head, facts, card, table, row, slideRow, listPage, histBtn, delBtn, delItem, rs, fdate, today, uid, byName, byNew, needReason, payFields, payValues, PAYDEL, perCard } from './common.js';
import { menu, download } from './ui.js';
import { all, live, get, put, tx, ls, Note, S, loadFile, settings } from './store.js';
import { monthDash } from './month.js';
import { opt } from './views.js';
import { ATT, monthCount, salaryFor, slipNet, SLIP_ADD, SLIP_LESS, monthName, weekday, addDays, addMonths, inr, words, phoneDigits, csv, toPaise, paiseIn, ROLES, clone } from './core.js';
import { staffPdf } from './pdf.js';
import * as O from './ops.js';
import { setDocOpt, drawMark } from './stamp.js';
const coSnap = () => O.coSnap();
import { strip, hbars, rz } from './insight.js';

const PAY = { month: 'Month', day: 'Day', work: 'Each work' }, KIND = { salary: 'Salary', work: 'Work', advance: 'Advance', other: 'Bonus or other' };
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const TONE = { P: 'good', H: 'warn', L: 'info', A: 'bad', O: '' };
const sum = (a, f) => a.reduce((n, x) => n + (f(x) || 0), 0), thisMonth = () => today().slice(0, 7), okMonth = m => /^\d{4}-(0[1-9]|1[0-2])$/.test(m || '') ? m : thisMonth();
const shift = (m, n) => addMonths(m + '-01', n).slice(0, 7);
const slipId = (id, m) => id + '_' + m;
const slipOf = id => { const s = get('sslips', id); return s && !s.gone ? s : null; };
const pays = id => all('spays').filter(p => p.staffId === id && p.status === 'final'), works = id => all('swork').filter(w => w.staffId === id);
// Earned: salary slips and finished work. Paid: everything except bonus and other payments, which are separate.
export const account = id => { const earned = sum(all('sslips').filter(s => s.staffId === id), s => s.net) + sum(works(id).filter(w => w.doneOn), w => w.pay), paid = sum(pays(id).filter(p => p.kind !== 'other'), p => p.amount); return { earned, paid, bal: earned - paid }; };
const workPaid = w => sum(all('spays').filter(p => p.status === 'final' && p.workId === w.id), p => p.amount);
const rateText = p => p.payType === 'work' ? 'Paid for each work' : p.rate ? `${rs(p.rate)} a ${p.payType === 'day' ? 'day' : 'month'}` : '';
const balPill = b => b > 0 ? pill('To pay ' + rs(b), 'warn') : b < 0 ? pill('Advance ' + rs(-b), 'info') : '';

// ---------- attendance ----------
// Taps are kept here first and saved together a moment later, so that quick taps never overwrite each other.
const wait = {}, timers = {};
const marks = d => wait[d] || get('sattend', d)?.m || {};
const flush = async d => { clearTimeout(timers[d]); delete timers[d]; const m = wait[d]; if (!m) return; try { await put('sattend', { id: d, date: d, m: { ...m } }, false); } finally { if (wait[d] === m) delete wait[d]; draw?.(); } };
const mark = (d, change) => { wait[d] = { ...marks(d), ...change }; for (const k in wait[d]) if (!wait[d][k]) delete wait[d][k]; draw?.(); clearTimeout(timers[d]); timers[d] = setTimeout(() => run(null, () => flush(d)), 380); };
addEventListener('pagehide', () => Object.keys(wait).forEach(d => flush(d).catch(() => { }))); document.addEventListener('visibilitychange', () => { if (document.hidden) Object.keys(timers).forEach(d => run(null, () => flush(d))); });
let draw = null;
const worksOn = (p, d) => (!p.joined || d >= p.joined) && (!p.left || d <= p.left) && !p.arch;
const markOf = p => d => marks(d)[p.id], isOff = (p, d) => p.off !== '' && p.off != null && weekday(d) === +p.off;
export const attendPage = (root, { q }) => {
  let d = /^\d{4}-\d\d-\d\d$/.test(q.get('d') || '') && q.get('d') <= today() ? q.get('d') : today();
  const show = () => {
    if (!root.isConnected) return; const list = all('staff').filter(p => worksOn(p, d)).sort(byName), m = marks(d), need = p => p.payType !== 'work' && !m[p.id] && !isOff(p, d), blank = list.filter(need), key = document.activeElement?.dataset?.k;
    root.innerHTML = h`${head('Attendance', '', { back: '#/staff' })}<div class="daybar"><button type="button" class="ib" data-d="-1" aria-label="Previous day">${icon('chevron-left')}</button><label><span>${DAYS[weekday(d)]}</span><input type="date" value="${d}" max="${today()}" aria-label="Date"></label><button type="button" class="ib" data-d="1" aria-label="Next day" ${d >= today() ? h`disabled` : ''}>${icon('chevron-right')}</button><span class="sp"></span>${list.length ? h`<button type="button" class="btn ${blank.length ? 'main' : ''}" data-all ${blank.length ? '' : h`disabled`}>${icon('check')}<span>${blank.length ? `Mark ${blank.length === list.length ? 'everyone' : 'the rest'} present` : 'All marked'}</span></button>` : ''}</div>
      ${list.length ? h`<div class="list">${list.map(p => { const v = m[p.id] || (isOff(p, d) ? 'O' : ''); return h`<div class="row att"><span class="rm"><a href="#/staff/${p.id}"><b>${p.name}</b></a><small>${p.job || ''}</small></span><span class="seg" role="group" aria-label="${p.name}">${Object.entries(ATT).map(([k, l]) => h`<button type="button" class="${TONE[k] || 'off'}" data-k="${p.id}:${k}" aria-pressed="${String(v === k)}" title="${l}" aria-label="${l}">${k}</button>`)}</span></div>`; })}</div><p class="hint keys">${Object.entries(ATT).map(([k, l]) => h`<span><b>${k}</b> ${l}</span>`)}</p><p class="hint">Each tap is saved by itself. Tap the same letter again to clear it.</p>` : h`<div class="empty"><h3>No staff on this day</h3><p>Add your staff first, with the date they joined.</p>${btn('Add staff', 'staffNew', { kind: 'main', icon: 'plus' })}</div>`}`.s;
    if (key) $(`[data-k="${key}"]`, root)?.focus({ preventScroll: true });
  };
  root.onclick = e => { const s = e.target.closest('[data-d]'), k = e.target.closest('[data-k]'); if (s) { const n = addDays(d, +s.dataset.d); if (n <= today()) { d = n; show(); } } if (k) { const [id, v] = k.dataset.k.split(':'); mark(d, { [id]: marks(d)[id] === v ? '' : v }); } if (e.target.closest('[data-all]')) { const m = marks(d); mark(d, Object.fromEntries(all('staff').filter(p => worksOn(p, d) && p.payType !== 'work' && !m[p.id] && !isOff(p, d)).map(p => [p.id, 'P']))); } };
  root.onchange = e => { if (e.target.type === 'date' && e.target.value) { d = e.target.value > today() ? today() : e.target.value; show(); } };
  draw = show; show(); return show;
};

// ---------- list ----------
const staffTop = () => {
  if (!all('staff').length) return ''; const t = today(), st = all('staff').filter(p => worksOn(p, t)), m = marks(t), ac = all('staff').map(p => [p.name, account(p.id).bal, '#/staff/' + p.id]), on = st.filter(p => 'PH'.includes(m[p.id] || '-')).length, un = st.filter(p => p.payType !== 'work' && !m[p.id] && !isOff(p, t)).length, owe = ac.filter(a => a[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 3), adv = sum(ac, a => Math.max(0, -a[1]));
  return strip([{ l: 'Present today', v: `${on} of ${st.length}`, s: un ? `${un} not marked` : 'All marked', href: '#/staff/attendance' }, { l: 'To pay', v: rz(sum(ac, a => Math.max(0, a[1]))), s: adv ? `Advance with staff ${rz(adv)}` : 'Salary and work', chip: 'pay' }, { l: 'Paid this month', v: rz(sum(all('spays').filter(p => p.status === 'final' && p.date.startsWith(t.slice(0, 7))), p => p.amount)), s: 'See the month summary', href: '#/staff/month' }, owe.length ? { l: 'To pay, by person', wide: true, viz: hbars(owe, 'k5') } : null]);
};
export const staffPage = root => {
  const f = listPage(root, {
    key: 'staff', title: 'Staff', sub: 'Only owners can see this section.', ph: 'Search by name, designation or phone', items: () => all('staff').sort(byName), find: p => [p.name, p.job, p.phone].join(' '),
    actions: h`${btn('Attendance', 'goAttend', { kind: 'main', icon: 'calendar-check' })}${btn('Pay staff', 'staffPay', { icon: 'hand-coins' })}${btn('Add staff', 'staffNew', { icon: 'user-plus' })}`, chips: [['on', 'Working', p => !p.arch], ['pay', 'To pay', p => account(p.id).bal > 0], ['arch', 'Left', p => p.arch]],
    top: staffTop, none: ['No staff added yet', 'Add a person to keep attendance, work, salary and payments. This is separate from Users, which gives access to the app.', btn('Add staff', 'staffNew', { kind: 'main', icon: 'user-plus' })],
    dash: [['who', 'By person', p => p.person?.name]], month: 'staff',
    row: p => { const m = marks(today())[p.id] || (isOff(p, today()) ? 'O' : ''); return slideRow(h`<a class="row" href="#/staff/${p.id}"><span class="ric av">${(p.name || '?')[0].toUpperCase()}</span><span class="rm"><b>${p.name}</b><small>${[p.job, rateText(p)].filter(Boolean).join(' · ')}</small></span><span class="r">${p.arch ? pill('Left', 'grey') : m ? pill(ATT[m], TONE[m]) : ''}${balPill(account(p.id).bal)}</span></a>`, [p.phone && ['Call', '', '', 'phone', '', 'tel:' + p.phone.replace(/[^+\d]/g, '')], ['Pay', 'staffPay', p.id, 'hand-coins', 'go']]); }
  });
  draw = f; return f;
};
// Short summary for the owner's Home page.
export const staffToday = () => { const t = today(), st = all('staff').filter(p => worksOn(p, t)), m = marks(t); return st.length ? { total: st.length, present: st.filter(p => 'PH'.includes(m[p.id] || '-')).length, blank: st.filter(p => p.payType !== 'work' && !m[p.id] && !isOff(p, t)).length, due: sum(all('staff'), p => Math.max(0, account(p.id).bal)) } : null; };
A.goAttend = () => go('#/staff/attendance');
const SF = p => [{ k: 'name', l: 'Name', req: true, max: 80 }, { k: 'job', l: 'Designation', max: 60 }, { k: 'phone', l: 'Phone (for WhatsApp)', t: 'tel', max: 18 }, { k: 'email', l: 'Email', t: 'email', max: 120 }, { k: 'joined', l: 'Joined on', t: 'date', req: true, v: today() }, ...(p ? [{ k: 'left', l: 'Last working day', t: 'date', hint: 'Fill this only when the person leaves', check: (v, r) => r.joined && v < r.joined ? 'This is before the joining date.' : '' }] : []), { k: 'off', l: 'Weekly day off', t: 'select', blank: 'None', o: DAYS.map((d, i) => [i, d]) }, { k: 'payType', l: 'Paid by', t: 'select', blank: false, o: Object.entries(PAY) }, { k: 'rate', l: 'Salary or daily wage', t: 'money' }, { k: 'basis', l: 'Cut for one day of absence', t: 'select', blank: false, o: [['cal', 'Salary ÷ days in that month'], ['30', 'Salary ÷ 30'], ['26', 'Salary ÷ 26'], ['none', 'No automatic cut']], hint: 'You can change the amount before saving any salary' }, { k: 'notes', l: 'Private notes', t: 'area', rows: 2, max: 500 }];
export const staffForm = p => new Promise(res => {
  let id = null; const F = SF(p);
  formSheet({
    title: p ? 'Edit staff' : 'Add staff', values: p || { payType: 'month', basis: 'cal' }, fields: F, onClose: () => res(id),
    ready: f => { const t = f.elements.payType, up = () => { $('[data-f=rate]', f).hidden = t.value === 'work'; $('[data-f=basis]', f).hidden = t.value !== 'month'; $('[data-f=rate] label', f).textContent = t.value === 'day' ? 'Daily wage *' : 'Monthly salary *'; }; t.onchange = up; up(); },
    onSave: async v => { if (v.payType !== 'work' && !v.rate) { toast('Please enter the salary or daily wage.', { tone: 'bad' }); return false; } if (v.payType === 'work') v.rate = null; id = p?.id || uid(); await put('staff', { ...p, ...v, id }); toast(`${v.name} saved.`); }
  });
});
A.staffNew = async () => { const id = await staffForm(); if (id) await go('#/staff/' + id); };
A.staffEdit = el => { staffForm(get('staff', el.dataset.id)); };

// ---------- one person ----------
const calendar = (p, c) => h`<div class="cal" role="grid" aria-label="Attendance">${DAYS.map(d => h`<i>${d[0]}</i>`)}${[...Array(weekday(c.list[0][0]))].map(() => h`<span></span>`)}${c.list.map(([d, m]) => h`<button type="button" class="${m === '-' ? 'no' : m ? TONE[m] || 'off' : ''}" data-day="${d}" ${m === '-' || d > today() ? h`disabled` : ''} aria-label="${fdate(d)}${m && m !== '-' ? ', ' + ATT[m] : ''}"><small>${+d.slice(8)}</small><b>${m === '-' ? '' : m}</b></button>`)}</div>`;
export const personPage = (root, { id, q }) => {
  let m = okMonth(q.get('m'));
  const show = () => {
    if (!root.isConnected) return; const p = get('staff', id); if (!p || p.gone) { root.innerHTML = h`${head('Not found', '', { back: '#/staff' })}<p class="none">This person is not in the staff list.</p>`.s; return; }
    const c = monthCount(p, m, markOf(p)), sg = salaryFor(p, c), slip = slipOf(slipId(id, m)), ac = account(id), w = works(id).sort((a, b) => !!a.doneOn - !!b.doneOn || (b.date || '').localeCompare(a.date || '')), ps = all('spays').filter(x => x.staffId === id).sort(byNew), u = p.email && all('members').find(x => x.email === p.email.toLowerCase());
    root.innerHTML = h`${head(p.name, h`${btn('Pay', 'staffPay', { kind: 'main', icon: 'hand-coins', id })}${btn('Add work', 'workNew', { icon: 'plus', id })}${btn('Edit', 'staffEdit', { icon: 'pencil', id })}`, { back: '#/staff', sub: [p.job, rateText(p)].filter(Boolean).join(' · '), pill: p.arch ? ['Left', 'grey'] : null })}
      <div class="stats"><div><small>Earned so far</small><b>${rs(ac.earned)}</b></div><div><small>Paid so far</small><b>${rs(ac.paid)}</b></div><div class="${ac.bal > 0 ? 'hotb' : ''}"><small>${ac.bal < 0 ? 'Advance to adjust' : 'Balance to pay'}</small><b>${rs(Math.abs(ac.bal))}</b></div></div>
      <div class="cols even"><section class="card"><header><h2>${monthName(m)}</h2><span class="mnav"><button type="button" class="ib" data-m="-1" aria-label="Previous month">${icon('chevron-left')}</button><button type="button" class="ib" data-m="1" aria-label="Next month" ${m >= thisMonth() ? h`disabled` : ''}>${icon('chevron-right')}</button></span></header>${calendar(p, c)}<p class="hint keys">${Object.entries(ATT).map(([k, l]) => h`<span><b>${c[k]}</b> ${l}</span>`)}${c.blank && p.payType !== 'work' ? h`<span class="hot"><b>${c.blank}</b> Not marked</span>` : ''}</p></section>
      ${card(`Salary for ${monthName(m)}`, slip ? h`${slipLines(slip)}<div class="btns">${btn('Share slip', 'slipShare', { kind: 'main', icon: 'share-2', id: slip.id })}${btn('Edit', 'slipEdit', { icon: 'pencil', id: slip.id })}${btn('Pay', 'staffPay', { icon: 'hand-coins', id, v: m })}${delBtn('sslips', slip.id)}</div>` : p.payType === 'work' ? h`<p class="none">This person is paid for each work. Add the work and pay against it.</p>` : h`<div class="sums"><p><span>${p.payType === 'day' ? `${(2 * c.P + c.H + 2 * c.L) / 2} paid days` : 'Monthly salary'}</span><b>${rs(sg.base)}</b></p>${sg.cut ? h`<p><span>${c.out ? (c.A || c.H ? 'Cut for absence and days not employed' : 'Cut for days not employed') : 'Cut for absence'}</span><b>-${rs(sg.cut)}</b></p>` : ''}<p class="tot"><span>Suggested</span><b>${rs(sg.base - sg.cut)}</b></p></div>${c.blank ? h`<p class="note warn">${c.blank} day${c.blank > 1 ? 's are' : ' is'} not marked. ${p.payType === 'day' ? 'Days that are not marked are not paid.' : 'Days that are not marked are not cut.'}</p>` : ''}<div class="btns">${btn('Prepare salary', 'slipEdit', { kind: 'main', icon: 'file-text', id: slipId(id, m) })}</div>`)}</div>
      <div class="cols even">${perCard('Work', 'sw', w, { max: 40, date: x => x.doneOn || x.date, amt: x => x.pay, none: 'No work added. Use this for tasks, with or without a separate payment.', row: x => { const pd = workPaid(x); return h`<button type="button" class="row" data-a="workOpen" data-id="${x.id}"><span class="rm"><b>${x.title}</b><small>${[x.doneOn ? 'Finished on ' + fdate(x.doneOn) : x.due ? 'Finish by ' + fdate(x.due) : 'Given on ' + fdate(x.date)].join(' · ')}</small></span><span class="r">${x.pay ? h`<b>${rs(x.pay)}</b>` : ''}${x.pay && pd >= x.pay ? pill('Paid', 'good') : pd ? pill('Part paid', 'warn') : x.doneOn ? pill('Finished', 'info') : pill('In progress', '')}</span></button>`; } })}
      ${perCard('Payments', 'sp', ps, { max: 60, date: x => x.date, amt: x => x.status === 'cancelled' ? 0 : x.amount, none: 'No payment recorded yet.', row: x => h`<button type="button" class="row" data-a="spayOpen" data-id="${x.id}"><span class="rm"><b>${forWhat(x)}</b><small>${x.no} · ${O.when(x)} · ${O.modeText(x)}</small></span><span class="r"><b>${rs(x.amount)}</b>${x.status === 'cancelled' ? pill('Reversed', 'bad') : ''}</span></button>` })}</div>
      ${card('Details', h`${facts([['Phone', p.phone], ['Email', p.email], ['Joined on', fdate(p.joined)], ['Last working day', fdate(p.left)], ['Weekly day off', p.off !== '' && p.off != null ? DAYS[p.off] : 'None'], ['App sign-in', u ? `${ROLES[u.role]?.[0] || 'Custom'}${u.active ? '' : ', access removed'}` : 'No access'], ['Private notes', p.notes]])}<div class="btns">${u ? '' : btn('Give app access', 'staffUser', { icon: 'key-round', id })}${histBtn('staff', id)}${btn(p.arch ? 'Working again' : 'Mark as left', 'staffLeft', { icon: p.arch ? 'undo-2' : 'archive', id })}${delBtn('staff', id)}</div>`)}`.s;
  };
  root.onclick = async e => {
    const n = e.target.closest('[data-m]'), b = e.target.closest('[data-day]'); if (n) { const x = shift(m, +n.dataset.m); if (x <= thisMonth()) { m = x; show(); } }
    if (b) { const d = b.dataset.day, v = await menu(`${DAYS[weekday(d)]}, ${fdate(d)}`, [...Object.entries(ATT).map(([k, l]) => [k, l, 'circle-check']), ['clear', 'Clear', 'x']]); if (v) mark(d, { [id]: v === 'clear' ? '' : v }); }
  };
  draw = show; show(); return show;
};
A.staffUser = el => { const p = get('staff', el.dataset.id); return A.addUser({ dataset: { name: p.name, email: p.email || '' } }); };
A.staffLeft = async el => {
  const p = get('staff', el.dataset.id); if (p.arch) { await put('staff', { ...p, arch: false, left: '' }, 'Working again', p.name); toast(`${p.name} is in the working list again.`); return; }
  const r = await ask({ title: `Mark ${p.name} as left?`, text: 'All records stay. If this person can sign in to the app, remove that access in Users.', ok: 'Mark as left', fields: [{ k: 'left', l: 'Last working day', t: 'date', req: true, v: p.left || today() }] }); if (r) { await put('staff', { ...p, arch: true, left: r.left }, 'Marked as left', p.name); toast('Saved.'); }
};

// ---------- work ----------
const workForm = (staffId, w) => formSheet({
  title: w ? 'Edit work' : 'Add work', values: w || {}, fields: [{ k: 'title', l: 'Work', req: true, w: 2, max: 150 }, { k: 'date', l: 'Given on', t: 'date', req: true, v: today() }, { k: 'due', l: 'Finish by', t: 'date', check: (v, r) => v < r.date ? 'This is before the date it was given.' : '' }, { k: 'pay', l: 'Pay for this work', t: 'money', hint: 'Leave blank if it is part of the salary' }, { k: 'doneOn', l: 'Finished on', t: 'date', hint: 'Leave blank if it is still going on' }, { k: 'notes', l: 'Notes', t: 'area', rows: 2, max: 500 }],
  onSave: async v => { await put('swork', { ...w, ...v, id: w?.id || uid(), staffId, status: 'final' }); toast('Work saved.'); }
});
A.workNew = el => { workForm(el.dataset.id); };
A.workOpen = async el => {
  const w = get('swork', el.dataset.id), left = (w.pay || 0) - workPaid(w), m = await menu(w.title, [...(w.doneOn ? [] : [['done', 'Mark as finished', 'circle-check']]), ...(left > 0 ? [['pay', `Pay ${rs(left)}`, 'hand-coins']] : []), ['edit', 'Edit', 'pencil'], ['hist', 'History', 'history'], ...delItem('swork')]);
  if (m === 'done') { await put('swork', { ...w, doneOn: today() }, 'Finished', w.title); toast('Marked as finished.', { undo: () => put('swork', { ...w }, 'Changed', w.title) }); } if (m === 'pay') payForm(w.staffId, { kind: 'work', workId: w.id }); if (m === 'edit') workForm(w.staffId, w); if (m === 'hist') A.history({ dataset: { id: 'swork:' + w.id } });
  if (m === 'del') return A.del({ dataset: { id: 'swork:' + w.id } });
};

// ---------- salary ----------
const slipLines = s => h`<div class="sums"><p><span>${s.payType === 'day' ? `${(2 * s.c.P + s.c.H + 2 * s.c.L) / 2} paid days × ${rs(s.rate)}` : 'Monthly salary'}</span><b>${rs(s.base)}</b></p>${SLIP_ADD.filter(([k]) => s[k]).map(([k, l]) => h`<p><span>${l}</span><b>+${rs(s[k])}</b></p>`)}${SLIP_LESS.filter(([k]) => s[k]).map(([k, l]) => h`<p><span>${k === 'other' && s.otherFor ? s.otherFor : l}</span><b>-${rs(s[k])}</b></p>`)}<p class="tot"><span>Net salary</span><b>${rs(s.net)}</b></p></div>`;
A.slipEdit = el => {
  const [staffId, month] = el.dataset.id.split('_'), p = get('staff', staffId), old = slipOf(el.dataset.id), c = monthCount(p, month, markOf(p)), sg = salaryFor(p, c), F = [{ k: 'base', l: p.payType === 'day' ? 'Wage for paid days' : 'Salary', t: 'money', zero: true }, { k: 'cut', l: 'Cut for absence', t: 'money', zero: true }, ...SLIP_ADD.map(([k, l]) => ({ k, l, t: 'money', zero: true })), ...SLIP_LESS.slice(1).map(([k, l]) => ({ k, l, t: 'money', zero: true })), { k: 'otherFor', l: 'Reason for other deduction', max: 60 }, { k: 'notes', l: 'Note printed on the slip', w: 2, max: 200 }];
  const val = old || { ...sg }; for (const f of F) if (f.t === 'money' && !val[f.k]) val[f.k] = f.k === 'base' ? 0 : null; const cc = clone(c); delete cc.list;
  formSheet({
    title: `Salary for ${monthName(month)}`, values: val, fields: F, ok: 'Save salary', top: h`<p class="hint">${p.name}. ${c.P} present, ${c.H} half day, ${c.L} paid leave, ${c.A} absent, ${c.O} day off${c.blank ? `, ${c.blank} not marked` : ''}${c.out ? `, ${c.out} before joining or after leaving` : ''}.${old && old.cut !== sg.cut ? ` From the present attendance the cut is ${rs(sg.cut)}.` : ''}</p>`,
    below: h`<div class="sums"><p class="tot"><span>Net salary</span><b data-net></b></p></div><p class="hint">Enter PF, ESI, professional tax and TDS only as your accountant advises. The app does not work them out.</p>`,
    ready: (f, s) => { const up = () => { const o = {}; F.forEach(x => { if (x.t === 'money') o[x.k] = toPaise(f.elements[x.k].value) || 0; }); $('[data-net]', s.el).textContent = rs(slipNet(o)); }; f.addEventListener('input', up); up(); },
    onSave: async v => {
      const net = slipNet(v); if (net < 0) { toast('The deductions are more than the salary.', { tone: 'bad' }); return false; } if (v.other && !v.otherFor) { toast('Please enter the reason for the other deduction.', { tone: 'bad' }); return false; }
      await put('sslips', { ...v, id: slipId(staffId, month), staffId, month, net, c: cc, payType: p.payType, rate: p.rate, date: old?.date || today(), person: person(p), co: coSnap() }, old ? 'Changed' : 'Salary prepared', `${p.name}, ${monthName(month)}`); toast('Salary saved.');
    }
  });
};
A.slipShare = el => { const s = get('sslips', el.dataset.id); return shareStaff(slipSpec(s)); };

// ---------- payments ----------
const person = p => ({ name: p.name, job: p.job || '', phone: p.phone || '' });
const forWhat = x => x.kind === 'salary' ? `Salary for ${monthName(x.month)}` : x.kind === 'work' ? `Work: ${x.workTitle}` : x.kind === 'advance' ? 'Advance' : x.purpose || 'Bonus or other';
A.staffPay = async el => {
  let id = el.dataset.id; if (!id) { const list = live('staff').sort(byName); if (!list.length) return A.staffNew(); id = await pick({ title: 'Select staff', ph: 'Search', items: list.map(p => { const b = account(p.id).bal; return { id: p.id, title: p.name, sub: p.job, right: b > 0 ? 'To pay ' + rs(b) : '' }; }) }); if (!id) return; }
  payForm(id, el.dataset.v ? { kind: 'salary', month: el.dataset.v } : {});
};
// X: the payment that is corrected.
const payForm = (id, pre = {}, X) => {
  const p = get('staff', id) || { name: X.person.name }, a0 = account(id), ac = X && X.kind !== 'other' ? { ...a0, bal: a0.bal + X.amount } : a0, mineW = w => X?.workId === w.id ? X.amount : 0, open = works(id).filter(w => w.pay && w.pay > workPaid(w) - mineW(w)), months = [...Array(13)].map((_, i) => shift(thisMonth(), 1 - i)).filter(m => m >= (p.joined || '').slice(0, 7) || m === X?.month), kinds = Object.entries(KIND).filter(([k]) => (k !== 'work' || open.length) && (k !== 'salary' || p.payType !== 'work' || X?.kind === k)); if (X?.month && !months.includes(X.month)) months.push(X.month);
  const last = all('sslips').filter(s => s.staffId === id).map(s => s.month).sort().at(-1), kind = pre.kind || (p.payType !== 'work' ? 'salary' : open.length ? 'work' : 'advance');
  const due = (k, m, w) => k === 'work' ? (x => x ? x.pay - workPaid(x) + mineW(x) : 0)(get('swork', w)) : k === 'salary' ? Math.max(0, ac.bal) : 0;
  const F = [{ k: 'kind', l: 'Paid for', t: 'select', blank: false, o: kinds }, { k: 'month', l: 'Month', t: 'select', blank: false, o: months.map(m => [m, monthName(m)]) }, { k: 'workId', l: 'Work', t: 'select', blank: false, o: open.map(w => [w.id, `${w.title} (${rs(w.pay - workPaid(w) + mineW(w))})`]) }, { k: 'purpose', l: 'Reason', max: 80, hint: 'Printed on the receipt' }, { k: 'amount', l: 'Amount paid', t: 'money', req: true }, ...payFields({ x: X }), { k: 'notes', l: 'Note printed on the receipt', w: 2, max: 200 }, { k: 'showBal', l: 'Print the balance on the receipt', t: 'check' }];
  const val = { kind, month: pre.month || (last && last >= shift(thisMonth(), -11) ? last : months.includes(thisMonth()) ? thisMonth() : months[0]), workId: pre.workId || open[0]?.id }; val.amount = due(kind, val.month, val.workId) || null; if (X) Object.assign(val, { ...X, workId: X.workId || val.workId, month: X.month || val.month, ...payValues(X) });
  formSheet({
    title: X ? `Edit ${X.no}` : `Pay ${p.name}`, ok: X ? 'Save changes' : 'Save payment', values: val, fields: F, top: h`<p class="hint">${ac.bal > 0 ? `Balance to pay: ${rs(ac.bal)}. Earlier advances are already adjusted.` : ac.bal < 0 ? `This person has an advance of ${rs(-ac.bal)}.` : 'Nothing is due from prepared salary or finished work.'}</p>`,
    ready: f => { let own = !!X; const e = f.elements, up = () => { const k = e.kind.value; $('[data-f=month]', f).hidden = k !== 'salary'; $('[data-f=workId]', f).hidden = k !== 'work'; $('[data-f=purpose]', f).hidden = k !== 'other'; if (!own) { const d = due(k, e.month.value, e.workId.value); e.amount.value = d ? paiseIn(d) : ''; } }; e.amount.addEventListener('input', () => { own = true; }); e.kind.onchange = e.workId.onchange = up; up(); },
    onSave: async v => {
      if (v.kind === 'other' && !v.purpose) { toast('Please enter the reason.', { tone: 'bad' }); return false; } if (v.date > today()) { toast('The date cannot be in the future.', { tone: 'bad' }); return false; }
      const lim = v.kind === 'work' ? due('work', '', v.workId) : 0; if (lim && v.amount > lim) { toast(`Only ${rs(lim)} is left for this work.`, { tone: 'bad' }); return false; }
      if (X) {
        const n = { date: v.date, amount: v.amount, kind: v.kind, month: v.kind === 'salary' ? v.month : '', workId: v.kind === 'work' ? v.workId : '', workTitle: v.kind === 'work' ? get('swork', v.workId).title : '', purpose: v.kind === 'other' ? v.purpose : '', ...O.payNew(v, v.amount), notes: v.notes, showBal: v.showBal, bal: v.kind === 'other' ? ac.bal : ac.bal - v.amount };
        await tx(async t => { const c = await t.get('spays', X.id); if (c?.status !== 'final') throw new Note('This payment was reversed or deleted, so it cannot be changed.'); t.patch('spays', X.id, n); t.log('Changed', 'spays', X.id, `${X.no}${X.amount !== v.amount ? ` · ${rs(X.amount)} → ${rs(v.amount)}` : ''}`, O.payChanges(c, n)); }); toast(`${X.no} saved.`); return;
      }
      const pid = uid(), bal = v.kind === 'other' ? ac.bal : ac.bal - v.amount, rec = { id: pid, status: 'final', staffId: id, person: person(p), co: coSnap(), date: v.date, amount: v.amount, kind: v.kind, month: v.kind === 'salary' ? v.month : '', workId: v.kind === 'work' ? v.workId : '', workTitle: v.kind === 'work' ? get('swork', v.workId).title : '', purpose: v.kind === 'other' ? v.purpose : '', ...O.how(v, v.amount), ...O.payEnt(), notes: v.notes, showBal: v.showBal, bal };
      await tx(async t => { const seq = await t.next('pay', 'spays', pid); rec.seq = seq; rec.no = 'SP' + String(seq).padStart(5, '0'); t.set('spays', rec); t.log('Paid', 'spays', pid, `${rec.no}, ${p.name}, ${rs(rec.amount)}`); });
      toast(`${rec.no} saved.`); setTimeout(() => shareStaff(paySpec(get('spays', pid))), 260);
    }
  });
};
A.spayOpen = async el => {
  const x = get('spays', el.dataset.id), fin = x.status === 'final', m = await menu(`${x.no}, ${rs(x.amount)}`, [['share', 'Share or download receipt', 'share-2'], ...(fin ? [['edit', 'Edit', 'pencil', 'Amount, date, mode or reason']] : []), ['hist', 'History', 'history'], ['del', 'Delete', 'trash-2', 'Moves to Deleted items and can be restored']]), it = { dataset: { id: 'spays:' + x.id } };
  if (m === 'share') return shareStaff(paySpec(x)); if (m === 'edit') return payForm(x.staffId, {}, x); if (m === 'hist') return A.history(it); if (m === 'del') return A.del(it);
};
const flip = (id, del, why) => tx(async t => { const x = await t.get('spays', id); if (!x || !!x.gone === del) throw new Note('This payment was changed already.'); t.patch('spays', id, { ...(del ? O.delRow(why) : O.undelRow), ...(del ? x.status === 'final' ? { status: 'deleted' } : {} : x.status === 'deleted' ? { status: 'final' } : {}) }); t.log(del ? 'Deleted' : 'Restored', 'spays', id, `${x.no}, ${x.person.name}, ${rs(x.amount)}${why ? ': ' + why : ''}`); });
PAYDEL.spays = { del: (id, why) => flip(id, true, why), restore: id => flip(id, false), page: '#/staff', note: 'The balance of this person goes back to what it was.' };

// ---------- month summary ----------
export const monthPage = (root, { q }) => {
  let m = okMonth(q.get('m'));
  const rows = () => all('staff').filter(p => (p.joined || '').slice(0, 7) <= m && (!p.left || p.left.slice(0, 7) >= m)).sort(byName).map(p => { const c = monthCount(p, m, markOf(p)), s = slipOf(slipId(p.id, m)); return { p, c, s, work: sum(works(p.id).filter(w => (w.doneOn || '').startsWith(m)), w => w.pay), paid: sum(pays(p.id).filter(x => x.date.startsWith(m)), x => x.amount), bal: account(p.id).bal }; });
  const show = () => {
    if (!root.isConnected) return; const r = rows(), T = f => rs(sum(r, f));
    root.innerHTML = h`${head('Month summary', r.length ? h`<button type="button" class="btn" data-csv>${icon('download')}<span>Download for Excel</span></button>` : '', { back: '#/staff' })}<div class="daybar"><button type="button" class="ib" data-m="-1" aria-label="Previous month">${icon('chevron-left')}</button><b>${monthName(m)}</b><button type="button" class="ib" data-m="1" aria-label="Next month" ${m >= thisMonth() ? h`disabled` : ''}>${icon('chevron-right')}</button></div>${card('', r.length ? table([['Name', 'wide'], ['Present', 'n'], ['Half day', 'n'], ['Paid leave', 'n'], ['Absent', 'n'], ['Not marked', 'n'], ['Net salary', 'n'], ['Finished work', 'n'], ['Paid this month', 'n'], ['Balance today', 'n']], r.map(x => [h`<a href="#/staff/${x.p.id}?m=${m}">${x.p.name}</a>`, x.c.P, x.c.H, x.c.L, x.c.A, x.p.payType === 'work' ? '-' : x.c.blank || '-', x.s ? rs(x.s.net) : x.p.payType === 'work' ? '-' : 'Not prepared', x.work ? rs(x.work) : '-', x.paid ? rs(x.paid) : '-', rs(x.bal)]), { cls: 'cards', foot: ['Total', '', '', '', '', '', T(x => x.s?.net), T(x => x.work), T(x => x.paid), T(x => x.bal)] }) : h`<p class="none">No staff worked in this month.</p>`)}<p class="hint">These payments are not part of Expenses or Reports, because staff with access to those pages would see them.</p>`.s;
  };
  root.onclick = e => { const n = e.target.closest('[data-m]'); if (n) { const x = shift(m, +n.dataset.m); if (x <= thisMonth()) { m = x; show(); } } if (e.target.closest('[data-csv]')) { const v = x => x == null ? '' : paiseIn(x); download(csv([['Name', 'Designation', 'Present', 'Half day', 'Paid leave', 'Absent', 'Day off', 'Not marked', 'Net salary', 'Finished work', 'Paid this month', 'Balance today'], ...rows().map(x => [x.p.name, x.p.job, x.c.P, x.c.H, x.c.L, x.c.A, x.c.O, x.c.blank, v(x.s?.net), v(x.work), v(x.paid), v(x.bal)])]), `Staff-${m}${S.mode === 'demo' ? '-SAMPLE' : ''}.csv`, 'text/csv;charset=utf-8'); toast('File saved.'); } };
  draw = show; show(); return show;
};

// ---------- receipt and slip as PDF, PNG or JPG ----------
const clean = s => s.replace(/[^\p{L}\p{M}\d._-]+/gu, '-') + (S.mode === 'demo' ? '-SAMPLE' : '');
const bye = co => co?.name ? `\nThank you,\n${co.name}` : '\nThank you.';
const balLine = b => b > 0 ? ['Balance still to be paid', rs(b)] : b < 0 ? ['Advance to be adjusted', rs(-b)] : ['Balance', 'Nothing is due'];
const own = id => { const d = ls.get('docopt')?.[id] || {}, s = settings(); return { signOn: d.sign ?? s.pdfSign !== 'off', markOn: d.mark ?? (s.pdfMark || 'paid') !== 'off' }; };
const paySpec = x => ({
  title: 'PAYMENT RECEIPT', sub: 'Staff payment', no: x.no, co: x.co, to: x.person, toLabel: 'PAID TO', kv: [['Receipt no.', x.no], ['Date', O.when(x)], ['Paid for', forWhat(x)], ...(O.isSplit(x) ? x.parts.map(q => [q.mode, [rs(q.amount).replace(/\.00$/, ''), O.refOf(q) && 'Ref ' + O.refOf(q, true)].filter(Boolean).join(' · ')]) : [['Mode', x.mode], ['Reference', O.refText(x)]])], big: ['Amount paid', x.amount], more: x.showBal && x.kind !== 'other' ? [balLine(x.bal)] : [], notes: x.notes, mark: x.status === 'cancelled' ? 'REVERSED' : '', sign: 'Received by',
  id: x.id, stamp: x.status === 'final' ? ['PAID', fdate(x.date), '#1B8A4B'] : null, ...own(x.id),
  file: clean(`Receipt-${x.no}-${x.person.name}`), phone: x.person.phone, msg: `Dear ${x.person.name},\n${rs(x.amount)} has been paid to you on ${fdate(x.date)}.\nPaid for: ${forWhat(x)}\nReceipt number: ${x.no}${bye(x.co)}`
});
const slipSpec = s => {
  const ps = pays(s.staffId).filter(x => x.kind === 'salary' && x.month === s.month), pd = sum(ps, x => x.amount);
  return { id: s.id, stamp: pd > 0 ? pd >= s.net ? ['PAID', fdate(ps.map(x => x.date).sort().at(-1)), '#1B8A4B'] : ['PARTLY PAID', 'Balance ' + rs(s.net - pd).replace(/\.00$/, ''), '#B86E00'] : null, ...own(s.id), title: 'SALARY SLIP', sub: monthName(s.month), no: '', co: s.co, to: s.person, toLabel: 'EMPLOYEE', kv: [['Month', monthName(s.month)], ['Prepared on', fdate(s.date)], ['Present', `${s.c.P} days`], ['Half days', s.c.H ? String(s.c.H) : ''], ['Paid leave', s.c.L ? `${s.c.L} days` : ''], ['Absent', s.c.A ? `${s.c.A} days` : '']], lines: [[s.payType === 'day' ? 'Wage for paid days' : 'Monthly salary', inr(s.base)], ...SLIP_ADD.filter(([k]) => s[k]).map(([k, l]) => [l, '+' + inr(s[k])]), ...SLIP_LESS.filter(([k]) => s[k]).map(([k, l]) => [k === 'other' && s.otherFor ? s.otherFor : l, '-' + inr(s[k])])], big: ['Net salary', s.net], more: pd ? [['Paid against this salary', rs(pd)]] : [], notes: s.notes, mark: '', sign: 'Employee', file: clean(`Salary-Slip-${s.month}-${s.person.name}`), phone: s.person.phone, msg: `Dear ${s.person.name},\nYour salary slip for ${monthName(s.month)} is attached.\nNet salary: ${rs(s.net)}${bye(s.co)}` };
};
const FONT = 'Noto, NotoHindi, NotoBengali, sans-serif', HEADF = 'BarlowSC, NotoHindi, NotoBengali, Noto, sans-serif';
const picture = async s => {
  const txt = JSON.stringify(s) + '₹', img = async id => { const u = await loadFile(id).catch(() => null); return u && new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = u; }); }, im = await img(s.co?.logoId), sg = s.signOn === false ? null : await img(s.co?.signId), mk2 = s.stamp && s.markOn !== false ? s.stamp : null;
  await Promise.all(['400 28px Noto', '700 28px Noto', '700 60px BarlowSC', '400 28px NotoHindi', '700 28px NotoHindi', '400 28px NotoBengali', '700 28px NotoBengali'].map(f => document.fonts.load(f, txt).catch(() => { })));
  const W = 1080, P = 64, v = document.createElement('canvas'); v.width = W; v.height = 10; let g = v.getContext('2d');
  const paint = real => {
    let y = 0; const text = (t, x, size, o = {}) => { g.font = `${o.b ? 700 : 400} ${size}px ${o.h ? HEADF : FONT}`; g.fillStyle = o.c || '#141414'; g.textAlign = o.a || 'left'; g.textBaseline = 'alphabetic'; if (real) g.fillText(t, x, o.y ?? y); };
    const wrap = (t, x, size, w, o = {}) => { g.font = `${o.b ? 700 : 400} ${size}px ${o.h ? HEADF : FONT}`; for (const para of String(t).split('\n')) { let line = ''; for (const word of para.split(' ')) { let q = word; if (line && g.measureText(line + ' ' + q).width > w) { text(line, x, size, o); y += size * 1.42; line = ''; } while (g.measureText(q).width > w) { let n = q.length; while (n > 1 && g.measureText(q.slice(0, n)).width > w) n--; text(q.slice(0, n), x, size, o); y += size * 1.42; q = q.slice(n); } line = line ? line + ' ' + q : q; } text(line, x, size, o); y += size * 1.42; } };
    const rule = c => { g.fillStyle = c || '#d9d9d9'; if (real) g.fillRect(P, y, W - 2 * P, c ? 3 : 2); };
    if (real) { g.fillStyle = '#fff'; g.fillRect(0, 0, W, v.height); g.fillStyle = '#141414'; g.fillRect(0, 0, W, 26); g.fillStyle = '#D95700'; g.fillRect(0, 26, W, 8); }
    y = 78; if (im) { const k = Math.min(300 / im.naturalWidth, 110 / im.naturalHeight), w = im.naturalWidth * k, z = im.naturalHeight * k; if (real) g.drawImage(im, P, y, w, z); y += z + 44; } else if (s.co?.brand) { y += 42; text(s.co.brand, P, 58, { b: 1, h: 1, c: '#D95700' }); y += 48; } else y += 30;
    if (s.co?.name) wrap(s.co.name, P, 32, W - 2 * P, { b: 1 }); const ad = [s.co?.addr1, s.co?.addr2, [s.co?.city, s.co?.pin].filter(Boolean).join(' - ')].filter(Boolean).join(', '); if (ad) wrap(ad, P, 24, W - 2 * P, { c: '#5c5c5c' }); const ct = [s.co?.phone, s.co?.email].filter(Boolean).join('   |   '); if (ct) wrap(ct, P, 24, W - 2 * P, { c: '#5c5c5c' });
    y -= 8; rule('#141414'); y += 74; text(s.title, P, 60, { b: 1, h: 1 }); if (s.sub) text(s.sub, W - P, 28, { a: 'right', c: '#5c5c5c' }); y += 62;
    if (mk2 && real) drawMark(g, mk2, W - P - 175, y + 26, .74); text(s.toLabel, P, 24, { b: 1, c: '#D95700' }); y += 46; wrap(s.to.name, P, 40, W - 2 * P - (mk2 ? 370 : 0), { b: 1 }); const j = [s.to.job, s.to.phone].filter(Boolean).join('   |   '); if (j) wrap(j, P, 26, W - 2 * P, { c: '#5c5c5c' }); y += 8;
    for (const [k, t] of s.kv.filter(r => r[1])) { rule(); y += 44; text(k, P, 27, { c: '#5c5c5c' }); const y0 = y; wrap(t, 380, 28, W - P - 380, { b: 1 }); y = Math.max(y - 22, y0 + 18); } rule(); y += 34;
    if (s.lines) { y += 20; for (const [k, t] of s.lines) { const y0 = y; text('₹' + t.replace(/^[+-]/, ''), W - P, 29, { b: 1, a: 'right' }); if (/^[+-]/.test(t)) text(t[0] === '-' ? 'less' : 'plus', W - P - 260, 24, { c: '#5c5c5c', a: 'right' }); wrap(k, P, 29, 560); y = Math.max(y, y0 + 41) + 8; } y += 4; }
    if (real) { g.fillStyle = '#141414'; g.beginPath(); g.roundRect(P, y, W - 2 * P, 122, 12); g.fill(); g.fillStyle = '#D95700'; g.fillRect(P, y + 14, 8, 94); } text(s.big[0], P + 36, 32, { c: '#fff', y: y + 74 }); text(rs(s.big[1]), W - P - 34, 54, { b: 1, c: '#fff', a: 'right', y: y + 81 }); y += 166; wrap(words(s.big[1]), P, 27, W - 2 * P, { c: '#5c5c5c' }); y += 8;
    for (const [k, t] of s.more) { text(k, P, 28); text(t, W - P, 28, { b: 1, a: 'right' }); y += 48; } if (s.notes) { y += 6; text('Note', P, 24, { b: 1, c: '#D95700' }); y += 38; wrap(s.notes, P, 27, W - 2 * P); }
    y += 118; if (sg && real) { const k = Math.min(300 / sg.naturalWidth, 96 / sg.naturalHeight); g.drawImage(sg, P, y - 8 - sg.naturalHeight * k, sg.naturalWidth * k, sg.naturalHeight * k); } if (real) { g.fillStyle = '#8a8a8a'; g.fillRect(P, y, 360, 2); if (s.sign) g.fillRect(W - P - 360, y, 360, 2); } y += 36; text(`For ${s.co?.name || 'the company'}`.slice(0, 44), P, 23, { c: '#5c5c5c' }); text(s.sign, W - P - 360, 23, { c: '#5c5c5c' }); y += 48;
    const mk = S.mode === 'demo' ? 'SAMPLE' : s.mark; if (mk && real) { g.save(); g.translate(W / 2, v.height / 2); g.rotate(-.6); g.globalAlpha = .1; text(mk, 0, 250, { b: 1, h: 1, a: 'center', c: mk === 'REVERSED' ? '#C62828' : '#777', y: 80 }); g.restore(); } return Math.ceil(y);
  };
  const H = paint(false); v.height = H; g = v.getContext('2d'); paint(true); return v;
};
const toBlob = (v, t, q) => new Promise((ok, no) => v.toBlob(b => b ? ok(b) : no(new Error('picture')), t, q));
export const shareStaff = async s => {
  let fmt = ['pdf', 'jpg', 'png'].includes(ls.get('sfmt')) ? ls.get('sfmt') : 'jpg'; const num = phoneDigits(s.phone), mob = matchMedia('(pointer:coarse)').matches && !!navigator.canShare;
  const o = sheet({ title: s.title === 'SALARY SLIP' ? 'Share salary slip' : s.title === 'PAYMENT REQUEST' ? 'Send payment request' : 'Share receipt', body: h`<div class="shp"><div class="prev" data-prev><p class="hint">Preparing…</p></div><div><p class="lb">File type</p><div class="chips" role="group" aria-label="File type">${['jpg', 'png', 'pdf'].map(k => h`<button type="button" class="chip" data-f="${k}" aria-pressed="${String(fmt === k)}">${k.toUpperCase()}</button>`)}</div>${s.co?.signId || s.stamp ? h`<p class="dsws">${s.co?.signId ? h`<label class="dsw"><input type="checkbox" role="switch" class="sw" data-sp="signOn" ${s.signOn === false ? '' : h`checked`}><span>Signature</span></label>` : ''}${s.stamp ? h`<label class="dsw"><input type="checkbox" role="switch" class="sw" data-sp="markOn" ${s.markOn === false ? '' : h`checked`}><span>${s.stamp[0]} mark</span></label>` : ''}</p>` : ''}<form class="form one" style="margin-top:12px">${field({ k: 'msg', l: 'Message', t: 'area', rows: 6 }, s.msg)}</form><p class="hint" data-st></p><div class="stackb"></div>${num ? '' : h`<p class="hint">No phone number is saved for this ${s.what || 'person'}. WhatsApp will ask you to choose the contact.</p>`}</div></div>`, size: 'wide', onClose: () => url && URL.revokeObjectURL(url) });
  let url = '', files = {}; const box = $('.stackb', o.el), msg = () => $('textarea', o.el).value, wa = () => window.open(`https://wa.me/${num}?text=${encodeURIComponent(msg())}`, '_blank', 'noopener'), st = t => { $('[data-st]', o.el).textContent = t; };
  const make = async () => { files = {}; const v = await picture(s); files.png = new File([await toBlob(v, 'image/png')], s.file + '.png', { type: 'image/png' }); files.jpg = new File([await toBlob(v, 'image/jpeg', .92)], s.file + '.jpg', { type: 'image/jpeg' }); if (!o.el.isConnected) return false; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(files.png); $('[data-prev]', o.el).innerHTML = h`<img src="${url}" alt="${s.title}">`.s; return true; };
  try { if (!(await make())) return; } catch (e) { console.error(e); st('The receipt could not be prepared. Please try again.'); return; }
  $$('[data-sp]', o.el).forEach(n => { n.onchange = () => run(n, async () => { s[n.dataset.sp] = n.checked; if (s.id) setDocOpt({ id: s.id }, n.dataset.sp === 'signOn' ? 'sign' : 'mark', n.checked); if (await make()) await paint(); }); });
  const save = f => { download(f, f.name); toast('Saved: ' + f.name); };
  const paint = async () => {
    box.innerHTML = ''; if (fmt === 'pdf' && !files.pdf) { st('Preparing the PDF…'); try { files.pdf = new File([await (s.pdf ? s.pdf() : staffPdf(s))], s.file + '.pdf', { type: 'application/pdf' }); } catch (e) { console.error(e); st('The PDF could not be prepared. Connect to the internet once and try again, or choose JPG.'); return; } if (!o.el.isConnected || fmt !== 'pdf') return; }
    const f = files[fmt], can = mob && navigator.canShare({ files: [f] }), copy = !mob && fmt !== 'pdf' && !!navigator.clipboard?.write && !!window.ClipboardItem; st(can ? 'Tap Share, then choose WhatsApp and the contact.' : 'WhatsApp opens with the message ready. Attach the downloaded file there and press send.');
    box.innerHTML = h`${can ? btn('Share', '', { kind: 'main', icon: 'share-2' }) : btn('Download and open WhatsApp', '', { kind: 'main', icon: 'message-circle' })}${copy ? btn('Copy picture', '', { icon: 'copy' }) : ''}${btn('Send message only on WhatsApp', '', { icon: 'message-circle' })}${btn('Download ' + fmt.toUpperCase(), '', { icon: 'download' })}`.s; const by = t => [...box.children].find(b => b.textContent.includes(t));
    if (can) by('Share').onclick = e => run(e.currentTarget, async () => { await navigator.share({ files: [f], text: msg(), title: f.name }); o.close(); }); else by('and open').onclick = () => { save(f); wa(); };
    if (copy) by('Copy').onclick = e => run(e.currentTarget, async () => { await navigator.clipboard.write([new ClipboardItem({ 'image/png': files.png })]); toast('Picture copied. Press Ctrl + V in the WhatsApp chat.'); }); by('message only').onclick = wa; by('Download ' + fmt.toUpperCase()).onclick = () => save(f);
  };
  $('.chips', o.el).onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; fmt = b.dataset.f; ls.set('sfmt', fmt); $$('[data-f]', $('.chips', o.el)).forEach(x => x.setAttribute('aria-pressed', x === b)); paint(); }; await paint();
};
