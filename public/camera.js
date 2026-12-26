// Films a canvas together with its sound, in a format that X and LinkedIn take where the browser has one.
const TYPES = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.42E028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'];

export class Camera {
  constructor(canvas, sound, bits = 6_000_000) {
    const type = TYPES.find((m) => MediaRecorder.isTypeSupported(m)), parts = [];
    if (!type) throw new Error('This browser cannot save video. Please try Chrome or Safari.');
    this.recorder = new MediaRecorder(new MediaStream([...canvas.captureStream(30).getTracks(), ...sound.getTracks()]), { mimeType: type, videoBitsPerSecond: bits });
    this.recorder.ondataavailable = (e) => e.data.size && parts.push(e.data);
    this.done = new Promise((done) => {
      this.recorder.onstop = () => {
        const file = new Blob(parts, { type: type.split(';')[0] });
        file.postable = type.includes('mp4') && !/vp0?9|av01|opus/.test(this.recorder.mimeType);
        done(file);
      };
    });
  }

  start() { this.recorder.start(1000); }
  stop() { this.recorder.stop(); return this.done; }
}

/** Where the voice starts and stops, in seconds. The clips have quiet ends, which would ruin a quick reply. */
export function spoken(sound) {
  const data = sound.getChannelData(0), loud = 0.02, margin = 0.06;
  const first = data.findIndex((v) => Math.abs(v) > loud), last = data.findLastIndex((v) => Math.abs(v) > loud);
  if (first < 0) return { from: 0, to: sound.duration };
  return { from: Math.max(0, first / sound.sampleRate - margin), to: Math.min(sound.duration, last / sound.sampleRate + margin) };
}
