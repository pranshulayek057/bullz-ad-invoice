// The marks PAID, PARTLY PAID, DUE and OVERDUE on a PDF, and the choices for signature and mark.
import { settings, ls, all } from './store.js';
import { balance, fdate, today, rs } from './core.js';
const C = { good: '#1B8A4B', warn: '#B86E00', bad: '#C62828', info: '#1F5BB5' };
const lastPay = i => all('payments').filter(p => p.status === 'final' && p.kind === 'in' && (p.allocs.some(a => a.inv === i.id) || p.applied.some(a => a.inv === i.id))).map(p => p.date).sort().at(-1);
// [word, small line, colour, group]. Group 'paid' is printed by default, group 'due' only when the company or the person chooses it.
export const markOf = (type, d) => {
  if (type === 'receipt') return d.status !== 'final' ? null : d.kind === 'refund' ? ['REFUNDED', fdate(d.date), C.info, 'paid'] : ['PAID', fdate(d.date), C.good, 'paid'];
  if (type !== 'invoice' || d.status !== 'final') return null; const b = balance(d);
  if (b <= 0) return d.credited >= d.t.total ? null : ['PAID', fdate(lastPay(d) || ''), C.good, 'paid'];
  if (d.paid > 0) return ['PARTLY PAID', 'Balance ' + rs(b).replace(/\.00$/, ''), C.warn, 'paid'];
  return d.due && d.due < today() ? ['OVERDUE', 'Since ' + fdate(d.due), C.bad, 'due'] : ['DUE', d.due ? 'By ' + fdate(d.due) : '', C.warn, 'due'];
};
export const docOpts = (type, d) => { const own = d.id && ls.get('docopt')?.[d.id] || {}, s = settings(), m = markOf(type, d), rule = s.pdfMark || 'paid'; return { sign: own.sign ?? s.pdfSign !== 'off', mark: !!m && (own.mark ?? (rule === 'all' || (rule === 'paid' && m[3] === 'paid'))) }; };
export const setDocOpt = (d, k, on) => { const all = ls.get('docopt') || {}, ids = Object.keys(all); if (ids.length > 150) delete all[ids[0]]; all[d.id] = { ...all[d.id], [k]: on }; ls.set('docopt', all); };
// Draws the mark like a rubber stamp, a little turned.
export const drawMark = (g, [word, sub, color], x, y, k = 1) => {
  g.save(); g.translate(x, y); g.scale(k, k); g.rotate(-.06); g.strokeStyle = g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = '700 74px BarlowSC, Noto, sans-serif'; const w = Math.max(230, g.measureText(word).width + 64), H = sub ? 128 : 100;
  g.lineWidth = 7; g.beginPath(); g.roundRect(-w / 2, -H / 2, w, H, 16); g.stroke(); g.lineWidth = 2; g.beginPath(); g.roundRect(-w / 2 + 10, -H / 2 + 10, w - 20, H - 20, 10); g.stroke(); g.fillText(word, 0, sub ? 12 : 26); if (sub) { g.font = '700 26px Noto, sans-serif'; g.fillText(sub, 0, 44); } g.restore(); return [w, H];
};
export const markPic = async m => {
  await Promise.all(['700 74px BarlowSC', '700 26px Noto'].map(f => document.fonts.load(f, m[0] + m[1] + '₹').catch(() => { }))); const v = document.createElement('canvas'); v.width = 600; v.height = 190; const [w] = drawMark(v.getContext('2d'), m, 300, 95), c = document.createElement('canvas'), W = Math.ceil(w + 24); c.width = W; c.height = 168; c.getContext('2d').drawImage(v, 300 - W / 2, 11, W, 168, 0, 0, W, 168); return { url: c.toDataURL('image/png'), r: W / 168 };
};
