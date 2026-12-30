/* Programmaler og faglige rammer. Kildene vises i appen. */
const SOURCES = {
  acsm: { t: 'ACSM 2026: Styrketrening for friske voksne', u: 'https://acsm.org/resistance-training-guidelines-update-2026/', d: 'Rundt 10 sett per muskelgruppe i uken for muskelvekst. Alle store muskelgrupper minst to ganger i uken.' },
  hdir: { t: 'Helsedirektoratet: Fysisk aktivitet for voksne', u: 'https://www.helsedirektoratet.no/faglige-rad/fysisk-aktivitet-i-forebygging-og-behandling/voksne-og-eldre', d: '150 til 300 minutter moderat aktivitet i uken, eller 75 til 150 minutter med høy intensitet. Styrke minst to dager.' },
  hdirvekt: { t: 'Helsedirektoratet 2026: Fysisk aktivitet ved overvekt og fedme', u: 'https://www.helsedirektoratet.no/faglige-rad/fysisk-aktivitet-i-forebygging-og-behandling/sykdommer-og-tilstander/overvekt-og-fedme', d: 'Styrketrening og vektbærende aktivitet bør være med når målet er vektnedgang, for å bevare muskler og beinmasse.' },
  ernaering: { t: 'Nasjonalt råd for ernæring: Hvordan gå ned i vekt, og holde vekta stabil', u: 'https://www.helsedirektoratet.no/om-oss/rad-og-utvalg/nasjonalt-rad-for-ernaering/Hvordan%20g%C3%A5%20ned%20i%20vekt%20-%20holde%20stabilt%20-%20Ekspertuttalelse%20Nasjonalt%20r%C3%A5d%20for%20ern%C3%A6ring.pdf', d: 'Et vekttap på 3 til 5 prosent kan gi helsegevinst, og 5 til 10 prosent gir større gevinst. Sett et mål du kan nå på 3 til 6 måneder.' },
  nhi: { t: 'NHI: Hvor mye trening må til for å gå ned i vekt?', u: 'https://nhi.no/trening/aktivitet-og-helse/fysisk-aktivitet-og-helse/hvor-mye-trening-ma-til-for-a-ga-ned-i-vekt', d: 'Vekt, livvidde og kroppsfett sank jevnt med økende kondisjonstrening, opp til 300 minutter i uken. Minst 150 minutter ga tydelig effekt.' },
  acsmvekt: { t: 'ACSM 2024: Fysisk aktivitet og overvekt hos voksne', u: 'https://hsrc.himmelfarb.gwu.edu/gwhpubs/5914', d: 'Øk gradvis til minst 150 minutter moderat aktivitet i uken. Mer gir større effekt.' }
};
const GOAL = {
  muskler: { name: 'Bygge muskler', d: 'Styrke to til fire dager i uken, med nok sett per muskelgruppe.', src: ['acsm', 'hdir'], reps: [8, 12] },
  helse: { name: 'Bedre helse', d: 'Styrke for hele kroppen og jevn aktivitet gjennom uken.', src: ['hdir', 'acsm'], reps: [8, 12] },
  vekt: { name: 'Gå ned i vekt', d: 'Aktivitet som trappes opp, og styrke for å ta vare på musklene.', src: ['ernaering', 'hdirvekt', 'nhi', 'acsmvekt', 'acsm'], reps: [8, 12] }
};
const AVOID = {
  kne: { name: 'Dype knebøy og utfall', ex: ['kneboy', 'goblet', 'kneboykropp', 'utfall', 'bulgarsk', 'stegopp'] },
  rygg: { name: 'Tunge løft med foroverbøyd rygg', ex: ['markloft', 'rumensk', 'kbsving', 'manualroing'] },
  skulder: { name: 'Løft over hodet', ex: ['skulderpress', 'pike', 'tricepsover', 'pullup'] },
  hand: { name: 'Vekt på hendene i gulvet', ex: ['pushup', 'pushupkne', 'pike', 'fuglehund'] }
};
/* Hver plass har kandidater i prioritert rekkefølge. Første tilgjengelige brukes. */
const SLOT = {
  kne: { e: ['kneboy', 'goblet', 'bulgarsk', 'kneboykropp', 'beinpress', 'beinspark'], n: ['goblet', 'kneboykropp', 'beinpress', 'beinspark'] },
  kne2: { e: ['beinpress', 'bulgarsk', 'utfall', 'stegopp', 'beinspark'], n: ['beinpress', 'stegopp', 'utfall', 'kneboykropp', 'beinspark'] },
  forlar: { e: ['beinspark', 'utfall', 'stegopp', 'kneboykropp'], n: ['beinspark', 'utfall', 'stegopp'] },
  hofte: { e: ['rumensk', 'kbsving', 'hoftehev'], n: ['rumensk', 'hoftehev'] },
  hofte2: { e: ['larcurl', 'hoftehev', 'kbsving'], n: ['larcurl', 'hoftehev'] },
  press: { e: ['benkpress', 'gulvpress', 'pushup', 'pushupkne'], n: ['benkpress', 'gulvpress', 'pushupkne', 'pushup'] },
  press2: { e: ['skraa', 'pushup', 'gulvpress', 'pushupkne'], n: ['skraa', 'pushupkne', 'gulvpress', 'pushup'] },
  over: { e: ['skulderpress', 'pike', 'sidehev', 'facepull'], n: ['skulderpress', 'pike', 'sidehev', 'facepull'] },
  side: { e: ['sidehev', 'facepull', 'pike'], n: ['sidehev', 'facepull'] },
  ro: { e: ['sitroing', 'manualroing', 'supermann'], n: ['sitroing', 'manualroing', 'supermann'] },
  ned: { e: ['nedtrekk', 'pullup', 'manualroing', 'supermann'], n: ['nedtrekk', 'manualroing', 'supermann'] },
  bak: { e: ['facepull', 'sidehev'], n: ['facepull', 'sidehev'] },
  bi: { e: ['curl'], n: ['curl'] },
  tri: { e: ['tricepsned', 'tricepsover'], n: ['tricepsned', 'tricepsover'] },
  legg: { e: ['tahev'], n: ['tahev'] },
  mage: { e: ['planke', 'dodbille', 'fuglehund'], n: ['planke', 'dodbille', 'fuglehund'] },
  mage2: { e: ['dodbille', 'crunch', 'fuglehund'], n: ['dodbille', 'fuglehund', 'crunch'] }
};
/* [plass, sett erfaren, sett nybegynner] */
const PLAN = {
  2: [
    { name: 'Helkropp A', s: [['kne', 4, 2], ['press', 4, 2], ['ro', 4, 2], ['hofte', 4, 2], ['over', 3, 2], ['mage', 2, 2]] },
    { name: 'Helkropp B', s: [['kne2', 4, 2], ['press2', 5, 2], ['ned', 5, 2], ['hofte2', 4, 2], ['side', 3, 2], ['mage2', 2, 2]] }
  ],
  3: [
    { name: 'Helkropp A', s: [['kne', 3, 2], ['press', 3, 2], ['ro', 3, 2], ['hofte', 3, 2], ['side', 3, 1], ['mage', 2, 2]] },
    { name: 'Helkropp B', s: [['kne2', 3, 2], ['press2', 3, 2], ['ned', 4, 2], ['hofte2', 3, 2], ['tri', 2, 1], ['bi', 2, 1]] },
    { name: 'Helkropp C', s: [['kne', 3, 2], ['press', 3, 2], ['ro', 3, 2], ['hofte', 3, 2], ['over', 3, 2], ['mage2', 2, 2]] }
  ],
  4: [
    { name: 'Overkropp A', s: [['press', 5, 3], ['ro', 5, 3], ['over', 3, 2], ['bi', 3, 2], ['tri', 3, 2]] },
    { name: 'Underkropp A', s: [['kne', 4, 3], ['hofte', 4, 3], ['forlar', 2, 1], ['legg', 3, 2], ['mage', 3, 2]] },
    { name: 'Overkropp B', s: [['press2', 5, 3], ['ned', 5, 3], ['side', 3, 2], ['bi', 2, 1], ['tri', 2, 1]] },
    { name: 'Underkropp B', s: [['kne2', 4, 3], ['hofte2', 4, 3], ['legg', 3, 2], ['mage2', 3, 2]] }
  ]
};
/* Fire hele kroppsøkter når utstyr eller hensyn gir for få øvelser til å dele opp */
const FULL4 = [...PLAN[3], { name: 'Helkropp D', s: PLAN[2][1].s.map(([a, e, n]) => [a, Math.min(3, e), n]) }];
let uidN = 0;
const uid = () => Date.now().toString(36) + (uidN++).toString(36) + Math.random().toString(36).slice(2, 6);

function repsFor(ex, level) {
  if (ex.time) return level === 'ny' ? [20, 40] : [30, 60];
  if (['tahev', 'sidehev', 'facepull', 'dodbille', 'crunch', 'fuglehund', 'supermann', 'kneboykropp', 'hoftehev', 'kbsving'].includes(ex.id)) return [10, 15];
  return [8, 12];
}
function makeItem(id, sets, level) { const r = repsFor(EX[id], level); return { id: uid(), ex: id, sets, lo: r[0], hi: r[1] }; }

function makeProgram(p) {
  const banned = new Set((p.avoid || []).flatMap(a => AVOID[a] ? AVOID[a].ex : []));
  const lvl = p.level === 'ny' ? 'n' : 'e';
  const ok = x => !banned.has(x) && availableAt(EX[x], p.place, p.dumb);
  const build = plan => plan.map(d => {
    const used = new Set(), items = [];
    for (const [slot, se, sn] of d.s) {
      const id = SLOT[slot][lvl].find(x => ok(x) && !used.has(x));
      if (!id) continue;
      used.add(id);
      let n = p.level === 'ny' ? sn : se;
      if (p.goal !== 'muskler' && p.level !== 'ny') n = Math.max(2, n - 1);
      items.push(makeItem(id, n, p.level));
    }
    return { id: uid(), name: d.name, items };
  });
  let days = build(PLAN[p.days]);
  if (p.days === 4 && days.some(d => d.items.length < 4)) days = build(FULL4);
  /* Fyll opp korte økter med øvelsen som treffer muskelgruppene med færrest sett */
  for (const d of days) while (d.items.length < 4) {
    const v = volume(days.flatMap(x => x.items)), used = d.items.map(i => i.ex);
    const c = Object.values(EX).filter(e => ok(e.id) && !used.includes(e.id) && (p.level !== 'ny' || !['kneboy', 'markloft', 'pullup'].includes(e.id))).sort((x, y) => Math.min(...x.p.map(m => v[m])) - Math.min(...y.p.map(m => v[m])))[0];
    if (!c) break;
    d.items.push(makeItem(c.id, 2, p.level));
  }
  return { id: uid(), goal: p.goal, level: p.level, created: today(), days };
}
/* Hovedmuskel teller som ett sett, hjelpemuskel som et halvt */
function volume(items) {
  const v = {}; for (const m in MUSCLE) v[m] = 0;
  for (const it of items) { const ex = EX[it.ex]; if (!ex) continue; ex.p.forEach(m => v[m] += it.sets); ex.s.forEach(m => v[m] += it.sets / 2); }
  return v;
}
const programName = p => `${GOAL[p.goal].name}, ${p.days.length} ${p.days.length === 1 ? 'økt' : 'økter'} i uken`;
const wantsVolume = prog => prog.goal === 'muskler' && prog.level !== 'ny';
/* Hvor programmet havner under rådene: ukevolum for muskelvekst, og minst to dager per stor muskelgruppe */
function programGaps(prog) {
  const v = volume(prog.days.flatMap(d => d.items));
  const days = m => prog.days.filter(d => d.items.some(i => EX[i.ex].p.includes(m) || EX[i.ex].s.includes(m))).length;
  return { v, low: wantsVolume(prog) ? BIG.filter(m => v[m] < 8) : [], rare: BIG.filter(m => days(m) < 2) };
}

function alternatives(id, opts = {}) {
  const ex = EX[id];
  return Object.values(EX).filter(o => o.id !== id && o.p.some(m => ex.p.includes(m)) && (!opts.place || availableAt(o, opts.place, opts.dumb)) && !(opts.not || []).includes(o.id))
    .sort((a, b) => (b.pat === ex.pat) - (a.pat === ex.pat) || (b.p[0] === ex.p[0]) - (a.p[0] === ex.p[0]));
}

/* Ukemål for aktivitet. Vektmål: trapper opp 15 minutter etter hver uke som er nådd, til 300. */
const MODERATE = { lett: 0, moderat: 1, hoy: 2 };
function activityMinutes(list) { return list.reduce((s, c) => s + c.min * MODERATE[c.int], 0); }
function activityTarget(S, week = weekStart(today())) {
  const p = S.profile; if (!p) return 150;
  if (p.goal !== 'vekt') return 150;
  let t = p.level === 'ny' ? 90 : 150;
  const wk = {}; for (const c of S.cardio) if (c.date >= p.start || weekStart(c.date) >= weekStart(p.start)) { const w = weekStart(c.date); wk[w] = (wk[w] || 0) + c.min * MODERATE[c.int]; }
  for (let w = weekStart(p.start); w < week && t < 300; w = addDays(w, 7)) if ((wk[w] || 0) >= t) t = Math.min(300, t + 15);
  return t;
}
/* Forslag til neste vekt: øk når alle sett nådde øverste repetisjonstall med overskudd */
function suggest(S, item) {
  const ex = EX[item.ex];
  const last = lastSets(S, item.ex);
  if (!last) return { kg: null, reps: item.lo, why: isLoaded(ex) && ex.eq !== 'kropp' ? 'Første gang: velg en vekt der du kunne klart to eller tre til.' : 'Første gang: stopp når du kunne klart to eller tre til.' };
  const work = last.sets, kg = work[work.length - 1].kg || 0;
  const all = work.length >= item.sets && work.every(s => s.reps >= item.hi && (s.rir == null || s.rir >= 1));
  if (all && ex.time) return { kg, reps: item.hi, why: 'Du holdt hele tiden sist. Prøv en tyngre variant eller hold litt lenger.' };
  if (all && ex.step && (ex.eq !== 'kropp' || kg > 0)) return { kg: kg + ex.step, reps: item.lo, why: `Du nådde ${item.hi} i alle sett sist. Prøv ${num(ex.step)} kg mer.` };
  if (all) return { kg, reps: item.hi, why: `Du nådde ${item.hi} i alle sett sist. Prøv en tyngre variant${ex.load ? ', eller legg til vekt' : ''}.` };
  return { kg, reps: Math.min(item.hi, Math.min(...work.map(s => s.reps)) + 1), why: null };
}
function lastSets(S, exId, before) {
  for (let i = S.sessions.length - 1; i >= 0; i--) {
    const s = S.sessions[i]; if (before && s.id === before) continue;
    const it = s.items.find(x => x.ex === exId && x.sets.length);
    if (it) return { date: s.date, sets: it.sets };
  }
  return null;
}
/* Epley-formelen, brukt bare opp til 12 repetisjoner */
const e1rm = s => s.kg > 0 && s.reps > 0 && s.reps <= 12 ? s.kg * (1 + (s.reps === 1 ? 0 : s.reps / 30)) : 0;
