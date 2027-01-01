// Sends from a client's page: the receipt of a payment, and a request for a payment that is due. As JPG, PNG or PDF.
import { h, btn, icon, toast, A, formSheet, run } from './ui.js';
import { all, live, get, put, can, settings, profile, Note } from './store.js';
import { rs, inr, fdate, today, balance, uid, phoneDigits } from './core.js';
import * as O from './ops.js';
import { card } from './common.js';
import { rz } from './insight.js';
import { makePdf, pdfName, fill } from './pdf.js';
import { markOf, docOpts } from './stamp.js';
import { shareStaff } from './staff.js';
// One line for one mode, or one line for each part.
export const modeRows = p => O.isSplit(p) ? p.parts.map(x => [x.mode, [rs(x.amount).replace(/\.00$/, ''), O.refOf(x) && 'Ref ' + O.refOf(x, true)].filter(Boolean).join(' · ')]) : [['Mode', p.mode], ['Reference', O.refText(p)]];
export const sendReceipt = p => {
  const ref = p.kind === 'refund', o = docOpts('receipt', p), name = pdfName('receipt', p).replace(/\.pdf$/, '');
  return shareStaff({
    id: p.id, title: ref ? 'REFUND VOUCHER' : p.adv > 0 ? 'RECEIPT VOUCHER' : 'PAYMENT RECEIPT', sub: '', no: p.no, co: p.co, to: { name: p.client.name, job: p.client.contact || '', phone: p.client.phone || '' }, toLabel: ref ? 'REFUNDED TO' : 'RECEIVED FROM',
    kv: [[ref ? 'Voucher no.' : 'Receipt no.', p.no], ['Date', O.when(p)], ...modeRows(p), ['Against', p.allocs.map(a => `${a.no} (${rz(a.amt)})`).join(', ') || p.src?.no || ''], ['Advance', p.adv ? `${rs(p.adv)}, with GST ${rs(p.advTax.cgst + p.advTax.sgst + p.advTax.igst)}` : ''], ['TDS deducted', p.tds ? rs(p.tds) : '']],
    big: [ref ? 'Amount refunded' : 'Amount received', p.amount], more: [], notes: p.notes, mark: p.status === 'cancelled' ? 'REVERSED' : '', sign: '', stamp: markOf('receipt', p), markOn: o.mark, signOn: o.sign, pdf: () => makePdf('receipt', p), file: name, phone: p.client.phone, msg: fill('receipt', p), what: 'client'
  });
};
// ---------- request a payment ----------
const open = id => all('invoices').filter(i => i.clientId === id && balance(i) > 0).sort((a, b) => (a.due || a.date).localeCompare(b.due || b.date));
const spec = (c, q) => {
  const co = profile(), l = q.list ? open(c.id) : [], b = q.bank ? live('banks').find(x => x.def) || live('banks')[0] : null, cut = l.slice(0, 12), rest = l.slice(12), t = today(), late = q.before && q.before < t;
  return {
    title: 'PAYMENT REQUEST', sub: '', no: '', co, to: { name: c.name, job: c.contact || '', phone: c.phone || '' }, toLabel: 'TO', kv: [['Date', fdate(t)], ['Please pay before', fdate(q.before)], ['For', q.what], ['UPI ID', b?.upi], ['Bank', b ? [b.bank, b.branch].filter(Boolean).join(', ') : ''], ['Account name', b?.holder], ['Account number', b?.acno], ['IFSC', b?.ifsc]],
    lines: cut.length ? [...cut.map(i => [`${i.no}, ${fdate(i.date)}${i.due ? `, due ${fdate(i.due)}` : ''}`, inr(balance(i))]), ...(rest.length ? [[`${rest.length} more invoices`, inr(O.sum(rest, balance))]] : [])] : null,
    big: ['Amount to pay', q.amount], more: [], notes: q.note, mark: '', sign: '', stamp: [late ? 'OVERDUE' : 'DUE', q.before ? (late ? 'Since ' : 'By ') + fdate(q.before) : '', late ? '#C62828' : '#B86E00'], markOn: settings().pdfMark === 'all', signOn: settings().pdfSign !== 'off', qr: b?.upi ? { upi: b.upi, name: co.name, amt: q.amount, no: 'Payment' } : null,
    file: `Payment-request-${c.name}-${t}`.replace(/[^\p{L}\p{M}\d._-]+/gu, '-'), phone: c.phone, what: 'client', msg: `Dear ${c.contact || c.name},\nA payment of ${rs(q.amount)} is due${q.what ? ` for ${q.what}` : ''}.${q.before ? `\nPlease pay before ${fdate(q.before)}.` : ''}${cut.length ? `\n${cut.map(i => `${i.no}: ${rs(balance(i))}`).join('\n')}${rest.length ? `\nand ${rest.length} more` : ''}` : ''}${b?.upi ? `\nUPI ID: ${b.upi}` : ''}${q.note ? `\n${q.note}` : ''}\nIf you have paid already, please ignore this message.\nThank you,\n${co.name || ''}`.trim()
  };
};
const asks = c => c?.asks || [], saveAsks = (c, l, act, txt) => put('clients', { ...get('clients', c.id), asks: l }, act, txt);
// Paid when the client has paid at least this amount after the request.
const gotSince = (c, q) => O.sum(all('payments').filter(p => p.clientId === c.id && p.status === 'final' && p.kind === 'in' && (p.ent?.at || 0) > q.at), p => p.amount + (p.tds || 0));
export const askState = (c, q) => q.done ? 'done' : gotSince(c, q) >= q.amount ? 'paid' : q.before && q.before < today() ? 'late' : 'open';
A.askPay = async el => {
  const [cid, aid] = el.dataset.id.split(':'), c = get('clients', cid), old = asks(c).find(x => x.id === aid), l = can('invoices') ? open(cid) : [], due = O.sum(l, balance), keep = can('master', 2);
  formSheet({
    title: old ? `Change the request to ${c.name}` : `Request payment from ${c.name}`, ok: 'Continue', values: old, top: h`<p class="hint">${l.length ? `Unpaid invoices: ${l.length}, ${rs(due)} in all.` : 'This client has no unpaid invoice.'} Only the amount is needed. A request does not change the accounts.</p>`,
    fields: [{ k: 'amount', l: 'Amount to pay', t: 'money', req: true, v: due || '' }, { k: 'before', l: 'Pay before (optional)', t: 'date', hint: 'Printed on the request' }, { k: 'what', l: 'For (optional)', w: 2, max: 120, ph: 'For example: billboard at Park Street, December' }, { k: 'note', l: 'Note (optional)', t: 'area', rows: 2, max: 300 }, ...(l.length ? [{ k: 'list', l: 'Show the unpaid invoices', t: 'check', v: true }] : []), ...(live('banks').length ? [{ k: 'bank', l: 'Show the UPI ID and bank account', t: 'check', v: true }] : []), ...(keep ? [{ k: 'keep', l: 'Remember this request', t: 'check', hint: 'It is listed on the client page, and the bell reminds you on the date', v: true }] : [])],
    onSave: async v => { const q = { ...v, before: v.before || '' }; if (keep && v.keep) { const n = { id: old?.id || uid().slice(0, 10), at: old?.at || Date.now(), amount: v.amount, before: v.before || '', what: v.what, note: v.note, list: !!v.list, bank: !!v.bank, keep: true }; await saveAsks(c, [...asks(c).filter(x => x.id !== n.id), n].slice(-40), old ? 'Changed' : 'Payment requested', `${c.name}, ${rs(v.amount)}`); } setTimeout(() => shareStaff(spec(c, q)), 260); }
  });
};
A.askAgain = el => { const [cid, aid] = el.dataset.id.split(':'), c = get('clients', cid); return shareStaff(spec(c, asks(c).find(x => x.id === aid))); };
A.askDone = async el => { const [cid, aid] = el.dataset.id.split(':'), c = get('clients', cid), l = asks(c); await saveAsks(c, l.map(x => x.id === aid ? { ...x, done: today() } : x), 'Request closed', c.name); toast('The request is closed.', { undo: () => saveAsks(c, l, 'Request opened again', c.name) }); };
A.askDel = async el => { const [cid, aid] = el.dataset.id.split(':'), c = get('clients', cid), l = asks(c); await saveAsks(c, l.filter(x => x.id !== aid), 'Request removed', c.name); toast('The request is removed.', { undo: () => saveAsks(c, l, 'Request restored', c.name) }); };
const PILL = { open: ['Waiting', 'info'], late: ['Date passed', 'bad'], paid: ['Paid', 'good'], done: ['Closed', 'grey'] };
export const asksCard = c => {
  const l = [...asks(c)].sort((a, b) => b.at - a.at), ed = can('master', 2); if (!l.length) return '';
  return card('Payment requests', h`<div class="list flat">${l.slice(0, 10).map(q => { const s = askState(c, q), id = c.id + ':' + q.id; return h`<div class="row askr"><span class="rm"><b>${rs(q.amount)}</b><small>${[q.before ? 'Pay before ' + fdate(q.before) : 'Sent on ' + fdate(new Date(q.at + 198e5).toISOString().slice(0, 10)), q.what].filter(Boolean).join(' · ')}</small></span><span class="r"><span class="pill ${PILL[s][1]}">${PILL[s][0]}</span></span><span class="acs2">${s === 'open' || s === 'late' ? btn('Send again', 'askAgain', { kind: 'small', icon: 'message-circle', id }) : ''}${ed && (s === 'open' || s === 'late') ? h`${btn('Change', 'askPay', { kind: 'small', id })}${btn('Close', 'askDone', { kind: 'small', id })}` : ''}${ed ? btn('Remove', 'askDel', { kind: 'small', id }) : ''}</span></div>`; })}</div>`);
};
// For the bell: requests whose date is today or earlier.
export const askNotes = () => all('clients').flatMap(c => asks(c).filter(q => q.before && q.before <= today() && ['open', 'late'].includes(askState(c, q))).map(q => ({ c, q })));
