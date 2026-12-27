/* Default doodle avatars.
   const a = Doods.make(element, 'raccoon', {colour: 0});
   a.hear(level, mouth)   real voice: level 0..1, mouth one of Doods.mouths (optional)
   a.say(ms)              pretend speech, for previews
   a.mute(true)           falls asleep: eyes closed, no smile, small z's
   Every avatar keeps its own state, so one voice can only ever move one avatar. */
(() => {
const INK = '#1d1633';
let halo = false;                       // true while drawing the white sticker edge
const g = (m, s) => `<g data-m="${m}">${s}</g>`;
const p = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`;
const l = (d, w = 7, c = INK, x = '') => `<path class="l" d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${x}/>`;
const e = (x, y, a, b, f, k = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${k}/>`;
const n = 'stroke="none"';
const both = s => s + `<g transform="matrix(-1 0 0 1 400 0)">${s}</g>`;
const puff = (cs, f) => cs.map(c => `<circle cx="${c[0]}" cy="${c[1]}" r="${c[2]}" fill="${f}"/>`).join('') +
  cs.map(c => `<circle cx="${c[0]}" cy="${c[1]}" r="${c[2] - 3.5}" fill="${f}" stroke="none"/>`).join('');

/* ---- mouths: six drawings, swapped as the voice changes ---- */
const DARK = '#4a1230', TONGUE = '#ff7b8a';
const shapes = {
  rest: { line: 'M-25 -3Q0 18 25 -3' },
  mm: { line: 'M-20 3Q0 7 20 3' },
  ee: { o: 'M-35 -9Q0 -15 35 -9Q33 20 0 21Q-33 20 -35 -9Z', teeth: 'M-35 -9Q0 -15 35 -9Q33 20 0 21Q-33 20 -35 -9Z', mid: 'M-31 5Q0 8 31 5' },
  eh: { o: 'M-26 -8Q0 -13 26 -8Q25 23 0 24Q-25 23 -26 -8Z', tongue: 'M-17 15Q0 4 17 15Q10 22 0 22Q-10 22 -17 15Z' },
  ah: { o: 'M-32 -14Q0 -21 32 -14Q36 44 0 46Q-36 44 -32 -14Z', teeth: 'M-30 -14Q0 -21 30 -14L28 -3Q0 -8 -28 -3Z', tongue: 'M-23 29Q0 11 23 29Q15 44 0 44Q-15 44 -23 29Z' },
  oh: { o: 'M0 -15C14 -15 19 -2 19 9C19 23 12 32 0 32C-12 32 -19 23 -19 9C-19 -2 -14 -15 0 -15Z', tongue: 'M-10 24Q0 14 10 24Q6 30 0 30Q-6 30 -10 24Z' }
};
const names = Object.keys(shapes);
const mouth = (x, y, sx = 1, sy = sx, glow) => halo ? '' : `<g data-m="mouth" transform="translate(${x} ${y}) scale(${sx} ${sy})">` +
  names.map(k => { const s = shapes[k]; return `<g data-mouth="${k}"${k == 'rest' ? '' : ' display="none"'}>` + (glow
    ? (s.line ? l(s.line, 10, glow) : p(s.o, glow, n) + (s.mid ? l(s.mid, 6, '#16102b') : ''))
    : s.line ? l(s.line, 8)
    : p(s.o, DARK, n) + (s.teeth ? p(s.teeth, '#fff', n) : '') + (s.tongue ? p(s.tongue, TONGUE, n) : '') + (s.mid ? l(s.mid, 5) : '') + l(s.o, 7)) + '</g>'; }).join('') + '</g>';
/* ---- eyes: an open drawing and a shut one (blink, mute) ---- */
const eyes = (open, shut, c = INK) => halo ? '' : `<g data-eye="open">${open}</g><g data-eye="shut" display="none">` +
  shut.map(([x, y, w]) => l(`M${x - w} ${y}q${w} ${w * .8} ${w * 2} 0`, 8, c)).join('') + '</g>';
const blush = (x, y, d, c = '#ff7b8a') => e(x, y, 15, 9, c, n + ' opacity=".6"') + e(x + d, y, 15, 9, c, n + ' opacity=".6"');
const at = (x, y, sx, sy) => `translate(${x} ${y}) scale(${sx} ${sy}) translate(${-x} ${-y})`;
const rot = (a, x, y) => `rotate(${a} ${x} ${y})`;
const up = y => `translate(0 ${-y})`;
const sin = Math.sin;

/* ---- the cast. s: t time, v voice now, k bounce, w how worked up ---- */
const cast = {
raccoon: { name: 'Bins', what: 'Raccoon', act: 'Pops out of the bin, lid and all', pitch: 150,
  colours: [['#9a93a8', '#7fb5b5', '#ffd35c'], ['#b98d6b', '#e2725b', '#cfe3e0'], ['#8296b5', '#f2b134', '#ef6f6c'], ['#c9a7b8', '#6c78c4', '#a5dba0']],
  draw: () => g('head',
      p('M138 250H262V400H138Z', 'var(--a)') +
      both(p('M92 176C74 112 82 84 104 82C132 82 156 108 166 130Z', 'var(--a)') + p('M104 150C96 118 98 106 106 104C120 106 134 120 142 134Z', '#ffb3b0', n)) +
      p('M200 112C274 112 326 160 332 214C338 244 296 262 286 278C262 298 232 302 200 302C168 302 138 298 114 278C104 262 62 244 68 214C74 160 126 112 200 112Z', 'var(--a)') +
      both(p('M78 214C90 172 140 154 176 184C190 200 190 226 176 240C150 262 104 254 78 214Z', '#3d3350', n) + p('M92 184C112 156 150 146 178 164', 'none', 'class="l" stroke="#fff" stroke-width="13"')) +
      e(200, 256, 54, 40, '#fff4e3', n) + p('M184 224Q200 216 216 224Q214 240 200 242Q186 240 184 224Z', INK, n) +
      eyes(both(e(142, 208, 17, 19, '#fff', n) + e(145, 210, 10, 13, INK, n) + e(141, 204, 4, 4, '#fff', n)), [[142, 208, 15], [258, 208, 15]], '#fff') + mouth(200, 260, .82) +
      g('lid', p('M116 122C122 72 278 72 284 122Z', 'var(--b)') + l('M176 82C176 54 224 54 224 82', 9) + `<rect x="98" y="112" width="204" height="22" rx="11" fill="var(--b)"/>` + l('M146 104Q156 92 176 90', 7, '#fff'))) +
    p('M88 296L106 400Q108 410 118 410H282Q292 410 294 400L312 296Z', 'var(--b)') + l('M146 326L152 388M200 326V388M254 326L248 388', 7) +
    `<rect x="76" y="278" width="248" height="30" rx="15" fill="var(--b)"/>` + p('M276 322L300 322L288 396Q286 402 280 402H270Z', INK, n + ' opacity=".18"') +
    g('paws', both(p('M104 288C100 262 116 254 134 256C154 256 162 268 158 290C152 302 110 302 104 288Z', '#3d3350') + l('M122 276V292M140 276V292', 5, '#8d82a5'))) +
    p('M222 338l30 8l-6 30l-30 -8Z', 'var(--c)', 'stroke-width="6"'),
  move: s => ({ head: up(s.k * 36 + s.w * 14 + sin(s.t * 1.7) * 3) + rot(sin(s.t * 6) * s.v * 4, 200, 300), lid: up(s.k * 24) + rot(-7 + s.k * 13, 290, 120), paws: up(s.k * 5) }) },

moth: { name: 'Dusty', what: 'Moth', act: 'Flaps harder the louder it gets', pitch: 260,
  colours: [['#f4a259', '#fbe3c0', '#d1495b'], ['#8fc1b5', '#eef6e4', '#3b7a78'], ['#e58fb1', '#ffeaf1', '#7d4e9e'], ['#a9a4d6', '#f3f0ff', '#f0b429']],
  draw: () => g('all',
      g('wings', both(p('M188 300C120 280 62 300 70 350C82 396 160 380 194 336Z', 'var(--c)') + p('M190 296C168 170 74 92 28 128C-4 168 44 300 184 304Z', 'var(--a)') +
        p('M28 128C18 142 18 166 28 192C50 176 62 146 58 122C46 118 36 120 28 128Z', 'var(--c)', n) + l('M58 122C62 148 50 176 28 192', 6) +
        e(92, 212, 24, 24, 'var(--b)', 'stroke-width="6"') + e(92, 212, 9, 9, INK, n) + l('M128 262Q142 252 146 236', 6) + e(112, 342, 12, 11, 'var(--b)', n))) +
      p('M144 290C136 350 160 404 200 408C240 404 264 350 256 290Z', 'var(--b)') + l('M160 350Q200 366 240 350M172 380Q200 392 228 380', 7) +
      g('ant', both(l('M172 128C164 88 136 62 98 62', 9) + l('M160 98L138 106M146 82L128 94M128 70L114 84M152 84L156 64M134 69L136 50M114 63L112 46', 7))) +
      puff([[132, 262, 28], [160, 280, 30], [200, 288, 32], [240, 280, 30], [268, 262, 28]], 'var(--b)') +
      p('M200 112C256 112 286 148 284 190C282 238 246 264 200 264C154 264 118 238 116 190C114 148 144 112 200 112Z', 'var(--b)') + l('M186 126L194 140L202 124L210 140L218 128', 6) +
      eyes(both(e(158, 186, 25, 31, INK, n) + e(150, 174, 9, 11, '#fff', n) + e(167, 200, 5, 6, '#fff', n)), [[158, 186, 20], [242, 186, 20]]) + blush(134, 226, 132) + mouth(200, 226, .62)),
  move: s => { const f = sin(s.t * (4 + s.w * 16)) * (.06 + s.w * .2); return { all: up(10 + sin(s.t * 2) * 6 + s.k * 14), wings: at(200, 300, 1 - Math.abs(f) - s.k * .05, 1 + f * .25), ant: rot(sin(s.t * 3) * 2 + s.k * 7, 200, 130) }; } },

noodles: { name: 'Slurp', what: 'Cup noodles', act: 'Gets steamy when it has a point', pitch: 120,
  colours: [['#fff3dc', '#ef4b4b', '#ffc94d'], ['#eaf7ef', '#1f9e8f', '#ffd98a'], ['#fff0f4', '#e2578f', '#ffc94d'], ['#eceaff', '#4456c7', '#ffcf66']],
  draw: () => l('M128 74q-16 -16 0 -32t0 -30', 10, '#fff', 'data-m="st1" stroke-opacity=".9"').replace('class="l"', 'class="nh"') + l('M282 78q16 -16 0 -32t0 -30', 10, '#fff', 'data-m="st2" stroke-opacity=".9"').replace('class="l"', 'class="nh"') +
    g('all',
      g('top', g('stick', l('M232 170L300 34M256 174L336 50', 17) + `<g class="nh">${l('M232 170L300 34M256 174L336 50', 6, '#e08a4a')}</g>`) +
        p('M88 200C62 150 96 108 134 124C146 84 206 78 222 112C262 92 330 128 312 200Z', 'var(--c)') +
        l('M108 180C96 148 130 134 142 156C150 176 124 184 120 168M160 184C146 150 160 116 186 124C210 134 196 164 180 154M214 186C200 152 232 126 254 144C270 164 244 178 236 162M276 186C268 164 284 148 300 164', 6.5) +
        g('egg', p('M150 168C140 132 158 100 184 102C208 106 216 136 206 170Z', '#fff') + e(180, 142, 15, 16, '#ff9f1c', 'stroke-width="6"'))) +
      p('M82 202L110 398Q112 410 124 410H276Q288 410 290 398L318 202Z', 'var(--a)') +
      p('M98.500 318Q124 300 150 318T200 318T250 318T301.500 318L291 392L290 398Q288 410 276 410H124Q112 410 110 398Z', 'var(--b)') +
      `<rect x="70" y="180" width="260" height="32" rx="16" fill="var(--a)"/>` + p('M284 220H308L297 298L280 300Z', INK, n + ' opacity=".12"') +
      g('strand', l('M112 196C104 226 128 234 116 262', 19) + `<g class="nh">${l('M112 196C104 226 128 234 116 262', 8, 'var(--c)')}</g>`) +
      eyes(both(e(160, 254, 20, 21, '#fff') + e(163, 260, 10, 11, INK, n) + p('M138 252C138 224 182 224 182 252Z', 'var(--b)')), [[160, 254, 18], [240, 254, 18]]) + mouth(200, 296, .95)),
  move: s => ({ all: at(200, 410, 1 + s.k * .05, 1 - s.k * .06) + rot(sin(s.t * 5) * s.v * 3, 200, 410), top: up(s.k * 16 + sin(s.t * 1.6) * 2), egg: rot(sin(s.t * 7) * s.v * 9, 180, 170), stick: rot(s.k * 7, 240, 180), strand: rot(sin(s.t * 6) * (2 + s.v * 14), 112, 196),
    st1: `translate(0 ${20 - s.w * 14 + sin(s.t * 3) * 4}) ` + at(128, 74, 1, .35 + s.w * .7), st2: `translate(0 ${20 - s.w * 14 + sin(s.t * 3 + 2) * 4}) ` + at(282, 78, 1, .35 + s.w * .7) }) },

frog: { name: 'Gulp', what: 'Frog', act: 'Throat puffs up with every word', pitch: 95,
  colours: [['#7cc55b', '#f7e98c', '#4f9a3f'], ['#5cc2c7', '#ffe1c2', '#2f8c96'], ['#f28f6b', '#fff0c9', '#c95f45'], ['#b08be0', '#ffd9ec', '#8160b8']],
  draw: () => g('all',
      both(p('M84 330C36 330 24 410 70 410H130Z', 'var(--c)')) +
      g('eyes', both(e(118, 128, 50, 50, 'var(--a)'))) +
      p('M200 132C310 128 362 190 356 246C352 292 322 300 312 322C334 350 330 410 290 410H110C70 410 66 350 88 322C78 300 48 292 44 246C38 190 90 128 200 132Z', 'var(--a)') +
      e(286, 158, 13, 9, 'var(--c)', n) + e(316, 184, 9, 7, 'var(--c)', n) + e(256, 150, 7, 5, 'var(--c)', n) + e(96, 170, 9, 7, 'var(--c)', n) +
      p('M154 306Q200 288 246 306C256 340 254 380 246 408H154C146 380 144 340 154 306Z', 'var(--b)', n) +
      g('sac', e(200, 316, 78, 42, 'var(--b)') + l('M150 304Q160 290 176 286', 7, '#fff')) +
      both(p('M126 350C118 372 112 386 96 396C84 408 98 412 110 410H150C160 404 154 392 146 390C152 376 154 364 152 352', 'var(--a)') + l('M118 400V408M134 400V408', 5)) +
      g('eyes', eyes(both(e(118, 124, 32, 32, '#fff') + `<rect x="98" y="114" width="40" height="21" rx="10.500" fill="${INK}" stroke="none"/>` + e(108, 118, 5, 5, '#fff', n)), [[118, 124, 26], [282, 124, 26]])) +
      l('M188 192v5M212 192v5', 8) + blush(92, 240, 216) + mouth(200, 232, 1.75, 1)),
  move: s => ({ all: at(200, 410, 1 + s.k * .04, 1 - s.k * .05 + sin(s.t * 1.8) * .008), sac: at(200, 282, .62 + s.v * .6, .34 + s.v * 1.1), eyes: up(s.k * 13 - 2) }),
  tick: (q, s) => q('sac').forEach(x => x.setAttribute('opacity', Math.min(1, s.v * 9))) },

hoodie: { name: 'Nobody', what: 'Empty hoodie', act: 'No face at all, which is the point', pitch: 110,
  colours: [['#f25f5c', '#ffe066', '#b93f45'], ['#3aa6a0', '#ff9ecb', '#23766f'], ['#f2b134', '#7ef0e0', '#c2831a'], ['#6f7bd9', '#c6ff6b', '#4a54a8']],
  draw: () => g('body', p('M24 410C28 352 80 324 130 316H270C320 324 372 352 376 410Z', 'var(--a)') + l('M92 384Q96 398 94 410M308 384Q304 398 306 410', 7) + p('M322 346C352 362 370 386 372 406H322Z', INK, n + ' opacity=".14"')) +
    g('head', p('M206 62C222 70 236 74 252 84C314 112 346 172 340 236C336 300 280 340 200 340C120 340 64 300 60 236C56 166 96 104 160 82C180 76 192 72 206 62Z', 'var(--a)') +
      p('M262 92C312 122 340 176 336 236C332 290 290 322 246 332C296 290 306 180 262 92Z', 'var(--c)', n) +
      p('M200 108C268 108 298 158 298 214C298 276 256 312 200 312C144 312 102 276 102 214C102 158 132 108 200 108Z', '#16102b') + l('M84 214C84 176 98 140 124 118', 6, '#fff', 'opacity=".75"') +
      eyes(both(e(158, 196, 15, 23, 'var(--b)', n)), [[158, 196, 18], [242, 196, 18]], 'var(--b)') + mouth(200, 252, 1, 1, 'var(--b)')) +
    g('s1', l('M152 330C146 350 152 366 146 384', 17) + `<g class="nh">${l('M152 330C146 350 152 366 146 380', 6, '#fff')}</g>`) + g('s2', l('M248 330C254 350 248 366 254 384', 17) + `<g class="nh">${l('M248 330C254 350 248 366 254 380', 6, '#fff')}</g>`),
  move: s => ({ head: up(s.k * 16 + sin(s.t * 1.5) * 2) + rot(sin(s.t * 3.4) * s.w * 6, 200, 340), body: at(200, 410, 1 + s.k * .02, 1 + s.k * .05), s1: rot(sin(s.t * 6) * (2 + s.w * 20), 152, 330), s2: rot(sin(s.t * 6 + 1) * (2 + s.w * 20), 248, 330) }) },

curls: { name: 'Juno', what: 'Curly hair, headphones', act: 'Talks with one hand', pitch: 230,
  colours: [['#a86a44', '#3b2540', '#ffcb47'], ['#f3c4a0', '#e0633a', '#53b3a6'], ['#6f4330', '#7c4dbd', '#ff8fa3'], ['#d99a6c', '#2f6f8f', '#f25f5c']],
  draw: () => g('head', g('hair', puff([[118, 236, 34], [98, 190, 38], [106, 138, 40], [142, 98, 40], [200, 82, 44], [258, 98, 40], [294, 138, 40], [302, 190, 38], [282, 236, 34], [200, 150, 90]], 'var(--b)'))) +
    p('M174 280H226V350H174Z', 'var(--a)') + p('M176 300Q200 318 226 296V316Q200 334 176 318Z', INK, n + ' opacity=".2"') +
    g('body', p('M56 410C58 356 112 336 166 328Q200 356 234 328C288 336 342 356 344 410Z', 'var(--c)') + l('M66 376Q200 400 334 376', 12, '#fff', 'opacity=".9"') + l('M166 328Q200 356 234 328', 8)) +
    g('head', p('M128 176C128 132 160 120 200 120C240 120 272 132 272 176V224C272 276 240 302 200 302C160 302 128 276 128 224Z', 'var(--a)') +
      g('hair', puff([[146, 138, 22], [180, 126, 25], [220, 126, 25], [254, 138, 22]], 'var(--b)')) +
      l('M112 200C96 30 304 30 288 200', 20) + `<g class="nh">${l('M112 200C96 30 304 30 288 200', 8, '#fff')}</g>` + both(`<rect x="92" y="178" width="38" height="66" rx="17" fill="var(--c)"/>` + l('M104 196V212', 6, '#fff')) +
      eyes(both(e(166, 210, 8, 11, INK, n) + e(163, 206, 3, 3, '#fff', n)), [[166, 208, 12], [234, 208, 12]]) +
      `<g class="nh">${both(`<circle cx="166" cy="208" r="27" fill="#fff" fill-opacity=".22" stroke-width="7"/>`) + l('M193 204Q200 198 207 204', 7)}</g>` +
      g('brow', both(l('M150 170Q164 162 178 169', 7))) + l('M196 226Q200 236 207 229', 6) + blush(148, 248, 104, '#ff5d6c') + mouth(200, 260, .86)) +
    g('hand', p('M300 420C296 384 300 364 306 350C284 344 286 322 306 326L314 328C308 300 312 280 324 280C334 280 334 300 336 312C340 292 348 280 358 286C368 292 360 312 356 326C372 336 366 362 350 370C346 384 348 400 350 420Z', 'var(--a)') + p('M292 420L296 384Q324 396 354 382L360 420Z', 'var(--c)')),
  move: s => ({ head: up(s.k * 9 + sin(s.t * 1.6) * 2) + rot(sin(s.t * 2.8) * s.w * 6, 200, 320), hair: at(200, 200, 1 + s.k * .05, 1 - s.k * .03), brow: up(s.k * 8), body: up(s.k * 4), hand: `translate(${s.w * -6} ${150 - Math.min(1, s.w * 2.2) * 150}) ` + rot(sin(s.t * 7) * s.w * 16, 324, 410) }) },

beanie: { name: 'Otto', what: 'Beard and beanie', act: 'All beard: the whole jaw drops', pitch: 85,
  colours: [['#f1bf98', '#c1532f', '#2f7f86'], ['#8d5a3b', '#2b2233', '#f0a83c'], ['#f6d0b4', '#d9a441', '#c8435a'], ['#c98d62', '#8b8794', '#6c9a4f']],
  draw: () => g('body', p('M40 410C44 352 100 328 150 322H250C300 328 356 352 360 410Z', 'var(--c)') + l('M126 330L142 408M274 330L258 408M54 372Q120 384 134 384M346 372Q280 384 266 384', 7, '#fff', 'opacity=".55"') + p('M156 322L200 372L244 322Z', '#fff4e3')) +
    g('head', both(e(112, 208, 18, 23, 'var(--a)')) + p('M116 140H284V230C284 290 250 310 200 310C150 310 116 290 116 230Z', 'var(--a)') +
      g('beard', p('M114 212C104 270 116 312 142 330C158 336 164 352 200 356C236 352 242 336 258 330C284 312 296 270 286 212C280 236 262 240 244 238C224 232 176 232 156 238C138 240 120 236 114 212Z', 'var(--b)') + l('M150 304Q156 318 168 322M250 304Q244 318 232 322M192 334Q200 340 208 334', 6, INK, 'opacity=".45"') + mouth(200, 270, .95)) +
      p('M200 238C178 226 146 234 136 256C156 262 186 262 200 250C214 262 244 262 264 256C254 234 222 226 200 238Z', 'var(--b)') +
      eyes(both(e(158, 202, 9, 12, INK, n) + e(155, 198, 3, 3, '#fff', n)), [[158, 202, 13], [242, 202, 13]]) +
      p('M200 184C214 184 228 206 226 220C224 234 176 234 174 220C172 206 186 184 200 184Z', 'var(--a)') + blush(136, 218, 128, '#ff6b5e') +
      g('brow', both(l('M138 183Q156 172 176 182', 13, 'var(--b)'))) +
      g('hat', e(200, 46, 27, 25, '#fff4e3') + p('M112 146C108 76 156 56 200 56C244 56 292 76 288 146Z', 'var(--c)') + l('M140 104Q152 80 176 74', 7, '#fff', 'opacity=".8"') + `<rect x="98" y="126" width="204" height="42" rx="18" fill="var(--c)"/>` + l('M132 138V156M166 138V156M200 138V156M234 138V156M268 138V156', 7))),
  move: s => ({ head: up(s.k * 8 + sin(s.t * 1.3) * 2) + rot(sin(s.t * 2.3) * s.w * 5, 200, 330), beard: `translate(0 ${s.v * 17}) ` + at(200, 240, 1 - s.v * .04, 1 + s.v * .06), hat: up(s.k * 10), brow: up(s.k * 11), body: at(200, 410, 1, 1 + s.k * .03) }) },

cat: { name: 'Void', what: 'Black cat', act: 'Pupils go huge, tail goes wild', pitch: 200,
  colours: [['#453a63', '#ffd84d', '#f25f5c'], ['#f2994a', '#a8e6a1', '#3d6fb6'], ['#f4eee6', '#7cc6fe', '#e2578f'], ['#8a93a6', '#ffb86b', '#2fa39a']],
  draw: () => g('tail', l('M290 388C384 396 384 320 352 262', 44) + `<g class="nh">${l('M290 388C384 396 384 320 352 262', 29, 'var(--a)')}</g>`) +
    g('body', p('M96 410C70 340 96 280 136 262H264C304 280 330 340 304 410Z', 'var(--a)') + l('M160 372V408M240 372V408', 7) + p('M276 300C300 330 306 370 298 406H270C286 372 286 334 276 300Z', INK, n + ' opacity=".2"')) +
    g('head', g('ears', both(p('M88 196L78 84Q80 70 94 78L176 132Z', 'var(--a)') + p('M102 148L98 104L136 130Z', '#ffa3a8', n))) +
      p('M200 122C284 122 326 164 326 214C326 270 268 296 200 296C132 296 74 270 74 214C74 164 116 122 200 122Z', 'var(--a)') + l('M184 136V154M200 134V160M216 136V154', 7) +
      eyes(both(e(144, 206, 29, 31, 'var(--b)') + g('pup', e(146, 206, 9, 23, INK, n)) + e(135, 193, 6, 7, '#fff', n)), [[144, 206, 24], [256, 206, 24]]) +
      e(200, 248, 34, 25, '#fff', n + ' opacity=".94"') + p('M189 230Q200 225 211 230Q208 241 200 243Q192 241 189 230Z', '#ff7b8a', 'stroke-width="5"') + mouth(200, 255, .66) +
      `<g class="nh">${both(l('M106 240L46 230M106 254L50 264', 5))}</g>`) +
    g('bell', p('M130 284Q200 322 270 284L268 304Q200 340 132 304Z', 'var(--c)') + e(200, 326, 17, 17, '#ffd84d') + l('M200 328V338', 6)),
  move: s => ({ head: up(s.k * 10) + rot(sin(s.t * 2.2) * (1 + s.w * 6), 200, 290), ears: at(200, 180, 1 + s.k * .03, 1 + s.k * .08), tail: rot(sin(s.t * (1.4 + s.w * 6)) * (5 + s.w * 12), 290, 388), pup: null, bell: rot(sin(s.t * 9) * s.v * 5, 200, 290), body: at(200, 410, 1 + s.k * .03, 1 - s.k * .03 + sin(s.t * 1.6) * .008) }),
  tick: (q, s) => q('pup').forEach(x => x.setAttribute('transform', at(146, 206, 1 + s.w * 1.1, 1))) },

kiwi: { name: 'Fuzz', what: 'Kiwi', act: 'Seeds spin when it talks', pitch: 170,
  colours: [['#9a6a42', '#86cc4a', '#f4f8d4'], ['#b98a4e', '#ffd04a', '#fff7d6'], ['#8a5a3c', '#a5d65a', '#ffa3ac'], ['#6d5b93', '#7ccbd6', '#f0f8ff']],
  draw: () => { const ring = (n, f) => Array.from({ length: n }, (_, i) => f(i * 360 / n)).join('');
    return both(p('M150 366L146 394C124 394 112 402 114 410H176C180 400 178 388 178 366Z', 'var(--a)')) +
    g('all',
      g('armL', l('M62 250C34 262 22 288 30 314', 20) + `<g class="nh">${l('M62 250C34 262 22 288 30 314', 8, 'var(--a)')}</g>`) +
      g('armR', l('M338 250C366 262 378 288 370 314', 20) + `<g class="nh">${l('M338 250C366 262 378 288 370 314', 8, 'var(--a)')}</g>`) +
      g('tuft', l('M200 82C198 62 190 50 178 42M202 82C204 60 212 46 226 40M200 82C201 64 202 52 201 34', 8)) +
      e(200, 230, 154, 150, 'var(--a)') +
      `<g class="nh">${ring(26, d => `<path class="l" d="M200 88l5 -14" fill="none" stroke="${INK}" stroke-width="6" transform="${rot(d + 7, 200, 230)}"/>`)}</g>` +
      e(200, 230, 132, 128, 'var(--b)', 'stroke-width="6"') +
      g('seeds', ring(16, d => `<g transform="${rot(d, 200, 230)}">` + e(200, 138, 11, 34, '#fff', n + ' opacity=".28"') + `</g>`) +
        ring(16, d => `<g transform="${rot(d + 11.25, 200, 230)}">` + e(200, 128, 5.5, 10, INK, n) + `</g>`)) +
      e(200, 232, 90, 78, 'var(--c)', n) +
      eyes(both(e(162, 212, 13, 17, INK, n) + e(157, 205, 5, 6, '#fff', n)), [[162, 212, 14], [238, 212, 14]]) + blush(136, 240, 128) + mouth(200, 250, .82) +
      l('M88 176C98 150 114 132 134 120', 7, '#fff', 'opacity=".75"')); },
  move: s => ({ all: up(s.k * 20 + sin(s.t * 1.7) * 2) + rot(sin(s.t * 5) * s.w * 5, 200, 380), seeds: rot(s.t * 7 + s.k * 26, 200, 230), tuft: rot(sin(s.t * 4) * (3 + s.w * 9), 200, 82),
    armL: rot(s.w * 46 + sin(s.t * 9) * s.v * 16, 66, 250), armR: rot(-s.w * 46 + sin(s.t * 9 + 1) * s.v * 16, 334, 250) }) }
};

const css = '.dh *{fill:#fff!important;stroke:#fff!important;stroke-width:28px!important;opacity:1!important}.dh .l{fill:none!important}.dh .l[stroke-width="44"]{stroke-width:62px!important}.dh .l[stroke-width="20"],.dh .l[stroke-width="19"],.dh .l[stroke-width="17"]{stroke-width:38px!important}.dh .nh,.dh.nh{display:none}';
const svg = (id, colour = 0, edge = true) => {
  const c = cast[id], [a, b, d] = c.colours[colour % c.colours.length];
  let back = ''; if (edge) { halo = true; back = `<g class="dh">${c.draw()}</g>`; halo = false; }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-14 -14 428 436" style="clip-path:inset(-20% -20% 0 -20%);--a:${a};--b:${b};--c:${d}" stroke="${INK}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"><style>${css}</style>${back}<g>${c.draw()}</g>${c.sleeps === false ? '' : zs()}</svg>`;
};

/* ---- asleep while muted. Three z's drift up beside the head, one after the other ---- */
const zs = () => [0, 1, 2].map(i => `<g data-m="z${i}" opacity="0">${l('M-10 -10H10L-10 10H10', 17)}${l('M-10 -10H10L-10 10H10', 7, '#fff')}</g>`).join('');
const zAt = (i, t) => { const k = (t * .22 + i / 3) % 1; return { place: `translate(${326 + k * 44 + sin(k * 8) * 5} ${128 - k * 112}) rotate(${sin(k * 8) * 9 - 6}) scale(${.55 + k * .75})`, fade: Math.min(1, k * 6, (1 - k) * 3) }; };

const live = new Set(), calm = matchMedia('(prefers-reduced-motion: reduce)');
const rnd = (a, b) => a + Math.random() * (b - a);
function make(el, id, { colour = 0 } = {}) {
  const s = { t: rnd(0, 9), v: 0, k: 0, w: 0, z: 0 }, c = cast[id];
  let root, parts, vel = 0, target = 0, shape = 'rest', shown, shut, muted = false, dozing = false, blinkAt = rnd(1, 5), until = 0, next = 0, heard = 0, idx = 0;
  const q = m => parts[m] || [];
  const a = {
    id, el, on: null,
    paint(i) { idx = i; el.innerHTML = svg(id, i); root = el.firstChild; parts = {}; root.querySelectorAll('[data-m]').forEach(x => (parts[x.dataset.m] ||= []).push(x)); shown = shut = null; a.frame(0, performance.now()); },
    get colour() { return idx; },
    get talking() { return performance.now() < until || target > .05; },
    hear(level, m) { if (muted) level = 0; heard = performance.now(); if (level > target + .12) vel += level * 5; target = level; shape = m || (level < .06 ? 'rest' : level < .3 ? 'eh' : level < .6 ? 'oh' : 'ah'); },
    say(ms) { if (!muted) { until = performance.now() + ms; next = 0; } },
    hush() { until = 0; target = 0; shape = 'rest'; },
    mute(x) { muted = x; if (x) a.hush(); },
    get muted() { return muted; },
    pose(m, k = .5) { shape = m; target = k; heard = Infinity; },
    frame(dt, now) {
      if (now < until) {
        if (now >= next) {                                   // one pretend syllable at a time
          const gap = Math.random() < .14, len = gap ? rnd(90, 220) : rnd(85, 170);
          if (gap) { target = 0; shape = Math.random() < .5 ? 'mm' : 'rest'; }
          else { shape = shape != 'mm' && Math.random() < .16 ? 'mm' : ['ah', 'eh', 'oh', 'ee', 'eh', 'ah'][Math.random() * 6 | 0]; target = shape == 'mm' ? .2 : rnd(.45, 1); vel += target * 4.5; a.on && shape != 'mm' && a.on(shape, target, len / 1000); }
          next = now + len; }
        heard = now;
      } else if (now - heard > 180 && target) { target = 0; shape = 'rest'; }
      s.t += dt; s.v += (target - s.v) * Math.min(1, dt * 22); s.w += (target - s.w) * Math.min(1, dt * (target > s.w ? 5 : 1.8));
      vel += (-190 * (s.k - s.v * .35) - 15 * vel) * dt; s.k = Math.max(-.25, Math.min(1.1, s.k + vel * dt));
      s.z += ((muted && c.sleeps !== false ? 1 : 0) - s.z) * Math.min(1, dt * 3); if (!muted && s.z < .01) s.z = 0;
      blinkAt -= dt; if (blinkAt < -.12) blinkAt = rnd(1.6, 5.5);
      const z = muted || blinkAt < 0;
      if (z !== shut) { shut = z; root.querySelectorAll('[data-eye]').forEach(x => x.setAttribute('display', (x.dataset.eye == 'shut') == z ? 'inline' : 'none')); }
      const look = muted && c.sleeps !== false ? c.asleep ?? 'mm' : shape;   // nobody smiles in their sleep
      if (look !== shown) { shown = look; root.querySelectorAll('[data-mouth]').forEach(x => x.setAttribute('display', x.dataset.mouth == look ? 'inline' : 'none')); }
      const still = calm.matches ? { t: 0, v: s.v, k: 0, w: 0, z: s.z } : s, mv = c.move(still);
      for (const m in mv) if (mv[m]) q(m).forEach(x => x.setAttribute('transform', mv[m]));
      if (s.z || dozing) for (let i = 0; i < 3; i++) { const z = zAt(i, still.t); q('z' + i).forEach(x => { x.setAttribute('transform', z.place); x.setAttribute('opacity', (z.fade * s.z).toFixed(3)); }); }
      dozing = s.z > 0;
      c.tick && c.tick(q, still);
    },
    remove() { live.delete(a); el.innerHTML = ''; }
  };
  a.paint(colour); live.add(a); return a;
}
let last = performance.now();
requestAnimationFrame(function loop(now) { const dt = Math.min(.04, Math.max(0, (now - last) / 1000)); last = now; live.forEach(a => a.frame(dt, now)); requestAnimationFrame(loop); });
window.Doods = { cast, mouths: names, make, svg, mouthShapes: shapes, mouth, drawingEdge: () => halo };  // the last two are for custom.js
})();
