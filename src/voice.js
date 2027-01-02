// Turns each person's own audio into mouth movement.
// Every person has separate state. The only thing that crosses between people is the
// leak check, and it can only ever close a mouth, never open one.
import { EventEmitter } from 'node:events';

export const RATE = 16000;
export const FRAME = 320; // 20 ms, one Discord packet
const TICK = 20;

const BAND_EDGES = [0, 250, 500, 900, 1500, 2400, 4000, 7000];
const BANDS = BAND_EDGES.length - 1;
const WINDOW = 25;   // compare the last 0.5 s
const MIN_LAG = 2;   // an echo always arrives after the original...
const MAX_LAG = 30;  // ...and within 0.6 s
const HISTORY = WINDOW + MAX_LAG + 1;
const LEAK_ON = 0.6, LEAK_OFF = 0.5;
const SILENT = new Float32Array(FRAME);

// ---- small DSP helpers ----
const N = 512;
const HANN = Float32Array.from({ length: FRAME }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (FRAME - 1)));
const COS = Float32Array.from({ length: N / 2 }, (_, i) => Math.cos((2 * Math.PI * i) / N));
const SIN = Float32Array.from({ length: N / 2 }, (_, i) => Math.sin((2 * Math.PI * i) / N));
const REV = Uint16Array.from({ length: N }, (_, i) => { let r = 0; for (let b = 0; b < 9; b++) r |= ((i >> b) & 1) << (8 - b); return r; });
const re = new Float32Array(N), im = new Float32Array(N);

function bandLevels(x) {
  re.fill(0); im.fill(0);
  for (let i = 0; i < FRAME; i++) re[REV[i]] = x[i] * HANN[i];
  for (let size = 2; size <= N; size *= 2) {
    const half = size / 2, step = N / size;
    for (let i = 0; i < N; i += size) for (let j = 0; j < half; j++) {
      const c = COS[j * step], s = SIN[j * step], a = i + j, b = a + half;
      const tr = re[b] * c + im[b] * s, ti = im[b] * c - re[b] * s;
      re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
    }
  }
  const out = new Float32Array(BANDS);
  for (let b = 0; b < BANDS; b++) {
    const lo = Math.ceil((BAND_EDGES[b] * N) / RATE), hi = Math.ceil((BAND_EDGES[b + 1] * N) / RATE);
    let e = 0;
    for (let k = lo; k < hi; k++) e += re[k] * re[k] + im[k] * im[k];
    out[b] = 10 * Math.log10(e / (hi - lo) + 1e-5);
  }
  return out;
}

export function loudness(x) {
  let e = 0;
  for (const v of x) e += v * v;
  return 10 * Math.log10(e / x.length + 1e-12);
}

// Find the two main resonances of the mouth (formants) with linear prediction.
const ORDER = 16;
function formants(x) {
  const y = new Float64Array(x.length);
  for (let i = 1; i < x.length; i++) y[i] = (x[i] - 0.95 * x[i - 1]) * (0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (x.length - 1)));
  const r = new Float64Array(ORDER + 1);
  for (let k = 0; k <= ORDER; k++) for (let i = k; i < y.length; i++) r[k] += y[i] * y[i - k];
  if (r[0] < 1e-9) return null;
  r[0] *= 1.0005;
  const a = new Float64Array(ORDER + 1); a[0] = 1;
  let err = r[0];
  for (let i = 1; i <= ORDER; i++) {
    let k = r[i];
    for (let j = 1; j < i; j++) k += a[j] * r[i - j];
    k = -k / err;
    const prev = a.slice();
    for (let j = 1; j < i; j++) a[j] = prev[j] + k * prev[i - j];
    a[i] = k; err *= 1 - k * k;
  }
  const gain = (hz) => {
    let c = 0, s = 0; const w = (2 * Math.PI * hz) / RATE;
    for (let j = 0; j <= ORDER; j++) { c += a[j] * Math.cos(w * j); s += a[j] * Math.sin(w * j); }
    return 1 / (c * c + s * s);
  };
  const peaks = [];
  let p0 = gain(180), p1 = gain(210);
  for (let hz = 240; hz <= 3200; hz += 30) {
    const p2 = gain(hz);
    if (p1 > p0 && p1 >= p2) peaks.push(hz - 30);
    p0 = p1; p1 = p2;
  }
  return peaks.length ? { f1: peaks[0], f2: peaks.find((p) => p > peaks[0] + 200) ?? peaks[0] + 600 } : null;
}

export function mouthShape(samples, bands) {
  const hiss = Math.max(bands[5], bands[6]) - Math.max(bands[0], bands[1], bands[2]);
  if (hiss > 3) return 'ee'; // s, sh, f: teeth together
  const f = formants(samples);
  if (!f) return 'eh';
  if (f.f1 > 620) return 'ah';
  if (f.f2 > 1750) return f.f1 < 420 ? 'ee' : 'eh';
  if (f.f2 < 1250) return 'oh';
  return 'eh';
}

// ---- one person ----
class Person {
  constructor(id) {
    this.id = id;
    this.muted = false;
    this.sensitivity = 0;            // dB, set by the user
    this.queue = [];
    this.previous = SILENT;
    this.bands = [];                 // recent history, newest last
    this.db = -120; this.floor = -70; this.peak = -25;
    this.lastLoud = -1e9;
    this.open = 0;                   // ticks the gate stays open
    this.leak = false; this.leakScore = 0;
    this.level = 0; this.mouth = 'rest'; this.candidate = 'rest'; this.held = 0;
    this.stats = { frames: 0, talking: 0, blocked: 0 };
  }
}

export class VoiceEngine extends EventEmitter {
  people = new Map();
  leakFilter = true;
  #timer; #next = 0; #tick = 0;

  add(id) { if (!this.people.has(id)) this.people.set(id, new Person(id)); return this.people.get(id); }
  remove(id) { this.people.delete(id); }
  clear() { this.people.clear(); }

  /** One 20 ms frame of one person's audio: 320 samples, -1 to 1. */
  push(id, samples) {
    const p = this.people.get(id);
    if (!p) return;
    p.queue.push(samples); p.stats.frames++;
    if (p.queue.length > 5) p.queue.splice(0, p.queue.length - 2); // never fall behind the live voice
  }

  start() {
    this.#next = performance.now();
    this.#timer = setInterval(() => {
      const now = performance.now();
      if (now - this.#next > 500) this.#next = now;   // PC was asleep or busy
      while (now >= this.#next) { this.step(); this.#next += TICK; }
    }, 8);
  }
  stop() { clearInterval(this.#timer); }

  step() {
    this.#tick++;
    for (const p of this.people.values()) {
      p.frame = p.muted ? (p.queue.length = 0, SILENT) : p.queue.shift() ?? SILENT;
      p.db = loudness(p.frame);
      p.bands.push(bandLevels(p.frame));
      if (p.bands.length > HISTORY) p.bands.shift();
    }
    const out = [];
    for (const p of this.people.values()) {
      const was = p.level;
      this.#listen(p);
      this.emit('frame', p.id, p.frame, p.level);
      if (p.level || was) out.push({ id: p.id, level: Math.round(p.level * 100) / 100, mouth: p.mouth });
    }
    if (out.length) this.emit('move', out);
  }

  #listen(p) {
    // Learn this person's background noise and normal volume.
    if (p.db > -90) p.floor = p.db < p.floor ? p.db : Math.min(-35, p.floor + 0.1);
    const gate = Math.max(-50, p.floor + 9) - p.sensitivity;
    const loud = p.db > gate;
    p.peak = loud ? Math.max(p.db, p.peak - 0.03) : p.peak;
    p.open = loud ? 4 : Math.max(0, p.open - 1);

    if (!p.open) { p.leakScore *= 0.9; if (p.leakScore < LEAK_OFF) p.leak = false; }
    else if (this.#tick % 2 === 0) {
      p.leakScore = this.leakFilter ? this.#echoOfOthers(p) : 0;
      p.leak = p.leakScore > (p.leak ? LEAK_OFF : LEAK_ON);
    }
    if (loud) { p.lastLoud = this.#tick; p.stats.talking++; if (p.leak) p.stats.blocked++; }

    if (!p.open || p.leak) { p.level = 0; p.mouth = p.candidate = 'rest'; p.held = 0; }
    else if (!loud) { p.level = 0.06; p.mouth = 'mm'; }      // short gap inside a word
    else {
      const range = Math.max(12, p.peak - gate);
      p.level = Math.min(1, 0.15 + (0.85 * (p.db - gate)) / range);
      const both = new Float32Array(FRAME * 2); both.set(p.previous); both.set(p.frame, FRAME);
      const shape = p.level < 0.22 ? 'mm' : mouthShape(both, p.bands.at(-1));
      // Hold each shape at least 4 frames (80 ms), so the mouth reads clearly instead of flickering.
      if (p.mouth === 'rest' || (shape === p.candidate && p.held >= 4)) { if (shape !== p.mouth) p.held = 0; p.mouth = shape; }
      p.candidate = shape; p.held++;
    }
    p.previous = p.frame;
  }

  // How closely does this mic match what somebody else said a moment EARLIER? 0 to 1.
  // If the match is just as good the other way round, this person is the original, not the echo.
  #echoOfOthers(p) {
    let best = 0;
    for (const o of this.people.values()) {
      if (o === p || this.#tick - o.lastLoud > HISTORY) continue;
      const score = follows(p.bands, o.bands);
      if (score > best && score > follows(o.bands, p.bands)) best = score;
    }
    return best;
  }
}

/** Best match (0 to 1) between the last half second of `late` and earlier stretches of `early`. */
function follows(late, early) {
  const win = Math.min(WINDOW, late.length);
  if (win < 8) return 0;
  const start = late.length - win;
  const mean = (rows, from) => { const m = new Float32Array(BANDS); for (let i = 0; i < win; i++) for (let b = 0; b < BANDS; b++) m[b] += rows[from + i][b] / win; return m; };
  const ml = mean(late, start);
  let nl = 0;
  for (let i = 0; i < win; i++) for (let b = 0; b < BANDS; b++) nl += (late[start + i][b] - ml[b]) ** 2;
  let best = 0;
  for (let lag = MIN_LAG; lag <= MAX_LAG; lag++) {
    const from = early.length - win - lag;
    if (from < 0) break;
    const me = mean(early, from);
    let ne = 0, both = 0;
    for (let i = 0; i < win; i++) for (let b = 0; b < BANDS; b++) {
      const e = early[from + i][b] - me[b];
      ne += e * e; both += e * (late[start + i][b] - ml[b]);
    }
    best = Math.max(best, both / Math.sqrt(ne * nl + 1e-6));
  }
  return best;
}
