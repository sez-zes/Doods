/* Ready-made characters built from layered pictures, in the same cast as the doodles.
   Pictures live in web/characters/<id>/ and are cropped to what they show. `at` says where each one
   belongs on the 1000 x 1000 sheet it was drawn on: x, y, width, height. */
(() => {
const { sin, max, min } = Math;
const turn = (angle, x, y) => `rotate(${angle} ${x} ${y})`;

/** Follows the head's bounce a moment later. Its own state sits on s, so every avatar has its own hat. */
function lag(s) {
  const dt = min(0.04, max(0, s.t - (s.hatT ?? s.t)));
  s.hatT = s.t; s.hat ??= 0; s.hatSpeed ??= 0;
  s.hatSpeed += (-260 * (s.hat - s.k) - 13 * s.hatSpeed) * dt;
  return (s.hat += s.hatSpeed * dt);
}

Doods.hatLag = lag; // also for parts.js

const characters = {
  monkey: {
    name: 'Strawhat', what: 'Monkey', act: 'The hat lands a moment after the head', pitch: 160,
    place: 'translate(-18.7 4) scale(.44)',
    at: { rest: [104, 261, 792, 584], mm: [104, 261, 792, 584], ee: [104, 261, 792, 590], eh: [104, 261, 792, 588], ah: [104, 261, 792, 657], oh: [104, 261, 792, 637],
      sleep: [104, 261, 792, 584], blink: [237, 397, 466, 252], hat: [26, 94, 942, 425], earL: [59, 419, 237, 261], earR: [703, 419, 239, 258] },
    // The shut eyes are a patch over the face. It doesn't fit the two widest mouths, so there it waits.
    noBlink: ['ah', 'oh'],
    layers: (picture, head) => `<g data-m="earL">${picture('earL')}</g><g data-m="earR">${picture('earR')}</g>${head}<g data-m="hat">${picture('hat')}</g>`,
    move: (s) => {
      const hat = lag(s), ear = sin(s.t * 11) * s.v * 5 + hat * 5;
      return {
        all: `translate(0 ${-s.k * 40 + sin(s.t * 1.7) * 5}) ${turn(sin(s.t * 2.3) * (0.8 + s.v * 3), 500, 840)} ` +
          `translate(500 840) scale(${1 + s.k * 0.03} ${1 - s.k * 0.035}) translate(-500 -840)`,
        hat: `translate(0 ${-max(-0.05, hat) * 32}) ${turn((hat - s.k) * 7, 500, 480)}`,
        earL: turn(ear, 200, 570), earR: turn(-ear, 800, 570),
      };
    },
  },
};

/* Friends: each one is a finished picture that always stays as it was drawn. The mouths and the shut
   eyes are small patches on top. `place` makes all the heads about the same size. */
const friends = {
  zubeen: { name: 'Zubeen', what: 'Curtains and a ciggy', act: 'Sways while it talks', pitch: 120, motion: 'sway',
    place: 'translate(-15.5 23.3) scale(0.4280)',
    at: {rest: [89, 86, 828, 820], mm: [428, 762, 217, 70], ee: [428, 753, 217, 79], eh: [428, 754, 217, 78], ah: [428, 754, 217, 96], oh: [428, 742, 217, 90], blink: [251, 577, 494, 154]} },
  sez: { name: 'Sez', what: 'Straw hat monkey', act: 'Hops with every word', pitch: 150, motion: 'bounce',
    place: 'translate(-13.8 32.5) scale(0.4280)',
    at: {rest: [47, 116, 905, 768], mm: [415, 731, 169, 73], ee: [415, 731, 169, 79], eh: [415, 731, 169, 79], ah: [415, 731, 169, 113], oh: [415, 723, 169, 97], blink: [302, 542, 396, 171]} },
  pinaki: { name: 'Pinaki', what: 'Jester hat', act: 'Floats about', pitch: 140, motion: 'float',
    place: 'translate(-59.2 -38.5) scale(0.5136)',
    at: {rest: [115, 69, 780, 807], mm: [430, 765, 94, 29], ee: [422, 761, 110, 49], eh: [431, 761, 92, 49], ah: [428, 761, 98, 72], oh: [440, 752, 77, 65], blink: [307, 645, 340, 92]} },
  ishaan: { name: 'Ishaan', what: 'Curls and beard', act: 'Squashes with every word', pitch: 115, motion: 'squash',
    place: 'translate(-56.8 -34.4) scale(0.5136)',
    at: {rest: [215, 249, 571, 618], mm: [405, 712, 194, 73], ee: [405, 712, 194, 75], eh: [405, 712, 194, 74], ah: [405, 712, 194, 81], oh: [405, 712, 194, 73], blink: [314, 543, 372, 132]} },
  garia: { name: 'Garia', what: 'Green hair, headset', act: 'Hops with every word', pitch: 130, motion: 'bounce',
    place: 'translate(-11.6 20.6) scale(0.4280)',
    at: {rest: [67, 132, 855, 780], mm: [413, 716, 167, 60], ee: [413, 716, 167, 73], eh: [413, 716, 167, 73], ah: [413, 716, 167, 104], oh: [413, 711, 167, 87], blink: [255, 519, 480, 159]} },
  arshita: { name: 'Arshita', what: 'Cat beanie', act: 'Sways while it talks', pitch: 230, motion: 'sway',
    place: 'translate(-14.0 9.7) scale(0.4280)',
    at: {rest: [30, 61, 940, 877], mm: [453, 739, 96, 41], ee: [445, 739, 112, 52], eh: [454, 739, 94, 52], ah: [451, 739, 99, 74], oh: [456, 731, 88, 67], blink: [255, 562, 489, 163]} },
  aayushmaan: { name: 'Aayushmaan', what: 'Orange headphones', act: 'Squashes with every word', pitch: 135, motion: 'squash',
    place: 'translate(-11.4 42.8) scale(0.4280)',
    at: {rest: [89, 112, 811, 748], mm: [448, 731, 119, 63], ee: [439, 721, 131, 78], eh: [448, 723, 119, 74], ah: [447, 723, 120, 100], oh: [448, 725, 119, 78], blink: [243, 570, 510, 179]} },
};

const pieces = (id, at) => {
  const url = (part) => `/characters/${id}/${part}.webp`;
  return {
    picture: (part) => { const [x, y, w, h] = at[part]; return `<image href="${url(part)}" x="${x}" y="${y}" width="${w}" height="${h}"/>`; },
    // Load every picture up front, so the first word doesn't flash an empty face.
    ready: Object.keys(at).map((part) => { const i = new Image(); i.src = url(part); i.decode().catch(() => {}); return i; }),
  };
};

for (const [id, c] of Object.entries(characters)) {
  const { picture, ready } = pieces(id, c.at);
  const head = Doods.mouths.map((m) => `<g data-mouth="${m}"${m === 'rest' ? '' : ' display="none"'}>${picture(m)}` +
    (c.noBlink.includes(m) ? '' : `<g data-eye="shut" display="none">${picture('blink')}</g>`) + '</g>').join('') + `<g data-mouth="sleep" display="none">${picture('sleep')}</g>`;
  Doods.cast[id] = {
    name: c.name, what: c.what, act: c.act, pitch: c.pitch, asleep: 'sleep', colours: [['none', 'none', 'none']], move: c.move,
    draw: () => (Doods.drawingEdge() ? '' : `<g transform="${c.place}"><g data-m="all">${c.layers(picture, head)}</g></g>`),
    ready,
  };
}

for (const [id, c] of Object.entries(friends)) {
  const { picture, ready } = pieces(id, c.at);
  const face = picture('rest') + Doods.mouths.map((m) => `<g data-mouth="${m}"${m === 'rest' ? '' : ' display="none"'}>${m === 'rest' ? '' : picture(m)}</g>`).join('') +
    `<g data-eye="shut" display="none">${picture('blink')}</g>`;
  Doods.cast[id] = {
    name: c.name, what: c.what, act: c.act, pitch: c.pitch, colours: [['none', 'none', 'none']], ready,
    draw: () => (Doods.drawingEdge() ? '' : `<g data-m="all"><g transform="${c.place}">${face}</g></g>`),
    move: (s) => ({ all: Doods.motions[c.motion](s) }), // from custom.js
  };
}
})();
