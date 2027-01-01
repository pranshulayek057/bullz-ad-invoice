// Business steps. Every official step runs as one transaction: all of it is saved, or none of it.
import { span, addMonths, addDays, calc, taxOf, docNo, today, uid, clone, gstinError, balance, rs, milliStr, SERIES, STATES, fdate, mulDiv } from './core.js';
import { greeting } from './festive.js';
import { S, get, all, profile, settings, tx, put, Note } from './store.js';

const sum = (a, f = x => x) => a.reduce((n, x) => n + (f(x) || 0), 0);
export const coSnap = () => { const p = profile(), o = {}; for (const k of ['name', 'brand', 'tagline', 'addr1', 'addr2', 'city', 'pin', 'state', 'gstin', 'pan', 'phone', 'email', 'web', 'logoId', 'signId', 'signName', 'signRole']) o[k] = p[k] || ''; return o; };
export const partySnap = c => { const o = { id: c.id }; for (const k of ['name', 'contact', 'phone', 'email', 'addr1', 'addr2', 'city', 'pin', 'state', 'gstin', 'pan']) o[k] = c[k] || ''; return o; };
const bankSnap = id => { const b = get('banks', id); if (!b) return null; const { label, holder, bank, acno, ifsc, branch, upi } = b; return { id, label, holder, bank, acno, ifsc, branch, upi }; };
export const totals = d => calc({ ...d, intra: !!d.pos && d.pos === (d.co?.state || profile().state), roundOff: d.ro ?? settings().roundOff === 'yes' });

export const check = (kind, d) => {
  const e = [], p = profile(), s = settings(), n = kind === 'quotes' ? 'quotation' : 'invoice';
  if (!p.name || !p.state) e.push('Company name and state are missing. Add them in Settings > Company profile.');
  if (!s.numOk) e.push('Document numbers are not confirmed. Open Settings > Document numbers.');
  if (!s.gstOk) e.push('GST choices are not confirmed. Open Settings > GST.');
  if (!d.clientId) e.push('Select a client.');
  if (!d.date) e.push('Enter the date.'); else if (d.date > today()) e.push('The date cannot be in the future.');
  if (!d.pos) e.push('Select the place of supply.');
  if (!d.lines?.length) e.push('Add at least one item.');
  (d.lines || []).forEach((l, i) => {
    const w = `Item ${i + 1}: `;
    if (!l.desc?.trim()) e.push(w + 'enter a description.'); if (!l.qty) e.push(w + (d.vertical === 'dooh' ? 'enter the duration.' : 'enter the quantity.'));
    if (l.count === 0 || l.count == null) e.push(w + 'enter the number of screens.');
    if (l.rate == null) e.push(w + 'enter the rate.'); if (l.gst == null) e.push(w + 'select the GST rate.'); if (l.from && l.to && l.to < l.from) e.push(w + 'the end date is before the start date.');
    if (kind === 'invoices' && !/^\d{4,8}$/.test(l.sac || '')) e.push(w + 'enter the SAC code (4 to 8 digits).');
  });
  if (kind === 'quotes' && d.validTill && d.validTill < d.date) e.push('"Valid till" is before the quotation date.');
  if (d.rev > 0 && !d.reason) e.push('Enter the reason for this revision.');
  if (kind === 'invoices') {
    if (!p.gstin || gstinError(p.gstin)) e.push('Your company GSTIN is missing or not valid. Check Settings > Company profile.');
    if (!p.addr1) e.push('Your company address is missing. Add it in Settings > Company profile.');
    const c = get('clients', d.clientId); if (c && !c.addr1) e.push(`The address of ${c.name} is missing. Add it on the client's page.`);
    if (d.due && d.due < d.date) e.push('The due date is before the invoice date.');
  }
  if (d.lines?.length && !e.length && totals(d).t.total <= 0) e.push(`The ${n} total must be more than zero.`);
  return e;
};
const freeze = d => {
  const c = get('clients', d.clientId) || d.client, ro = settings().roundOff === 'yes', x = { ...clone(d), co: coSnap(), client: partySnap(c), bank: bankSnap(d.bankId), ro, greet: settings().festGreet ? greeting(d.date) : '' }, r = totals(x);
  x.lines = x.lines.map((l, i) => { const v = r.lines[i]; return { ...l, v: { gross: v.gross, disc: v.disc, share: v.share, taxable: v.taxable, cgst: v.cgst, sgst: v.sgst, igst: v.igst, tax: v.tax, total: v.total } }; });
  x.t = r.t; x.groups = r.groups; x.intra = x.pos === x.co.state; return x;
};
export const freezePreview = d => freeze(d);
export const saveDraft = (kind, d) => { const c = get('clients', d.clientId); return put(kind, { ...d, status: 'draft', client: c ? partySnap(c) : null, t: totals(d).t }, get(kind, d.id) ? 'Draft changed' : 'Draft saved', c?.name || ''); };

export const finaliseQuote = d => {
  const e = check('quotes', d); if (e.length) throw new Note(e[0]);
  const x = freeze(d);
  return tx(async t => {
    const cur = await t.get('quotes', d.id); if (cur && cur.status !== 'draft') throw new Note('This quotation is already finalised.');
    let seq, no;
    if (d.rev > 0) {
      const root = await t.get('quotes', d.root), prev = await t.get('quotes', d.prevId);
      if (!prev || prev.next || !['final', 'accepted', 'rejected'].includes(prev.status)) throw new Note('This quotation was already revised or billed. Open the latest version.');
      seq = root.seq; no = `${root.no}-R${d.rev}`;
      t.patch('quotes', d.prevId, { status: 'revised', next: d.id });
    } else { seq = await t.next(d.vertical, 'quotes', d.id); no = docNo(d.vertical, seq, settings(), today().slice(0, 4)); }
    t.set('quotes', { ...x, status: 'final', seq, no, root: d.root || d.id, rev: d.rev || 0, billed: {}, billedDisc: 0, invs: [], finalised: today() });
    t.log(d.rev > 0 ? 'Revised' : 'Finalised', 'quotes', d.id, `${no} · ${rs(x.t.total)}`);
    return { id: d.id, no };
  });
};
export const quoteStatus = (id, status, more = {}) => tx(async t => {
  const q = await t.get('quotes', id); if (!q || !['final', 'accepted', 'rejected'].includes(q.status)) throw new Note('The status of this quotation can no longer be changed.');
  t.patch('quotes', id, { status, ...more }); t.log(more.renewed ? 'Renewed' : 'Status changed', 'quotes', id, `${q.no}: ${more.renewed ? 'valid till ' + fdate(more.renewed) : status}`);
});
export const markSent = (col, d) => d.sent ? null : tx(async t => { const x = await t.get(col, d.id); if (x && !x.sent) t.patch(col, d.id, { sent: today() }); });
export const left = (q, l) => l.qty - (q.billed?.[l.id] || 0);

// Builds an invoice draft from a quotation. picks: {lineId: quantity} or null for everything left.
export const invoiceFrom = (q, picks) => {
  const s = settings(), lines = []; let disc = 0, everything = true;
  for (const l of q.lines) {
    const rem = left(q, l), qty = picks ? Math.min(picks[l.id] || 0, rem) : rem; if (qty < rem) everything = false; if (qty <= 0) continue;
    const { v, id, ...rest } = l; lines.push({ ...rest, id: uid(), ql: l.id, qty, ...(l.discType !== 'pct' && l.disc ? { disc: mulDiv(l.disc, qty, l.qty) } : {}), sac: l.sac || get('services', l.serviceId)?.sac || '' });
    // A part-billed campaign gets the dates of the part being billed. They can be changed in the draft.
    const x = span(l.from, l.to), done = l.qty - rem, step = l.unit === 'MONTH' ? addMonths : l.unit === 'DAY' ? addDays : null;
    if (qty < l.qty && x && step && qty % 1000 === 0 && done % 1000 === 0 && l.qty === (l.unit === 'DAY' ? x.days : x.extra ? -1 : x.months) * 1000) { const n = lines.at(-1); n.from = step(l.from, done / 1000); n.to = addDays(step(l.from, (done + qty) / 1000), -1); }
    disc += mulDiv(v.share, qty, l.qty);
  }
  if (everything) disc = Math.max(0, q.t.docDisc - (q.billedDisc || 0));
  const root = get('quotes', q.root), whole = everything && !q.invs?.length;
  return {
    id: uid(), status: 'draft', vertical: q.vertical, clientId: q.clientId, date: today(), due: '', pos: q.pos, posSet: true, lines, discType: 'amt', disc, rcm: !!q.rcm, subject: q.subject || '', bankId: q.bankId || defaultBank(), terms: defaultTerms('invoice'), notes: '', po: '', poDate: '',
    quoteId: q.id, quoteNo: q.no, quoteDate: q.date, quoted: whole && root && q.rev > 0 && root.t.total > q.t.total ? { no: root.no, date: root.date, total: root.t.total, disc: root.t.total - q.t.total } : null, showQuoted: !!s.showQuoted
  };
};
export const defaultBank = () => { const b = all('banks').filter(x => !x.arch); return (b.find(x => x.def) || b[0])?.id || ''; };
export const defaultTerms = use => all('terms').filter(x => !x.arch && x.def && (x.use === use || x.use === 'both')).map(x => x.text).join('\n');

export const finaliseInvoice = d => {
  const e = check('invoices', d); if (e.length) throw new Note(e[0]);
  const x = freeze(d);
  return tx(async t => {
    const cur = await t.get('invoices', d.id); if (cur && cur.status !== 'draft') throw new Note('This invoice is already finalised.');
    const q = d.quoteId ? await t.get('quotes', d.quoteId) : null; let qp = null; if (q?.gone) throw new Note('This quotation was deleted. Restore it from Deleted items first.');
    if (d.quoteId) {
      if (!q || !['final', 'accepted', 'part-billed'].includes(q.status)) throw new Note(q?.status === 'billed' ? `Quotation ${q.no} is already billed (${q.invs.map(i => i.no).join(', ')}).` : 'This quotation was revised, rejected or cancelled. Open its latest version and bill from there.');
      const billed = { ...q.billed };
      for (const l of x.lines) if (l.ql) {
        const o = q.lines.find(y => y.id === l.ql); if (!o) continue; billed[l.ql] = (billed[l.ql] || 0) + l.qty;
        if (billed[l.ql] > o.qty) throw new Note(`"${o.desc.split('\n')[0].slice(0, 60)}" has only ${milliStr(o.qty - (q.billed?.[l.ql] || 0))} ${o.unit || ''} left to bill in ${q.no}.`);
      }
      qp = { billed, billedDisc: (q.billedDisc || 0) + x.t.docDisc, status: q.lines.every(l => (billed[l.id] || 0) >= l.qty) ? 'billed' : 'part-billed' };
    }
    const seq = await t.next('invoice', 'invoices', d.id), no = docNo('invoice', seq, settings());
    if (qp) t.patch('quotes', q.id, { ...qp, invs: [...(q.invs || []), { id: d.id, no }] });
    t.set('invoices', { ...x, status: 'final', seq, no, paid: 0, credited: 0, creditedLines: {}, finalised: today() });
    t.log('Finalised', 'invoices', d.id, `${no} · ${rs(x.t.total)}`);
    return { id: d.id, no };
  });
};
export const cancelInvoice = (id, reason) => tx(async t => {
  const i = await t.get('invoices', id); if (i?.status !== 'final') throw new Note('Only a finalised invoice can be cancelled.');
  if (i.paid) throw new Note('A payment is recorded against this invoice. Reverse the payment first, or issue a credit note.'); if (i.credited) throw new Note('A credit note exists for this invoice, so it cannot be cancelled.');
  if (i.quoteId) {
    const q = await t.get('quotes', i.quoteId);
    if (q) {
      const billed = { ...q.billed }; i.lines.forEach(l => { if (l.ql) billed[l.ql] = Math.max(0, (billed[l.ql] || 0) - l.qty); });
      const any = Object.values(billed).some(v => v > 0);
      t.patch('quotes', q.id, { billed, billedDisc: Math.max(0, (q.billedDisc || 0) - i.t.docDisc), invs: (q.invs || []).filter(x => x.id !== id), status: any ? 'part-billed' : 'accepted' });
    }
  }
  t.patch('invoices', id, { status: 'cancelled', cancel: { date: today(), reason } }); t.log('Cancelled', 'invoices', id, `${i.no}: ${reason}`);
});

// parts: {lineId: taxable amount to credit}
export const creditCalc = (i, parts) => {
  const lines = [], rcm = i.rcm; let all0 = true;
  for (const l of i.lines) {
    const rem = l.v.taxable - (i.creditedLines?.[l.id] || 0), x = Math.min(parts[l.id] || 0, rem); if (x < rem) all0 = false; if (x <= 0) continue;
    const tax = taxOf(x, l.gst, i.intra), tt = tax.cgst + tax.sgst + tax.igst;
    lines.push({ id: l.id, desc: l.desc, sac: l.sac, gst: l.gst, v: { taxable: x, ...tax, tax: tt, total: x + (rcm ? 0 : tt) } });
  }
  const t = { taxable: 0, cgst: 0, sgst: 0, igst: 0, tax: 0 }, g = {};
  for (const l of lines) for (const k in t) { t[k] += l.v[k]; const q = g[l.sac + '|' + l.gst] ||= { sac: l.sac, gst: l.gst, taxable: 0, cgst: 0, sgst: 0, igst: 0, tax: 0 }; q[k] += l.v[k]; }
  const exact = t.taxable + (rcm ? 0 : t.tax), max = i.t.total - (i.credited || 0);
  t.total = all0 ? max : Math.min(max, i.ro ? mulDiv(exact, 1, 100) * 100 : exact); t.roundOff = t.total - exact;
  return { lines, t, groups: Object.values(g) };
};
export const creditNote = (invId, parts, reason, date) => {
  const id = uid(), co = coSnap();
  return tx(async t => {
    const i = await t.get('invoices', invId); if (i?.status !== 'final') throw new Note('A credit note can be made only for a finalised invoice.');
    if (date < i.date) throw new Note('The credit note date cannot be before the invoice date.'); if (date > today()) throw new Note('The date cannot be in the future.');
    for (const l of i.lines) if ((parts[l.id] || 0) > l.v.taxable - (i.creditedLines?.[l.id] || 0)) throw new Note('The amount to credit is more than the amount left on this invoice.');
    const r = creditCalc(i, parts); if (r.t.total <= 0) throw new Note('Enter the amount to credit.');
    const seq = await t.next('credit', 'credits', id), no = docNo('credit', seq, settings()), cl = { ...i.creditedLines }; r.lines.forEach(l => cl[l.id] = (cl[l.id] || 0) + l.v.taxable);
    t.set('credits', { id, status: 'final', seq, no, date, invId, invNo: i.no, invDate: i.date, vertical: i.vertical, clientId: i.clientId, client: i.client, co: { ...co }, pos: i.pos, intra: i.intra, rcm: !!i.rcm, reason, ...r });
    t.patch('invoices', invId, { credited: (i.credited || 0) + r.t.total, creditedLines: cl }); t.log('Finalised', 'credits', id, `${no} · ${rs(r.t.total)} · against ${i.no}`);
    return { id, no };
  });
};
export const cancelCredit = (id, reason) => tx(async t => {
  const c = await t.get('credits', id); if (c?.status !== 'final') throw new Note('This credit note is already cancelled.'); const i = await t.get('invoices', c.invId), cl = { ...i.creditedLines };
  c.lines.forEach(l => cl[l.id] = (cl[l.id] || 0) - l.v.taxable);
  t.patch('invoices', i.id, { credited: i.credited - c.t.total, creditedLines: cl }); t.patch('credits', id, { status: 'cancelled', cancel: { date: today(), reason } }); t.log('Cancelled', 'credits', id, `${c.no}: ${reason}`);
});

// ---------- payment modes ----------
// A payment can have several parts in different modes. Old payments, and payments in one mode, have no parts.
export const partsOf = p => p?.parts?.length ? p.parts : [{ mode: p?.mode || '', amount: p?.amount || 0, account: p?.account || '', accountName: p?.accountName || '', ref: p?.ref || '', chq: p?.chq || '' }];
export const isSplit = p => p?.parts?.length > 1;
const whole = v => rs(v).replace(/\.00$/, '');
export const refOf = (x, full) => { const r = x.ref || '', s = /card/i.test(x.mode) && /^\d{4}$/.test(r) ? 'ending ' + r : full || r.length < 11 ? r : r.slice(0, 5) + '…'; return [s, x.chq ? 'dated ' + fdate(x.chq) : ''].filter(Boolean).join(', '); };
// "UPI", or "Cash ₹3,000 · UPI ₹2,000 (Ref 41237…)". With one: true, the reference of a single mode is added too.
export const modeText = (p, full, one) => isSplit(p) ? p.parts.map(x => `${x.mode} ${whole(x.amount)}${refOf(x) ? ` (Ref ${refOf(x, full)})` : ''}`).join(' · ') : (p?.mode || '') + (one && refOf(p) ? ` (Ref ${refOf(p, full)})` : '');
export const refText = p => isSplit(p) ? p.parts.filter(x => refOf(x)).map(x => `${x.mode}: ${refOf(x, true)}`).join(', ') : refOf(p || {}, true);
export const when = x => fdate(x.date) + (x.time ? ', ' + clock(x.time) : '');
export const clock = t => { const h = +t.slice(0, 2); return `${h % 12 || 12}:${t.slice(3, 5)} ${h < 12 ? 'am' : 'pm'}`; };
const accName = a => a === 'cash' ? 'Cash' : get('banks', a)?.label || '';
// The fields that a payment keeps about its mode. total: the parts must add up to it.
export const how = (p, total) => {
  const L = (p.parts || []).map(x => ({ mode: x.mode, amount: x.amount, account: x.account, accountName: accName(x.account), ref: x.ref || '', ...(x.chq ? { chq: x.chq } : {}) })), time = p.time ? { time: p.time } : {};
  if (L.length < 2) return { mode: p.mode, ref: p.ref || '', account: p.account, accountName: accName(p.account), ...(p.chq ? { chq: p.chq } : {}), ...time };
  if (L.some(x => !(x.amount > 0)) || sum(L, x => x.amount) !== total) throw new Note('The parts of the payment do not add up to the total amount.');
  return { mode: [...new Set(L.map(x => x.mode))].join(' + '), ref: '', account: L[0].account, accountName: [...new Set(L.map(x => x.accountName))].join(', '), parts: L, ...time };
};
// For a change: old parts, cheque date and time must be emptied when they are not used any more.
const howNew = (p, total) => ({ parts: [], chq: '', time: '', ...how(p, total) });
const ent = () => ({ ent: { at: Date.now(), by: S.me?.name || '' } });
// What changed, for the history.
const changes = (a, b) => { const t = [['date', x => x.date], ['time', x => x.time ? clock(x.time) : ''], ['amount', x => x.amount], ['tds', x => x.tds || 0], ['mode', x => modeText(x, true, true)], ['accountName', x => x.accountName], ['notes', x => x.notes || ''], ['set', x => (x.allocs || []).map(i => `${i.no} ${whole(i.amt)}`).join(', ')]], n = { ...a, ...b }; return t.map(([k, f]) => ({ k, a: String(f(a) ?? ''), b: String(f(n) ?? '') })).filter(c => c.a !== c.b); };
const day = d => { if (!d) throw new Note('Enter the date.'); if (d > today()) throw new Note('The date cannot be in the future.'); };

// ---------- money received ----------
export const advLeft = p => p.status === 'final' && p.kind === 'in' ? (p.adv || 0) - (p.advUsed || 0) : 0;
const advTax = (adv, p) => { const intra = p.advPos === profile().state, taxable = mulDiv(adv, 10000, 10000 + p.advGst), half = intra ? Math.floor((adv - taxable) / 2) : 0; return { advPos: p.advPos, advGst: p.advGst, advFor: p.advFor || '', advTax: intra ? { taxable: adv - half * 2, cgst: half, sgst: half, igst: 0 } : { taxable, cgst: 0, sgst: 0, igst: adv - taxable }, intra }; };
export const receive = p => {
  const id = uid(), c = get('clients', p.clientId), H = how(p, p.amount);
  return tx(async t => {
    if (!c) throw new Note('Select a client.'); if (p.date > today()) throw new Note('The date cannot be in the future.');
    const credit = p.amount + (p.tds || 0), allocs = []; let used = 0;
    for (const a of p.allocs) if (a.amt > 0) {
      const i = await t.get('invoices', a.inv); if (!i || i.clientId !== c.id || a.amt > balance(i)) throw new Note(`The amount for ${i?.no || 'an invoice'} is more than its balance. Please check it again.`);
      used += a.amt; allocs.push({ inv: i.id, no: i.no, date: i.date, amt: a.amt }); t.patch('invoices', i.id, { paid: (i.paid || 0) + a.amt });
    }
    if (credit <= 0) throw new Note('Enter the amount received.'); if (used > credit) throw new Note('More has been set against invoices than was received.');
    const adv = credit - used; if (adv && (!p.advPos || p.advGst == null)) throw new Note('Enter the place of supply and GST rate for the advance.');
    const seq = await t.next('receipt', 'payments', id), no = docNo('receipt', seq, settings());
    t.set('payments', {
      id, status: 'final', kind: 'in', seq, no, date: p.date, clientId: c.id, client: partySnap(c), co: coSnap(), amount: p.amount, tds: p.tds || 0, ...H, notes: p.notes || '', allocs, adv, advUsed: 0, applied: [], ...ent(),
      ...(adv ? advTax(adv, p) : {})
    });
    t.log('Received', 'payments', id, `${no} · ${rs(p.amount)}${p.tds ? ' + TDS ' + rs(p.tds) : ''} · ${c.name}`); return { id, no };
  });
};
export const applyAdvance = (payId, allocs, date) => tx(async t => {
  const p = await t.get('payments', payId), add = []; let used = 0;
  for (const a of allocs) if (a.amt > 0) { const i = await t.get('invoices', a.inv); if (!i || i.clientId !== p.clientId || a.amt > balance(i)) throw new Note(`The amount for ${i?.no || 'an invoice'} is more than its balance.`); used += a.amt; add.push({ inv: i.id, no: i.no, amt: a.amt, date }); t.patch('invoices', i.id, { paid: (i.paid || 0) + a.amt }); }
  if (!used) throw new Note('Enter the amount to adjust.'); if (used > advLeft(p)) throw new Note(`Only ${rs(advLeft(p))} of this advance is left.`);
  t.patch('payments', payId, { applied: [...p.applied, ...add], advUsed: p.advUsed + used }); t.log('Advance adjusted', 'payments', payId, `${p.no} · ${rs(used)} · ${add.map(a => a.no).join(', ')}`);
});
export const refund = r => {
  const id = uid(), H = how(r, r.amount);
  return tx(async t => {
    if (r.date > today()) throw new Note('The date cannot be in the future.'); if (!(r.amount > 0)) throw new Note('Enter the refund amount.');
    let c, src;
    if (r.pay) { const p = await t.get('payments', r.pay); if (r.amount > advLeft(p)) throw new Note(`Only ${rs(advLeft(p))} can be refunded.`); c = p.client; src = { pay: p.id, no: p.no }; t.patch('payments', p.id, { advUsed: p.advUsed + r.amount, applied: [...p.applied, { refund: id, no: 'Refund', amt: r.amount, date: r.date }] }); }
    else { const i = await t.get('invoices', r.inv), over = -balance(i); if (r.amount > over) throw new Note(`Only ${rs(Math.max(0, over))} can be refunded.`); c = i.client; src = { inv: i.id, no: i.no }; t.patch('invoices', i.id, { paid: i.paid - r.amount }); }
    const seq = await t.next('receipt', 'payments', id), no = docNo('receipt', seq, settings());
    t.set('payments', { id, status: 'final', kind: 'refund', seq, no, date: r.date, clientId: c.id, client: c, co: coSnap(), amount: r.amount, tds: 0, ...H, notes: r.notes || '', src, allocs: [], adv: 0, advUsed: 0, applied: [], ...ent() });
    t.log('Refunded', 'payments', id, `${no} · ${rs(r.amount)} · ${c.name}`); return { id, no };
  });
};
// Takes a payment back out of the invoices and advances.
const undo = async (t, p) => {
  if (p.kind === 'refund') {
    if (p.src.pay) { const a = await t.get('payments', p.src.pay); t.patch('payments', a.id, { advUsed: a.advUsed - p.amount, applied: a.applied.filter(x => x.refund !== p.id) }); }
    else { const i = await t.get('invoices', p.src.inv); t.patch('invoices', i.id, { paid: i.paid + p.amount }); }
  } else {
    if (p.applied.some(a => a.refund)) throw new Note('Part of this payment was refunded. Delete or reverse the refund first.');
    for (const [k, amt] of Object.entries(setAgainst(p))) { const i = await t.get('invoices', k); if (i.paid - amt < 0) throw new Note(`A refund is recorded against ${i.no}. Delete or reverse the refund first.`); t.patch('invoices', k, { paid: i.paid - amt }); }
  }
};
const setAgainst = p => { const by = {}; [...p.allocs, ...p.applied].forEach(a => by[a.inv] = (by[a.inv] || 0) + a.amt); return by; };
export const reversePayment = (id, reason) => tx(async t => {
  const p = await t.get('payments', id); if (p?.status !== 'final') throw new Note('This entry is already reversed.'); await undo(t, p);
  t.patch('payments', id, { status: 'cancelled', cancel: { date: today(), reason } }); t.log('Reversed', 'payments', id, `${p.no}: ${reason}`);
});
// Corrects a payment. The number stays, and the invoice balances follow. v: amount, tds, date, time, mode or parts, notes, allocs, and the details of an advance.
export const editPayment = (id, v) => tx(async t => {
  const p = await t.get('payments', id); if (p?.status !== 'final') throw new Note('This payment was reversed or deleted, so it cannot be changed.'); day(v.date); let n = { date: v.date, amount: v.amount, notes: v.notes || '', ...howNew(v, v.amount) };
  if (p.kind === 'refund') {
    if (!(v.amount > 0)) throw new Note('Enter the refund amount.');
    if (p.src.pay) { const a = await t.get('payments', p.src.pay), max = advLeft(a) + p.amount; if (v.amount > max) throw new Note(`Only ${rs(max)} can be refunded.`); t.patch('payments', a.id, { advUsed: a.advUsed - p.amount + v.amount, applied: a.applied.map(x => x.refund === id ? { ...x, amt: v.amount, date: v.date } : x) }); }
    else { const i = await t.get('invoices', p.src.inv), max = p.amount - balance(i); if (v.amount > max) throw new Note(`Only ${rs(Math.max(0, max))} can be refunded.`); t.patch('invoices', i.id, { paid: i.paid + p.amount - v.amount }); }
  } else {
    const credit = v.amount + (v.tds || 0), allocs = [], was = {}; let used = 0; if (credit <= 0) throw new Note('Enter the amount received.'); p.allocs.forEach(a => was[a.inv] = (was[a.inv] || 0) + a.amt);
    for (const k of new Set([...Object.keys(was), ...v.allocs.filter(a => a.amt > 0).map(a => a.inv)])) {
      const a = v.allocs.find(x => x.inv === k)?.amt || 0, o = was[k] || 0, i = await t.get('invoices', k), no = i?.no || p.allocs.find(x => x.inv === k)?.no || 'an invoice';
      if (a !== o) { if (!i || i.clientId !== p.clientId || (a > o && a > balance(i) + o)) throw new Note(`The amount for ${no} is more than its balance. Please check it again.`); if (i.paid - o + a < 0) throw new Note(`A refund is recorded against ${no}. Delete or reverse the refund first.`); t.patch('invoices', k, { paid: i.paid - o + a }); }
      if (a) { allocs.push({ inv: k, no, date: i?.date || p.allocs.find(x => x.inv === k)?.date || '', amt: a }); used += a; }
    }
    if (used > credit) throw new Note('More has been set against invoices than was received.'); const adv = credit - used, gone = p.advUsed || 0;
    if (adv < gone) throw new Note(`${rs(gone)} of this payment was already used or refunded as an advance, so at least ${rs(gone)} must stay as an advance.`); if (adv && (!v.advPos || v.advGst == null)) throw new Note('Enter the place of supply and GST rate for the advance.');
    n = { ...n, tds: v.tds || 0, allocs, adv, ...(adv ? advTax(adv, v) : {}) };
  }
  const c = changes(p, n); t.patch('payments', id, n); t.log('Changed', 'payments', id, `${p.no}${n.amount !== p.amount ? ` · ${rs(p.amount)} → ${rs(n.amount)}` : ''}`, c);
});
const gone = why => ({ gone: Date.now(), goneBy: S.me?.name || '', goneWhy: why || '' }), back = { gone: '', goneBy: '', goneWhy: '' };
export const deletePayment = (id, why) => tx(async t => { const p = await t.get('payments', id); if (!p || p.gone) throw new Note('This payment is deleted already.'); if (p.status === 'final') await undo(t, p); t.patch('payments', id, { ...gone(why), ...(p.status === 'final' ? { status: 'deleted' } : {}) }); t.log('Deleted', 'payments', id, `${p.no}, ${p.client.name}, ${rs(p.amount)}${why ? ': ' + why : ''}`); });
export const restorePayment = id => tx(async t => {
  const p = await t.get('payments', id); if (!p?.gone) throw new Note('This payment is not deleted.');
  if (p.status === 'deleted') {
    if (p.kind === 'refund') {
      if (p.src.pay) { const a = await t.get('payments', p.src.pay); if (p.amount > advLeft(a)) throw new Note(`This refund cannot be restored, because ${p.src.no} has no advance left for it.`); t.patch('payments', a.id, { advUsed: a.advUsed + p.amount, applied: [...a.applied, { refund: id, no: 'Refund', amt: p.amount, date: p.date }] }); }
      else { const i = await t.get('invoices', p.src.inv); if (i?.status !== 'final' || p.amount > -balance(i)) throw new Note(`This refund cannot be restored, because ${p.src.no} has no extra amount to refund now.`); t.patch('invoices', i.id, { paid: i.paid - p.amount }); }
    } else for (const [k, amt] of Object.entries(setAgainst(p))) { const i = await t.get('invoices', k); if (i?.status !== 'final' || amt > balance(i)) throw new Note(`This payment cannot be restored, because ${i?.no || 'its invoice'} was paid or changed in another way since then. Please record the payment again.`); t.patch('invoices', k, { paid: (i.paid || 0) + amt }); }
  }
  t.patch('payments', id, { ...back, ...(p.status === 'deleted' ? { status: 'final' } : {}) }); t.log('Restored', 'payments', id, `${p.no}, ${p.client.name}`);
});

// ---------- purchases ----------
export const purchaseCalc = d => { const v = get('vendors', d.vendorId), intra = !!v && v.state === profile().state, r = calc({ lines: d.lines, intra: d.intra ?? intra, rcm: d.rcm }); r.t.roundOff = d.adj || 0; r.t.total += d.adj || 0; return r; };
export const checkPurchase = d => {
  const e = []; if (!d.vendorId) e.push('Select a vendor.'); if (!d.billNo) e.push('Enter the vendor bill number.'); if (!d.billDate) e.push('Enter the bill date.'); else if (d.billDate > today()) e.push('The bill date cannot be in the future.');
  if (!profile().state) e.push('Your company state is missing. Add it in Settings > Company profile.'); if (!settings().numOk) e.push('Document numbers are not confirmed. Open Settings > Document numbers.'); if (!d.lines.length) e.push('Add at least one item.');
  d.lines.forEach((l, i) => { const w = `Item ${i + 1}: `; if (!l.desc?.trim()) e.push(w + 'enter a description.'); if (!l.qty) e.push(w + 'enter the quantity.'); if (l.rate == null) e.push(w + 'enter the rate.'); if (l.gst == null) e.push(w + 'select the GST rate.'); });
  if (!e.length && purchaseCalc(d).t.total <= 0) e.push('The bill total must be more than zero.'); return e;
};
export const finalisePurchase = d => {
  const e = checkPurchase(d); if (e.length) throw new Note(e[0]);
  const v = get('vendors', d.vendorId), intra = v.state === profile().state, r = purchaseCalc({ ...d, intra });
  return tx(async t => {
    const cur = await t.get('purchases', d.id); if (cur && cur.status !== 'draft') throw new Note('This bill is already saved.'); const seq = await t.next('purchase', 'purchases', d.id), no = docNo('purchase', seq, settings());
    t.set('purchases', { ...d, status: 'final', seq, no, vendor: partySnap(v), intra, t: r.t, groups: r.groups, lines: d.lines.map((l, i) => ({ ...l, v: { taxable: r.lines[i].taxable, tax: r.lines[i].tax } })), paid: 0, date: d.date || today() });
    t.log('Saved', 'purchases', d.id, `${no} · ${v.name} · ${rs(r.t.total)}`); return { id: d.id, no };
  });
};
export const owed = p => p.status === 'final' ? p.t.total - (p.paid || 0) : 0;
export const payVendor = (pid, v) => tx(async t => {
  const p = await t.get('purchases', pid), n = v.amount + (v.tds || 0), id = uid(); if (n <= 0) throw new Note('Enter the amount paid.'); if (n > owed(p)) throw new Note(`Only ${rs(owed(p))} is due on this bill.`); if (v.date > today()) throw new Note('The date cannot be in the future.');
  t.set('vpays', { id, status: 'final', pid, no: p.no, billNo: p.billNo, vendorId: p.vendorId, vendorName: p.vendor.name, date: v.date, amount: v.amount, tds: v.tds || 0, ...how(v, v.amount), notes: v.notes || '', ...ent() });
  t.patch('purchases', pid, { paid: (p.paid || 0) + n }); t.log('Paid', 'purchases', pid, `${p.no} · ${rs(n)}`);
});
export const reverseVpay = (id, reason) => tx(async t => { const v = await t.get('vpays', id); if (v?.status !== 'final') throw new Note('This entry is already reversed.'); const p = await t.get('purchases', v.pid); t.patch('purchases', p.id, { paid: p.paid - v.amount - v.tds }); t.patch('vpays', id, { status: 'cancelled', cancel: { date: today(), reason } }); t.log('Payment reversed', 'purchases', p.id, `${p.no}: ${reason}`); });
export const editVpay = (id, v) => tx(async t => {
  const p = await t.get('vpays', id); if (p?.status !== 'final') throw new Note('This payment was reversed or deleted, so it cannot be changed.'); day(v.date); const b = await t.get('purchases', p.pid), was = p.amount + (p.tds || 0), now = v.amount + (v.tds || 0); if (now <= 0) throw new Note('Enter the amount paid.'); if (now > owed(b) + was) throw new Note(`Only ${rs(owed(b) + was)} is due on this bill.`);
  const n = { date: v.date, amount: v.amount, tds: v.tds || 0, notes: v.notes || '', ...howNew(v, v.amount) }; if (now !== was) t.patch('purchases', b.id, { paid: b.paid - was + now }); t.patch('vpays', id, n); t.log('Payment changed', 'purchases', b.id, `${b.no}${now !== was ? ` · ${rs(was)} → ${rs(now)}` : ''}`, changes(p, n));
});
export const deleteVpay = (id, why) => tx(async t => { const v = await t.get('vpays', id); if (!v || v.gone) throw new Note('This payment is deleted already.'); if (v.status === 'final') { const b = await t.get('purchases', v.pid); t.patch('purchases', b.id, { paid: b.paid - v.amount - (v.tds || 0) }); } t.patch('vpays', id, { ...gone(why), ...(v.status === 'final' ? { status: 'deleted' } : {}) }); t.log('Payment deleted', 'purchases', v.pid, `${v.no} · ${rs(v.amount)}${why ? ': ' + why : ''}`); });
export const restoreVpay = id => tx(async t => { const v = await t.get('vpays', id); if (!v?.gone) throw new Note('This payment is not deleted.'); if (v.status === 'deleted') { const b = await t.get('purchases', v.pid), n = v.amount + (v.tds || 0); if (b?.status !== 'final' || n > owed(b)) throw new Note(`This payment cannot be restored, because the bill ${v.billNo} was paid or cancelled since then. Please record the payment again.`); t.patch('purchases', b.id, { paid: (b.paid || 0) + n }); } t.patch('vpays', id, { ...back, ...(v.status === 'deleted' ? { status: 'final' } : {}) }); t.log('Payment restored', 'purchases', v.pid, v.no); });
export const delRow = gone, undelRow = back, payChanges = changes, payEnt = ent, payNew = howNew;
export const cancelPurchase = (id, reason) => tx(async t => { const p = await t.get('purchases', id); if (p?.status !== 'final') throw new Note('This bill is already cancelled.'); if (p.paid) throw new Note('A payment is recorded for this bill. Reverse the payment first.'); t.patch('purchases', id, { status: 'cancelled', cancel: { date: today(), reason } }); t.log('Cancelled', 'purchases', id, `${p.no}: ${reason}`); });

// ---------- status words ----------
export const validTill = q => q.renewed || q.validTill || '';
export const qStatus = q => ({ draft: ['Draft', 'grey'], accepted: ['Accepted', 'good'], rejected: ['Rejected', 'bad'], billed: ['Billed', 'good'], 'part-billed': ['Part-billed', 'warn'], revised: ['Revised', 'grey'] })[q.status] || (validTill(q) && validTill(q) < today() ? ['Expired', 'bad'] : q.sent ? ['Sent', 'info'] : ['Finalised', 'info']);
export const iStatus = i => { if (i.status === 'draft') return ['Draft', 'grey']; if (i.status === 'cancelled') return ['Cancelled', 'bad']; const b = balance(i); if (b <= 0) return i.credited >= i.t.total ? ['Credited', 'grey'] : ['Paid', 'good']; if (i.due && i.due < today()) return ['Overdue', 'bad']; return i.paid ? ['Part-paid', 'warn'] : ['Unpaid', 'info']; };
export const pStatus = p => p.status === 'draft' ? ['Draft', 'grey'] : p.status === 'cancelled' ? ['Cancelled', 'bad'] : owed(p) <= 0 ? ['Paid', 'good'] : p.due && p.due < today() ? ['Overdue', 'bad'] : p.paid ? ['Part-paid', 'warn'] : ['Unpaid', 'info'];
export const xPaid = x => sum(x.pays || [], p => p.amount);
export const xStatus = x => x.status === 'cancelled' ? ['Cancelled', 'bad'] : xPaid(x) >= x.amount ? ['Paid', 'good'] : xPaid(x) ? ['Part-paid', 'warn'] : ['Unpaid', 'info'];

// ---------- client account ----------
export const ledger = clientId => {
  const rows = [], push = (date, type, no, debit, credit, link, k) => rows.push({ date, type, no, debit, credit, link, k });
  all('invoices').filter(i => i.clientId === clientId && i.status === 'final').forEach(i => push(i.date, 'Invoice', i.no, i.t.total, 0, '#/invoice/' + i.id, 0));
  all('credits').filter(c => c.clientId === clientId && c.status === 'final').forEach(c => push(c.date, 'Credit note', c.no, 0, c.t.total, '#/credit/' + c.id, 1));
  all('payments').filter(p => p.clientId === clientId && p.status === 'final').forEach(p => { if (p.kind === 'refund') push(p.date, isSplit(p) ? 'Refund: ' + modeText(p) : 'Refund', p.no, p.amount, 0, '#/payment/' + p.id, 2); else { if (p.amount) push(p.date, isSplit(p) ? 'Payment: ' + modeText(p) : 'Payment', p.no, 0, p.amount, '#/payment/' + p.id, 2); if (p.tds) push(p.date, 'TDS deducted', p.no, 0, p.tds, '#/payment/' + p.id, 3); } });
  rows.sort((a, b) => a.date.localeCompare(b.date) || a.k - b.k || a.no.localeCompare(b.no)); let bal = 0; rows.forEach(r => r.bal = bal += r.debit - r.credit); return rows;
};
export { sum, SERIES, STATES };
