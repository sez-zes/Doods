// Voice source: two pretend callers, played through exactly the same path as real voices.
// "Speakers" adds the first voice, quieter and late, into the second caller's mic.
import fs from 'node:fs';
import { FRAME } from './voice.js';

const load = (name) => {
  const b = fs.readFileSync(new URL(`../demo/${name}`, import.meta.url)).subarray(44);
  return Float32Array.from({ length: b.length >> 1 }, (_, i) => b.readInt16LE(i * 2) / 32768);
};
const PAUSE = 24000;

export class DemoSource {
  on = false; speakers = false;
  #timer;
  constructor(engine, emit) { this.engine = engine; this.emit = emit; }

  start() {
    if (this.on) return;
    this.on = true;
    const one = load('a16.wav').subarray(0, 160000), two = load('b16.wav').subarray(0, 128000);
    // One talks, then two talks, then both at once.
    const A = new Float32Array(one.length * 2 + two.length + PAUSE * 3), B = new Float32Array(A.length);
    A.set(one, 0); B.set(two, one.length + PAUSE);
    const both = one.length + two.length + PAUSE * 2;
    A.set(one, both); B.set(two, both);
    this.emit('person', { id: 'demo-1', name: 'Pretend Alex', muted: false });
    this.emit('person', { id: 'demo-2', name: 'Pretend Sam', muted: false });
    let at = 0, next = performance.now();
    this.#timer = setInterval(() => {
      const now = performance.now();
      if (now - next > 500) next = now;
      for (; now >= next; next += 20) {
        const a = A.slice(at, at + FRAME), b = B.slice(at, at + FRAME);
        if (this.speakers) for (let i = 0; i < FRAME; i++) b[i] += 0.2 * (A[at + i - 3200] ?? 0) + 0.08 * (A[at + i - 3660] ?? 0);
        this.engine.push('demo-1', a); this.engine.push('demo-2', b);
        at = at + FRAME * 2 > A.length ? 0 : at + FRAME;
      }
    }, 8);
  }

  stop() {
    if (!this.on) return;
    this.on = false; clearInterval(this.#timer);
    this.emit('gone', 'demo-1'); this.emit('gone', 'demo-2');
  }
}
