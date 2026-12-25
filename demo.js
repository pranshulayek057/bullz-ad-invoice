// Sample records for practice mode. Every name here is invented.
import { today, addDays, addMonths, uid, ROLES } from './core.js';
import { S, put, get } from './store.js';
import * as O from './ops.js';
const gst = b => { const c = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'; let s = 0; for (let i = 0; i < 14; i++) { const x = c.indexOf(b[i]) * (i % 2 ? 2 : 1); s += Math.floor(x / 36) + x % 36; } return b + c[(36 - s % 36) % 36]; };
export async function seed() {
  const t = today(), P = (c, o) => put(c, o, 'Added', o.name || o.label || '');
  await P('members', { id: 'demo-owner', name: 'Practice owner', email: 'owner@example.com', role: 'owner', perms: ROLES.owner[1], active: true });
  await P('members', { id: 'demo-sales', name: 'Riya Sample', email: 'riya@example.com', role: 'sales', perms: ROLES.sales[1], active: true });
  await P('members', { id: 'demo-acc', name: 'Arjun Sample', email: 'arjun@example.com', role: 'accounts', perms: ROLES.accounts[1], active: true });
  await P('org', { id: 'profile', name: 'Sample Outdoor Media Pvt. Ltd.', brand: 'Sample Media', tagline: '', addr1: '12 Example Road', addr2: 'Sector V', city: 'Kolkata', pin: '700091', state: '19', gstin: gst('19AABCS1234D1Z'), pan: 'AABCS1234D', phone: '9000000001', email: 'accounts@example.com', web: 'example.com', signName: 'Practice Owner', signRole: 'Director' });
  await P('org', { id: 'settings', numOk: true, gstOk: true, doohPos: 'screen', roundOff: 'yes', einv: 'no', validDays: 15, dueDays: 15 });
  for (const [k, n] of [['dooh', 41], ['dm', 17], ['invoice', 128], ['credit', 0], ['receipt', 0], ['purchase', 0]]) await P('counters', { id: k, last: n, used: false });
  await P('banks', { id: 'b1', label: 'Sample Bank current', holder: 'Sample Outdoor Media Pvt. Ltd.', bank: 'Sample Bank', branch: 'Salt Lake', acno: '000000123456', ifsc: 'SAMP0000123', upi: 'sample@upi', def: true });
  await P('terms', { id: 't1', name: 'Standard terms', use: 'both', def: true, text: '1. Payment as per the agreed schedule.\n2. Creatives must be shared 3 working days before the campaign starts.\n3. Subject to Kolkata jurisdiction.' });
  const sv = [['s1', 'Digital billboard campaign', 'dooh', 'MONTH', 8500000, 'Advertising on digital billboard, 10-second slot'], ['s2', 'Billboard, day-wise', 'dooh', 'DAY', 450000, 'Advertising on digital billboard, day-wise'], ['s3', 'Social media management', 'dm', 'MONTH', 3500000, 'Social media management with 12 posts a month'], ['s4', 'Ad film, 30 seconds', 'dm', 'ITEM', 6000000, 'Production of one 30-second advertisement film'], ['s5', 'Launch package', 'dm', 'PACKAGE', 12500000, 'Launch package: page design, campaign set-up and reporting']];
  for (const [id, name, vertical, unit, rate, desc] of sv) await P('services', { id, name, vertical, unit, rate, desc, gst: 1800, sac: '9983' });
  for (const [id, name, city, state, size] of [['c1', 'Park Street Crossing', 'Kolkata', '19', '20 × 10 ft'], ['c2', 'Sector V Gate', 'Kolkata', '19', '30 × 15 ft'], ['c3', 'Main Road Circle', 'Ranchi', '20', '20 × 10 ft']]) await P('screens', { id, name, city, state, size });
  const cl = [['k1', 'Asha Jewellers', 'Asha Sen', '9000000011', 'Kolkata', '19', gst('19AAACA1111A1Z')], ['k2', 'Greenfield Developers LLP', 'Rohit Das', '9000000012', 'Ranchi', '20', gst('20AAAFG2222B1Z')], ['k3', 'बनारस साड़ी भंडार', 'Meena Gupta', '9000000013', 'Varanasi', '09', ''], ['k4', 'মিষ্টি মহল', 'Subir Pal', '', 'Howrah', '19', '']];
  for (const [id, name, contact, phone, city, state, g] of cl) await P('clients', { id, name, contact, phone, email: '', addr1: '5 Example Lane', addr2: '', city, pin: '', state, gstin: g, pan: g ? g.slice(2, 12) : '' });
  await P('vendors', { id: 'v1', name: 'Bright Panels Supply', contact: 'Imran', phone: '9000000021', city: 'Kolkata', state: '19', addr1: '8 Example Street', gstin: gst('19AAACB3333C1Z'), pan: 'AAACB3333C' });
  const line = (s, qty, x = {}) => { const v = get('services', s); return { id: uid(), serviceId: s, desc: v.desc, sac: v.sac, unit: v.unit, rate: v.rate, gst: v.gst, qty: qty * 1000, count: 1000, discType: 'pct', disc: 0, ...x }; };
  const scr = id => { const x = get('screens', id); return { screenId: id, screenName: `${x.name}, ${x.city}`, screenState: x.state }; };
  const doc = (v, c, pos, date, lines, x = {}) => ({ id: uid(), status: 'draft', vertical: v, clientId: c, date, validTill: addDays(date, 15), due: addDays(date, 15), pos, posSet: true, lines, discType: 'pct', disc: 0, rcm: false, subject: '', bankId: 'b1', terms: get('terms', 't1').text, notes: '', po: '', poDate: '', ...x });
  const m0 = t.slice(0, 8) + '01', ago = n => addDays(t, -n);
  const q1 = await O.finaliseQuote(doc('dooh', 'k1', '19', ago(40), [line('s1', 3, { from: addMonths(m0, -1), to: addDays(addMonths(m0, 2), -1), ...scr('c1') }), line('s2', 10, { ...scr('c2'), from: ago(20), to: ago(11) })], { subject: 'Wedding season campaign', disc: 500 }));
  let i1 = O.invoiceFrom(get('quotes', q1.id), Object.fromEntries(get('quotes', q1.id).lines.map((l, i) => [l.id, i ? 10000 : 1000]))); i1 = await O.finaliseInvoice({ ...i1, date: ago(35), due: ago(20) });
  await O.receive({ clientId: 'k1', date: ago(18), amount: 9000000, tds: 200000, mode: 'Bank transfer', ref: 'SAMPLE001', account: 'b1', allocs: [{ inv: i1.id, amt: 9200000 }] });
  const q2 = await O.finaliseQuote(doc('dm', 'k2', '20', ago(12), [line('s5', 1), line('s3', 2)], { subject: 'Project launch' })); await O.quoteStatus(q2.id, 'accepted');
  const i2 = await O.finaliseInvoice({ ...O.invoiceFrom(get('quotes', q2.id), null), date: ago(8), due: addDays(t, 7) });
  await O.receive({ clientId: 'k2', date: ago(2), amount: get('invoices', i2.id).t.total, mode: 'UPI', ref: 'SAMPLE002', account: 'b1', allocs: [{ inv: i2.id, amt: get('invoices', i2.id).t.total }] });
  await O.finaliseQuote(doc('dooh', 'k2', '20', ago(12), [line('s1', 1, { from: addMonths(m0, 1), to: addDays(addMonths(m0, 2), -1), ...scr('c3') })], { subject: 'Site opening' }));
  await O.finaliseQuote(doc('dm', 'k3', '09', ago(1), [line('s4', 1)], { subject: 'Festival film' }));
  await O.saveDraft('quotes', doc('dm', 'k4', '19', t, [line('s3', 6)]));
  await O.receive({ clientId: 'k4', date: ago(3), amount: 2500000, mode: 'Cash', account: 'cash', allocs: [], advPos: '19', advGst: 1800, advFor: 'Social media management' });
  const p1 = await O.finalisePurchase({ id: uid(), status: 'draft', vendorId: 'v1', billNo: 'BP/221', billDate: ago(15), due: addDays(t, 2), date: ago(14), lines: [{ id: uid(), desc: 'LED module service', qty: 4000, unit: 'ITEM', rate: 250000, gst: 1800 }], itc: true, rcm: false, adj: 0, notes: '', files: [] });
  await O.payVendor(p1.id, { date: ago(5), amount: 500000, tds: 0, mode: 'Bank transfer', account: 'b1' });
  await P('staff', { id: 'w1', name: 'Kiran Sample', job: 'Screen operator', phone: '9000000031', email: '', joined: addMonths(m0, -4), left: '', off: '0', payType: 'month', rate: 1800000, basis: 'cal', notes: '' });
  await P('staff', { id: 'w2', name: 'Riya Sample', job: 'Sales executive', phone: '9000000032', email: 'riya@example.com', joined: addMonths(m0, -2), left: '', off: '0', payType: 'month', rate: 2200000, basis: 'cal', notes: '' });
  await P('staff', { id: 'w3', name: 'Dev Sample', job: 'Video editor', phone: '9000000033', email: '', joined: addMonths(m0, -3), left: '', off: '', payType: 'work', rate: null, basis: 'cal', notes: '' });
  for (let n = 1; n < 62; n++) { const d = ago(n), sun = new Date(d + 'T00:00:00Z').getUTCDay() === 0; if (!sun) await put('sattend', { id: d, date: d, m: { w1: n === 9 || n === 36 ? 'A' : n === 20 ? 'H' : 'P', w2: n === 14 ? 'L' : 'P' } }, false); }
  await P('swork', { id: 'j1', staffId: 'w3', title: 'Edit of project launch film', date: ago(12), due: ago(4), pay: 1200000, doneOn: ago(5), notes: '', status: 'final' });
  await P('swork', { id: 'j2', staffId: 'w3', title: 'Three social media reels', date: ago(3), due: addDays(t, 4), pay: 600000, doneOn: '', notes: '', status: 'final' });
  const ex = (cat, payee, amount, d, g, repeat) => put('expenses', { id: uid(), status: 'final', cat, payee, desc: '', date: d, amount, gst: g, cgst: Math.ceil(g / 2), sgst: Math.floor(g / 2), igst: 0, itc: g > 0, pays: [{ id: uid(), date: d, amount, mode: 'Bank transfer', account: 'b1', accountName: 'Sample Bank current', ref: '' }], repeat, nextDue: repeat ? addMonths(d, 1) : '', notes: '', files: [] }, 'Added', cat);
  await ex('Rent', 'Office landlord', 3500000, addDays(addMonths(t, -1), 1), 0, '1'); await ex('Electricity', 'Power company', 1240000, ago(9), 0, ''); await ex('Software', 'Design software', 472000, ago(6), 72000, '');
}
