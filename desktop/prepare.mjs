// Fills desktop/engine with everything the Windows app runs: our code, its packages and Node.js.
// Usage: node desktop/prepare.mjs   (then: npx @tauri-apps/cli@2 build)
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

// The same Node.js, with the same checksum, that start.bat downloads.
const bat = fs.readFileSync(new URL('../start.bat', import.meta.url), 'utf8');
const VERSION = bat.match(/VER=(node-(v[\d.]+)-win-x64)/), SHA256 = bat.match(/[0-9a-f]{64}/)[0];

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.dirname(here);
const engine = path.join(here, 'engine'), cache = path.join(here, 'cache');
fs.rmSync(engine, { recursive: true, force: true });
fs.mkdirSync(engine); fs.mkdirSync(cache, { recursive: true });
for (const f of ['src', 'web', 'demo', 'package.json', 'package-lock.json']) fs.cpSync(path.join(root, f), path.join(engine, f), { recursive: true });
execSync('npm ci --omit=dev --os=win32 --cpu=x64 --ignore-scripts --no-audit --no-fund', { cwd: engine, stdio: 'inherit' });

// Packages carry type files and source maps that are never used at run time.
for (const f of fs.readdirSync(path.join(engine, 'node_modules'), { recursive: true })) {
  if (/\.(d\.[cm]?ts|map|md)$/.test(f) && !/licen[cs]e/i.test(f)) fs.rmSync(path.join(engine, 'node_modules', f), { force: true });
}

const zip = path.join(cache, `${VERSION[1]}.zip`);
if (!fs.existsSync(zip)) execSync(`curl -sSfL -o "${zip}" https://nodejs.org/dist/${VERSION[2]}/${VERSION[1]}.zip`, { stdio: 'inherit' });
if (createHash('sha256').update(fs.readFileSync(zip)).digest('hex') !== SHA256) { fs.rmSync(zip); throw new Error('The Node.js download is damaged. Run this again.'); }
const unzip = process.platform === 'win32' ? `tar -xf "${zip}" -C "${cache}"` : `unzip -qo "${zip}" -d "${cache}"`;
execSync(unzip, { stdio: 'inherit' });
for (const f of ['node.exe', 'LICENSE']) fs.copyFileSync(path.join(cache, VERSION[1], f), path.join(engine, f === 'LICENSE' ? 'node-LICENSE.txt' : f));
console.log('desktop/engine is ready');
