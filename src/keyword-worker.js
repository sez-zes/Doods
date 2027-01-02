import { parentPort, workerData } from 'node:worker_threads';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);

let recognizer;
try {
  const { createOfflineRecognizer } = require('sherpa-onnx');
  recognizer = createOfflineRecognizer({
    modelConfig: {
      whisper: { encoder: workerData.encoder, decoder: workerData.decoder, language: '', task: 'transcribe' },
      tokens: workerData.tokens, numThreads: 1, provider: 'cpu',
    },
    decodingMethod: 'greedy_search',
  });
  parentPort.postMessage({ type: 'ready' });
} catch (error) { parentPort.postMessage({ type: 'error', error: error.message }); }

parentPort.on('message', ({ type, job, samples }) => {
  if (type !== 'transcribe' || !recognizer) return;
  const stream = recognizer.createStream();
  try {
    stream.acceptWaveform(16000, samples);
    recognizer.decode(stream);
    parentPort.postMessage({ type: 'transcript', job, text: recognizer.getResult(stream).text ?? '' });
  } catch (error) { parentPort.postMessage({ type: 'transcript', job, text: '', error: error.message }); }
  finally { stream.free(); }
});
