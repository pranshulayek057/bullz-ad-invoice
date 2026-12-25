// Import clients, vendors and services from an Excel (.xlsx) or CSV file.
import { h, $, btn, icon, sheet, toast, A, run, download, readAs } from './ui.js';
import { all, can, settings, putMany, Note } from './store.js';
import { STATES, gstinError, panError, toPaise, toBps, bpsStr, uid, csv } from './core.js';

// ---------- reading files ----------
const inflate = async u => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
const unzip = async buf => {
  const v = new DataView(buf), u = new Uint8Array(buf), out = {}; let e = buf.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Note('This file is not a valid Excel file.');
  let p = v.getUint32(e + 16, true); const n = v.getUint16(e + 10, true);
  for (let i = 0; i < n; i++) { const how = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), at = v.getUint32(p + 42, true), name = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl)); out[name] = async () => { const s = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), d = u.subarray(s, s + size); return new TextDecoder().decode(how ? await inflate(d) : d); }; p += 46 + nl + xl + cl; }
  return out;
};
const xml = t => new DOMParser().parseFromString(t, 'application/xml'), tags = (n, k) => [...n.getElementsByTagNameNS('*', k)];
const readXlsx = async buf => {
  const z = await unzip(buf); if (!z['xl/workbook.xml']) throw new Note('This file is not a valid Excel file.');
  const first = tags(xml(await z['xl/workbook.xml']()), 'sheet')[0], rid = first?.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'), rel = tags(xml(await z['xl/_rels/workbook.xml.rels']()), 'Relationship').find(r => r.getAttribute('Id') === rid)?.getAttribute('Target') || 'worksheets/sheet1.xml', path = rel.startsWith('/') ? rel.slice(1) : 'xl/' + rel;
  const text = si => tags(si, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join(''), shared = z['xl/sharedStrings.xml'] ? tags(xml(await z['xl/sharedStrings.xml']()), 'si').map(text) : [];
  return tags(xml(await z[path]()), 'row').map(r => { const row = []; tags(r, 'c').forEach((c, i) => { const ref = (c.getAttribute('r') || '').replace(/\d/g, ''), n = ref ? [...ref].reduce((a, x) => a * 26 + x.charCodeAt(0) - 64, 0) - 1 : i, t = c.getAttribute('t'), v = tags(c, 'v')[0]?.textContent ?? ''; row[n] = t === 's' ? shared[+v] ?? '' : t === 'inlineStr' ? text(c) : t === 'str' || t === 'b' || t === 'e' || v === '' ? v : { num: Number(v) }; }); return Array.from(row, x => x ?? ''); });
};
const readCsv = t => {
  t = t.replace(/^\ufeff/, ''); const line = t.slice(0, t.search(/\r|\n|$/)), sep = [',', ';', '\t'].sort((a, b) => line.split(b).length - line.split(a).length)[0], rows = [[]]; let c = '', q = false;
  for (let i = 0; i < t.length; i++) { const x = t[i]; if (q) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; } else if (x === '"' && c === '') q = true; else if (x === sep) { rows.at(-1).push(c); c = ''; } else if (x === '\n' || x === '\r') { if (x === '\r' && t[i + 1] === '\n') i++; rows.at(-1).push(c); c = ''; rows.push([]); } else c += x; }
  rows.at(-1).push(c); return rows;
};
export const readTable = async f => {
  if (f.size > 5e6) throw new Note('This file is larger than 5 MB. Please split it into smaller files.');
  if (/\.xlsx$/i.test(f.name)) { try { return await readXlsx(await readAs(f, 'ArrayBuffer')); } catch (e) { if (e instanceof Note) throw e; console.warn(e); throw new Note('This Excel file could not be read. Save it again as .xlsx or CSV and try once more.'); } }
  if (/\.(csv|txt)$/i.test(f.name)) return readCsv(await readAs(f, 'Text')); throw new Note('Please choose an .xlsx or .csv file. In Excel, use File > Save As to change an older .xls file.');
};

// ---------- columns ----------
const party = [['name', 'Name', /^(client|customer|vendor|supplier|party|company|business)?name$|^(client|customer|vendor|supplier|party|company)$/], ['contact', 'Contact person', /^contact(person|name)?$|^attn$/], ['phone', 'Phone', /^(phone|mobile|whatsapp|contact)(no|number)?$/], ['email', 'Email', /^e?mail(id|address)?$/], ['gstin', 'GSTIN', /^gst(in)?(no|number)?$/], ['pan', 'PAN', /^pan(no|number)?$/], ['addr1', 'Address line 1', /^address(line)?1?$/], ['addr2', 'Address line 2', /^address(line)?2$/], ['city', 'City', /^(city|town)$/], ['state', 'State', /^state(name|code)?$/], ['pin', 'PIN code', /^(pin|pincode|postalcode|zip)$/], ['notes', 'Notes', /^(notes?|remarks?)$/]];
const COLS = { clients: party, vendors: party, services: [['name', 'Service name', /^(service|item|product)?name$|^service$/], ['vertical', 'Used for', /^(usedfor|type|vertical)$/], ['unit', 'Unit', /^(unit|uom)$/], ['rate', 'Rate before GST', /^(rate|price|amount)(beforegst|perunit)?$/], ['gst', 'GST rate %', /^gst(rate|percent)?$|^taxrate$/], ['sac', 'SAC code', /^(sac|hsn|hsnsac|sachsn)(code)?$/], ['desc', 'Description', /^(description|details)$/]] };
const SAMPLE = { clients: ['Example Traders', 'A. Kumar', '9000000000', 'name@example.com', '', '', '1 Example Road', '', 'Kolkata', 'West Bengal', '700001', 'Delete this row'], services: ['Example service', 'Both', 'MONTH', '10000', '18', '', 'Delete this row'] }; SAMPLE.vendors = SAMPLE.clients;
const flat = s => String(s).toLowerCase().replace(/[^\p{L}\d]/gu, ''), str = v => typeof v === 'object' ? (Number.isInteger(v.num) ? BigInt(v.num).toString() : String(Math.round(v.num * 1e6) / 1e6)) : String(v).trim();
const stateOf = s => { const f = flat(s); if (!f) return ''; if (/^\d{1,2}$/.test(f)) return STATES[f.padStart(2, '0')] ? f.padStart(2, '0') : ''; const alias = { orissa: '21', pondicherry: '34', uttaranchal: '05', newdelhi: '07', wb: '19', up: '09', mp: '23', tn: '33' }; return alias[f] || Object.keys(STATES).find(k => flat(STATES[k]) === f) || ''; };
export const checkRows = (kind, rows) => {
  const cols = COLS[kind], at = rows.findIndex(r => r.some(c => cols[0][2].test(flat(str(c))))); if (at < 0) throw new Note(`No "${cols[0][1]}" column was found. Please use the template.`);
  const map = {}; rows[at].forEach((c, i) => { const k = cols.find(x => x[2].test(flat(str(c)))); if (k && !(k[0] in map)) map[k[0]] = i; });
  const good = [], bad = [], saved = all(kind), names = new Set(saved.map(x => flat(x.name))), gst = new Set(saved.map(x => x.gstin).filter(Boolean));
  rows.slice(at + 1).forEach((r, n) => {
    const line = at + 2 + n, v = {}; for (const [k] of cols) v[k] = map[k] == null || r[map[k]] == null ? '' : r[map[k]]; const g = k => str(v[k]); if (Object.keys(v).every(k => g(k) === '')) return;
    const o = { id: uid() }, e = [], name = g('name').slice(0, 150); if (!name) e.push('the name is missing'); else if (names.has(flat(name))) e.push('this name is already saved');
    if (kind === 'services') {
      const t = flat(g('vertical')), s = settings(), unit = g('unit').toUpperCase(); let rate = g('rate') === '' ? null : toPaise(typeof v.rate === 'object' ? v.rate.num.toFixed(2) : g('rate')), pc = g('gst').replace('%', '').trim(); if (typeof v.gst === 'object' && v.gst.num > 0 && v.gst.num < 1) pc = String(Math.round(v.gst.num * 1e4) / 100); const gs = pc === '' ? null : toBps(pc);
      if (!unit) e.push('the unit is missing'); else if (!s.units.includes(unit)) e.push(`the unit ${unit} is not in your units list`); if (g('rate') !== '' && (rate == null || rate < 0)) e.push('the rate is not a valid amount'); if (pc !== '' && !s.gstRates.includes(gs)) e.push(`the GST rate ${pc}% is not in your rates list`); if (g('sac') && !/^\d{4,8}$/.test(g('sac'))) e.push('the SAC code must have 4 to 8 digits');
      Object.assign(o, { name, vertical: /digital|dm/.test(t) && !/billboard|dooh/.test(t) ? 'dm' : /billboard|dooh/.test(t) ? 'dooh' : 'both', unit, rate, gst: gs, sac: g('sac'), desc: g('desc').slice(0, 1000) });
    } else {
      const gn = g('gstin').toUpperCase().replace(/\s/g, ''), pan = g('pan').toUpperCase().replace(/\s/g, ''), st = stateOf(g('state')) || (gn && !gstinError(gn) ? gn.slice(0, 2) : ''), ph = g('phone');
      if (gn && gstinError(gn)) e.push('the GSTIN is not valid'); else if (gn && gst.has(gn)) e.push('this GSTIN is already saved'); if (pan && panError(pan)) e.push('the PAN is not valid'); if (!st) e.push(g('state') ? `the state "${g('state')}" was not recognised` : 'the state is missing'); else if (gn && !gstinError(gn) && st !== '96' && gn.slice(0, 2) !== st) e.push('the state does not match the GSTIN'); if (gn && pan && gn.slice(2, 12) !== pan) e.push('the PAN does not match the GSTIN');
      if (ph && !/^\+?[\d\s()/,-]{7,40}$/.test(ph)) e.push('the phone number is not valid'); if (g('email') && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(g('email'))) e.push('the email is not valid');
      Object.assign(o, { name, contact: g('contact').slice(0, 80), phone: ph.split(/[/,]/)[0].trim().slice(0, 18), email: g('email'), gstin: gn, pan: pan || (gn ? gn.slice(2, 12) : ''), state: st, addr1: g('addr1').slice(0, 150), addr2: g('addr2').slice(0, 150), city: g('city').slice(0, 60), pin: g('pin').slice(0, 10), notes: g('notes').slice(0, 1000) }); if (!e.length && gn) gst.add(gn);
    }
    if (e.length) bad.push([line, name, e.join(', ')]); else { names.add(flat(name)); good.push(o); }
  });
  return { good, bad };
};

A.importList = el => {
  const kind = el.dataset.id; if (!can(kind === 'vendors' ? 'purchases' : 'master', 2)) return; let ready = [];
  const s = sheet({ title: `Import ${kind}`, body: h`<p>Fill the template in Excel, then choose the file. Your own sheet also works if its first row has the same column names.</p><div class="tplate">${btn('Download template', '', { icon: 'download', id: 'tpl' })}</div><div class="fld"><label>Excel (.xlsx) or CSV file<input type="file" accept=".xlsx,.csv"></label></div><div data-r></div>`, foot: h`<button type="button" class="btn ghost" data-close>Cancel</button><button type="button" class="btn main" data-go disabled>Import</button>` });
  const go = $('[data-go]', s.el), out = $('[data-r]', s.el);
  $('[data-id=tpl]', s.el).onclick = () => { download(csv([COLS[kind].map(c => c[1]), SAMPLE[kind]]), `${kind}-template.csv`, 'text/csv;charset=utf-8'); toast('Template saved.'); };
  $('input[type=file]', s.el).onchange = e => run(e.target, async () => {
    const f = e.target.files[0]; go.disabled = true; out.innerHTML = ''; ready = []; if (!f) return; const r = checkRows(kind, await readTable(f)); ready = r.good; go.disabled = !ready.length; go.textContent = ready.length ? `Import ${ready.length}` : 'Import';
    out.innerHTML = h`<p class="note ${ready.length ? 'good' : 'bad'}">${ready.length} ready to import${r.bad.length ? `, ${r.bad.length} will be skipped` : ''}.</p>${ready.length ? h`<p class="hint">${ready.slice(0, 5).map(x => x.name).join(', ')}${ready.length > 5 ? ` and ${ready.length - 5} more` : ''}</p>` : ''}${r.bad.length ? h`<h3>Rows to correct</h3><ul class="probs">${r.bad.slice(0, 50).map(b => h`<li>Row ${b[0]}${b[1] ? ` (${b[1]})` : ''}: ${b[2]}</li>`)}</ul>${r.bad.length > 50 ? h`<p class="hint">and ${r.bad.length - 50} more</p>` : ''}` : ''}`.s;
  });
  go.onclick = () => run(go, async () => { const n = ready.length; await putMany(kind, ready, 'Imported', d => { go.textContent = `${d} of ${n}`; }); s.close(); toast(`${n} ${kind} imported.`); });
};
