// Data layer: live mode (Firebase) and practice mode (this device only) behind one interface.
import { uid, clone, DEFAULTS, ROLES, today } from './core.js';
export const PREFIX = 'bullzad-invoice-';
export const ls = {
  get(k) { try { return JSON.parse(localStorage.getItem(PREFIX + k)); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem(PREFIX + k) : localStorage.setItem(PREFIX + k, JSON.stringify(v)); } catch { } },
  clear(start) { try { Object.keys(localStorage).filter(k => k.startsWith(PREFIX + start)).forEach(k => localStorage.removeItem(k)); } catch { } }
};
export const COLS = ['org', 'members', 'counters', 'clients', 'services', 'screens', 'banks', 'terms', 'quotes', 'invoices', 'credits', 'payments', 'vendors', 'purchases', 'vpays', 'expenses', 'staff', 'sattend', 'swork', 'sslips', 'spays', 'staffno', 'brand', 'handover', 'requests'];
// Staff records belong to the owner only. The database rules refuse them to everyone else, and their history is kept apart.
const OWN = ['staff', 'sattend', 'swork', 'sslips', 'spays', 'staffno'], LOGS = ['audit', 'saudit'], logOf = c => OWN.includes(c) ? 'saudit' : 'audit';
const AREA = { quotes: 'quotes', invoices: 'invoices', credits: 'invoices', payments: 'payments', vendors: 'vendors', purchases: 'purchases', vpays: 'purchases', expenses: 'expenses', members: 'owner', handover: 'owner', requests: 'owner', ...Object.fromEntries(OWN.map(c => [c, 'owner'])) };
const BIG = ['clients', 'quotes', 'invoices', 'credits', 'payments', 'vendors', 'purchases', 'vpays', 'expenses', 'sattend', 'swork', 'sslips', 'spays'];

export const S = { mode: null, state: 'loading', me: null, email: '', data: {}, pending: 0, synced: null, syncError: '', why: '', online: navigator.onLine, clear: null };
const reset = () => COLS.forEach(c => S.data[c] = new Map());
reset();
let subs = [], queued = false, A = null;
export const onChange = f => { subs.push(f); };
export const ping = () => { if (queued) return; queued = true; setTimeout(() => { queued = false; subs.forEach(f => f()); }, 0); };
export const get = (col, id) => S.data[col]?.get(id) || null;
export const all = col => [...S.data[col].values()].filter(x => x.status !== 'deleted' && !x.gone);
export const gone = col => [...S.data[col].values()].filter(x => (x.status === 'deleted' || x.gone) && !x.wiped);
export const live = col => all(col).filter(x => !x.arch);
export const can = (area, lvl = 1) => !!S.me && (S.me.role === 'owner' || (area === 'vendors' ? (S.me.perms?.purchases >= lvl || (lvl === 1 && S.me.perms?.expenses >= 1)) : (S.me.perms?.[area] || 0) >= lvl));
export const may = flag => !!S.me && (S.me.role === 'owner' || S.me.perms?.[flag] === 1);
export const isOwner = () => S.me?.role === 'owner';
export const profile = () => get('org', 'profile') || {};
export const settings = () => { const s = get('org', 'settings') || {}; return { ...DEFAULTS, ...s, msg: { ...DEFAULTS.msg, ...s.msg }, prefix: { ...s.prefix } }; };

export class Note extends Error { }           // an error whose message is written for the user
export const friendly = e => {
  if (e instanceof Note) return e.message;
  const c = String(e?.code || '');
  const M = {
    'permission-denied': 'You do not have permission for this action. If this looks wrong, ask the owner to check your access.',
    'unavailable': 'Internet is needed for this step. Please check your connection and try again.',
    'auth/network-request-failed': 'Internet is needed to sign in. Please check your connection and try again.',
    'auth/invalid-credential': 'The email or password is not correct.', 'auth/wrong-password': 'The email or password is not correct.', 'auth/user-not-found': 'The email or password is not correct.',
    'auth/invalid-email': 'Please enter a valid email address.', 'auth/too-many-requests': 'Too many attempts. Please wait a few minutes and try again.',
    'auth/email-already-in-use': 'An account with this email already exists.', 'auth/weak-password': 'Please use a stronger password with at least 8 characters.',
    'auth/requires-recent-login': 'Please sign in again and repeat this step.', 'auth/operation-not-allowed': 'Email sign-in is not switched on in Firebase. See the README, step 2.',
    'auth/user-disabled': 'This account has been disabled.', 'resource-exhausted': 'The free daily limit of the database has been reached. It resets once a day.',
    'aborted': 'Another person changed the same record at the same time. Please try again.', 'failed-precondition': 'The record changed while you were working. Please open it again.',
    'auth/unauthorized-domain': 'This web address is not allowed in Firebase yet. See the README, step 5.', 'auth/api-key-not-valid.-please-pass-a-valid-api-key.': 'The Firebase settings in firebase-config.js are not correct.'
  };
  const k = Object.keys(M).find(k => c === k || c.endsWith('/' + k));
  if (k) return M[k];
  if (/offline|network|Failed to get document/i.test(e?.message || '')) return M.unavailable;
  console.error(e);
  return 'Something went wrong and nothing was saved. Please try again.';
};
const stampMeta = d => ({ ...d, by: S.me?.id || S.uid || '', byName: S.me?.name || '' });
const auditOp = (act, col, ref, txt, chg) => ({ col: logOf(col), id: uid(), data: { ...stampMeta({}), act, col, ref, txt: txt || '', chg: chg || [] } });
const HIDE = ['upd', 'by', 'byName', 'id', 'made'];
const diff = (a, b) => [...new Set([...Object.keys(a || {}), ...Object.keys(b)])].filter(k => !HIDE.includes(k) && JSON.stringify(a?.[k] ?? '') !== JSON.stringify(b[k] ?? ''))
  .map(k => { const v = x => x == null || x === '' ? '' : typeof x === 'object' ? 'changed' : String(x).slice(0, 80); return { k, a: v(a?.[k]), b: v(b[k]) }; }).slice(0, 20);
const ingest = ops => {
  for (const o of ops) if (S.data[o.col]) { const prev = o.patch ? S.data[o.col].get(o.id) : null; if (o.patch && !prev) continue; S.data[o.col].set(o.id, { ...prev, ...clone(o.data), id: o.id, upd: o.data.upd ?? new Date() }); }
  ping();
};
// Saves one record. Works without internet: the change is kept on the device and sent later.
export async function put(col, obj, act, txt, extra = []) {
  const old = get(col, obj.id), data = stampMeta({ ...clone(obj), made: old?.made || obj.made || today() });
  delete data.upd; if (col === 'brand') data.byName = '';      // this record is public, so no name goes into it
  const ops = [...extra, { col, id: obj.id, data }]; if (act !== false) ops.push(auditOp(act || (old ? 'Changed' : 'Added'), col, obj.id, txt || data.name || data.no || '', old && data.status !== 'draft' ? diff(old, data) : []));
  await A.batch(ops); return get(col, obj.id);
}
// Saves many new records, a few at a time.
export async function putMany(col, list, act, each) {
  for (let i = 0; i < list.length; i += 8) { const part = list.slice(i, i + 8); await A.batch(part.flatMap(o => [{ col, id: o.id, data: stampMeta({ ...clone(o), made: today() }) }, auditOp(act, col, o.id, o.name)])); each?.(Math.min(i + 8, list.length)); }
}
// Deletes records forever. The content and the attachments are emptied. An empty mark stays, so that every other device removes the record too.
export const wipe = async (list, each) => {
  for (let i = 0; i < list.length; i++) {
    const { c, x, name } = list[i], ops = [{ col: c, id: x.id, data: stampMeta({ id: x.id, gone: x.gone || Date.now(), wiped: true, made: x.made || '', ...(c === 'members' ? { active: false } : {}) }) }, auditOp('Deleted forever', c, x.id, name)];
    for (const f of x.files || []) { const a = await A.read('files', f.id + '-0').catch(() => null); for (let n = 0; n < (a?.of || 0); n++) ops.push({ col: 'files', id: f.id + '-' + n, data: stampMeta({ data: '' }), patch: true }); delete fileMem[f.id]; }
    await A.batch(ops); each?.(i + 1);
  }
};
// People who signed up and wait for the owner.
export const waiting = () => all('requests').filter(r => r.status === 'new' && !get('members', r.id)).sort((a, b) => (a.made || '').localeCompare(b.made || ''));
export const answer = (r, status) => A.batch([{ col: 'requests', id: r.id, data: stampMeta({ status }), patch: true }, ...(status === 'no' ? [auditOp('Refused', 'members', r.id, `Sign-up request of ${r.name}`)] : [])]);
// After a new owner was approved with "my access ends": his own app ends the access of the owner who approved him. It tries again until it is done.
let ending = false;
export const finishHandover = async () => {
  const r = S.mode === 'live' && isOwner() && navigator.onLine && get('requests', S.uid); if (ending || !r || r.status !== 'end') return null; ending = true;
  try { const old = get('members', r.by); if (r.by !== S.uid && old?.active) await put('members', { ...old, active: false }, 'Access removed', old.name); await answer(r, 'yes'); return old?.name || ''; } catch (e) { console.warn('handover', e); return null; } finally { ending = false; }
};
// The one-time link for a new owner. Its code is never written to the history, because other users may read that.
export const openLink = () => all('handover').find(l => !l.used && l.until > Date.now());
export const endLinks = (log = true) => { const l = all('handover').filter(x => !x.used && x.until); return l.length ? A.batch([...l.map(x => ({ col: 'handover', id: x.id, data: stampMeta({ until: 0 }), patch: true })), ...(log ? [auditOp('Cancelled', 'members', 'handover', 'Link for a new owner')] : [])]) : null; };
export const makeLink = async keep => { await endLinks(false); const id = [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, '0')).join(''); await A.batch([{ col: 'handover', id, data: stampMeta({ used: '', until: Date.now() + 7 * 864e5, keep: !!keep, made: today() }) }, auditOp('Made', 'members', 'handover', 'Link for a new owner')]); return get('handover', id); };
// Runs an official step (numbering, billing, payments). Needs internet. All of it is saved, or none of it.
export async function tx(fn) {
  if (S.mode === 'live' && !navigator.onLine) throw new Note('Internet is needed for this step, so that every official number stays unique. Your draft is safe on this device.');
  return A.tx(fn);
}
const txWrap = async (reader, fn) => {
  const buf = [], seen = {};
  const t = {
    get: async (col, id) => { const k = col + '/' + id; if (!(k in seen)) seen[k] = await reader(col, id); return clone(seen[k]); },
    set: (col, obj) => { const d = stampMeta({ ...clone(obj), made: obj.made || today() }); delete d.upd; buf.push({ col, id: obj.id, data: d }); },
    patch: (col, id, f) => buf.push({ col, id, data: stampMeta(clone(f)), patch: true }),
    next: async (series, col, id) => {
      if (OWN.includes(col)) { const c = await t.get('staffno', series), n = (c?.last || 0) + 1; buf.push({ col: 'staffno', id: series, data: stampMeta({ last: n, doc: id }) }); return n; }
      const c = await t.get('counters', series); if (!c) throw new Note('Document numbers are not set yet. Open Settings > Document numbers first.');
      buf.push({ col: 'counters', id: series, data: stampMeta({ last: c.last + 1, used: true, doc: id, col }) }); return c.last + 1;
    },
    log: (act, col, ref, txt) => buf.push(auditOp(act, col, ref, txt))
  };
  const result = await fn(t); return { result, buf };
};
export const saveFile = async (dataUrl, name, area) => {
  const [head, b64] = dataUrl.split(','), id = uid(), size = 900000, n = Math.ceil(b64.length / size), ops = [];
  for (let i = 0; i < n; i++) ops.push({ col: 'files', id: id + '-' + i, data: stampMeta({ fid: id, n: i, of: n, name, type: head.slice(5).replace(';base64', ''), area, data: b64.slice(i * size, (i + 1) * size) }) });
  for (const o of ops) await A.batch([o]);
  fileMem[id] = dataUrl; return { id, name, type: ops[0].data.type };
};
const fileMem = {};
export const loadFile = async id => {
  if (!id) return null; if (fileMem[id]) return fileMem[id];
  const first = await A.read('files', id + '-0'); if (!first) return null;
  const parts = [first.data]; for (let i = 1; i < first.of; i++) { const p = await A.read('files', id + '-' + i); if (!p) return null; parts.push(p.data); }
  return fileMem[id] = `data:${first.type};base64,${parts.join('')}`;
};
export const history = (col, ref, acts) => A.history(col, ref, acts);
export const auth = new Proxy({}, { get: (_, k) => (...a) => A[k](...a) });

// ---------- backup ----------
const plain = o => JSON.parse(JSON.stringify(o, (k, v) => v && typeof v === 'object' && typeof v.seconds === 'number' && 'nanoseconds' in v ? v.seconds * 1000 : v));
export async function makeBackup(withFiles) {
  const out = { app: 'Bullz Ad Invoice', format: 1, demo: S.mode === 'demo', at: new Date().toISOString(), data: {} };
  for (const c of COLS) if (!['members', 'handover', 'requests'].includes(c)) out.data[c] = [...S.data[c].values()].map(plain);
  for (const c of LOGS) out.data[c] = (await A.dump(c)).map(plain);
  out.data.files = withFiles ? (await A.dump('files')).map(plain) : [];
  return out;
}
export const checkBackup = (b, demo) => {
  if (b?.app !== 'Bullz Ad Invoice' || !b.data?.org) throw new Note('This file is not a Bullz Ad Invoice backup.');
  if (!!b.demo !== demo) throw new Note(demo ? 'This is a backup of real records. It cannot be opened in practice mode.' : 'This backup holds practice data only. It cannot be used for real records.');
};
export const restoreBackup = b => A.restore(b);
// A full reset that is running: on this device, or started by an owner on another one.
export const clearing = () => S.mode === 'live' && (S.clear?.how || get('org', 'main')?.clearing) || '';
export const recordCount = () => COLS.filter(c => !['org', 'members', 'counters', 'staffno', 'brand', 'handover', 'requests'].includes(c)).reduce((n, c) => n + [...S.data[c].values()].filter(x => !x.wiped).length, 0);

// ---------- practice mode ----------
const idb = () => new Promise((ok, no) => { const r = indexedDB.open(PREFIX + 'practice', 1); r.onupgradeneeded = () => r.result.createObjectStore('docs'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const demoStore = async () => {
  const db = await idb(), extra = { files: new Map(), audit: new Map(), saudit: new Map() };
  const box = c => extra[c] || S.data[c];
  const write = ops => new Promise((ok, no) => {
    const T = db.transaction('docs', 'readwrite'), s = T.objectStore('docs');
    for (const o of ops) s.put(clone({ ...box(o.col).get(o.id), id: o.id }), o.col + '/' + o.id);
    T.oncomplete = ok; T.onerror = () => no(T.error);
  });
  const apply = async ops => {
    ingest(ops); for (const o of ops) if (extra[o.col]) extra[o.col].set(o.id, { ...clone(o.data), id: o.id, at: Date.now() });
    for (const o of ops) if (S.data[o.col]) S.data[o.col].get(o.id).upd = Date.now();
    await write(ops);
  };
  const D = {
    async load() {
      const rows = await new Promise((ok, no) => { const s = db.transaction('docs').objectStore('docs'), k = s.getAllKeys(), v = s.getAll(); v.onsuccess = () => ok(k.result.map((x, i) => [x, v.result[i]])); v.onerror = () => no(v.error); });
      for (const [k, v] of rows) box(k.split('/')[0])?.set(v.id, v); return rows.length;
    },
    batch: apply, async tx(fn) { const { result, buf } = await txWrap(async (c, id) => clone(box(c).get(id) || null), fn); await apply(buf); return result; },
    async read(c, id) { return box(c).get(id) || null; },
    async history(col, ref, acts) { return (acts ? [...extra.audit.values(), ...extra.saudit.values()] : [...extra[logOf(col)].values()]).filter(a => acts ? acts.includes(a.act) : !ref || (a.col === col && a.ref === ref)).sort((a, b) => b.at - a.at).slice(0, 300); },
    async dump(c) { return [...box(c).values()]; },
    async wipe() { await new Promise(ok => { const T = db.transaction('docs', 'readwrite'); T.objectStore('docs').clear(); T.oncomplete = ok; }); reset(); Object.values(extra).forEach(m => m.clear()); for (const k in fileMem) delete fileMem[k]; },
    async restore(b) {
      const mem = [...S.data.members.values()]; await D.wipe(); mem.forEach(m => S.data.members.set(m.id, m));
      for (const [c, list] of Object.entries(b.data)) list.forEach(x => box(c)?.set(x.id, x));
      await write([...Object.entries(b.data).flatMap(([c, l]) => l.map(x => ({ col: c, id: x.id }))), ...mem.map(m => ({ col: 'members', id: m.id }))]); ping();
    },
    async addMember(m) { await put('members', { ...m, id: uid(), active: true }, 'Added', m.name); return {}; },
    async resetMail() { throw new Note('Practice mode does not send emails.'); },
    async signOut() { ls.set('practice', null); location.hash = ''; location.reload(); }
  };
  return D;
};
export async function startDemo(seed) {
  S.mode = 'demo'; A = await demoStore(); S.uid = 'demo-owner'; S.email = 'practice mode';
  const n = await A.load(); S.me = get('members', 'demo-owner') || { id: 'demo-owner', name: 'Practice owner', role: 'owner', perms: ROLES.owner[1], active: true };
  if (!n) await seed(A); S.me = get('members', 'demo-owner') || S.me;
  S.state = 'ready'; ping();
}

// ---------- live mode (Firebase) ----------
export async function startLive(cfg) {
  S.mode = 'live';
  const F = await import('./firebase.js');
  const app = F.initializeApp(cfg), au = F.getAuth(app);
  let db;
  try { db = F.initializeFirestore(app, { ignoreUndefinedProperties: true, localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager(), cacheSizeBytes: F.CACHE_SIZE_UNLIMITED }) }); }
  catch { db = F.initializeFirestore(app, { ignoreUndefinedProperties: true }); }
  const ref = (c, id) => F.doc(db, c, id);
  const enc = o => ({ ...o.data, [LOGS.includes(o.col) ? 'at' : 'upd']: F.serverTimestamp() });
  const writeOps = (w, ops) => ops.forEach(o => o.patch ? w.update(ref(o.col, o.id), enc(o)) : w.set(ref(o.col, o.id), { ...enc(o), id: o.id }));
  let offs = [], permKey = '', seen = null;
  const stop = () => { offs.forEach(f => f()); offs = []; };
  const wipeLocal = async () => { stop(); ls.clear('sync-'); ls.clear('draft-'); try { await F.terminate(db); await F.clearIndexedDbPersistence(db); } catch { } };
  const fail = e => { if (e.code !== 'permission-denied') { S.syncError = friendly(e); ping(); } };
  // After a full reset every device drops its own copy of the records and starts again.
  const checkEpoch = async () => {
    const m = S.data.org.get('main'); if (!m || m.clearing || S.clear) return; const e = m.epoch || 0, old = ls.get('epoch') || 0;
    if ((seen !== null && seen !== e) || (seen === null && old !== e && ls.get(`sync-${S.uid}-clients`) !== null)) { S.clear = { how: 'done', n: 0 }; await dropCopy(e); location.reload(); return; }
    seen = e; ls.set('epoch', e);
  };
  const dropCopy = async e => { await wipeLocal(); ls.set('epoch', e); ls.set('logo', null); ls.set('backup', null); };
  const take = (col, snap, full) => {
    snap.docChanges().forEach(c => { if (c.type === 'removed') { if (full) S.data[col].delete(c.doc.id); } else S.data[col].set(c.doc.id, { ...c.doc.data({ serverTimestamps: 'estimate' }), id: c.doc.id }); });
    if (!snap.metadata.fromCache) { S.synced = Date.now(); S.syncError = ''; }
    ping();
  };
  // Downloads only what changed since the last visit, which keeps the app within Firebase's free daily limit.
  const listen = async col => {
    const c = F.collection(db, col), key = `sync-${S.uid}-${col}`; let q = c, full = true;
    if (BIG.includes(col) && ls.get(key)) {
      try {
        const snap = await F.getDocsFromCache(c); let max = 0;
        snap.docs.forEach(d => { const x = d.data({ serverTimestamps: 'estimate' }); S.data[col].set(d.id, { ...x, id: d.id }); if (!d.metadata?.hasPendingWrites) max = Math.max(max, x.upd?.toMillis?.() || 0); });
        if (max && snap.docs.length >= ls.get(key)) { full = false; q = F.query(c, F.where('upd', '>', F.Timestamp.fromMillis(max - 6e5))); }
      } catch { }
    }
    let first = true;
    return new Promise(done => {
      offs.push(F.onSnapshot(q, s => {
        take(col, s, full); if (col === 'org' && !s.metadata.fromCache) checkEpoch();
        if (!s.metadata.fromCache && BIG.includes(col)) ls.set(key, S.data[col].size);
        if (first && (!s.metadata.fromCache || s.docs.length || !full || !navigator.onLine)) { first = false; done(); }
      }, e => { fail(e); done(); }));
    });
  };
  const begin = async () => {
    S.state = 'loading'; ping();
    const cols = COLS.filter(c => { const a = AREA[c]; return !a || (a === 'owner' ? isOwner() : can(a)); });
    await Promise.race([Promise.all(cols.map(listen)), new Promise(r => setTimeout(r, 12000))]);
    S.state = 'ready'; ping();
    S.pending++; F.waitForPendingWrites(db).then(() => { S.pending = Math.max(0, S.pending - 1); S.synced = Date.now(); ping(); }).catch(() => { });
  };
  const exists = async () => { const m = await F.getDocFromServer(ref('org', 'main')); return m.exists() ? m.data() : null; };
  A = {
    async batch(ops) {
      const b = F.writeBatch(db); writeOps(b, ops); S.pending++;
      const p = b.commit().then(() => { S.pending = Math.max(0, S.pending - 1); S.synced = Date.now(); ping(); }, e => { S.pending = Math.max(0, S.pending - 1); ping(); throw e; });
      if (!navigator.onLine) { p.catch(e => { S.syncError = friendly(e); ping(); }); ingest(ops); return; }
      let slow = false;
      await Promise.race([p.catch(e => { if (slow) { S.syncError = 'A change made earlier was not accepted: ' + friendly(e); ping(); } else throw e; }), new Promise(r => setTimeout(() => { slow = true; r(); }, 6000))]);
      ingest(ops);
    },
    async tx(fn) {
      const { result, buf } = await F.runTransaction(db, async T => {
        const r = await txWrap(async (c, id) => { const s = await T.get(ref(c, id)); return s.exists() ? { ...s.data(), id } : null; }, fn);
        writeOps({ set: (...a) => T.set(...a), update: (...a) => T.update(...a) }, r.buf); return r;
      });
      ingest(buf); S.synced = Date.now(); return result;
    },
    async read(c, id) { const s = await F.getDoc(ref(c, id)); return s.exists() ? s.data() : null; },
    async history(col, id, acts) {
      const from = async (log, ...q) => (await F.getDocs(F.query(F.collection(db, log), ...q))).docs, on = F.where('act', 'in', acts || ['-']);
      const docs = acts ? [...await from('audit', on, F.limit(300)), ...(isOwner() ? await from('saudit', on, F.limit(300)) : [])] : await (id ? from(logOf(col), F.where('ref', '==', id)) : from(logOf(col), F.orderBy('at', 'desc'), F.limit(300)));
      return docs.map(d => d.data({ serverTimestamps: 'estimate' })).sort((a, b) => (b.at?.toMillis?.() || 0) - (a.at?.toMillis?.() || 0));
    },
    async dump(c) { return (await F.getDocs(F.collection(db, c))).docs.map(d => ({ ...d.data(), id: d.id })); },
    async restore(b) {
      const ops = [];
      for (const [c, list] of Object.entries(b.data)) for (const x of list) if (c !== 'members' && !(c === 'org' && x.id === 'main')) {
        const { id, ...d } = x; if (LOGS.includes(c)) d.at = F.Timestamp.fromMillis(Number(d.at) || Date.now()); else d.upd = F.serverTimestamp(); ops.push([ref(c, id), { ...d, id }, c === 'files']);
      }
      for (let i = 0; i < ops.length;) { const w = F.writeBatch(db); let n = 0, heavy = 0; while (i < ops.length && n < 300 && heavy < 6) { w.set(ops[i][0], ops[i][1]); if (ops[i][2]) heavy++; n++; i++; } await w.commit(); }
      const w = F.writeBatch(db); w.update(ref('org', 'main'), { restoring: false, by: S.uid, byName: S.me.name, upd: F.serverTimestamp() }); await w.commit();
    },
    // Full reset: deletes every record in the database. Only the access of this owner stays, and of the other users if "keep" was chosen.
    // If it stops half-way, the app asks an owner to finish it. With a backup, the records of that file are put in at the end.
    async clearAll(how, b) {
      if (S.clear && !S.clear.err) return;
      const main = d => { const w = F.writeBatch(db); w.update(ref('org', 'main'), { ...d, by: S.uid, byName: S.me.name, upd: F.serverTimestamp() }); return w.commit(); };
      S.clear = { how, n: 0 }; ping();
      try { await main({ clearing: how }); } catch (e) { S.clear = null; ping(); throw e; }
      stop(); let size = 100;
      const left = (c, d) => c === 'org' ? d.id !== 'main' : c !== 'members' || (d.id !== S.uid && (how === 'all' || !d.data().active || !!d.data().gone));
      try {
        for (let again = true; again;) {      // goes round until nothing is left, because another device may still have sent a change
          again = false;
          for (const c of ['files', ...COLS.filter(c => c !== 'org'), ...LOGS, 'org']) for (;;) {
            const s = await F.getDocs(F.query(F.collection(db, c), F.limit(c === 'files' ? 5 : c === 'members' ? 500 : 100)));
            if (s.metadata.fromCache) throw { code: 'unavailable' };
            const l = s.docs.filter(d => left(c, d)).slice(0, size); if (!l.length) break;
            const w = F.writeBatch(db); l.forEach(d => w.delete(ref(c, d.id)));
            try { await w.commit(); } catch (e) { if (e.code !== 'permission-denied' || size === 5) throw e; size = 5; continue; }
            S.clear.n += l.length; again = true; ping();
          }
        }
        const e = Date.now(); await main({ clearing: '', epoch: e, restoring: !!b });
        if (b) await A.restore(b).catch(x => console.error(x));      // if this fails, the app asks for the same file again
        await dropCopy(e); ls.set('cleared', b ? 'back' : 'yes'); location.hash = ''; location.reload();
      } catch (e) { S.clear.err = friendly(e); ping(); }
    },
    signIn: (e, p) => F.signInWithEmailAndPassword(au, e.trim(), p),
    resetMail: e => F.sendPasswordResetEmail(au, e.trim()),
    async verify(p) { await F.reauthenticateWithCredential(au.currentUser, F.EmailAuthProvider.credential(au.currentUser.email, p)); },
    async changePassword(old, now) { await A.verify(old); await F.updatePassword(au.currentUser, now); },
    async signOut() {
      if (S.pending && !navigator.onLine) throw new Note('Some changes are not synced yet. Connect to the internet before signing out, so that nothing is lost.');
      if (navigator.onLine) await Promise.race([F.waitForPendingWrites(db), new Promise((_, n) => setTimeout(() => n(new Note('Some changes are still syncing. Please wait a moment and try again.')), 8000))]);
      await F.signOut(au); await wipeLocal(); ls.set('pin', null); location.hash = ''; location.reload();
    },
    async setupOwner({ email, pass, name, terms, restoring }) {
      if (!au.currentUser) { creating = true; try { await F.createUserWithEmailAndPassword(au, email.trim(), pass); } finally { creating = false; } }
      const u = au.currentUser; S.uid = u.uid;
      const b = F.writeBatch(db), m = { by: u.uid, byName: name, upd: F.serverTimestamp() };
      b.set(ref('org', 'main'), { id: 'main', owner: u.uid, restoring: !!restoring, terms, made: today(), ...m });
      b.set(ref('members', u.uid), { id: u.uid, name, email: u.email, role: 'owner', perms: ROLES.owner[1], active: true, made: today(), ...m });
      try { await b.commit(); } catch (e) { if (e.code === 'permission-denied') throw new Note('The database refused the setup. Publish the security rules first (README, step 4). If an owner is already registered, sign in with that account.'); throw e; }
      await enter(u);
    },
    // Staff sign up by themselves. This makes the sign-in and a request, but gives no access until the owner approves it.
    async signUp({ name, email, pass, want }) {
      creating = true; let u;
      try { u = (await F.createUserWithEmailAndPassword(au, email.trim(), pass)).user; }
      catch (e) { if (e.code === 'auth/email-already-in-use') throw new Note('This email is registered already. Please use Sign in. If you have no password yet, tap "First time here, or forgot password?" there.'); throw e; }
      finally { creating = false; }
      S.uid = u.uid; try { await A.askAccess(name, want, u); } finally { await enter(u); }
    },
    async askAccess(name, want = 'staff', u = au.currentUser) { const b = F.writeBatch(db); b.set(ref('requests', u.uid), { id: u.uid, name, email: u.email, want, status: 'new', made: today(), by: u.uid, byName: name, upd: F.serverTimestamp() }); await b.commit(); },
    async myRequest() { const d = await F.getDocFromServer(ref('requests', S.uid)); return d.exists() ? d.data() : null; },
    // The new owner opens the link. The account and the end of the link are saved together, or not at all.
    async readLink(code) { const d = await F.getDocFromServer(ref('handover', code)); return d.exists() && !d.data().used && d.data().until > Date.now() ? d.data() : null; },
    async takeOver({ code, email, pass, name }) {
      if (!await A.readLink(code)) throw new Note('This link was used already, or its time is over. Please ask for a new link.');
      creating = true;
      try { await F.createUserWithEmailAndPassword(au, email.trim(), pass); }
      catch (e) { if (e.code !== 'auth/email-already-in-use') throw e; try { await F.signInWithEmailAndPassword(au, email.trim(), pass); } catch { throw new Note('This email is already used in the app. Please use another email address.'); } }
      finally { creating = false; }
      const u = au.currentUser, b = F.writeBatch(db), m = { by: u.uid, byName: name, upd: F.serverTimestamp() }; S.uid = u.uid;
      b.set(ref('members', u.uid), { id: u.uid, name, email: u.email, role: 'owner', perms: ROLES.owner[1], active: true, made: today(), code, ...m }); b.update(ref('handover', code), { used: u.uid, ...m });
      try { await b.commit(); } catch (e) { creating = true; await F.signOut(au).catch(() => { }); creating = false; if (e.code === 'permission-denied') throw new Note('This email already has access, or the link cannot be used any more. Please use another email address, or ask for a new link.'); throw e; }
      await enter(u);
    },
    async addMember(m) {
      if (gone('members').some(x => x.email === m.email)) throw new Note('This person was deleted earlier. Open Deleted items and restore them there.');
      let id = m.code;
      if (!id) {
        const a2 = F.initializeApp(cfg, 'staff-' + Date.now()), u2 = F.getAuth(a2);
        try { const r = await F.createUserWithEmailAndPassword(u2, m.email, uid() + uid() + '7!'); id = r.user.uid; await F.signOut(u2); }
        catch (e) { if (e.code === 'auth/email-already-in-use') throw new Note('A sign-in already exists for this email. Ask the person to sign in once: the app will show a user code. Enter that code here.'); throw e; }
        finally { F.deleteApp(a2).catch(() => { }); }
      }
      const { code, asked, ...rest } = m;
      await put('members', { ...rest, id, active: true }, 'Added', m.name); if (asked) return { mailed: false };   // this person has a password already
      try { await A.resetMail(m.email); return { mailed: true }; } catch { return { mailed: false }; }
    }
  };
  let creating = false;
  const enter = async u => {
    stop(); reset(); S.uid = u.uid; S.email = u.email; S.state = 'loading'; S.syncError = ''; ping(); permKey = '';
    offs.push(F.onSnapshot(ref('members', u.uid), async s => {
      if (!s.exists()) {
        if (s.metadata.fromCache && navigator.onLine) return;
        if (!s.metadata.fromCache && (permKey || ls.get('sync-perms'))) { permKey = ''; await wipeLocal(); ls.set('logo', null); location.reload(); return; }      // the access ended with a full reset
        S.why = ''; try { S.state = await exists() ? 'noaccess' : 'setup'; } catch { S.state = 'offline'; }
        S.me = null; ping(); return;
      }
      const m = { ...s.data(), id: u.uid };
      if (!m.active) { S.me = null; S.why = 'removed'; S.state = 'noaccess'; const had = permKey; permKey = ''; if (had) { await wipeLocal(); location.reload(); } ping(); return; }
      const k = JSON.stringify([m.role, m.perms && Object.entries(m.perms).sort()]), saved = ls.get('sync-perms');
      S.me = m;
      if ((permKey && k !== permKey) || (!permKey && saved && saved !== k)) { permKey = k; await wipeLocal(); ls.set('sync-perms', k); location.reload(); return; }
      if (!permKey) { permKey = k; ls.set('sync-perms', k); begin(); } else ping();
    }, () => { S.state = 'offline'; ping(); }));
  };
  F.onAuthStateChanged(au, async u => {
    if (creating) return;
    if (u) return enter(u);
    stop(); reset(); S.me = null;
    F.getDoc(ref('brand', 'logo')).then(d => { if (d.exists() && !S.me) { const { logoId, data, ratio, solid } = d.data(); ls.set('logo', { logoId, data, ratio, solid }); ping(); } else if (!d.exists()) { ls.set('logo', null); ping(); } }).catch(() => { });
    try { S.state = await exists() ? 'login' : 'setup'; } catch (e) { S.state = 'login'; S.syncError = e.code === 'permission-denied' ? 'The security rules are not published yet. See the README, step 4.' : 'The database could not be reached. Check your internet and open the page again. If this is a new setup, check steps 1 to 5 in the README.'; }
    ping();
  });
}
addEventListener('online', () => { S.online = true; ping(); });
addEventListener('offline', () => { S.online = false; ping(); });
