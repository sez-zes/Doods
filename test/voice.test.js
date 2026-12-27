import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { VoiceEngine, FRAME, RATE } from '../src/voice.js';
import { createDecoder } from '../src/decoder.js';

const load = (f) => { const b = fs.readFileSync(new URL(f, import.meta.url)).subarray(44); return Float32Array.from({ length: b.length >> 1 }, (_, i) => b.readInt16LE(i * 2) / 32768); };
const A = load('../demo/a16.wav').subarray(0, 160000), B = load('../demo/b16.wav').subarray(0, 160000);
const SECONDS = 10, TICKS = SECONDS * 50;

/** Feed one track per person, return the share of time each mouth moved. */
function run(tracks, setup = () => {}) {
  const e = new VoiceEngine(); setup(e);
  const people = tracks.map((_, i) => e.add(String(i))), moved = tracks.map(() => 0);
  for (let t = 0; t < TICKS; t++) {
    tracks.forEach((x, i) => { if (x) e.push(String(i), x.slice(t * FRAME, (t + 1) * FRAME)); });
    e.step();
    people.forEach((p, i) => { if (p.level > 0.1) moved[i]++; });
  }
  return moved.map((m) => m / TICKS);
}
const echo = (x, gain, ms) => { const d = (ms * RATE) / 1000; return Float32Array.from(x, (_, i) => gain * (x[i - d] ?? 0) + gain * 0.4 * (x[i - d - 400] ?? 0)); };

test('one voice never moves anybody else, for every seat in a group of ten', () => {
  for (let who = 0; who < 10; who++) {
    const moved = run(Array.from({ length: 10 }, (_, i) => (i === who ? A : null)));
    moved.forEach((m, i) => (i === who ? assert.ok(m > 0.6) : assert.equal(m, 0)));
  }
});
test('two people talking at once both move', () => {
  const [a, b] = run([A, B]);
  assert.ok(a > 0.6 && b > 0.55, `${a} ${b}`);
});
test('a voice leaking into another mic is ignored', () => {
  for (const [gain, ms] of [[0.3, 120], [0.3, 300], [0.1, 200]]) {
    const leaky = echo(A, gain, ms);
    const [a, b] = run([A, leaky]), [, without] = run([A, leaky], (e) => (e.leakFilter = false));
    assert.ok(a > 0.6, `talker ${a}`); assert.ok(b < 0.1, `leak ${b}`); assert.ok(without > 0.3, `unfiltered ${without}`);
  }
});
test('muted people stay still', () => {
  const e = new VoiceEngine(); const p = e.add('x'); p.muted = true;
  for (let t = 0; t < 100; t++) { e.push('x', A.slice(t * FRAME, (t + 1) * FRAME)); e.step(); assert.equal(p.level, 0); }
});
test('steady background noise is learned within a few seconds', () => {
  const e = new VoiceEngine(); const p = e.add('x'); let late = 0;
  for (let t = 0; t < 500; t++) {
    e.push('x', Float32Array.from({ length: FRAME }, () => (Math.random() - 0.5) * 0.02)); e.step();
    if (t > 300 && p.level > 0) late++;
  }
  assert.equal(late, 0);
});
test('20 people can be decoded at once without mixing', async () => {
  // Packets are 48 kHz stereo Opus, as Discord sends: each has a 2 byte length in front.
  const file = fs.readFileSync(new URL('./speech.packets', import.meta.url)), packets = [];
  for (let at = 0; at < file.length;) { const n = file.readUInt16LE(at); packets.push(file.subarray(at + 2, at + 2 + n)); at += 2 + n; }
  const energy = new Array(20).fill(0), frames = new Array(20).fill(0);
  const decoders = await Promise.all(energy.map((_, i) => createDecoder((x) => { frames[i]++; for (const v of x) energy[i] += v * v; })));
  const silence = Buffer.from([0xf8, 0xff, 0xfe]);
  for (const packet of packets) decoders.forEach((d, i) => assert.equal(d.decode(i % 2 ? silence : packet), null));
  energy.forEach((e, i) => { assert.equal(frames[i], packets.length); i % 2 ? assert.ok(e < 1e-6) : assert.ok(e > 1); });
  assert.ok(decoders[0].decode(Buffer.from([0xff, 0xff, 1, 2])), 'a damaged packet reports an error');
  decoders.forEach((d) => d.free());
});
