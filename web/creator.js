/* The character creator: pick parts and colours, in either style. Uses act(), el() and $() from control.js. */
const LOOK = 'look-out', TILE = 'look-tile';
const creator = { id: null, look: null, slot: 'face', avatar: null };
const COLOUR_NAMES = { skin: 'Skin', hair: 'Hair colour', eyes: 'Eye colour', lips: 'Lipstick', hat: 'Headgear colour', eyewear: 'Frame colour' };
$('c-motion').replaceChildren(...[...$('m-motion').options].map((o) => o.cloneNode(true)));

/** Show the look on the big stage. */
function showLook(talk) {
  creator.avatar?.remove();
  Doods.cast[LOOK] = Doods.lookEntry(creator.look, { motion: $('c-motion').value });
  creator.avatar = Doods.make($('c-stage'), LOOK);
  if (talk) creator.avatar.say(talk);
}
/** A still picture of a look, for the tiles. */
function still(look) {
  Doods.cast[TILE] = Doods.lookEntry(look, { still: true });
  const art = el('span', { className: 'tile-art', innerHTML: Doods.svg(TILE, 0, false) });
  delete Doods.cast[TILE];
  return art;
}
const change = (more) => { creator.look = Doods.tidy({ ...creator.look, ...more }); showLook(); drawPick(); };

function drawSlotButtons() {
  $('c-slots').replaceChildren(...Object.entries(Doods.slots).map(([slot, s]) => {
    const b = el('button', { type: 'button', textContent: s.name });
    b.dataset.slot = slot;
    b.onclick = () => { creator.slot = slot; drawPick(); };
    return b;
  }));
}
function drawPick() {
  const { slot, look } = creator, s = Doods.slots[slot];
  const had = document.activeElement?.closest?.('#c-options, #c-colours')?.id, index = had ? [...$(had).querySelectorAll('button,input')].indexOf(document.activeElement) : -1;
  for (const b of $('c-slots').children) b.setAttribute('aria-pressed', b.dataset.slot === slot);
  $('c-options').setAttribute('aria-label', s.name);
  $('c-options').replaceChildren(...Object.entries(s.options).map(([option, name]) => {
    const on = s.many ? look.extras.includes(option) : look[slot] === option;
    // A hat's colour doesn't suit the next hat, so things with their own colours start fresh.
    const fresh = ['hat', 'eyewear'].includes(slot) && !on ? { colours: { ...look.colours, [slot]: undefined } } : {};
    const next = s.many ? { extras: on ? look.extras.filter((x) => x !== option) : [...look.extras, option], ...(option === 'grills' && { lips: Doods.withGrills(look).lips }) } : { [slot]: option, ...fresh };
    const picture = still(Doods.tidy({ ...look, ...(s.many ? { lips: option === 'grills' ? Doods.withGrills(look).lips : look.lips, extras: [option] } : next) }));
    const b = el('button', { type: 'button', className: 'tile' }, picture, el('span', { textContent: name }));
    b.setAttribute('aria-pressed', on);
    b.onclick = () => change(next);
    return b;
  }));
  drawColours();
  if (index >= 0) $(had).querySelectorAll('button,input')[index]?.focus();
}
function drawColours() {
  const { slot, look } = creator, key = Doods.slots[slot].colour;
  const useless = !key || look[slot] === 'none' && slot !== 'ears' || (slot === 'lips' && look.lips !== 'full');
  $('c-colours').hidden = useless;
  if (useless) return $('c-colours').replaceChildren();
  const now = Doods.colourOf(look, key), pick = (c) => change({ colours: { ...creator.look.colours, [key]: c } });
  const list = Doods.swatches[key].map((c, i) => {
    const b = el('button', { type: 'button', className: 'swatch', ariaLabel: `${COLOUR_NAMES[key]} ${i + 1}`, title: c });
    b.style.background = c; b.setAttribute('aria-pressed', c === now);
    b.onclick = () => pick(c);
    return b;
  });
  const any = el('input', { type: 'color', value: now });
  any.onchange = () => pick(any.value);
  $('c-colours').replaceChildren(el('span', { className: 'colour-name', textContent: COLOUR_NAMES[key] }), el('div', { className: 'swatches' }, ...list, el('label', { className: 'any' }, any, 'Any colour')));
}

function openCreator(saved) {
  creator.id = saved?.id ?? null; creator.slot = 'face';
  creator.look = Doods.tidy(saved?.recipe);
  $('creator-title').textContent = saved ? `Edit ${saved.name}` : 'Create a character';
  $('c-name').value = saved?.name ?? '';
  $('c-motion').value = saved?.motion ?? 'bounce';
  document.querySelector(`input[name=style][value="${creator.look.style}"]`).checked = true;
  $('c-give').replaceChildren(el('option', { value: '', textContent: saved ? 'No change' : 'Nobody yet' }), ...state.known.map((p) => el('option', { value: p.id, textContent: p.name })));
  $('creator-error').hidden = true;
  drawSlotButtons(); $('creator').showModal(); showLook(); drawPick();
}
function closeCreator() { creator.avatar?.remove(); creator.avatar = null; delete Doods.cast[LOOK]; $('c-options').replaceChildren(); $('creator').close(); }

$('create').onclick = () => openCreator();
$('creator-cancel').onclick = closeCreator;
$('creator').oncancel = (e) => { e.preventDefault(); closeCreator(); };
$('c-talk').onclick = () => creator.avatar.say(3500);
$('c-stage').onclick = () => creator.avatar?.say(2500);
$('c-random').onclick = () => { creator.look = Doods.randomLook(creator.look.style); showLook(1800); drawPick(); };
$('c-motion').onchange = () => showLook(2500);
document.querySelectorAll('input[name=style]').forEach((r) => (r.onchange = () => change({ style: r.value })));
$('creator-form').onsubmit = async (e) => {
  e.preventDefault();
  const b = $('creator-save'); b.disabled = true;
  const wrong = await send('saveAvatar', { ...(creator.id ? { id: creator.id } : {}), name: $('c-name').value || 'My character', motion: $('c-motion').value, recipe: creator.look, giveTo: $('c-give').value || undefined });
  b.disabled = false;
  if (!wrong) return closeCreator();
  $('creator-error').textContent = wrong; $('creator-error').hidden = false;
};
