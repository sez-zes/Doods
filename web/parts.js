/* Mix-and-match characters. A look is a small recipe: a style, one option per slot and a few colours.
   Both styles share the same layers, in the same places on an 800 x 800 sheet:
     '3d'      web/parts/<layer>.webp, rendered with open colours and coloured in here (see tint)
     'doodle'  the drawings in doodle-parts.js */
(() => {
const { sin, max, min, round } = Math;
const SHEET = 800, FLOOR = 412;
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, k) => '#' + hex(a).map((v, i) => round(v + (hex(b)[i] - v) * k).toString(16).padStart(2, '0')).join('');

/* ---- what can be picked. `colour` is what an option starts with until the person picks their own ---- */
const slots = {
  face: { name: 'Face', colour: 'skin', options: { round: 'Round', square: 'Square', pointy: 'Pointy', chubby: 'Chubby' } },
  ears: { name: 'Ears', colour: 'skin', options: { person: 'Person', pointy: 'Elf', cat: 'Cat', bear: 'Bear', bunny: 'Bunny', none: 'None' } },
  eyes: { name: 'Eyes', colour: 'eyes', options: { big: 'Shiny', wide: 'Wide', almond: 'Almond', thin: 'Thin', happy: 'Happy', sleepy: 'Sleepy', fierce: 'Fierce', dot: 'Dots' } },
  eyewear: { name: 'Eyewear', colour: 'eyewear', options: { none: 'None', slim: 'Slim glasses', square: 'Square glasses', round: 'Round glasses', shades: 'Shades', hearts: 'Hearts', goggles: 'Goggles', patch: 'Eye patch' } },
  nose: { name: 'Nose', options: { button: 'Button', snout: 'Snout', clown: 'Clown', none: 'None' } },
  lips: { name: 'Lips', colour: 'lips', options: { smile: 'Smile', soft: 'Soft smile', smirk: 'Smirk', teeth: 'Toothy smile', cheer: 'Happy smile', grin: 'Big grin', full: 'Lipstick', tinted: 'Lipstick smile', fangs: 'Fangs', buck: 'Buck teeth' } },
  hair: { name: 'Hair', colour: 'hair', options: { none: 'None', mushroom: 'Mushroom fade', broccoli: 'Broccoli', curtains: 'Curtains', shortcurtains: 'Short curtains', spiky: 'Spiky', swoop: 'Quiff', curly: 'Curly', mohawk: 'Mohawk', pixie: 'Pixie', bob: 'Bob', afro: 'Afro',
    waves: 'Long waves', sidecurls: 'Side-swept curls', fringe: 'Long with fringe', long: 'Long', halfup: 'Half up',
    ponytail: 'High ponytail', topbun: 'Top bun', buns: 'Two buns', gajra: 'Low bun with gajra', sidebraid: 'Side braid' },
    headings: { none: 'Short', waves: 'Long', ponytail: 'Tied up' } },
  beard: { name: 'Beard', colour: 'hair', options: { none: 'None', stubble: 'Stubble', lightstache: 'Light moustache', lightbeard: 'Light beard', moustache: 'Pointy moustache', goatee: 'Goatee', tuft: 'Chin tuft', full: 'Full beard' } },
  hat: { name: 'Headgear', colour: 'hat', options: { none: 'None', cap: 'Cap', beanie: 'Beanie', headphones: 'Headset', retro: 'Retro headphones', crown: 'Crown', straw: 'Straw hat', wizard: 'Wizard hat', horns: 'Horns',
    patiala: 'Patiala Shahi', morni: 'Morni', wattan: 'Wattan Wali', amritsari: 'Amritsar Shahi', ukstyle: 'UK style', groom: 'Groom\'s pagg', printed: 'Printed pagg', parna: 'Parna', turla: 'Bhangra turla', dumalla: 'Dumalla',
    safa: 'Rajasthani safa', pheta: 'Marathi pheta', mysore: 'Mysore peta', afghan: 'Afghan lungee', tuareg: 'Tuareg tagelmust', ottoman: 'Ottoman kavuk', gele: 'Yoruba gele' },
    // a heading goes above each of these options
    headings: { none: 'Hats', patiala: 'Punjabi turbans', safa: 'Turbans and wraps from elsewhere' } },
  extras: { name: 'Accessories', many: true, options: { lashes: 'Lashes', bindi: 'Bindi', jhumka: 'Jhumkas', bow: 'Bow', flower: 'Flower', earrings: 'Earrings', piercing: 'Ear piercing', nosering: 'Nose ring', cigarette: 'Ciggy', grills: 'Grills', plaster: 'Plaster', freckles: 'Freckles', blush: 'Blush', scar: 'Scar' } },
};
const swatches = {
  skin: ['#ffe0c7', '#f3c4a0', '#e0a070', '#b97a4e', '#8a5534', '#5c3823', '#7cc55b', '#6fb7e8', '#b08be0', '#f28fb0', '#a9a4b8', '#f2994a'],
  hair: ['#1c1820', '#4a2a1c', '#8a4f2a', '#d9a441', '#f4e3b0', '#c1432f', '#9a9aa8', '#ef6fa8', '#7c4dbd', '#2f8fd0', '#2fa37a', '#ffffff'],
  eyes: ['#16121f', '#5a3420', '#2f7fd0', '#2f9a55', '#8a4fd0', '#d23c3c', '#e8a020', '#6a7080'],
  lips: ['#d6365a', '#a3203c', '#f0708c', '#c46a4a', '#7a2f6a', '#1f1a28', '#2f7fd0', '#ff8a3c'],
  hat: ['#d8202c', '#2f6fd0', '#1f9e8f', '#ffc83d', '#6a4bc0', '#ef6fa8', '#26222e', '#f4efe6', '#ff8a1f', '#8f1d3c', '#1c2f6e', '#2f7d3f'],
  eyewear: ['#26222e', '#d8202c', '#2f6fd0', '#1f9e8f', '#ffc83d', '#ef6fa8', '#8a4f2a', '#f4efe6'],
};
swatches.hairb = ['#f0476a', '#d8202c', '#2f6fd0', '#1f9e8f', '#ffc83d', '#6a4bc0', '#ff8a1f', '#26222e', '#ffffff', '#8f1d3c'];
swatches.hatb = swatches.hatc = [...swatches.hat, '#ffffff', '#e8b32e'];
const own = { // [main, second, third] for things that come in their own colours
  hat: { cap: ['#d8202c', '#ffd84d', '#ffffff'], beanie: ['#2f8f86', '#ffc83d', '#ffffff'], straw: ['#f3cf6e', '#d8202c', '#ffffff'], wizard: ['#5b45b0', '#ffd84d', '#ffffff'],
    crown: ['#ffc52e', '#d8202c', '#2f7fe0'], headphones: ['#e0364a', '#5ff0d8', '#ffffff'], retro: ['#ff7a1a', '#ffffff', '#ffffff'], horns: ['#d8202c', '#5a1622', '#ffffff'],
    patiala: ['#8f1d3c', '#ffb52e', '#ffffff'], morni: ['#12807c', '#ff7eb0', '#ffffff'], wattan: ['#f0e8d6', '#8f1d3c', '#ffffff'], turla: ['#ff8a1f', '#ffe07a', '#ffffff'], dumalla: ['#1f3f9e', '#ffffff', '#ffffff'],
    amritsari: ['#1c2f6e', '#ff8a1f', '#ffffff'], ukstyle: ['#26222e', '#d8202c', '#ffffff'], groom: ['#e8487c', '#ffc83d', '#1f9e6f'], printed: ['#12807c', '#ffd45a', '#ff6f91'], parna: ['#e9e2d0', '#c4202e', '#ffffff'],
    safa: ['#e8322f', '#ffb81f', '#e0408a'], pheta: ['#ff7a14', '#ffd45a', '#ffffff'], mysore: ['#f6efdf', '#e8b32e', '#c2183c'], afghan: ['#4a4d57', '#d9c39a', '#ffffff'], tuareg: ['#27449a', '#ffffff', '#ffffff'], ottoman: ['#f7f3ea', '#c4202e', '#1f9e6f'], gele: ['#8a2fa8', '#f2b632', '#ffffff'] },
  eyewear: { slim: ['#26222e', '#ffffff', '#ffffff'], square: ['#26222e', '#ffffff', '#ffffff'], round: ['#26222e', '#ffffff', '#ffffff'], shades: ['#26222e', '#ffffff', '#ffffff'], hearts: ['#ff5c8a', '#ffffff', '#e0205c'], goggles: ['#26222e', '#ff9f43', '#ffffff'], patch: ['#26222e', '#ffffff', '#ffffff'] },
  extras: { bindi: '#c4182e', jhumka: '#ffc52e', earrings: '#ffc52e', piercing: '#e4e8ee', nosering: '#e4e8ee', grills: '#ffc02e', plaster: '#fff3df', freckles: null, blush: '#ff6f86', scar: null },
};
/** What each colour of a hat is for, as the creator calls it. */
const PAGG_COLOURS = ['Turban', 'Under-cloth'], hatColours = {
  cap: ['Cap', 'Brim', 'Badge'], beanie: ['Beanie', 'Band'], headphones: ['Headset', 'Lights'], retro: ['Pads'], crown: ['Crown', 'Middle jewel', 'Side jewels'], straw: ['Hat', 'Ribbon'], wizard: ['Hat', 'Band and stars'], horns: ['Horns', 'Base'],
  patiala: PAGG_COLOURS, morni: PAGG_COLOURS, wattan: PAGG_COLOURS, amritsari: PAGG_COLOURS, ukstyle: PAGG_COLOURS, groom: ['Turban', 'Gold and under-cloth', 'Jewel'], printed: ['Turban', 'Stripes', 'More stripes'],
  parna: ['Cloth', 'Checks'], turla: ['Turban', 'Edges and under-cloth'], dumalla: ['Turban'],
  safa: ['Cloth', 'Second colour', 'Third colour'], pheta: ['Turban', 'Borders'], mysore: ['Silk', 'Gold lace', 'Jewel'], afghan: ['Turban', 'Cap'], tuareg: ['Cloth'], ottoman: ['Turban', 'Cap', 'Jewel'], gele: ['Cloth', 'Edges'],
};
const plain = { skin: '#f3c4a0', hair: '#4a2a1c', hairb: '#f0476a', eyes: '#16121f', lips: '#d6365a' };
/** The colour a slot shows now: the picked one, or the one the option comes with. */
const colourOf = (r, key) => r.colours[key] ?? { hatb: own.hat[r.hat]?.[1], hatc: own.hat[r.hat]?.[2] }[key] ?? plain[key] ?? own[key]?.[r[key]]?.[0] ?? '#26222e';

const start = { style: '3d', face: 'round', ears: 'person', eyes: 'big', eyewear: 'none', nose: 'button', lips: 'smile', hair: 'spiky', beard: 'none', hat: 'none', extras: [], colours: {} };
/** Fill gaps and drop anything this version doesn't know, so an old or edited recipe still shows. */
function tidy(r = {}) {
  const t = { ...start, style: r.style === 'doodle' ? 'doodle' : '3d', extras: (r.extras ?? []).filter((x) => x in slots.extras.options), colours: {} };
  for (const s in slots) if (s !== 'extras' && Object.hasOwn(slots[s].options, r[s])) t[s] = r[s];
  for (const k in swatches) if (/^#[0-9a-f]{6}$/i.test(r.colours?.[k])) t.colours[k] = r.colours[k].toLowerCase();
  return t;
}
/** Which hair and accessories use the second hair colour, for ties, bows and flowers. */
const TIED = ['ponytail', 'topbun', 'halfup', 'buns', 'sidebraid'], usesTie = (r) => TIED.includes(r.hair) || r.extras.includes('bow') || r.extras.includes('flower');
const TURBANS = Object.keys(slots.hat.options).slice(Object.keys(slots.hat.options).indexOf('patiala'));
function random(style) {
  const pick = (a) => a[Math.random() * a.length | 0], r = { style, extras: [], colours: {} };
  for (const s in slots) if (s !== 'extras') r[s] = pick(Object.keys(slots[s].options));
  if (TURBANS.includes(r.hat) && Math.random() < 0.4) r.hat = pick(Object.keys(slots.hat.options).filter((x) => !TURBANS.includes(x)));
  // Dice alone cover every face in stuff, so leave some slots empty more often.
  for (const [s, k] of [['eyewear', 0.5], ['hat', 0.4], ['beard', 0.6]]) if (Math.random() < k) r[s] = 'none';
  for (const s of ['nose']) if (Math.random() < 0.6 || r[s] === 'none') r[s] = 'button';
  if (r.ears === 'none') r.ears = 'person';
  if (['cat', 'bear', 'bunny'].includes(r.ears) && Math.random() < 0.7) r.nose = 'snout';
  for (const x in slots.extras.options) if (Math.random() < 0.12) r.extras.push(x);
  if (TURBANS.includes(r.hat)) {
    // Turbans matter to people (for Sikhs they are an article of faith), so chance never pairs one with a joke or a ciggy.
    r.ears = 'person'; r.nose = 'button'; r.extras = r.extras.filter((x) => x !== 'cigarette');
  }
  for (const k of ['skin', 'hair', 'eyes', 'lips']) r.colours[k] = pick(swatches[k]);
  if (Math.random() < 0.6) r.colours.skin = pick(swatches.skin.slice(0, 6));
  if (Math.random() < 0.6) r.colours.eyes = swatches.eyes[0];
  if (Math.random() < 0.5) r.colours.hat = pick(swatches.hat);
  return tidy(r);
}

/* ---- the layers of a look, from back to front ---- */
const JAW = { rest: 0, mm: 0, ee: 1, eh: 1, ah: 2, oh: 2 }, DROP = [0, 7, 24];
const EAR_RINGS = { cat: [-24, -196], bear: [-26, -186], bunny: [-86, -300] }; // how far a piercing moves from a person's ear
/** How far the lower lip moves for each mouth, so something held in the mouth goes with it. */
const LIP = { smile: 0, soft: 2, smirk: -8, tinted: 8, teeth: 30, cheer: 54, grin: 34, full: 14, fangs: 0, buck: 0 }, HOLD = { mm: 9, ee: 36, eh: 26, ah: 66, oh: 34 };
const RESTING = ['soft', 'smirk', 'teeth', 'cheer']; // smiles that talk with the plain smile's mouths
const TOOTHY = ['teeth', 'cheer', 'grin', 'fangs', 'buck']; // these show teeth without talking
const mouthOf = (r, m) => (r.lips === 'tinted' && m !== 'rest' ? `full-${m}` : `${m !== 'rest' && RESTING.includes(r.lips) ? 'smile' : r.lips}-${m}`);
/** Grills need teeth to sit on, so putting them on a closed mouth opens it into a toothy smile. */
const withGrills = (r) => (TOOTHY.includes(r.lips) ? r : { ...r, lips: 'teeth' });
const GROWN = ['stubble', 'lightstache', 'lightbeard']; // short hair that is drawn onto the face itself
const BANDS = ['headphones', 'retro']; // these sit around the ears and don't bob like a hat
const TOP_EARS = ['cat', 'bear', 'bunny'];
const COVERS_EARS = ['patiala', 'morni', 'wattan', 'amritsari', 'ukstyle', 'groom', 'printed', 'turla'];
const HAIR_OVER_EARS = ['bob', 'waves', 'sidecurls', 'fringe', 'halfup', 'sidebraid'];
const HAT_LINE = { cap: 408, beanie: 432, straw: 436, wizard: 436, ...Object.fromEntries(TURBANS.map((t) => [t, 478])) }; // hair above this is inside the hat
function layers(r) {
  const jaw = (m) => (m === 'rest' && r.lips === 'cheer' ? 1 : JAW[m]), grills = r.extras.includes('grills') ? own.extras.grills : undefined;
  const c = (key) => colourOf(r, key), skin = c('skin'), hair = c('hair'), line = HAT_LINE[r.hat];
  const dark = mix(skin, '#4a1a10', 0.45), tie = c('hairb'), out = [];
  // Curls are wider than a hat, so under one only the curls at the sides are drawn.
  const curls = r.hair === 'curly' && line, style = curls ? 'curlhat' : r.hair, cut = curls ? undefined : line;
  const add = (name, colours, more) => { if (!name.endsWith('-none')) out.push({ name, colours, ...more }); };
  const ears = () => add(`ears-${r.ears}`, [skin, mix(skin, '#ff7f8f', 0.6)], { split: true, ears: true });
  const worn = (slot) => { const o = own[slot][r[slot]] ?? []; return slot === 'hat' ? [c('hat'), c('hatb'), c('hatc')] : [c(slot), o[1], o[2]]; };
  add(`hairback-${style}`, [hair, tie], { group: 'hairback', cut });
  const covered = COVERS_EARS.includes(r.hat) || (HAIR_OVER_EARS.includes(r.hair) && !TURBANS.includes(r.hat));
  if (!TOP_EARS.includes(r.ears) && !(r.ears === 'person' && covered)) ears();
  out.push({ colours: [skin], mouths: (m) => `face-${r.face}-${jaw(m)}`, face: true });
  out.push({ shadow: true });
  add(`hairside-${r.hair}`, [hair, skin], { cut });
  for (const x of ['plaster', 'freckles', 'blush', 'scar']) if (r.extras.includes(x)) add(`extra-${x}`, [own.extras[x] ?? dark]);
  add(`nose-${r.nose}`, [r.nose === 'snout' ? mix(skin, '#ffffff', 0.55) : r.nose === 'clown' ? '#e8243c' : mix(skin, '#ff6a5a', 0.14)]);
  if (r.extras.includes('nosering')) add('extra-nosering', [own.extras.nosering], { inner: true });
  if (GROWN.includes(r.beard)) out.push({ colours: [hair], mouths: (m) => `${r.beard}-${r.face}-${jaw(m)}`, inner: true });
  else add(`beard-${r.beard}`, [hair], { drop: r.beard !== 'moustache', shade: r.beard === 'moustache' });
  // The doodle draws its teeth in the colour of the grills; the 3D look lays metal teeth on top.
  out.push({ colours: [skin, c('lips'), '#ef5f6b', ...(r.style === 'doodle' && grills ? [grills] : [])], mouths: (m) => `lips-${mouthOf(r, m)}`, inner: true });
  if (grills && r.style === '3d') out.push({ colours: [grills], mouths: (m) => `grill-${mouthOf(r, m)}`, inner: true });
  if (r.extras.includes('cigarette')) add('extra-cigarette', ['#e08a3c', '#ffc52e', '#ff5a1f'], { hold: true });
  if (r.extras.includes('bindi')) add('extra-bindi', [own.extras.bindi], { inner: true });
  if (r.extras.includes('lashes')) { add('extra-lashes', [], { eye: 'open', inner: true }); add('extra-lashesshut', [], { eye: 'shut', inner: true }); }
  add(`eyes-${r.eyes}`, [c('eyes')], { eye: 'open', inner: true });
  add('eyes-shut', [c('eyes')], { eye: 'shut', inner: true });
  add(r.eyes === 'fierce' ? 'brow-fierce' : 'brow-soft', [hair], { group: 'brow', inner: true });
  if (!TURBANS.includes(r.hat)) add(`hair-${style}`, [hair, tie], { cut, shade: true }); // a turban holds all the hair at the front
  if (TOP_EARS.includes(r.ears) && !line) ears();
  const bare = r.hat === 'none' || BANDS.includes(r.hat); // a hat leaves no room for these
  if (bare) for (const x of ['bow', 'flower']) if (r.extras.includes(x)) add(`extra-${x}`, [tie, '#ffd84d']);
  if (r.extras.includes('jhumka') && r.ears !== 'none') add('extra-jhumka', [own.extras.jhumka, '#ffffff', '#d8202c'], { group: 'earrings' });
  if (r.extras.includes('piercing') && r.ears !== 'none') add('extra-piercing', [own.extras.piercing], { group: 'earrings', shift: EAR_RINGS[r.ears] });
  if (r.extras.includes('earrings')) add('extra-earrings', [own.extras.earrings], { group: 'earrings' });
  // A turban leaves the arms of glasses nowhere to go, so only the front is drawn, floating before the cloth.
  const floats = TURBANS.includes(r.hat) && !['none', 'patch'].includes(r.eyewear);
  if (r.eyewear !== 'none' && !floats) add(`eyewear-${r.eyewear}`, worn('eyewear'), { shade: true });
  if (r.hat !== 'none') add(`hat-${r.hat}`, worn('hat'), { group: 'hat', shade: !BANDS.includes(r.hat) });
  if (floats) add(`eyewear-${r.eyewear}-bare`, worn('eyewear'), { shade: true });
  if (TOP_EARS.includes(r.ears) && line) ears(); // animal ears poke through a hat
  return out;
}

/* ---- the 3D look: colour the pictures in ---- */
const LINEAR = Float32Array.from({ length: 256 }, (_, i) => (i / 255 <= 0.04045 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4));
const SCREEN = Uint8ClampedArray.from({ length: 4097 }, (_, i) => 255 * (i / 4096 <= 0.0031308 ? i / 4096 * 12.92 : 1.055 * (i / 4096) ** (1 / 2.4) - 0.055));
const raw = new Map(), coloured = new Map();
const box = (name) => Doods.partBoxes[name];
const load = (name) => {
  if (!raw.has(name)) raw.set(name, (async () => { const i = new Image(); i.src = `/parts/${name}.webp`; await i.decode(); return i; })());
  return raw.get(name);
};
/** Red, green and blue in the picture stand for the first, second and third colour. What they share is shine. */
function tint(img, colours) {
  const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const data = g.getImageData(0, 0, c.width, c.height), px = data.data;
  const [a, b, d] = [0, 1, 2].map((i) => hex(colours[i] ?? '#808080').map((v) => LINEAR[v]));
  for (let i = 0; i < px.length; i += 4) {
    if (!px[i + 3]) continue;
    const x = LINEAR[px[i]], y = LINEAR[px[i + 1]], z = LINEAR[px[i + 2]], s = min(x, y, z), p = x - s, q = y - s, t = z - s;
    for (let k = 0; k < 3; k++) px[i + k] = SCREEN[min(1, s + p * a[k] + q * b[k] + t * d[k]) * 4096 | 0];
  }
  g.putImageData(data, 0, 0); return c;
}
const keyOf = (name, colours) => `${name} ${colours.filter(Boolean).join(' ')}`;
/** Make a picture once, then put it in every avatar that is waiting for it. */
function bake(key, make) {
  if (coloured.has(key)) return coloured.get(key);
  const entry = { url: null }; coloured.set(key, entry);
  entry.done = (async () => {
    entry.canvas = await make();
    const blob = await new Promise((ok) => entry.canvas.toBlob(ok));
    entry.url = URL.createObjectURL(blob);
    document.querySelectorAll(`image[data-bake="${CSS.escape(key)}"]`).forEach((i) => i.setAttribute('href', entry.url));
  })().catch((e) => { coloured.delete(key); console.error('could not make', key, e); });
  return entry;
}
const picture = (name, colours) => {
  if (GROWN.includes(name.split('-')[0])) return grown(name, colours[0]);
  const b = box(name); if (!b) return '';
  const key = keyOf(name, colours);
  return image(key, bake(key, async () => tint(await load(name), colours)), b);
};
const image = (key, entry, [x, y, w, h]) => `<image data-bake="${key}"${entry.url ? ` href="${entry.url}"` : ''} x="${x}" y="${y}" width="${w}" height="${h}"/>`;
/** Hats, hair and glasses drop a soft shadow on the face, which ties the separate pictures together. */
function shadow(list, face) {
  const cast = list.filter((l) => l.shade && box(l.name)), f = box(face);
  if (!cast.length || !f) return '';
  const key = `shadow ${face} ${cast.map((l) => l.name + (l.cut ?? '')).join(' ')}`;
  return image(key, bake(key, async () => {
    const c = document.createElement('canvas'); c.width = f[2]; c.height = f[3];
    const g = c.getContext('2d'), pics = await Promise.all(cast.map((l) => load(l.name)));
    cast.forEach((l, i) => {
      const [x, y, w, h] = box(l.name), flat = document.createElement('canvas'); flat.width = w; flat.height = h;
      const fg = flat.getContext('2d'), skip = l.cut ? max(0, l.cut - y) : 0;
      if (skip < h) fg.drawImage(pics[i], 0, skip, w, h - skip, 0, skip, w, h - skip);
      fg.globalCompositeOperation = 'source-in'; fg.fillStyle = '#2a0f1c'; fg.fillRect(0, 0, w, h);
      g.filter = 'blur(9px)'; g.globalAlpha = 0.42; g.drawImage(flat, x - f[0], y - f[1] + 15);
    });
    g.filter = 'none'; g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(await load(face), 0, 0);
    return c;
  }), f);
}

/** Short facial hair is drawn here rather than rendered: a tone and short hairs, kept inside the face. */
function grown(name, colour) {
  const [kind, shape3d, jaw] = name.split('-'), face = `face-${shape3d}-${jaw}`, f = box(face), key = keyOf(name, [colour]);
  return image(key, bake(key, async () => {
    const c = document.createElement('canvas'); c.width = f[2]; c.height = f[3];
    const g = c.getContext('2d'), { shape, dots, tone, soft } = Doods.grown(kind, jaw);
    const area = new Path2D(shape), hairs = new Path2D(dots(g, area));
    g.translate(400 - f[0], 520 - f[1]); g.fillStyle = g.strokeStyle = mix(colour, '#20141a', kind === 'stubble' ? 0.35 : 0.12);
    g.filter = `blur(${soft}px)`; g.globalAlpha = tone; g.fill(area, 'evenodd'); g.filter = 'none'; g.globalAlpha = 0.55; if (kind !== 'stubble') g.strokeStyle = mix(colour, '#20141a', 0.55); g.lineWidth = 2.6; g.lineCap = 'round';
    g.stroke(hairs); g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(await load(face), 0, 0);
    return c;
  }), f);
}

/* ---- both styles: put the layers together ---- */
/** How big the look can be drawn, so tall hats and long beards still fit. */
function size(r, list) {
  const all = list.flatMap((l) => (l.shadow ? [] : l.mouths ? [l.mouths('ah')] : [l.name]).map((n) => [box(n), l])).filter(([b]) => b);
  const top = min(...all.map(([b, l]) => max(b[1], l.cut ?? 0))), bottom = max(...all.map(([b, l]) => b[1] + b[3] + (l.drop ? DROP[2] : 0)));
  const k = min(0.8, 436 / (bottom - top));
  return { k, x: 200 - SHEET / 2 * k, y: FLOOR - bottom * k };
}
let drawings = 0; // clip paths need a name no other avatar on the page uses
/** Three puffs that drift up from the ciggy. t: how long it has been burning. */
const puff = (i, t) => { const k = (t * 0.32 + i / 3) % 1; return { place: `translate(${506 + sin(k * 7 + i) * 9 + k * 10} ${634 - k * 130}) scale(${0.45 + k * 1.3})`, fade: (min(1, k * 6) * (1 - k) * 0.95).toFixed(3) }; };
const smoke = () => [0, 1, 2].map((i) => { const { place, fade } = puff(i, 0.6); return `<circle data-m="smoke${i}" r="15" fill="#f4f4f8" stroke="none" transform="${place}" opacity="${fade}"/>`; }).join('');
const shown = (kind, key, first, s) => `<g data-${kind}="${key}"${key === first ? '' : ' display="none"'}>${s}</g>`;
/** still: only what shows while the face is resting, for the small pictures in the creator. */
function drawing(r, still = false) {
  const list = layers(r), flat = r.style === 'doodle', edge = Doods.drawingEdge();
  if (edge && !flat) return '';
  const draw = (name, colours) => (flat ? Doods.doodle(name, colours, edge) : picture(name, colours));
  const { k, x, y } = size(r, list), mouths = still ? ['rest'] : Doods.mouths, id = `doods-${++drawings}`;
  const body = list.map((l) => {
    if (edge && l.inner) return '';
    if (l.shadow) return flat || still ? '' : shadow(list, `face-${r.face}-0`);
    let s;
    if (l.mouths) s = mouths.map((m) => shown('mouth', m, 'rest', draw(l.mouths(m), l.colours))).join('');
    else if (l.eye) return still && l.eye === 'shut' ? '' : shown('eye', l.eye, 'open', draw(l.name, l.colours));
    else if (l.split) {
      const half = draw(l.name, l.colours), clip = (side) => `<g clip-path="url(#${id}-${side})">${half}</g>`;
      return `<g data-m="earL">${clip('left')}</g><g data-m="earR">${clip('right')}</g>`;
    } else s = draw(l.name, l.colours);
    if (l.drop && !still) s = mouths.map((m) => shown('mouth', m, 'rest', `<g transform="translate(0 540) scale(1 ${1 + DROP[JAW[m]] / 150}) translate(0 -540)">${s}</g>`)).join('');
    if (l.hold) {
      const from = LIP[r.lips], k = flat ? 0.6 : 1;
      s = mouths.map((m) => shown('mouth', m, 'rest', `<g transform="translate(0 ${(m === 'rest' ? from : m === 'mm' ? max(HOLD.mm, r.lips === 'full' ? from : 0) : HOLD[m]) * k})">${s}${edge ? '' : smoke()}</g>`)).join('');
    }
    if (l.shift) s = `<g transform="translate(${l.shift.join(' ')})">${s}</g>`;
    if (l.cut) s = `<g clip-path="url(#${id}-cut)">${s}</g>`;
    return l.group ? `<g data-m="${l.group}">${s}</g>` : s;
  }).join('');
  const clips = `<defs><clipPath id="${id}-left"><rect x="-200" y="-200" width="600" height="1200"/></clipPath><clipPath id="${id}-right"><rect x="400" y="-200" width="600" height="1200"/></clipPath>` +
    (HAT_LINE[r.hat] ? `<clipPath id="${id}-cut"><rect x="-200" y="${HAT_LINE[r.hat]}" width="1200" height="800"/></clipPath>` : '') + '</defs>';
  return `<g transform="translate(${x} ${y}) scale(${k})" stroke-width="10">${clips}${body}</g>`;
}

const turn = (a, x, y) => `rotate(${a} ${x} ${y})`;
/** The entry for the cast in avatars.js. */
function entry(recipe, { motion = 'bounce', still = false } = {}) {
  const r = tidy(recipe), high = TOP_EARS.includes(r.ears);
  return {
    colours: [['none', 'none', 'none']],
    draw: () => `<g data-m="all">${drawing(r, still)}</g>`,
    tick: (q, s) => { for (let i = 0; i < 3; i++) { const now = puff(i, s.t); for (const x of q(`smoke${i}`)) { x.setAttribute('transform', now.place); x.setAttribute('opacity', now.fade); } } },
    move: (s) => {
      const hat = Doods.hatLag(s), ear = high ? sin(s.t * 1.3) * 1.5 + (hat - s.k) * 16 + hat * 4 : sin(s.t * 11) * s.v * 4;
      return {
        // Asleep, the head hangs to one side and slowly breathes.
        all: `${Doods.motions[motion](s)} ${turn((s.z ?? 0) * (6 + sin(s.t * 1.5) * 1.5), 200, FLOOR)}`,
        hat: `translate(0 ${-max(-0.05, hat) * (BANDS.includes(r.hat) ? 0 : 22)}) ${turn((hat - s.k) * (BANDS.includes(r.hat) ? 0 : 5), 400, 420)}`,
        brow: `translate(0 ${-max(0, s.k) * 14})`, hairback: turn(sin(s.t * 2.6) * s.w * 2, 400, 480), earrings: turn(sin(s.t * 7) * s.w * 1.2, 400, 480),
        earL: turn(high ? -ear : ear, high ? 320 : 230, high ? 400 : 520), earR: turn(high ? ear : -ear, high ? 480 : 570, high ? 400 : 520),
      };
    },
  };
}
Object.assign(Doods, { grownKinds: GROWN, slots, swatches, hatColours, usesTie, colourOf, tidy, randomLook: random, lookEntry: entry, withGrills, mix });
})();
