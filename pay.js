// The payment mode of a form: one mode in one step, or several parts that add up to the total.
import { h, $, $$, raw, icon, field, CUSTOM } from './ui.js';
import { live, settings, ls } from './store.js';
import { rs, toPaise, paiseIn, today } from './core.js';
import { partsOf } from './ops.js';
const accounts = () => [...live('banks').map(b => [b.id, b.label]), ['cash', 'Cash']];
const defAcc = () => (live('banks').find(b => b.def) || live('banks')[0])?.id || 'cash';
const modes = () => { const m = settings().modes; return m.some(x => /^other/i.test(x)) ? m : [...m, 'Other']; };
const splitOn = () => ls.get('opts')?.split !== false;
export const nowTime = () => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
const KIND = m => /cash/i.test(m) ? 'cash' : /upi/i.test(m) ? 'upi' : /card/i.test(m) ? 'card' : /che(que|ck)/i.test(m) ? 'chq' : /bank|transfer|neft|imps|rtgs/i.test(m) ? 'bank' : m ? 'other' : '';
const REF = { upi: 'UPI transaction ID or UTR', card: 'Last 4 digits of the card', chq: 'Cheque number', bank: 'Bank reference or UTR', other: 'Reference', '': 'Transaction or cheque number' };
const nm = (k, i) => k + (i ? i + 1 : '');
const blank = (o = {}) => ({ mode: '', amount: null, account: defAcc(), ref: '', chq: '', ...o });
CUSTOM.parts = {
  html: f => h`<div class="w2 payw" data-f="${f.k}"><div class="payl"></div><input type="hidden" name="paykeep"></div>`,
  init(form, f, val) {
    const box = $(`[data-f="${f.k}"]`, form), list = $('.payl', box), keep = form.elements.paykeep, st = box._st = { l: val?.length ? val.map(x => blank({ ...x, own: true })) : [blank()], first: val };
    const total = () => f.total ? toPaise(form.elements[f.total]?.value || '') || 0 : 0, many = () => st.l.length > 1, used = () => st.l.reduce((n, x) => n + (x.amount || 0), 0);
    st.total = total; st.many = many;
    const save = () => { keep.value = many() || st.l[0].mode ? JSON.stringify(st.l) : ''; };
    st.status = bad => {
      const n = $('.prest', box); if (!n) return; const t = total(), left = t - used(), last = st.l.at(-1), ok = t > 0 && left === 0 && st.l.every(x => x.amount > 0); n.className = 'prest ' + (ok ? 'ok' : bad ? 'bad' : '');
      n.innerHTML = (ok ? h`${icon('circle-check')}<span>${st.l.map(x => `${x.mode || 'Mode?'} ${rs(x.amount).replace(/\.00$/, '')}`).join(' + ')} = <b>${rs(t).replace(/\.00$/, '')}</b></span>` : !t ? h`<span>Enter the total amount above first.</span>` : left > 0 ? h`<span><b>${rs(left)}</b> remaining</span><button type="button" class="btn small main" data-fill>Fill into ${last.mode || 'the last part'}</button>` : left < 0 ? h`<span>The parts are <b>${rs(-left)}</b> more than the total.</span>${(last.amount || 0) + left > 0 ? h`<button type="button" class="btn small main" data-fill>Correct ${last.mode || 'the last part'}</button>` : ''}` : h`<span>Enter an amount for each part.</span>`).s;
    };
    const refs = (x, i) => { const k = KIND(x.mode); return k === 'cash' ? '' : h`${field({ k: nm('ref', i), l: REF[k] + (k ? ' (optional)' : ''), max: 60, num: k === 'card' }, x.ref)}${k === 'chq' ? field({ k: nm('chq', i), l: 'Cheque date (optional)', t: 'date' }, x.chq) : ''}`; };
    const draw = () => {
      const o = accounts(), mo = modes(); save();
      list.innerHTML = h`${st.l.map((x, i) => h`<div class="payp ${many() ? 'box' : ''}" data-i="${i}">${many() ? h`<p class="pn"><b>Part ${i + 1}</b><button type="button" class="ib" data-rm aria-label="Remove part ${i + 1}">${icon('x')}</button></p>` : ''}${field({ k: nm('mode', i), l: many() ? 'Mode' : 'Payment mode', t: 'select', req: true, o: [...new Set([...mo, ...(x.mode ? [x.mode] : [])])].map(m => [m, m]) }, x.mode)}${many() ? field({ k: nm('amt', i), l: 'Amount', t: 'money', req: true }, x.amount) : ''}${field({ k: nm('account', i), l: 'Bank or cash account', t: 'select', req: true, blank: false, o: o.some(a => a[0] === x.account) || !x.account ? o : [...o, [x.account, x.accountName || 'Earlier account']] }, x.account)}${refs(x, i)}</div>`)}${f.single || !splitOn() && !many() ? '' : h`<button type="button" class="addp" data-add ${st.l.length > 7 ? raw('disabled') : ''}>${icon('plus')}<span>Add another mode</span></button>`}${many() ? h`<p class="prest" role="status"></p>` : ''}`.s; st.status(); save();
    }; st.draw = draw;
    const calm = () => $$('.fld.bad', box).forEach(w => { w.classList.remove('bad'); const p = $('.err', w); p.hidden = true; p.textContent = ''; });
    box.addEventListener('input', e => { calm(); const p = e.target.closest('[data-i]'); if (!p) return; const x = st.l[+p.dataset.i], k = e.target.name.replace(/\d+$/, ''); if (k === 'amt') x.amount = toPaise(e.target.value); else if (k === 'ref' || k === 'chq') x[k] = e.target.value.trim(); save(); st.status(); });
    box.addEventListener('change', e => {
      const p = e.target.closest('[data-i]'); if (!p) return; const i = +p.dataset.i, x = st.l[i], k = e.target.name.replace(/\d+$/, '');
      if (k === 'account') { x.account = e.target.value; x.own = true; save(); }
      if (k === 'mode') { const a = KIND(x.mode), b = KIND(e.target.value); x.mode = e.target.value; if (!x.own && !f.keepAcc) x.account = b === 'cash' ? 'cash' : x.account === 'cash' ? defAcc() : x.account; if (a !== b && (b === 'cash' || b === 'card' || a === 'card')) x.ref = ''; if (b !== 'chq') x.chq = ''; draw(); form.elements[nm('mode', i)].focus({ preventScroll: true }); }
    });
    box.addEventListener('click', e => {
      const p = e.target.closest('[data-i]'); if (e.target.closest('[data-rm]')) { const was = st.l.length; st.l.splice(+p.dataset.i, 1); if (was === 2) st.l[0].amount = null; draw(); $('[data-add]', box)?.focus(); }
      if (e.target.closest('[data-add]')) { if (!many()) st.l[0].amount = total() || null; const left = total() - used(); st.l.push(blank({ amount: left > 0 && many() ? left : null })); draw(); const n = form.elements[st.l.length === 2 ? 'amt' : nm('mode', st.l.length - 1)]; n.focus(); n.select?.(); }
      if (e.target.closest('[data-fill]')) { const x = st.l.at(-1); x.amount = (x.amount || 0) + total() - used(); form.elements[nm('amt', st.l.length - 1)].value = paiseIn(x.amount); calm(); save(); st.status(); }
    });
    if (f.total) form.addEventListener('input', e => { if (e.target.name === f.total) st.status(); });
    // what was typed before the app updated itself
    form.addEventListener('change', e => { if (e.target !== form || !keep.value) return; try { const k = JSON.parse(keep.value); if (JSON.stringify(k) !== JSON.stringify(st.l)) { st.l = k; draw(); } } catch { } });
    draw();
  },
  read(form, f, r) {
    const box = $(`[data-f="${f.k}"]`, form), st = box._st; if (box.hidden) { Object.assign(r, { mode: '', parts: [] }); return null; } let bad = null; const many = st.many();
    const err = (k, i, m) => { const w = $(`[data-f="${nm(k, i)}"]`, box); if (!w) return; const p = $('.err', w); p.textContent = m; p.hidden = !m; w.classList.toggle('bad', !!m); if (m && !bad) bad = form.elements[nm(k, i)]; };
    st.l.forEach((x, i) => {
      err('mode', i, x.mode ? '' : 'Please select payment mode.'); if (many) err('amt', i, x.amount > 0 ? '' : 'Please enter an amount with up to 2 decimals.');
      const k = KIND(x.mode), same = st.first?.[i]?.ref === x.ref; if (k === 'card') err('ref', i, !x.ref || same || /^\d{4}$/.test(x.ref) ? '' : 'Enter only the last 4 digits. Never save the full card number.'); if (k === 'chq' && x.chq) err('chq', i, /^20\d\d-\d\d-\d\d$/.test(x.chq) ? '' : 'Please enter a valid date.');
    });
    if (many && !bad && st.l.reduce((n, x) => n + x.amount, 0) !== st.total()) { st.status(true); bad = $('[data-fill]', box) || form.elements[nm('amt', st.l.length - 1)]; }
    const c = x => ({ mode: x.mode, amount: x.amount, account: x.account, ref: x.ref || '', ...(x.chq ? { chq: x.chq } : {}) }), x = c(st.l[0]); Object.assign(r, { mode: x.mode, ref: x.ref, account: x.account, chq: x.chq || '', parts: many ? st.l.map(c) : [] }); return bad;
  }
};
// Date, time and mode, used by every payment form. o: { total: name of the amount field, single: no parts, x: the payment that is changed }
export const payFields = (o = {}) => [{ k: 'date', l: 'Date', t: 'date', req: true, v: o.x?.date || today(), check: v => v > today() ? 'The date cannot be in the future.' : '' }, { k: 'time', l: 'Time (optional)', t: 'time', v: o.x ? o.x.time || '' : nowTime() }, { k: 'parts', t: 'parts', total: o.total || 'amount', single: o.single, v: null }];
export const payValues = x => ({ date: x.date, time: x.time || '', parts: partsOf(x) });
