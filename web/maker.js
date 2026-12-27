/* The avatar maker. Uses act(), el() and $() from control.js. Pictures are resized here, in the page. */
const TRY = 'try-out', BIGGEST = 1000;
const SLOT_TEXT = {
  one: [['rest', 'Picture'], ['blink', 'Eyes closed (optional)']],
  many: [['rest', 'Mouth closed'], ['ah', 'Mouth open'], ['blink', 'Eyes closed (optional)'], ['eh', 'Small (optional)'], ['oh', 'Round (optional)'], ['ee', 'Wide (optional)'], ['mm', 'Lips pressed (optional)']],
};
const maker = { id: null, sources: {}, mouth: null, avatar: null, urls: [], built: null, turn: 0 };
const kind = () => document.querySelector('input[name=kind]:checked').value;
const makerError = (text) => { $('maker-error').textContent = text; $('maker-error').hidden = !text; };

async function loadPicture(src) {
  const img = new Image(); img.src = src;
  await img.decode();
  return img;
}

/** Put every picture on the same size canvas and find the part that isn't empty. */
function build() {
  const slots = SLOT_TEXT[kind()].map(([s]) => s).filter((s) => maker.sources[s]);
  const base = maker.sources.rest;
  if (!base) return null;
  const bw = base.naturalWidth || BIGGEST, bh = base.naturalHeight || BIGGEST;
  const k = base.isVector ? BIGGEST / Math.max(bw, bh) : Math.min(1, BIGGEST / Math.max(bw, bh));
  const width = Math.max(1, Math.round(bw * k)), height = Math.max(1, Math.round(bh * k));
  let x0 = width, y0 = height, x1 = -1, y1 = -1, solid = false;
  const canvases = {};
  for (const slot of slots) {
    const img = maker.sources[slot], w = img.naturalWidth || BIGGEST, h = img.naturalHeight || BIGGEST, f = Math.min(width / w, height / h);
    const c = canvases[slot] = el('canvas', { width, height }), g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, (width - w * f) / 2, (height - h * f) / 2, w * f, h * f);
    const px = g.getImageData(0, 0, width, height).data;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (px[(y * width + x) * 4 + 3] > 10) {
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    if (slot === 'rest') solid = [3, width * 4 - 1, (height - 1) * width * 4 + 3, width * height * 4 - 1].every((i) => px[i] > 250);
  }
  const crop = x1 < 0 ? { x: 0, y: 0, w: width, h: height } : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  return { width, height, crop, canvases, solid };
}

const details = () => ({
  name: $('m-name').value, motion: $('m-motion').value, width: maker.built.width, height: maker.built.height, crop: maker.built.crop,
  mouth: kind() === 'one' ? { ...maker.mouth, cover: $('m-cover').checked ? $('m-colour').value : null } : null,
});

/** Redraw the preview from scratch, after a picture or setting changed. */
async function preview(rebuild) {
  const turn = ++maker.turn;
  if (rebuild) {
    maker.built = build();
    maker.urls.forEach((u) => URL.revokeObjectURL(u));
    maker.urls = []; maker.address = {};
    for (const [slot, c] of Object.entries(maker.built?.canvases ?? {})) {
      const blob = await new Promise((ok) => c.toBlob(ok));
      if (turn !== maker.turn) return;
      maker.urls.push(maker.address[slot] = URL.createObjectURL(blob));
    }
  }
  maker.avatar?.remove(); maker.avatar = null;
  const one = kind() === 'one';
  $('mouth-fields').hidden = !one || !maker.built;
  $('talk').disabled = $('maker-save').disabled = !maker.built;
  $('stage-note').textContent = !maker.built ? 'Add a picture to begin. A PNG with a transparent background works best.'
    : (one ? 'Drag the mouth to where it belongs.' : maker.sources.ah || maker.sources.eh ? '' : 'Add a picture with the mouth open, so it can talk.') +
      (maker.built.solid ? ' This picture has a solid background, so it will show as a box on stream.' : '');
  if (!maker.built) return;
  Doods.define({ id: TRY, rev: turn, pictures: Object.keys(maker.address), ...details() }, (slot) => maker.address[slot]);
  await Promise.all(Doods.cast[TRY].ready.map((i) => i.decode().catch(() => {})));
  if (turn !== maker.turn) return;
  maker.avatar = Doods.make($('stage'), TRY);
}

/** Small mouth changes move the drawing that is already there, so dragging stays smooth. */
function placeMouth() {
  const g = $('stage').querySelector('[data-place]');
  if (!g) return;
  const d = details();
  g.setAttribute('transform', Doods.mouthPlace(d));
  g.querySelector('[data-cover]').setAttribute('fill', d.mouth.cover ?? 'none');
  Doods.define({ id: TRY, rev: maker.turn, pictures: Object.keys(maker.address), ...d }, (slot) => maker.address[slot]);
}
function moveMouth(x, y) {
  maker.mouth.x = Math.max(0, Math.min(1, x)); maker.mouth.y = Math.max(0, Math.min(1, y));
  if (!maker.pickedColour) $('m-colour').value = skinNear();
  placeMouth();
}
/** Guess the cover colour from the picture, just beside the mouth. */
function skinNear() {
  const { crop, canvases } = maker.built, { x, y, size } = maker.mouth, f = Doods.fit(details());
  const g = canvases.rest.getContext('2d'), out = (52 * size) / f.k;
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, 0.9], [0, -0.9], [0, 0]]) {
    const px = g.getImageData(Math.round(crop.x + x * crop.w + dx * out), Math.round(crop.y + y * crop.h + dy * out), 1, 1).data;
    if (px[3] > 200) return '#' + [...px.subarray(0, 3)].map((v) => v.toString(16).padStart(2, '0')).join('');
  }
  return '#ffffff';
}

function drawSlots() {
  $('slots').replaceChildren(...SLOT_TEXT[kind()].map(([slot, text]) => {
    const input = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml', ariaLabel: text });
    const thumb = el('span', { className: 'thumb' });
    if (maker.sources[slot]) thumb.append(el('img', { src: maker.sources[slot].src, alt: '' })); else thumb.textContent = '+';
    input.onchange = async () => {
      const file = input.files[0];
      if (!file) return;
      try {
        const img = await loadPicture(URL.createObjectURL(file));
        img.isVector = file.type === 'image/svg+xml';
        maker.sources[slot] = img; makerError('');
        if (slot === 'rest' && !$('m-name').value) $('m-name').value = file.name.replace(/\.[^.]+$/, '').slice(0, 40);
      } catch { makerError(`Could not open ${file.name}. Use a PNG, JPG, WebP or SVG picture.`); }
      drawSlots();
      await preview(true);
      if (slot === 'rest' && maker.built && kind() === 'one' && !maker.pickedColour) moveMouth(maker.mouth.x, maker.mouth.y);
    };
    const box = el('div', { className: 'slot' }, el('label', {}, thumb, el('span', { textContent: text }), input));
    if (maker.sources[slot] && slot !== 'rest') {
      const drop = el('button', { type: 'button', textContent: 'Remove', ariaLabel: `Remove ${text}` });
      drop.onclick = () => { delete maker.sources[slot]; drawSlots(); preview(true); };
      box.append(drop);
    }
    return box;
  }));
}

async function openMaker(saved) {
  Object.assign(maker, { id: saved?.id ?? null, sources: {}, built: null, pickedColour: Boolean(saved?.mouth?.cover), mouth: { x: 0.5, y: 0.6, size: 1, tilt: 0, ...saved?.mouth } });
  $('maker-title').textContent = saved ? `Edit ${saved.name}` : 'Use my own pictures';
  $('m-name').value = saved?.name ?? '';
  $('m-motion').value = saved?.motion ?? 'bounce';
  $('m-size').value = maker.mouth.size; $('m-tilt').value = maker.mouth.tilt;
  $('m-cover').checked = Boolean(saved?.mouth?.cover); $('m-colour').value = saved?.mouth?.cover ?? '#ffffff';
  document.querySelector(`input[name=kind][value=${saved && !saved.mouth ? 'many' : 'one'}]`).checked = true;
  $('m-give').replaceChildren(el('option', { value: '', textContent: saved ? 'No change' : 'Nobody yet' }), ...state.known.map((p) => el('option', { value: p.id, textContent: p.name })));
  makerError(''); drawSlots(); $('maker').showModal(); preview(true);
  if (saved) {
    try { for (const slot of saved.pictures) maker.sources[slot] = await loadPicture(`/custom/${saved.id}/${slot}.png?v=${saved.rev}`); }
    catch { makerError('Some of its pictures could not be opened.'); }
    drawSlots(); preview(true);
  }
}
function closeMaker() { maker.turn++; maker.avatar?.remove(); maker.avatar = null; delete Doods.cast[TRY]; $('maker').close(); }

$('make').onclick = () => openMaker();
$('maker-cancel').onclick = closeMaker;
$('maker').oncancel = (e) => { e.preventDefault(); closeMaker(); };
$('talk').onclick = () => maker.avatar?.say(3500);
$('m-motion').onchange = () => preview(false).then(() => maker.avatar?.say(2500));
$('m-size').oninput = () => { maker.mouth.size = Number($('m-size').value); placeMouth(); };
$('m-tilt').oninput = () => { maker.mouth.tilt = Number($('m-tilt').value); placeMouth(); };
$('m-cover').onchange = placeMouth;
$('m-colour').oninput = () => { maker.pickedColour = true; $('m-cover').checked = true; placeMouth(); };
document.querySelectorAll('input[name=kind]').forEach((r) => (r.onchange = () => { drawSlots(); preview(true); }));

const spot = (e) => {
  const svg = $('stage').querySelector('svg'), at = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()), f = Doods.fit(details());
  return [(at.x - f.x) / f.w, (at.y - f.y) / f.h];
};
$('stage').onpointerdown = (e) => { if (!maker.avatar || kind() !== 'one') return; e.preventDefault(); $('stage').focus(); $('stage').setPointerCapture(e.pointerId); moveMouth(...spot(e)); };
$('stage').onpointermove = (e) => { if ($('stage').hasPointerCapture(e.pointerId) && maker.avatar) moveMouth(...spot(e)); };
$('stage').onkeydown = (e) => {
  const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (!step || !maker.avatar || kind() !== 'one') return;
  e.preventDefault(); moveMouth(maker.mouth.x + step[0] * 0.01, maker.mouth.y + step[1] * 0.01);
};

$('maker-form').onsubmit = async (e) => {
  e.preventDefault();
  const b = $('maker-save'); b.disabled = true; b.textContent = 'Saving…';
  const pictures = Object.fromEntries(Object.entries(maker.built.canvases).map(([slot, c]) => [slot, c.toDataURL('image/png')]));
  const failed = await send('saveAvatar', { ...details(), id: maker.id ?? undefined, pictures, giveTo: $('m-give').value || undefined });
  b.disabled = false; b.textContent = 'Save avatar';
  if (failed) makerError(failed); else closeMaker();
};

// ---- the list of saved avatars ----
const mineCards = new Map();
function drawMine(s) {
  $('no-mine').hidden = s.custom.length > 0;
  const now = new Map(s.custom.map((d) => [d.id, d]));
  for (const [id, c] of mineCards) if (now.get(id)?.rev !== c.rev) { c.avatar.remove(); c.root.remove(); mineCards.delete(id); }
  for (const d of s.custom) {
    let c = mineCards.get(d.id);
    if (!c) {
      const art = el('div', { className: 'art' }), used = el('div', { className: 'note' });
      const edit = el('button', { textContent: 'Edit' }), del = el('button', { textContent: 'Delete' });
      edit.onclick = () => (d.recipe ? openCreator(d) : openMaker(d));
      del.onclick = () => {
        if (del.dataset.sure) return act('deleteAvatar', { id: d.id });
        del.dataset.sure = '1'; del.textContent = 'Really delete?';
        setTimeout(() => { delete del.dataset.sure; del.textContent = 'Delete'; }, 4000);
      };
      const root = el('div', { className: 'person' }, art, el('div', { className: 'name', textContent: d.name }), used, el('div', { className: 'line' }, edit, del));
      $('mine').append(root);
      mineCards.set(d.id, c = { root, used, rev: d.rev, avatar: Doods.make(art, d.id) });
      art.onclick = () => c.avatar.say(2500);
    }
    const names = s.known.filter((p) => p.avatar === d.id).map((p) => p.name);
    c.used.textContent = names.length ? `Used by ${names.join(', ')}` : 'Not given to anyone yet';
  }
}
