/* Milepæler regnes ut fra dagboken hver gang, og lagres ikke for seg. De følger derfor med ved import,
   og blir riktige igjen når noe rettes eller slettes. Alt telles totalt, aldri som dager på rad. */
const MILE = {
  okter: { name: 'Styrkeøkter', d: 'Alle styrkeøkter du har fullført.', one: 'økt', many: 'økter', t: [1, 10, 25, 50, 100, 250], ic: '<path d="M4 9v6M7 6v12M7 12h10M17 6v12M20 9v6"/>' },
  styrkeuker: { name: 'Uker med styrke', d: 'Uker med styrke på minst to ulike dager, som er det nasjonale rådet.', one: 'uke', many: 'uker', t: [1, 4, 12, 26, 52, 104], ic: '<path d="M5 6h14v13H5zM5 10h14M9 4v3M15 4v3M9 14.5l2 2 4-4"/>' },
  aktivuker: { name: 'Aktive uker', d: 'Uker med minst 150 minutter aktivitet. Høy intensitet teller dobbelt, lett teller ikke.', one: 'uke', many: 'uker', t: [1, 4, 12, 26, 52, 104], ic: '<path d="M3 12h4l3-7 4 14 3-7h4"/>' },
  heleuker: { name: 'Hele uker', d: 'Uker der du når rådet for både styrke og aktivitet.', one: 'uke', many: 'uker', t: [1, 4, 12, 26, 52], ic: '<path d="M3 13l4 4L16 7M12 16l1 1L22 7"/>' },
  sterkere: { name: 'Sterkere', d: 'Øvelser der du har slått din egen rekord i vekt, repetisjoner eller tid.', one: 'øvelse', many: 'øvelser', t: [1, 5, 10, 20], ic: '<path d="M12 20V5M6 11l6-6 6 6"/>' },
  lost: { name: 'Løftet til sammen', d: 'Vekt ganger repetisjoner i alle økter.', one: 'tonn', many: 'tonn', t: [1, 10, 50, 100, 250, 500], ic: '<path d="M8.5 9a4 4 0 117 0M7 9h10l2 11H5z"/>' },
  distanse: { name: 'Distanse', d: 'Alle kilometer du har ført på aktiviteter.', one: 'km', many: 'km', t: [10, 50, 100, 250, 500, 1000], ic: '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h7a3 3 0 000-6H9a3 3 0 010-6h7"/>' },
  prov: { name: 'Nye øvelser', d: 'Ulike styrkeøvelser du har prøvd.', one: 'øvelse', many: 'øvelser', t: [5, 10, 20, 30], ic: '<circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>' },
  /* Vises først når den er nådd, så ingen får en grunn til å ta pause */
  tilbake: { name: 'Tilbake igjen', d: 'Du trente igjen etter minst to uker uten trening.', one: 'gang', many: 'ganger', t: [1], hidden: 1, ic: '<path d="M4 9h10a5 5 0 010 10H8M8 5L4 9l4 4"/>' }
};
const mileText = (k, n) => k === 'tilbake' ? 'Tilbake igjen' : k === 'okter' ? (n === 1 ? 'Første styrkeøkt' : `${num(n)} styrkeøkter`) : { styrkeuker: n === 1 ? 'Første uke med styrke' : `${num(n)} uker med styrke`, aktivuker: n === 1 ? 'Første aktive uke' : `${num(n)} aktive uker`, heleuker: n === 1 ? 'Første hele uke' : `${num(n)} hele uker`, sterkere: n === 1 ? 'Første rekord' : `Sterkere i ${plural(n, 'øvelse', 'øvelser')}`, lost: `${num(n)} tonn løftet`, prov: `${num(n)} ulike øvelser` }[k] || plural(n, MILE[k].one, MILE[k].many);

function milestones(S) {
  const v = {}, got = {}; for (const k in MILE) { v[k] = 0; got[k] = []; }
  const set = (k, n, d) => { v[k] = n; while (got[k].length < MILE[k].t.length && n + 1e-9 >= MILE[k].t[got[k].length]) got[k].push(d); };
  const ev = S.sessions.map(s => ({ d: s.date, s })).concat(S.cardio.map(c => ({ d: c.date, c }))).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
  const best = {}, up = new Set(), tried = new Set(); let wk = null, st = new Set(), min = 0, kg = 0, km = 0, prev = null, flags = {};
  for (const e of ev) {
    const w = weekStart(e.d); if (w !== wk) { wk = w; st = new Set(); min = 0; flags = {}; }
    if (prev && dayDiff(prev, e.d) >= 14) set('tilbake', v.tilbake + 1, e.d);
    prev = e.d;
    if (e.s) {
      set('okter', v.okter + 1, e.d); st.add(e.d);
      kg += sessionVolume(e.s); set('lost', kg / 1000, e.d);
      for (const i of e.s.items) {
        tried.add(i.ex);
        const top = f => Math.max(0, ...i.sets.map(f)), k = top(s => s.kg || 0), r = top(s => s.reps), b = best[i.ex];
        /* Repetisjoner sammenlignes bare når øvelsen er gjort uten vekt */
        if (!b) best[i.ex] = { k, r }; else { if (k > b.k || (k === 0 && b.k === 0 && r > b.r)) up.add(i.ex); b.k = Math.max(b.k, k); b.r = Math.max(b.r, r); }
      }
      set('prov', tried.size, e.d); set('sterkere', up.size, e.d);
    } else { min += e.c.min * MODERATE[e.c.int]; if (e.c.km) { km += e.c.km; set('distanse', km, e.d); } }
    if (st.size >= 2 && !flags.s) { flags.s = 1; set('styrkeuker', v.styrkeuker + 1, e.d); }
    if (min >= 150 && !flags.a) { flags.a = 1; set('aktivuker', v.aktivuker + 1, e.d); }
    if (flags.s && flags.a && !flags.h) { flags.h = 1; set('heleuker', v.heleuker + 1, e.d); }
  }
  return Object.keys(MILE).map(k => ({ k, v: v[k], got: got[k], next: MILE[k].t[got[k].length] ?? null, prev: MILE[k].t[got[k].length - 1] ?? 0 }));
}
/* Milepæler som er nådd i b, men ikke i a. Bare den høyeste per serie tas med. */
function newMiles(a, b) { return milestones(b).filter((m, i, l) => m.got.length > a.find(x => x.k === m.k).got.length).map(m => ({ k: m.k, n: m.prev, level: m.got.length })); }
/* Den som er nærmest å bli nådd, regnet fra forrige trinn */
function nearestMile(S) {
  const l = milestones(S).filter(m => m.next && !MILE[m.k].hidden), part = m => (m.v - m.prev) / (m.next - m.prev);
  return l.reduce((a, m) => part(m) > part(a) + 1e-9 ? m : a, l[0]) || null;
}
/* Merket er en morgen over fjellet: Solen står høyere og himmelen blir lysere for hvert trinn */
let mileN = 0;
function badge(k, level, cls = '') {
  const N = MILE[k].t.length, p = level / N, id = 'b' + (++mileN), y = Math.round(48 - 28 * p);
  return `<svg class="badge ${level ? '' : 'off'} ${cls}" viewBox="0 0 80 80" aria-hidden="true"><defs><clipPath id="${id}c"><rect width="80" height="80" rx="24"/></clipPath>${level ? `<linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3F4A7A"/><stop offset=".34" stop-color="#8E86B5"/><stop offset=".6" stop-color="#E3B1BE"/><stop offset=".85" stop-color="#F8D9C0"/></linearGradient>` : ''}</defs><g clip-path="url(#${id}c)">${level ? `<rect width="80" height="80" fill="#2B3158"/><rect width="80" height="80" fill="url(#${id}g)" opacity="${(.4 + .6 * p).toFixed(2)}"/><circle class="sun" cx="40" cy="${y}" r="11"/>` : '<rect class="bsky" width="80" height="80"/>'}<path class="ridge" d="M-4 80L30 38q10-6 20 0L84 80z"/>${level ? '<path class="snow" d="M30 38q10-6 20 0l5 6.200-6 2.500-4-3.500-5 4.500-5-4.500-4 3.500-6-2.500z"/>' : ''}<g class="bic" transform="translate(28 50)">${MILE[k].ic}</g></g></svg>`;
}
