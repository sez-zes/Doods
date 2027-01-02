import fs from 'node:fs';
import path from 'node:path';
import { createWriteStream } from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { Worker } from 'node:worker_threads';
import { EventEmitter } from 'node:events';
import { RATE, FRAME } from './voice.js';

const MODEL_NAME = 'sherpa-onnx-whisper-tiny';
const MODEL_URL = 'https://huggingface.co/csukuangfj/sherpa-onnx-whisper-tiny/resolve/main';
const MODEL_FILES = ['tiny-encoder.int8.onnx', 'tiny-decoder.int8.onnx', 'tiny-tokens.txt'];
const SPEECH = 0.1;
const END_SILENCE_FRAMES = 25; // 500 ms
const MAX_UTTERANCE_FRAMES = 450; // 9 seconds, below Whisper's 30 second limit

async function downloadModelFile(file, destination) {
  const response = await fetch(`${MODEL_URL}/${file}?download=true`, { signal: AbortSignal.timeout(240_000) });
  if (!response.ok || !response.body) throw new Error(`Could not download speech model file ${file} (HTTP ${response.status}).`);
  const temporary = `${destination}.download`;
  try {
    await pipeline(Readable.fromWeb(response.body), createWriteStream(temporary));
    fs.renameSync(temporary, destination);
  } catch (error) {
    fs.rmSync(temporary, { force: true });
    throw error;
  }
}

function hasKeyword(text, keyword) {
  const haystack = String(text ?? '').normalize('NFKC').toLocaleLowerCase();
  const needle = String(keyword ?? '').trim().normalize('NFKC').toLocaleLowerCase();
  if (!needle) return false;
  const isWord = (char) => char !== undefined && /[\p{L}\p{M}\p{N}_]/u.test(char);
  let from = 0, at;
  while ((at = haystack.indexOf(needle, from)) !== -1) {
    const before = [...haystack.slice(0, at)].at(-1), after = [...haystack.slice(at + needle.length)][0];
    if (!isWord(before) && !isWord(after)) return true;
    from = at + needle.length;
  }
  return false;
}

/** Collect short utterances in memory and transcribe locally with multilingual Whisper. */
export class KeywordGate extends EventEmitter {
  #modelRoot; #modelDir; #worker = null; #loading = null; #log;
  #callers = new Map(); #keyword = 'friend'; #nextJob = 0; #jobs = new Map();
  ready = false; loading = false; error = null;

  constructor(modelRoot, log = () => {}) {
    super(); this.#modelRoot = modelRoot; this.#modelDir = path.join(modelRoot, MODEL_NAME); this.#log = log;
  }
  get status() { return { ready: this.ready, loading: this.loading, error: this.error }; }
  setKeyword(value) { this.#keyword = String(value ?? '').trim(); }

  async load() {
    if (this.ready) return;
    if (this.#loading) return this.#loading;
    this.loading = true; this.error = null; this.emit('status');
    this.#loading = (async () => {
      try {
        fs.mkdirSync(this.#modelRoot, { recursive: true });
        fs.mkdirSync(this.#modelDir, { recursive: true });
        const files = MODEL_FILES.map((file) => path.join(this.#modelDir, file));
        for (let i = 0; i < files.length; i++) if (!fs.existsSync(files[i])) await downloadModelFile(MODEL_FILES[i], files[i]);
        this.#worker = new Worker(new URL('./keyword-worker.js', import.meta.url), {
          workerData: { encoder: files[0], decoder: files[1], tokens: files[2] },
        });
        await new Promise((resolve, reject) => {
          const onMessage = (message) => {
            if (message.type === 'ready') { this.#worker.off('message', onMessage); resolve(); }
            if (message.type === 'error') { this.#worker.off('message', onMessage); reject(new Error(message.error)); }
          };
          this.#worker.on('message', onMessage);
          this.#worker.once('error', reject);
        });
        this.#worker.on('message', (message) => {
          if (message.type !== 'transcript') return;
          const job = this.#jobs.get(message.job); this.#jobs.delete(message.job);
          if (job && this.#callers.has(job.id) && hasKeyword(message.text, this.#keyword)) this.emit('keyword', job.id);
        });
        this.#worker.on('error', (error) => { this.error = error.message; this.#log('keyword worker error', error.message); this.emit('status'); });
        this.ready = true;
      } catch (e) {
        this.error = e.message; this.#worker?.terminate(); this.#worker = null; throw e;
      } finally { this.loading = false; this.#loading = null; this.emit('status'); }
    })();
    return this.#loading;
  }

  setCallers(ids) {
    const wanted = new Set(ids);
    for (const id of this.#callers.keys()) if (!wanted.has(id)) this.#callers.delete(id);
    for (const id of wanted) if (!this.#callers.has(id)) this.#callers.set(id, { pre: [], frames: [], active: false, quiet: 0 });
  }

  push(id, samples, level) {
    const person = this.#callers.get(id);
    if (!person || !this.ready || !this.#worker) return;
    const frame = new Float32Array(samples);
    if (level > SPEECH) {
      if (!person.active) { person.active = true; person.frames = [...person.pre]; }
      person.frames.push(frame); person.quiet = 0;
      if (person.frames.length >= MAX_UTTERANCE_FRAMES) this.#submit(id, person);
    } else if (person.active) {
      person.frames.push(frame);
      if (++person.quiet >= END_SILENCE_FRAMES) this.#submit(id, person);
    } else {
      person.pre.push(frame);
      if (person.pre.length > 12) person.pre.shift(); // 240 ms pre-roll
    }
  }

  #submit(id, person) {
    const frames = person.frames;
    person.frames = []; person.active = false; person.quiet = 0;
    if (frames.length < 15) return;
    const samples = new Float32Array(frames.length * FRAME);
    frames.forEach((frame, i) => samples.set(frame, i * FRAME));
    const job = ++this.#nextJob;
    this.#jobs.set(job, { id });
    this.#worker.postMessage({ type: 'transcribe', job, samples }, [samples.buffer]);
  }
}
