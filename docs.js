// Quotations, invoices and credit notes.
import { h, $, $$, icon, btn, pill, sheet, formSheet, field, pick, toast, A, ask, empty, run, go, head, facts, card, table, row, listPage, moneyFind, byNew, needReason, histBtn, delBtn, delItem, canDel, pickParty, serviceForm, screenForm, gstOpts, unitOpts, stateOpts, stateName, rs, fdate, today, uid } from './common.js';
import { link, menu, setErr, isDirty } from './ui.js';
import { all, live, get, can, may, settings, profile, ls, Note, put, isOwner, S } from './store.js';
import { inr, clone, toPaise, toMilli, toBps, paiseIn, milliStr, bpsStr, span, addDays, words, balance, VERT, sgstLabel, calc, discountForTotal, phoneDigits, mulDiv } from './core.js';
import * as O from './ops.js';
import { viewPdf, share, upiLink } from './pdf.js';
import { receiveSheet, refundSheet } from './money.js';
import { tops, isOpenQ, isSoonQ } from './insight.js';
import { bulkInv, proofCard, recurFrom } from './extra.js';
import { opt } from './views.js';
import { sendReceipt } from './send.js';

const vChips = [['dooh', 'Billboard', x => x.vertical === 'dooh'], ['dm', 'Digital marketing', x => x.vertical === 'dm']];
const find = x => [x.no, x.client?.name, x.client?.contact, x.client?.phone, phoneDigits(x.client?.phone), x.subject, fdate(x.date), x.date, moneyFind(x.t?.total), x.quoteNo, x.po, x.lines?.map(l => l.desc + ' ' + (l.screenName || '')).join(' ')].join(' ');
const hasLocal = (kind, v) => ls.get(`draft-${kind}-new-${v}`);
A.newQuote = async el => { const v = el.dataset.v || await menu('New quotation', [['dooh', VERT.dooh, 'monitor', 'Monthly or day-wise campaign on screens'], ['dm', VERT.dm, 'briefcase', 'Marketing services and packages']]); if (v) go('#/quote/new?v=' + v); };
A.newInvoice = async () => {
  const v = await menu('New tax invoice', [['quote', 'From a quotation', 'file-text', 'No retyping'], ['dooh', 'Direct, billboard', 'monitor'], ['dm', 'Direct, digital marketing', 'briefcase']]); if (!v) return;
  if (v !== 'quote') return go('#/invoice/new?v=' + v);
  const id = await pick({ title: 'Select quotation', ph: 'Search by number, client or amount', none: 'No finalised quotation is waiting to be billed.', items: all('quotes').filter(q => ['final', 'accepted', 'part-billed'].includes(q.status)).sort(byNew).map(q => ({ id: q.id, title: `${q.no} · ${q.client.name}`, sub: `${fdate(q.date)} · ${O.qStatus(q)[0]}`, right: rs(q.t.total), find: find(q) })) });
  if (id) acceptFlow(get('quotes', id));
};
export const quotesPage = root => listPage(root, {
  key: 'quotes', title: 'Quotations', ph: 'Name, phone, number, date or amount', items: () => all('quotes').sort(byNew), find,
  actions: can('quotes', 2) ? btn('New quotation', 'newQuote', { kind: 'main', icon: 'plus' }) : '',
  top: tops.quotes, date: q => q.date, amt: q => q.t?.total, dash: [['client', 'By client', q => q.client?.name], ['status', 'By status', q => O.qStatus(q)[0]], ['type', 'By type', q => VERT[q.vertical]]], dashItems: () => all('quotes').filter(q => q.status !== 'draft' && q.status !== 'revised'), dashNote: 'Latest version of each quotation, with GST.', chips: [['open', 'Open', isOpenQ], ['soon', 'Expiring soon', isSoonQ], ['draft', 'Drafts', q => q.status === 'draft'], ['expired', 'Expired', q => O.qStatus(q)[0] === 'Expired'], ['accepted', 'Accepted', q => q.status === 'accepted'], ['billed', 'Billed', q => /billed/.test(q.status)], ['rejected', 'Rejected', q => q.status === 'rejected'], ...vChips],
  row: q => row('#/quote/' + q.id, h`${q.no || 'Draft'} <i>${q.client?.name || 'No client yet'}</i>`, [VERT[q.vertical], fdate(q.date), q.subject].filter(Boolean).join(' · '), rs(q.t?.total), O.qStatus(q), '', '', q.status === 'draft' ? [can('quotes', 2) && ['Edit', '', '', 'pencil', '', `#/quote/${q.id}/edit`], canDel('quotes') && ['Delete', 'del', 'quotes:' + q.id, 'trash-2', 'bad']] : [['PDF', 'pdf', 'quote:' + q.id, 'eye'], ['Share', 'share', 'quote:' + q.id, 'share-2', 'go']]),
  none: ['No quotations yet', 'Make the first quotation. It is saved here with its items, amount and every revision.', can('quotes', 2) ? btn('New quotation', 'newQuote', { kind: 'main', icon: 'plus' }) : '']
});
export const invoicesPage = root => listPage(root, {
  key: 'invoices', title: 'Invoices', ph: 'Name, phone, number, date or amount', items: () => all('invoices').sort(byNew), find, actions: h`${opt('recur') ? link('Monthly', '#/recurring', { icon: 'repeat' }) : ''}${link('Credit notes', '#/credits', { icon: 'file-minus' })}${can('invoices', 2) ? btn('New invoice', 'newInvoice', { kind: 'main', icon: 'plus' }) : ''}`,
  top: tops.invoices, date: i => i.date, amt: i => i.status === 'cancelled' ? 0 : i.t?.total, dash: [['client', 'By client', i => i.client?.name], ['service', 'By type', i => VERT[i.vertical]], ['status', 'By status', i => O.iStatus(i)[0]]], month: 'invoices', dashItems: () => all('invoices').filter(i => i.status === 'final'), dashNote: 'With GST, before credit notes.', bulk: bulkInv(), chips: [['due', 'Balance due', i => balance(i) > 0], ['overdue', 'Overdue', i => O.iStatus(i)[0] === 'Overdue'], ['paid', 'Paid', i => O.iStatus(i)[0] === 'Paid'], ['draft', 'Drafts', i => i.status === 'draft'], ['cancelled', 'Cancelled', i => i.status === 'cancelled'], ...vChips],
  row: i => row('#/invoice/' + i.id, h`${i.no || 'Draft'} <i>${i.client?.name || 'No client yet'}</i>`, [fdate(i.date), balance(i) > 0 && balance(i) !== i.t.total ? 'Balance ' + rs(balance(i)) : '', i.due && balance(i) > 0 ? 'Due ' + fdate(i.due) : ''].filter(Boolean).join(' · '), rs(i.t?.total), O.iStatus(i), '', '', i.status === 'draft' ? [can('invoices', 2) && ['Edit', '', '', 'pencil', '', `#/invoice/${i.id}/edit`], canDel('invoices') && ['Delete', 'del', 'invoices:' + i.id, 'trash-2', 'bad']] : [balance(i) > 0 && can('payments', 2) && ['Receive', 'receive', i.id, 'wallet'], ['Share', 'share', 'invoice:' + i.id, 'share-2', 'go']]),
  none: ['No invoices yet', 'Make an invoice from a quotation, or directly.', can('invoices', 2) ? btn('New invoice', 'newInvoice', { kind: 'main', icon: 'plus' }) : '']
});
export const creditsPage = root => listPage(root, { key: 'credits', title: 'Credit notes', back: '#/invoices', items: () => all('credits').sort(byNew), date: c => c.date, amt: c => c.status === 'cancelled' ? 0 : c.t.total, find: c => find(c) + ' ' + c.invNo, row: c => row('#/credit/' + c.id, h`${c.no} <i>${c.client.name}</i>`, `${fdate(c.date)} · against ${c.invNo}`, rs(c.t.total), c.status === 'cancelled' ? ['Cancelled', 'bad'] : ['Finalised', 'info']), none: ['No credit notes yet', 'Open an invoice and choose "Credit note" to reduce or reverse its amount.', link('Open invoices', '#/invoices')] });

// ---------- viewing ----------
const lineRows = d => table([['#'], ['Description', 'wide'], ...(d.vertical === 'dooh' ? [['Screens', 'n']] : []), [d.vertical === 'dooh' ? 'Duration' : 'Quantity', 'n'], ['Rate', 'n'], ['Amount', 'n'], ['GST', 'n']], d.lines.map((l, i) => { const gross = l.v?.gross ?? 0, disc = l.v?.disc ?? 0; return [i + 1, h`<span class="pre-w">${l.desc}</span><small>${[l.screenName, l.from && `${fdate(l.from)}${l.to ? ' to ' + fdate(l.to) : ''}`, l.sac && 'SAC ' + l.sac, disc ? 'Discount ' + rs(disc) : ''].filter(Boolean).join(' · ')}</small>`, ...(d.vertical === 'dooh' ? [milliStr(l.count ?? 1000)] : []), `${milliStr(l.qty)} ${l.unit || ''}`, rs(l.rate), rs(gross - disc), l.gst == null ? '-' : bpsStr(l.gst) + '%']; }), { cls: 'cards' });
export const sumBox = (d, extra = []) => { const t = d.t; return h`<div class="sums">${t.docDisc ? h`<p><span>Subtotal</span><b>${rs(t.sub)}</b></p><p><span>Discount</span><b>-${rs(t.docDisc)}</b></p>` : ''}<p><span>Taxable value</span><b>${rs(t.taxable)}</b></p>${!d.pos ? h`<p><span>GST</span><b>${rs(t.tax)}</b></p>` : d.rcm ? h`<p><span>GST under reverse charge (not added)</span><b>${rs(t.tax)}</b></p>` : t.igst || (!t.cgst && !d.intra && d.pos) ? h`<p><span>IGST</span><b>${rs(t.igst)}</b></p>` : h`<p><span>CGST</span><b>${rs(t.cgst)}</b></p><p><span>${sgstLabel(d.pos)}</span><b>${rs(t.sgst)}</b></p>`}${t.roundOff ? h`<p><span>Round-off</span><b>${t.roundOff > 0 ? '+' : ''}${rs(t.roundOff)}</b></p>` : ''}<p class="tot"><span>Total</span><b>${rs(t.total)}</b></p>${extra.map(([a, b]) => h`<p><span>${a}</span><b>${b}</b></p>`)}</div>`; };
const missing = (root, what, back) => { root.innerHTML = h`${head('Not found', '', { back })}${empty(`This ${what} is not available`, 'It may have been deleted, or it has not reached this device yet.', link('Go back', back))}`.s; };
const shown = (d, kind) => d.status === 'draft' && d.lines.length ? (x => ({ ...d, t: x.t, intra: d.pos === profile().state, lines: d.lines.map((l, i) => ({ ...l, v: x.lines[i] })) }))(O.totals(d)) : { ...d, intra: d.intra ?? d.pos === d.co?.state };
// Opens the missing setting directly. The draft on screen is saved by itself.
const needs = e => { const l = can('settings', 2) ? [['Company profile', 'profile'], ['Document numbers', 'numbers'], ['GST', 'gst']].filter(([n]) => e.some(x => x.includes('Settings > ' + n))) : []; return l.length ? h`<div class="btns">${l.map(([n, k]) => link('Open ' + n, '#/settings/' + k, { kind: 'small main' }))}</div>` : ''; };
const problems = e => ask({ title: 'Please complete these first', ok: 'OK', cancel: false, text: h`<ul class="probs">${e.map(x => h`<li>${x}</li>`)}</ul>${needs(e)}` });

export const quotePage = (root, { id }) => {
  const draw = () => {
    const q0 = get('quotes', id); if (!q0 || q0.status === 'deleted' || q0.gone) return missing(root, 'quotation', '#/quotes');
    const q = shown(q0), st = O.qStatus(q), ed = can('quotes', 2), bill = can('invoices', 2), open = ['final', 'accepted'].includes(q.status), prev = all('quotes').filter(x => x.root === q.root && x.status !== 'draft' && q.status !== 'draft').sort((a, b) => a.rev - b.rev), vt = O.validTill(q);
    const act = q.status === 'draft' ? h`${ed ? h`${delBtn('quotes', id)}${link('Edit', `#/quote/${id}/edit`, { icon: 'pencil' })}` : ''}${btn('Preview PDF', 'pdf', { icon: 'eye', id: 'quote:' + id })}${ed ? btn('Finalise', 'finalise', { kind: 'main', icon: 'check', id: 'quotes:' + id }) : ''}`
      : h`${btn('PDF', 'pdf', { icon: 'eye', id: 'quote:' + id })}${btn('More', 'quoteMore', { icon: 'ellipsis', id })}${btn('Share', 'share', { icon: 'share-2', id: 'quote:' + id, kind: q.sent ? '' : open ? 'main' : '' })}${(open || q.status === 'part-billed') && (bill || ed) ? btn(q.status === 'part-billed' ? 'Bill remaining items' : 'Customer accepted', 'accept', { kind: q.sent || q.status === 'part-billed' ? 'main' : '', icon: 'check', id }) : ''}`;
    root.innerHTML = h`${head(q.no || 'Draft quotation', act, { back: '#/quotes', pill: st, sub: VERT[q.vertical] })}
      ${q.next ? h`<p class="note">A newer version exists. <a href="#/quote/${q.next}">Open ${get('quotes', q.next)?.no || 'it'}</a></p>` : ''}
      ${st[0] === 'Expired' ? h`<p class="note bad">This quotation expired on ${fdate(vt)}. Tap "Customer accepted" to renew it or to use current rates.</p>` : ''}
      ${q.invs?.length ? h`<p class="note good">${q.status === 'billed' ? 'Billed in' : 'Partly billed in'} ${q.invs.map((i, n) => h`${n ? ', ' : ''}<a href="#/invoice/${i.id}">${i.no}</a>`)}.</p>` : ''}
      <div class="cols"><div>${card('', h`${facts([['Client', h`<a href="#/client/${q.clientId}">${q.client?.name || '-'}</a>`], ['Date', fdate(q.date)], ['Valid till', vt ? fdate(vt) + (q.renewed ? ' (renewed)' : '') : ''], ['Place of supply', stateName(q.pos)], ['Subject', q.subject], ['Phone', q.client?.phone], ['Sent on', fdate(q.sent)], ['Reason for revision', q.reason && q.rev > 0 ? q.reason : ''], ['Status reason', q.statusReason]])}`)}${card('Items', lineRows(q))}${q.notes ? card('Notes', h`<p class="pre-w">${q.notes}</p>`) : ''}${q.terms ? card('Terms and conditions', h`<p class="pre-w">${q.terms}</p>`) : ''}</div>
      <aside>${card('Amount', sumBox(q))}${prev.length > 1 ? card('Versions', h`<ol class="vers">${prev.map((p, i) => h`<li class="${p.id === id ? 'on' : ''}"><a href="#/quote/${p.id}"><b>${p.rev ? 'Revision ' + p.rev : 'Original'}</b><span>${rs(p.t.total)}</span><small>${fdate(p.finalised || p.date)}${i ? ` · from ${rs(prev[i - 1].t.total)}` : ''}${p.reason ? ' · ' + p.reason : ''}</small></a></li>`)}</ol>`) : ''}${q.billed && Object.keys(q.billed).length && q.status === 'part-billed' ? card('Left to bill', h`<ul class="mini">${q.lines.filter(l => O.left(q, l) > 0).map(l => h`<li><span>${l.desc.split('\n')[0]}</span><b>${milliStr(O.left(q, l))} ${l.unit}</b></li>`)}</ul>`) : ''}</aside></div>`.s;
  };
  draw(); return draw;
};
export const invoicePage = (root, { id }) => {
  const draw = () => {
    const i0 = get('invoices', id); if (!i0 || i0.status === 'deleted' || i0.gone) return missing(root, 'invoice', '#/invoices');
    const i = shown(i0), b = balance(i), ed = can('invoices', 2), fin = i.status === 'final', s = settings();
    const act = i.status === 'draft' ? h`${ed ? h`${delBtn('invoices', id)}${link('Edit', `#/invoice/${id}/edit`, { icon: 'pencil' })}` : ''}${btn('Preview PDF', 'pdf', { icon: 'eye', id: 'invoice:' + id })}${ed ? btn('Finalise', 'finalise', { kind: 'main', icon: 'check', id: 'invoices:' + id }) : ''}`
      : h`${btn('PDF', 'pdf', { icon: 'eye', id: 'invoice:' + id })}${ed ? btn('More', 'invoiceMore', { icon: 'ellipsis', id }) : ''}${fin ? btn('Share', 'share', { icon: 'share-2', id: 'invoice:' + id, kind: i.sent && b > 0 ? '' : 'main' }) : ''}${fin && b > 0 && can('payments', 2) ? btn('Receive payment', 'receive', { icon: 'wallet', id, kind: i.sent ? 'main' : '' }) : ''}`;
    const pays = can('payments') ? all('payments').filter(p => p.status === 'final' && (p.allocs.some(a => a.inv === id) || p.applied.some(a => a.inv === id) || p.src?.inv === id)) : [], cr = all('credits').filter(c => c.invId === id);
    root.innerHTML = h`${head(i.no || 'Draft invoice', act, { back: '#/invoices', pill: O.iStatus(i), sub: VERT[i.vertical] })}
      ${i.cancel ? h`<p class="note bad">Cancelled on ${fdate(i.cancel.date)}. Reason: ${i.cancel.reason}</p>` : ''}
      ${fin && s.einv === 'yes' && i.client.gstin && !i.irn?.irn ? h`<p class="note">E-invoice details are not added yet. Generate the IRN on the government portal, then add it here before sharing. ${ed ? btn('Add IRN', 'irn', { id, kind: 'small' }) : ''}</p>` : ''}
      ${fin && b < 0 ? h`<p class="note">${rs(-b)} is to be refunded to the client. ${can('payments', 2) ? btn('Record refund', 'refundInv', { id, kind: 'small' }) : ''}</p>` : ''}
      <div class="cols"><div>${card('', facts([['Client', h`<a href="#/client/${i.clientId}">${i.client?.name || '-'}</a>`], ['GSTIN', i.client?.gstin], ['Invoice date', fdate(i.date)], ['Due date', fdate(i.due)], ['Place of supply', stateName(i.pos)], ['Subject', i.subject], ['PO / release order', [i.po, fdate(i.poDate)].filter(Boolean).join(', ')], ['Quotation', i.quoteId ? h`<a href="#/quote/${i.quoteId}">${i.quoteNo}</a>` : ''], ['Quoted amount', i.quoted ? `${rs(i.quoted.total)}, additional discount ${rs(i.quoted.disc)}` : ''], ['Reverse charge', i.rcm ? 'Yes' : ''], ['IRN', i.irn?.irn], ['Sent on', fdate(i.sent)]]))}${card('Items', lineRows(i))}${i.notes ? card('Notes', h`<p class="pre-w">${i.notes}</p>`) : ''}${i.terms ? card('Terms and conditions', h`<p class="pre-w">${i.terms}</p>`) : ''}</div>
      <aside>${card('Amount', sumBox(i, fin ? [...(i.credited ? [['Credit notes', '-' + rs(i.credited)]] : []), ...(i.paid ? [['Received, with TDS', '-' + rs(i.paid)]] : []), [b < 0 ? 'To be refunded' : 'Balance due', h`<span class="${b > 0 ? 'hot' : ''}">${rs(Math.abs(b))}</span>`]] : []))}
      ${pays.length ? card('Payments', h`<ul class="mini">${pays.map(p => { const amt = [...p.allocs, ...p.applied].filter(a => a.inv === id).reduce((n, a) => n + a.amt, 0); return h`<li><a href="#/payment/${p.id}">${p.no}</a><span>${O.when(p)}<br>${O.modeText(p)}</span><b>${p.kind === 'refund' ? '-' + rs(p.amount) : rs(amt)}</b></li>`; })}</ul>`) : ''}
      ${cr.length ? card('Credit notes', h`<ul class="mini">${cr.map(c => h`<li><a href="#/credit/${c.id}">${c.no}</a><span>${c.status === 'cancelled' ? 'Cancelled' : fdate(c.date)}</span><b>${rs(c.t.total)}</b></li>`)}</ul>`) : ''}${proofCard(i)}</aside></div>`.s;
  };
  draw(); return draw;
};
export const creditPage = (root, { id }) => {
  const draw = () => {
    const c = get('credits', id); if (!c) return missing(root, 'credit note', '#/credits');
    root.innerHTML = h`${head(c.no, h`${btn('PDF', 'pdf', { icon: 'eye', id: 'credit:' + id })}${histBtn('credits', id)}${c.status === 'final' ? h`${may('cancel') && can('invoices', 2) ? btn('Cancel credit note', 'cancelCredit', { icon: 'ban', id }) : ''}${btn('Share', 'share', { kind: 'main', icon: 'share-2', id: 'credit:' + id })}` : ''}`, { back: '#/credits', pill: c.status === 'cancelled' ? ['Cancelled', 'bad'] : ['Finalised', 'info'] })}
    ${c.cancel ? h`<p class="note bad">Cancelled on ${fdate(c.cancel.date)}. Reason: ${c.cancel.reason}</p>` : ''}<div class="cols"><div>${card('', facts([['Client', h`<a href="#/client/${c.clientId}">${c.client.name}</a>`], ['Date', fdate(c.date)], ['Against invoice', h`<a href="#/invoice/${c.invId}">${c.invNo}</a>`], ['Reason', c.reason], ['Place of supply', stateName(c.pos)]]))}${card('Items', table([['Description', 'wide'], ['SAC'], ['Taxable', 'n'], ['Tax', 'n']], c.lines.map(l => [l.desc, l.sac, rs(l.v.taxable), rs(l.v.tax)]), { cls: 'cards' }))}</div><aside>${card('Amount', sumBox(c))}</aside></div>`.s;
  }; draw(); return draw;
};
const KIND = { quote: 'quotes', invoice: 'invoices', credit: 'credits', receipt: 'payments', proforma: 'quotes' };
export const forPdf = (type, id) => { const d = get(KIND[type], id); if (d.status !== 'draft') return d; if (!d.clientId || !d.lines.length) throw new Note('Select a client and add at least one item to see the preview.'); return O.freezePreview(d); };
A.pdf = el => { const [t, id] = el.dataset.id.split(':'); return viewPdf(t, forPdf(t, id)); };
A.share = el => { const [t, id] = el.dataset.id.split(':'), d = get(KIND[t], id); if (t === 'receipt') return sendReceipt(d); return share(t, d, t, ['quote', 'invoice', 'credit'].includes(t) && can(t === 'quote' ? 'quotes' : 'invoices', 2) ? () => O.markSent(KIND[t], d)?.catch(() => { }) : null); };
A.remind = el => share('invoice', get('invoices', el.dataset.id), 'reminder');
export const finaliseFlow = async (col, d) => {
  const e = O.check(col, d); if (e.length) { await problems(e); return null; }
  const t = O.totals(d).t.total, inv = col === 'invoices', last = inv && all('invoices').filter(i => i.seq).sort((a, b) => b.seq - a.seq)[0];
  const late = last && d.date < last.date ? ` The invoice date is earlier than the last invoice (${last.no}, ${fdate(last.date)}). Please check it.` : '';
  if (!(await ask({ title: `Finalise ${inv ? 'invoice' : 'quotation'} for ${rs(t)}?`, text: `It gets its official number and can no longer be edited.${late}`, ok: 'Finalise', cancel: 'Go back' }))) return null;
  const r = await (inv ? O.finaliseInvoice(d) : O.finaliseQuote(d)); tick(r.no); return r;
};
export const tick = (no, text = 'saved') => { const el = document.createElement('div'); el.className = 'tick'; el.setAttribute('role', 'status'); el.innerHTML = h`<svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24"/><path d="M15 27l8 8 15-17"/></svg><b>${no} ${text}</b>`.s; document.body.append(el); setTimeout(() => el.classList.add('gone'), 1300); setTimeout(() => el.remove(), 1600); };
A.finalise = async el => { const [col, id] = el.dataset.id.split(':'); if (ls.get(`draft-${col}-${id}`)) { toast('This draft has unsaved changes. Please check them, then finalise.'); return go(`#/${col.slice(0, -1)}/${id}/edit`); } const r = await finaliseFlow(col, clone(get(col, id))); if (r) ls.set(`draft-${col}-${id}`, null); };

A.quoteMore = async el => {
  const id = el.dataset.id, q = get('quotes', id), ed = can('quotes', 2), open = ['final', 'accepted', 'rejected'].includes(q.status) && !q.next;
  const m = await menu(q.no, [...(ed && open ? [['revise', 'Revise', 'pencil', 'Saves a new version. This one stays unchanged.']] : []), ['proforma', 'Proforma invoice PDF', 'scroll-text', 'For an advance payment. Not a tax invoice.'], ...(ed ? [['copy', 'Copy to a new quotation', 'copy']] : []), ...(ed && open && q.status !== 'accepted' ? [['accepted', 'Mark as accepted', 'check']] : []), ...(ed && open && q.status !== 'rejected' ? [['rejected', 'Mark as rejected', 'x']] : []), ...(may('audit') ? [['hist', 'History', 'history']] : []), ...delItem('quotes')]);
  if (m === 'del') return A.del({ dataset: { id: 'quotes:' + id } });
  if (m === 'proforma') { const w = await menu('Proforma invoice', [['pdf', 'View PDF', 'eye'], ['share', 'Share', 'share-2']]); if (w === 'pdf') return viewPdf('proforma', q); if (w) return share('proforma', q, 'quote'); }
  if (m === 'hist') return A.history({ dataset: { id: 'quotes:' + id } });
  if (m === 'revise') { startDraft('quotes', reviseDraft(q)); }
  if (m === 'copy') { startDraft('quotes', { ...blankFrom(q), id: uid(), vertical: q.vertical }); }
  if (m === 'accepted') { await O.quoteStatus(id, 'accepted'); toast('Marked as accepted.'); }
  if (m === 'rejected') { const r = await needReason('Mark as rejected?', 'You can still revise it later.', 'Mark as rejected'); if (r) { await O.quoteStatus(id, 'rejected', { reason: r }); toast('Marked as rejected.'); } }
};
const strip = l => { const { v, ql, ...x } = l; return { ...x, id: uid() }; };
export const blankFrom = d => ({ status: 'draft', clientId: d.clientId, date: today(), validTill: '', due: '', pos: d.pos, posSet: true, lines: d.lines.map(strip), discType: d.discType || 'pct', disc: d.disc || 0, rcm: !!d.rcm, subject: d.subject || '', bankId: get('banks', d.bankId) ? d.bankId : O.defaultBank(), terms: d.terms || '', notes: d.notes || '' });
const reviseDraft = q => ({ ...blankFrom(q), id: uid(), vertical: q.vertical, lines: q.lines.map(l => { const { v, ...x } = l; return x; }), root: q.root, rev: q.rev + 1, prevId: q.id, prevNo: q.no, prevTotal: q.t.total, reason: '', ...(settings().validDays ? { validTill: addDays(today(), settings().validDays) } : {}) });
const startDraft = (col, d) => { ls.set(`draft-${col}-${d.id}`, d); go(`#/${col.slice(0, -1)}/${d.id}/edit`); };

// ---------- the customer returns with a quotation ----------
A.accept = el => acceptFlow(get('quotes', el.dataset.id));
export const acceptFlow = async q => {
  if (q.status === 'billed') { toast('This quotation is already billed.'); return go('#/invoice/' + q.invs[0].id); }
  if (O.qStatus(q)[0] === 'Expired') {
    const m = await menu(`${q.no} expired on ${fdate(O.validTill(q))}`, [['renew', 'Renew at the same rates', 'refresh-cw', 'Choose a new validity date'], ...(can('quotes', 2) ? [['rates', 'Use current rates', 'receipt-indian-rupee', 'Makes a revision with the rates in your services list']] : [])]);
    if (!m) return;
    if (m === 'renew') { const r = await ask({ title: 'Renew quotation', ok: 'Renew', fields: [{ k: 'd', l: 'Valid till', t: 'date', req: true, v: addDays(today(), +settings().validDays || 7), check: v => v < today() ? 'Choose today or a later date.' : '' }] }); if (!r) return; await O.quoteStatus(q.id, q.status, { renewed: r.d }); q = { ...get('quotes', q.id) }; }
    else { const d = reviseDraft(q); let n = 0; d.lines.forEach(l => { const s = get('services', l.serviceId); if (s?.rate != null && s.rate !== l.rate) { l.rate = s.rate; n++; } }); d.reason = 'Quotation expired, current rates used'; startDraft('quotes', d); toast(n ? `${n} rate${n > 1 ? 's' : ''} updated. Please check and finalise.` : 'No rate has changed in the services list. Please check the rates and finalise.'); return; }
  }
  const part = q.status === 'part-billed', bill = can('invoices', 2);
  const m = part ? 'some' : await menu('Customer accepted', [...(bill ? [['same', 'Same amount', 'check', `Create the invoice for ${rs(q.t.total)}`]] : [['mark', 'Accepted at the same amount', 'check', 'The invoice is made by someone with invoice access']]), ...(can('quotes', 2) ? [['less', 'Revised amount', 'percent', 'Extra discount, or the final agreed amount']] : []), ...(bill ? [['some', 'Only some items', 'split', 'The rest stays open in the quotation']] : [])]);
  if (!m) return;
  if (m === 'less') return reviseAmount(q);
  if (m !== 'some' && q.status !== 'accepted') await O.quoteStatus(q.id, 'accepted');
  if (m === 'mark') return toast('Marked as accepted.');
  if (m === 'same') return startDraft('invoices', withDue(O.invoiceFrom(get('quotes', q.id), null)));
  const rows = q.lines.filter(l => O.left(q, l) > 0);
  const s = sheet({ title: 'Choose what to bill', body: h`<p class="hint">Change the quantity to bill a part, for example one month of three.</p><div class="picks">${rows.map(l => h`<div class="pickrow"><label class="check"><input type="checkbox" checked data-c="${l.id}"><span><b>${l.desc.split('\n')[0]}</b><small>${milliStr(O.left(q, l))} ${l.unit} left at ${rs(l.rate)}</small></span></label><label class="mini-in"><input type="text" inputmode="decimal" class="num" value="${milliStr(O.left(q, l))}" data-q="${l.id}" aria-label="Quantity to bill"><small>${l.unit}</small></label></div>`)}</div>`, foot: h`<button type="button" class="btn ghost" data-close>Cancel</button><button type="button" class="btn main" data-go>Continue to invoice</button>` });
  $('[data-go]', s.el).onclick = ev => run(ev.currentTarget, async () => {
    const p = {}; for (const l of rows) if ($(`[data-c="${l.id}"]`, s.el).checked) { const v = toMilli($(`[data-q="${l.id}"]`, s.el).value); if (!v || v < 0 || v > O.left(q, l)) throw new Note(`Enter a quantity up to ${milliStr(O.left(q, l))} for "${l.desc.split('\n')[0]}".`); p[l.id] = v; }
    if (!Object.keys(p).length) throw new Note('Select at least one item.'); s.close(); startDraft('invoices', withDue(O.invoiceFrom(q, p)));
  });
};
export const withDue = d => ({ ...d, due: settings().dueDays !== '' ? addDays(d.date, +settings().dueDays) : '' });
const reviseAmount = q => {
  const base = { ...q, lines: q.lines }, F = [{ k: 'how', l: 'How is the new amount agreed?', t: 'radio', v: 'final', o: [['final', 'Final agreed amount', 'Including GST. The app works out the discount.'], ['amt', 'Extra discount in ₹', 'Before GST'], ['pct', 'Extra discount in %', 'Before GST']] }, { k: 'val', l: 'Final amount', req: true }, { k: 'reason', l: 'Reason', req: true, v: 'Final price agreed with the customer', max: 200 }];
  const plan = (how, v) => {
    const cur = q.t.docDisc, room = q.t.sub - cur; let disc;
    if (how === 'final') { const x = toPaise(v); if (!x) return 'Enter the final amount.'; if (x >= q.t.total) return `Enter an amount below the quoted ${rs(q.t.total)}.`; disc = discountForTotal({ lines: base.lines, intra: q.intra, rcm: q.rcm, roundOff: q.ro }, x); }
    else { const x = how === 'amt' ? toPaise(v) : toBps(v); if (!x || x < 0) return 'Enter the extra discount.'; if (how === 'pct' && x > 10000) return 'This cannot be more than 100%.'; disc = cur + (how === 'amt' ? x : mulDiv(room, x, 10000)); }
    if (disc == null || disc >= q.t.sub) return 'The discount is more than the quotation amount.';
    return { disc, t: calc({ lines: base.lines, intra: q.intra, rcm: q.rcm, roundOff: q.ro, discType: 'amt', disc }).t };
  };
  formSheet({
    title: 'Revised amount', ok: 'Save revision', fields: F, below: h`<div class="flow" data-flow></div>`,
    ready: (f, s) => { const up = () => { const how = f.elements.how.value; $('[data-f="val"] label', f).firstChild.textContent = how === 'final' ? 'Final amount in ₹, with GST' : how === 'amt' ? 'Extra discount in ₹' : 'Extra discount in %'; const p = plan(how, f.elements.val.value); $('[data-flow]', s.el).innerHTML = h`<div><small>Quoted amount</small><b>${rs(q.t.total)}</b></div><div><small>Additional discount</small><b>${p.t ? '-' + rs(q.t.total - p.t.total) : '-'}</b></div><div class="hotb"><small>Final amount</small><b>${p.t ? rs(p.t.total) : '-'}</b></div>`.s; }; f.elements.val.inputMode = 'decimal'; f.addEventListener('input', up); up(); },
    onSave: async (v, s, f) => {
      const p = plan(v.how, v.val); if (typeof p === 'string') { setErr(f, 'val', p); return false; }
      const d = { ...reviseDraft(q), discType: 'amt', disc: p.disc, reason: v.reason, validTill: O.validTill(q) && O.validTill(q) >= today() ? O.validTill(q) : '' };
      const e = O.check('quotes', d); if (e.length) throw new Note(e[0]);
      const r = await O.finaliseQuote(d); s.dirty = false; s.close(); tick(r.no); await go('#/quote/' + r.id);
      const m = await menu(`${r.no} saved for ${rs(p.t.total)}`, [...(can('invoices', 2) ? [['bill', 'Create the invoice now', 'receipt-indian-rupee']] : []), ['share', 'Share the revised quotation', 'share-2'], ['later', 'Do this later', 'x']]);
      if (m === 'bill') { await O.quoteStatus(r.id, 'accepted'); startDraft('invoices', withDue(O.invoiceFrom(get('quotes', r.id), null))); } else if (m === 'share') A.share({ dataset: { id: 'quote:' + r.id } });
    }
  });
};

// ---------- invoice actions ----------
A.receive = el => receiveSheet({ inv: el.dataset.id });
A.refundInv = el => refundSheet({ inv: el.dataset.id });
A.irn = async el => {
  const i = get('invoices', el.dataset.id), v = await ask({ title: 'E-invoice details', ok: 'Save', values: i.irn || {}, fields: [{ k: 'irn', l: 'IRN (64 characters)', req: true, w: 2, max: 64, check: x => /^[0-9a-fA-F]{64}$/.test(x) ? '' : 'The IRN must have exactly 64 letters and digits.' }, { k: 'ack', l: 'Acknowledgement number', max: 20 }, { k: 'date', l: 'Acknowledgement date', t: 'date' }, { k: 'qr', l: 'Signed QR code text', t: 'area', max: 3000, hint: 'Copy it from the e-invoice portal file. It is printed as a QR code.' }] });
  if (v) { const { tx } = await import('./store.js'); await tx(async t => { t.patch('invoices', i.id, { irn: v }); t.log('E-invoice details added', 'invoices', i.id, i.no); }); toast('E-invoice details saved.'); }
};
A.invoiceMore = async el => {
  const id = el.dataset.id, i = get('invoices', id), fin = i.status === 'final', b = balance(i);
  const m = await menu(i.no, [...(fin && b > 0 ? [['remind', 'Payment reminder', 'bell', 'WhatsApp message with the balance and UPI link']] : []), ...(fin && i.credited < i.t.total ? [['credit', 'Credit note', 'file-minus', 'Reduce or reverse this invoice']] : []), ...(fin && settings().einv !== 'no' ? [['irn', 'E-invoice details', 'hash']] : []), ['copy', 'Repeat as a new invoice', 'copy'], ...(opt('recur') && can('settings', 2) ? [['every', 'Make this every month', 'repeat', 'A draft is made by itself on the day you choose']] : []), ...(fin && may('cancel') ? [['cancel', 'Cancel invoice', 'ban', 'The number stays in the records'], ['redo', 'Cancel and make a corrected copy', 'rotate-ccw']] : []), ...(may('audit') ? [['hist', 'History', 'history']] : [])]);
  if (m === 'every') return recurFrom(i); if (m === 'remind') return share('invoice', i, 'reminder'); if (m === 'credit') return creditSheet(i); if (m === 'irn') return A.irn(el); if (m === 'hist') return A.history({ dataset: { id: 'invoices:' + id } });
  if (m === 'copy') return startDraft('invoices', withDue({ ...blankFrom(i), id: uid(), vertical: i.vertical, po: '', poDate: '' }));
  if (m === 'cancel' || m === 'redo') {
    const old = i.date.slice(0, 7) < today().slice(0, 7), r = await needReason(`Cancel ${i.no}?`, h`The number ${i.no} is not used again.${old ? ' This invoice is from an earlier month. If it is already in a GST return, use a credit note instead and ask your accountant.' : ''}`, 'Cancel invoice'); if (!r) return;
    await O.cancelInvoice(id, r); toast(`${i.no} cancelled.`);
    if (m === 'redo') { const q = i.quoteId && get('quotes', i.quoteId), keep = q && ['accepted', 'part-billed', 'final'].includes(q.status); startDraft('invoices', withDue({ ...blankFrom(i), id: uid(), vertical: i.vertical, po: i.po, poDate: i.poDate, ...(keep ? { quoteId: i.quoteId, quoteNo: i.quoteNo, quoteDate: i.quoteDate, quoted: i.quoted || null, showQuoted: i.showQuoted, lines: i.lines.map(({ v, ...l }) => ({ ...l, id: uid() })) } : {}), discType: 'amt', disc: i.t.docDisc })); }
  }
};
const creditSheet = i => {
  const rows = i.lines.map(l => [l, l.v.taxable - (i.creditedLines?.[l.id] || 0)]).filter(r => r[1] > 0);
  const s = sheet({ title: `Credit note for ${i.no}`, body: h`<form class="form">${field({ k: 'date', l: 'Date', t: 'date', req: true, v: today() })}${field({ k: 'reason', l: 'Reason', req: true, max: 200, list: ['Campaign cancelled', 'Campaign shortened', 'Rate difference', 'Service not provided', 'Discount allowed after billing', 'Mistake in the invoice'] })}</form><div class="bar"><h3>Amount to credit, before GST</h3>${btn('Full amount', '', { kind: 'small', id: 'full' })}</div><div class="picks">${rows.map(([l, r]) => h`<div class="pickrow"><span><b>${l.desc.split('\n')[0]}</b><small>Up to ${rs(r)}</small></span><span class="pre mini-in"><i>₹</i><input type="text" inputmode="decimal" class="num" data-q="${l.id}" aria-label="Amount to credit"></span></div>`)}</div><div data-t></div>`, foot: h`<button type="button" class="btn ghost" data-close>Cancel</button><button type="button" class="btn main" data-go>Finalise credit note</button>` });
  const read = strict => { const p = {}; for (const [l, r] of rows) { const n = $(`[data-q="${l.id}"]`, s.el), v = n.value.trim() === '' ? 0 : toPaise(n.value); if (v == null || v < 0 || v > r) { if (strict) throw new Note(`Enter an amount up to ${rs(r)} for "${l.desc.split('\n')[0]}".`); continue; } p[l.id] = v; } return p; };
  const up = () => { s.dirty = true; $('[data-t]', s.el).innerHTML = sumBox({ ...O.creditCalc(i, read()), intra: i.intra, pos: i.pos, rcm: i.rcm }).s; };
  s.el.addEventListener('input', up); up(); s.dirty = false; $('.bar button', s.el).onclick = () => { rows.forEach(([l, r]) => $(`[data-q="${l.id}"]`, s.el).value = paiseIn(r)); up(); };
  $('form', s.el).onsubmit = e => e.preventDefault();
  $('[data-go]', s.el).onclick = ev => run(ev.currentTarget, async () => { const f = $('form', s.el), reason = f.elements.reason.value.trim(), date = f.elements.date.value; setErr(f, 'reason', reason ? '' : 'Please enter the reason.'); setErr(f, 'date', date ? '' : 'Please enter the date.'); if (!reason || !date) return; const r = await O.creditNote(i.id, read(true), reason, date); s.dirty = false; s.close(); tick(r.no); go('#/credit/' + r.id); });
};
A.cancelCredit = async el => { const c = get('credits', el.dataset.id), r = await needReason(`Cancel ${c.no}?`, 'The invoice balance goes back to what it was.', 'Cancel credit note'); if (r) { await O.cancelCredit(c.id, r); toast(`${c.no} cancelled.`); } };

// ---------- editor ----------
const newDoc = (kind, v, clientId) => ({ id: uid(), status: 'draft', vertical: v, clientId: clientId || '', date: today(), validTill: kind === 'quotes' && settings().validDays !== '' ? addDays(today(), +settings().validDays) : '', due: kind === 'invoices' && settings().dueDays !== '' ? addDays(today(), +settings().dueDays) : '', pos: '', posSet: false, subject: '', lines: [], discType: 'pct', disc: 0, rcm: false, bankId: O.defaultBank(), terms: O.defaultTerms(kind === 'quotes' ? 'quote' : 'invoice'), notes: '', po: '', poDate: '' });
export const editPage = kind => (root, { id, q }) => {
  const one = kind === 'quotes' ? 'quote' : 'invoice', word = kind === 'quotes' ? 'quotation' : 'invoice', back = `#/${kind}`, s = settings();
  const v = q.get('v') === 'dm' ? 'dm' : 'dooh', key = `draft-${kind}-${id ? id : 'new-' + v}`, stash = ls.get(key), saved = id && get(kind, id);
  if (id && !stash && !saved) return missing(root, word, back); if (saved && saved.status !== 'draft') return go(`#/${one}/${id}`);
  let d = stash || (saved ? clone(saved) : newDoc(kind, v, q.get('c'))); if (stash && q.get('c')) d.clientId = q.get('c'); delete d.t;
  const recovered = stash && (saved || !id) && (d.lines.length || d.clientId), dooh = d.vertical === 'dooh', noPrice = new Set();
  if (recovered && !q.get('c')) toast('Your unsaved changes were kept.', { undo: () => { ls.set(key, null); editPage(kind)(root, { id, q }); } , ms: 6000 });
  let timer; const keep = () => { clearTimeout(timer); timer = setTimeout(() => ls.set(key, d), 300); };
  const autoPos = () => {
    if (d.posSet) return; const c = get('clients', d.clientId);
    const to = dooh ? s.doohPos === 'screen' ? get('screens', d.lines.find(l => l.screenId)?.screenId)?.state || '' : s.doohPos === 'client' ? c?.state || '' : '' : c?.state || '';
    if (d.pos !== to) { d.pos = to; const n = $('[name=pos]', root); if (n) n.value = to; }
  };
  const line = (l, i) => h`<article class="line" data-i="${i}"><header><b>Item ${i + 1}</b><span>${btn('Copy', '', { kind: 'small', icon: 'copy', id: 'dup' })}${btn('Remove', '', { kind: 'small', icon: 'trash-2', id: 'del' })}</span></header><div class="lg">
    <div class="fld w4"><label>Description<textarea rows="2" data-k="desc" maxlength="1000">${l.desc}</textarea></label></div>
    ${dooh ? h`<div class="fld w2"><span class="lb">Screen</span><button type="button" class="btn picker" data-scr>${icon('monitor')}<span>${l.screenName ? `${l.screenName}${l.screenState ? ', ' + stateName(l.screenState).replace(/ \(.*/, '') : ''}` : 'Select screen (optional)'}</span></button></div><div class="fld"><label>From<input type="date" data-k="from" value="${l.from || ''}"></label></div><div class="fld"><label>To<input type="date" data-k="to" value="${l.to || ''}"></label></div><p class="spanhint w4" data-span></p><div class="fld"><label>Screens or slots<input type="text" inputmode="decimal" class="num" data-k="count" data-t="num" value="${milliStr(l.count ?? 1000)}"></label></div>` : ''}
    <div class="fld"><label>${dooh ? 'Duration' : 'Quantity'}<input type="text" inputmode="decimal" class="num" data-k="qty" data-t="num" value="${milliStr(l.qty)}"></label></div>
    <div class="fld"><label>Unit<select data-k="unit">${unitOpts(l.unit).map(([a, b]) => h`<option ${a === l.unit ? 'selected' : ''}>${b}</option>`)}</select></label></div>
    <div class="fld"><label>Rate per unit (₹)<input type="text" inputmode="decimal" class="num" data-k="rate" data-t="money" value="${paiseIn(l.rate)}"></label></div>
    <div class="fld duo"><label>Discount<input type="text" inputmode="decimal" class="num" data-k="disc" data-t="disc" value="${l.disc ? l.discType === 'pct' ? bpsStr(l.disc) : paiseIn(l.disc) : ''}"></label><select data-k="discType" aria-label="Discount type"><option value="pct">%</option><option value="amt" ${l.discType === 'amt' ? 'selected' : ''}>₹</option></select></div>
    <div class="fld"><label>GST rate<select data-k="gst" data-t="gst"><option value="">Select</option>${[...new Set([...s.gstRates, ...(l.gst != null ? [l.gst] : [])])].map(r => h`<option value="${r}" ${r === l.gst ? 'selected' : ''}>${bpsStr(r)}%</option>`)}</select></label></div>
    <div class="fld"><label>SAC code<input type="text" inputmode="numeric" data-k="sac" maxlength="8" value="${l.sac || ''}"></label></div>
    <p class="amt">Amount <b data-amt></b></p></div></article>`;
  root.innerHTML = h`${head(d.rev > 0 ? `Revise ${d.prevNo}` : saved ? `Edit ${word}` : `New ${word}`, '', { back: saved ? `#/${one}/${id}` : back, sub: VERT[d.vertical] + (d.quoteNo ? ` · from ${d.quoteNo}` : '') })}
  <div class="cols edit"><div>
    ${card('', h`<div class="form"><div class="fld w2"><span class="lb">Client <em>*</em></span><button type="button" class="btn picker" data-cli>${icon('users')}<span></span></button><small data-clih></small></div>
      ${field({ k: 'date', l: kind === 'quotes' ? 'Quotation date' : 'Invoice date', t: 'date', req: true }, d.date)}${kind === 'quotes' ? field({ k: 'validTill', l: 'Valid till', t: 'date' }, d.validTill) : field({ k: 'due', l: 'Due date', t: 'date' }, d.due)}
      ${field({ k: 'subject', l: dooh ? 'Campaign or subject' : 'Subject', w: 2, max: 150 }, d.subject)}${field({ k: 'pos', l: 'Place of supply (for GST)', t: 'select', w: 2, req: true, o: stateOpts, hint: dooh ? s.doohPos === 'screen' ? 'Set from the state of the screen' : s.doohPos === 'client' ? 'Set from the state of the client' : 'Select it each time, or set the rule in Settings > GST' : 'Set from the state of the client' }, d.pos)}
      ${kind === 'invoices' ? h`${field({ k: 'po', l: 'PO or release order number', max: 50 }, d.po)}${field({ k: 'poDate', l: 'PO date', t: 'date' }, d.poDate)}` : ''}${d.rev > 0 ? field({ k: 'reason', l: 'Reason for this revision', req: true, w: 2, max: 200 }, d.reason) : ''}</div><p class="note warn" data-warn hidden></p>`)}
    <section class="lines"><header><h2>Items</h2></header><div data-lines></div><div class="addl">${btn('Add service', '', { icon: 'plus', kind: 'main', id: 'svc' })}${btn('Add blank item', '', { icon: 'plus', id: 'blank' })}</div></section>
    ${card('Payment details and terms', h`<div class="form">${field({ k: 'bankId', l: 'Bank account to print', t: 'select', blank: 'Do not print', o: live('banks').map(b => [b.id, b.label]) }, d.bankId)}<div class="fld"><span class="lb">Saved terms</span><button type="button" class="btn picker" data-terms>${icon('bookmark')}<span>Insert saved terms</span></button></div>${field({ k: 'terms', l: 'Terms and conditions', t: 'area', rows: 4 }, d.terms)}${field({ k: 'notes', l: 'Notes (printed)', t: 'area', rows: 2, max: 1000 }, d.notes)}${field({ k: 'rcm', l: 'GST is payable under reverse charge', t: 'check', hint: 'Only if your accountant has confirmed it' }, d.rcm)}${d.quoted ? field({ k: 'showQuoted', l: 'Print the quoted amount and additional discount', t: 'check', hint: `${rs(d.quoted.total)} quoted, ${rs(d.quoted.disc)} additional discount` }, d.showQuoted) : ''}</div>`)}
  </div><aside class="sticky">${card('Amount', h`<div class="form one"><div class="fld duo"><label>Discount on the total<input type="text" inputmode="decimal" class="num" name="disc" value="${d.disc ? d.discType === 'pct' ? bpsStr(d.disc) : paiseIn(d.disc) : ''}"></label><select name="discType" aria-label="Discount type"><option value="pct">%</option><option value="amt" ${d.discType === 'amt' ? 'selected' : ''}>₹</option></select></div></div>${btn('Enter the final amount instead', '', { kind: 'small', icon: 'receipt-indian-rupee', id: 'final' })}<div data-sum></div>`)}</aside></div>
  <div class="dock"><span class="dt"><small>Total</small><b data-tot></b></span>${btn('Preview', '', { icon: 'eye', id: 'prev' })}${btn('Save draft', '', { id: 'save' })}${btn('Finalise', '', { kind: 'main', icon: 'check', id: 'fin' })}</div>`.s;
  const L = $('[data-lines]', root);
  const sums = () => {
    const r = O.totals(d); $$('.line', L).forEach((n, i) => { $('[data-amt]', n).textContent = rs(r.lines[i].net); });
    $('[data-sum]', root).innerHTML = sumBox({ ...d, t: r.t, intra: d.pos && d.pos === profile().state }).s; $('[data-tot]', root).textContent = rs(r.t.total);
    const w = $('[data-warn]', root), st = [...new Set(d.lines.map(l => l.screenState).filter(Boolean))], m = [];
    if (dooh && s.doohPos === 'screen' && st.length > 1) m.push('The screens are in different states. GST needs a separate ' + word + ' for each state.'); else if (dooh && s.doohPos === 'screen' && st[0] && d.pos && st[0] !== d.pos) m.push('The place of supply is different from the state of the screen.');
    w.textContent = m.join(' '); w.hidden = !m.length; keep();
  };
  const spanHint = i => { const l = d.lines[i], n = $$('.line', L)[i], x = span(l.from, l.to), t = $('[data-span]', n); if (!t) return; t.textContent = l.from && l.to && l.to < l.from ? 'The end date is before the start date.' : x ? `${x.days} days${x.months ? `, which is ${x.months} month${x.months > 1 ? 's' : ''}${x.extra ? ` and ${x.extra} day${x.extra > 1 ? 's' : ''}` : ''}` : ''}.${l.unit === 'MONTH' && x.extra ? ' Enter the number of months to charge.' : ''}` : ''; };
  const autoQty = i => { const l = d.lines[i], x = span(l.from, l.to); if (!x) return; const v = l.unit === 'DAY' ? x.days * 1000 : l.unit === 'MONTH' && !x.extra ? x.months * 1000 : null; if (v) { l.qty = v; const n = $('[data-k=qty]', $$('.line', L)[i]); n.value = milliStr(v); n.classList.remove('badin'); } };
  const lines = () => { L.innerHTML = d.lines.length ? h`${d.lines.map(line)}`.s : h`<p class="none">No items yet. Add a service from your list, or a blank item.</p>`.s; d.lines.forEach((l, i) => spanHint(i)); sums(); };
  const client = () => { const c = get('clients', d.clientId); $('[data-cli] span', root).textContent = c?.name || 'Select client'; $('[data-clih]', root).textContent = c ? [c.contact, c.phone, c.gstin, stateName(c.state)].filter(Boolean).join(' · ') : ''; };
  client(); lines(); autoPos(); sums();
  const focusLine = () => { const n = $$('.line', L).at(-1); n?.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
  const setLineVal = (n, l, k) => { const t = n.dataset.t, x = n.value.trim(); let v = t === 'num' ? toMilli(x) : t === 'money' ? toPaise(x) : t === 'disc' ? (l.discType === 'pct' ? toBps(x) : toPaise(x)) : t === 'gst' ? (x === '' ? null : +x) : n.value; if (['num', 'money', 'disc'].includes(t)) { const bad = x !== '' && (v == null || v < 0 || (t === 'disc' && l.discType === 'pct' && v > 10000)); n.classList.toggle('badin', bad); if (bad) v = null; if (x === '' && t === 'disc') v = 0; } l[k] = v; };
  L.addEventListener('input', e => { const n = e.target, k = n.dataset.k; if (!k) return; const i = +n.closest('.line').dataset.i, l = d.lines[i]; if (k === 'discType') { l.discType = n.value; setLineVal($('[data-k=disc]', n.closest('.line')), l, 'disc'); } else setLineVal(n, l, k); if (['from', 'to', 'unit'].includes(k) && dooh) { autoQty(i); spanHint(i); } sums(); });
  L.addEventListener('click', e => run(e.target.closest('button'), async () => {
    const b = e.target.closest('button'); if (!b) return; const i = +b.closest('.line').dataset.i, l = d.lines[i];
    if (b.dataset.id === 'del') { d.lines.splice(i, 1); lines(); toast('Item removed.', { undo: () => { d.lines.splice(i, 0, l); if (root.contains(L)) lines(); } }); }
    if (b.dataset.id === 'dup') { const { ql, ...x } = l; d.lines.splice(i + 1, 0, { ...clone(x), id: uid() }); lines(); }
    if (b.hasAttribute('data-scr')) {
      let r = await pick({ title: 'Select screen', ph: 'Search by name or city', none: 'No screens added yet.', items: [...(l.screenId ? [{ id: 'none', title: 'No screen' }] : []), ...live('screens').map(x => ({ id: x.id, title: x.name, sub: [x.city, stateName(x.state), x.size].filter(Boolean).join(' · '), right: x.rate != null ? `${rs(x.rate)}${x.unit ? ' / ' + x.unit : ''}` : '' }))], add: can('master', 2) ? 'Add new screen' : '' });
      if (r === 'new') r = await screenForm(); if (!r) return;
      if (r === 'none') Object.assign(l, { screenId: '', screenName: '', screenState: '' }); else { const x = get('screens', r); Object.assign(l, { screenId: r, screenName: [x.name, x.city].filter(Boolean).join(', '), screenState: x.state }); if (l.rate == null && x.rate != null) { l.rate = x.rate; if (x.unit) l.unit = x.unit; } if (!l.desc.trim()) l.desc = 'Advertising on digital billboard'; }
      autoPos(); lines(); autoQty(i); sums();
    }
  }));
  root.oninput = e => { const n = e.target; if (!n.name || n.closest('.line')) return; if (n.name === 'disc' || n.name === 'discType') { const x = $('[name=disc]', root), ty = $('[name=discType]', root).value; d.discType = ty; const v = x.value.trim() === '' ? 0 : ty === 'pct' ? toBps(x.value) : toPaise(x.value), bad = v == null || v < 0 || (ty === 'pct' && v > 10000); x.classList.toggle('badin', bad); d.disc = bad ? 0 : v; } else { d[n.name] = n.type === 'checkbox' ? n.checked : n.value; if (n.name === 'pos') d.posSet = !!n.value; if (n.name === 'date' && kind === 'invoices' && s.dueDays !== '' && n.value) { d.due = addDays(n.value, +s.dueDays); $('[name=due]', root).value = d.due; } if (n.name === 'date' && kind === 'quotes' && s.validDays !== '' && n.value) { d.validTill = addDays(n.value, +s.validDays); $('[name=validTill]', root).value = d.validTill; } } sums(); };
  const okInputs = () => { const b = $('.badin', root); if (b) { b.focus(); b.scrollIntoView({ block: 'center' }); throw new Note('Please correct the number marked in red.'); } };
  $('[data-cli]', root).onclick = ev => run(ev.currentTarget, async () => { const r = await pickParty('clients'); if (r) { d.clientId = r; client(); autoPos(); sums(); } });
  $('[data-terms]', root).onclick = ev => run(ev.currentTarget, async () => { const r = await pick({ title: 'Saved terms', none: 'No terms saved. Add them in Settings > Terms.', items: live('terms').map(t => ({ id: t.id, title: t.name, sub: t.text.slice(0, 120) })) }); if (r) { const t = $('[name=terms]', root); t.value = [t.value.trim(), get('terms', r).text].filter(Boolean).join('\n'); d.terms = t.value; keep(); } });
  const click = (k, f) => { $(`[data-id="${k}"]`, root).onclick = ev => run(ev.currentTarget, f); };
  click('svc', async () => {
    let r = await pick({ title: 'Add service', ph: 'Search services', none: 'No services added yet.', items: live('services').filter(x => [d.vertical, 'both', undefined].includes(x.vertical)).sort((a, b) => a.name.localeCompare(b.name)).map(x => ({ id: x.id, title: x.name, sub: [x.desc, x.sac && 'SAC ' + x.sac].filter(Boolean).join(' · ').slice(0, 110), right: x.rate != null ? `${rs(x.rate)} / ${x.unit}` : x.unit })), add: can('master', 2) ? 'Add new service' : '' });
    if (r === 'new') r = await serviceForm(null, d.vertical); if (!r) return; const x = get('services', r); d.lines.push({ id: uid(), serviceId: r, desc: x.desc || x.name, sac: x.sac || '', unit: x.unit, rate: x.rate ?? null, gst: x.gst ?? null, qty: 1000, count: 1000, discType: 'pct', disc: 0, ...(dooh ? { from: '', to: '', screenId: '', screenName: '', screenState: '' } : {}) }); lines(); focusLine();
  });
  click('blank', () => { d.lines.push({ id: uid(), desc: '', sac: '', unit: s.units[dooh ? 0 : 2] || s.units[0] || 'ITEM', rate: null, gst: null, qty: 1000, count: 1000, discType: 'pct', disc: 0, ...(dooh ? { from: '', to: '', screenId: '', screenName: '', screenState: '' } : {}) }); lines(); focusLine(); });
  click('final', async () => {
    if (!d.lines.length) throw new Note('Add the items first.'); const b = { ...d, intra: d.pos === profile().state, roundOff: s.roundOff === 'yes' }, full = calc({ ...b, disc: 0 }).t.total;
    const r = await ask({ title: 'Final amount', text: `Total without this discount: ${rs(full)}`, ok: 'Work out the discount', fields: [{ k: 'v', l: 'Final amount, with GST', t: 'money', req: true, check: x => x > full ? `Enter an amount up to ${rs(full)}.` : '' }] }); if (!r) return;
    d.discType = 'amt'; d.disc = discountForTotal(b, r.v); $('[name=discType]', root).value = 'amt'; $('[name=disc]', root).value = paiseIn(d.disc); $('[name=disc]', root).classList.remove('badin'); sums();
  });
  const prevDoc = () => { okInputs(); if (!d.clientId || !d.lines.length) throw new Note('Select a client and add at least one item to see the preview.'); return O.freezePreview(d); };
  click('prev', () => viewPdf(one, prevDoc()));
  click('save', async () => { okInputs(); if (!d.clientId && !d.lines.length) throw new Note('Select a client or add an item before saving.'); await O.saveDraft(kind, d); clearTimeout(timer); ls.set(key, null); toast('Draft saved.'); go(`#/${one}/${d.id}`); });
  click('fin', async () => { okInputs(); const r = await finaliseFlow(kind, d); if (r) { clearTimeout(timer); ls.set(key, null); go(`#/${one}/${r.id}`); } });
};
