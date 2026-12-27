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

for (const [id, c] of Object.entries(characters)) {
  const url = (part) => `/characters/${id}/${part}.webp`;
  const picture = (part) => { const [x, y, w, h] = c.at[part]; return `<image href="${url(part)}" x="${x}" y="${y}" width="${w}" height="${h}"/>`; };
  const head = Doods.mouths.map((m) => `<g data-mouth="${m}"${m === 'rest' ? '' : ' display="none"'}>${picture(m)}` +
    (c.noBlink.includes(m) ? '' : `<g data-eye="shut" display="none">${picture('blink')}</g>`) + '</g>').join('') + `<g data-mouth="sleep" display="none">${picture('sleep')}</g>`;
  Doods.cast[id] = {
    name: c.name, what: c.what, act: c.act, pitch: c.pitch, asleep: 'sleep', colours: [['none', 'none', 'none']], move: c.move,
    draw: () => (Doods.drawingEdge() ? '' : `<g transform="${c.place}"><g data-m="all">${c.layers(picture, head)}</g></g>`),
    // Load every picture up front, so the first word doesn't flash an empty face.
    ready: Object.keys(c.at).map((part) => { const i = new Image(); i.src = url(part); i.decode().catch(() => {}); return i; }),
  };
}
})();
