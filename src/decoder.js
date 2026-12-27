import { OpusDecoder } from 'opus-decoder';
import { FRAME, RATE } from './voice.js';

/** Opus packets in, 20 ms mono frames out. Each person gets their own, with its own memory. */
export async function createDecoder(onFrame) {
  const opus = new OpusDecoder({ sampleRate: RATE, channels: 2 });
  await opus.ready;
  return {
    /** Returns an error message, or null when it worked. */
    decode(packet) {
      const { channelData: [left, right], samplesDecoded, errors } = opus.decodeFrame(packet);
      for (let at = 0; at + FRAME <= samplesDecoded; at += FRAME) {
        const x = new Float32Array(FRAME);
        for (let i = 0; i < FRAME; i++) x[i] = (left[at + i] + right[at + i]) / 2;
        onFrame(x);
      }
      return errors?.length ? errors[0].message : null;
    },
    free: () => opus.free(),
  };
}
