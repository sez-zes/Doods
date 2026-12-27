import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { AvatarStore } from '../src/avatars.js';

const png = (extra = '') => 'data:image/png;base64,' + Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), Buffer.from(extra)]).toString('base64');
const folder = () => fs.mkdtempSync(path.join(os.tmpdir(), 'doods-'));

test('saved avatars survive a restart, and editing drops removed pictures', () => {
  const dir = folder(), a = new AvatarStore(dir);
  const id = a.save({ name: ' Spud ', motion: 'sway', width: 100, height: 200, crop: { x: 10, y: 20, w: 50, h: 100 }, pictures: { rest: png('1'), ah: png('2') } });
  const [d] = new AvatarStore(dir).list();
  assert.deepEqual([d.id, d.name, d.motion, d.mouth, d.pictures], [id, 'Spud', 'sway', null, ['rest', 'ah']]);
  a.save({ id, name: 'Spud', pictures: { rest: png('3') } });
  assert.equal(a.picture(id, 'ah'), null); assert.equal(fs.existsSync(path.join(dir, id, 'ah.png')), false);
  a.remove(id); assert.deepEqual(new AvatarStore(dir).list(), []);
});
test('bad input is refused or put back in range', () => {
  const a = new AvatarStore(folder());
  assert.throws(() => a.save({ pictures: {} }), /Add a picture/);
  assert.throws(() => a.save({ pictures: { rest: 'data:image/png;base64,PHN2Zz4=' } }), /could not be read/);
  assert.throws(() => a.save({ id: '../../etc', pictures: { rest: png() } }), /no longer exists/);
  a.save({ motion: 'explode', width: -5, crop: { x: 'a' }, mouth: { x: 9, cover: 'url(x)' }, pictures: { rest: png() } });
  const [d] = a.list();
  assert.deepEqual([d.motion, d.width, d.crop.x, d.mouth.x, d.mouth.cover], ['bounce', 1, 0, 1, null]);
});
test('one damaged avatar folder does not hide the others', () => {
  const dir = folder(); new AvatarStore(dir).save({ name: 'Good', pictures: { rest: png() } });
  fs.mkdirSync(path.join(dir, 'my-00000000')); fs.writeFileSync(path.join(dir, 'my-00000000', 'avatar.json'), '{');
  assert.deepEqual(new AvatarStore(dir).list().map((d) => d.name), ['Good']);
});
test('a character made from parts is saved as a recipe, without pictures', () => {
  const dir = folder(), a = new AvatarStore(dir);
  const id = a.save({ name: 'Rio', motion: 'float', recipe: { style: '3d', face: 'round', hat: '../x', nose: 5, extras: ['blush', '<b>'], colours: { skin: '#E0A070', hair: 'url(x)' } } });
  const [d] = new AvatarStore(dir).list();
  assert.deepEqual([d.id, d.name, d.motion, d.pictures], [id, 'Rio', 'float', []]);
  assert.deepEqual(d.recipe, { style: '3d', face: 'round', extras: ['blush'], colours: { skin: '#E0A070' } });
  assert.deepEqual(fs.readdirSync(path.join(dir, id)), ['avatar.json']);
});
