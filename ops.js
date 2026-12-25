// Business steps. Every official step runs as one transaction: all of it is saved, or none of it.
import { span, addMonths, addDays, calc, taxOf, docNo, today, uid, clone, gstinError, balance, rs, milliStr, SERIES, STATES, fdate, mulDiv } from './core.js';
import { greeting } from './festive.js';
import { get, all, profile, settings, tx, put, Note } from './store.js';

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

// ---------- money received ----------
export const advLeft = p => p.status === 'final' && p.kind === 'in' ? (p.adv || 0) - (p.advUsed || 0) : 0;
export const receive = p => {
  const id = uid(), c = get('clients', p.clientId), acc = p.account === 'cash' ? 'Cash' : get('banks', p.account)?.label || '';
  return tx(async t => {
    if (!c) throw new Note('Select a client.'); if (p.date > today()) throw new Note('The date cannot be in the future.');
    const credit = p.amount + (p.tds || 0), allocs = []; let used = 0;
    for (const a of p.allocs) if (a.amt > 0) {
      const i = await t.get('invoices', a.inv); if (!i || i.clientId !== c.id || a.amt > balance(i)) throw new Note(`The amount for ${i?.no || 'an invoice'} is more than its balance. Please check it again.`);
      used += a.amt; allocs.push({ inv: i.id, no: i.no, date: i.date, amt: a.amt }); t.patch('invoices', i.id, { paid: (i.paid || 0) + a.amt });
    }
    if (credit <= 0) throw new Note('Enter the amount received.'); if (used > credit) throw new Note('More has been set against invoices than was received.');
    const adv = credit - used; if (adv && (!p.advPos || p.advGst == null)) throw new Note('Enter the place of supply and GST rate for the advance.');
    const seq = await t.next('receipt', 'payments', id), no = docNo('receipt', seq, settings()), intra = p.advPos === profile().state;
    const taxable = adv ? mulDiv(adv, 10000, 10000 + p.advGst) : 0, half = intra ? Math.floor((adv - taxable) / 2) : 0;
    t.set('payments', {
      id, status: 'final', kind: 'in', seq, no, date: p.date, clientId: c.id, client: partySnap(c), co: coSnap(), amount: p.amount, tds: p.tds || 0, mode: p.mode, ref: p.ref || '', account: p.account, accountName: acc, notes: p.notes || '', allocs, adv, advUsed: 0, applied: [],
      ...(adv ? { advPos: p.advPos, advGst: p.advGst, advFor: p.advFor || '', advTax: intra ? { taxable: adv - half * 2, cgst: half, sgst: half, igst: 0 } : { taxable, cgst: 0, sgst: 0, igst: adv - taxable }, intra } : {})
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
  const id = uid();
  return tx(async t => {
    if (r.date > today()) throw new Note('The date cannot be in the future.'); if (!(r.amount > 0)) throw new Note('Enter the refund amount.');
    let c, src;
    if (r.pay) { const p = await t.get('payments', r.pay); if (r.amount > advLeft(p)) throw new Note(`Only ${rs(advLeft(p))} can be refunded.`); c = p.client; src = { pay: p.id, no: p.no }; t.patch('payments', p.id, { advUsed: p.advUsed + r.amount, applied: [...p.applied, { refund: id, no: 'Refund', amt: r.amount, date: r.date }] }); }
    else { const i = await t.get('invoices', r.inv), over = -balance(i); if (r.amount > over) throw new Note(`Only ${rs(Math.max(0, over))} can be refunded.`); c = i.client; src = { inv: i.id, no: i.no }; t.patch('invoices', i.id, { paid: i.paid - r.amount }); }
    const seq = await t.next('receipt', 'payments', id), no = docNo('receipt', seq, settings());
    t.set('payments', { id, status: 'final', kind: 'refund', seq, no, date: r.date, clientId: c.id, client: c, co: coSnap(), amount: r.amount, tds: 0, mode: r.mode, ref: r.ref || '', account: r.account, accountName: r.account === 'cash' ? 'Cash' : get('banks', r.account)?.label || '', notes: r.notes || '', src, allocs: [], adv: 0, advUsed: 0, applied: [] });
    t.log('Refunded', 'payments', id, `${no} · ${rs(r.amount)} · ${c.name}`); return { id, no };
  });
};
export const reversePayment = (id, reason) => tx(async t => {
  const p = await t.get('payments', id); if (p?.status !== 'final') throw new Note('This entry is already reversed.');
  if (p.kind === 'refund') {
    if (p.src.pay) { const a = await t.get('payments', p.src.pay); t.patch('payments', a.id, { advUsed: a.advUsed - p.amount, applied: a.applied.filter(x => x.refund !== id) }); }
    else { const i = await t.get('invoices', p.src.inv); t.patch('invoices', i.id, { paid: i.paid + p.amount }); }
  } else {
    if (p.applied.some(a => a.refund)) throw new Note('Part of this payment was refunded. Reverse the refund first.');
    const by = {}; [...p.allocs, ...p.applied].forEach(a => by[a.inv] = (by[a.inv] || 0) + a.amt);
    for (const [k, amt] of Object.entries(by)) { const i = await t.get('invoices', k); if (i.paid - amt < 0) throw new Note(`A refund is recorded against ${i.no}. Reverse the refund first.`); t.patch('invoices', k, { paid: i.paid - amt }); }
  }
  t.patch('payments', id, { status: 'cancelled', cancel: { date: today(), reason } }); t.log('Reversed', 'payments', id, `${p.no}: ${reason}`);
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
  t.set('vpays', { id, status: 'final', pid, no: p.no, billNo: p.billNo, vendorId: p.vendorId, vendorName: p.vendor.name, date: v.date, amount: v.amount, tds: v.tds || 0, mode: v.mode, ref: v.ref || '', account: v.account, accountName: v.account === 'cash' ? 'Cash' : get('banks', v.account)?.label || '', notes: v.notes || '' });
  t.patch('purchases', pid, { paid: (p.paid || 0) + n }); t.log('Paid', 'purchases', pid, `${p.no} · ${rs(n)}`);
});
export const reverseVpay = (id, reason) => tx(async t => { const v = await t.get('vpays', id); if (v?.status !== 'final') throw new Note('This entry is already reversed.'); const p = await t.get('purchases', v.pid); t.patch('purchases', p.id, { paid: p.paid - v.amount - v.tds }); t.patch('vpays', id, { status: 'cancelled', cancel: { date: today(), reason } }); t.log('Payment reversed', 'purchases', p.id, `${p.no}: ${reason}`); });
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
  all('payments').filter(p => p.clientId === clientId && p.status === 'final').forEach(p => { if (p.kind === 'refund') push(p.date, 'Refund', p.no, p.amount, 0, '#/payment/' + p.id, 2); else { if (p.amount) push(p.date, 'Payment', p.no, 0, p.amount, '#/payment/' + p.id, 2); if (p.tds) push(p.date, 'TDS deducted', p.no, 0, p.tds, '#/payment/' + p.id, 3); } });
  rows.sort((a, b) => a.date.localeCompare(b.date) || a.k - b.k || a.no.localeCompare(b.no)); let bal = 0; rows.forEach(r => r.bal = bal += r.debit - r.credit); return rows;
};
export { sum, SERIES, STATES };
