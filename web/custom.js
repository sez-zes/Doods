/* Adds avatars people made themselves to the same cast as the default ones. */
(() => {
const W = 400, H = 410; // the space every avatar is drawn in, standing on the bottom edge
const { sin, abs } = Math;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const squeeze = (sx, sy) => `translate(${W / 2} ${H}) scale(${sx} ${sy}) translate(${-W / 2} ${-H})`;
const motions = {
  bounce: (s) => `translate(0 ${-abs(s.k) * 28 - s.w * 6}) ` + squeeze(1, 1 + sin(s.t * 1.8) * 0.006),
  squash: (s) => squeeze(1 + s.k * 0.09, 1 - s.k * 0.11 + sin(s.t * 1.8) * 0.008),
  sway: (s) => `rotate(${sin(s.t * 1.4) * 1.2 + sin(s.t * 5.5) * s.w * 7} ${W / 2} ${H})`,
  shake: (s) => `translate(${sin(s.t * 42) * s.w * s.w * 9} ${-s.k * 10})`,
  float: (s) => `translate(0 ${-14 - sin(s.t * 1.7) * 9 - s.k * 16})`,
};
// Which picture stands in when a mouth picture is missing.
const instead = { rest: [], mm: [], eh: ['ah', 'ee', 'oh'], ah: ['eh', 'oh', 'ee'], oh: ['ah', 'eh', 'ee'], ee: ['eh', 'ah', 'oh'] };

/** Where the cropped picture lands inside the avatar space. */
const fit = (d) => {
  const k = Math.min(W / d.crop.w, H / d.crop.h), w = d.crop.w * k, h = d.crop.h * k;
  return { k, w, h, x: (W - w) / 2, y: H - h };
};
const mouthPlace = (d) => { const f = fit(d); return `translate(${f.x + d.mouth.x * f.w} ${f.y + d.mouth.y * f.h}) rotate(${d.mouth.tilt}) scale(${d.mouth.size})`; };

/** d: a saved avatar, made from pictures or from a recipe of parts. url(slot) gives the address of one of its pictures. */
function define(d, url = (slot) => `/custom/${d.id}/${slot}.png?v=${d.rev}`) {
  if (d.recipe) {
    Doods.cast[d.id] = { name: d.name, what: 'Yours', custom: true, rev: d.rev, ...Doods.lookEntry(d.recipe, d) };
    return;
  }
  const f = fit(d), have = new Set(d.pictures);
  const picture = (slot) => `<image href="${esc(url(slot))}" x="${f.x - d.crop.x * f.k}" y="${f.y - d.crop.y * f.k}" width="${d.width * f.k}" height="${d.height * f.k}" preserveAspectRatio="none"/>`;
  const drawing = () => {
    const eyes = (open) => have.has('blink') ? `<g data-eye="open">${open}</g><g data-eye="shut" display="none">${picture('blink')}</g>` : open;
    if (d.mouth) return eyes(picture('rest')) + `<g data-place transform="${mouthPlace(d)}">` +
      `<ellipse data-cover rx="48" ry="38" cy="6" stroke="none" fill="${esc(d.mouth.cover ?? 'none')}"/>${Doods.mouth(0, 0)}</g>`;
    return eyes(Doods.mouths.map((m) => `<g data-mouth="${m}"${m === 'rest' ? '' : ' display="none"'}>${picture([m, ...instead[m]].find((x) => have.has(x)) ?? 'rest')}</g>`).join(''));
  };
  Doods.cast[d.id] = {
    name: d.name, what: 'Yours', custom: true, rev: d.rev, sleeps: false, colours: [['none', 'none', 'none']],
    draw: () => (Doods.drawingEdge() ? '' : `<g data-m="all">${drawing()}</g>`),
    move: (s) => ({ all: motions[d.motion](s) }),
    // Load every picture up front, so the first word doesn't flash an empty face.
    ready: d.pictures.map((slot) => { const i = new Image(); i.src = url(slot); i.decode().catch(() => {}); return i; }),
  };
}

function useCustom(list) {
  const ids = new Set(list.map((d) => d.id));
  for (const id of Object.keys(Doods.cast)) if (id.startsWith('my-') && !ids.has(id)) delete Doods.cast[id];
  for (const d of list) if (Doods.cast[d.id]?.rev !== d.rev) define(d);
}
const lookOf = (p) => `${p.avatar} ${p.colour} ${Doods.cast[p.avatar]?.rev ?? ''}`;
Object.assign(Doods, { motions, define, useCustom, lookOf, fit, mouthPlace });
})();
