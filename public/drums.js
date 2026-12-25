// The only sounds that are not Sarvam voices: a dholak roll as the curtain opens, and a "ba-dum-tss" after the punchline.
const thump = (t, from, to, long) => Math.sin(2 * Math.PI * (to * t + ((from - to) * (1 - Math.exp(-18 * t))) / 18)) * Math.exp(-t / long);

function mix(ctx, seconds, hits) {
  const sound = ctx.createBuffer(1, Math.ceil(seconds * ctx.sampleRate), ctx.sampleRate), out = sound.getChannelData(0);
  for (const { at, play, loud } of hits) {
    for (let i = Math.floor(at * ctx.sampleRate); i < out.length; i++) out[i] += play(i / ctx.sampleRate - at) * loud;
  }
  for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i]) * 0.55; // never louder than the voices, never clipped
  return sound;
}

const low = (t) => thump(t, 170, 82, 0.13);
const high = (t) => thump(t, 520, 330, 0.05);
const crash = (t) => (Math.random() * 2 - 1) * Math.exp(-t / 0.28);

export const opening = (ctx) => mix(ctx, 1.1, [[0, low, 1], [0.2, high, 0.7], [0.3, high, 0.7], [0.4, low, 1], [0.6, high, 0.7], [0.7, low, 1.1]].map(([at, play, loud]) => ({ at, play, loud })));
export const punchline = (ctx) => mix(ctx, 1.5, [{ at: 0, play: high, loud: 0.8 }, { at: 0.16, play: low, loud: 1.1 }, { at: 0.42, play: low, loud: 0.7 }, { at: 0.42, play: crash, loud: 0.5 }]);
