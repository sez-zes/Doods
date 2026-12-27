// Avatars people made themselves. Each one is a folder in data/avatars with
// avatar.json and its pictures, so it can be copied to another PC as it is.
// Characters put together in the app have no pictures, only a recipe of parts.
import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';

export const SLOTS = ['rest', 'blink', 'mm', 'eh', 'ah', 'oh', 'ee'];
export const MOTIONS = ['bounce', 'squash', 'sway', 'shake', 'float'];
const ID = /^my-[0-9a-f]{8}$/;
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const MAX_PICTURE = 8_000_000;

const number = (v, low, high, normal) => (Number.isFinite(v) ? Math.max(low, Math.min(high, v)) : normal);

/** Which parts a character is made of. The pages know the parts; here only the shape is checked. */
function cleanRecipe(r) {
  const word = (v) => typeof v === 'string' && /^[a-z0-9]{1,20}$/.test(v), key = (k) => /^[a-z]{1,20}$/.test(k), out = {};
  for (const [k, v] of Object.entries(r).slice(0, 40)) if (key(k) && word(v)) out[k] = v;
  out.extras = Array.isArray(r.extras) ? r.extras.filter(word).slice(0, 20) : [];
  out.colours = Object.fromEntries(Object.entries(r.colours ?? {}).slice(0, 20).filter(([k, v]) => key(k) && /^#[0-9a-f]{6}$/i.test(v)));
  return out;
}

function clean(d) {
  const looks = { name: String(d.name ?? '').trim().slice(0, 40) || 'My avatar', motion: MOTIONS.includes(d.motion) ? d.motion : 'bounce' };
  if (d.recipe && typeof d.recipe === 'object') return { ...looks, recipe: cleanRecipe(d.recipe) };
  const mouth = d.mouth && {
    x: number(d.mouth.x, 0, 1, 0.5), y: number(d.mouth.y, 0, 1, 0.5),
    size: number(d.mouth.size, 0.1, 5, 1), tilt: number(d.mouth.tilt, -90, 90, 0),
    cover: /^#[0-9a-f]{6}$/i.test(d.mouth.cover) ? d.mouth.cover : null,
  };
  const width = number(d.width, 1, 4000, 1000), height = number(d.height, 1, 4000, 1000);
  const c = d.crop ?? {};
  const x = number(c.x, 0, width - 1, 0), y = number(c.y, 0, height - 1, 0);
  return {
    ...looks,
    mouth: mouth || null, width, height,
    crop: { x, y, w: number(c.w, 1, width - x, width - x), h: number(c.h, 1, height - y, height - y) },
  };
}

export class AvatarStore {
  #all = new Map();

  constructor(dir, log = () => {}) {
    this.dir = dir;
    fs.mkdirSync(dir, { recursive: true });
    for (const id of fs.readdirSync(dir).filter((f) => ID.test(f))) {
      try {
        const d = JSON.parse(fs.readFileSync(path.join(dir, id, 'avatar.json'), 'utf8'));
        const pictures = SLOTS.filter((s) => fs.existsSync(path.join(dir, id, `${s}.png`)));
        if (!d.recipe && !pictures.includes('rest')) throw new Error('rest.png is missing');
        this.#all.set(id, { id, ...clean(d), pictures, rev: number(d.rev, 0, Infinity, 0) });
      } catch (e) { log('could not read avatar', id, e.message); }
    }
  }

  has(id) { return this.#all.has(id); }
  list() { return [...this.#all.values()].sort((a, b) => a.name.localeCompare(b.name)); }

  /** `pictures` maps each slot to a PNG data URL. Slots that are left out are removed. */
  save({ id, pictures, ...details }) {
    if (id !== undefined && !this.has(id)) throw new Error('That avatar no longer exists.');
    const files = new Map();
    for (const slot of SLOTS) {
      if (details.recipe || !pictures?.[slot]) continue;
      const data = Buffer.from(String(pictures[slot]).replace(/^data:image\/png;base64,/, ''), 'base64');
      if (!data.subarray(0, 8).equals(PNG)) throw new Error('One of the pictures could not be read.');
      if (data.length > MAX_PICTURE) throw new Error('One of the pictures is too large.');
      files.set(slot, data);
    }
    if (!details.recipe && !files.has('rest')) throw new Error('Add a picture first.');

    id ??= `my-${randomBytes(4).toString('hex')}`;
    const avatar = { ...clean(details), rev: Date.now() };
    const folder = path.join(this.dir, id);
    fs.mkdirSync(folder, { recursive: true });
    for (const slot of SLOTS) {
      const file = path.join(folder, `${slot}.png`);
      if (files.has(slot)) fs.writeFileSync(file, files.get(slot)); else fs.rmSync(file, { force: true });
    }
    fs.writeFileSync(path.join(folder, 'avatar.json'), JSON.stringify(avatar, null, 2));
    this.#all.set(id, { id, ...avatar, pictures: [...files.keys()] });
    return id;
  }

  remove(id) {
    if (!this.has(id)) return;
    this.#all.delete(id);
    fs.rmSync(path.join(this.dir, id), { recursive: true, force: true });
  }

  picture(id, slot) {
    return this.#all.get(id)?.pictures.includes(slot) ? fs.readFileSync(path.join(this.dir, id, `${slot}.png`)) : null;
  }
}
