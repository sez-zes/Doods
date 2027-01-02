import fs from 'node:fs';
import path from 'node:path';

/** Settings live in data/settings.json on this PC, including the bot token. */
export class Settings {
  constructor(dir) {
    this.file = path.join(dir, 'settings.json');
    fs.mkdirSync(dir, { recursive: true });
    this.data = { token: null, leakFilter: true, companionKeyword: 'friend', theme: { mode: 'system', colour: '#ffc83d' }, cast: {} };
    try { Object.assign(this.data, JSON.parse(fs.readFileSync(this.file, 'utf8'))); }
    catch (e) { if (e.code !== 'ENOENT') { fs.copyFileSync(this.file, this.file + '.broken'); } }
  }
  save() {
    fs.writeFileSync(this.file + '.tmp', JSON.stringify(this.data, null, 2), { mode: 0o600 });
    fs.renameSync(this.file + '.tmp', this.file);
  }
}
