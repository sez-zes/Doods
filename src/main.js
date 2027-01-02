import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exec } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { WebSocketServer } from 'ws';
import { VoiceEngine } from './voice.js';
import { DiscordSource } from './discord.js';
import { DemoSource } from './demo.js';
import { Settings } from './settings.js';
import { AvatarStore } from './avatars.js';
import { KeywordGate } from './keyword.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = process.env.DOODS_DATA ?? path.join(ROOT, 'data');
const APP = Boolean(process.env.DOODS_APP); // started by the Windows app in desktop/
const PORT = Number(process.env.DOODS_PORT ?? 4747);
const AVATARS = ['raccoon', 'moth', 'noodles', 'frog', 'hoodie', 'curls', 'beanie', 'cat', 'kiwi', 'monkey',
  'zubeen', 'sez', 'pinaki', 'ishaan', 'garia', 'arshita', 'aayushmaan', 'mosquito', 'pig'];

const settings = new Settings(DATA);
const logFile = path.join(DATA, 'log.txt');
fs.writeFileSync(logFile, '');
const log = (...parts) => {
  const line = `${new Date().toISOString().slice(11, 23)} ${parts.join(' ')}`;
  fs.appendFile(logFile, line + '\n', () => {});
};

// ---- people and their avatars ----
const custom = new AvatarStore(path.join(DATA, 'avatars'), log);
const exists = (avatar) => AVATARS.includes(avatar) || custom.has(avatar);
const people = new Map(); // id -> { id, name, muted }
const companions = [];
const engine = new VoiceEngine();
engine.leakFilter = settings.data.leakFilter;
const keyword = new KeywordGate(path.join(DATA, 'models'), log);
keyword.setKeyword(settings.data.companionKeyword);
engine.on('frame', (id, samples, level) => keyword.push(id, samples, level));
keyword.on('status', () => publish());
const companionLastSound = new Map();
keyword.on('keyword', (callerId) => {
  if (Date.now() - (companionLastSound.get(callerId) ?? 0) < 2200) return;
  companionLastSound.set(callerId, Date.now());
  for (const companion of companions) if (companion.callerId === callerId) {
    send({ type: 'companion-sound', animal: companion.animal, id: companion.id });
  }
});

/** Everyone keeps the avatar they were given, linked to their Discord account. */
function castFor(id) {
  const cast = settings.data.cast;
  if (!Object.hasOwn(cast, id)) {
    const used = new Set([...people.keys()].map((p) => cast[p]?.avatar));
    cast[id] = { avatar: AVATARS.find((a) => !used.has(a)) ?? AVATARS[people.size % AVATARS.length], colour: 0, sensitivity: 0, still: false };
    if (!id.startsWith('demo-')) settings.save();
  }
  if (!exists(cast[id].avatar)) cast[id].avatar = AVATARS[0]; // its folder was removed
  return cast[id];
}
/** Everyone the bot has met, so an avatar can be given to someone who is not in the call. */
const known = () => Object.entries(settings.data.cast).filter(([id, c]) => c.name && (people.has(id) || !id.startsWith('demo-')))
  .map(([id, c]) => ({ id, name: c.name, avatar: c.avatar })).sort((a, b) => a.name.localeCompare(b.name));
/** data/waiting.json holds avatars for people the bot has not met yet: { "their discord name": "avatar id" }. */
const waitingFile = path.join(DATA, 'waiting.json');
const plain = (name) => String(name ?? '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
function giveWaiting(p, cast) {
  if (!fs.existsSync(waitingFile)) return;
  try {
    const waiting = JSON.parse(fs.readFileSync(waitingFile, 'utf8'));
    const key = Object.keys(waiting).find((k) => plain(k) && [p.name, p.username].some((n) => plain(n) === plain(k)));
    if (!key) return;
    if (exists(waiting[key])) { cast.avatar = waiting[key]; cast.colour = 0; log('gave waiting avatar', waiting[key], 'to', p.id); }
    delete waiting[key];
    settings.save(); fs.writeFileSync(waitingFile, JSON.stringify(waiting, null, 2));
  } catch (e) { log('waiting.json', e.message); }
}
function onPerson(p) {
  const cast = castFor(p.id);
  giveWaiting(p, cast);
  if (cast.name !== p.name) { cast.name = p.name; if (!p.id.startsWith('demo-')) settings.save(); }
  people.set(p.id, p);
  const voice = engine.add(p.id);
  voice.muted = p.muted || castFor(p.id).still;
  voice.sensitivity = castFor(p.id).sensitivity;
  publish();
}
function onGone(id) {
  people.delete(id); engine.remove(id);
  for (let i = companions.length - 1; i >= 0; i--) if (companions[i].callerId === id) companions.splice(i, 1);
  keyword.setCallers(new Set(companions.map((c) => c.callerId)));
  companionLastSound.delete(id);
  publish();
}

const discord = new DiscordSource(engine, log);
discord.on('person', onPerson); discord.on('gone', onGone); discord.on('change', () => publish());
const demo = new DemoSource(engine, (event, x) => (event === 'person' ? onPerson(x) : onGone(x)));

// ---- what the pages see. The token is never sent to them. ----
const state = () => ({
  type: 'state', version, app: APP, theme: settings.data.theme,
  bot: { status: discord.status, error: discord.error, name: discord.botName, invite: discord.inviteUrl, hasToken: Boolean(settings.data.token) },
  servers: discord.channels(), joined: discord.joined, connected: discord.connected,
  demo: { on: demo.on, speakers: demo.speakers }, leakFilter: engine.leakFilter,
  companions: companions.map((companion) => ({ ...companion })), sounds: SOUND_VARIANTS, keyword: { ...keyword.status, word: settings.data.companionKeyword },
  people: [...people.values()].map((p) => ({ ...castFor(p.id), ...p })),
  custom: custom.list(), known: known(),
});
let pending;
function publish() { pending ??= setTimeout(() => { pending = null; send(state()); }, 30); }

// ---- web server, reachable from this PC only ----
const hosts = new Set([`localhost:${PORT}`, `127.0.0.1:${PORT}`]);
const local = (req, needOrigin) => hosts.has(req.headers.host) &&
  (req.headers.origin ? hosts.has(req.headers.origin.replace('http://', '')) : !needOrigin);
const PAGES = { '/': 'control.html', '/overlay': 'overlay.html', '/control.js': 'control.js', '/control.css': 'control.css', '/theme.js': 'theme.js', '/settings.js': 'settings.js', '/avatars.js': 'avatars.js', '/characters.js': 'characters.js', '/compananas.js': 'compananas.js', '/custom.js': 'custom.js', '/part-boxes.js': 'part-boxes.js', '/parts.js': 'parts.js', '/doodle-parts.js': 'doodle-parts.js', '/creator.js': 'creator.js', '/maker.js': 'maker.js' };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.wav': 'audio/wav', '.mp3': 'audio/mpeg' };
for (const who of fs.readdirSync(path.join(ROOT, 'web', 'characters'))) {
  for (const f of fs.readdirSync(path.join(ROOT, 'web', 'characters', who))) if (f.endsWith('.webp')) PAGES[`/characters/${who}/${f}`] = `characters/${who}/${f}`;
}
for (const f of fs.readdirSync(path.join(ROOT, 'web', 'parts'))) if (f.endsWith('.webp')) PAGES[`/parts/${f}`] = `parts/${f}`;
const SOUND_VARIANTS = Object.fromEntries(['monkey', 'mosquito', 'pig'].map((animal) => {
  const folder = path.join(ROOT, 'web', 'sounds', animal);
  const files = fs.existsSync(folder) ? fs.readdirSync(folder).filter((f) => /\.(wav|mp3)$/i.test(f)).sort() : [];
  for (const file of files) PAGES[`/sounds/${animal}/${file}`] = `sounds/${animal}/${file}`;
  return [animal, files.map((file) => `/sounds/${animal}/${file}`)];
}));

const actions = {
  async login({ token }) {
    token = String(token ?? '').trim();
    if (!token) throw new Error('Paste the bot token first.');
    await discord.login(token);
    settings.data.token = token; settings.save();
  },
  async forget() { await discord.logout(); settings.data.token = null; settings.save(); },
  async join({ guildId, channelId }) { demo.stop(); await discord.join(String(guildId), String(channelId)); },
  leave() { discord.leave(); },
  async setCompanions({ items }) {
    if (!Array.isArray(items) || items.length > 15) throw new Error('Choose up to 15 companions.');
    const counts = new Map();
    const next = items.map((item) => {
      const animal = String(item?.animal ?? ''), callerId = String(item?.callerId ?? '');
      if (!['monkey', 'mosquito', 'pig'].includes(animal)) throw new Error('Choose monkey, mosquito, or pig.');
      if (!people.has(callerId)) throw new Error('Every companion needs a caller who is in the voice channel.');
      const count = (counts.get(animal) ?? 0) + 1;
      if (count > 5) throw new Error('Choose up to 5 companions of each kind.');
      counts.set(animal, count);
      return { id: randomUUID(), animal, callerId };
    });
    if (next.length) await keyword.load();
    if (next.some((c) => !people.has(c.callerId))) throw new Error('A caller left before the companions could be summoned. Choose callers who are still in the voice channel.');
    companions.splice(0, companions.length, ...next);
    keyword.setCallers(new Set(companions.map((c) => c.callerId)));
    companionLastSound.clear();
  },
  setKeyword({ word }) {
    word = String(word ?? '').trim();
    if (!word || word.length > 40 || /[\r\n]/.test(word)) throw new Error('Enter a keyword between 1 and 40 characters.');
    settings.data.companionKeyword = word;
    keyword.setKeyword(word);
    settings.save();
  },
  demo({ on, speakers }) { if (on) discord.leave(); demo.speakers = Boolean(speakers); on ? demo.start() : demo.stop(); },
  leakFilter({ on }) { engine.leakFilter = settings.data.leakFilter = Boolean(on); settings.save(); },
  theme({ mode, colour }) {
    const t = settings.data.theme;
    if (['light', 'dark', 'system'].includes(mode)) t.mode = mode;
    if (/^#[0-9a-f]{6}$/i.test(colour)) t.colour = colour;
    settings.save();
  },
  cast({ id, avatar, colour, sensitivity, still }) {
    if (!Object.hasOwn(settings.data.cast, id)) throw new Error('Doods has not met that person yet.');
    const c = castFor(id);
    if (exists(avatar)) c.avatar = avatar;
    if (Number.isInteger(colour)) c.colour = Math.max(0, Math.min(3, colour));
    if (Number.isFinite(sensitivity)) c.sensitivity = Math.max(-15, Math.min(15, sensitivity));
    if (typeof still === 'boolean') c.still = still;
    if (people.has(id)) onPerson(people.get(id));
    settings.save();
  },
  saveAvatar({ giveTo, ...avatar }) {
    const id = custom.save(avatar);
    if (giveTo) actions.cast({ id: giveTo, avatar: id });
  },
  deleteAvatar({ id }) { custom.remove(id); settings.save(); },
};

// Changes with every update, so pages left open in OBS know to reload themselves.
const version = createHash('sha256').update(Object.values(PAGES).filter((f) => fs.existsSync(path.join(ROOT, 'web', f))).map((f) => fs.readFileSync(path.join(ROOT, 'web', f))).join('')).digest('hex').slice(0, 12);

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const reply = (code, body, type = 'application/json') => res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }).end(body);
  if (!local(req, req.method !== 'GET')) return reply(403, '{"error":"Open this page from the PC it runs on."}');
  if (req.method === 'GET') {
    const file = PAGES[url.pathname];
    const picture = url.pathname.match(/^\/custom\/(my-[0-9a-f]{8})\/([a-z]+)\.png$/);
    if (picture) { const png = custom.picture(picture[1], picture[2]); return png ? reply(200, png, 'image/png') : reply(404, '{}'); }
    if (file === 'control.html') { // starts in the right colours, without a flash
      const { mode, colour } = settings.data.theme, page = fs.readFileSync(path.join(ROOT, 'web', file), 'utf8');
      return reply(200, page.replace(/data-mode="\w+" data-colour="#\w+"/, `data-mode="${mode}" data-colour="${colour}"`), TYPES['.html']);
    }
    return file ? reply(200, fs.readFileSync(path.join(ROOT, 'web', file)), TYPES[path.extname(file)]) : reply(404, '{}');
  }
  const name = url.pathname.replace('/do/', '');
  if (req.method !== 'POST' || !Object.hasOwn(actions, name)) return reply(404, '{}');
  try {
    const chunks = [], most = name === 'saveAvatar' ? 60_000_000 : 10_000;
    let size = 0;
    for await (const chunk of req) { chunks.push(chunk); if ((size += chunk.length) > most) throw new Error('Those pictures are too large.'); }
    await actions[name](JSON.parse(Buffer.concat(chunks).toString() || '{}'));
    publish(); reply(200, '{"ok":true}');
  } catch (e) { publish(); reply(400, JSON.stringify({ error: e.message })); }
});

const wss = new WebSocketServer({ server, verifyClient: ({ req }) => local(req, false) });
function send(message) {
  const text = JSON.stringify(message);
  for (const c of wss.clients) if (c.readyState === 1 && c.bufferedAmount < 100_000) c.send(text);
}
wss.on('connection', (c) => c.send(JSON.stringify(state())));
wss.on('error', () => {}); // reported by the server handler below
engine.on('move', (moves) => send({ type: 'move', moves }));
setInterval(() => {
  const meters = [...engine.people.values()].map((p) => ({ id: p.id, frames: p.stats.frames, leak: p.leak }));
  if (meters.length) send({ type: 'meters', meters });
}, 250);
setInterval(() => {
  for (const p of engine.people.values()) log('count', p.id, 'frames', p.stats.frames, 'talking', p.stats.talking, 'blocked as echo', p.stats.blocked);
}, 15_000);

const address = `http://localhost:${PORT}`;
const open = () => { if (process.platform === 'win32' && !APP && !process.env.DOODS_NO_BROWSER) exec(`start "" "${address}"`); };
server.on('error', (e) => {
  if (e.code === 'EADDRINUSE' && APP) process.exit(3); // the app explains it in a window
  if (e.code === 'EADDRINUSE') { console.log(`Doods is already running. Open ${address}`); open(); process.exit(0); }
  throw e;
});
server.listen(PORT, '127.0.0.1', () => {
  console.log(APP ? 'ready' : `\n  Doods is running.\n\n  Control page:  ${address}\n  OBS link:      ${address}/overlay\n\n  Keep this window open while you stream. Close it to stop.\n`);
  engine.start(); open();
  if (settings.data.token) discord.login(settings.data.token).catch(() => {});
});
process.on('unhandledRejection', (e) => log('unexpected', e?.stack ?? e));
const stop = () => { discord.logout().finally(() => process.exit(0)); setTimeout(() => process.exit(0), 1500); };
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, stop);
if (APP) process.stdin.on('close', stop).resume(); // the app holds this open for as long as it runs
