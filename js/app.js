/* Skjermbilder og handlinger */
const $ = (s, r = document) => r.querySelector(s);
let S = Store.S, W = null, range = '3m', liftPick = null, tick = 0;
const app = () => $('#app');
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const ICON = {
  back: '<path d="M15 5l-7 7 7 7"/>', gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.5"/><circle cx="9" cy="17" r="2.5"/>',
  next: '<path d="M9 5l7 7-7 7"/>', up: '<path d="M6 15l6-6 6 6"/>', down: '<path d="M6 9l6 6 6-6"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  swap: '<path d="M4 8h14l-4-4M20 16H6l4 4"/>', play: '<path d="M8 5l11 7-11 7z"/>', pause: '<path d="M8 5v14M16 5v14"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  t1: '<path d="M3 18h18M7 18a5 5 0 0110 0M12 5v3M4.5 9.5l2 1.5M19.5 9.5l-2 1.5"/>', t2: '<path d="M6 4h12v16H6zM10 9h5M10 13h5"/>', t3: '<path d="M4 9v6M7 6v12M7 12h10M17 6v12M20 9v6"/>', t4: '<path d="M4 19h16M6 15l4-5 4 3 5-7"/>'
};
const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
const btn = (label, act, data = '', cls = 'pri') => `<button type="button" class="btn ${cls}" data-act="${act}" ${data}>${label}</button>`;
const go = h => { if (location.hash === '#/' + h) render(true); else location.hash = '#/' + h; };
const save = () => Store.save();
const itemReps = i => EX[i.ex].time ? (i.lo === i.hi ? plural(i.lo, 'sekund', 'sekunder') : `${i.lo} til ${i.hi} sekunder`) : i.lo === i.hi ? plural(i.lo, 'repetisjon', 'repetisjoner') : `${i.lo} til ${i.hi} repetisjoner`;
const setText = (s, ex) => { const r = ex.time ? `${s.reps} sek` : `${s.reps} rep`; return s.kg > 0 ? `${num(s.kg, 2)} kg × ${r}` : r; };
const clock = s => `${Math.floor(s / 60)}:${pad(s % 60)}`;

function toast(msg, bad) {
  const t = $('#toast'); t.textContent = msg; t.className = 'show' + (bad ? ' bad' : ''); clearTimeout(toast.t); toast.t = setTimeout(() => { t.className = ''; }, bad ? 6000 : 2400);
}
/* Beskjed bare til skjermleser, for eksempel når et sett alt vises i listen */
function say(msg) { const t = $('#toast'); clearTimeout(toast.t); t.className = ''; t.textContent = msg; }
/* Husker hvilken knapp som hadde fokus, slik at det kan settes tilbake etter ny tegning */
function keyOf(el) { if (!el || el === document.body) return null; if (el.id) return '#' + CSS.escape(el.id); if (el.dataset?.act) return `[data-act="${el.dataset.act}"]` + ['id', 'i', 'x', 'd', 'day'].filter(k => el.dataset[k] !== undefined).map(k => `[data-${k}="${CSS.escape(el.dataset[k])}"]`).join(''); return null; }
function refocus(key) { if (document.activeElement && document.activeElement !== document.body) return; const el = (key && app().querySelector(key)) || $('h1', app()); el?.focus({ preventScroll: true }); }
/* Dialog med egen fokushåndtering fra nettleseren */
function dialog(html, on, wait = 0) {
  const key = keyOf(document.activeElement), d = document.createElement('dialog'); d.innerHTML = `<form method="dialog">${html}</form>`; document.body.append(d);
  /* Et ekstra trykk rett etter åpning skal ikke lukke dialogen */
  const t0 = performance.now(); d.addEventListener('click', e => { if (e.target === d && performance.now() - t0 > 600) d.close(); });
  d.addEventListener('close', () => { d.remove(); refocus(key); });
  d.querySelector('form').addEventListener('submit', e => { if (performance.now() - t0 < wait) { e.preventDefault(); return; } const v = e.submitter?.value || ''; if (v && on && on(v, d) === false) e.preventDefault(); });
  d.showModal(); const h = d.querySelector('h2'); if (h) { h.tabIndex = -1; h.focus(); }
  return d;
}
const confirmBox = (title, text, yes, fn) => dialog(`<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="acts"><button class="btn pri" value="ja">${esc(yes)}</button><button class="btn sec" value="">Avbryt</button></div>`, v => { if (v === 'ja') fn(); });

const head = (title, back, extra = '') => `<header class="top">${back !== undefined ? `<button type="button" class="icb" data-act="back" data-to="${back}" aria-label="Tilbake">${icon('back')}</button>` : ''}<h1 tabindex="-1">${esc(title)}</h1>${extra}</header>`;
const meter = (label, v, max, unit, aria = label) => `<div class="meter"><div class="row0"><span>${label}</span><strong>${num(v)} av ${num(max)} ${unit}</strong></div><div class="track" role="progressbar" aria-label="${aria}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${Math.min(v, max)}"><i style="width:${Math.min(100, max ? v / max * 100 : 0)}%"></i></div></div>`;
const empty = (title, text, action, fig) => `<section class="empty"><div class="sky">${fig ? figure(fig, { decor: 1 }) : ''}</div><h2>${esc(title)}</h2><p>${esc(text)}</p>${action}</section>`;
const field = (id, label, val, o = {}) => `<div class="field"><label for="${id}">${label}</label><div class="inp"><input id="${id}" name="${id}" type="${o.type || 'text'}" ${o.type ? '' : `inputmode="${o.mode || 'decimal'}"`} value="${esc(val ?? '')}" autocomplete="off" aria-describedby="${id}-e" ${o.attr || ''}>${o.unit ? `<span>${o.unit}</span>` : ''}</div><p class="err" id="${id}-e" aria-live="polite"></p></div>`;
const radios = (name, list, val, cls = 'opts') => `<div class="${cls}">${list.map(([v, t, d]) => `<label class="opt"><input type="radio" name="${name}" value="${v}" ${String(val) === String(v) ? 'checked' : ''}><span><b>${esc(t)}</b>${d ? `<small>${esc(d)}</small>` : ''}</span></label>`).join('')}</div>`;
const kgv = v => v == null ? '' : String(Math.round(v * 100) / 100).replace('.', ',');
function fail(id, msg) { const e = document.getElementById(id + '-e'), i = document.getElementById(id); if (e) e.textContent = msg; if (i) { i.setAttribute('aria-invalid', 'true'); i.focus(); } return false; }
/* Leser et tallfelt. Gir undefined ved feil og null når et valgfritt felt er tomt. */
function readNum(id, lo, hi, o = {}) {
  const el = document.getElementById(id); if (!el) return null;
  const v = parseNum(el.value);
  if (v === null) { if (o.opt) return null; fail(id, 'Fyll inn et tall.'); return undefined; }
  if (Number.isNaN(v)) { fail(id, 'Bruk bare tall, for eksempel 42,5.'); return undefined; }
  if (o.int && !Number.isInteger(v)) { fail(id, 'Bruk et helt tall.'); return undefined; }
  if (v < lo || v > hi) { fail(id, `Tallet må være mellom ${num(lo)} og ${num(hi)}.`); return undefined; }
  return v;
}

/* ---------- Beregninger ---------- */
const weekSessions = () => S.sessions.filter(s => weekStart(s.date) === weekStart(today())).length;
const weekMinutes = () => activityMinutes(S.cardio.filter(c => weekStart(c.date) === weekStart(today())));
const lastWeight = () => { for (let i = S.body.length - 1; i >= 0; i--) if (S.body[i].kg) return S.body[i]; return null; };
const perHand = ex => ex.eq === 'manual' && !['goblet', 'tricepsover', 'manualroing'].includes(ex.id);
/* To manualer og øvelser per side teller begge sider */
const sessionVolume = s => s.items.reduce((a, i) => { const ex = EX[i.ex], k = (perHand(ex) ? 2 : 1) * (ex.uni ? 2 : 1); return a + i.sets.reduce((b, x) => b + (ex.time ? 0 : (x.kg || 0) * x.reps * k), 0); }, 0);
const best = (sets, ex) => ex.time ? Math.max(...sets.map(s => s.reps)) : Math.max(...sets.map(e1rm)) || 0;
function records(sess) {
  const out = [];
  for (const it of sess.items) {
    const ex = EX[it.ex], prev = S.sessions.filter(s => s.id !== sess.id && s.date <= sess.date).flatMap(s => s.items.filter(i => i.ex === it.ex).flatMap(i => i.sets));
    if (!prev.length) continue;
    const kg = a => Math.max(0, ...a.map(s => s.kg || 0)), reps = a => Math.max(0, ...a.map(s => s.reps));
    if (kg(it.sets) > kg(prev)) out.push(`${ex.name}: ${num(kg(it.sets), 2)} kg er ny høyeste vekt.`);
    else if (kg(it.sets) === 0 && kg(prev) === 0 && reps(it.sets) > reps(prev)) out.push(`${ex.name}: ${reps(it.sets)} ${ex.time ? 'sekunder' : 'repetisjoner'} er ny rekord.`);
  }
  return out;
}
function weightPace() {
  const w = S.body.filter(b => b.kg && dayDiff(b.date, today()) <= 28);
  if (w.length < 4) return null;
  const span = dayDiff(w[0].date, w[w.length - 1].date); if (span < 14) return null;
  const avg = a => a.reduce((s, b) => s + b.kg, 0) / a.length, k = Math.max(2, Math.floor(w.length / 3));
  const a = w.slice(0, k), b = w.slice(-k), mid = q => q.reduce((s, x) => s + dayDiff(w[0].date, x.date), 0) / q.length;
  const d = mid(b) - mid(a); return d > 0 ? (avg(b) - avg(a)) / d * 7 : null;
}

/* ---------- I dag ---------- */
function vIdag() {
  const p = S.program, d = p?.days[S.nextDay % p.days.length], n = weekSessions(), goal = p?.days.length || 0;
  const gear = `<a class="icb gear" href="#/data" aria-label="Data og innstillinger">${icon('gear')}</a>`;
  if (!p) return `<div class="page">${head('I dag', undefined, gear)}${empty('Du har ikke noe program ennå', 'Svar på noen spørsmål, så får du et forslag du kan endre fritt.', btn('Lag program', 'wizard'), 'kneboykropp')}</div>`;
  const A = S.active, first = (A ? A.items[A.idx] : d.items[0])?.ex, title = A ? A.name : d.name;
  const sets = (A ? A.items : d.items).reduce((a, i) => a + i.sets, 0);
  const done = A ? A.items.reduce((a, i) => a + i.done.length, 0) : 0;
  const mins = Math.max(10, Math.round(sets * 2.75 / 5) * 5);
  const t = activityTarget(S), lw = lastWeight();
  let why = A ? `${A.date === today() ? 'Økten er i gang.' : `Økten ble startet ${shortDate(A.date)}.`} ${plural(done, 'sett', 'sett')} av ${sets} er ferdig.` : d.items.length ? `${plural(d.items.length, 'øvelse', 'øvelser')}, omtrent ${mins} minutter.` : 'Denne økten har ingen øvelser ennå.';
  if (!A && n >= goal && goal) why = `${goal === 1 ? 'Ukens økt' : `Ukens ${goal} økter`} er gjort. ${why}`;
  const main = A ? btn('Fortsett økten', 'resume') : d.items.length ? btn('Start økt', 'start') : `<a class="btn pri" href="#/program/${d.id}">Legg til øvelser</a>`;
  const nag = needBackup();
  return `<div class="page idag"><section class="hero sky">${gear}${first ? figure(first, { decor: 1 }) : ''}</section>
    <section class="lead"><h1 tabindex="-1">${esc(title)}</h1><p>${why}</p>${main}
    ${!A && (d.items.length || p.days.length > 1) ? `<div class="subs">${p.days.length > 1 ? btn('Velg en annen økt', 'pickday', '', 'txt') : ''}${d.items.length && S.profile?.place === 'senter' ? btn('Tren hjemme i dag', 'start', 'data-home="1"', 'txt') : ''}</div>` : ''}</section>
    <section><h2>Denne uken</h2>${meter('Styrke', n, goal, goal === 1 ? 'økt' : 'økter')}${meter('Aktivitet', weekMinutes(), t, 'minutter')}
      <p class="mut">Høy intensitet teller dobbelt. ${S.profile?.goal === 'vekt' ? (t < 300 ? 'Målet øker med 15 minutter etter hver uke du når det, opp til 300.' : 'Du er på 300 minutter, som er toppen av opptrappingen.') : 'Minst 150 minutter i uken er det nasjonale rådet.'}</p>
      <a class="btn sec" href="#/aktivitet">Loggfør aktivitet</a></section>
    ${nextMile()}
    ${S.profile?.goal === 'vekt' && S.profile.target ? `<section><h2>Vektmål</h2>${goalText(lw)}<a class="btn sec" href="#/maling">Registrer vekt</a></section>` : ''}
    ${nag ? `<section class="note"><h2>Ta en sikkerhetskopi</h2><p>${S.lastExport ? `Forrige kopi er fra ${shortDate(S.lastExport)}.` : 'Du har ikke tatt noen kopi ennå.'} Uten kopi mister du alt hvis appen slettes eller telefonen blir borte.</p><div class="subs">${btn('Eksporter nå', 'export', '', 'sec')}${btn('Minn meg på det senere', 'snooze', '', 'txt')}</div></section>` : ''}</div>`;
}
function mileRow(m) {
  const M = MILE[m.k], floor = Math.floor(m.v * 10 + 1e-8) / 10, at = m.got[m.got.length - 1], last = at ? `Sist nådd: ${mileText(m.k, m.prev).replace(/^./, c => c.toLowerCase())}, ${(at.slice(0, 4) === today().slice(0, 4) ? shortDate(at) : toDate(at).toLocaleDateString('nb-NO', { day: 'numeric', month: 'short', year: 'numeric' })).replace(/\.$/, '')}.` : '';
  return { M, last, bar: m.next ? meter('Neste trinn', floor, m.next, m.next === 1 ? M.one : M.many, `${M.name}, neste trinn`) : '' };
}
function nextMile() {
  const m = nearestMile(S); if (!m) return '';
  return `<section><h2>Neste milepæl</h2><a class="mile" href="#/milepaler">${badge(m.k, m.got.length)}<span><b>${esc(mileText(m.k, m.next))}</b><small>${num(Math.floor(m.v * 10 + 1e-8) / 10)} av ${num(m.next)} ${m.next === 1 ? MILE[m.k].one : MILE[m.k].many}</small></span>${icon('next')}</a></section>`;
}
const cheerList = l => `<ul class="cheer">${l.map(m => `<li>${badge(m.k, m.level, 'rise')}<span><b>${esc(mileText(m.k, m.n))}</b><small>${esc(MILE[m.k].d)}</small></span></li>`).join('')}</ul>`;
let cheer = null;
function showCheer() { const l = cheer; cheer = null; if (l?.length) dialog(`<h2>${l.length === 1 ? 'Ny milepæl' : 'Nye milepæler'}</h2><p>Aktiviteten er lagret.</p>${cheerList(l)}<div class="acts"><button class="btn pri" value="">Lukk</button></div>`, null, 600); }
function vMilepaler() {
  const l = milestones(S).filter(m => !MILE[m.k].hidden || m.got.length), n = l.reduce((a, m) => a + m.got.length, 0), all = l.reduce((a, m) => a + MILE[m.k].t.length, 0);
  return `<div class="page">${head('Milepæler', 'fremgang')}<p class="sum">${n ? `${n} av ${all} er nådd.` : 'Den første får du når du fullfører en styrkeøkt.'}</p><p class="mut">Alt telles totalt og aldri som dager på rad. Hviledager, ferie og sykdom tar ikke noe fra deg.</p>${n ? '' : `<a class="btn pri" href="#/idag">Gå til dagens økt</a>`}
    <ul class="miles">${l.map(m => { const r = mileRow(m); return `<li>${badge(m.k, m.got.length)}<div><h2>${r.M.name}</h2><p class="mut">${r.M.d}</p>${r.last ? `<p>${esc(r.last)}</p>` : ''}${r.bar}</div></li>`; }).join('')}</ul></div>`;
}
function goalText(lw) {
  const p = S.profile, now = lw?.kg ?? p.startWeight, lost = p.startWeight - now, total = p.startWeight - p.target, pace = weightPace();
  let t = now <= p.target ? `<p>Du har nådd målet på ${num(p.target)} kg. Fortsett med mye aktivitet for å holde vekten.</p>` : `<p>${num(now)} kg nå. ${num(now - p.target)} kg igjen til ${num(p.target)} kg.</p>`;
  t += meter('Nådd så langt', Math.max(0, Math.round(lost * 10) / 10), Math.round(total * 10) / 10, 'kg');
  if (pace !== null && pace < -1) t += `<p class="warn">Vekten har gått ned mer enn 1 kg i uken de siste ukene. Spis nok, og snakk med fastlegen hvis det fortsetter eller du kjenner deg slapp.</p>`;
  return t;
}
function needBackup() {
  if (!S.sessions.length && !S.cardio.length && !S.body.length) return false;
  if (S.snooze && today() < S.snooze) return false;
  return dayDiff(S.lastExport || S.created, today()) >= 30;
}

/* ---------- Økt ---------- */
function startSession(day, home) {
  const used = [];
  const items = day.items.map(i => {
    let ex = i.ex, lo = i.lo, hi = i.hi;
    if (home && !availableAt(EX[ex], 'hjemme', S.profile.dumb)) {
      const alt = alternatives(ex, { place: 'hjemme', dumb: S.profile.dumb, not: used.concat(day.items.map(x => x.ex), bannedEx()) })[0];
      if (!alt) return null; ex = alt.id;[lo, hi] = repsFor(alt, S.profile.level);
    }
    used.push(ex); return { ex, sets: i.sets, lo, hi, done: [] };
  }).filter(Boolean);
  if (!items.length) { toast('Ingen av øvelsene har en hjemmevariant. Legg til øvelser i programmet.', true); return; }
  S.active = { id: uid(), start: Date.now(), date: today(), dayId: day.id, name: day.name, idx: 0, items, draft: null, restStart: null };
  newDraft(); save(); go('okt');
}
const bannedEx = () => (S.profile?.avoid || []).flatMap(a => AVOID[a].ex);
function newDraft() {
  const A = S.active, it = A.items[A.idx], prev = it.done[it.done.length - 1], sg = suggest(S, it), ls = lastSets(S, it.ex)?.sets[it.done.length];
  A.draft = { kg: prev ? prev.kg : sg.kg, reps: prev ? prev.reps : sg.reps, rir: null, rest: null };
  if (!prev && !sg.why && ls) A.draft.kg = ls.kg;
}
const showKg = ex => ex.eq !== 'kropp' || ex.load;
function vOkt() {
  const A = S.active; if (!A) return null;
  const it = A.items[A.idx], ex = EX[it.ex], D = A.draft, last = lastSets(S, it.ex), sg = suggest(S, it), full = it.done.length >= it.sets, lastEx = A.idx === A.items.length - 1;
  const anyDone = A.items.some(i => i.done.length);
  const extra = full && !A.more;
  const form = `<form class="setform" data-submit="set" novalidate><h2>Sett ${it.done.length + 1}${it.done.length < it.sets ? ` av ${it.sets}` : ''}</h2>
    ${showKg(ex) ? stepper('kg', ex.eq === 'kropp' ? 'Ekstra vekt i kg' : perHand(ex) ? 'Vekt per manual i kg' : 'Vekt i kg', kgv(D.kg), ex.step || 2.5) : ''}
    ${stepper('reps', ex.time ? 'Sekunder' : ex.uni ? 'Repetisjoner per side' : 'Repetisjoner', D.reps ?? '', ex.time ? 5 : 1)}
    ${ex.time ? '' : `<fieldset class="rir"><legend>Hvor mange til kunne du klart?</legend><div class="seg">${[0, 1, 2, 3, 4].map(n => `<label><input type="radio" name="rir" value="${n}" ${D.rir === n ? 'checked' : ''}><span>${n === 4 ? '4+' : n}</span></label>`).join('')}</div></fieldset>`}
    ${anyDone ? `<div class="field"><label for="rest">Hvile før settet i sekunder (valgfritt)</label><div class="restrow"><div class="inp"><input id="rest" inputmode="numeric" autocomplete="off" value="${D.rest ?? ''}" aria-describedby="rest-e"></div><button type="button" class="btn sec" data-act="rest" id="restb">${A.restStart ? 'Stopp ' + clock(Math.floor((Date.now() - A.restStart) / 1000)) : 'Ta tiden'}</button></div><p class="err" id="rest-e" aria-live="polite"></p></div>` : ''}
    <div class="dock"><button class="btn pri" type="submit">Fullfør sett</button></div></form>`;
  const doneBar = `<div class="dock">${lastEx ? btn('Fullfør økten', 'finish') : btn('Neste øvelse', 'move', 'data-d="1"')}</div>`;
  return `<div class="page okt"><header class="top"><button type="button" class="icb" data-act="leave" aria-label="Lukk økten">${icon('x')}</button><p class="count">Øvelse ${A.idx + 1} av ${A.items.length}</p><button type="button" class="icb" data-act="anim" aria-label="${Anim.playing ? 'Stopp animasjonen' : 'Spill animasjonen'}">${icon(Anim.playing ? 'pause' : 'play')}</button></header>
    ${figure(it.ex)}
    <section class="lead"><h1 tabindex="-1">${esc(ex.name)}</h1><p>${plural(it.sets, 'sett', 'sett')}, ${itemReps(it)}.${last ? ` Sist: ${last.sets.map(s => setText(s, ex)).join(', ')}.` : ''}</p>${sg.why && !it.done.length ? `<p class="hint">${sg.why}</p>` : ''}</section>
    ${it.done.length ? `<ul class="sets" aria-label="Ferdige sett">${it.done.map((s, i) => `<li><button type="button" data-act="editset" data-i="${i}"><span>Sett ${i + 1}</span><b>${setText(s, ex)}</b><small>${[s.rir != null ? `${s.rir === 4 ? '4+' : s.rir} igjen` : '', s.rest ? `hvile ${clock(s.rest)}` : ''].filter(Boolean).join(', ')}</small>${icon('next')}</button></li>`).join('')}</ul>` : ''}
    ${extra ? doneBar : form}
    <section class="more">${extra ? btn('Legg til ett sett', 'moreset', '', 'txt') : ''}${A.idx > 0 ? btn('Forrige øvelse', 'move', 'data-d="-1"', 'txt') : ''}${!lastEx && !extra ? btn('Hopp til neste øvelse', 'move', 'data-d="1"', 'txt') : ''}${it.done.length ? '' : btn('Bytt øvelse', 'swapnow', '', 'txt')}${btn('Slik gjør du øvelsen', 'tips', `data-ex="${it.ex}"`, 'txt')}${lastEx && extra ? '' : btn('Avslutt økten', 'finish', '', 'txt')}</section></div>`;
}
const stepper = (id, label, val, step) => `<div class="field"><label for="${id}">${label}</label><div class="stepper"><button type="button" data-act="step" data-f="${id}" data-d="${-step}" aria-label="Mindre">−</button><input id="${id}" inputmode="decimal" autocomplete="off" value="${esc(val)}" aria-describedby="${id}-e"><button type="button" data-act="step" data-f="${id}" data-d="${step}" aria-label="Mer">+</button></div><p class="err" id="${id}-e" aria-live="polite"></p></div>`;
function readDraft() {
  const A = S.active; if (!A?.draft) return;
  const g = id => { const e = document.getElementById(id); if (!e) return undefined; const v = parseNum(e.value); return Number.isNaN(v) ? undefined : v; };
  for (const k of ['kg', 'reps', 'rest']) { const v = g(k); if (v !== undefined) A.draft[k] = v; }
  const r = $('input[name=rir]:checked'); A.draft.rir = r ? +r.value : null;
}
/* Et ekstra trykk rett etter at et sett er lagret, skal ikke treffe den nye knappen på samme sted */
let guard = 0;
function submitSet() {
  const A = S.active, it = A.items[A.idx], ex = EX[it.ex];
  const kg = showKg(ex) ? readNum('kg', 0, 999, { opt: ex.eq === 'kropp' }) : 0; if (kg === undefined) return;
  const reps = readNum('reps', 1, ex.time ? 3600 : 200, { int: 1 }); if (reps === undefined) return;
  let rest = readNum('rest', 1, 3600, { opt: 1, int: 1 }); if (rest === undefined) return;
  if (A.restStart) { rest = Math.min(3600, Math.max(1, Math.round((Date.now() - A.restStart) / 1000))); A.restStart = null; }
  const r = $('input[name=rir]:checked');
  A.lastAt = Date.now(); guard = performance.now() + 600;
  it.done.push({ kg: kg || 0, reps, rir: r ? +r.value : null, rest });
  A.more = false; newDraft(); save(); render();
  say(`Sett ${it.done.length} er lagret`);
  const f = $('.dock .btn'); if (f) f.focus({ preventScroll: true });
}
function finish() {
  const A = S.active, items = A.items.filter(i => i.done.length).map(i => ({ ex: i.ex, sets: i.done }));
  const quit = () => { S.active = null; save(); go('idag'); };
  if (!items.length) return confirmBox('Avslutte uten å lagre?', 'Du har ikke fullført noen sett, så økten blir ikke lagret i dagboken.', 'Avslutt', quit);
  const store = () => {
    const A = S.active, items = A.items.filter(i => i.done.length).map(i => ({ ex: i.ex, sets: i.done }));
    const s = { id: A.id, date: A.date, min: Math.min(1440, Math.max(1, Math.round(((A.lastAt || Date.now()) - A.start) / 6e4))), dayId: A.dayId, name: A.name, note: '', items };
    S.sessions.push(s); sortAll(S);
    const i = S.program ? S.program.days.findIndex(d => d.id === A.dayId) : -1; if (i >= 0) S.nextDay = (i + 1) % S.program.days.length;
    S.active = null; save(); go('ferdig/' + s.id);
  };
  const left = A.items.reduce((a, i) => a + Math.max(0, i.sets - i.done.length), 0);
  if (left) return confirmBox('Fullføre økten nå?', `${plural(left, 'sett', 'sett')} gjenstår. Settene du har gjort, blir lagret.`, 'Fullfør økten', store);
  store();
}
function vFerdig(id) {
  const s = S.sessions.find(x => x.id === id); if (!s) return null;
  const fresh = newMiles(milestones({ sessions: S.sessions.filter(x => x !== s), cardio: S.cardio }), S);
  const v = sessionVolume(s), r = records(s), n = s.items.reduce((a, i) => a + i.sets.length, 0);
  return `<div class="page ferdig"><section class="hero sky">${figure(s.items[0].ex, { decor: 1 })}</section><section class="lead"><h1 tabindex="-1">Økten er lagret</h1><p>${plural(n, 'sett', 'sett')} på ${plural(s.min, 'minutt', 'minutter')}${v ? `, og ${num(v, 0)} kg løftet til sammen` : ''}.</p>${btn('Ferdig', 'done')}</section>
    ${fresh.length ? `<section><h2>${fresh.length === 1 ? 'Ny milepæl' : 'Nye milepæler'}</h2>${cheerList(fresh)}<a class="btn sec" href="#/milepaler">Se alle milepæler</a></section>` : ''}
    ${r.length ? `<section><h2>Nytt i dag</h2><ul class="plain">${r.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>` : ''}
    <section><div class="field"><label for="note">Notat (valgfritt)</label><textarea id="note" rows="3" maxlength="1000" data-note="${s.id}">${esc(s.note)}</textarea></div></section></div>`;
}

/* ---------- Dagbok ---------- */
function vDagbok(id) {
  if (id) return vSession(id);
  const all = S.sessions.map(s => ({ k: 's', d: s.date, s })).concat(S.cardio.map(c => ({ k: 'c', d: c.date, s: c }))).sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : 0);
  if (!all.length) return `<div class="page">${head('Dagbok')}${empty('Her samles øktene dine', 'Styrkeøkter havner her når du fullfører dem. Gåturer, løping og sykling fører du selv.', '<a class="btn pri" href="#/aktivitet">Loggfør aktivitet</a>', 'utfall')}</div>`;
  let m = '', h = '';
  for (const { k, d, s } of all.slice(0, vDagbok.n)) {
    const mm = toDate(d).toLocaleDateString('nb-NO', { month: 'long', year: 'numeric' });
    if (mm !== m) { h += (m ? '</ul></section>' : '') + `<section><h2>${mm[0].toUpperCase() + mm.slice(1)}</h2><ul class="list">`; m = mm; }
    h += k === 's' ? `<li><a href="#/dagbok/${s.id}"><span><b>${esc(s.name)}</b><small>${dateText(d)}, ${plural(s.items.reduce((a, i) => a + i.sets.length, 0), 'sett', 'sett')}, ${s.min} min</small></span>${icon('next')}</a></li>`
      : `<li><a href="#/aktivitet/${s.id}"><span><b>${CARDIO[s.type]}</b><small>${dateText(d)}, ${s.min} min${s.km ? `, ${num(s.km, 2)} km` : ''}, ${INT[s.int].toLowerCase()} intensitet</small></span>${icon('next')}</a></li>`;
  }
  return `<div class="page">${head('Dagbok')}<a class="btn pri" href="#/aktivitet">Loggfør aktivitet</a>${h}</ul></section>${all.length > vDagbok.n ? btn('Vis eldre', 'older', '', 'sec') : ''}</div>`;
}
vDagbok.n = 40;
const INT = { lett: 'Lett', moderat: 'Moderat', hoy: 'Høy' };
const sessionSub = s => `${dateText(s.date)}, ${plural(s.min, 'minutt', 'minutter')}${sessionVolume(s) ? `, ${num(sessionVolume(s), 0)} kg løftet` : ''}`;
function vSession(id) {
  const s = S.sessions.find(x => x.id === id); if (!s) return null;
  return `<div class="page">${head(s.name, 'dagbok')}<p class="mut" id="ssub">${sessionSub(s)}</p>
    ${s.items.map((i, x) => `<section class="tight"><h2><a href="#/ovelse/${i.ex}">${esc(EX[i.ex].name)}</a></h2><ul class="sets">${i.sets.map((q, y) => `<li><button type="button" data-act="editold" data-s="${id}" data-x="${x}" data-i="${y}"><span>Sett ${y + 1}</span><b>${setText(q, EX[i.ex])}</b><small>${[q.rir != null ? `${q.rir === 4 ? '4+' : q.rir} igjen` : '', q.rest ? `hvile ${clock(q.rest)}` : ''].filter(Boolean).join(', ')}</small>${icon('next')}</button></li>`).join('')}</ul></section>`).join('')}
    <section>${field('smin', 'Varighet', s.min, { unit: 'minutter', mode: 'numeric', attr: `data-smin="${id}"` })}${field('sdate', 'Dato', s.date, { type: 'date', attr: `data-sdate="${id}" max="${today()}"` })}<div class="field"><label for="note">Notat</label><textarea id="note" rows="3" maxlength="1000" data-note="${id}">${esc(s.note)}</textarea></div>${btn('Slett økten', 'delsession', `data-id="${id}"`, 'txt')}</section></div>`;
}
function setDialog(set, ex, done) {
  dialog(`<h2>Endre sett</h2>${showKg(ex) ? field('dkg', 'Vekt i kg', kgv(set.kg)) : ''}${field('dreps', ex.time ? 'Sekunder' : 'Repetisjoner', set.reps, { mode: 'numeric' })}${ex.time ? '' : `<fieldset class="rir"><legend>Hvor mange til kunne du klart?</legend><div class="seg">${[0, 1, 2, 3, 4].map(n => `<label><input type="radio" name="drir" value="${n}" ${set.rir === n ? 'checked' : ''}><span>${n === 4 ? '4+' : n}</span></label>`).join('')}</div></fieldset>`}${field('drest', 'Hvile før settet i sekunder (valgfritt)', set.rest ?? '', { mode: 'numeric' })}
    <div class="acts"><button class="btn pri" value="lagre">Lagre endringen</button><button class="btn sec" value="slett">Slett settet</button><button class="btn txt" value="" formnovalidate>Avbryt</button></div>`, v => {
    if (v === 'slett') { done(null); return; }
    const kg = showKg(ex) ? readNum('dkg', 0, 999, { opt: ex.eq === 'kropp' }) : 0; if (kg === undefined) return false;
    const reps = readNum('dreps', 1, ex.time ? 3600 : 200, { int: 1 }); if (reps === undefined) return false;
    const rest = readNum('drest', 1, 3600, { opt: 1, int: 1 }); if (rest === undefined) return false;
    const r = $('input[name=drir]:checked'); done({ kg: kg || 0, reps, rir: r ? +r.value : null, rest });
  });
}

/* ---------- Aktivitet og målinger ---------- */
function vAktivitet(id) {
  const c = id ? S.cardio.find(x => x.id === id) : null; if (id && !c) return null;
  return `<div class="page">${head(c ? 'Endre aktivitet' : 'Loggfør aktivitet', 'dagbok')}<form data-submit="cardio" data-id="${id || ''}" novalidate>
    <div class="field"><label for="type">Aktivitet</label><div class="inp"><select id="type">${Object.entries(CARDIO).map(([k, v]) => `<option value="${k}" ${(c?.type || S.cardio[S.cardio.length - 1]?.type || 'gange') === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div></div>
    ${field('min', 'Varighet', c?.min, { unit: 'minutter', mode: 'numeric' })}${field('km', 'Distanse (valgfritt)', kgv(c?.km), { unit: 'km' })}
    <fieldset><legend>Intensitet</legend>${radios('int', [['lett', 'Lett', 'Du kan synge. Teller ikke mot ukemålet, men er fortsatt bra.'], ['moderat', 'Moderat', 'Du blir varm og litt andpusten, som ved rask gange.'], ['hoy', 'Høy', 'Du klarer bare noen få ord om gangen. Teller dobbelt.']], c?.int || 'moderat')}</fieldset>
    ${field('date', 'Dato', c?.date || today(), { type: 'date', attr: `max="${today()}"` })}<div class="field"><label for="cnote">Notat (valgfritt)</label><textarea id="cnote" rows="3" maxlength="1000">${esc(c?.note)}</textarea></div>
    <button class="btn pri" type="submit">${c ? 'Lagre endringen' : 'Lagre aktiviteten'}</button>${c ? btn('Slett aktiviteten', 'delcardio', `data-id="${id}"`, 'txt') : ''}</form></div>`;
}
const BODY = { kg: ['Vekt', 'kg', 30, 350], waist: ['Midje', 'cm', 30, 250], hip: ['Hofte', 'cm', 30, 250], arm: ['Overarm', 'cm', 10, 100], thigh: ['Lår', 'cm', 20, 150] };
function vMaling(id) {
  const b = id ? S.body.find(x => x.id === id) : null; if (id && !b) return null;
  return `<div class="page">${head(b ? 'Endre måling' : 'Registrer måling', 'fremgang')}<p class="mut">Fyll inn det du vil følge. Mål gjerne på samme tid av dagen. Vekten svinger naturlig fra dag til dag.</p><form data-submit="body" data-id="${id || ''}" novalidate>
    ${Object.entries(BODY).map(([k, v]) => field('b' + k, v[0], kgv(b?.[k]), { unit: v[1] })).join('')}${field('date', 'Dato', b?.date || today(), { type: 'date', attr: `max="${today()}"` })}
    <button class="btn pri" type="submit">${b ? 'Lagre endringen' : 'Lagre målingen'}</button>${b ? btn('Slett målingen', 'delbody', `data-id="${id}"`, 'txt') : ''}</form>
    ${!b && S.body.length ? `<section><h2>Tidligere målinger</h2><ul class="list">${S.body.slice(-vMaling.n).reverse().map(x => `<li><a href="#/maling/${x.id}"><span><b>${Object.keys(BODY).filter(k => x[k]).map(k => k === 'kg' ? `${num(x.kg)} kg` : `${BODY[k][0].toLowerCase()} ${num(x[k])} cm`).join(', ')}</b><small>${dateText(x.date)}</small></span>${icon('next')}</a></li>`).join('')}</ul>${S.body.length > vMaling.n ? btn('Vis eldre', 'olderm', '', 'sec') : ''}</section>` : ''}</div>`;
}
vMaling.n = 30;
function readDate(id) { const v = document.getElementById(id).value; if (!/^\d{4}-\d\d-\d\d$/.test(v)) { fail(id, 'Velg en dato.'); return null; } if (v > today()) { fail(id, 'Datoen kan ikke være frem i tid.'); return null; } if (v < '1990-01-01') { fail(id, 'Velg en nyere dato.'); return null; } return v; }

/* ---------- Program ---------- */
function vProgram(dayId) {
  const p = S.program;
  if (!p) return `<div class="page">${head('Program')}${empty('Her ligger treningsprogrammet ditt', 'Svar på noen spørsmål, så får du et forslag du kan endre fritt.', btn('Lag program', 'wizard'), 'goblet')}${libLink()}</div>`;
  if (dayId) return vDay(dayId);
  return `<div class="page">${head('Program')}<p class="mut">${programName(p)}</p>
    <section class="first"><ul class="list">${p.days.map(d => `<li><a href="#/program/${d.id}"><span><b>${esc(d.name)}</b><small>${d.items.map(i => esc(EX[i.ex].name)).join(', ') || 'Ingen øvelser ennå'}</small></span>${icon('next')}</a></li>`).join('')}</ul>${p.days.length < 7 ? btn('Legg til en økt', 'addday', '', 'txt') : ''}</section>
    ${volumeView(p)}${libLink()}
    <section><h2>Bygger på</h2>${sources(GOAL[p.goal].src)}<p class="mut">Oppdeling i økter og opptrapping er Øktboks eget forslag innenfor disse rådene.</p></section>
    <section><h2>Nytt program</h2><p class="mut">Endre mål, dager eller utstyr. Dagboken beholdes.</p>${btn('Lag nytt forslag', 'wizard', '', 'sec')}</section></div>`;
}
const libLink = () => `<section><h2>Øvelser</h2><p class="mut">${Object.keys(EX).length} øvelser med animasjon og teknikktips.</p><a class="btn sec" href="#/ovelser">Se alle øvelser</a></section>`;
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' og ' + a[a.length - 1];
function gapText(p) {
  const g = programGaps(p), name = a => list(a.map(m => MUSCLE[m].toLowerCase()));
  let msg = '';
  if (g.low.length) msg += `<p class="warn">Under rundt 10 sett i uken: ${name(g.low)}. Legg til sett hvis du vil følge rådet for muskelvekst.</p>`;
  if (g.rare.length) msg += `<p class="warn">Trenes sjeldnere enn to ganger i uken: ${name(g.rare)}.</p>`;
  const pr = W || S.profile; if (pr?.place === 'hjemme' && !pr.dumb) msg += `<p class="mut">Ryggen er vanskelig å trene godt uten utstyr. En strikk, manual eller kettlebell gir flere muligheter.</p>`;
  return msg;
}
function volumeView(p) {
  const g = programGaps(p), w = wantsVolume(p), msg = gapText(p);
  return `<section>${Charts.add({ type: 'hbars', title: 'Sett per uke', sub: 'Hovedmuskel teller ett sett, hjelpemuskel et halvt.', unit: 'sett', bars: BIG.map(m => ({ l: MUSCLE[m], y: g.v[m] })), ref: w ? { y: 10, l: 'Rundt 10' } : null, cols: ['Muskelgruppe', 'Sett'], rows: Object.keys(MUSCLE).map(m => [MUSCLE[m], num(g.v[m])]) })}${msg}</section>`;
}
const sources = k => `<ul class="src">${k.map(x => `<li><a href="${SOURCES[x].u}" target="_blank" rel="noopener">${esc(SOURCES[x].t)}</a><p>${esc(SOURCES[x].d)}</p></li>`).join('')}</ul>`;
function vDay(id) {
  const p = S.program, d = p.days.find(x => x.id === id); if (!d) return null;
  return `<div class="page">${head(d.name, 'program')}
    ${d.items.length ? `<ol class="edit">${d.items.map((i, x) => { const e = EX[i.ex]; return `<li><div class="ehead"><a class="thumb" href="#/ovelse/${i.ex}" aria-label="Se ${esc(e.name)}">${figure(i.ex, { still: 1, decor: 1 })}</a><h2>${esc(e.name)}</h2></div>
      <div class="egrid"><div class="field"><label for="s${i.id}">Sett</label><div class="inp"><input id="s${i.id}" inputmode="numeric" value="${i.sets}" data-item="${i.id}" data-k="sets" aria-describedby="s${i.id}-e"></div></div><div class="field"><label for="l${i.id}">${e.time ? 'Sek. fra' : 'Rep. fra'}</label><div class="inp"><input id="l${i.id}" inputmode="numeric" value="${i.lo}" data-item="${i.id}" data-k="lo"></div></div><div class="field"><label for="h${i.id}">Til</label><div class="inp"><input id="h${i.id}" inputmode="numeric" value="${i.hi}" data-item="${i.id}" data-k="hi"></div></div></div><p class="err" id="s${i.id}-e" aria-live="polite"></p>
      <div class="tools">${btn('Bytt', 'swap', `data-id="${i.id}" aria-label="Bytt ${esc(e.name)}"`, 'txt')}${btn('Fjern', 'delitem', `data-id="${i.id}" aria-label="Fjern ${esc(e.name)}"`, 'txt')}<span></span><button type="button" class="icb" data-act="mv" data-id="${i.id}" data-d="-1" aria-label="Flytt ${esc(e.name)} opp" ${x ? '' : 'disabled'}>${icon('up')}</button><button type="button" class="icb" data-act="mv" data-id="${i.id}" data-d="1" aria-label="Flytt ${esc(e.name)} ned" ${x < d.items.length - 1 ? '' : 'disabled'}>${icon('down')}</button></div></li>`; }).join('')}</ol>` : '<p class="mut">Økten er tom. Legg til den første øvelsen.</p>'}
    ${btn('Legg til øvelse', 'additem', `data-day="${id}"`)}
    <section>${field('dname', 'Navn på økten', d.name, { mode: 'text', attr: `data-dname="${id}" maxlength="40"` })}${p.days.length > 1 ? btn('Slett økten', 'delday', `data-id="${id}"`, 'txt') : ''}</section></div>`;
}
function pickExercise(title, ids, on, rest = []) {
  const li = a => a.map(e => `<li><button class="exrow" value="${e.id}"><span class="thumb">${figure(e.id, { still: 1, decor: 1 })}</span><span><b>${esc(e.name)}</b><small>${e.p.map(m => MUSCLE[m]).join(', ')}. ${EQ[e.eq]}</small></span></button></li>`).join('');
  const d = dialog(`<h2>${esc(title)}</h2>${rest.length > 12 ? '<div class="field"><label for="q2">Søk</label><div class="inp"><input id="q2" type="search" autocomplete="off"></div></div>' : ''}<ul class="exlist">${li(ids)}</ul>${rest.length ? `${ids.length ? '<h3>Andre øvelser</h3>' : ''}<ul class="exlist">${li(rest)}</ul>` : ''}<p class="mut none" hidden>Ingen øvelser passer med søket.</p><div class="acts"><button class="btn sec" value="">Avbryt</button></div>`, v => { if (EX[v]) on(v); });
  d.classList.add('tall');
  $('#q2', d)?.addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
  $('#q2', d)?.addEventListener('input', e => { const q = e.target.value.trim().toLowerCase(); let n = 0; d.querySelectorAll('.exlist li').forEach(x => { const hit = x.textContent.toLowerCase().includes(q); x.hidden = !hit; n += hit; }); $('.none', d).hidden = n > 0; });
}

/* ---------- Øvelser ---------- */
let exF = { q: '', m: '' };
function exRows() {
  const q = exF.q.trim().toLowerCase(), l = Object.values(EX).filter(e => (!q || (e.name + ' ' + EQ[e.eq]).toLowerCase().includes(q)) && (!exF.m || e.p.includes(exF.m) || e.s.includes(exF.m))).sort((a, b) => a.name.localeCompare(b.name, 'nb'));
  return l.length ? `<ul class="list ex">${l.map(e => `<li><a href="#/ovelse/${e.id}"><span class="thumb">${figure(e.id, { still: 1, decor: 1 })}</span><span><b>${esc(e.name)}</b><small>${e.p.map(m => MUSCLE[m]).join(', ')}</small></span>${icon('next')}</a></li>`).join('')}</ul>` : `<p class="mut">Ingen øvelser passer. Prøv et annet ord eller en annen muskelgruppe.</p>${btn('Nullstill søket', 'clearq', '', 'sec')}`;
}
const vOvelser = () => `<div class="page">${head('Øvelser', 'program')}<div class="field"><label for="q">Søk</label><div class="inp"><input id="q" type="search" value="${esc(exF.q)}" autocomplete="off"></div></div><div class="field"><label for="mf">Muskelgruppe</label><div class="inp"><select id="mf"><option value="">Alle</option>${Object.entries(MUSCLE).map(([k, v]) => `<option value="${k}" ${exF.m === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div></div><div id="exr" aria-live="polite">${exRows()}</div></div>`;
function vOvelse(id) {
  const e = Object.prototype.hasOwnProperty.call(EX, id) ? EX[id] : null; if (!e) return null;
  const h = liftPoints(id);
  return `<div class="page ovelse">${head(e.name, 'ovelser')}<div class="figwrap">${figure(id)}<button type="button" class="icb" data-act="anim" aria-label="${Anim.playing ? 'Stopp animasjonen' : 'Spill animasjonen'}">${icon(Anim.playing ? 'pause' : 'play')}</button></div>
    <dl class="facts"><div><dt><i class="k1"></i>Hovedmuskler</dt><dd>${e.p.map(m => MUSCLE[m]).join(', ')}</dd></div>${e.s.length ? `<div><dt><i class="k2"></i>Hjelpemuskler</dt><dd>${e.s.map(m => MUSCLE[m]).join(', ')}</dd></div>` : ''}<div><dt>Utstyr</dt><dd>${EQ[e.eq]}${e.alt ? ` eller ${EQ[e.alt].toLowerCase()}` : ''}</dd></div></dl>
    <section><h2>Slik gjør du</h2><ol class="steps">${e.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ol><p class="mut">Stopp hvis det gjør vondt i ledd eller rygg.</p></section>
    ${h.pts.length ? `<section>${liftChart(id, h)}</section>` : ''}
    <section><h2>Kan byttes med</h2><ul class="list ex">${alternatives(id).slice(0, 4).map(o => `<li><a href="#/ovelse/${o.id}"><span class="thumb">${figure(o.id, { still: 1, decor: 1 })}</span><span><b>${esc(o.name)}</b><small>${EQ[o.eq]}</small></span>${icon('next')}</a></li>`).join('')}</ul></section></div>`;
}

/* ---------- Fremgang ---------- */
/* Periodene er hele uker, medregnet denne */
const RANGE = { '4u': ['4 uker', 4], '3m': ['3 mnd', 13], '1a': ['1 år', 52], alt: ['Alt', 1e5] };
const from = () => { const n = RANGE[range][1]; if (n > 9999) { const a = [S.sessions[0]?.date, S.cardio[0]?.date, S.body[0]?.date].filter(Boolean).sort()[0]; return a || today(); } return addDays(weekStart(today()), -7 * (n - 1)); };
function liftPoints(id, since = '0000-00-00') {
  const ex = EX[id], day = {}; let kind = ex.time ? 'time' : 'reps';
  const all = S.sessions.filter(s => s.date >= since).flatMap(s => s.items.filter(i => i.ex === id).map(i => ({ d: s.date, sets: i.sets })));
  /* Makstyrke brukes bare når alle øktene har sett den kan regnes ut fra. Ellers vises tyngste vekt. */
  const kgs = !ex.time && ex.eq !== 'kropp' && all.some(a => a.sets.some(s => s.kg > 0));
  if (kgs) kind = all.every(a => a.sets.some(s => e1rm(s) > 0)) ? 'rm' : 'kg';
  const f = { rm: e1rm, kg: s => s.kg || 0 }[kind] || (s => s.reps);
  for (const a of all) { const y = Math.max(...a.sets.map(f)); if (y > 0) day[a.d] = Math.max(day[a.d] || 0, y); }
  return { kind, pts: Object.keys(day).sort().map(d => ({ d, y: Math.round(day[d] * 10) / 10 })) };
}
const liftChart = (id, h) => { const K = { rm: ['Beregnet makstyrke', 'kg', 'Det du trolig kunne løftet én gang, regnet ut fra settene dine.'], kg: ['Tyngste vekt', 'kg', EX[id].eq === 'manual' && perHand(EX[id]) ? 'Per manual.' : ''], reps: ['Flest repetisjoner i ett sett', 'rep', EX[id].load ? 'Ekstra vekt er ikke regnet med.' : ''], time: ['Lengste sett', 'sek', ''] }[h.kind]; return Charts.add({ type: 'line', title: `${EX[id].name}: ${K[0].toLowerCase()}`, sub: K[2], unit: K[1], pts: h.pts, minPad: 2, cols: ['Dato', K[1]], rows: h.pts.map(p => [dateText(p.d), num(p.y)]).reverse() }); };
function buckets() {
  const a = weekStart(from()), b = weekStart(today()), n = Math.round(dayDiff(a, b) / 7) + 1, out = [];
  if (n <= 60) for (let i = 0; i < n; i++) { const s = addDays(a, i * 7), e = addDays(s, 6); out.push({ s, e, l: shortDate(s), full: `${shortDate(s)} til ${shortDate(e)}` }); }
  else { const d = toDate(from()); d.setDate(1); while (ymd(d) <= today()) { const s = ymd(d), t = new Date(d.getFullYear(), d.getMonth() + 1, 0, 12), f = d.toLocaleDateString('nb-NO', { month: 'short', year: 'numeric' }); out.push({ s, e: ymd(t), l: f, full: f, month: 1 }); d.setMonth(d.getMonth() + 1); } }
  return out;
}
const mileLink = () => { const l = milestones(S), n = l.reduce((a, m) => a + m.got.length, 0), top = l.filter(m => m.got.length).sort((a, b) => a.got[a.got.length - 1] < b.got[b.got.length - 1] ? 1 : -1)[0]; return `<section class="tight"><a class="mile" href="#/milepaler">${badge(top ? top.k : 'okter', top ? top.got.length : 0)}<span><b>Milepæler</b><small>${n ? `${n} nådd. Sist: ${esc(mileText(top.k, top.prev).replace(/^./, c => c.toLowerCase()))}` : 'Ingen nådd ennå'}</small></span>${icon('next')}</a></section>`; };
function vFremgang() {
  if (!S.sessions.length && !S.cardio.length && !S.body.length) return `<div class="page">${head('Fremgang')}${empty('Her ser du utviklingen din', 'Grafene fylles etter hvert som du trener og registrerer vekt eller mål.', '<a class="btn pri" href="#/maling">Registrer første måling</a>', 'sidehev')}</div>`;
  const F = from(), se = S.sessions.filter(s => s.date >= F), ca = S.cardio.filter(c => c.date >= F), bo = S.body.filter(b => b.date >= F), B = buckets(), mon = B[0]?.month, per = mon ? 'måned' : 'uke';
  const sum = (l, f) => B.map(b => { const y = f(l.filter(x => x.date >= b.s && x.date <= b.e)); return { l: b.l, full: b.full, y: Math.round(y * 10) / 10 }; });
  const w = bo.filter(b => b.kg), parts = [];
  if (se.length) parts.push(plural(se.length, 'styrkeøkt', 'styrkeøkter')); if (ca.length) parts.push(`${num(ca.reduce((a, c) => a + c.min, 0), 0)} minutter aktivitet`);
  if (w.length > 1) { const d = w[w.length - 1].kg - w[0].kg; parts.push(Math.abs(d) < .05 ? 'stabil vekt' : `${num(Math.abs(d))} kg ${d < 0 ? 'ned' : 'opp'}`); }
  let h = `<div class="page">${head('Fremgang')}<a class="btn pri" href="#/maling">Registrer måling</a><fieldset class="range"><legend>Periode</legend><div class="seg">${Object.entries(RANGE).map(([k, v]) => `<label><input type="radio" name="range" value="${k}" ${k === range ? 'checked' : ''}><span>${v[0]}</span></label>`).join('')}</div></fieldset><p class="sum">${parts.length ? parts.join(', ').replace(/^./, c => c.toUpperCase()) + '.' : 'Ingenting er registrert i denne perioden.'}</p>${mileLink()}`;
  if (w.length) { const g = S.profile?.goal === 'vekt' && S.profile.target; h += `<section>${Charts.add({ type: 'line', title: 'Vekt', sub: w.length > 2 ? 'Linjen er snittet av de siste sju dagene. Prikkene er enkeltmålinger.' : '', avg: w.length > 2, unit: 'kg', pts: dedupe(w, 'kg'), ref: g ? { y: g, l: `Mål ${num(g)} kg` } : null, cols: ['Dato', 'kg'], rows: w.map(b => [dateText(b.date), num(b.kg)]).reverse() })}</section>`; }
  if (ca.length) { const y = sum(ca, activityMinutes), t = activityTarget(S); h += `<section>${Charts.add({ type: 'cols', title: `Aktivitet per ${per}`, sub: 'Høy intensitet teller dobbelt, lett teller ikke.', unit: 'min', min: mon ? 1 : 150, bars: y, ref: mon ? null : { y: t, l: `Mål ${t} min` }, xName: per, cols: [per[0].toUpperCase() + per.slice(1), 'Minutter'], rows: y.map(b => [b.full, num(b.y, 0)]).reverse() })}</section>`; const T = {}; ca.forEach(c => { T[c.type] = (T[c.type] || 0) + c.min; }); const tt = Object.entries(T).sort((a, b) => b[1] - a[1]); if (tt.length > 1) h += `<section>${Charts.add({ type: 'hbars', title: 'Aktivitet etter type', sub: 'Faktiske minutter, alle intensiteter.', unit: 'min', bars: tt.map(([k, v]) => ({ l: CARDIO[k], y: v })), cols: ['Type', 'Minutter'], rows: tt.map(([k, v]) => [CARDIO[k], num(v, 0)]) })}</section>`; }
  if (se.length) {
    const y = sum(se, l => l.length), g = S.program?.days.length; h += `<section>${Charts.add({ type: 'cols', int: 1, title: `Styrkeøkter per ${per}`, unit: 'økter', min: 4, bars: y, ref: g && !mon ? { y: g, l: `Mål ${g}` } : null, cols: [per[0].toUpperCase() + per.slice(1), 'Økter'], rows: y.map(b => [b.full, num(b.y)]).reverse() })}</section>`;
    const tot = volume(se.flatMap(s => s.items.map(i => ({ ex: i.ex, sets: i.sets.length })))), a0 = weekStart(se[0].date), wk = Math.max(1, Math.round(dayDiff(a0, weekStart(today())) / 7) + 1), ms = Object.keys(MUSCLE).map(m => ({ l: MUSCLE[m], y: Math.round(tot[m] / wk * 10) / 10 }));
    h += `<section>${Charts.add({ type: 'hbars', title: 'Sett per muskelgruppe', sub: 'Snitt per uke siden første økt i perioden.', unit: 'sett', bars: ms, ref: S.program && wantsVolume(S.program) ? { y: 10, l: 'Rundt 10' } : null, cols: ['Muskelgruppe', 'Sett per uke'], rows: ms.map(m => [m.l, num(m.y)]) })}</section>`;
    const L = {}; se.forEach(s => s.items.forEach(i => { L[i.ex] = (L[i.ex] || 0) + 1; })); const ids = Object.keys(L).sort((a, b) => L[b] - L[a]); if (!ids.includes(liftPick)) liftPick = ids[0];
    h += `<section><h2>Styrke per øvelse</h2><div class="field"><label for="lift">Øvelse</label><div class="inp"><select id="lift">${ids.map(i => `<option value="${i}" ${i === liftPick ? 'selected' : ''}>${esc(EX[i].name)}</option>`).join('')}</select></div></div>${liftPoints(liftPick, F).pts.length ? liftChart(liftPick, liftPoints(liftPick, F)) : ''}</section>`;
  }
  for (const k of ['waist', 'hip', 'arm', 'thigh']) { const m = dedupe(bo.filter(b => b[k]), k); if (m.length) h += `<section>${Charts.add({ type: 'line', title: BODY[k][0], unit: 'cm', pts: m, minPad: 1, cols: ['Dato', 'cm'], rows: m.map(p => [dateText(p.d), num(p.y)]).reverse() })}</section>`; }
  return h + '</div>';
}
const dedupe = (l, k) => { const o = {}; l.forEach(b => { o[b.date] = b[k]; }); return Object.keys(o).sort().map(d => ({ d, y: o[d] })); };

/* ---------- Data ---------- */
function vData() {
  const n = S.sessions.length + S.cardio.length + S.body.length;
  return `<div class="page">${head('Data og innstillinger', 'idag')}<p>Alt du registrerer, ligger bare på denne telefonen. Ingenting sendes til andre.</p>
    ${btn('Eksporter sikkerhetskopi', 'export')}<p class="mut">${S.lastExport ? `Forrige kopi: ${dateText(S.lastExport).toLowerCase()}.` : 'Ingen kopi er tatt ennå.'} Lagre filen i Filer, iCloud eller et annet sted utenfor appen.</p>
    <section><h2>Importer</h2><p class="mut">Hent inn en fil du har eksportert før, for eksempel på ny telefon.</p><label class="btn sec file">Velg fil<input type="file" accept=".json,application/json" data-file></label></section>
    ${standalone() || window.PREVIEW ? '' : `<section><h2>Installer på iPhone</h2>${installSteps()}</section>`}
    ${S.profile ? `<section><h2>Mål og utstyr</h2><p class="mut">${S.program ? programName(S.program) : GOAL[S.profile.goal].name}, ${S.profile.place === 'senter' ? 'treningssenter' : 'hjemme'}.</p>${btn('Endre og lag nytt forslag', 'wizard', '', 'sec')}</section>` : ''}
    <section><h2>Kilder</h2>${sources(Object.keys(SOURCES))}<p class="mut">Øktbok gir generelle råd til friske voksne og erstatter ikke hjelp fra helsepersonell.</p></section>
    <section><h2>Slett alt</h2><p class="mut">${n ? `Fjerner programmet og ${plural(n, 'registrering', 'registreringer')} fra telefonen.` : 'Fjerner program og innstillinger fra telefonen.'}</p>${btn('Slett alle data', 'wipe', '', 'sec')}</section></div>`;
}
const installSteps = () => `<ol class="steps"><li>Åpne siden i Safari.</li><li>Trykk på Del-knappen, firkanten med pil opp.</li><li>Velg «Legg til på Hjem-skjerm».</li><li>Åpne Øktbok fra Hjem-skjermen og begynn der.</li></ol><p class="mut">Data du fører i Safari, følger ikke med til appen på Hjem-skjermen. Installer derfor først, eller eksporter og importer.</p>`;
async function exportData() {
  if (window.PREVIEW) { dialog('<h2>Eksport virker i den installerte appen</h2><p>Forhåndsvisningen kan ikke laste ned filer. Bruk den bare til å prøve deg frem.</p><div class="acts"><button class="btn pri" value="">Lukk</button></div>'); return; }
  const name = `oktbok-${today()}.json`, body = JSON.stringify({ app: 'oktbok', v: VERSION, exported: new Date().toISOString(), data: { ...S, active: null } });
  const f = new File([body], name, { type: 'application/json' });
  const ok = () => { S.lastExport = today(); S.snooze = null; save(); render(); toast('Sikkerhetskopien er laget'); };
  if (isIOS() && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); ok(); return; } catch (e) { if (e.name === 'AbortError') { toast('Eksporten ble avbrutt'); return; } } }
  const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 1e4); ok();
}
async function importFile(file) {
  let d, dropped = 0;
  try {
    if (file.size > 3e7) throw new Error('Filen er for stor til å være en sikkerhetskopi.');
    let raw; try { raw = JSON.parse(await file.text()); } catch { throw new Error('Filen kan ikke leses. Velg en .json-fil som er eksportert fra Øktbok.'); }
    ({ data: d, dropped } = cleanImport(raw));
  } catch (e) { dialog(`<h2>Filen ble ikke importert</h2><p>${esc(e.message)} Dataene dine er ikke endret.</p><div class="acts"><button class="btn pri" value="">Lukk</button></div>`); return; }
  const have = S.sessions.length + S.cardio.length + S.body.length || S.program;
  const use = n => { S = Store.S = n; W = null; save(); go('idag'); toast('Sikkerhetskopien er hentet inn'); };
  dialog(`<h2>Hente inn denne kopien?</h2><p>Den har ${plural(d.sessions.length, 'styrkeøkt', 'styrkeøkter')}, ${plural(d.cardio.length, 'aktivitet', 'aktiviteter')} og ${plural(d.body.length, 'måling', 'målinger')}.${dropped ? ` ${plural(dropped, 'rad', 'rader')} i filen har ugyldige verdier og blir ikke med.` : ''}${have ? ' Slå sammen beholder det du har og legger til det som mangler. Erstatt sletter det du har nå.' : ''}</p><div class="acts">${have ? '<button class="btn pri" value="sla">Slå sammen</button><button class="btn sec" value="erst">Erstatt alt</button>' : '<button class="btn pri" value="erst">Hent inn</button>'}<button class="btn txt" value="">Avbryt</button></div>`, v => { if (v === 'sla') use(mergeState(S, d)); if (v === 'erst') use(d); });
}

/* ---------- Oppstart ---------- */
const steps = () => ['maal', ...(W.goal === 'vekt' ? ['vekt'] : []), 'nivaa', 'dager', 'sted', 'hensyn', 'forslag'];
function openWizard() { const p = S.profile || {}; W = { step: 0, goal: p.goal, level: p.level, days: p.days, place: p.place, dumb: p.dumb, avoid: p.avoid || [], height: p.height, weight: lastWeight()?.kg ?? p.startWeight, target: null, pct: null, prog: null, had: !!S.profile }; go('start/0'); }
function vStart(id) {
  if (!W) {
    if (S.profile) { return null; }
    if (id !== undefined) { location.replace('#/start'); return ''; }
    if (isIOS() && !standalone() && !vStart.skip && !window.PREVIEW) return `<div class="page wiz"><section class="hero sky">${figure('kneboykropp', { decor: 1 })}</section><section class="lead"><h1 tabindex="-1">Legg Øktbok på Hjem-skjermen</h1>${installSteps()}${btn('Fortsett i nettleseren', 'skipinstall', '', 'sec')}</section></div>`;
    return `<div class="page wiz"><section class="hero sky">${figure('goblet', { decor: 1 })}</section><section class="lead"><h1 tabindex="-1">Øktbok</h1><p>Treningsprogram og dagbok på din egen telefon. Ingen konto, og ingenting sendes videre.</p>${btn('Lag mitt program', 'wizard')}<label class="btn txt file">Hent inn sikkerhetskopi<input type="file" accept=".json,application/json" data-file></label></section></div>`;
  }
  if (id === undefined) { W = null; return vStart(); }
  /* Bare steg som er godkjent med svarene slik de er nå, kan åpnes */
  const want = Math.max(0, parseInt(id, 10) || 0); W.step = Math.min(want, W.max || 0, steps().length - 1);
  if (W.step !== want) { location.replace('#/start/' + W.step); return ''; }
  const st = steps(), k = st[W.step];
  const Q = {
    maal: () => ['Hva vil du oppnå?', radios('goal', Object.entries(GOAL).map(([v, g]) => [v, g.name, g.d]), W.goal)],
    vekt: () => ['Hvor starter du?', `<p>Tallene brukes til å sette et mål i tråd med norske råd. De blir på telefonen.</p>${field('wh', 'Høyde', kgv(W.height), { unit: 'cm' })}${field('ww', 'Vekt nå', kgv(W.weight), { unit: 'kg' })}<div id="wgoal" aria-live="polite">${weightGoal()}</div><p class="mut">Snakk med legen først hvis du er gravid, under 18 år, har en sykdom eller bruker medisiner som påvirkes av vekt, eller har eller har hatt en spiseforstyrrelse.</p>`],
    nivaa: () => ['Hvor vant er du med styrke?', radios('level', [['ny', 'Ny eller tilbake etter en pause', 'Færre sett og enklere øvelser i starten.'], ['erfaren', 'Jeg har trent jevnt i minst et halvt år', 'Flere sett og øvelser med stang.']], W.level)],
    dager: () => ['Hvor mange dager vil du trene styrke?', radios('days', [[2, '2 dager', 'Nok til å følge det nasjonale rådet.'], [3, '3 dager', 'Hele kroppen hver gang.'], [4, '4 dager', 'Passer hvis du vil trene ofte.']], W.days)],
    sted: () => ['Hvor trener du?', radios('place', [['senter', 'Treningssenter'], ['hjemme', 'Hjemme']], W.place) + `<fieldset><legend>Hva har du hjemme?</legend>${radios('dumb', [['0', 'Bare kroppsvekt'], ['1', 'Manualer eller kettlebell']], W.dumb == null ? '' : W.dumb ? '1' : '0')}</fieldset>`],
    hensyn: () => ['Er det noe du vil unngå?', `<p>Valgfritt. Programmet bruker andre øvelser i stedet.</p><div class="opts">${Object.entries(AVOID).map(([v, a]) => `<label class="opt"><input type="checkbox" name="avoid" value="${v}" ${W.avoid.includes(v) ? 'checked' : ''}><span><b>${a.name}</b></span></label>`).join('')}</div>`],
    forslag: () => ['Forslaget ditt', proposal()]
  }[k]();
  return `<div class="page wiz"><header class="top"><button type="button" class="icb" data-act="wback" aria-label="Tilbake">${icon('back')}</button><p class="count">Steg ${W.step + 1} av ${st.length}</p></header><form data-submit="wiz" novalidate><h1 tabindex="-1">${Q[0]}</h1>${Q[1]}<p class="err" id="wiz-e" aria-live="assertive"></p><div class="dock"><button class="btn pri" type="submit">${k === 'forslag' ? 'Bruk programmet' : 'Neste'}</button></div></form></div>`;
}
/* Et endret svar gjør at stegene etter må gås gjennom på nytt */
const dirty = () => { if (W) { W.max = W.step; W.prog = null; } };
const bmi = () => W.weight && W.height ? W.weight / (W.height / 100) ** 2 : null;
function weightGoal() {
  const b = bmi(); if (!b || W.height < 120 || W.height > 230 || W.weight < 30 || W.weight > 350) return '';
  if (b < 25) return `<p class="note">Med denne høyden og vekten anbefaler ikke rådene vektnedgang. Trykk Neste, så lager vi et program for bedre helse i stedet.</p>`;
  const o = [3, 5, 10].map(p => [p, `${p} prosent, til ${num(W.weight * (1 - p / 100))} kg`, { 3: 'Kan gi helsegevinst.', 5: 'Gir større gevinst.', 10: 'Øvre del av det norske rådet for ett mål.' }[p]]);
  const t = b >= 35 ? 'Rådene anbefaler at du snakker med fastlegen først. Du kan bruke programmet som støtte ved siden av.' : b < 30 ? 'Er du ellers frisk, sier Nasjonalt råd for ernæring at det viktigste er å unngå vektøkning. Et lite mål kan likevel være nyttig hvis du har for eksempel høyt blodtrykk eller stort midjemål.' : '';
  return `${t ? `<p class="note">${t}</p>` : ''}<fieldset><legend>Mål for de neste 3 til 6 månedene</legend>${radios('pct', [...o, ['egen', 'Eget mål']], W.pct)}</fieldset>${W.pct === 'egen' ? field('wt', 'Målvekt', kgv(W.target), { unit: 'kg' }) : ''}`;
}
function proposal() {
  const p = W.prog, t = activityTarget({ profile: { goal: W.goal, level: W.level, start: today() }, cardio: [] });
  return `<p>${programName(p)}. Du kan bytte øvelser, sett og repetisjoner når som helst.</p>${p.days.map(d => `<section class="tight"><h2>${esc(d.name)}</h2><ul class="plain">${d.items.map(i => `<li>${esc(EX[i.ex].name)}, ${plural(i.sets, 'sett', 'sett')}</li>`).join('')}</ul></section>`).join('')}
    ${gapText(p) ? `<section class="tight"><h2>Verdt å vite</h2>${gapText(p)}</section>` : ''}<section class="tight"><h2>Aktivitet</h2><p>${W.goal === 'vekt' ? `Start med ${t} minutter i uken i moderat tempo, for eksempel rask gange. Målet øker med 15 minutter etter hver uke du når det, opp til 300.` : 'Minst 150 minutter i uken i moderat tempo, eller 75 minutter med høy intensitet.'}</p>${W.goal === 'vekt' ? '<p>Kostholdet betyr mest for vekten. Øktbok teller ikke kalorier, men <a href="https://www.helsedirektoratet.no/faglige-rad/kostradene-og-naeringsstoffer" target="_blank" rel="noopener">de nasjonale kostrådene</a> er et godt sted å starte.</p>' : ''}</section>
    <section class="tight"><h2>Bygger på</h2>${sources(GOAL[W.goal].src)}</section>`;
}
function wizNext() {
  if (!W) return;
  const k = steps()[W.step], v = n => $(`input[name=${n}]:checked`)?.value, err = m => { $('#wiz-e').textContent = m; return; };
  if (k === 'maal') { if (!v('goal')) return err('Velg et mål for å gå videre.'); W.goal = v('goal'); }
  if (k === 'nivaa') { if (!v('level')) return err('Velg det som passer best.'); W.level = v('level'); }
  if (k === 'dager') { if (!v('days')) return err('Velg antall dager.'); W.days = +v('days'); }
  if (k === 'sted') { if (!v('place')) return err('Velg hvor du trener.'); if (v('dumb') == null) return err('Velg hva du har hjemme.'); W.place = v('place'); W.dumb = v('dumb') === '1'; }
  if (k === 'hensyn') W.avoid = [...document.querySelectorAll('input[name=avoid]:checked')].map(x => x.value);
  if (k === 'vekt') {
    const h = readNum('wh', 120, 230); if (h === undefined) return; const w = readNum('ww', 30, 350); if (w === undefined) return;
    W.height = h; W.weight = w;
    if (bmi() < 25) { W.goal = 'helse'; W.target = W.pct = null; W.max = 1; go('start/1'); toast('Målet er satt til bedre helse'); return; }
    const p = v('pct'); if (!p) { if (!$('input[name=pct]')) $('#wgoal').innerHTML = weightGoal(); return err('Velg et vektmål.'); }
    if (p === 'egen') { const t = readNum('wt', Math.ceil(w * .9 * 10) / 10, Math.floor((w - .5) * 10) / 10); if (t === undefined) return; W.target = t; }
    else W.target = Math.round(w * (1 - p / 100) * 10) / 10;
    W.pct = p;
  }
  if (k === 'forslag') { if (W.goal === 'vekt' && !(bmi() >= 25 && W.target < W.weight && W.target >= W.weight * .9 - .1)) { dirty(); W.max = 1; go('start/1'); return; } return useProgram(); }
  const n = W.step + 1; W.max = Math.max(W.max || 0, n); if (steps()[n] === 'forslag') W.prog = makeProgram(W);
  W.deep = (W.deep || 0) + 1; go('start/' + n);
}
function useProgram() {
  const same = S.profile?.goal === W.goal && W.goal === 'vekt', vekt = W.goal === 'vekt';
  S.profile = { goal: W.goal, level: W.level, days: W.days, place: W.place, dumb: W.dumb, avoid: W.avoid, height: W.height ?? null, startWeight: vekt ? W.weight : null, target: vekt ? W.target : null, start: same ? S.profile.start : today() };
  S.program = W.prog; S.nextDay = 0;
  if (vekt && lastWeight()?.kg !== W.weight) { const t = S.body.find(b => b.date === today()); if (t) t.kg = W.weight; else S.body.push({ id: uid(), date: today(), kg: W.weight, waist: null, hip: null, arm: null, thigh: null }); }
  W = null; save(); go('idag'); toast('Programmet er klart');
}

/* ---------- Ruting ---------- */
const ROUTES = { idag: vIdag, okt: vOkt, ferdig: vFerdig, dagbok: vDagbok, aktivitet: vAktivitet, maling: vMaling, program: vProgram, ovelser: vOvelser, ovelse: vOvelse, fremgang: vFremgang, milepaler: vMilepaler, data: vData, start: vStart };
const TABS = [['idag', 'I dag', 't1'], ['dagbok', 'Dagbok', 't2'], ['program', 'Program', 't3'], ['fremgang', 'Fremgang', 't4']];
const TABOF = { aktivitet: 'dagbok', ovelser: 'program', ovelse: 'program', maling: 'fremgang', milepaler: 'fremgang', data: 'idag', ferdig: 'idag' };
function render(nav) {
  if (Store.blocked) return;
  let [r, id] = location.hash.replace(/^#\/?/, '').split('/');
  try { id = id && decodeURIComponent(id); } catch { id = ''; }
  if (!Object.prototype.hasOwnProperty.call(ROUTES, r)) r = 'idag';
  if (!S.profile && !S.program && r !== 'start' && !(r === 'data')) { location.replace('#/start'); if (location.hash !== '#/start') return; r = 'start'; }
  Charts.reset();
  const html = ROUTES[r](id);
  if (html == null) { location.replace(r === 'dagbok' || r === 'aktivitet' ? '#/dagbok' : r === 'program' ? '#/program' : r === 'ovelse' ? '#/ovelser' : r === 'maling' ? '#/fremgang' : '#/idag'); return; }
  const full = ['okt', 'start'].includes(r), y = scrollY, key = keyOf(document.activeElement), had = document.activeElement !== document.body;
  app().innerHTML = html; document.body.dataset.r = r;
  const tabs = $('#tabs'); tabs.hidden = full;
  tabs.innerHTML = TABS.map(([k, t, i]) => `<a href="#/${k}" ${(TABOF[r] || r) === k ? 'aria-current="page"' : ''}>${icon(i)}<span>${t}</span></a>`).join('');
  Charts.mount(); Anim.start();
  const sky = !!$('.hero'); document.querySelectorAll('meta[name=theme-color]').forEach((m, i) => { m.content = sky ? ['#3F4A7A', '#1B2044'][i] : ['#F6F6F8', '#131419'][i]; });
  document.title = `${$('h1')?.textContent || 'Øktbok'} | Øktbok`;
  if (nav) { scrollTo(0, 0); $('h1')?.focus({ preventScroll: true }); } else { scrollTo(0, y); if (had) refocus(key); }
  clearInterval(tick); if (r === 'okt' && S.active?.restStart) tick = setInterval(restTick, 500);
  if (r === 'okt') wake(); else if (lock) { lock.release().catch(() => { }); lock = null; }
}
const restTick = () => { const b = $('#restb'); if (b && S.active?.restStart) b.textContent = 'Stopp ' + clock(Math.floor((Date.now() - S.active.restStart) / 1000)); };
let lock = null;
async function wake() { if (lock || !navigator.wakeLock) return; try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } catch { lock = null; } }

/* ---------- Handlinger ---------- */
const curDay = () => S.program.days.find(d => d.id === location.hash.split('/')[2]);
const ACT = {
  back: d => go(d.to), wizard: openWizard, resume: () => go('okt'),
  start: d => startSession(S.program.days[S.nextDay % S.program.days.length], !!d.home),
  pickday: () => dialog(`<h2>Velg økt</h2><div class="acts col">${S.program.days.map((x, i) => `<button class="btn sec" value="d${i}">${esc(x.name)}</button>`).join('')}<button class="btn txt" value="">Avbryt</button></div>`, v => { S.nextDay = +v.slice(1); save(); render(); }),
  step: d => { const e = document.getElementById(d.f), v = parseNum(e.value); e.value = kgv(Math.max(0, (Number.isNaN(v) || v === null ? 0 : v) + Number(d.d))); e.removeAttribute('aria-invalid'); const m = document.getElementById(d.f + '-e'); if (m) m.textContent = ''; readDraft(); save(); },
  rest: () => { const A = S.active; readDraft(); if (A.restStart) { A.draft.rest = Math.max(1, Math.round((Date.now() - A.restStart) / 1000)); A.restStart = null; } else A.restStart = Date.now(); save(); render(); $('#restb')?.focus({ preventScroll: true }); },
  move: d => { const A = S.active; A.idx = Math.min(A.items.length - 1, Math.max(0, A.idx + +d.d)); A.more = false; newDraft(); save(); render(true); },
  moreset: () => { S.active.more = true; save(); render(); }, finish, leave: () => go('idag'),
  tips: d => dialog(`<h2>${esc(EX[d.ex].name)}</h2><ol class="steps">${EX[d.ex].tips.map(t => `<li>${esc(t)}</li>`).join('')}</ol><p class="mut">Stopp hvis det gjør vondt i ledd eller rygg.</p><div class="acts"><button class="btn sec" value="">Lukk</button></div>`),
  anim: (d, el) => { Anim.toggle(); el.innerHTML = icon(Anim.playing ? 'pause' : 'play'); el.setAttribute('aria-label', Anim.playing ? 'Stopp animasjonen' : 'Spill animasjonen'); },
  /* Dialogene slår opp i S når de lagrer, fordi en annen fane kan ha hentet inn ny tilstand imens */
  editset: d => { const x = S.active.idx, it = () => S.active.items[x], i = +d.i; readDraft(); setDialog(it().done[i], EX[it().ex], n => { if (n) it().done[i] = n; else it().done.splice(i, 1); save(); render(); }); },
  editold: d => { const s = () => S.sessions.find(x => x.id === d.s), it = () => s()?.items[+d.x]; setDialog(it().sets[+d.i], EX[it().ex], n => { const q = s(), t = it(); if (!t) return; if (n) t.sets[+d.i] = n; else t.sets.splice(+d.i, 1); if (!t.sets.length) q.items.splice(+d.x, 1); if (!q.items.length) S.sessions.splice(S.sessions.indexOf(q), 1); save(); render(); }); },
  swapnow: () => { const x = S.active.idx, not = S.active.items.map(i => i.ex), a = alternatives(not[x], { not }); pickExercise('Bytt øvelse', a, v => { const r = repsFor(EX[v], S.profile?.level); Object.assign(S.active.items[x], { ex: v, lo: r[0], hi: r[1] }); newDraft(); save(); render(true); }, Object.values(EX).filter(e => !not.includes(e.id) && !a.includes(e))); },
  swap: d => { const D = curDay(), ex = D.items.find(i => i.id === d.id).ex, not = D.items.map(i => i.ex), p = S.profile || {}, a = alternatives(ex, { not, place: p.place, dumb: p.dumb }); pickExercise('Bytt øvelse', a, v => { const it = curDay()?.items.find(i => i.id === d.id); if (!it) return; const r = repsFor(EX[v], p.level); if (!!EX[v].time !== !!EX[ex].time) Object.assign(it, { lo: r[0], hi: r[1] }); it.ex = v; save(); render(); toast('Øvelsen er byttet'); }, Object.values(EX).filter(e => !not.includes(e.id) && !a.includes(e))); },
  additem: () => { const not = curDay().items.map(i => i.ex); pickExercise('Legg til øvelse', [], v => { curDay()?.items.push(makeItem(v, 3, S.profile?.level)); save(); render(); toast('Øvelsen er lagt til'); }, Object.values(EX).filter(e => !not.includes(e.id))); },
  delitem: d => { const D = curDay(); D.items = D.items.filter(i => i.id !== d.id); save(); render(); toast('Øvelsen er fjernet'); },
  mv: (d) => { const D = curDay(), i = D.items.findIndex(x => x.id === d.id), j = i + +d.d; if (j < 0 || j >= D.items.length) return; [D.items[i], D.items[j]] = [D.items[j], D.items[i]]; save(); render(); const b = $(`[data-act=mv][data-id="${d.id}"][data-d="${d.d}"]`); (b?.disabled ? $(`[data-act=mv][data-id="${d.id}"]:not(:disabled)`) : b)?.focus(); },
  addday: () => { const n = { id: uid(), name: `Økt ${S.program.days.length + 1}`, items: [] }; S.program.days.push(n); save(); go('program/' + n.id); },
  delday: d => confirmBox('Slette økten fra programmet?', 'Økter du allerede har gjort, blir liggende i dagboken.', 'Slett økten', () => { const i = S.program.days.findIndex(x => x.id === d.id); S.program.days.splice(i, 1); if (S.nextDay > i) S.nextDay--; S.nextDay %= S.program.days.length; save(); go('program'); }),
  delsession: d => confirmBox('Slette økten?', 'Den fjernes fra dagboken og statistikken.', 'Slett økten', () => { S.sessions = S.sessions.filter(s => s.id !== d.id); save(); go('dagbok'); toast('Økten er slettet'); }),
  delcardio: d => confirmBox('Slette aktiviteten?', 'Den fjernes fra dagboken og statistikken.', 'Slett aktiviteten', () => { S.cardio = S.cardio.filter(s => s.id !== d.id); save(); go('dagbok'); toast('Aktiviteten er slettet'); }),
  delbody: d => confirmBox('Slette målingen?', 'Den fjernes fra statistikken.', 'Slett målingen', () => { S.body = S.body.filter(s => s.id !== d.id); save(); go('maling'); toast('Målingen er slettet'); }),
  done: () => go('idag'), older: () => { vDagbok.n += 40; render(); }, clearq: () => { exF = { q: '', m: '' }; render(); $('#q').focus(); },
  export: exportData, snooze: () => { S.snooze = addDays(today(), 7); save(); render(); },
  wipe: () => confirmBox('Slette alle data?', 'Program, dagbok og målinger forsvinner fra telefonen. Dette kan ikke angres. Eksporter først hvis du vil ta vare på noe.', 'Slett alt', () => { S = Store.S = blank(); W = null; save(); go('start'); }),
  skipinstall: () => { vStart.skip = true; render(true); },
  wback: () => { if (!W) { go(S.profile ? 'program' : 'start'); return; } if (!W.step) { W = null; go(S.profile ? 'program' : 'start'); return; } if (W.deep) { W.deep--; history.back(); } else go('start/' + (W.step - 1)); },
  olderm: () => { vMaling.n += 60; render(); }, later: () => { $('#update').hidden = true; }
};
const SUB = {
  set: submitSet, wiz: wizNext,
  cardio: f => {
    const min = readNum('min', 1, 1440, { int: 1 }); if (min === undefined) return; const km = readNum('km', 0, 1000, { opt: 1 }); if (km === undefined) return; const date = readDate('date'); if (!date) return;
    const c = { id: f.dataset.id || uid(), date, type: $('#type').value, min, km: km || null, int: $('input[name=int]:checked').value, note: $('#cnote').value.trim() };
    const was = milestones(S); S.cardio = S.cardio.filter(x => x.id !== c.id).concat(c); sortAll(S); cheer = newMiles(was, S); save(); const party = cheer.length; go('dagbok'); if (!party) toast('Aktiviteten er lagret');
  },
  body: f => {
    const b = { id: f.dataset.id || uid() };
    for (const k in BODY) { const v = readNum('b' + k, BODY[k][2], BODY[k][3], { opt: 1 }); if (v === undefined) return; b[k] = v; }
    if (!Object.keys(BODY).some(k => b[k])) return fail('bkg', 'Fyll inn minst ett felt.');
    b.date = readDate('date'); if (!b.date) return;
    /* Ny måling på en dato som finnes fra før, fyller ut den samme raden */
    const twin = S.body.find(x => x.date === b.date && x.id !== b.id); if (twin) for (const k in BODY) if (b[k] == null) b[k] = twin[k];
    S.body = S.body.filter(x => x.id !== b.id && x !== twin).concat(b); sortAll(S); save(); go('fremgang'); toast('Målingen er lagret');
  }
};
document.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (el && el.closest('.dock') && performance.now() < guard) return; if (el && ['addday', 'start', 'wizard'].includes(el.dataset.act)) { if (el.dataset.busy) return; el.dataset.busy = 1; setTimeout(() => { delete el.dataset.busy; }, 600); } if (el && !el.disabled) { const f = ACT[el.dataset.act]; if (f) f(el.dataset, el); if (['move', 'moreset', 'start', 'resume'].includes(el.dataset.act)) guard = performance.now() + 600; } });
document.addEventListener('submit', e => { const k = e.target.dataset.submit; if (k) { e.preventDefault(); if ((k === 'set' && performance.now() < guard) || e.target.dataset.busy) return; const h = location.hash; SUB[k](e.target); if (location.hash !== h) e.target.dataset.busy = 1; } });
document.addEventListener('input', e => {
  const t = e.target; if (t.getAttribute('aria-invalid')) { t.removeAttribute('aria-invalid'); const m = document.getElementById(t.id + '-e'); if (m) m.textContent = ''; }
  if (document.body.dataset.r === 'okt' && ['kg', 'reps', 'rest'].includes(t.id)) { readDraft(); save(); }
  if (t.id === 'q') { exF.q = t.value; $('#exr').innerHTML = exRows(); }
  if (t.dataset.note) { const s = S.sessions.find(x => x.id === t.dataset.note); if (s) { s.note = t.value; save(); } }
  if (t.id === 'wt') { const v = parseNum(t.value); W.target = v || null; dirty(); }
  if (t.id === 'wh' || t.id === 'ww') { dirty(); const v = parseNum(t.value); W[t.id === 'wh' ? 'height' : 'weight'] = v || null; $('#wgoal').innerHTML = weightGoal(); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.name === 'rir') { readDraft(); save(); }
  if (W && t.closest?.('.wiz')) dirty();
  if (W && ['goal', 'level', 'place'].includes(t.name)) W[t.name] = t.value;
  if (W && t.name === 'days') W.days = +t.value;
  if (W && t.name === 'dumb') W.dumb = t.value === '1';
  if (W && t.name === 'avoid') W.avoid = [...document.querySelectorAll('input[name=avoid]:checked')].map(x => x.value);
  if (t.name === 'pct') { W.pct = t.value; $('#wgoal').innerHTML = weightGoal(); $(`input[name=pct][value="${t.value}"]`)?.focus(); }
  if (t.closest?.('.wiz') && t.type === 'radio') { const m = $('#wiz-e'); if (m) m.textContent = ''; }
  if (t.name === 'range') { range = t.value; render(); $(`input[name=range][value="${range}"]`)?.focus({ preventScroll: true }); }
  if (t.id === 'lift') { liftPick = t.value; render(); $('#lift').focus({ preventScroll: true }); }
  if (t.id === 'mf') { exF.m = t.value; $('#exr').innerHTML = exRows(); }
  if (t.dataset.file !== undefined && t.files[0]) { importFile(t.files[0]); t.value = ''; }
  if (t.dataset.sdate) { const v = readDate('sdate'); if (v) { const s = S.sessions.find(x => x.id === t.dataset.sdate); s.date = v; sortAll(S); save(); $('#ssub').textContent = sessionSub(s); toast('Datoen er endret'); } }
  if (t.dataset.smin) { const v = readNum('smin', 1, 1440, { int: 1 }); if (v !== undefined) { const s = S.sessions.find(x => x.id === t.dataset.smin); s.min = v; save(); $('#ssub').textContent = sessionSub(s); toast('Varigheten er endret'); } }
  if (t.dataset.dname) { const v = t.value.trim(), d = S.program.days.find(x => x.id === t.dataset.dname); if (!v) { t.value = d.name; fail('dname', 'Økten må ha et navn.'); return; } d.name = v; save(); $('h1').textContent = v; }
  if (t.dataset.item) {
    const it = curDay().items.find(i => i.id === t.dataset.item), k = t.dataset.k, v = parseNum(t.value), max = k === 'sets' ? 10 : EX[it.ex].time ? 600 : 100, m = document.getElementById('s' + it.id + '-e');
    if (!Number.isInteger(v) || v < 1 || v > max) { t.value = it[k]; m.textContent = `Bruk et helt tall fra 1 til ${max}. Verdien er satt tilbake.`; return; }
    it[k] = v; if (it.lo > it.hi) { if (k === 'lo') it.hi = v; else it.lo = v; $('#l' + CSS.escape(it.id)).value = it.lo; $('#h' + CSS.escape(it.id)).value = it.hi; } m.textContent = ''; save();
  }
});
addEventListener('hashchange', () => { document.querySelectorAll('dialog').forEach(d => d.close()); const r = location.hash.split('/')[1]; if (r !== 'start') W = null; if (r !== 'dagbok') vDagbok.n = 40; if (r !== 'maling') vMaling.n = 30; if (cheer) setTimeout(showCheer, 0); render(true); });
let rz = 0, rw = innerWidth; addEventListener('resize', () => { if (innerWidth === rw) return; rw = innerWidth; clearTimeout(rz); rz = setTimeout(() => Charts.mount(), 150); });
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', e => { Anim.playing = !e.matches; render(); });
/* Andre åpne faner får beskjed når noe er lagret */
async function sync() {
  if (Store.blocked) return true;
  await Store.chain; const d = await Store.read();
  if (!d || d.savedAt <= S.savedAt) return false;
  S = Store.S = Object.assign(blank(), d); if (!['start', 'aktivitet', 'maling'].includes(document.body.dataset.r) && !$('dialog')) render(); return true;
}
if ('BroadcastChannel' in window) { Store.bc = new BroadcastChannel('oktbok'); Store.bc.onmessage = () => sync().catch(() => { }); }
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) return;
  lock = null; if (document.body.dataset.r === 'okt') wake();
  try { if (Store.failed) await save(); if (!await sync() && document.body.dataset.r === 'idag') render(); } catch { /* beholder det som vises */ }
});
(async () => {
  Anim.playing = !Anim.reduced();
  try { S = await Store.load(); } catch { Store.blocked = true; app().innerHTML = `<div class="page"><h1>Dataene kan ikke leses akkurat nå</h1><p>De ligger fortsatt på telefonen. Prøv igjen, eller lukk appen helt og åpne den på nytt.</p><button type="button" class="btn pri" id="again">Prøv igjen</button></div>`; $('#again').onclick = () => location.reload(); return; }
  render();
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !window.PREVIEW) {
    navigator.serviceWorker.register('sw.js').then(r => {
      const ready = w => { if (navigator.serviceWorker.controller) { const b = $('#update'); b.hidden = false; $('#updb').onclick = () => { w.postMessage('bytt'); }; } };
      if (r.waiting) ready(r.waiting);
      r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed') ready(w); }); });
    }).catch(() => { });
    let had = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) Store.chain.then(() => location.reload()); had = true; });
  }
})();
