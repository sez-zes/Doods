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
  shut: () => both(l(`M${EX - 30} ${EY + 14}q30 -30 60 0`, 11)),
};
/** Mouths use the same six shapes as the default avatars, dressed up. */
function lips(kind, m, [skin, colour, tongue, grills]) {
  const white = grills ?? '#fff', gap = (d, w = 4) => (grills ? l(d, w, shade(grills, 0.55)) : '');
  const s = Doods.mouthShapes[m], small = kind === 'grin' && m === 'rest';
  let out = '';
  if (kind === 'soft') out = l('M-34 -8Q0 26 34 -8', 9) + both(l('M27 -11Q36 -12 40 -3', 7));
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

/** Glasses with straight sides: half the width and height of a lens, its corners and how thick the frame is. */
const frames = (a, w, h, corner, thick) => {
  const lens = (more) => `<rect x="${68 - w}" y="${8 - h}" width="${w * 2}" height="${h * 2}" rx="${corner}" ${more}/>`, arm = `M${68 + w} ${8 - h * 0.45}L176 -8`, bridge = `M${w - 68} ${4 - h * 0.3}Q0 ${-6 - h * 0.3} ${68 - w} ${4 - h * 0.3}`;
  return both(lens(`fill="#fff" fill-opacity=".1" stroke-width="${thick + 11}"`) + lens(`fill="none" stroke="${a}" stroke-width="${thick}"`) + l(arm, thick + 9) + l(arm, thick - 1, a) + gloss(`M${80 - w} ${20 - h}L${94 - w} ${20 - h}`, 6)) + l(bridge, thick + 9) + l(bridge, thick - 1, a);
};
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
  'eyewear-round': ([a]) => both(e(68, 8, 54, 54, '#fff', 'fill-opacity=".22" stroke-width="22"') + e(68, 8, 54, 54, 'none', `stroke="${a}" stroke-width="10"`) + l('M122 2L176 -8', 19) + l('M122 2L174 -8', 9, a) + gloss('M40 -8Q46 -24 60 -28', 8)) + l('M-16 -2Q0 -12 16 -2', 19) + l('M-17 -2Q0 -11 17 -2', 9, a),
  'eyewear-slim': ([a]) => frames(a, 54, 25, 9, 7),
  'eyewear-square': ([a]) => frames(a, 53, 47, 14, 10),
  'eyewear-shades': ([a]) => both(p('M2 -34H132C136 20 118 56 80 58C40 58 16 40 10 0Z', INK) + l('M126 -28L178 -12', 20) + l('M126 -27L176 -12', 10, a)) + p('M-142 -44H142V-22H-142Z', a, 'stroke-width="8"') + [-70, 70].map((x) => l(`M${x - 34} 14L${x - 12} -10M${x - 14} 22L${x + 14} -8`, 8, '#fff', 'opacity=".45"')).join(''),
  'eyewear-hearts': ([a, , c]) => both(l('M126 -6L178 -12', 20) + l('M126 -6L176 -12', 10, a) + p('M70 70C22 38 6 12 12 -16C20 -50 58 -52 70 -22C82 -52 120 -50 128 -16C134 12 118 38 70 70Z', c, 'stroke-width="24"') + p('M70 70C22 38 6 12 12 -16C20 -50 58 -52 70 -22C82 -52 120 -50 128 -16C134 12 118 38 70 70Z', c, `stroke="${a}" stroke-width="11"`)) + [-70, 70].map((x) => gloss(`M${x - 40} -4Q${x - 38} -20 ${x - 26} -22`, 9)).join(''),
  'eyewear-goggles': ([a, b]) => both(p('M130 -28L182 -34V30L130 40Z', INK)) + p('M-112 -58H112C152 -58 160 -30 156 6C152 48 124 66 84 66C48 66 30 40 0 40C-30 40 -48 66 -84 66C-124 66 -152 48 -156 6C-160 -30 -152 -58 -112 -58Z', a) + p('M-104 -38H104C130 -38 138 -18 134 6C130 34 112 46 84 46C54 46 34 20 0 20C-34 20 -54 46 -84 46C-112 46 -130 34 -134 6C-138 -18 -130 -38 -104 -38Z', b, 'stroke-width="7"') + l('M-100 16L-68 -20M-70 24L-34 -18', 11, '#fff', 'opacity=".6"'),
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
const inside = /^(nose|extra-(nosering|plaster|freckles|blush|scar)|eyewear-patch)/; // on the face, so the white edge never sees them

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
    : slot === 'eyes' ? eyes[kind](colours[0]) : slot === 'lips' ? lips(kind, more, colours) : parts[name]?.(colours) ?? '';
  return `<g transform="translate(400 520)">${s}</g>`;
};
})();
