/* Hjelpere for tekst, tall og datoer */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (n, d = 1) => Number(n).toLocaleString('nb-NO', { maximumFractionDigits: d });
const parseNum = s => { const t = String(s ?? '').replace(/\s/g, '').replace(',', '.'); if (t === '') return null; return /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN; };
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => ymd(new Date());
const toDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return ymd(d); };
const weekStart = s => { const d = toDate(s); return addDays(s, -((d.getDay() + 6) % 7)); };
const dayDiff = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5);
const dateText = s => { const n = dayDiff(s, today()); if (n === 0) return 'I dag'; if (n === 1) return 'I går'; const o = { weekday: 'short', day: 'numeric', month: 'short' }; if (s.slice(0, 4) !== today().slice(0, 4)) o.year = 'numeric'; const t = toDate(s).toLocaleDateString('nb-NO', o); return t[0].toUpperCase() + t.slice(1); };
const shortDate = s => toDate(s).toLocaleDateString('nb-NO', { day: 'numeric', month: 'short' });
const plural = (n, one, many) => `${num(n)} ${n === 1 ? one : many}`;

/* Alt lagres som ett objekt i IndexedDB på enheten. localStorage brukes bare hvis IndexedDB ikke virker. */
const VERSION = 1, KEY = 'oktbok';
const blank = () => ({ v: VERSION, savedAt: 0, profile: null, program: null, active: null, sessions: [], cardio: [], body: [], nextDay: 0, lastExport: null, created: today(), snooze: null });
const Store = {
  S: blank(), db: null, idb: false, bc: null, failed: false, blocked: false, chain: Promise.resolve(),
  open() {
    return new Promise((ok, no) => {
      if (!window.indexedDB) return no(new Error('no idb'));
      const r = indexedDB.open(KEY, 1);
      r.onupgradeneeded = () => r.result.createObjectStore('state');
      r.onsuccess = () => { const db = r.result; db.onclose = () => { if (this.db === db) this.db = null; }; db.onversionchange = () => db.close(); this.idb = true; ok(db); }; r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blocked'));
    });
  },
  /* Kobler til på nytt én gang hvis nettleseren har lukket databasen i bakgrunnen */
  async use(fn) {
    if (!this.db && this.idb) this.db = await this.open();
    try { return await fn(this.db); } catch (e) { if (!this.idb || e?.name === 'QuotaExceededError') throw e; this.db = await this.open(); return fn(this.db); }
  },
  async read() {
    if (!this.idb) { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }
    return this.use(db => new Promise((ok, no) => { const q = db.transaction('state').objectStore('state').get('s'); q.onsuccess = () => ok(q.result || null); q.onerror = () => no(q.error); }));
  },
  async load() {
    /* Finnes databasen, men svarer ikke, skal appen si fra i stedet for å starte tom */
    if (window.indexedDB) for (let i = 0; i < 4 && !this.db; i++) {
      try { this.db = await this.open(); } catch (e) { if (window.PREVIEW) break; if (i === 3) throw e; await new Promise(r => setTimeout(r, 200 * (i + 1))); }
    }
    const d = await this.read();
    if (d) this.S = Object.assign(blank(), d);
    try { navigator.storage?.persist?.(); } catch { /* valgfritt */ }
    return this.S;
  },
  save() {
    if (this.blocked) return Promise.resolve();
    this.S.savedAt = Date.now();
    const snap = JSON.stringify(this.S);
    this.chain = this.chain.then(() => this.write(snap)).then(() => { this.failed = false; this.bc?.postMessage(this.S.savedAt); }, e => { this.failed = true; toast(e?.name === 'QuotaExceededError' ? 'Kunne ikke lagre. Telefonen har for lite ledig plass.' : 'Kunne ikke lagre. Ikke lukk appen. Den prøver igjen ved neste endring.', true); });
    return this.chain;
  },
  async write(snap) {
    if (!this.idb) { localStorage.setItem(KEY, snap); return; }
    const data = JSON.parse(snap);
    return this.use(db => new Promise((ok, no) => {
      const tx = db.transaction('state', 'readwrite');
      tx.objectStore('state').put(data, 's');
      tx.oncomplete = ok; tx.onerror = () => no(tx.error); tx.onabort = () => no(tx.error);
    }));
  }
};

/* Kontroll av importert fil: bare kjente felt slipper gjennom, med rimelige grenser */
function cleanImport(raw) {
  const d = raw && raw.app === 'oktbok' ? raw.data : null;
  if (!d || typeof d !== 'object') throw new Error('Filen er ikke en sikkerhetskopi fra Øktbok.');
  if ((raw.v || 0) > VERSION) throw new Error('Filen er laget med en nyere versjon av Øktbok. Oppdater appen og prøv igjen.');
  const isD = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && ymd(toDate(s)) === s && s >= '1990-01-01' && s <= addDays(today(), 1);
  const n = (v, lo, hi) => typeof v === 'number' && isFinite(v) && v >= lo && v <= hi ? v : null;
  const int = (v, lo, hi) => Number.isInteger(v) ? n(v, lo, hi) : null;
  const str = (v, m = 80) => typeof v === 'string' ? v.slice(0, m) : '';
  const arr = v => Array.isArray(v) ? v : [];
  const id = v => typeof v === 'string' && /^[\w-]{1,40}$/.test(v) ? v : uid();
  const pick = (v, o, f) => Object.prototype.hasOwnProperty.call(o, v) ? v : f;
  const has = v => typeof v === 'string' && Object.prototype.hasOwnProperty.call(EX, v);
  const sets = v => arr(v).map(s => ({ kg: n(s?.kg, 0, 999) ?? 0, reps: int(s?.reps, 1, 3600), rir: int(s?.rir, 0, 4), rest: int(s?.rest, 1, 3600) })).filter(s => s.reps);
  const item = i => ({ id: id(i.id), ex: i.ex, sets: int(i.sets, 1, 10) || 3, lo: int(i.lo, 1, 600) || 8, hi: int(i.hi, 1, 600) || 12 });
  const fix = i => i.lo > i.hi ? { ...i, lo: i.hi, hi: i.lo } : i;
  const out = blank();
  const p = d.profile;
  if (p && typeof p === 'object') out.profile = {
    goal: pick(p.goal, GOAL, 'helse'), level: p.level === 'ny' ? 'ny' : 'erfaren', days: [2, 3, 4].includes(p.days) ? p.days : 3,
    place: p.place === 'hjemme' ? 'hjemme' : 'senter', dumb: !!p.dumb, avoid: arr(p.avoid).filter(a => Object.prototype.hasOwnProperty.call(AVOID, a)),
    height: n(p.height, 120, 230), startWeight: n(p.startWeight, 30, 350), target: n(p.target, 30, 350), start: isD(p.start) ? p.start : today()
  };
  const q = out.profile;
  if (q && q.goal === 'vekt' && !(q.height && q.startWeight && q.target && q.startWeight / (q.height / 100) ** 2 >= 25 && q.target < q.startWeight && q.target >= q.startWeight * .9 - .1)) Object.assign(q, { goal: 'helse', startWeight: null, target: null });
  if (q && q.goal !== 'vekt') Object.assign(q, { startWeight: null, target: null });
  const g = d.program;
  if (g && typeof g === 'object') {
    out.program = { id: id(g.id), goal: q && q.goal !== 'vekt' && g.goal === 'vekt' ? 'helse' : pick(g.goal, GOAL, 'helse'), level: g.level === 'ny' ? 'ny' : 'erfaren', created: isD(g.created) ? g.created : today(),
      days: arr(g.days).slice(0, 7).map(x => ({ id: id(x?.id), name: str(x?.name, 40) || 'Økt', items: arr(x?.items).filter(i => i && has(i.ex)).map(item).map(fix) })) };
    if (!out.program.days.length) out.program = null;
  }
  const sess = s => ({ id: id(s.id), date: s.date, min: int(s.min, 0, 1440) ?? 0, dayId: str(s.dayId, 40), name: str(s.name, 40) || 'Økt', note: str(s.note, 1000),
    items: arr(s.items).filter(i => i && has(i.ex)).map(i => ({ ex: i.ex, sets: sets(i.sets) })).filter(i => i.sets.length) });
  out.sessions = arr(d.sessions).filter(s => s && isD(s.date)).map(sess).filter(s => s.items.length);
  out.cardio = arr(d.cardio).filter(c => c && isD(c.date) && int(c.min, 1, 1440)).map(c => ({ id: id(c.id), date: c.date, type: pick(c.type, CARDIO, 'annet'), min: c.min, km: n(c.km, 0, 1000), int: pick(c.int, MODERATE, 'moderat'), note: str(c.note, 1000) }));
  out.body = arr(d.body).filter(b => b && isD(b.date)).map(b => ({ id: id(b.id), date: b.date, kg: n(b.kg, 30, 350), waist: n(b.waist, 30, 250), hip: n(b.hip, 30, 250), arm: n(b.arm, 10, 100), thigh: n(b.thigh, 20, 150) })).filter(b => b.kg || b.waist || b.hip || b.arm || b.thigh);
  out.nextDay = int(d.nextDay, 0, 6) || 0;
  out.created = isD(d.created) ? d.created : today();
  const ex = typeof raw.exported === 'string' ? new Date(raw.exported) : null, exd = ex && !isNaN(ex) ? ymd(ex) : null;
  out.lastExport = isD(exd) ? exd : isD(d.lastExport) ? d.lastExport : null;
  out.body = byDate(out.body); sortAll(out);
  const count = o => arr(o.sessions).reduce((a, s) => a + arr(s?.items).reduce((b, i) => b + arr(i?.sets).length, 0), 0) + arr(o.cardio).length + arr(o.body).length;
  return { data: out, dropped: Math.max(0, count(d) - count({ ...out, body: arr(d.body).filter(b => b && out.body.some(x => x.date === b.date)) })) };
}
/* Slår sammen målinger på samme dato. Den første raden vinner per felt. */
function byDate(l) { const o = {}; for (const b of l) { if (!o[b.date]) o[b.date] = { ...b }; else for (const k in b) if (o[b.date][k] == null) o[b.date][k] = b[k]; } return Object.values(o); }
function sortAll(S) { const f = (a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0; S.sessions.sort(f); S.cardio.sort(f); S.body.sort(f); }
function mergeState(a, b) {
  const m = k => { const ids = new Set(a[k].map(x => x.id)); return a[k].concat(b[k].filter(x => !ids.has(x.id))); };
  const out = { ...a, profile: a.profile || b.profile, program: a.program || b.program, sessions: m('sessions'), cardio: m('cardio'), body: byDate(m('body')) };
  sortAll(out); return out;
}
const CARDIO = { gange: 'Gange', loping: 'Løping', sykling: 'Sykling', ski: 'Ski', svomming: 'Svømming', roing: 'Roing', ellipse: 'Ellipsemaskin', annet: 'Annet' };
