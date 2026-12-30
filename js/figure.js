/* Figuren: ett skjelett, to nøkkelposisjoner per øvelse, og omvendt kinematikk for albuer og knær.
   Koordinater: 240 x 240, gulvet ligger på y = 216. Sidevisning ser mot høyre. */
const LEN = { torso: 52, ua: 28, fa: 26, th: 42, sh: 42 };
const RAD = Math.PI / 180;
const lerp = (a, b, t) => a + (b - a) * t;
const lerpV = (a, b, t) => Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], t)) : (typeof a === 'number' ? lerp(a, b, t) : a);
const polar = (p, deg, r) => [p[0] + Math.cos(deg * RAD) * r, p[1] + Math.sin(deg * RAD) * r];
const fx = n => Math.round(n * 10) / 10;

function ik(root, target, l1, l2, dir) {
  let dx = target[0] - root[0], dy = target[1] - root[1];
  let d = Math.hypot(dx, dy) || 0.01;
  const ux = dx / d, uy = dy / d;
  const D = Math.min(Math.max(d, Math.abs(l1 - l2) + 0.5), l1 + l2 - 0.3);
  const end = [root[0] + ux * D, root[1] + uy * D];
  const a = (l1 * l1 - l2 * l2 + D * D) / (2 * D);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  return { mid: [root[0] + ux * a + uy * h * dir, root[1] + uy * a - ux * h * dir], end };
}

/* Avsmalnet lem mellom to punkter */
function limb(a, b, ra, rb) {
  const an = Math.atan2(b[1] - a[1], b[0] - a[0]), s = Math.sin(an), c = Math.cos(an);
  const p = (q, r, k) => fx(q[0] - s * r * k) + ' ' + fx(q[1] + c * r * k);
  return `M${p(a, ra, 1)}L${p(b, rb, 1)}A${rb} ${rb} 0 0 0 ${p(b, rb, -1)}L${p(a, ra, -1)}A${ra} ${ra} 0 0 0 ${p(a, ra, 1)}Z`;
}
/* Muskel: ellipse langs et segment. u = plass langs segmentet, v = avstand mot forsiden */
function muscle(a, b, u, v, len, w, flip) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
  const nx = dy / d * flip, ny = -dx / d * flip;
  const x = a[0] + dx * u + nx * v, y = a[1] + dy * u + ny * v;
  return `<ellipse cx="${fx(x)}" cy="${fx(y)}" rx="${len / 2}" ry="${w / 2}" transform="rotate(${fx(Math.atan2(dy, dx) / RAD)} ${fx(x)} ${fx(y)})"`;
}

function poseAt(ex, t) {
  const A = ex.a, B = Object.assign({}, ex.a, ex.b), P = {};
  for (const k in A) P[k] = lerpV(A[k], B[k] === undefined ? A[k] : B[k], t);
  return P;
}

function solveSide(P) {
  const J = {};
  J.h = P.h;
  J.s = [P.h[0] + Math.sin(P.t * RAD) * LEN.torso, P.h[1] - Math.cos(P.t * RAD) * LEN.torso];
  const hd = (P.t + (P.hd || 0)) * RAD;
  J.n = [J.s[0] + Math.sin(hd) * 9, J.s[1] - Math.cos(hd) * 9];
  J.head = [J.s[0] + Math.sin(hd) * 23, J.s[1] - Math.cos(hd) * 23];
  const arm = (abs, rel, pol, e, fa, dir) => {
    if (e) { const el = [J.s[0] + e[0], J.s[1] + e[1]]; return { mid: el, end: polar(el, fa, LEN.fa) }; }
    const tgt = pol ? polar(J.s, pol[0], pol[1]) : rel ? [J.s[0] + rel[0], J.s[1] + rel[1]] : abs;
    return ik(J.s, tgt, LEN.ua, LEN.fa, dir);
  };
  const leg = (f, k, sa, dir) => k ? { mid: k, end: polar(k, sa, LEN.sh) } : ik(J.h, f, LEN.th, LEN.sh, dir);
  J.arm = arm(P.a, P.ar, P.ap, P.e, P.ef, P.ed || -1);
  J.arm2 = (P.a2 || P.ar2 || P.ap2 || P.e2) ? arm(P.a2, P.ar2, P.ap2, P.e2, P.ef2, P.ed2 || P.ed || -1) : null;
  J.leg = leg(P.f, P.k, P.sa, P.kd || 1);
  J.leg2 = (P.f2 || P.k2) ? leg(P.f2, P.k2, P.sa2, P.kd2 || 1) : null;
  J.fa = P.fa === undefined ? 0 : P.fa;
  J.fa2 = P.fa2 === undefined ? J.fa : P.fa2;
  return J;
}

function drawSide(ex, t) {
  const P = poseAt(ex, t), J = solveSide(P);
  const cls = m => ex.p.includes(m) ? 'm1' : ex.s.includes(m) ? 'm2' : 'm0';
  const mus = (m, a, b, u, v, l, w, flip) => `${muscle(a, b, u, v, l, w, flip)} class="${cls(m)}"/>`;
  const legSvg = (L, fa, far) => {
    const toe = polar([L.end[0], L.end[1] + 1], fa, 15);
    const o = `<path class="${far ? 'far' : 'bd'}" d="${limb(J.h, L.mid, 12, 8.5)}${limb(L.mid, L.end, 8, 5)}${limb([L.end[0], L.end[1] + 1], toe, 5, 3.5)}"/>`;
    return far ? o : o + mus('forlar', J.h, L.mid, .5, 4.5, 34, 11, 1) + mus('baklar', J.h, L.mid, .52, -5, 31, 9, 1) + mus('legger', L.mid, L.end, .32, -3.5, 23, 8, 1);
  };
  const armSvg = (A, far) => {
    const o = `<path class="${far ? 'far' : 'bd'}" d="${limb(J.s, A.mid, 8, 6)}${limb(A.mid, A.end, 6, 4.5)}"/>`;
    return far ? o : o + mus('biceps', J.s, A.mid, .56, 2.8, 19, 6.5, 1) + mus('triceps', J.s, A.mid, .52, -3, 20, 6.5, 1)
      + `<circle class="${cls('skuldre')}" cx="${fx(J.s[0])}" cy="${fx(J.s[1])}" r="8"/>`;
  };
  const off = (L, dx, dy) => ({ mid: [L.mid[0] + dx, L.mid[1] + dy], end: [L.end[0] + dx, L.end[1] + dy] });
  const props = (ex.props || []).map(p => drawProp(p, J, P, t));
  let s = props.filter(p => p.back).map(p => p.svg).join('');
  s += legSvg(J.leg2 || off(J.leg, 6, -2), J.fa2, true) + armSvg(J.arm2 || off(J.arm, 5, -2), true);
  s += `<path class="bd" d="${limb(J.s, J.head, 6, 5)}"/><circle class="bd" cx="${fx(J.head[0])}" cy="${fx(J.head[1])}" r="11.5"/>`;
  s += `<path class="bd" d="${limb(J.h, J.s, 12.5, 14)}"/>`;
  s += mus('kjerne', J.h, J.s, .38, 6.5, 27, 9, -1) + mus('korsrygg', J.h, J.s, .26, -7, 20, 7, -1)
    + mus('rygg', J.h, J.s, .72, -7, 30, 10, -1) + mus('bryst', J.h, J.s, .84, 7.5, 20, 11, -1);
  s += legSvg(J.leg, J.fa, false);
  s += mus('sete', J.h, J.s, -.03, -6, 19, 14, -1);
  s += props.filter(p => !p.back && !p.top).map(p => p.svg).join('');
  s += armSvg(J.arm, false);
  const through = m => m.replace('/>', ' opacity=".6"/>');
  if (ex.p.includes('bryst')) s += through(mus('bryst', J.h, J.s, .84, 7.5, 20, 11, -1));
  if (ex.p.includes('rygg')) s += through(mus('rygg', J.h, J.s, .72, -7, 30, 10, -1));
  s += props.filter(p => p.top).map(p => p.svg).join('');
  return s;
}

function drawFront(ex, t) {
  const P = poseAt(ex, t), back = ex.view === 'back';
  const cls = m => ex.p.includes(m) ? 'm1' : ex.s.includes(m) ? 'm2' : 'm0';
  const c = P.h, sy = c[1] - LEN.torso, cx = c[0];
  let s = '', hands = [];
  const el = (x, y, rx, ry, m, r = 0) => `<ellipse class="${cls(m)}" cx="${fx(x)}" cy="${fx(y)}" rx="${rx}" ry="${ry}" transform="rotate(${r} ${fx(x)} ${fx(y)})"/>`;
  let limbs = '';
  for (const k of [-1, 1]) {
    const S = [cx + 21 * k, sy + 3], H = [cx + 9 * k, c[1]];
    const rel = P.ap ? [Math.cos(P.ap[0] * RAD) * P.ap[1] * k, Math.sin(P.ap[0] * RAD) * P.ap[1]] : [P.ar[0] * k, P.ar[1]];
    const A = ik(S, [S[0] + rel[0], S[1] + rel[1]], LEN.ua, LEN.fa, k * (P.ed || 1));
    hands.push(A.end);
    const kn = P.sit ? [H[0] + 9 * k, H[1] + 12] : P.hang ? [H[0] + 2 * k, H[1] + 40] : [H[0] + 3 * k, H[1] + 41];
    const an = P.sit ? [kn[0] + k, 206] : P.hang ? [kn[0], kn[1] + 30] : [H[0] + 4 * k, 208];
    limbs += `<path class="bd" d="${limb(H, kn, 11, 8)}${limb(kn, an, 7.5, 5)}${limb(an, [an[0] + 4 * k, an[1] + 4], 5, 4)}"/>`;
    if (!P.sit) limbs += el(lerp(H[0], kn[0], .5) + k, lerp(H[1], kn[1], .5), 6.5, 16, back ? 'baklar' : 'forlar');
    if (back) limbs += el(lerp(kn[0], an[0], .32), lerp(kn[1], an[1], .32), 5, 10, 'legger');
    const mu = Math.atan2(A.mid[1] - S[1], A.mid[0] - S[0]) / RAD;
    const mx = lerp(S[0], A.mid[0], .55), my = lerp(S[1], A.mid[1], .55);
    s += `<path class="bd" d="${limb(S, A.mid, 8, 6)}${limb(A.mid, A.end, 6, 4.5)}"/>` + el(mx, my, 10, 4, back ? 'triceps' : 'biceps', fx(mu))
      + `<circle class="${cls('skuldre')}" cx="${fx(S[0])}" cy="${fx(S[1])}" r="8.5"/>`;
  }
  const T = `<path class="bd" d="M${cx - 24} ${sy + 2}Q${cx} ${sy - 9} ${cx + 24} ${sy + 2}L${cx + 15} ${sy + 34}L${cx + 18} ${c[1] + 6}Q${cx} ${c[1] + 14} ${cx - 18} ${c[1] + 6}L${cx - 15} ${sy + 34}Z"/>`;
  let m = '';
  if (back) m = el(cx - 9, sy + 22, 7, 16, 'rygg', -14) + el(cx + 9, sy + 22, 7, 16, 'rygg', 14) + el(cx, sy + 6, 12, 6, 'rygg') + el(cx, sy + 42, 6, 8, 'korsrygg') + el(cx - 8, c[1] + 2, 8, 8, 'sete') + el(cx + 8, c[1] + 2, 8, 8, 'sete');
  else m = el(cx - 9.5, sy + 13, 9, 7, 'bryst') + el(cx + 9.5, sy + 13, 9, 7, 'bryst') + el(cx, sy + 36, 8, 13, 'kjerne');
  const head = `<path class="bd" d="${limb([cx, sy], [cx, sy - 14], 6.5, 6)}"/><circle class="bd" cx="${cx}" cy="${fx(sy - 23)}" r="11.5"/>`;
  const J = { hands, h: c, sy, cx };
  const props = (ex.props || []).map(p => drawProp(p, J, P, t));
  return props.filter(p => p.back).map(p => p.svg).join('') + limbs + head + T + m + s + props.filter(p => !p.back).map(p => p.svg).join('');
}

function drawProp(p, J, P, t) {
  const rect = (x, y, w, h, r = 4, c = 'eq') => `<rect class="${c}" x="${fx(x)}" y="${fx(y)}" width="${w}" height="${h}" rx="${r}"/>`;
  const line = (a, b, w = 3, c = 'ln') => `<path class="${c}" stroke-width="${w}" d="M${fx(a[0])} ${fx(a[1])}L${fx(b[0])} ${fx(b[1])}"/>`;
  const plate = (q, r) => `<circle class="pl" cx="${fx(q[0])}" cy="${fx(q[1])}" r="${r}"/><circle class="hub" cx="${fx(q[0])}" cy="${fx(q[1])}" r="4"/>`;
  const db = q => rect(q[0] - 11, q[1] - 3, 22, 6, 3, 'eqd') + rect(q[0] - 14, q[1] - 7, 7, 14, 3, 'eqd') + rect(q[0] + 7, q[1] - 7, 7, 14, 3, 'eqd');
  const h = J.arm && J.arm.end;
  switch (p.k) {
    case 'rect': return { back: !p.top, top: p.top, svg: rect(p.x, p.y, p.w, p.h, p.r || 4) };
    case 'line': return { back: !p.top, top: p.top, svg: line(p.a, p.b, p.w || 4) };
    case 'plate': return { top: true, svg: plate(h, p.r || 18) };
    case 'backbar': return { top: false, svg: plate([J.s[0] - 9, J.s[1] - 5], 18) };
    case 'db': return { top: true, svg: db(h) };
    case 'db2': return { top: true, svg: J.hands.map(db).join('') };
    case 'kb': { const q = p.dy ? [h[0], h[1]] : h; return { top: true, svg: `<path class="kbh" d="M${fx(q[0] - 6)} ${fx(q[1] + 7)}V${fx(q[1] + 1)}Q${fx(q[0])} ${fx(q[1] - 7)} ${fx(q[0] + 6)} ${fx(q[1] + 1)}V${fx(q[1] + 7)}"/><circle class="eqd" cx="${fx(q[0])}" cy="${fx(q[1] + 14)}" r="10"/>` }; }
    case 'cable': return { back: true, svg: line(p.from, h, 1.5) + rect(p.from[0] - 5, p.from[1] - 5, 10, 10, 5) };
    case 'grip': return { top: true, svg: line([h[0] - 1, h[1] - 7], [h[0] + 1, h[1] + 7], 4, 'lnd') };
    case 'pad': { const e = J.leg.end; const q = polar(e, p.ang, p.d); return { top: true, svg: `<circle class="eqd" cx="${fx(q[0])}" cy="${fx(q[1])}" r="6"/>` }; }
    case 'sled': { const e = J.leg.end; const m = polar(e, -45, 8); return { back: true, svg: line([m[0] - 20, m[1] - 20], [m[0] + 14, m[1] + 14], 6, 'lnd') }; }
    case 'bar2': { const [a, b] = J.hands; return { back: true, svg: line([a[0] - 12, a[1]], [b[0] + 12, b[1]], 5, 'lnd') }; }
    case 'cable2': { const [a, b] = J.hands; return { back: true, svg: line([(a[0] + b[0]) / 2, 12], [(a[0] + b[0]) / 2, a[1]], 1.5) }; }
  }
  return { svg: '' };
}

/* Beskjærer bildet til bevegelsen, slik at liggende øvelser også fyller flaten */
function fitView(ex) {
  let x0 = 240, x1 = 0, y0 = 216;
  const see = (p, r) => { x0 = Math.min(x0, p[0] - r); x1 = Math.max(x1, p[0] + r); y0 = Math.min(y0, p[1] - r); };
  for (let i = 0; i <= 8; i++) {
    const P = poseAt(ex, i / 8);
    if (ex.view) { const sy = P.h[1] - 52; see([P.h[0], sy - 23], 12); const r = P.ap ? [Math.cos(P.ap[0] * RAD) * P.ap[1], Math.sin(P.ap[0] * RAD) * P.ap[1]] : P.ar; see([P.h[0] + 21 + r[0], sy + r[1]], 18); see([P.h[0] - 21 - r[0], sy + r[1]], 18); }
    else { const J = solveSide(P); [J.head, J.arm.end, J.arm.mid, J.leg.end, J.leg.mid, J.s, J.h].concat(J.arm2 ? [J.arm2.end] : [], J.leg2 ? [J.leg2.end] : []).forEach(p => see(p, 14)); see(polar(J.leg.end, J.fa, 15), 6); see([polar(J.leg.end, J.fa, 15)[0] + 6, 210], 6); }
  }
  (ex.props || []).forEach(p => { if (p.k === 'rect') { x0 = Math.min(x0, p.x - 4); x1 = Math.max(x1, p.x + p.w + 4); } if (p.k === 'plate') y0 -= 4; if (p.k === 'line') { x1 = Math.max(x1, p.a[0] + 4, p.b[0] + 4); } if (p.k === 'sled') { y0 -= 24; x1 += 8; } });
  let w = x1 - x0 + 8, h = 222 - y0 + 4, x = x0 - 4;
  const want = Math.max(w, h * 1.25, 150);
  x -= (want - w) / 2; w = want; h = w / 1.25;
  return [x, 222 - h, w, h].map(n => Math.round(n)).join(' ');
}

const figureSvg = (ex, t) => ex.view === 'front' || ex.view === 'back' ? drawFront(ex, t) : drawSide(ex, t);

function figure(id, opts = {}) {
  const ex = EX[id];
  const label = opts.decor ? 'aria-hidden="true"' : `role="img" aria-label="Animasjon av ${esc(ex.name.toLowerCase())}. Markerte muskler: ${ex.p.map(m => MUSCLE[m].toLowerCase()).join(', ')}."`;
  return `<svg class="fig ${opts.cls || ''}" viewBox="${ex.vb}" ${label} data-fig="${id}" ${opts.still ? 'data-still="1"' : ''}><path class="floor" d="M-80 217.5H320"/><g>${figureSvg(ex, opts.still ? (ex.thumb ?? 1) : 0)}</g></svg>`;
}

/* Én felles løkke for alle synlige figurer */
const Anim = {
  playing: true, raf: 0, t0: 0, last: 0,
  reduced: () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  start() {
    cancelAnimationFrame(this.raf);
    this.t0 = performance.now(); this.last = 0;
    if (!document.querySelector('svg[data-fig]:not([data-still])')) return;
    if (!this.playing) { this.draw(1); return; }
    const step = now => {
      this.raf = requestAnimationFrame(step);
      if (document.hidden || now - this.last < 30) return;
      this.last = now;
      this.draw(.5 - .5 * Math.cos((now - this.t0) / 1000 * Math.PI * 2 / 3.4));
    };
    this.raf = requestAnimationFrame(step);
  },
  draw(t) {
    document.querySelectorAll('svg[data-fig]:not([data-still])').forEach(s => { s.lastElementChild.innerHTML = figureSvg(EX[s.dataset.fig], t); });
  },
  toggle() { this.playing = !this.playing; this.start(); }
};
