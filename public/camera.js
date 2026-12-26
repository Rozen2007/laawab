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

/** Roughly how long a phrase takes to say. "4:17" is four characters, but it is said as two long words. */
const effort = (words) => 2 + (words.match(/[\p{L}\p{M}]/gu)?.length ?? 0) + (words.match(/\p{N}/gu)?.length ?? 0) * 4;

/**
 * Finds where each line starts and ends in one recording of all of them. The pauses are measured, and matched with the
 * places where the text stops for breath. Every line has to end at a pause, and take about as long as its words should.
 */
export function cues(sound, texts) {
  const data = sound.getChannelData(0), step = Math.round(sound.sampleRate / 100), level = [];
  for (let i = 0; i + step <= data.length; i += step) { let sum = 0; for (let j = i; j < i + step; j++) sum += data[j] ** 2; level.push(Math.sqrt(sum / step)); }
  const loud = [...level].sort((a, b) => a - b)[Math.floor(level.length * 0.95)] * 0.05, on = level.map((v) => v > loud);
  const first = Math.max(0, on.indexOf(true)), end = on.lastIndexOf(true) + 1, voiced = [0], quiet = [{ from: first, to: first }];
  for (const v of on) voiced.push(voiced.at(-1) + v);
  for (let i = first, from = -1; i < end; i++) { if (!on[i] && from < 0) from = i; if (on[i] && from >= 0) { if (i - from >= 8) quiet.push({ from, to: i }); from = -1; } }
  quiet.push({ from: end, to: end });

  const phrases = texts.flatMap((text, line) => {
    const parts = text.split(/[.,:;!?।…]+(?=\s|$)/).filter((p) => p.trim());
    return (parts.length ? parts : [text]).map((p, i, all) => ({ line, size: effort(p), ends: i === all.length - 1 }));
  });
  const pace = voiced[end] / phrases.reduce((sum, p) => sum + p.size, 0);
  // best[k][q]: the cheapest way to have said the first k phrases by pause q.
  const best = phrases.map(() => new Map());
  best.unshift(new Map([[0, { cost: 0, picks: [] }]]));
  for (let k = 0; k < phrases.length; k++) for (const [q, way] of best[k]) {
    let size = 0, joined = 0;
    for (let j = k; j < phrases.length; j++) {
      size += phrases[j].size;
      for (let p = q + 1, passed = 0; p < quiet.length; p++) {
        const took = voiced[quiet[p].from] - voiced[quiet[q].to];
        const cost = way.cost + Math.log(took / (size * pace)) ** 2 * 4 * Math.sqrt(size / 12) + joined * 0.3 + passed * 2;
        if (!(best[j + 1].get(p)?.cost <= cost)) best[j + 1].set(p, { cost, picks: phrases[j].ends ? [...way.picks, p] : way.picks });
        passed += (quiet[p].to - quiet[p].from) / 100;
      }
      if (phrases[j].ends) break; // a line never runs into the next one
      joined++;
    }
  }
  const picks = best.at(-1).get(quiet.length - 1)?.picks;
  let share = 0; // without enough pauses, go by length alone
  const all = phrases.reduce((sum, p) => sum + p.size, 0), byLength = texts.map((_, i) => { share += phrases.filter((p) => p.line === i).reduce((s, p) => s + p.size, 0) / all; const at = Math.round(first + (end - first) * share); return { from: at, to: at }; });
  const stops = picks?.map((p) => quiet[p]) ?? byLength;
  return texts.map((_, i) => {
    const from = i ? stops[i - 1].to : first, to = stops[i].from;
    /** The moment a share of the line has been said, leaving out the pauses inside it. */
    const at = (part) => { const goal = voiced[from] + (voiced[to] - voiced[from]) * part; let k = from; while (k < to && voiced[k] < goal) k++; return k / 100; };
    return { from: from / 100, to: to / 100, at };
  });
}
