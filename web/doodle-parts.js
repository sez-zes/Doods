/* The doodle style of every part in parts.js. Drawn around the middle of the head, at (400, 520) on the sheet. */
(() => {
const INK = '#1d1633', DARK = '#4a1230', n = 'stroke="none"';
const p = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`;
const l = (d, w = 9, c = INK, x = '') => `<path class="l" d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${x}/>`;
const e = (x, y, a, b, f, k = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${k}/>`;
const both = (s) => s + `<g transform="scale(-1 1)">${s}</g>`;
const puff = (cs, f) => cs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`).join('') + cs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r - 4.5}" fill="${f}" ${n}/>`).join('');
const shade = (c, k = 0.25) => Doods.mix(c, INK, k), light = (c, k = 0.45) => Doods.mix(c, '#ffffff', k);
const gloss = (d, w = 9) => l(d, w, '#fff', 'opacity=".7"');
/** A closed outline from its right half: a start point, then curves [x1,y1, x2,y2, x,y] down to the middle. */
const mirror = ([sx, sy], curves) => {
  let d = `M${sx} ${sy}`, at = [sx, sy]; const back = [];
  for (const c of curves) { d += `C${c.join(' ')}`; back.unshift([-c[2], c[3], -c[0], c[1], -at[0], at[1]]); at = [c[4], c[5]]; }
  return d + back.map((c) => `C${c.join(' ')}`).join('') + 'Z';
};
const hexLight = (c) => parseInt(c.slice(3, 5), 16) > 90; // bright enough for dark lines to show
const star = (x, y, r) => 'M' + Array.from({ length: 10 }, (_, i) => { const q = i % 2 ? r * 0.45 : r, a = Math.PI * i / 5; return `${x + q * Math.sin(a)} ${y - q * Math.cos(a)}`; }).join('L') + 'Z';

const face = {
  round: (j) => mirror([0, -172], [[108, -172, 178, -96, 178, 0], [178, 100, 110, 172 + j, 0, 172 + j]]),
  square: (j) => mirror([0, -172], [[130, -172, 176, -140, 177, -40], [177, 10, 176, 50, 174, 80 + j * 0.6], [170, 158 + j, 130, 172 + j, 0, 172 + j]]),
  pointy: (j) => mirror([0, -172], [[108, -172, 180, -96, 178, -8], [176, 70, 66, 192 + j, 0, 192 + j]]),
  chubby: (j) => mirror([0, -172], [[104, -172, 172, -100, 176, -10], [180, 30, 216, 50, 214, 96 + j * 0.4], [208, 160 + j, 110, 174 + j, 0, 174 + j]]),
};
const EX = 64, EY = 8, MY = 100;
let lens = 0; // each clip path needs its own name
/** An eye that comes to a point at both ends: half its width, how far the lids reach up and down, and the iris. */
const narrow = (a, w, up, low, iris) => {
  const id = `doods-lens-${++lens}`, x = EX, y = EY + 4, lid = `M${x - w} ${y + 4}C${x - w * 0.5} ${y + up * 1.3} ${x + w * 0.5} ${y + up * 1.3} ${x + w} ${y - 5}`;
  const shape = `${lid}C${x + w * 0.6} ${y + low} ${x - w * 0.5} ${y + low} ${x - w} ${y + 4}Z`;
  return `<clipPath id="${id}"><path d="${shape}"/></clipPath>` + both(p(shape, '#fff', 'stroke-width="6"') + `<g clip-path="url(#${id})">${e(x, y - 1, iris, iris + 2, a, n) + e(x, y - 1, iris * 0.48, iris * 0.52, INK, n)}</g>` + l(lid, 10)) + [-x, x].map((at) => e(at + 6, y - (up < -20 ? 8 : 4), 5, 5, '#fff', n)).join('');
};
const eyes = {
  big: (a) => both(e(EX, EY, 29, 37, a, n)) + [-EX, EX].map((x) => e(x + 10, EY - 13, 10, 13, '#fff', n) + e(x - 10, EY + 16, 5, 6, '#fff', n)).join(''),
  wide: (a) => both(e(EX, EY, 38, 42, '#fff')) + [-EX + 4, EX - 4].map((x) => e(x, EY + 2, 21, 24, a, n) + e(x, EY + 2, 10, 12, INK, n) + e(x + 7, EY - 7, 6, 7, '#fff', n)).join(''),
  sleepy: (a) => both(p(`M${EX - 42} ${EY - 4}H${EX + 42}C${EX + 40} ${EY + 50} ${EX - 40} ${EY + 50} ${EX - 42} ${EY - 4}Z`, '#fff') + p(`M${EX - 22} ${EY}H${EX + 22}C${EX + 22} ${EY + 32} ${EX - 22} ${EY + 32} ${EX - 22} ${EY}Z`, a, n) + p(`M${EX - 10} ${EY}H${EX + 10}C${EX + 10} ${EY + 18} ${EX - 10} ${EY + 18} ${EX - 10} ${EY}Z`, INK, n) + l(`M${EX - 46} ${EY - 4}H${EX + 46}`, 13)),
  fierce: (a) => both(p(`M${EX - 40} ${EY + 4}L${EX + 40} ${EY - 30}C${EX + 46} ${EY + 50} ${EX - 30} ${EY + 50} ${EX - 40} ${EY + 4}Z`, '#fff') + p(`M${EX - 20} ${EY}L${EX + 18} ${EY - 16}C${EX + 24} ${EY + 32} ${EX - 18} ${EY + 32} ${EX - 20} ${EY}Z`, a, n) + e(EX, EY + 8, 9, 11, INK, n) + l(`M${EX - 44} ${EY + 6}L${EX + 44} ${EY - 32}`, 13)) + [-EX, EX].map((x) => e(x + 6, EY + 2, 5, 5, '#fff', n)).join(''),
  dot: (a) => both(e(EX, EY, 17, 21, a, n)) + [-EX, EX].map((x) => e(x + 5, EY - 7, 5, 6, '#fff', n)).join(''),
  almond: (a) => narrow(a, 40, -30, 34, 21),
  thin: (a) => narrow(a, 42, -14, 20, 17),
  happy: (a) => both(l(`M${EX - 32} ${EY + 18}C${EX - 26} ${EY - 26} ${EX + 26} ${EY - 26} ${EX + 32} ${EY + 18}`, 14, a)),
  shut: () => both(l(`M${EX - 31} ${EY + 2}q31 32 62 0`, 11)),
};
/** Mouths use the same six shapes as the default avatars, dressed up. */
function lips(kind, m, [skin, colour, tongue, grills]) {
  const white = grills ?? '#fff', gap = (d, w = 4) => (grills ? l(d, w, shade(grills, 0.55)) : '');
  const s = Doods.mouthShapes[m], small = kind === 'grin' && m === 'rest';
  let out = '';
  if (kind === 'soft') out = l('M-34 -8Q0 26 34 -8', 9) + both(l('M27 -11Q36 -12 40 -3', 7));
  else if (kind === 'tinted') out = p('M-42 -10C-26 -10 -14 -8 -6 -5Q0 -1 6 -5C14 -8 26 -10 42 -10C30 34 -30 34 -42 -10Z', colour, 'stroke-width="7"') + l('M-38 -8Q0 20 38 -8', 5);
  else if (kind === 'smirk') out = l('M-24 8Q14 14 36 -12', 10) + l('M28 -16Q38 -17 42 -7', 7);
  else if (kind === 'teeth') out = p('M-42 -14Q0 4 42 -14Q34 30 0 32Q-34 30 -42 -14Z', white) + gap('M-24 -8V22M-8 -5V30M8 -5V30M24 -8V22M-36 10Q0 20 36 10');
  else if (kind === 'cheer') out = p('M-42 -16Q0 0 42 -16Q38 46 0 48Q-38 46 -42 -16Z', DARK, n) + p('M-42 -16Q0 0 42 -16Q41 0 36 8Q0 18 -36 8Q-41 0 -42 -16Z', white, n) + gap('M-24 -10V10M-8 -8V12M8 -8V12M24 -10V10') + p('M-24 32Q0 16 24 32Q14 47 0 47Q-14 47 -24 32Z', tongue, n) + l('M-42 -16Q0 0 42 -16Q38 46 0 48Q-38 46 -42 -16Z', 9);
  else if (small) out = p('M-46 -14Q0 8 46 -14Q42 36 0 38Q-42 36 -46 -14Z', white) + l('M-42 8Q0 28 42 8M-16 -4V36M16 -4V36', 5);
  else if (s.line) {
    if (kind === 'full') out = p('M-38 2C-24 -8 -14 -18 -6 -17Q0 -13 6 -17C14 -18 24 -8 38 2C24 30 -24 30 -38 2Z', colour) + l('M-34 2Q-14 6 0 3Q14 6 34 2', 5);
    else {
      if (kind === 'fangs') out = both(p('M8 6L25 3L17 28Z', white, 'stroke-width="6"'));
      if (kind === 'buck') out = p('M-19 7H0V30Q-18 32 -19 26ZM19 7H0V30Q18 32 19 26Z', white, 'stroke-width="6"');
      out += l(s.line, 10);
    }
  } else {
    const teeth = kind === 'grin' && m === 'ah' ? s.teeth : kind === 'fangs' || kind === 'buck' ? '' : s.teeth;
    if (kind === 'full') out = l(s.o, 34) + l(s.o, 18, colour);
    out += p(s.o, DARK, n) + (teeth ? p(teeth, white, n) + gap(m === 'ah' ? 'M-18 -16V-5M-6 -17V-6M6 -17V-6M18 -16V-5' : m === 'eh' ? 'M-9 -11V-2M0 -11V-2M9 -11V-2' : m === 'ee' ? 'M-20 -10V18M-7 -11V20M7 -11V20M20 -10V18' : '') : '') + (s.tongue ? p(s.tongue, tongue, n) : '') + (s.mid && teeth ? l(s.mid, 5) : '');
    if (kind === 'fangs') { const x = m === 'oh' ? 9 : m === 'eh' ? 13 : 19, y = m === 'ah' ? -16 : m === 'oh' ? -12 : -11; out += both(p(`M${x - 7} ${y}H${x + 7}L${x} ${y + 22}Z`, white, n)); }
    if (kind === 'buck' && m !== 'oh') { const y = m === 'ah' ? -17 : -11; out += p(`M-15 ${y}H15V${y + 21}H-15Z`, white, n) + l(`M0 ${y}V${y + 21}M-15 ${y}V${y + 21}H15V${y}`, 4); }
    out += kind === 'full' ? l(s.o, 5) : l(s.o, 9);
  }
  return `<g transform="translate(0 ${MY}) scale(1.32)">${out}</g>`;
}
const locks = (pts, f) => p('M' + pts.map((q) => q.join(' ')).join('L') + 'Z', f);
const cap = 'M-182 10C-196 -110 -120 -192 0 -192C120 -192 196 -110 182 10L164 -14C158 -60 150 -80 134 -98'; // hair lying on the head, up to the fringe

/** Glasses with straight sides: half the width and height of a lens, its corners, how thick the frame is, and if it has no arms. */
const frames = (a, w, h, corner, thick, bare) => {
  const lens = (more) => `<rect x="${68 - w}" y="${8 - h}" width="${w * 2}" height="${h * 2}" rx="${corner}" ${more}/>`, arm = `M${68 + w} ${8 - h * 0.45}L176 -8`, bridge = `M${w - 68} ${4 - h * 0.3}Q0 ${-6 - h * 0.3} ${68 - w} ${4 - h * 0.3}`;
  return both(lens(`fill="#fff" fill-opacity=".1" stroke-width="${thick + 11}"`) + lens(`fill="none" stroke="${a}" stroke-width="${thick}"`) + (bare ? '' : l(arm, thick + 9) + l(arm, thick - 1, a)) + gloss(`M${80 - w} ${20 - h}L${94 - w} ${20 - h}`, 6)) + l(bridge, thick + 9) + l(bridge, thick - 1, a);
};
/* Turbans: cloth wound round the head. A dome from one ear over the top to the other, with its folds drawn on. */
const TURBAN = { w: 204, y: -14, top: -366, out: 40, peak: -128, n: 7, round: 0, slant: 0 };
const side = ({ w, y, top, out }, t) => { // a point on the right edge: 0 is above the ear, 1 the top
  const u = 1 - t, at = (a, b, c, d) => u ** 3 * a + 3 * u * u * t * b + 3 * u * t * t * c + t ** 3 * d;
  return [at(w, w + out, w, 0), at(y, y + (top - y) * 0.4, top, top)];
};
/** One fold: up from the left to c over the forehead and down to the right. round: 0 meets in a point, 1 is a soft curve. */
const fold = ([lx, ly], c, [rx, ry], round) => {
  const via = (x, y) => `${x * (0.5 + 0.12 * round)} ${(y + c) / 2 * (1 - round) + c * round - 10 * (1 - round)}`;
  return `${lx} ${ly}Q${via(lx, ly)} 0 ${c}Q${via(rx, ry)} ${rx} ${ry}`;
};
const wound = (a, more = {}) => {
  const o = { ...TURBAN, ...more }, { w, y, top, out, peak, n, round, slant, line } = o, up = y + (top - y) * 0.4;
  let lines = '';
  for (let i = 1; i <= n; i++) {
    const t = i / (n + 1), at = 0.78 * t ** 1.5, [lx, ly] = side(o, Math.max(0.02, at + slant)), [rx, ry] = side(o, Math.max(0.02, at - slant)); // close together at the ear, open at the front
    lines += 'M' + fold([-lx, ly], peak + (top - peak) * t, [rx, ry], round);
  }
  return p(`M${-w} ${y}C${-w - out} ${up} ${-w} ${top} 0 ${top}C${w} ${top} ${w + out} ${up} ${w} ${y}L${fold([w, y], peak, [-w, y], round)}Z`, a) + l(lines, 7, line ?? (hexLight(a) ? shade(a, 0.4) : light(a, 0.28)));
};
/** The cloth underneath, which shows as a small triangle over the forehead. */
const under = (b, peak = -118) => p(`M-196 -20L0 ${peak - 40}L196 -20L160 -40Q80 -92 0 ${peak + 18}Q-80 -92 -160 -40Z`, b, 'stroke-width="8"');
/* The Punjabi turban, the same shape as Pagg in art/parts.py: folds fan out from a knot high on the forehead and bend down to the ears. */
const PAGG = { w: 1.44, up: 1.14, down: 1.42, zc: 0.72, knot: 1.4, tip: -54, last: 36, bow: 0.17, full: 2.35, low: 2.1, left: 11, right: 8, wrinkled: false, bothPressed: false };
const DEG = Math.PI / 180, UNIT = 187; // UNIT: how many points on the sheet one step in art/parts.py is
const paggCurve = (o, s) => { // where a fold starts, bends and ends. s as in Pagg.at
  const f = Math.min(1, s / 0.72), g = Math.max(0, (s - 0.72) / 0.28), th = g ? o.last + (90 - o.last) * g : o.tip + (o.last - o.tip) * f ** 0.85, [x1, z1] = paggRim(o, th), z0 = o.knot;
  const a = Math.atan2(z1 - z0, x1) + DEG * o.bow * 160 * (g ? 0.9 * (1 - g) : 0.25 + 0.75 * Math.sin(Math.PI * f / 1.5)), reach = 0.55 * Math.hypot(x1, z1 - z0);
  return [[0, z0], [reach * Math.cos(a), z0 + reach * Math.sin(a)], [x1, z1]];
};
const paggRim = (o, th) => { const c = Math.cos(th * DEG), q = Math.sin(th * DEG), e = 2 / (q > 0 ? o.full : o.low); return [o.w * Math.abs(c) ** e, o.zc + (q > 0 ? o.up : -o.down) * Math.abs(q) ** e]; };
const spot = ([x, z], k = 1) => `${(k * x * UNIT).toFixed(1)} ${(4 - z * UNIT).toFixed(1)}`;
const between = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/** Part of a fold, from t = a to t = b. */
const stretch = ([p0, p1, p2], a, b, k) => { const on = (t, u) => between(between(p0, p1, t), between(p1, p2, t), u); return `M${spot(on(a, a), k)}Q${spot(on(a, b), k)} ${spot(on(b, b), k)}`; };
const pagg = (a, b, more = {}, print = '') => {
  const o = { ...PAGG, ...more }, edge = paggCurve(o, 0), line = print ? INK : hexLight(a) ? shade(a, 0.42) : light(a, 0.3), rim = Array.from({ length: 49 }, (_, i) => paggRim(o, o.tip + (90 - o.tip) * i / 48)), id = `doods-pagg-${++lens}`;
  const shape = `M${spot(edge[0])}Q${spot(edge[1])} ${spot(edge[2])}L${rim.map((q) => spot(q)).join('L')}L${rim.toReversed().map((q) => spot(q, -1)).join('L')}Q${spot(edge[1], -1)} ${spot(edge[0])}Z`;
  const folds = (n, k, soft) => Array.from({ length: n }, (_, i) => stretch(paggCurve(o, 0.72 * (i + 1) / n), 0.06 + (i % 2) * 0.05, soft && !o.wrinkled ? 0.34 + 0.24 * ((i * 7) % 5) / 4 : o.wrinkled ? [1, 0.72, 0.95, 0.6][i % 4] : 1, k)).join('');
  const top = paggRim(o, 90)[1], gathers = [-0.13, -0.05, 0.05, 0.13].map((x) => `M${spot([x * 0.25, o.knot + 0.05])}L${spot([x, top - 0.05])}`).join('');
  const low = Math.min(0.84, o.knot - 0.5), half = [0.3, 0.4, 0.5, 0.6].map((t) => between(between(edge[0], edge[1], t), between(edge[1], edge[2], t), t)).find((q) => q[1] < low + 0.1)?.[0] ?? 0.3;
  return p(`M${spot([0, o.knot])}L${spot([half + 0.1, low])}L${spot([half + 0.1, low], -1)}Z`, b, 'stroke-width="8"') + p(shape, a) +
    (print && `<clipPath id="${id}"><path d="${shape}"/></clipPath><g clip-path="url(#${id})">${print}</g>${p(shape, 'none')}`) +
    l(folds(o.right, 1, o.wrinkled), o.wrinkled ? 5 : 7, line) + l(folds(o.left, -1, !o.bothPressed), o.wrinkled || !o.bothPressed ? 5 : 7, line) + l(gathers, 5, line) + e(0, 4 - o.knot * UNIT, 10, 14, a, 'stroke-width="7"') + gloss(stretch(paggCurve(o, 0.62), 0.84, 0.97, -1));
};
/** Loose, uneven turns that sit round and low. */
const loosely = (a) => p('M-204 -12C-232 -30 -236 -70 -222 -88C-242 -112 -236 -158 -212 -172C-220 -214 -186 -252 -146 -254C-104 -300 104 -304 150 -256C192 -250 222 -210 210 -172C240 -152 240 -112 220 -90C238 -66 230 -28 204 -12C190 -52 150 -100 60 -104C10 -98 -30 -110 -70 -102C-150 -94 -190 -52 -204 -12Z', a) +
  l('M-222 -88C-150 -156 -40 -140 40 -158C110 -170 180 -150 214 -128M-212 -172C-120 -214 -30 -188 60 -208C120 -218 180 -200 206 -178M-146 -254C-60 -230 60 -262 150 -248M218 -90C160 -130 90 -132 20 -126M-190 -130C-150 -150 -110 -150 -80 -164M60 -180C100 -178 130 -190 160 -182M-60 -226C-20 -220 20 -230 60 -232', 7, hexLight(a) ? shade(a, 0.4) : light(a, 0.28)) + gloss('M-186 -190Q-176 -220 -150 -230');
/** A starched, pleated fan with a coloured edge. */
const fan = (x, y, r, spread, lean, a, b, n = 9) => {
  const at = (i, k) => { const q = Math.PI / 180 * (lean + spread * (i / n - 0.5)); return `${(x + Math.sin(q) * r * k).toFixed(1)} ${(y - Math.cos(q) * r * k).toFixed(1)}`; };
  const row = (k, back) => Array.from({ length: n + 1 }, (_, i) => at(back ? n - i : i, k * (i % 2 ? 1 : 0.96))).join('L');
  return p(`M${x} ${y}L${row(1)}Z`, a) + p(`M${row(1)}L${row(0.8, true)}Z`, b, 'stroke-width="7"') + l(Array.from({ length: n - 1 }, (_, i) => `M${at(i + 1, 0.3)}L${at(i + 1, 0.76)}`).join(''), 6, shade(a, 0.35));
};
/** The loose end, hanging down behind. k: 1 on the right, -1 on the left. */
const loose = (k, a, b, end = 150) => `<g transform="scale(${k} 1)">${p(`M150 -110C198 -90 212 -20 204 ${end}L266 ${end - 6}C270 -30 250 -130 200 -170Z`, a) + p(`M204 ${end - 22}L266 ${end - 28}L266 ${end}L204 ${end + 6}Z`, b, 'stroke-width="8"') + l(`M206 -112C240 -70 242 0 237 ${end - 40}`, 7, shade(a, 0.35))}</g>`;
const sparkle = () => gloss('M-196 -150Q-180 -206 -138 -240');

const parts = {
  'ears-person': ([a]) => both(e(184, 8, 31, 42, a) + l('M178 -6Q196 -10 194 12', 7, shade(a, 0.45))),
  'ears-pointy': ([a]) => both(p('M160 -30C210 -40 262 -62 300 -92C292 -30 240 34 166 48Z', a) + l('M186 0C214 -8 240 -26 262 -52', 8, shade(a, 0.4))),
  'ears-cat': ([a, b]) => both(p('M66 -148C100 -208 130 -248 160 -270C178 -210 184 -150 170 -74Z', a) + p('M100 -150C118 -186 134 -210 148 -226C158 -190 160 -154 154 -114Z', b, n)),
  'ears-bear': ([a, b]) => both(e(136, -152, 60, 60, a) + e(138, -154, 33, 33, b, n)),
  'ears-bunny': ([a, b]) => both(p('M44 -160C30 -260 60 -360 104 -368C150 -370 146 -250 112 -146Z', a) + p('M70 -176C62 -250 80 -326 102 -334C122 -326 114 -240 94 -168Z', b, n)),
  'nose-button': ([a]) => p('M0 34C16 34 27 44 26 56C24 70 -24 70 -26 56C-27 44 -16 34 0 34Z', a, 'stroke-width="8"'),
  'nose-snout': ([a]) => e(0, 98, 104, 70, a, n) + p('M-26 38Q0 28 26 38Q24 62 0 66Q-24 62 -26 38Z', INK, n) + l('M-12 43Q-6 40 0 40', 6, '#fff'),
  'nose-clown': ([a]) => e(0, 48, 34, 32, a) + e(-11, 37, 8, 7, '#fff', n),
  'brow-soft': ([a]) => both(l('M36 -58Q64 -72 94 -56', 17, INK) + l('M37 -58Q64 -71 93 -56', 9, a)),
  'brow-fierce': ([a]) => both(l('M30 -40L98 -66', 19, INK) + l('M31 -40L97 -65', 10, a)),
  'hair-spiky': ([a]) => p('M-180 6C-190 -30 -186 -60 -178 -84L-214 -150L-150 -142L-158 -226L-88 -186L-66 -266L-10 -206L38 -272L70 -192L142 -232L144 -148L212 -158L178 -84C186 -60 190 -30 180 6L158 -62L128 -84L108 -44L74 -94L44 -46L10 -98L-24 -44L-56 -94L-88 -46L-112 -88L-154 -60Z', a) + gloss('M-112 -138Q-92 -156 -66 -164'),
  'hair-swoop': ([a]) => p('M-182 6C-206 -100 -176 -166 -120 -186C-96 -250 20 -284 120 -262C176 -250 214 -216 208 -164C196 -176 186 -178 178 -176C190 -120 192 -50 180 4L160 -58C150 -84 140 -96 124 -108C40 -84 -80 -82 -140 -104C-156 -80 -164 -40 -182 6Z', a) + l('M-118 -186C-60 -146 60 -146 150 -196M-60 -222C0 -200 80 -206 140 -232', 7, shade(a, 0.4)) + gloss('M-88 -204Q-60 -232 -18 -240'),
  'hair-curly': ([a]) => puff([[-168, -30, 36], [-172, -82, 42], [-148, -136, 48], [-104, -182, 50], [-46, -208, 52], [18, -212, 52], [80, -194, 50], [132, -154, 48], [166, -100, 44], [170, -40, 36], [-100, -120, 42], [-50, -134, 44], [2, -138, 44], [54, -134, 44], [104, -118, 42]], a) + l('M-60 -204q24 -22 44 0M60 -186q24 -14 38 10M-128 -146q6 -26 32 -24', 7, shade(a, 0.4)),
  'hairback-curly': ([a]) => puff([[-190, 0, 44], [-206, -66, 50], [-186, -138, 54], [-136, -204, 56], [-60, -244, 56], [20, -250, 56], [98, -226, 56], [160, -174, 54], [198, -104, 52], [204, -34, 48], [190, 16, 42], [0, -110, 150]], a),
  'hair-curlhat': ([a]) => both(puff([[164, -14, 34], [166, -60, 38], [128, -90, 34], [78, -98, 34], [26, -100, 34]], a)),
  'hairback-curlhat': ([a]) => both(puff([[188, 24, 42], [202, -24, 46], [190, -72, 44]], a)),
  'hair-long': ([a]) => p('M0 -194C124 -194 202 -112 200 10C200 90 212 150 218 206C190 204 172 196 160 178C172 100 176 30 158 -30C96 -44 34 -84 0 -138C-34 -84 -96 -44 -158 -30C-176 30 -172 100 -160 178C-172 196 -190 204 -218 206C-212 150 -200 90 -200 10C-202 -112 -124 -194 0 -194Z', a) + l('M0 -138V-190M186 40C188 90 192 130 196 166M-186 40C-188 90 -192 130 -196 166', 7, shade(a, 0.4)) + gloss('M-132 -118Q-112 -144 -82 -158'),
  'hairback-long': ([a]) => p('M0 -190C150 -190 210 -100 208 20C208 120 224 170 214 222C180 236 150 226 130 240C90 224 50 242 0 230C-50 242 -90 224 -130 240C-150 226 -180 236 -214 222C-224 170 -208 120 -208 20C-210 -100 -150 -190 0 -190Z', shade(a, 0.18)),
  'hairside-mushroom': ([a, skin]) => both([[1, 0.12], [0.62, 0.4], [0.3, 0.72]].map(([, k], i) => p(`M${128 + i * 5} ${-104 + i * 34}H${178 - i * 0.5}L${177} ${-68 + i * 34}L${150 + i * 6} ${-62 + i * 34}Z`, Doods.mix(a, skin, k), n)).join('') + l('M178 -104V8', 9)),
  'hairside-broccoli': (c) => parts['hairside-mushroom'](c),
  'hair-broccoli': ([a]) => {
    const heap = [[-176, -88, 30], [-194, -134, 38], [-174, -190, 36], [-130, -228, 46], [-70, -252, 38], [-14, -258, 48], [52, -256, 38], [108, -232, 48], [164, -194, 36], [194, -140, 40], [178, -92, 30],
      [-134, -78, 36], [-90, -58, 28], [-44, -74, 38], [4, -50, 30], [50, -72, 36], [96, -56, 30], [138, -80, 34]];
    const inside = [[-150, -140, 52], [150, -140, 52], [-90, -120, 62], [90, -120, 62], [0, -120, 66], [-90, -190, 60], [90, -190, 60], [0, -196, 64], [-164, -108, 34], [164, -108, 34]].map(([x, y, q]) => `<circle cx="${x}" cy="${y}" r="${q}" fill="${a}" ${n}/>`).join('');
    // loose locks that hook over at the tip, each turned and sized its own way
    const locks = [[-140, -190, 10, 1.3], [-62, -214, 50, 1.1], [20, -208, -15, 1.4], [100, -194, 60, 1.2], [156, -138, 100, 1.1], [-172, -128, -40, 1], [-104, -138, 30, 1.4], [-28, -146, -30, 1.2], [48, -138, 20, 1.3], [112, -122, -20, 1.1], [-136, -84, 80, 1], [-68, -84, 0, 1.2], [0, -80, 60, 1.1], [66, -78, -40, 1.1], [130, -76, 40, 0.9]];
    return puff(heap, a) + inside + locks.map(([x, y, t, k]) => l('M-24 14C-30 -14 0 -30 17 -13C29 1 15 19 1 11', 8 / k, Doods.mix(a, hexLight(a) ? INK : '#ffffff', hexLight(a) ? 0.45 : 0.3), `transform="translate(${x} ${y}) rotate(${t}) scale(${k})"`)).join('');
  },
  'hair-curtains': ([a]) => p('M0 -204C40 -250 128 -240 178 -178C222 -124 214 -56 212 -30C210 -8 222 2 236 6C222 24 198 24 184 14C184 26 192 34 200 38C176 46 150 28 144 4C126 6 112 -6 108 -22C100 -66 62 -108 0 -138C-62 -108 -98 -70 -104 -26C-108 -8 -122 6 -142 4C-150 28 -176 44 -200 36C-192 32 -184 24 -184 12C-198 22 -222 22 -236 4C-222 0 -210 -10 -212 -32C-214 -58 -222 -126 -178 -180C-128 -240 -40 -250 0 -204Z', a) +
    l('M0 -204V-142M22 -196C84 -186 134 -138 142 -70C144 -44 152 -20 166 -10M52 -214C120 -200 172 -146 178 -84C178 -60 182 -44 192 -34M14 -168C60 -146 100 -112 118 -66M-22 -196C-84 -186 -134 -138 -142 -72C-144 -46 -152 -22 -166 -12M-52 -214C-120 -200 -172 -146 -178 -86C-178 -62 -182 -46 -192 -36M-14 -168C-60 -146 -98 -114 -114 -70', 7, hexLight(a) ? shade(a, 0.4) : light(a, 0.28)) + gloss('M-142 -178Q-118 -204 -86 -212'),
  'hair-shortcurtains': ([a]) => p('M0 -200C36 -238 118 -230 162 -174C194 -132 194 -84 192 -58C194 -46 202 -38 214 -36C200 -20 182 -20 170 -28C168 -18 172 -10 178 -6C160 -2 144 -12 138 -28C124 -26 112 -34 106 -48C92 -84 54 -118 0 -142C-54 -118 -90 -86 -102 -52C-108 -36 -122 -26 -136 -28C-144 -12 -160 -2 -178 -8C-172 -12 -168 -20 -170 -30C-182 -20 -200 -22 -214 -38C-202 -38 -194 -46 -192 -60C-194 -86 -194 -134 -162 -176C-118 -230 -36 -238 0 -200Z', a) +
    l('M0 -200V-146M22 -190C76 -180 124 -140 138 -88C142 -70 148 -56 158 -48M50 -204C108 -192 156 -146 164 -96C164 -78 168 -66 176 -60M-22 -190C-76 -180 -122 -140 -136 -90C-142 -72 -148 -58 -158 -50M-50 -204C-108 -192 -156 -146 -164 -98C-164 -80 -168 -68 -176 -62', 7, hexLight(a) ? shade(a, 0.4) : light(a, 0.28)) + gloss('M-130 -170Q-108 -194 -78 -202'),
  'hairback-curtains': ([a]) => p('M0 -190C140 -190 200 -110 198 0C198 50 206 76 226 90C212 104 194 102 184 96C186 122 196 138 210 148C190 160 164 152 154 140C152 162 158 178 168 190C146 194 124 180 116 160C60 70 -60 70 -116 160C-124 180 -146 194 -168 190C-158 178 -152 162 -154 140C-164 152 -190 160 -210 148C-196 138 -186 122 -184 96C-194 102 -212 104 -226 90C-206 76 -198 50 -198 0C-200 -110 -140 -190 0 -190Z', shade(a, 0.18)),
  'hair-mushroom': ([a]) => p('M-206 -78C-222 -180 -126 -246 0 -246C126 -246 222 -180 206 -78C204 -62 190 -56 178 -66L160 -52L138 -72L112 -44L84 -68L54 -40L28 -66L-2 -38L-32 -66L-58 -42L-86 -68L-114 -46L-138 -72L-160 -52L-178 -66C-190 -56 -204 -62 -206 -78Z', a) + l('M-4 -236C-40 -200 -58 -150 -60 -104M10 -236C30 -200 44 -150 42 -102M-60 -226C-108 -196 -134 -152 -140 -110M64 -224C108 -196 132 -150 136 -108', 7, shade(a, 0.4)) + gloss('M-168 -140Q-150 -184 -112 -204'),
  'hair-buns': ([a]) => p(cap + 'C100 -76 76 -78 62 -108C50 -78 14 -72 -4 -110C-22 -74 -56 -74 -68 -106C-84 -78 -112 -76 -134 -98C-150 -80 -158 -60 -164 -14Z', a) + gloss('M-104 -148Q-80 -166 -52 -172'),
  'hairback-buns': ([a, b]) => both(e(140, -206, 66, 62, a) + l('M112 -214C126 -246 168 -240 170 -210C168 -188 136 -186 136 -204', 7, shade(a, 0.4)) + l('M82 -176Q112 -160 124 -138', 24) + l('M82 -176Q112 -160 124 -138', 11, b)),
  'hair-mohawk': ([a]) => p('M-34 -96L-52 -176L-78 -230L-40 -232L-54 -302L-8 -270L8 -336L34 -268L72 -290L58 -226L88 -218L52 -172L36 -96L18 -124L2 -84L-14 -124Z', a) + l('M-10 -238L-6 -160M24 -230L14 -160', 7, shade(a, 0.4)),
  'beard-moustache': ([a]) => both(p('M0 72C22 58 50 62 62 82C72 92 86 90 94 80C92 112 58 120 36 106C20 102 8 98 0 90Z', a, 'stroke-width="8"')),
  'beard-goatee': ([a]) => p('M0 74C20 60 62 62 82 84C102 110 96 150 74 182C54 208 26 218 0 230C-26 218 -54 208 -74 182C-96 150 -102 110 -82 84C-62 62 -20 60 0 74ZM0 90C-24 82 -56 84 -58 104C-56 134 -30 146 0 146C30 146 56 134 58 104C56 84 24 82 0 90Z', a, 'fill-rule="evenodd"') + l('M-34 168L-26 192M0 170V200M34 168L26 192', 7, shade(a, 0.4)),
  'beard-tuft': ([a]) => p('M-46 140C-24 150 24 150 46 140C46 178 28 200 14 206C10 220 2 228 -2 232C-6 224 -10 214 -14 206C-30 196 -46 178 -46 140Z', a) + l('M-10 168V192M14 166V186', 6, shade(a, 0.4)),
  'beard-full': ([a]) => p('M-186 -20C-200 60 -200 120 -178 164L-164 158C-160 190 -142 212 -122 226L-110 214C-98 238 -72 254 -50 260L-40 246L0 272L40 246L50 260C72 254 98 238 110 214L122 226C142 212 160 190 164 158L178 164C200 120 200 60 186 -20C168 -10 164 32 142 54C116 74 88 58 58 60C32 62 14 64 0 74C-14 64 -32 62 -58 60C-88 58 -116 74 -142 54C-164 32 -168 -10 -186 -20ZM0 90C-24 82 -58 84 -60 104C-58 136 -32 148 0 148C32 148 58 136 60 104C58 84 24 82 0 90Z', a, 'fill-rule="evenodd"') +
    both(l('M150 84C152 112 146 138 134 160M112 96C112 130 100 158 84 180M58 162C54 186 46 206 34 222M172 20Q168 44 158 60', 7, shade(a, 0.4))) + l('M0 172V224', 7, shade(a, 0.4)) + gloss('M-166 74Q-170 100 -162 126', 8),
  'hat-cap': ([a, b, c]) => p('M-186 -92C-196 -190 -120 -252 -6 -252C110 -252 190 -190 184 -96C100 -124 -100 -124 -186 -92Z', a) + l('M-30 -250C-70 -210 -84 -160 -82 -114M34 -250C90 -210 112 -170 112 -112', 7, shade(a, 0.35)) + e(-2, -254, 18, 11, b) + p('M-44 -112C20 -124 130 -122 184 -98C236 -92 272 -78 276 -62C230 -46 60 -44 -52 -76C-66 -88 -60 -106 -44 -112Z', b) + e(16, -174, 32, 32, c) + gloss('M-150 -148Q-134 -188 -104 -208'),
  'hat-beanie': ([a, b]) => e(0, -272, 44, 42, '#fff') + p('M-184 -104C-190 -206 -104 -256 0 -256C104 -256 190 -206 184 -104Z', a) + l('M-90 -238Q-112 -190 -110 -140M0 -254V-140M90 -238Q112 -190 110 -140', 7, shade(a, 0.35)) + `<rect x="-200" y="-140" width="400" height="66" rx="26" fill="${b}"/>` + l('M-150 -124V-92M-100 -124V-92M-50 -124V-92M0 -124V-92M50 -124V-92M100 -124V-92M150 -124V-92', 7, shade(b, 0.45)),
  'hat-straw': ([a, b]) => p('M-290 -92C-240 -130 -170 -136 -160 -136H160C200 -138 250 -140 292 -116C260 -62 120 -52 0 -54C-120 -52 -250 -56 -290 -92Z', a) + p('M-164 -108C-170 -210 -110 -258 0 -258C110 -258 170 -210 164 -108C80 -84 -80 -84 -164 -108Z', a) + p('M-167 -146C-80 -122 80 -122 167 -146L164 -106C80 -82 -80 -82 -164 -106Z', b) + l('M-120 -190Q0 -164 120 -190M-84 -226Q0 -206 84 -226M-250 -86Q-200 -74 -150 -72M170 -72Q220 -76 256 -90', 6, shade(a, 0.35)),
  'hat-wizard': ([a, b]) => p('M-292 -86C-240 -122 -170 -130 -150 -132H152C190 -132 250 -128 292 -100C250 -56 120 -48 0 -50C-120 -50 -250 -52 -292 -86Z', a) + p('M-158 -104C-120 -200 -90 -300 -30 -372C10 -420 70 -436 122 -416C90 -404 74 -384 78 -344C100 -270 130 -190 158 -104C80 -80 -80 -80 -158 -104Z', a) + p('M-172 -140C-80 -116 80 -116 172 -140L160 -104C80 -80 -80 -80 -160 -104Z', b) + `<rect x="-30" y="-134" width="60" height="52" rx="8" fill="${b}"/><rect x="-13" y="-119" width="26" height="22" rx="3" fill="${INK}" stroke="none"/>` + [[-52, -216, 26], [38, -270, 20], [70, -176, 17]].map((s) => p(star(...s), b, 'stroke-width="6"')).join(''),
  'hat-crown': ([a, b, c]) => p('M-150 -130L-172 -262L-86 -206L0 -292L86 -206L172 -262L150 -130C80 -104 -80 -104 -150 -130Z', a) + l('M-146 -164C-80 -138 80 -138 146 -164', 7, shade(a, 0.35)) + both(e(172, -266, 16, 16, '#fff')) + e(0, -296, 17, 17, '#fff') + e(0, -178, 19, 21, b, 'stroke-width="7"') + both(e(78, -186, 14, 15, c, 'stroke-width="7"')) + gloss('M-140 -216L-132 -178'),
  'hat-headphones': ([a, b]) => l('M-192 0C-206 -262 206 -262 192 0', 38) + `<g class="nh">${l('M-192 0C-206 -262 206 -262 192 0', 21, a)}</g>` + both(`<rect x="160" y="-52" width="66" height="118" rx="30" fill="${a}"/>` + `<rect x="150" y="-42" width="24" height="98" rx="12" fill="${INK}"/>` + e(208, 6, 8, 20, b, n)) + l('M-196 62C-190 118 -150 142 -92 140', 12) + e(-86, 139, 21, 15, INK),
  'hat-retro': ([a]) => l('M-190 -8C-200 -258 200 -258 190 -8', 19) + `<g class="nh">${l('M-190 -8C-200 -258 200 -258 190 -8', 7, '#cfd5de')}</g>` + l('M-196 40C-200 90 -182 110 -190 160', 8) + both(`<rect x="180" y="-62" width="20" height="44" rx="6" fill="${INK}"/>` + e(192, 6, 32, 48, a) + e(204, 6, 13, 24, INK, n) + e(204, 6, 6, 13, '#cfd5de', n)) + [-1, 1].map((k) => gloss(`M${k * 192 - 18} -8Q${k * 192 - 18} -22 ${k * 192 - 10} -30`, 7)).join(''),
  'hat-horns': ([a, b]) => both(p('M52 -150C80 -196 140 -210 150 -308C200 -240 196 -150 126 -104C100 -112 70 -128 52 -150Z', a) + p('M52 -150C64 -170 76 -180 92 -190C112 -166 134 -148 156 -140C148 -124 138 -112 126 -104C100 -112 70 -128 52 -150Z', b, 'stroke-width="8"') + gloss('M158 -258Q160 -226 150 -206', 8)),
  'hat-patiala': ([a, b]) => pagg(a, b),
  'hat-morni': ([a, b]) => pagg(a, b, { w: 1.52, up: 0.9, down: 1.7, zc: 1.02, knot: 1.46, tip: -56, last: 40, full: 3.1, low: 1.75, bow: 0.16, right: 6, left: 9 }),
  'hat-wattan': ([a, b]) => pagg(a, b, { w: 1.4, up: 1.2, zc: 0.7, knot: 1.36, full: 2.1, bow: 0.19, last: 50, right: 15, left: 15, wrinkled: true }),
  'hat-amritsari': ([a, b]) => pagg(a, b, { w: 1.5, up: 1.02, knot: 1.32, bow: 0.15, full: 2.7, right: 5, left: 5, bothPressed: true }),
  'hat-ukstyle': ([a, b]) => pagg(a, b, { w: 1.24, up: 1.02, down: 1.3, zc: 0.66, knot: 1.26, bow: 0.15, right: 7, left: 9 }),
  'hat-groom': ([a, b, c]) => {
    const pearls = both(Array.from({ length: 11 }, (_, i) => { const t = (i + 1) / 11.5, [q0, q1, q2] = paggCurve(PAGG, 0.33), [x, y] = spot(between(between(q0, q1, t), between(q1, q2, t), t)).split(' '); return e(x, y, 8, 8, '#fff', 'stroke-width="5"'); }).join(''));
    return pagg(a, b) + pearls + `<g transform="translate(0 -72)">${both(p('M8 -240C22 -280 40 -306 62 -322C60 -288 44 -256 20 -232Z', b, 'stroke-width="8"')) + p('M-14 -244C-20 -290 -8 -326 4 -350C18 -322 24 -290 14 -244Z', '#fff', 'stroke-width="8"') + e(0, -212, 32, 38, b) + e(0, -212, 16, 21, c, 'stroke-width="6"')}</g>`;
  },
  'hat-printed': ([a, b, c]) => pagg(a, b, {}, [[70, b], [96, c], [170, b], [196, c], [262, b], [288, c]].map(([q, f]) => l(`M${-q} 60C${-q} ${-262 - q * 0.55} ${q} ${-262 - q * 0.55} ${q} 60`, 17, f)).join('')),
  'hat-parna': ([a, b]) => {
    const id = `doods-parna-${++lens}`, shape = 'M-200 -14C-234 -90 -216 -200 -130 -246C-80 -272 -30 -270 0 -286C40 -272 90 -270 136 -244C216 -200 234 -90 200 -14C150 -84 80 -104 0 -104C-80 -104 -150 -84 -200 -14Z';
    const check = [-160, -80, 0, 80, 160].map((x) => l(`M${x * 1.25} 0Q${x * 1.3} -150 ${x * 0.4} -300`, 13, b)).join('');
    return p('M186 -60C240 -70 268 -20 262 60L212 66C216 20 206 -10 180 -24Z', a) + p('M213 42L263 36L262 60L212 66Z', b, 'stroke-width="7"') + p(shape, a) + `<clipPath id="${id}"><path d="${shape}"/></clipPath><g clip-path="url(#${id})">${check}</g>` + p(shape, 'none') +
      l('M-216 -84C-140 -150 60 -170 216 -96M-210 -150C-90 -220 90 -214 206 -156M-160 -222C-60 -262 60 -250 156 -226', 8) + e(196, -62, 26, 24, a) + gloss('M-188 -170Q-178 -200 -150 -218');
  },
  'hat-turla': ([a, b]) => loose(-1, shade(a, 0.12), b) + fan(30, -290, 180, 104, 10, a, b, 11) + pagg(a, b, { w: 1.38, up: 1.04 }),
  'hat-dumalla': ([a]) => {
    const o = { w: 204, y: -14, top: -386, out: 46, peak: -106, n: 0, round: 0.7 }, c = hexLight(a) ? shade(a, 0.4) : light(a, 0.28), at = (t, k) => { const [x, y] = side(o, t); return `${k * x} ${y}`; };
    const turns = [0.12, 0.26, 0.4, 0.54, 0.68].map((t, i) => { const k = i % 2 ? 1 : -1, y = side(o, t + 0.05)[1]; return `M${at(t, k)}Q0 ${y - 74} ${at(t + 0.12, -k)}`; }).join('');
    return wound(a, o) + l(turns, 7, c) + l('M-218 -210Q0 -150 218 -210', 23) + l('M-218 -210Q0 -150 218 -210', 11, '#d5dae2') + gloss('M-190 -250Q-176 -310 -136 -350');
  },
  'hat-safa': ([a, b, c]) => {
    const id = `doods-safa-${++lens}`, shape = 'M-206 -10C-246 -26 -254 -70 -232 -94C-258 -118 -252 -168 -222 -180C-232 -222 -196 -258 -152 -256C-100 -304 100 -304 152 -256C196 -258 232 -222 222 -180C252 -168 258 -118 232 -94C254 -70 246 -26 206 -10C180 -66 90 -106 0 -106C-90 -106 -180 -66 -206 -10Z';
    const waves = Array.from({ length: 13 }, (_, i) => p(`M${-420 + i * 62} 20L${-250 + i * 62} -320h31L${-389 + i * 62} 20Z`, i % 2 ? b : c, n)).join('');
    return loose(1, a, b, 160) + p(shape, a) + `<clipPath id="${id}"><path d="${shape}"/></clipPath><g clip-path="url(#${id})">${waves}</g>` + p(shape, 'none') + l('M-232 -94C-160 -160 -70 -172 0 -172C70 -172 160 -160 232 -94M-222 -180C-150 -224 -70 -232 0 -232C70 -232 150 -224 222 -180', 9) + gloss('M-200 -196Q-190 -226 -164 -234');
  },
  'hat-pheta': ([a, b]) => loose(1, shade(a, 0.12), b, 90) + fan(-80, -254, 138, 84, -14, a, b, 9) + wound(a, { round: 0.8, top: -290, slant: 0.06, n: 5 }) + [[0.02, -104], [0.4, -200]].map(([t, c]) => { const o = { ...TURBAN, top: -286, w: 206 }, [lx, ly] = side(o, t + 0.06), [rx, ry] = side(o, Math.max(0, t - 0.06)), d = `M${fold([-lx, ly], c, [rx, ry], 0.8)}`; return l(d, 21) + l(d, 10, b); }).join('') + gloss('M-198 -130Q-190 -170 -170 -196'),
  'hat-mysore': ([a, b, c]) => wound(a, { round: 0.8, top: -286, n: 4 }) + ['M-214 -60Q-60 -176 224 -170', 'M214 -60Q60 -176 -224 -170'].map((d) => l(d, 23) + l(d, 12, b)).join('') + p('M-4 -180C-20 -216 -2 -254 16 -282C28 -250 26 -214 8 -180Z', b) + e(0, -146, 36, 42, b) + e(0, -146, 19, 25, c, 'stroke-width="6"') + gloss('M-186 -186Q-168 -220 -140 -238'),
  'hat-tuareg': ([a]) => {
    const c = hexLight(a) ? shade(a, 0.4) : light(a, 0.28);
    return p('M-232 -70C-248 70 -170 214 0 214C170 214 248 70 232 -70L186 -40C190 70 130 156 0 158C-130 156 -190 70 -186 -40Z', a) + l('M-208 -20C-210 90 -140 184 0 186C140 184 210 90 208 -20', 7, c) + loosely(a);
  },
  'hat-afghan': ([a, b]) => {
    const c = hexLight(a) ? shade(a, 0.4) : light(a, 0.28);
    return loose(1, shade(a, 0.12), shade(a, 0.12), 170) + p('M-130 -190C-130 -268 -60 -282 0 -282C60 -282 130 -268 130 -190Z', b) + l('M-60 -270Q-74 -244 -72 -222M0 -276V-222M60 -270Q74 -244 72 -222', 6, shade(b, 0.35)) +
      p('M-206 -12C-262 -30 -274 -84 -244 -112C-268 -160 -230 -206 -176 -204C-120 -250 110 -256 168 -214C236 -218 274 -166 246 -122C276 -84 256 -26 206 -12C186 -66 90 -106 0 -104C-90 -106 -186 -66 -206 -12Z', a) + l('M-244 -112C-160 -170 -60 -140 40 -164C120 -180 200 -160 238 -128M-176 -204C-110 -176 -20 -204 60 -196C110 -192 150 -200 168 -214M240 -100C180 -146 100 -140 20 -126M-190 -80C-150 -112 -110 -120 -70 -124', 7, c) + gloss('M-222 -152Q-212 -176 -184 -182');
  },
  'hat-ottoman': ([a, b, c]) => p('M-86 -250L-54 -362C-42 -390 42 -390 54 -362L86 -250Z', b) + l('M-18 -372L-28 -300M22 -372L34 -300', 7, shade(b, 0.35)) + p('M-178 -84C-262 -110 -290 -190 -240 -242C-190 -290 190 -290 240 -242C290 -190 262 -110 178 -84C90 -124 -90 -124 -178 -84Z', a) +
    l('M-150 -98C-196 -150 -190 -220 -140 -266M-92 -112C-116 -170 -110 -230 -76 -274M92 -112C116 -170 110 -230 76 -274M150 -98C196 -150 190 -220 140 -266M-34 -116C-44 -170 -40 -230 -26 -276M34 -116C44 -170 40 -230 26 -276', 7, shade(a, 0.3)) + p('M-8 -180C-36 -240 -22 -310 18 -348C38 -300 36 -230 10 -180Z', '#fff') + e(0, -160, 25, 29, c),
  'hat-gele': ([a, b]) => fan(20, -130, 246, 84, 40, a, b, 11) + fan(-20, -130, 226, 80, -40, a, b, 11) + fan(8, -140, 212, 104, 4, a, a, 11) + wound(a, { round: 0.8, top: -232, slant: 0.05, n: 3 }) + l(`M${fold([-206, -24], -110, [206, -14], 0.8)}`, 21) + l(`M${fold([-206, -24], -110, [206, -14], 0.8)}`, 10, b),
  'eyewear-round': ([a], bare) => both(e(68, 8, 54, 54, '#fff', 'fill-opacity=".22" stroke-width="22"') + e(68, 8, 54, 54, 'none', `stroke="${a}" stroke-width="10"`) + (bare ? '' : l('M122 2L176 -8', 19) + l('M122 2L174 -8', 9, a)) + gloss('M40 -8Q46 -24 60 -28', 8)) + l('M-16 -2Q0 -12 16 -2', 19) + l('M-17 -2Q0 -11 17 -2', 9, a),
  'eyewear-slim': ([a], bare) => frames(a, 54, 25, 9, 7, bare),
  'eyewear-square': ([a], bare) => frames(a, 53, 47, 14, 10, bare),
  'eyewear-shades': ([a], bare) => both(p('M2 -34H132C136 20 118 56 80 58C40 58 16 40 10 0Z', INK) + (bare ? '' : l('M126 -28L178 -12', 20) + l('M126 -27L176 -12', 10, a))) + p('M-142 -44H142V-22H-142Z', a, 'stroke-width="8"') + [-70, 70].map((x) => l(`M${x - 34} 14L${x - 12} -10M${x - 14} 22L${x + 14} -8`, 8, '#fff', 'opacity=".45"')).join(''),
  'eyewear-hearts': ([a, , c], bare) => both((bare ? '' : l('M126 -6L178 -12', 20) + l('M126 -6L176 -12', 10, a)) + p('M70 70C22 38 6 12 12 -16C20 -50 58 -52 70 -22C82 -52 120 -50 128 -16C134 12 118 38 70 70Z', c, 'stroke-width="24"') + p('M70 70C22 38 6 12 12 -16C20 -50 58 -52 70 -22C82 -52 120 -50 128 -16C134 12 118 38 70 70Z', c, `stroke="${a}" stroke-width="11"`)) + [-70, 70].map((x) => gloss(`M${x - 40} -4Q${x - 38} -20 ${x - 26} -22`, 9)).join(''),
  'eyewear-goggles': ([a, b], bare) => both((bare ? '' : p('M130 -28L182 -34V30L130 40Z', INK))) + p('M-112 -58H112C152 -58 160 -30 156 6C152 48 124 66 84 66C48 66 30 40 0 40C-30 40 -48 66 -84 66C-124 66 -152 48 -156 6C-160 -30 -152 -58 -112 -58Z', a) + p('M-104 -38H104C130 -38 138 -18 134 6C130 34 112 46 84 46C54 46 34 20 0 20C-34 20 -54 46 -84 46C-112 46 -130 34 -134 6C-138 -18 -130 -38 -104 -38Z', b, 'stroke-width="7"') + l('M-100 16L-68 -20M-70 24L-34 -18', 11, '#fff', 'opacity=".6"'),
  'eyewear-patch': ([a]) => l('M-132 -112L64 -14M100 6L176 40', 13) + p('M16 -34C46 -46 88 -44 114 -30C116 14 96 52 64 54C32 50 14 12 16 -34Z', a) + gloss('M36 -18Q48 -26 62 -26', 7),
  'extra-plaster': ([a]) => `<g transform="translate(116 66) rotate(-24)"><rect x="-36" y="-14" width="72" height="28" rx="14" fill="${a}" stroke-width="7"/><rect x="-12" y="-9" width="24" height="18" rx="3" fill="${shade(a, 0.25)}" stroke="none"/></g>`,
  'extra-freckles': ([a]) => both([[84, 58], [106, 50], [126, 60], [94, 76], [116, 78]].map(([x, y]) => e(x, y, 5, 5, a, n)).join('')),
  'extra-blush': ([a]) => both(e(114, 64, 32, 19, a, n + ' opacity=".65"')),
  'extra-earrings': ([a]) => both(e(192, 74, 20, 22, 'none', 'class="l" stroke-width="20"') + e(192, 74, 20, 22, 'none', `class="l" stroke="${a}" stroke-width="9"`)),
  'extra-piercing': ([a]) => [[212, -20], [214, 4]].map(([x, y]) => e(x, y, 9, 9, a, 'stroke-width="6"')).join('') + e(200, 62, 17, 19, 'none', 'class="l" stroke-width="19"') + e(200, 62, 17, 19, 'none', `class="l" stroke="${a}" stroke-width="8"`),
  'extra-nosering': ([a]) => l('M10 58C8 76 34 78 32 58', 14) + l('M10 58C8 76 34 78 32 58', 6, a),
  'extra-cigarette': ([a, , c]) => `<g transform="translate(30 104) rotate(18)">` + p('M0 -12H104V12H0Z', '#fff', 'stroke-width="7"') + p('M0 -12H32V12H0Z', a, 'stroke-width="7"') + p('M90 -12H98Q108 0 98 12H90Z', c, 'stroke-width="7"') + '</g>',
  'extra-scar': ([a]) => l('M-92 -80L-80 -10L-74 58M-106 -56L-70 -62M-100 34L-62 28M-96 52L-58 46', 8, a),
};
/* Longer and tied hair, the doodle of what art/parts.py builds. */
/** The colour of the strands drawn on hair: darker, or lighter on hair that is nearly black. */
const lines = (a) => ([1, 3, 5].every((i) => parseInt(a.slice(i, i + 2), 16) < 64) ? light(a, 0.22) : shade(a, 0.4));
/** A smooth line through the points, as curves. */
const through = (P) => P.slice(1).map((c, i) => { const a = P[Math.max(0, i - 1)], b = P[i], d = P[Math.min(P.length - 1, i + 2)], f = (v) => v.toFixed(1); return `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (d[0] - b[0]) / 6)} ${f(c[1] - (d[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`; }).join('');
const curve = (P) => `M${P[0].join(' ')}${through(P)}`;
/** Hair on one side of a parting at x = at: over the head, down along `outer`, and back up `inner` to the hairline. */
const fall = (a, s, at, outer, inner, strands = []) => {
  const flip = (P) => P.map(([x, y]) => [s * x, y]);
  return p(curve([[at, -194], [at + (s * 100 - at) * 0.55, -228], [s * 142, -208], [s * 186, -148], ...flip(outer), ...flip(inner), [at + (s * 120 - at) * 0.5, -112], [at, -142]]) + 'Z', a) +
    l([[[at + s * 14, -178], [s * 104, -186], [s * 158, -128], ...flip(strands)]].map(curve).join(''), 7, lines(a));
};
const shine = (x = -118, y = -168) => gloss(`M${x} ${y}Q${x + 18} ${y - 26} ${x + 48} ${y - 34}`);
/** The hair behind the head: down to y, with a soft edge of rounded locks. */
const behind = (a, w, y, n = 6, bump = 16) => { let d = `M0 -188C130 -188 ${w} -110 ${w} 0L${w - 4} ${y - 14}`; for (let i = 0; i < n; i++) { const x = w - 4 - (i + 1) * (2 * w - 8) / n; d += `Q${x + (w - 4) / n} ${y + bump} ${x} ${y - 14}`; } return p(d + `L-${w} 0C-${w} -110 -130 -188 0 -188Z`, shade(a, 0.18)); };
/** A plait: leaves that lean in turn to each side, then the tie and what is left below it. */
const plait = (a, b, P, w) => {
  const n = P.length; let s = '';
  P.forEach(([x, y], i) => { const k = w * (1 - 0.38 * i / (n - 1)); for (const q of [-1, 1]) s += `<ellipse cx="${x + q * k * 0.42}" cy="${y + (q > 0 ? 8 : 0)}" rx="${k * 0.5}" ry="${k * 0.82}" transform="rotate(${q * 32} ${x + q * k * 0.42} ${y})" fill="${q > 0 ? a : shade(a, 0.12)}" stroke-width="8"/>` + l(`M${x + q * k * 0.72} ${y - k * 0.3}Q${x + q * k * 0.5} ${y + k * 0.1} ${x + q * k * 0.12} ${y + k * 0.42}`, 5, lines(a)); });
  const [x, y] = P[n - 1]; return p(`M${x - 9} ${y + 22}L${x - 19} ${y + 62}L${x - 4} ${y + 52}L${x + 5} ${y + 66}L${x + 20} ${y + 56}L${x + 9} ${y + 22}Z`, a, 'stroke-width="8"') + s + l(`M${x - 13} ${y + 24}H${x + 13}`, 23) + l(`M${x - 13} ${y + 24}H${x + 13}`, 11, b);
};
/** Hair combed back tight, with a loose lock on each side of the face. */
const combed = (a) => p('M-184 -8C-200 -110 -128 -196 0 -196C128 -196 200 -110 184 -8C176 -40 164 -62 144 -80C100 -112 -100 -112 -144 -80C-164 -62 -176 -40 -184 -8Z', a) + l('M0 -186V-116M-46 -184Q-62 -150 -60 -116M46 -184Q62 -150 60 -116M-90 -168Q-118 -136 -120 -104M90 -168Q118 -136 120 -104', 7, lines(a)) + shine(-128, -138);
const wisps = (a) => both(p('M142 -92C184 -60 186 -6 172 40C168 70 176 92 192 108C164 110 146 88 150 50C156 4 156 -40 128 -84Z', a, 'stroke-width="8"'));
const knot = (a, y, r) => e(0, y, r, r * 0.92, a) + l(`M${-r * 0.62} ${y + r * 0.2}C${-r * 0.7} ${y - r * 0.7} ${r * 0.5} ${y - r * 0.85} ${r * 0.58} ${y - r * 0.05}C${r * 0.55} ${y + r * 0.5} ${-r * 0.25} ${y + r * 0.5} ${-r * 0.2} ${y}C${-r * 0.1} ${y - r * 0.25} ${r * 0.15} ${y - r * 0.2} ${r * 0.16} ${y}`, 7, lines(a));
const petals = (x, y, r, c, mid, k = 5, w = 6) => { let s = ''; for (let i = 0; i < k; i++) { const q = 2 * Math.PI * i / k - 1.57; s += e(x + r * Math.cos(q), y + r * Math.sin(q), r * 0.72, r * 0.72, c, `stroke-width="${w}"`); } return s + e(x, y, r * 0.52, r * 0.52, mid, `stroke-width="${w}"`); };
const WAVE_OUT = [[204, -70], [196, -10], [212, 50], [200, 110], [218, 168], [206, 232]], WAVE_IN = [[176, 206], [170, 160], [180, 110], [162, 60], [172, 10], [156, -40]];
Object.assign(parts, {
  'hair-waves': ([a]) => both(fall(a, 1, 0, WAVE_OUT, WAVE_IN, [[180, -70], [176, -10], [192, 50], [182, 110], [196, 168]])) + shine(),
  'hairback-waves': ([a]) => behind(a, 196, 236),
  'hair-sidecurls': ([a]) => fall(a, -1, -62, [[208, -80], [196, -36], [216, 8], [200, 54], [218, 98], [198, 146], [204, 178]], [[172, 168], [176, 126], [158, 90], [172, 48], [156, 6], [164, -36], [146, -74]], [[182, -70], [174, -26], [192, 12], [178, 60], [194, 104]]) +
    fall(a, 1, -62, [[214, -86], [204, -34], [228, 16], [210, 68], [226, 118], [198, 168], [206, 206], [168, 252]], [[140, 232], [158, 196], [138, 164], [166, 124], [150, 80], [172, 36], [156, -10], [162, -52], [130, -88]], [[190, -76], [182, -26], [202, 18], [186, 72], [200, 122], [174, 172], [176, 212]]) + shine(18, -184),
  'hairback-sidecurls': ([a]) => behind(a, 194, 222, 7, 22),
  'hair-fringe': ([a]) => p('M-186 -40C-196 -150 -120 -202 0 -202C120 -202 196 -150 186 -40C172 -34 158 -42 152 -58C140 -40 116 -40 104 -58C90 -40 66 -40 54 -58C40 -40 14 -40 2 -58C-12 -40 -38 -40 -50 -58C-64 -40 -88 -40 -102 -58C-114 -40 -140 -40 -152 -58C-158 -42 -172 -34 -186 -40Z', a) +
    both(p(curve([[70, -198], [142, -186], [190, -128], [206, -30], [206, 100], [200, 228], [172, 230], [166, 120], [166, 0], [160, -70], [120, -150]]) + 'Z', a) + l('M150 -160C184 -100 188 -20 186 180', 7, lines(a))) + l('M-52 -186Q-56 -130 -50 -84M2 -190V-84M54 -186Q60 -130 54 -84', 7, lines(a)) + shine(-104, -132),
  'hairback-fringe': ([a]) => behind(a, 190, 236),
  'hair-bob': ([a]) => fall(a, -1, -40, [[206, -60], [212, 20], [204, 92], [172, 136], [134, 134]], [[150, 90], [164, 30], [156, -40]], [[186, -60], [190, 20], [180, 90]]) + fall(a, 1, -40, [[208, -60], [214, 20], [206, 92], [172, 136], [134, 134]], [[152, 90], [166, 30], [162, -30], [136, -76]], [[188, -60], [192, 20], [182, 90]]) + shine(24, -180),
  'hairback-bob': ([a]) => behind(a, 188, 138, 5, 12),
  'hair-pixie': ([a]) => p('M-184 26C-206 -90 -174 -176 -104 -206C-40 -252 96 -246 154 -186C204 -132 198 -40 184 26C172 16 164 -8 160 -46C150 -64 136 -76 122 -82C128 -66 128 -54 122 -44C98 -56 78 -72 64 -92C64 -76 60 -66 52 -58C8 -72 -40 -98 -76 -130C-96 -104 -124 -82 -158 -62C-162 -20 -170 12 -184 26Z', a) + l('M-76 -132C-40 -190 40 -206 120 -160M-92 -178C-40 -222 60 -226 128 -190M-20 -148Q50 -150 104 -104', 7, lines(a)) + shine(-134, -128),
  'hairback-pixie': ([a]) => p('M0 -186C140 -186 198 -110 192 0C192 40 186 72 168 98C150 84 130 80 110 80H-110C-130 80 -150 84 -168 98C-186 72 -192 40 -192 0C-198 -110 -140 -186 0 -186Z', shade(a, 0.18)),
  'hair-ponytail': ([a]) => combed(a) + wisps(a),
  'hairback-ponytail': ([a, b]) => p('M6 -196C10 -300 120 -330 184 -262C244 -196 214 -90 222 10C226 80 214 130 238 176C196 178 166 140 162 84C158 0 178 -90 140 -170C116 -214 74 -214 50 -184Z', a) + l('M62 -246C130 -290 186 -226 188 -130C190 -40 186 60 200 130M60 -214C120 -240 166 -190 166 -100', 7, lines(a)) + l('M-4 -210L52 -196', 27) + l('M-4 -210L52 -196', 14, b),
  'hair-topbun': ([a]) => combed(a) + wisps(a),
  'hairback-topbun': ([a, b]) => l('M-46 -318Q-84 -352 -98 -326M44 -324Q80 -360 98 -336', 13) + l('M-46 -318Q-84 -352 -98 -326M44 -324Q80 -360 98 -336', 5, a) + knot(a, -268, 80) + l('M-46 -202Q0 -186 46 -202', 25) + l('M-46 -202Q0 -186 46 -202', 12, b),
  'hair-halfup': ([a]) => combed(a) + both(p(curve([[150, -104], [190, -50], [206, 10], [196, 80], [214, 150], [206, 232], [176, 210], [172, 150], [178, 90], [160, 30], [164, -20], [138, -84]]) + 'Z', a) + l('M178 -40C190 30 178 80 194 170', 7, lines(a))),
  'hairback-halfup': ([a, b]) => behind(a, 196, 236) + knot(a, -250, 58) + l('M-32 -200Q0 -188 32 -200', 24) + l('M-32 -200Q0 -188 32 -200', 11, b),
  'hair-gajra': ([a]) => fall(a, -1, -46, [[196, -60], [194, 0], [182, 60], [178, 104]], [[164, 96], [166, 40], [160, -20], [146, -70]], [[176, -60], [176, 0]]) + fall(a, 1, -46, [[196, -60], [196, 0], [182, 48]], [[168, 30], [162, -20], [128, -80]], [[176, -60], [178, -4]]) + shine(24, -180),
  'hairback-gajra': ([a]) => e(180, 104, 64, 62, a) + l('M148 118C140 70 208 60 214 104C212 136 166 136 170 106C174 92 192 92 192 106', 7, lines(a)) + [-1.5, -0.85, -0.2, 0.45, 1.1, 1.75, 2.4].map((q) => petals(180 + 72 * Math.cos(q), 104 + 70 * Math.sin(q), 12, '#fff', '#ffe08a', 5, 4)).join(''),
  'hair-sidebraid': ([a, b]) => plait(a, b, [[206, 78], [208, 112], [200, 146], [188, 178], [176, 206]], 46) + fall(a, -1, -54, [[202, -60], [200, 0], [182, 58], [160, 76]], [[164, 30], [160, -30], [144, -72]], [[180, -60], [180, 0]]) + fall(a, 1, -54, [[208, -60], [210, 0], [222, 58], [206, 84]], [[180, 70], [164, 26], [160, -30], [130, -80]], [[186, -60], [190, 0], [198, 48]]) + shine(18, -184),
  'hairback-sidebraid': ([a]) => behind(a, 178, 100, 5, 10),
  'hair-afro': ([a]) => puff([[-186, -6, 32], [-196, -58, 40], [-176, -112, 44], [-136, -122, 38], [-92, -132, 40], [-46, -138, 40], [0, -140, 40], [46, -138, 40], [92, -132, 40], [136, -122, 38], [176, -112, 44], [196, -58, 40], [186, -6, 32], [-130, -176, 54], [-62, -196, 58], [10, -200, 60], [82, -192, 58], [140, -172, 50]], a) + l('M-120 -176q20 -26 42 -6M-30 -220q24 -20 42 4M70 -186q22 -22 40 2M-180 -84q8 -24 32 -18M136 -120q20 -14 34 6M-58 -150q18 -18 36 0M22 -156q18 -16 34 4', 7, lines(a)) + shine(-110, -222),
  'hairback-afro': ([a]) => puff([[-206, 20, 42], [-228, -46, 52], [-222, -122, 58], [-184, -194, 62], [-118, -250, 64], [-38, -278, 64], [44, -278, 64], [122, -248, 64], [186, -192, 62], [222, -120, 58], [228, -46, 52], [206, 20, 42], [-80, -140, 130], [80, -140, 130]], a),
  // drawn under the eyes, so they only show where they stick out
  'extra-lashes': () => both(l('M80 -14L100 -36M86 -8L112 -24M90 2L118 -10', 9)),
  'extra-lashesshut': () => both(l('M90 22L104 40M76 29L84 49M62 31L63 52', 7)),
  'extra-bindi': ([a]) => e(0, -78, 11, 12, a, 'stroke-width="5"'),
  'extra-jhumka': ([a, , c]) => both(e(200, 48, 12, 12, a, 'stroke-width="7"') + e(200, 48, 4, 4, c, n) + [178, 193, 208, 223].map((x) => e(x, 112, 5, 6, a, 'stroke-width="5"')).join('') + p('M172 104C172 80 184 66 200 66C216 66 228 80 228 104Z', a, 'stroke-width="8"') + l('M180 92H220', 5)),
  'extra-bow': ([a]) => `<g transform="translate(108 -172) rotate(24)">` + p('M-6 6L-36 58L-14 54L0 14L14 54L36 58L6 6Z', shade(a, 0.15), 'stroke-width="8"') + p('M0 0C-30 -40 -78 -36 -74 0C-78 36 -30 34 0 0C30 34 78 36 74 0C78 -36 30 -40 0 0Z', a) + p('M-13 -14H13V14H-13Z', shade(a, 0.15), 'stroke-width="8"') + gloss('M-60 -8Q-56 -20 -42 -20', 6) + '</g>',
  'extra-flower': ([a, b]) => petals(-140, -112, 25, a, b, 6, 8),
});
const inside = /^(nose|extra-(lashes|lashesshut|bindi|nosering|plaster|freckles|blush|scar)|eyewear-patch)/; // on the face, so the white edge never sees them

/** Where short facial hair grows, for both styles. The face trims the outside, so it fits every jaw.
    tone: how strongly it covers the skin, soft: how blurred its edge is in the 3D look. */
Doods.grown = (kind, jaw) => {
  const j = [0, 16, 46][jaw];
  const mouth = `M0 82C-30 78 -50 84 -52 100C-50 ${128 + j * 0.6} -28 ${138 + j * 0.7} 0 ${138 + j * 0.7}C28 ${138 + j * 0.7} 50 ${128 + j * 0.6} 52 100C50 84 30 78 0 82Z`;
  const { shape, tone, soft } = {
    stubble: { tone: 0.34, soft: 7, shape: `M-240 -30L-168 -30C-160 20 -146 56 -112 66C-74 74 -40 58 0 64C40 58 74 74 112 66C146 56 160 20 168 -30L240 -30V260H-240Z${mouth}` },
    // trimmed short: a thin sideburn, along the jaw, and up into the moustache
    lightbeard: { tone: 0.74, soft: 3, shape: `M-240 -34L-160 -34C-158 24 -150 78 -122 102C-104 116 -84 108 -74 92C-62 70 -30 62 0 69C30 62 62 70 74 92C84 108 104 116 122 102C150 78 158 24 160 -34L240 -34V260H-240Z${mouth}` },
    lightstache: { tone: 0.72, soft: 2.5, shape: 'M0 68C18 60 44 65 60 82C66 90 62 97 53 95C36 87 18 85 0 87C-18 85 -36 87 -53 95C-62 97 -66 90 -60 82C-44 65 -18 60 0 68Z' },
  }[kind];
  // The same hairs every time, so they don't crawl while the mouth moves.
  const dots = (g, area) => {
    let d = '', q = 7; const next = () => (q = q * 16807 % 2147483647) / 2147483647;
    for (let y = -26; y < 240; y += 11) for (let x = -220; x < 221; x += 12) {
      const a = x + next() * 9, b = y + next() * 8, h = 4 + next() * 4;
      if (g.isPointInPath(area, a, b, 'evenodd')) d += `M${a.toFixed(1)} ${b.toFixed(1)}l${(a * 0.012).toFixed(1)} ${h.toFixed(1)}`;
    }
    return d;
  };
  return { shape, dots, tone, soft };
};
let pen, areas = 0; // pen: only used to ask what lies inside the shape
const doodleGrown = (hair, kind, jaw, colour) => {
  pen ??= document.createElement('canvas').getContext('2d');
  const { shape, dots, tone } = Doods.grown(hair, jaw), id = `doods-grown-${++areas}`, faint = hair === 'stubble';
  return `<clipPath id="${id}"><path d="${face[kind]([0, 16, 46][jaw])}"/></clipPath><g clip-path="url(#${id})">${p(shape, colour, n + ' fill-rule="evenodd" opacity="' + (faint ? 0.26 : tone + 0.08) + '"')}${l(dots(pen, new Path2D(shape)), 4, faint ? colour : shade(colour, 0.5), 'opacity=".75"')}</g>` + l(face[kind]([0, 16, 46][jaw]), 10);
};

Doods.doodle = (name, colours, edge) => {
  const [slot, kind, more] = name.split('-');
  if (edge && inside.test(name)) return '';
  const s = Doods.grownKinds.includes(slot) ? doodleGrown(slot, kind, more, colours[0]) : slot === 'face' ? p(face[kind]([0, 16, 46][more]), colours[0])
    : slot === 'eyes' ? eyes[kind](colours[0]) : slot === 'lips' ? lips(kind, more, colours) : parts[`${slot}-${kind}`]?.(colours, more === 'bare') ?? '';
  return `<g transform="translate(400 520)">${s}</g>`;
};
})();
