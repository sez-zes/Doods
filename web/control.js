const $ = (id) => document.getElementById(id);
const cards = new Map();
let state = null;

/** Ask the app to do something. Returns what went wrong, or an empty string. */
async function send(name, body = {}) {
  try {
    const r = await fetch(`/do/${name}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    return r.ok ? '' : (await r.json()).error;
  } catch { return 'The app is not running.'; }
}
async function act(name, body) { const wrong = await send(name, body); problem(wrong); return !wrong; }
function problem(text) { $('bot-error').textContent = text; $('bot-error').hidden = !text; }
function el(tag, props = {}, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; }
async function copy(button, text) {
  const was = button.textContent;
  try { await navigator.clipboard.writeText(text); button.textContent = 'Copied'; } catch { button.textContent = 'Press Ctrl+C'; $('link').value = text; $('link').select(); }
  setTimeout(() => (button.textContent = was), 1500);
}

$('login').onsubmit = async (e) => {
  e.preventDefault();
  const b = e.submitter ?? e.target.querySelector('button');
  b.disabled = true; b.textContent = 'Connecting…';
  if (await act('login', { token: $('token').value })) $('token').value = '';
  b.disabled = false; b.textContent = 'Connect';
};
$('forget').onclick = () => act('forget');
$('demo').onclick = () => act('demo', { on: !state.demo.on, speakers: $('speakers').checked });
$('speakers').onchange = () => act('demo', { on: true, speakers: $('speakers').checked });
$('leak').onchange = () => act('leakFilter', { on: $('leak').checked });
let companionDraft = null;
$('add-companion').onclick = () => {
  if (!state?.people.length || !companionDraft || companionDraft.length >= 15) return;
  const animal = $('new-companion-animal').value, callerId = $('new-companion-caller').value;
  if (companionDraft.filter((c) => c.animal === animal).length >= 5) return problem('Choose up to 5 companions of each kind.');
  companionDraft.push({ animal, callerId }); drawCompanions(state);
};
$('summon-companions').onclick = async () => {
  if (!companionDraft) return;
  if (await act('setCompanions', { items: companionDraft })) companionDraft = null;
};
$('dismiss-companions').onclick = async () => {
  if (await act('setCompanions', { items: [] })) companionDraft = [];
};
$('save-keyword').onclick = () => act('setKeyword', { word: $('keyword-word').value });
const link = () => `${location.origin}/overlay${$('names').checked ? '?names=1' : ''}`;
$('names').onchange = () => ($('link').value = link());
$('link').value = link();
$('copy').onclick = (e) => copy(e.target, link());

function draw(s) {
  state = s;
  if (!$('settings').open) Theme.apply(s.theme); // changed in another window
  const { bot } = s, ready = bot.status === 'ready';
  $('in-app').hidden = !s.app;
  $('bot-off').hidden = ready; $('bot-on').hidden = !ready;
  $('bot-name').textContent = bot.name ?? '';
  if (bot.invite) $('invite').href = bot.invite;
  if (bot.error) problem(bot.error);
  const channel = s.servers.flatMap((g) => g.channels).find((c) => c.id === s.joined?.channelId);
  $('status').textContent = s.demo.on ? 'Playing two pretend callers'
    : channel ? (s.connected ? `Listening in ${channel.name}` : `Joining ${channel.name}…`)
    : ready ? 'Ready. Pick a voice channel.' : bot.status === 'logging-in' ? 'Connecting to Discord…' : 'Not connected to Discord yet';

  $('no-channels').hidden = s.servers.length > 0;
  $('channels').replaceChildren(...s.servers.flatMap((g) => [el('h3', { textContent: g.name }), ...g.channels.map((c) => {
    const here = c.id === s.joined?.channelId;
    const b = el('button', { textContent: here ? 'Leave' : 'Join', disabled: !here && !c.canJoin });
    b.onclick = () => (here ? act('leave') : act('join', { guildId: g.id, channelId: c.id }));
    const count = c.people === 1 ? '1 person' : `${c.people} people`;
    return el('div', { className: 'channel' }, el('span', { textContent: `${c.name} (${c.canJoin || here ? count : 'the bot has no access'})` }), b);
  })]));
  $('demo').textContent = s.demo.on ? 'Stop pretend callers' : 'Try it without Discord';
  $('speakers-line').hidden = !s.demo.on; $('speakers').checked = s.demo.speakers;
  $('leak').checked = s.leakFilter;
  $('nobody').hidden = s.people.length > 0;
  if (document.activeElement !== $('keyword-word')) $('keyword-word').value = s.keyword?.word ?? 'friend';
  if (companionDraft === null) companionDraft = s.companions.map((c) => ({ animal: c.animal, callerId: c.callerId }));
  companionDraft = companionDraft.filter((c) => s.people.some((p) => p.id === c.callerId));
  const personOptions = s.people.map((p) => el('option', { value: p.id, textContent: p.name }));
  const addCaller = $('new-companion-caller'), selectedCaller = addCaller.value;
  addCaller.replaceChildren(...personOptions.map((x) => x.cloneNode(true)));
  if (s.people.some((p) => p.id === selectedCaller)) addCaller.value = selectedCaller;
  else if (s.people.length) addCaller.selectedIndex = 0;
  drawCompanions(s);

  Doods.useCustom(s.custom);
  drawMine(s);
  const ids = new Set(s.people.map((p) => p.id));
  for (const [id, c] of cards) if (!ids.has(id)) { c.avatar.remove(); c.root.remove(); cards.delete(id); }
  for (const p of s.people) (cards.get(p.id) ?? card(p.id)).update(p);
}

function drawCompanions(s) {
  const host = $('companion-list');
  host.replaceChildren(...(companionDraft ?? []).map((companion, index) => {
    const animal = el('select', { ariaLabel: `Animal for companion ${index + 1}` },
      ...['monkey', 'mosquito', 'pig'].map((a) => el('option', { value: a, textContent: a[0].toUpperCase() + a.slice(1) })));
    const caller = el('select', { ariaLabel: `Caller for companion ${index + 1}` },
      ...state.people.map((p) => el('option', { value: p.id, textContent: p.name })));
    animal.value = companion.animal; caller.value = companion.callerId;
    animal.onchange = () => {
      if (companionDraft.filter((c, i) => i !== index && c.animal === animal.value).length >= 5) {
        problem('Choose up to 5 companions of each kind.'); animal.value = companion.animal; return;
      }
      companion.animal = animal.value;
    };
    caller.onchange = () => (companion.callerId = caller.value);
    const remove = el('button', { className: 'remove', textContent: 'Remove', ariaLabel: `Remove companion ${index + 1}` });
    remove.onclick = () => { companionDraft.splice(index, 1); drawCompanions(state); };
    return el('div', { className: 'companion-row' }, animal, el('span', { textContent: 'listens to' }), caller, remove);
  }));
  const active = s.companions;
  const activeSummary = [...new Set(active.map((c) => c.callerId))].map((id) => {
    const p = s.people.find((person) => person.id === id), count = active.filter((c) => c.callerId === id).length;
    return `${count} companion${count === 1 ? '' : 's'} listening to ${p?.name ?? 'caller'}`;
  });
  $('companions-status').textContent = activeSummary.length ? activeSummary.join('; ') + '.' : 'No companions summoned.';
  const word = s.keyword?.word || 'friend';
  $('keyword-status').textContent = s.keyword?.loading ? 'Preparing the local multilingual speech model. This first setup can take a few minutes.'
    : s.keyword?.error ? `The local speech detector could not start: ${s.keyword.error}`
    : s.keyword?.ready ? `Say “${word}” anywhere in a phrase to get a reaction. Recognition runs locally and audio is not saved.`
    : 'The local multilingual speech model loads when you first summon a companion.';
  $('dismiss-companions').hidden = !active.length;
  $('summon-companions').disabled = !s.people.length || !companionDraft?.length;
  $('add-companion').disabled = !s.people.length || (companionDraft?.length ?? 0) >= 15;
}

function card(id) {
  const art = el('div', { className: 'art' }), name = el('div', { className: 'name' }), note = el('div', { className: 'note' });
  const bar = el('i'), meter = el('div', { className: 'meter' }, bar);
  const who = el('select', { ariaLabel: 'Avatar' });
  let choices = '';
  const colour = el('button', { textContent: 'Colour' });
  const sens = el('input', { type: 'range', min: -15, max: 15, step: 1 });
  const still = el('input', { type: 'checkbox' });
  const obs = el('button', { textContent: 'Copy OBS link' });
  const root = el('div', { className: 'person' }, art, name, meter, note, el('div', { className: 'field' }, who, colour),
    el('label', { className: 'field' }, 'Sensitivity', sens), el('label', { className: 'field' }, still, "Don't listen, keep the avatar still"), obs);
  $('people').append(root);
  let p, frames = 0, since = 0;
  who.onchange = () => act('cast', { id, avatar: who.value });
  colour.onclick = () => act('cast', { id, colour: (p.colour + 1) % 4 });
  sens.onchange = () => act('cast', { id, sensitivity: Number(sens.value) });
  still.onchange = () => act('cast', { id, still: still.checked });
  obs.onclick = () => copy(obs, `${location.origin}/overlay?person=${encodeURIComponent(id)}${$('names').checked ? '&names=1' : ''}`);
  const c = {
    root, avatar: null, look: '',
    update(next) {
      p = next; name.textContent = p.name;
      const look = Doods.lookOf(p);
      if (c.look !== look) { c.avatar?.remove(); c.look = look; c.avatar = Doods.make(art, p.avatar, { colour: p.colour }); c.muted = false; }
      if (c.muted !== p.muted) c.avatar.mute((c.muted = p.muted));
      const now = JSON.stringify(state.custom.map((a) => [a.id, a.name]));
      if (choices !== now) {
        choices = now;
        const defaults = Object.entries(Doods.cast).filter(([, a]) => !a.custom).map(([k, a]) => el('option', { value: k, textContent: `${a.name} (${a.what})` }));
        const mine = state.custom.map((a) => el('option', { value: a.id, textContent: a.name }));
        who.replaceChildren(...(mine.length ? [el('optgroup', { label: 'Yours' }, ...mine)] : []), el('optgroup', { label: 'Defaults' }, ...defaults));
      }
      colour.hidden = Doods.cast[p.avatar].colours.length < 2;
      who.value = p.avatar; still.checked = p.still;
      if (document.activeElement !== sens) sens.value = p.sensitivity;
    },
    move(v) { c.avatar.hear(v.level, v.mouth); bar.style.transform = `scaleX(${v.level})`; },
    meter(m) {
      if (m.frames !== frames) since = Date.now();
      frames = m.frames;
      note.textContent = p.still ? 'Not listening' : p.muted ? 'Muted in Discord' : m.leak ? "Hearing someone else's voice in this mic, so ignoring it"
        : !frames ? 'No sound received yet. Ask them to say something.' : Date.now() - since < 1500 ? 'Sound arriving' : 'Quiet';
    },
  };
  cards.set(id, c); return c;
}

addEventListener('DOMContentLoaded', function connect() { // after maker.js has loaded
  const ws = new WebSocket(`ws://${location.host}`);
  ws.onopen = () => ($('offline').hidden = true);
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.type === 'state') draw(m);
    else if (m.type === 'move') for (const v of m.moves) cards.get(v.id)?.move(v);
    else if (m.type === 'meters') for (const v of m.meters) cards.get(v.id)?.meter(v);
  };
  ws.onclose = () => { $('offline').hidden = false; $('status').textContent = 'Stopped'; setTimeout(connect, 1500); };
});
