/* Grafer i SVG. Én dataserie får datafargen, sammenligning og mål er grå. Hver graf har verktøytips og tabell. */
const Charts = {
  list: [], uid: 0,
  add(spec) { const id = 'g' + (++this.uid); this.list.push({ id, spec }); return `<figure class="chart"><figcaption><h3>${esc(spec.title)}</h3>${spec.sub ? `<p>${esc(spec.sub)}</p>` : ''}</figcaption><div class="plot" id="${id}"></div>${this.table(spec)}</figure>`; },
  reset() { this.list = []; },
  table(s) {
    const cols = s.cols || [s.xName || 'Uke', s.yName || 'Verdi'];
    return `<details class="tbl"><summary>Vis som tabell</summary><div class="tblwrap"><table><thead><tr>${cols.map(c => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${s.rows.map(r => `<tr>${r.map((c, i) => i ? `<td>${esc(c)}</td>` : `<th scope="row">${esc(c)}</th>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
  },
  mount() { for (const { id, spec } of this.list) { const el = document.getElementById(id); if (el) this[spec.type](el, spec); } },
  ticks(lo, hi, n = 4) {
    if (hi === lo) { hi += 1; lo = Math.max(0, lo - 1); }
    const raw = (hi - lo) / n, p = 10 ** Math.floor(Math.log10(raw)), m = raw / p, st = (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
    const a = Math.floor(lo / st + 1e-9) * st, out = []; for (let v = a; v < hi + st * .999; v += st) out.push(+v.toFixed(6)); return out;
  },
  frame(el, H, ticks, unit) {
    const W = Math.max(240, el.clientWidth), lab = ticks.map(t => num(t, 1)), L = Math.max(...lab.map(l => l.length)) * 9 + 12, T = 40, B = 32, R = 8;
    const y = v => T + (H - T - B) * (1 - (v - ticks[0]) / (ticks[ticks.length - 1] - ticks[0]));
    const grid = ticks.map((t, i) => `<path class="grid" d="M${L} ${fx(y(t))}H${W - R}"/><text x="${L - 8}" y="${fx(y(t) + 5)}" text-anchor="end">${lab[i]}</text>`).join('');
    return { W, H, L, T, B, R, y, grid, unit: unit ? `<text x="0" y="12">${esc(unit)}</text>` : '' };
  },
  tip(el, pts, W) {
    const tip = document.createElement('div'); tip.className = 'tip'; tip.hidden = true; el.append(tip);
    const svg = el.querySelector('svg'), hair = svg.querySelector('.hair'), marks = svg.querySelectorAll('[data-i]');
    let cur = -1;
    const show = i => {
      if (i < 0 || i >= pts.length) return; cur = i; const p = pts[i]; tip.hidden = false; tip.textContent = '';
      const b = document.createElement('strong'); b.textContent = p.v; const s = document.createElement('span'); s.textContent = p.l; tip.append(b, s);
      const k = el.clientWidth / W, w = tip.offsetWidth; tip.style.left = Math.min(Math.max(0, p.x * k - w / 2), el.clientWidth - w) + 'px';
      tip.style.top = Math.max(0, p.y * k - tip.offsetHeight - 12) + 'px';
      if (hair) { hair.setAttribute('d', `M${p.x} ${p.y0 || 40}V${p.y1}`); hair.style.opacity = 1; }
      marks.forEach(m => m.classList.toggle('on', +m.dataset.i === i));
    };
    const hide = () => { tip.hidden = true; if (hair) hair.style.opacity = 0; marks.forEach(m => m.classList.remove('on')); cur = -1; };
    const near = e => { const r = svg.getBoundingClientRect(), k = W / r.width, x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k; let bi = 0, bd = 1e9; pts.forEach((p, i) => { const d = p.row ? Math.abs(p.y - y) : Math.abs(p.x - x); if (d < bd) { bd = d; bi = i; } }); show(bi); };
    svg.addEventListener('pointermove', near); svg.addEventListener('pointerdown', near); svg.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hide(); });
    svg.addEventListener('focus', () => { if (cur < 0) show(pts.length - 1); }); svg.addEventListener('blur', hide);
    svg.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); show(Math.min(pts.length - 1, Math.max(0, cur + d))); } if (e.key === 'Escape') hide(); });
  },
  svg(f, s, body) { return `<svg viewBox="0 0 ${f.W} ${f.H}" width="${f.W}" height="${f.H}" role="img" tabindex="0" aria-label="${esc(s.title + '. ' + (s.aria || '') + ' Bruk piltastene for å lese verdier.')}">${f.unit}${f.grid || ''}${body}</svg>`; },
  /* Linje over tid: pts [{d: 'åååå-mm-dd', y}], ref {y, l}, avg = jevnet trend */
  line(el, s) {
    const ys = s.pts.map(p => p.y).concat(s.ref ? [s.ref.y] : []), lo = Math.min(...ys), hi = Math.max(...ys), padY = Math.max((hi - lo) * .1, s.minPad || .5);
    const f = this.frame(el, 256, this.ticks(Math.max(0, lo - padY), hi + padY), s.unit);
    const t0 = +toDate(s.pts[0].d), t1 = +toDate(s.pts[s.pts.length - 1].d), one = t0 === t1;
    const x = d => one ? (f.L + f.W - f.R) / 2 : f.L + 8 + (toDate(d) - t0) / (t1 - t0) * (f.W - f.R - f.L - 16);
    const P = s.pts.map(p => ({ x: fx(x(p.d)), y: fx(f.y(p.y)), y1: f.H - f.B, v: `${num(p.y, 1)} ${s.unit}`, l: dateText(p.d) }));
    const path = a => 'M' + a.map(p => p.x + ' ' + p.y).join('L');
    let b = '';
    if (s.ref) { const ry = fx(f.y(s.ref.y)); b += `<path class="ref" d="M${f.L} ${ry}H${f.W - f.R}"/><text class="refl" x="${f.W - f.R}" y="12" text-anchor="end">${esc(s.ref.l)}</text><path class="ref" d="M${f.W - f.R - s.ref.l.length * 8.6 - 32} 7h22"/>`; }
    const dots = s.pts.length <= 12;
    if (s.avg) {
      let j = 0, tot = 0; const day = s.pts.map(p => Math.round(+toDate(p.d) / 864e5));
      const A = s.pts.map((p, i) => { tot += p.y; while (day[i] - day[j] >= 7) tot -= s.pts[j++].y; return { x: P[i].x, y: fx(f.y(tot / (i - j + 1))) }; });
      b += P.map((p, i) => `<circle class="dotg" data-i="${i}" cx="${p.x}" cy="${p.y}" r="4"/>`).join('') + `<path class="dl" d="${path(A)}"/>`;
    } else {
      b += `<path class="dl" d="${path(P)}"/>`;
      b += P.map((p, i) => dots || i === P.length - 1 ? `<circle class="dot" data-i="${i}" cx="${p.x}" cy="${p.y}" r="4.5"/>` : '').join('');
    }
    const ty = f.H - 8, yr = s.pts[0].d.slice(0, 4) !== s.pts[s.pts.length - 1].d.slice(0, 4), sd = d => yr ? toDate(d).toLocaleDateString('nb-NO', { month: 'short', year: 'numeric' }) : shortDate(d);
    b += one ? `<text x="${P[0].x}" y="${ty}" text-anchor="middle">${sd(s.pts[0].d)}</text>` : `<text x="${f.L}" y="${ty}">${sd(s.pts[0].d)}</text><text x="${f.W - f.R}" y="${ty}" text-anchor="end">${sd(s.pts[s.pts.length - 1].d)}</text>`;
    el.innerHTML = this.svg(f, s, '<path class="hair"/>' + b); this.tip(el, P, f.W);
  },
  /* Kolonner per uke: bars [{l, full, y}], ref {y, l} */
  cols(el, s) {
    const hi = Math.max(s.min || 1, ...s.bars.map(b => b.y), s.ref ? s.ref.y : 0);
    const f = this.frame(el, 256, this.ticks(0, hi, 4).filter((t, i, a) => !s.int || Number.isInteger(t)), s.unit);
    const n = s.bars.length, bw = (f.W - f.R - f.L) / n, w = Math.min(24, Math.max(3, bw - 4)), y0 = f.H - f.B;
    const P = []; let b = '';
    s.bars.forEach((q, i) => {
      const cx = f.L + bw * (i + .5), y = f.y(q.y), h = y0 - y, r = Math.min(4, h, w / 2);
      P.push({ x: fx(cx), y: fx(y), y1: y0, v: `${num(q.y)} ${s.unit}`, l: q.full });
      if (h > .5) b += `<path class="bar" data-i="${i}" d="M${fx(cx - w / 2)} ${y0}V${fx(y + r)}q0 ${-r} ${r} ${-r}h${fx(w - 2 * r)}q${r} 0 ${r} ${r}V${y0}Z"/>`;
    });
    if (s.ref) { const ry = fx(f.y(s.ref.y)); b += `<path class="ref" d="M${f.L} ${ry}H${f.W - f.R}"/><text class="refl" x="${f.W - f.R}" y="12" text-anchor="end">${esc(s.ref.l)}</text><path class="ref" d="M${f.W - f.R - s.ref.l.length * 8.6 - 32} 7h22"/>`; }
    b += `<text x="${f.L}" y="${f.H - 8}">${esc(s.bars[0].l)}</text>` + (n > 1 ? `<text x="${f.W - f.R}" y="${f.H - 8}" text-anchor="end">${esc(s.bars[n - 1].l)}</text>` : '');
    el.innerHTML = this.svg(f, s, b); this.tip(el, P, f.W);
  },
  /* Liggende stolper: rows2 [{l, y}] */
  hbars(el, s) {
    const W = Math.max(240, el.clientWidth), L = Math.min(144, Math.max(...s.bars.map(b => b.l.length)) * 9 + 8), R = 56, rh = 32, T = s.ref ? 32 : 8;
    const max = Math.max(...s.bars.map(b => b.y), s.ref ? s.ref.y : 0, 1), H = T + rh * s.bars.length + 8, x = v => L + (W - L - R) * v / max;
    const P = []; let b = '', vals = '';
    s.bars.forEach((q, i) => {
      const y = T + rh * i + 8, w = x(q.y) - L, r = Math.min(4, w);
      P.push({ x: fx(x(q.y)), y: y + 8, row: 1, v: `${num(q.y)} ${s.unit}`, l: q.l });
      b += `<text x="${L - 8}" y="${y + 13}" text-anchor="end">${esc(q.l)}</text>`;
      if (w > .5) b += `<path class="bar" data-i="${i}" d="M${L} ${y}h${fx(w - r)}q${r} 0 ${r} ${r}v${16 - 2 * r}q0 ${r} ${-r} ${r}H${L}Z"/>`;
      vals += `<text class="val" x="${fx(x(q.y) + 8)}" y="${y + 13}">${num(q.y)}</text>`;
    });
    if (s.ref) { const rx = fx(x(s.ref.y)); b += `<path class="ref" d="M${rx} ${T}V${H - 8}"/><text class="refl" x="${Math.min(rx, W - 4)}" y="16" text-anchor="${rx > W * .6 ? 'end' : 'start'}">${esc(s.ref.l)}</text>`; }
    el.innerHTML = this.svg({ W, H, unit: '' }, s, `<path class="axis" d="M${L} ${T}V${H - 8}"/>` + b + vals); this.tip(el, P, W);
  }
};
