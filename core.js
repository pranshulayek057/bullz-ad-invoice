// Bullz Ad Invoice - calculations, GST, dates and formats. All money is whole paise, all quantities are thousandths.
export const mulDiv = (a, b, c) => {
  let n = BigInt(a) * BigInt(b); const d = BigInt(c), s = n < 0n ? -1n : 1n; n *= s;
  return Number(s * ((n * 2n + d) / (2n * d)));
};
const scaled = (v, places) => {
  const s = String(v ?? '').replace(/[,\s₹]/g, '');
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return null;
  const neg = s[0] === '-', [i, f = ''] = s.replace('-', '').split('.');
  if (f.length > places && /[1-9]/.test(f.slice(places))) return null;
  const n = Number((i || '0') + (f + '0000').slice(0, places));
  return Number.isSafeInteger(n) ? (neg ? -n : n) : null;
};
export const toPaise = v => scaled(v, 2);
export const toMilli = v => scaled(v, 3);
export const toBps = v => scaled(v, 2);
const trim0 = s => s.includes('.') ? s.replace(/\.?0+$/, '') : s;
export const paiseStr = p => { const n = Math.abs(p || 0); return (p < 0 ? '-' : '') + Math.floor(n / 100) + '.' + String(n % 100).padStart(2, '0'); };
export const paiseIn = p => p == null ? '' : trim0(paiseStr(p));
export const milliStr = q => q == null ? '' : (q < 0 ? '-' : '') + trim0(Math.floor(Math.abs(q) / 1000) + '.' + String(Math.abs(q) % 1000).padStart(3, '0'));
export const bpsStr = b => b == null ? '' : trim0(paiseStr(b));
export const inr = p => {
  const [i, f] = paiseStr(Math.abs(p || 0)).split('.');
  const last = i.slice(-3), rest = i.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return (p < 0 ? '-' : '') + (rest ? rest + ',' : '') + last + '.' + f;
};
export const rs = p => (p < 0 ? '-₹' : '₹') + inr(Math.abs(p || 0));

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
const numWords = n => {
  if (n < 20) return ONES[n];
  if (n < 100) return (TENS[Math.floor(n / 10)] + ' ' + ONES[n % 10]).trim();
  if (n < 1000) return (ONES[Math.floor(n / 100)] + ' Hundred ' + numWords(n % 100)).trim();
  for (const [v, w] of [[10000000, 'Crore'], [100000, 'Lakh'], [1000, 'Thousand']])
    if (n >= v) return (numWords(Math.floor(n / v)) + ' ' + w + ' ' + numWords(n % v)).trim();
};
export const words = p => {
  const r = Math.floor(Math.abs(p) / 100), q = Math.abs(p) % 100;
  return 'Rupees ' + (r ? numWords(r) : 'Zero') + (q ? ' and ' + numWords(q) + ' Paise' : '') + ' Only';
};

// ---------- GST ----------
export const STATES = { '01': 'Jammu and Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab', '04': 'Chandigarh', '05': 'Uttarakhand', '06': 'Haryana', '07': 'Delhi', '08': 'Rajasthan', '09': 'Uttar Pradesh', '10': 'Bihar', '11': 'Sikkim', '12': 'Arunachal Pradesh', '13': 'Nagaland', '14': 'Manipur', '15': 'Mizoram', '16': 'Tripura', '17': 'Meghalaya', '18': 'Assam', '19': 'West Bengal', '20': 'Jharkhand', '21': 'Odisha', '22': 'Chhattisgarh', '23': 'Madhya Pradesh', '24': 'Gujarat', '26': 'Dadra and Nagar Haveli and Daman and Diu', '27': 'Maharashtra', '29': 'Karnataka', '30': 'Goa', '31': 'Lakshadweep', '32': 'Kerala', '33': 'Tamil Nadu', '34': 'Puducherry', '35': 'Andaman and Nicobar Islands', '36': 'Telangana', '37': 'Andhra Pradesh', '38': 'Ladakh', '97': 'Other Territory', '96': 'Outside India' };
export const stateOpts = Object.entries(STATES).sort((a, b) => a[1].localeCompare(b[1])).map(([k, v]) => [k, `${v} (${k})`]);
export const stateName = c => STATES[c] ? `${STATES[c]} (${c})` : '';
export const sgstLabel = c => ['04', '26', '31', '35', '38'].includes(c) ? 'UTGST' : 'SGST';
const B36 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const gstinError = g => {
  if (!g) return '';
  if (!/^\d{2}[A-Z]{5}\d{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/.test(g)) return 'GSTIN must have 15 characters, for example 19ABCDE1234F1Z5.';
  if (!STATES[g.slice(0, 2)]) return 'The first two digits of the GSTIN are not a valid state code.';
  let sum = 0;
  for (let i = 0; i < 14; i++) { const x = B36.indexOf(g[i]) * (i % 2 ? 2 : 1); sum += Math.floor(x / 36) + x % 36; }
  return B36[(36 - sum % 36) % 36] === g[14] ? '' : 'This GSTIN does not pass the check-digit test. Please check it again.';
};
export const panError = p => !p || /^[A-Z]{5}\d{4}[A-Z]$/.test(p) ? '' : 'PAN must have 10 characters, for example ABCDE1234F.';

export const lineGross = l => {
  const n = BigInt(l.rate || 0) * BigInt(l.qty || 0) * BigInt(l.count ?? 1000);
  return Number((n * 2n + 1000000n) / 2000000n);
};
const share = (amount, weights) => {          // splits an amount exactly, paise by paise
  const sum = weights.reduce((a, b) => a + b, 0);
  if (!sum || !amount) return weights.map(() => 0);
  const out = weights.map(w => Number(BigInt(amount) * BigInt(w) / BigInt(sum)));
  const rem = weights.map((w, i) => [Number(BigInt(amount) * BigInt(w) % BigInt(sum)), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  let left = amount - out.reduce((a, b) => a + b, 0);
  for (const [, i] of rem) { if (!left) break; out[i]++; left--; }
  return out;
};
export const taxOf = (taxable, gst, intra) => intra
  ? { cgst: mulDiv(taxable, gst || 0, 20000), sgst: mulDiv(taxable, gst || 0, 20000), igst: 0 }
  : { cgst: 0, sgst: 0, igst: mulDiv(taxable, gst || 0, 10000) };
export const discOf = (base, type, val) => Math.max(0, Math.min(base, type === 'pct' ? mulDiv(base, val || 0, 10000) : (val || 0)));

// d: {lines, discType, disc, intra, rcm, roundOff}
export const calc = d => {
  const L = (d.lines || []).map(l => { const gross = l.taxable0 ?? lineGross(l), disc = discOf(gross, l.discType, l.disc); return { gross, disc, net: gross - disc }; });
  const sub = L.reduce((a, l) => a + l.net, 0), docDisc = discOf(sub, d.discType, d.disc);
  const parts = share(docDisc, L.map(l => l.net));
  const t = { gross: 0, lineDisc: 0, sub, docDisc, taxable: 0, cgst: 0, sgst: 0, igst: 0, tax: 0 }, groups = {};
  L.forEach((l, i) => {
    const src = d.lines[i];
    l.share = parts[i]; l.taxable = l.net - l.share;
    Object.assign(l, taxOf(l.taxable, src.gst, d.intra)); l.tax = l.cgst + l.sgst + l.igst; l.total = l.taxable + (d.rcm ? 0 : l.tax);
    t.gross += l.gross; t.lineDisc += l.disc;
    for (const k of ['taxable', 'cgst', 'sgst', 'igst', 'tax']) t[k] += l[k];
    const g = groups[(src.sac || '') + '|' + (src.gst ?? '')] ||= { sac: src.sac || '', gst: src.gst || 0, taxable: 0, cgst: 0, sgst: 0, igst: 0, tax: 0 };
    for (const k of ['taxable', 'cgst', 'sgst', 'igst', 'tax']) g[k] += l[k];
  });
  const exact = t.taxable + (d.rcm ? 0 : t.tax);
  t.total = d.roundOff ? mulDiv(exact, 1, 100) * 100 : exact;
  t.roundOff = t.total - exact;
  return { lines: L, t, groups: Object.values(groups).sort((a, b) => a.sac.localeCompare(b.sac) || a.gst - b.gst) };
};
// finds the whole-document discount (in paise, before GST) that brings the total to the agreed amount
export const discountForTotal = (d, target) => {
  const at = x => calc({ ...d, discType: 'amt', disc: x }).t.total, max = calc({ ...d, disc: 0 }).t.sub;
  if (target > at(0) || target < 0) return null;
  let lo = 0, hi = max;
  while (lo < hi) { const m = Math.floor((lo + hi) / 2); at(m) <= target ? hi = m : lo = m + 1; }
  let best = lo;
  for (let x = Math.max(0, lo - 3); x <= Math.min(max, lo + 3); x++) if (Math.abs(at(x) - target) < Math.abs(at(best) - target)) best = x;
  return best;
};
export const balance = i => i.status === 'final' ? i.t.total - (i.paid || 0) - (i.credited || 0) : 0;

// ---------- dates (India time) ----------
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const utc = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const iso = ms => new Date(ms).toISOString().slice(0, 10);
export const addDays = (s, n) => iso(utc(s) + n * 864e5);
// A short number that the person and the owner can compare, so that nobody is approved by mistake.
export const checkNo = id => String([...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9000, 7) + 1000);
export const daysBetween = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
export const addMonths = (s, n) => {
  const [y, m, d] = s.split('-').map(Number), last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
  return iso(Date.UTC(y, m - 1 + n, Math.min(d, last)));
};
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const fdate = s => s ? `${s.slice(8, 10)} ${MON[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}` : '';
export const monthLabel = ym => `${MON[+ym.slice(5, 7) - 1]} ${ym.slice(2, 4)}`;
export const fyStart = s => (+s.slice(5, 7) >= 4 ? +s.slice(0, 4) : +s.slice(0, 4) - 1) + '-04-01';
export const monthEnd = s => iso(Date.UTC(+s.slice(0, 4), +s.slice(5, 7), 0));
export const span = (from, to) => {           // both dates included
  if (!from || !to || to < from) return null;
  const end = addDays(to, 1); let m = 0;
  while (addMonths(from, m + 1) <= end) m++;
  return { days: daysBetween(from, end), months: m, extra: daysBetween(addMonths(from, m), end) };
};
export const stamp = v => { const d = v?.toDate ? v.toDate() : v ? new Date(v) : null; return d ? new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true }).format(d).replace(',', '') : ''; };

// ---------- staff attendance and salary ----------
export const ATT = { P: 'Present', H: 'Half day', L: 'Paid leave', A: 'Absent', O: 'Day off' };
export const weekday = s => new Date(utc(s)).getUTCDay();
// Counts one month for one person. markOf(date) gives the saved letter, or nothing.
export const monthCount = (p, month, markOf, now = today()) => {
  const end = monthEnd(month + '-01'), c = { days: +end.slice(8), P: 0, H: 0, L: 0, A: 0, O: 0, blank: 0, out: 0, outWork: 0, list: [] };
  for (let d = month + '-01'; d <= end; d = addDays(d, 1)) {
    const off = p.off !== '' && p.off != null && weekday(d) === +p.off;
    if ((p.joined && d < p.joined) || (p.left && d > p.left)) { c.out++; if (!off) c.outWork++; c.list.push([d, '-']); continue; }
    const m = markOf(d) || (off ? 'O' : ''); if (m) c[m]++; else if (d <= now) c.blank++; c.list.push([d, m]);
  }
  return c;
};
// Suggested salary before other additions and deductions. The cut for absence is rounded to a whole rupee.
export const salaryFor = (p, c) => {
  const rate = p.rate || 0; if (p.payType === 'work') return { base: 0, cut: 0 };
  if (p.payType === 'day') return { base: mulDiv(rate, 2 * c.P + c.H + 2 * c.L, 2), cut: 0 };
  if (p.basis === 'none') return { base: rate, cut: 0 };
  const div = p.basis === '30' ? 30 : p.basis === '26' ? 26 : c.days, half = 2 * c.A + c.H + 2 * (div === 26 ? c.outWork : c.out);
  return { base: rate, cut: c.out === c.days ? rate : Math.min(rate, mulDiv(mulDiv(rate, half, 2 * div), 1, 100) * 100) };
};
export const SLIP_ADD = [['ot', 'Overtime'], ['bonus', 'Bonus or allowance']], SLIP_LESS = [['cut', 'Cut for absence'], ['pf', 'PF'], ['esi', 'ESI'], ['pt', 'Professional tax'], ['tds', 'TDS'], ['other', 'Other deduction']];
export const slipNet = s => (s.base || 0) + SLIP_ADD.reduce((a, [k]) => a + (s[k] || 0), 0) - SLIP_LESS.reduce((a, [k]) => a + (s[k] || 0), 0);
export const monthName = ym => `${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][+ym.slice(5, 7) - 1]} ${ym.slice(0, 4)}`;

export const uid = () => { const a = crypto.getRandomValues(new Uint8Array(15)), c = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'; return [...a].map(x => c[x % c.length]).join(''); };
export const clone = o => o == null ? o : JSON.parse(JSON.stringify(o));
export const phoneDigits = p => { let d = String(p || '').replace(/\D/g, '').replace(/^0+/, ''); return d.length === 10 ? '91' + d : d; };
export const csv = rows => '\ufeff' + rows.map(r => r.map(c => {
  let s = String(c ?? ''); if (/^[=+@\t\r]|^-(?![\d.]+$)/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}).join(',')).join('\r\n');

// ---------- people and permissions ----------
export const AREAS = [['master', 'Clients, services and screens'], ['quotes', 'Quotations'], ['invoices', 'Invoices and credit notes'], ['payments', 'Payments received'], ['purchases', 'Vendors and purchases'], ['expenses', 'Expenses'], ['reports', 'Reports'], ['settings', 'Company settings']];
export const FLAGS = [['cancel', 'Edit payments, cancel finalised records'], ['audit', 'See the activity history'], ['del', 'Delete and restore records']];
const P = (master, quotes, invoices, payments, purchases, expenses, reports, settings, cancel, audit, del = 0) => ({ master, quotes, invoices, payments, purchases, expenses, reports, settings, cancel, audit, del });
export const ROLES = {
  owner: ['Owner', P(2, 2, 2, 2, 2, 2, 2, 2, 1, 1, 1)], manager: ['Manager', P(2, 2, 2, 2, 2, 2, 2, 1, 1, 1)],
  accounts: ['Accounts', P(2, 1, 2, 2, 2, 2, 2, 1, 1, 0)], sales: ['Sales', P(2, 2, 1, 0, 0, 0, 0, 0, 0, 0)],
  viewer: ['View only', P(1, 1, 1, 1, 1, 1, 1, 0, 0, 0)], custom: ['Custom', P(1, 0, 0, 0, 0, 0, 0, 0, 0, 0)]
};
export const SERIES = {
  dooh: ['Billboard quotation', 'BA-QT-', 3, true, 'quotes'], dm: ['Digital marketing quotation', 'BA-DM-', 3, true, 'quotes'], invoice: ['Tax invoice', 'A', 5, false, 'invoices'],
  credit: ['Credit note', 'CN', 5, false, 'credits'], receipt: ['Receipt', 'RC', 5, false, 'payments'], purchase: ['Purchase record', 'PB', 5, false, 'purchases']
};
export const docNo = (series, seq, settings, year) => {
  const [, dp, pad, yearly] = SERIES[series], pre = settings?.prefix?.[series] ?? dp;
  return pre + (yearly ? (year || today().slice(0, 4)) + '-' : '') + String(seq).padStart(pad, '0');
};
export const VERT = { dooh: 'Billboard (DOOH)', dm: 'Digital marketing' };
export const DEFAULTS = {
  prefix: {}, units: ['MONTH', 'DAY', 'ITEM', 'PACKAGE'], gstRates: [0, 500, 1800, 4000],
  modes: ['Bank transfer', 'UPI', 'Cheque', 'Cash', 'Card'],
  cats: ['Electricity', 'Internet', 'Office', 'Software', 'Equipment', 'Maintenance', 'Travel', 'Marketing', 'Salaries', 'Rent', 'Other'],
  validDays: '', dueDays: '', doohPos: '', einv: '', roundOff: '', showQuoted: true, festGreet: false,
  msg: {
    quote: 'Dear {client},\nPlease find attached quotation {number} dated {date} for {amount}.\nThank you,\n{company}',
    invoice: 'Dear {client},\nPlease find attached invoice {number} dated {date} for {amount}.\nBalance due: {balance}\nThank you,\n{company}',
    credit: 'Dear {client},\nPlease find attached credit note {number} dated {date} for {amount}.\nThank you,\n{company}',
    receipt: 'Dear {client},\nWe have received your payment of {amount}. Receipt {number} is attached.\nThank you,\n{company}',
    statement: 'Dear {client},\nPlease find attached your account statement. Balance due: {balance}.\nThank you,\n{company}',
    reminder: 'Dear {client},\nThis is a reminder that {balance} is due against invoice {number} dated {date}.\n{upi}\nPlease ignore this message if you have already paid.\nThank you,\n{company}'
  }
};

// The company code, as people read and type it
export const coShow = c => c ? c.slice(0, 4) + '-' + c.slice(4) : '';
export const coRead = t => String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
