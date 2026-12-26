// Records up to 28 seconds of somebody's story. Starts on its own, and stops when the person has clearly finished.
// People pause to remember things, so we wait a good while before deciding they are done.
const RATE = 16_000;
const END_SILENCE = 2.5; // seconds of quiet after speech that ends the answer
const GIVE_UP = 9; // seconds with no speech at all
const MAX_SECONDS = 28; // Saaras takes up to 30 seconds per request

function toWav(chunks, fromRate) {
  const total = chunks.reduce((n, c) => n + c.length, 0);
  const all = new Float32Array(total);
  let at = 0;
  for (const c of chunks) { all.set(c, at); at += c.length; }
  const step = fromRate / RATE;
  const n = Math.floor(total / step);
  const view = new DataView(new ArrayBuffer(44 + n * 2));
  const ascii = (o, s) => [...s].forEach((ch, i) => view.setUint8(o + i, ch.charCodeAt(0)));
  ascii(0, 'RIFF'); view.setUint32(4, 36 + n * 2, true); ascii(8, 'WAVEfmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, RATE, true); view.setUint32(28, RATE * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  ascii(36, 'data'); view.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    // Average the samples that fold into this one, which also softens aliasing.
    const a = Math.floor(i * step), b = Math.max(a + 1, Math.floor((i + 1) * step));
    let sum = 0;
    for (let j = a; j < b; j++) sum += all[j];
    const s = Math.max(-1, Math.min(1, sum / (b - a)));
    view.setInt16(44 + i * 2, s * 32767, true);
  }
  return new Blob([view], { type: 'audio/wav' });
}

export class Recorder {
  async open(ctx) {
    this.ctx = ctx;
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } });
    await ctx.audioWorklet.addModule('./recorder-worklet.js');
    this.node = new AudioWorkletNode(ctx, 'tap', { numberOfOutputs: 0 });
    ctx.createMediaStreamSource(this.stream).connect(this.node);
  }

  /** Resolves with a WAV blob, or null if nobody spoke. `onLevel` gets 0 to 1 for the animation. */
  record(onLevel, { most = MAX_SECONDS } = {}) {
    const chunks = [];
    const rate = this.ctx.sampleRate;
    let elapsed = 0, quiet = 0, floor = 0.01, spoke = 0;
    return new Promise((resolve) => {
      const finish = (keep) => {
        this.node.port.onmessage = null;
        this.stop = () => {};
        onLevel(0);
        resolve(keep ? toWav(chunks, rate) : null);
      };
      this.stop = () => finish(spoke > 0.2);
      this.node.port.onmessage = ({ data }) => {
        const dt = data.length / rate;
        let sum = 0;
        for (const s of data) sum += s * s;
        const rms = Math.sqrt(sum / data.length);
        const loud = rms > Math.max(0.012, floor * 3);
        if (!loud) floor = floor * 0.98 + rms * 0.02;
        chunks.push(data);
        elapsed += dt;
        if (loud) { spoke += dt; quiet = 0; } else quiet += dt;
        onLevel(Math.min(1, rms * 8));
        if (elapsed > most) finish(spoke > 0.2);
        else if (spoke > 0.2 && quiet > END_SILENCE) finish(true);
        else if (spoke <= 0.2 && elapsed > GIVE_UP) finish(false);
      };
    });
  }

  stop() {}

  close() { this.stream?.getTracks().forEach((t) => t.stop()); }
}
