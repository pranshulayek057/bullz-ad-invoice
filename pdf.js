// PDF designs (A4) and sharing. Every PDF is drawn from the frozen copy saved with the document.
import { docOpts, setDocOpt, markOf, markPic } from './stamp.js';
import { isSplit, modeText, refOf, refText, when } from './ops.js';
import { inr, rs, words, fdate, milliStr, bpsStr, stateName, sgstLabel, balance, today, phoneDigits, VERT, paiseStr } from './core.js';
import { S, settings, profile, loadFile } from './store.js';
import { validTill } from './ops.js';
import { h, sheet, $, $$, raw, run, toast, download, field, btn, icon } from './ui.js';
// Three designs and the colour chosen in Settings > PDF design. Only the look changes: the content always comes from the saved document.
export const DESIGNS = [['classic', 'Classic', 'Black table heads with a coloured total'], ['modern', 'Modern', 'A coloured band at the top and soft rows'], ['minimal', 'Minimal', 'White page with thin lines']];
export const COLOURS = ['#D95700', '#1F5BB5', '#0F7A55', '#8A2BB0', '#B3261E', '#0B6E7C', '#333333'];
let OR = '#D95700', BK = '#141414', LN = '#D9D9D9', HF = BK, HT = '#FFFFFF', TF = OR, TT = '#FFFFFF', ROW = null, LOOK = 'classic'; const GR = '#5C5C5C';
const tint = (c, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * k + 255 * (1 - k)).toString(16).padStart(2, '0')).join('');
export const setLook = (k, c) => { const s = settings(); LOOK = k || s.pdfLook || 'classic'; OR = c || s.pdfColor || '#D95700'; HF = LOOK === 'modern' ? OR : LOOK === 'minimal' ? null : BK; HT = LOOK === 'minimal' ? BK : '#FFFFFF'; TF = LOOK === 'minimal' ? null : OR; TT = LOOK === 'minimal' ? BK : '#FFFFFF'; ROW = LOOK === 'modern' ? tint(OR, .07) : null; };
let lib, fonts = new Set();
const b64 = async f => { const r = await fetch(f); if (!r.ok) throw new Error('offline ' + f); const u = new Uint8Array(await r.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
const need = async text => {
  if (!lib) { await new Promise((ok, no) => { if (window.pdfMake) return ok(); const s = document.createElement('script'); s.src = 'pdfmake.js'; s.onload = ok; s.onerror = () => no(new Error('offline pdf')); document.head.append(s); }); lib = window.pdfMake; }
  const want = ['noto', 'barlow']; if (/[\u0900-\u097f]/.test(text)) want.push('hindi'); if (/[\u0980-\u09ff]/.test(text)) want.push('bengali');
  for (const f of want) if (!fonts.has(f)) {
    const files = f === 'barlow' ? ['barlow.ttf', 'barlow.ttf'] : [f + '-regular.ttf', f + '-bold.ttf'], vfs = {};
    for (const x of new Set(files)) vfs[x] = await b64(x);
    lib.addVirtualFileSystem(vfs); lib.addFonts({ [f]: { normal: files[0], bold: files[1], italics: files[0], bolditalics: files[1] } }); fonts.add(f);
  }
};
// Splits a text into runs, so that Hindi and Bengali names use a font that has those letters.
export const T = s => {
  s = String(s ?? ''); if (!/[\u0900-\u09ff]/.test(s)) return s;
  const r = []; for (const p of s.match(/[\u0900-\u097f\u200c\u200d]+(?:[ ]+[\u0900-\u097f\u200c\u200d]+)*|[\u0980-\u09ff\u200c\u200d]+(?:[ ]+[\u0980-\u09ff\u0964\u200c\u200d]+)*|[^\u0900-\u09ff]+/g) || [s]) r.push({ text: p, font: /[\u0980-\u09ff]/.test(p) ? 'bengali' : /[\u0900-\u097f]/.test(p) ? 'hindi' : 'noto' });
  return r;
};
const tx = (s, o = {}) => ({ text: T(s), ...o });
const addr = p => [p.addr1, p.addr2, [p.city, p.pin].filter(Boolean).join(' - ')].filter(Boolean).join(', ');
const cell = (s, o = {}) => ({ text: typeof s === 'string' ? T(s) : s, ...o });
const head = (s, a = 'right') => ({ text: s, color: HT, bold: true, fontSize: 8, alignment: a, margin: [0, 2, 0, 2] });
const grid = { hLineWidth: (i, n) => i === 0 ? (LOOK === 'minimal' ? .9 : 0) : i === 1 && LOOK === 'minimal' ? .9 : i === n.table.body.length ? .8 : .5, vLineWidth: () => 0, hLineColor: (i, n) => i === n.table.body.length || (i < 2 && LOOK === 'minimal') ? BK : LN, fillColor: i => i === 0 ? HF : ROW && i % 2 === 0 ? ROW : null, paddingTop: () => 4, paddingBottom: () => 4, paddingLeft: () => 5, paddingRight: () => 5 };
const kv = rows => ({ table: { widths: ['auto', '*'], body: rows.filter(r => r[1]).map(([k, v]) => [{ text: k, color: GR, fontSize: 8.5 }, tx(v, { bold: true, fontSize: 8.5, alignment: 'right' })]) }, layout: { hLineWidth: () => 0, vLineWidth: () => 0, paddingTop: () => 1.2, paddingBottom: () => 1.2, paddingLeft: () => 0, paddingRight: () => 0 } });
const party = (title, c) => ({ stack: [{ text: title, color: OR, bold: true, fontSize: 8, margin: [0, 0, 0, 2] }, tx(c.name, { bold: true, fontSize: 11 }), ...(c.contact ? [tx('Attn: ' + c.contact)] : []), ...(addr(c) ? [tx(addr(c))] : []), ...(c.state ? [tx('State: ' + stateName(c.state))] : []), ...(c.gstin ? [{ text: ['GSTIN: ', { text: c.gstin, bold: true }] }] : []), ...(c.pan && !c.gstin ? [tx('PAN: ' + c.pan)] : []), ...(c.phone ? [tx('Phone: ' + c.phone)] : [])], fontSize: 9, lineHeight: 1.12 });
const upiUri = (b, name, amt, no) => b?.upi ? `upi://pay?pa=${encodeURIComponent(b.upi).replace('%40', '@')}&pn=${encodeURIComponent(name)}&am=${paiseStr(amt)}&cu=INR&tn=${encodeURIComponent(no)}` : '';
export const upiLink = (i) => upiUri(i.bank, i.co.name, balance(i), i.no);

const shell = async (co, title, sub, content, o = {}) => {
  const modern = LOOK === 'modern', plainT = LOOK === 'minimal', wide = o.wide ? 842 : 595;
  const logo = await loadFile(co.logoId).catch(() => null), contact = [co.phone, co.email, co.web].filter(Boolean).join('   |   ');
  const mark = S.mode === 'demo' ? 'SAMPLE' : o.mark;
  const def = {
    pageSize: 'A4', ...(o.wide ? { pageOrientation: 'landscape' } : {}), pageMargins: [36, 40, 36, 46], defaultStyle: { font: 'noto', fontSize: 9, color: BK, lineHeight: 1.08 }, info: { title: `${title} ${o.no || ''}`.trim(), author: co.name },
    ...(mark ? { watermark: { text: mark, color: mark === 'CANCELLED' ? '#C62828' : '#777777', opacity: .1, bold: true, font: 'barlow' } } : {}),
    background: (p, size) => plainT ? [] : modern ? [{ canvas: [{ type: 'rect', x: 0, y: 0, w: size.width, h: 8, color: OR }] }] : [{ canvas: [{ type: 'rect', x: 0, y: 0, w: size.width, h: 12, color: BK }, { type: 'rect', x: 0, y: 12, w: size.width, h: 3, color: OR }] }],
    footer: (p, n) => ({ margin: [36, 10, 36, 0], columns: [tx(contact, { fontSize: 7.5, color: GR }), { text: `${o.no ? o.no + '   |   ' : ''}Page ${p} of ${n}`, alignment: 'right', fontSize: 7.5, color: GR, width: 'auto' }] }),
    content: [
      ...(modern ? [{ canvas: [{ type: 'rect', x: 0, y: 0, w: wide, h: 62, color: OR }], absolutePosition: { x: 0, y: 0 } }, { text: title, font: 'barlow', fontSize: 24, color: '#FFFFFF', absolutePosition: { x: 36, y: 18 } }, { columns: [{ width: wide - 72, text: [o.no || '', sub ? (o.no ? '\n' : '') + sub : ''].join(''), alignment: 'right', color: '#FFFFFF', fontSize: 9.5, bold: true }], absolutePosition: { x: 36, y: o.no && sub ? 18 : 25 } }, { text: '', margin: [0, 22, 0, 0] }] : []),
      { columns: [
        { width: '*', stack: [...(logo ? [{ image: logo, fit: [150, 52], margin: [0, 0, 0, 5] }] : co.brand ? [tx(co.brand, { font: /[\u0900-\u09ff]/.test(co.brand) ? undefined : 'barlow', fontSize: 20, color: OR })] : []), tx(co.name, { bold: true, fontSize: 11.5 }), ...(addr(co) ? [tx(addr(co), { fontSize: 8.5, color: GR })] : []), { text: [co.state ? 'State: ' + stateName(co.state) : '', co.gstin ? '   GSTIN: ' : '', { text: co.gstin || '', bold: true, color: BK }, co.pan ? '   PAN: ' + co.pan : ''], fontSize: 8.5, color: GR, margin: [0, 1, 0, 0] }] },
        { width: 'auto', stack: modern ? [] : [{ text: title, font: 'barlow', fontSize: plainT ? 16 : 21, color: plainT ? GR : BK, alignment: 'right', lineHeight: 1 }, ...(sub ? [{ text: sub, fontSize: 8, color: GR, alignment: 'right', margin: [0, 2, 0, 0] }] : [])] }], columnGap: 16 },
      { canvas: [{ type: 'line', x1: 0, y1: 0, x2: wide - 72, y2: 0, lineWidth: modern ? 1.4 : plainT ? .6 : 1, lineColor: modern ? OR : BK }], margin: [0, 9, 0, 9] }, ...content]
  };
  await need(JSON.stringify(def.content) + contact + co.name);
  return def;
};
// Signature and mark of the document that is drawn now.
let OP = { sign: true, pic: null };
const prep = async (type, d, o) => { const q = { ...docOpts(type, d), ...o }, m = q.mark && markOf(type, d); OP = { sign: q.sign, pic: m ? await markPic(m).catch(() => null) : null }; };
const markRow = (a = 'right', m = [0, 7, 0, 0]) => OP.pic ? [{ image: OP.pic.url, width: 52 * OP.pic.r, alignment: a, margin: m }] : [];
const sign = async (co, notes = '', terms = '') => {
  const im = OP.sign && await loadFile(co.signId).catch(() => null), left = [...block('Notes', notes), ...block('Terms and conditions', terms)], n = (notes || '').length + (terms || '').length, lines = `${notes || ''}\n${terms || ''}`.split('\n').length, beside = n < 900 && lines < 16;
  const box = { width: 190, alignment: 'center', margin: [0, 10, 0, 0], stack: [tx('For ' + co.name, { bold: true, fontSize: 9 }), im ? { image: im, fit: [130, 46], alignment: 'center', margin: [0, 5, 0, 3] } : { text: ' ', margin: [0, 32, 0, 0] }, tx(co.signName || 'Authorised signatory', { fontSize: 9 }), ...(co.signName ? [tx(co.signRole || 'Authorised signatory', { fontSize: 8, color: GR })] : [])] };
  return [...(beside ? [] : left), { unbreakable: true, columnGap: 20, columns: [{ width: '*', stack: beside && left.length ? left : [''] }, box] }];
};
const itemTable = d => {
  const dooh = d.vertical === 'dooh', hasDisc = d.lines.some(l => l.v.disc), hasCount = dooh || d.lines.some(l => (l.count ?? 1000) !== 1000);
  const W = [14, '*', ...(hasCount ? [38] : []), 52, 58, ...(hasDisc ? [50] : []), 66, 30];
  return {
    table: {
      headerRows: 1, dontBreakRows: true, widths: W,
      body: [[head('#', 'left'), head('Description', 'left'), ...(hasCount ? [head(dooh ? 'Screens' : 'Count')] : []), head(dooh ? 'Duration' : 'Quantity'), head('Rate (₹)'), ...(hasDisc ? [head('Disc. (₹)')] : []), head('Amount (₹)'), head('GST')],
      ...d.lines.map((l, i) => [cell(String(i + 1), { color: GR }), {
        stack: [tx(l.desc), ...(l.screenName ? [tx(l.screenName + (l.screenState ? ', ' + stateName(l.screenState).replace(/ \(.*/, '') : ''), { fontSize: 8, color: GR })] : []), ...(l.from ? [{ text: `${fdate(l.from)}${l.to ? ' to ' + fdate(l.to) : ''}`, fontSize: 8, color: GR }] : []), ...(l.sac ? [{ text: 'SAC: ' + l.sac, fontSize: 8, color: GR }] : [])]
      }, ...(hasCount ? [cell(milliStr(l.count ?? 1000), { alignment: 'right' })] : []), cell(`${milliStr(l.qty)} ${l.unit || ''}`, { alignment: 'right' }), cell(inr(l.rate), { alignment: 'right' }), ...(hasDisc ? [cell(l.v.disc ? inr(l.v.disc) : '-', { alignment: 'right' })] : []), cell(inr(l.v.gross - l.v.disc), { alignment: 'right', bold: true }), cell(bpsStr(l.gst) + '%', { alignment: 'right' })])]
    }, layout: grid, fontSize: 8.8
  };
};
const taxTable = d => {
  const sg = sgstLabel(d.pos), intra = d.intra, r = (v, o) => cell(inr(v), { alignment: 'right', ...o });
  return { margin: [0, 10, 0, 0], table: { headerRows: 1, dontBreakRows: true, widths: intra ? ['*', 40, 75, 65, 65, 75] : ['*', 40, 90, 80, 90], body: [[head('SAC', 'left'), head('GST'), head('Taxable (₹)'), ...(intra ? [head('CGST (₹)'), head(sg + ' (₹)')] : [head('IGST (₹)')]), head('Total tax (₹)')], ...d.groups.map(g => [cell(g.sac || '-'), cell(bpsStr(g.gst) + '%', { alignment: 'right' }), r(g.taxable), ...(intra ? [r(g.cgst), r(g.sgst)] : [r(g.igst)]), r(g.tax)]), [cell('Total', { bold: true }), '', r(d.t.taxable, { bold: true }), ...(intra ? [r(d.t.cgst, { bold: true }), r(d.t.sgst, { bold: true })] : [r(d.t.igst, { bold: true })]), r(d.t.tax, { bold: true })]] }, layout: grid, fontSize: 8.3 };
};
const totalBox = (d, extra = []) => {
  const t = d.t, rows = [];
  if (t.docDisc) rows.push(['Subtotal', inr(t.sub)], ['Discount', '-' + inr(t.docDisc)]);
  rows.push(['Taxable value', inr(t.taxable)]);
  if (!d.rcm) { if (d.intra) rows.push(['CGST', inr(t.cgst)], [sgstLabel(d.pos), inr(t.sgst)]); else rows.push(['IGST', inr(t.igst)]); }
  if (t.roundOff) rows.push(['Round-off', (t.roundOff > 0 ? '+' : '') + inr(t.roundOff)]);
  const body = rows.map(([a, b]) => [{ text: a, color: GR }, { text: b, alignment: 'right' }]); const k = body.length;
  body.push([{ text: 'Total', bold: true, fontSize: 11, color: TT }, { text: '₹ ' + inr(t.total), bold: true, fontSize: 11, alignment: 'right', color: TT }]);
  extra.forEach(([a, b, bold]) => body.push([{ text: a, color: bold ? BK : GR, bold: !!bold }, { text: b, alignment: 'right', bold: !!bold }]));
  return { table: { widths: ['*', 'auto'], body }, layout: { hLineWidth: i => LOOK === 'minimal' && (i === k || i === k + 1) ? .9 : 0, vLineWidth: () => 0, fillColor: i => i === k ? TF : null, paddingTop: i => i === k ? 5 : 2.2, paddingBottom: i => i === k ? 5 : 2.2, paddingLeft: () => 7, paddingRight: () => 7 }, fontSize: 9 };
};
const bankBox = b => b ? { stack: [{ text: 'Bank details', color: OR, bold: true, fontSize: 8, margin: [0, 0, 0, 2] }, ...[['Account name', b.holder], ['Bank', [b.bank, b.branch].filter(Boolean).join(', ')], ['Account number', b.acno], ['IFSC', b.ifsc], ['UPI ID', b.upi]].filter(r => r[1]).map(([k, v]) => ({ text: [{ text: k + ': ', color: GR }, ...[].concat(T(v))], fontSize: 8.6 }))], margin: [0, 8, 0, 0] } : null;
const block = (t, s) => s ? [{ text: t, color: OR, bold: true, fontSize: 8, margin: [0, 10, 0, 2] }, tx(s, { fontSize: 8.4, lineHeight: 1.18 })] : [];

const greet = d => d.greet ? [{ text: d.greet, color: OR, bold: true, fontSize: 9, alignment: 'center', margin: [0, 14, 0, 0] }] : [];
// The photos that the person chose to add, as the last page.
const proofPage = async i => {
  const f = i.proof?.pdf ? i.proof.files || [] : []; if (!f.length) return []; const im = (await Promise.all(f.map(x => loadFile(x.id).catch(() => null)))).filter(Boolean); if (!im.length) return [];
  const one = im.length === 1, rows = []; for (let n = 0; n < im.length; n += one ? 1 : 2) rows.push({ unbreakable: true, columnGap: 14, margin: [0, 0, 0, 14], columns: im.slice(n, n + (one ? 1 : 2)).map(u => ({ width: '*', image: u, fit: one ? [523, 620] : [254, 300], alignment: 'center' })) });
  return [{ text: 'Proof photos', pageBreak: 'before', color: OR, bold: true, fontSize: 13, margin: [0, 4, 0, 2] }, { text: `Invoice ${i.no || 'draft'}, ${i.client.name}`.replace(/[^\u0000-\u024f₹]/g, ''), color: GR, margin: [0, 0, 0, 12] }, ...rows];
};
// How a payment was made, when it has several parts.
const splitTable = L => { const r = L.some(x => refOf(x)); return { margin: [0, 12, 0, 0], table: { headerRows: 1, widths: ['*', ...(r ? ['*'] : []), '*', 100], body: [[head('Payment mode', 'left'), ...(r ? [head('Reference', 'left')] : []), head('Account', 'left'), head('Amount (₹)')], ...L.map(x => [cell(x.mode), ...(r ? [cell(refOf(x, true) || '-')] : []), cell(x.accountName || '-'), cell(inr(x.amount), { alignment: 'right' })])] }, layout: grid }; };
const makers = {
  async quote(q, o = {}) {
    const pro = o.proforma, vt = validTill(q);
    return shell(q.co, pro ? 'PROFORMA INVOICE' : 'QUOTATION', pro ? 'This is not a tax invoice' : VERT[q.vertical], [
      { columns: [{ width: '*', ...party(pro ? 'BILL TO' : 'QUOTATION FOR', q.client) }, { width: 205, ...kv([[pro ? 'Quotation no.' : 'Quotation no.', q.no || 'Draft'], ['Date', fdate(q.date)], ['Valid till', fdate(vt)], ['Place of supply', stateName(q.pos)]]) }], columnGap: 20 },
      ...(q.subject ? [{ text: ['Subject: ', ...[].concat(T(q.subject)).map(x => typeof x === 'string' ? { text: x, bold: true } : { ...x, bold: true })], margin: [0, 9, 0, 0] }] : []), { text: '', margin: [0, 9, 0, 0] }, itemTable(q),
      { unbreakable: true, margin: [0, 10, 0, 0], columnGap: 20, columns: [{ width: '*', stack: [{ text: 'Amount in words', color: OR, bold: true, fontSize: 8 }, { text: words(q.t.total), fontSize: 9 }, ...(q.rcm ? [{ text: 'GST is payable by the recipient under reverse charge.', fontSize: 8.5, margin: [0, 4, 0, 0] }] : []), ...[bankBox(q.bank)].filter(Boolean)] }, { width: 215, ...totalBox(q) }] },
      ...await sign(q.co, q.notes, q.terms), ...greet(q)], { no: q.no, mark: q.status === 'draft' ? 'DRAFT' : q.status === 'revised' ? 'REVISED' : '' });
  },
  proforma: q => makers.quote(q, { proforma: true }),
  async invoice(i) {
    const bal = i.status === 'final' ? balance(i) : i.t.total, uri = i.status !== 'cancelled' && bal > 0 ? upiUri(i.bank, i.co.name, bal, i.no || '') : '', irn = i.irn?.irn ? i.irn : null, qd = i.showQuoted && i.quoted;
    const extra = []; if (i.credited) extra.push(['Credit notes', '-' + inr(i.credited)]); if (i.paid) extra.push(['Received', '-' + inr(i.paid)]); if (i.paid || i.credited) extra.push([bal < 0 ? 'Refund due' : 'Balance due', '₹ ' + inr(Math.abs(bal)), true]);
    return shell(i.co, 'TAX INVOICE', 'Original for recipient', [
      { columns: [{ width: '*', ...party('BILL TO', i.client) }, { width: 215, ...kv([['Invoice no.', i.no || 'Draft'], ['Invoice date', fdate(i.date)], ['Due date', fdate(i.due)], ['Place of supply', stateName(i.pos)], ['Quotation', i.quoteNo ? `${i.quoteNo}, ${fdate(i.quoteDate)}` : ''], ['PO / release order', [i.po, fdate(i.poDate)].filter(Boolean).join(', ')], ['Reverse charge', i.rcm ? 'Yes' : 'No']]) }], columnGap: 20 },
      ...(irn ? [{ margin: [0, 8, 0, 0], columnGap: 12, columns: [{ width: '*', stack: [{ text: 'E-invoice', color: OR, bold: true, fontSize: 8 }, { text: 'IRN: ' + irn.irn.replace(/(.{32})/g, '$1 '), fontSize: 8 }, { text: `Ack. no.: ${irn.ack || '-'}     Ack. date: ${fdate(irn.date) || '-'}`, fontSize: 8 }] }, ...(irn.qr ? [{ width: 'auto', qr: irn.qr, fit: 96, eccLevel: 'L' }] : [])] }] : []),
      ...(i.subject ? [{ text: ['Subject: ', ...[].concat(T(i.subject)).map(x => typeof x === 'string' ? { text: x, bold: true } : { ...x, bold: true })], margin: [0, 9, 0, 0] }] : []), { text: '', margin: [0, 9, 0, 0] }, itemTable(i),
      { unbreakable: true, margin: [0, 10, 0, 0], columnGap: 20, columns: [{ width: '*', stack: [{ text: 'Amount in words', color: OR, bold: true, fontSize: 8 }, { text: words(i.t.total), fontSize: 9 }, ...(i.rcm ? [{ text: `GST of ₹ ${inr(i.t.tax)} is payable by the recipient under reverse charge.`, fontSize: 8.5, margin: [0, 4, 0, 0] }] : []), ...(qd ? [{ text: `Quoted amount ₹ ${inr(qd.total)} (${qd.no}).  Additional discount ₹ ${inr(qd.disc)}.  Final amount ₹ ${inr(i.t.total)}.`, fontSize: 8.5, margin: [0, 5, 0, 0] }] : []), { columnGap: 10, columns: [{ width: '*', stack: [bankBox(i.bank) || ''] }, ...(uri ? [{ width: 76, stack: [{ qr: uri, fit: 72, eccLevel: 'M', margin: [0, 8, 0, 2] }, { text: 'Scan to pay by UPI', fontSize: 6.8, color: GR }] }] : [])] }] }, { width: 215, stack: [totalBox(i, extra), ...markRow()] }] },
      { ...taxTable(i), unbreakable: i.groups.length < 15 }, ...await sign(i.co, i.notes, i.terms), ...greet(i), ...await proofPage(i)], { no: i.no, mark: i.status === 'draft' ? 'DRAFT' : i.status === 'cancelled' ? 'CANCELLED' : '' });
  },
  async credit(c) {
    return shell(c.co, 'CREDIT NOTE', '', [
      { columns: [{ width: '*', ...party('ISSUED TO', c.client) }, { width: 215, ...kv([['Credit note no.', c.no], ['Date', fdate(c.date)], ['Against invoice', `${c.invNo}, ${fdate(c.invDate)}`], ['Place of supply', stateName(c.pos)], ['Reverse charge', c.rcm ? 'Yes' : 'No']]) }], columnGap: 20 },
      { text: [{ text: 'Reason: ', color: GR }, ...[].concat(T(c.reason))], margin: [0, 9, 0, 9] },
      { table: { headerRows: 1, dontBreakRows: true, widths: [14, '*', 60, 80, 40, 80], body: [[head('#', 'left'), head('Description', 'left'), head('SAC'), head('Taxable (₹)'), head('GST'), head('Tax (₹)')], ...c.lines.map((l, n) => [cell(String(n + 1)), tx(l.desc), cell(l.sac || '-', { alignment: 'right' }), cell(inr(l.v.taxable), { alignment: 'right' }), cell(bpsStr(l.gst) + '%', { alignment: 'right' }), cell(inr(l.v.tax), { alignment: 'right' })])] }, layout: grid },
      { unbreakable: true, margin: [0, 10, 0, 0], columnGap: 20, columns: [{ width: '*', stack: [{ text: 'Amount in words', color: OR, bold: true, fontSize: 8 }, { text: words(c.t.total) }] }, { width: 215, ...totalBox(c) }] }, { ...taxTable(c), unbreakable: true }, ...await sign(c.co)], { no: c.no, mark: c.status === 'cancelled' ? 'CANCELLED' : '' });
  },
  async receipt(p) {
    const ref = p.kind === 'refund', adv = p.adv > 0, title = ref ? 'REFUND VOUCHER' : adv ? 'RECEIPT VOUCHER' : 'PAYMENT RECEIPT', r = (v, b) => cell(inr(v), { alignment: 'right', bold: !!b });
    return shell(p.co, title, '', [
      { columns: [{ width: '*', ...party(ref ? 'REFUNDED TO' : 'RECEIVED FROM', p.client) }, { width: 215, ...kv([[ref ? 'Voucher no.' : 'Receipt no.', p.no], ['Date', when(p)], ['Mode', isSplit(p) ? 'Split payment' : p.mode], ['Reference', isSplit(p) ? '' : refText(p)], ['Account', isSplit(p) ? '' : p.accountName], ['Against', p.src?.no], ...(adv ? [['Place of supply', stateName(p.advPos)], ['Reverse charge', 'No']] : [])]) }], columnGap: 20 },
      { margin: [0, 14, 0, 0], table: { widths: ['*'], body: [[{ columns: [{ text: ref ? 'Amount refunded' : 'Amount received', color: '#fff', fontSize: 10, margin: [0, 4, 0, 0] }, { text: '₹ ' + inr(p.amount), color: '#fff', bold: true, fontSize: 17, alignment: 'right' }] }]] }, layout: { hLineWidth: () => 0, vLineWidth: () => 0, fillColor: () => BK, paddingLeft: () => 12, paddingRight: () => 12, paddingTop: () => 8, paddingBottom: () => 8 } },
      { columns: [{ width: '*', text: words(p.amount), margin: [0, 6, 0, 0], color: GR }, ...(OP.pic ? [{ width: 'auto', stack: markRow() }] : [])], columnGap: 12 }, ...(isSplit(p) ? [splitTable(p.parts)] : []), ...(p.tds ? [{ text: `Tax deducted at source (TDS) by the client: ₹ ${inr(p.tds)}. Total credited to the account: ₹ ${inr(p.amount + p.tds)}.`, margin: [0, 6, 0, 0] }] : []),
      ...(p.allocs.length ? [{ margin: [0, 12, 0, 0], table: { headerRows: 1, widths: ['*', 100, 110], body: [[head('Set against invoice', 'left'), head('Invoice date'), head('Amount (₹)')], ...p.allocs.map(a => [cell(a.no), cell(fdate(a.date), { alignment: 'right' }), r(a.amt)])] }, layout: grid }] : []),
      ...(adv ? [{ margin: [0, 12, 0, 0], table: { headerRows: 1, widths: ['*', 45, 80, 80, 80], body: [[head('Advance received for', 'left'), head('GST'), head('Taxable (₹)'), head('Tax (₹)'), head('Total (₹)')], [tx(p.advFor || 'Advertising services'), cell(bpsStr(p.advGst) + '%', { alignment: 'right' }), r(p.advTax.taxable), r(p.advTax.cgst + p.advTax.sgst + p.advTax.igst), r(p.adv, 1)]] }, layout: grid }, { text: p.intra ? `Tax: CGST ₹ ${inr(p.advTax.cgst)} and ${sgstLabel(p.advPos)} ₹ ${inr(p.advTax.sgst)}` : `Tax: IGST ₹ ${inr(p.advTax.igst)}`, fontSize: 8.5, margin: [0, 4, 0, 0], color: GR }] : []), ...await sign(p.co, p.notes)], { no: p.no, mark: p.status === 'cancelled' ? 'REVERSED' : '' });
  },
  async statement({ client, rows, from, to, open, close }) {
    const co = profile(), r = v => cell(v ? inr(v) : '', { alignment: 'right' });
    return shell(co, 'ACCOUNT STATEMENT', `${fdate(from)} to ${fdate(to)}`, [
      { columns: [{ width: '*', ...party('CLIENT', client) }, { width: 200, ...kv([['Opening balance', '₹ ' + inr(open)], [close < 0 ? 'Credit balance' : 'Balance due', '₹ ' + inr(Math.abs(close))], ['Prepared on', fdate(today())]]) }], columnGap: 20 }, { text: '', margin: [0, 10, 0, 0] },
      { table: { headerRows: 1, dontBreakRows: true, widths: [62, '*', 80, 72, 72, 78], body: [[head('Date', 'left'), head('Entry', 'left'), head('Number', 'left'), head('Billed (₹)'), head('Received (₹)'), head('Balance (₹)')], ['', cell('Opening balance'), '', '', '', cell(inr(open), { alignment: 'right' })], ...rows.map(x => [cell(fdate(x.date)), cell(x.type), cell(x.no), r(x.debit), r(x.credit), cell(inr(x.bal), { alignment: 'right', bold: true })])] }, layout: grid, fontSize: 8.6 }], {});
  }
};
// Staff receipt or salary slip, from the same list of facts that draws the picture.
export const staffPdf = async s => {
  setLook(); OP = { sign: s.signOn !== false, pic: s.stamp && s.markOn !== false ? await markPic(s.stamp).catch(() => null) : null };
  const def = await shell(s.co, s.title, s.sub, [
    { columns: [{ width: '*', stack: [{ text: s.toLabel, color: OR, bold: true, fontSize: 8, margin: [0, 0, 0, 2] }, tx(s.to.name, { bold: true, fontSize: 12 }), ...(s.to.job ? [tx(s.to.job)] : []), ...(s.to.phone ? [tx('Phone: ' + s.to.phone)] : [])] }, { width: 250, stack: [kv(s.kv), ...(s.qr ? [{ qr: upiUri(s.qr, s.qr.name, s.qr.amt, s.qr.no), fit: 84, eccLevel: 'M', alignment: 'right', margin: [0, 8, 0, 2] }, { text: 'Scan to pay by UPI', fontSize: 6.8, color: GR, alignment: 'right' }] : [])] }], columnGap: 20 },
    ...(s.lines ? [{ margin: [0, 14, 0, 0], table: { headerRows: 1, widths: ['*', 130], body: [[head('Details', 'left'), head('Amount (₹)')], ...s.lines.map(([k, v]) => [tx(k), cell(v, { alignment: 'right' })])] }, layout: grid }] : []),
    { margin: [0, 14, 0, 0], table: { widths: ['*'], body: [[{ columns: [{ text: s.big[0], color: '#fff', fontSize: 10, margin: [0, 4, 0, 0] }, { text: '₹ ' + inr(s.big[1]), color: '#fff', bold: true, fontSize: 17, alignment: 'right' }] }]] }, layout: { hLineWidth: () => 0, vLineWidth: () => 0, fillColor: () => BK, paddingLeft: () => 12, paddingRight: () => 12, paddingTop: () => 8, paddingBottom: () => 8 } },
    { columns: [{ width: '*', text: words(s.big[1]), margin: [0, 6, 0, 0], color: GR }, ...(OP.pic ? [{ width: 'auto', stack: markRow() }] : [])], columnGap: 12 }, ...(s.parts?.length > 1 ? [splitTable(s.parts)] : []), ...s.more.map(([k, v]) => ({ text: [{ text: k + ': ', color: GR }, { text: v, bold: true }], margin: [0, 5, 0, 0] })), ...await sign(s.co, s.notes),
    ...(s.sign ? [{ width: 190, margin: [0, 34, 0, 0], stack: [{ canvas: [{ type: 'line', x1: 0, y1: 0, x2: 190, y2: 0, lineWidth: .6, lineColor: GR }] }, { text: s.sign, fontSize: 8.5, color: GR, margin: [0, 3, 0, 0] }] }] : [])], { no: s.no, mark: s.mark });
  return lib.createPdf(def).getBlob();
};
export const makePdf = async (type, d, look, colour, o) => { setLook(look, colour); await prep(type, d, o); const def = await makers[type](d); return lib.createPdf(def).getBlob(); };
// Several documents in one PDF.
export const mergePdf = async (type, list) => {
  setLook(); const defs = []; for (const d of list) { await prep(type, d); defs.push(await makers[type](d)); } const all = defs[0];
  return lib.createPdf({ ...all, info: { title: 'Invoices' }, footer: (p, n) => ({ margin: [36, 10, 36, 0], text: `Page ${p} of ${n}`, alignment: 'right', fontSize: 7.5, color: GR }), content: defs.flatMap((x, i) => i ? [{ text: '', pageBreak: 'before' }, ...x.content] : x.content) }).getBlob();
};
// Lists for the accountant and the reports.
export const tablesPdf = async ({ title, sub, tables }) => {
  setLook(); const { text: val, right } = await import('./files.js');
  const one = t => { const n = t.cols.length, fs = n > 13 ? 5.6 : n > 10 ? 6.4 : n > 7 ? 7.4 : 8.4, need = t.cols.map((c, i) => Math.min(26, Math.max(6, c[0].length * .85, ...t.rows.slice(0, 250).map(r => val(r[i], c[1]).length)))), s = need.reduce((a, b) => a + b, 0), W = need.map(x => x / s * (770 - n * 6)), c = (v, i, o = {}) => cell(val(v, t.cols[i][1]), { alignment: right(t.cols[i][1]) ? 'right' : 'left', ...o });
    return { table: { headerRows: 1, dontBreakRows: true, widths: W, body: [t.cols.map(x => ({ ...head(x[0], right(x[1]) ? 'right' : 'left'), fontSize: fs })), ...t.rows.map(r => r.map((v, i) => c(v, i))), ...(t.foot ? [t.foot.map((v, i) => c(v, i, { bold: true }))] : [])] }, layout: { ...grid, paddingLeft: () => 3, paddingRight: () => 3, paddingTop: () => 3, paddingBottom: () => 3 }, fontSize: fs }; };
  const def = await shell(profile(), title.length > 34 ? 'ACCOUNTS' : title.toUpperCase(), sub, tables.flatMap((t, i) => [{ text: t.title, bold: true, fontSize: 12, color: OR, margin: [0, i ? 18 : 0, 0, 3], headlineLevel: 1 }, ...(t.note ? [{ text: t.note, fontSize: 7.6, color: GR, margin: [0, 0, 0, 5] }] : []), t.rows.length ? one(t) : { text: 'No records for this period.', color: GR }]), { wide: true });
  def.pageBreakBefore = (n, next) => n.headlineLevel === 1 && (Array.isArray(next) ? next : next?.getFollowingNodesOnPage?.() || [0, 0]).length === 0;
  return lib.createPdf(def).getBlob();
};
export const pdfName = (type, d) => (({ quote: 'Quotation', proforma: 'Proforma', invoice: 'Invoice', credit: 'Credit-Note', receipt: d.kind === 'refund' ? 'Refund' : 'Receipt', statement: 'Statement' })[type] + '-' + (d.no || d.client?.name || 'Draft')).replace(/[^\p{L}\p{M}\d._-]+/gu, '-') + (S.mode === 'demo' ? '-SAMPLE' : '') + '.pdf';
const phone = () => matchMedia('(pointer:coarse)').matches;
export const viewPdf = async (type, d) => showPdf(await makePdf(type, d), pdfName(type, d), false, docSwitch(type, d));
// Shows a PDF with Print and Download on a PC. A phone saves it, or opens its own share menu.
export const showPdf = async (b, name, print, sw) => {
  if (phone() || !navigator.pdfViewerEnabled) {
    if (print && navigator.canShare) { const f = new File([b], name, { type: 'application/pdf' }); if (navigator.canShare({ files: [f] })) { const s = sheet({ title: 'Ready to print', size: 'small', body: h`<p class="lead">Open the PDF in your printer app from the share menu, or save it and print it from there.</p><div class="stackb">${btn('Share to print', '', { kind: 'main', icon: 'printer' })}${btn('Save PDF', '', { icon: 'download' })}</div>` }), [x, y] = s.el.querySelectorAll('.stackb button'); x.onclick = () => run(x, async () => { await navigator.share({ files: [f] }); s.close(); }); y.onclick = () => { download(b, name); s.close(); }; return; } }
    download(b, name); toast('PDF saved: ' + name); return;
  }
  let u = URL.createObjectURL(b); const s = sheet({ title: name, size: 'full', body: h`<iframe class="pdf" src="${u}" title="PDF preview"></iframe>`, foot: h`${sw ? sw.html : ''}<button type="button" class="btn" data-pr>${icon('printer')}<span>Print</span></button><button type="button" class="btn main" data-dl>${icon('download')}<span>Download</span></button>`, onClose: () => URL.revokeObjectURL(u) });
  sw?.on(s.el, async blob => { b = blob; URL.revokeObjectURL(u); u = URL.createObjectURL(b); $('iframe', s.el).src = u; }); $('[data-dl]', s.el).onclick = () => download(b, name); const fr = $('iframe', s.el), go = () => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch { toast('Use the print button inside the preview.'); } }; $('[data-pr]', s.el).onclick = go; if (print) fr.addEventListener('load', () => setTimeout(go, 500), { once: true });
};
export const fill = (key, d, more = {}) => {
  const c = d.client || {}, v = { client: c.contact || c.name, number: d.no || '', date: fdate(d.date), amount: rs(d.t?.total ?? d.amount ?? 0), balance: rs(d.balance ?? (d.t && d.status === 'final' && d.paid != null ? balance(d) : 0)), due: fdate(d.due), company: d.co?.name || profile().name, upi: '', ...more };
  return settings().msg[key].replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m).replace(/\n{2,}/g, '\n').trim();
};
// Two switches for one document: signature and mark. Remembered for that document on this device.
const docSwitch = (type, d) => {
  const m = markOf(type, d), sg = !!d.co?.signId && ['quote', 'proforma', 'invoice', 'credit', 'receipt'].includes(type) && d.status !== 'draft'; if (!m && !sg || !d.id) return null; const o = docOpts(type, d), one = (k, l) => h`<label class="dsw"><input type="checkbox" role="switch" class="sw" data-dop="${k}" ${o[k] ? raw('checked') : ''}><span>${l}</span></label>`;
  return { html: h`<span class="dsws">${sg ? one('sign', 'Signature') : ''}${m ? one('mark', m[0] + ' mark') : ''}</span>`, on: (el, then) => $$('[data-dop]', el).forEach(n => { n.onchange = () => run(n, async () => { setDocOpt(d, n.dataset.dop, n.checked); await then(await makePdf(type, d)); }); }) };
};
// Share window: the PDF is prepared first, so that the phone's share menu opens straight from the tap.
export const share = async (type, d, key, onSent) => {
  const text = fill(key, d, key === 'reminder' && upiLink(d) ? { upi: 'Pay by UPI: ' + upiLink(d) } : {}), num = phoneDigits(d.client?.phone), mob = phone() && !!navigator.canShare, sw = docSwitch(type, d);
  const s = sheet({ title: key === 'reminder' ? 'Payment reminder' : 'Share', body: h`<form class="form">${field({ k: 'msg', l: 'Message', t: 'area', rows: 7 }, text)}</form>${sw ? sw.html : ''}<p class="hint" data-st>Preparing the PDF…</p><div class="stackb"></div>${num ? '' : h`<p class="hint">No phone number is saved for this client. WhatsApp will ask you to choose the contact.</p>`}` });
  const box = $('.stackb', s.el), msg = () => $('textarea', s.el).value, wa = () => `https://wa.me/${num}?text=${encodeURIComponent(msg())}`;
  let blob = await makePdf(type, d).catch(e => { console.error(e); return null; }); if (!s.el.isConnected) return;
  const name = pdfName(type, d); let f = blob && new File([blob], name, { type: 'application/pdf' }), canFile = mob && f && navigator.canShare({ files: [f] });
  $('[data-st]', s.el).textContent = !blob ? 'The PDF could not be prepared. Connect to the internet once and try again.' : canFile ? 'The PDF is ready. Choose WhatsApp or any other app in the share menu.' : 'WhatsApp will open with the message ready. Attach the downloaded PDF there and press send.';
  if (!blob) return; sw?.on(s.el, async b => { blob = b; f = new File([b], name, { type: 'application/pdf' }); });
  box.innerHTML = h`${canFile ? btn('Share PDF', '', { kind: 'main', icon: 'share-2' }) : btn('Download PDF and open WhatsApp', '', { kind: 'main', icon: 'message-circle' })}${canFile || key === 'reminder' ? btn('Send message only on WhatsApp', '', { icon: 'message-circle' }) : ''}${btn('Email', '', { icon: 'mail' })}${btn('Download PDF', '', { icon: 'download' })}`.s;
  const B = [...box.children], by = t => B.find(b => b.textContent.includes(t)), done = () => { onSent?.(); };
  by('Share PDF') && (by('Share PDF').onclick = ev => run(ev.currentTarget, async () => { await navigator.share({ files: [f], text: msg(), title: name }); done(); s.close(); }));
  by('and open') && (by('and open').onclick = () => { download(blob, name); window.open(wa(), '_blank', 'noopener'); done(); });
  by('message only') && (by('message only').onclick = () => { window.open(wa(), '_blank', 'noopener'); done(); });
  by('Email').onclick = () => { download(blob, name); location.href = `mailto:${encodeURIComponent(d.client?.email || '').replace('%40', '@')}?subject=${encodeURIComponent(name.replace('.pdf', '').replace(/-/g, ' '))}&body=${encodeURIComponent(msg())}`; toast('The PDF is downloaded. Attach it to the email.'); done(); };
  B.at(-1).onclick = () => { download(blob, name); toast('PDF saved: ' + name); };
};
