// A film in the person's own voice. They read a sentence that says they agree, which proves two things at once: that it is them, live, and that they want it.
// The recording stays in their browser. It travels with each request, is used for that one take, and is saved nowhere, here or at Sarvam's voice library.
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const PASSAGES = {
  en: 'This is my own voice, and I am happy for Laawab to copy it for this film. I built something, it broke, and this is how I tell a friend about it.',
  hi: 'यह मेरी अपनी आवाज़ है, और Laawab इस film के लिए इसकी नकल कर सकता है। मैंने कुछ बनाया, वह टूट गया, और मैं दोस्त को ऐसे ही बताता हूँ।',
};
const secret = randomBytes(32); // new at every start, so an old proof never opens anything
const sign = (sound, what) => createHmac('sha256', secret).update(`${what} `).update(sound).digest();
const words = (s) => s.toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? [];

/** Did they really read the sentence? Speech to text gets a word or two wrong, so most of the words are enough, but never without the ones that agree. */
export function agreed(heard, language) {
  const said = new Set(words(heard)), wanted = [...new Set(words(PASSAGES[language]))], must = language === 'hi' ? ['अपनी', 'नकल'] : ['own', 'voice', 'copy'];
  return must.every((w) => said.has(w)) && wanted.filter((w) => said.has(w)).length >= wanted.length * 0.7;
}
export const seconds = (wav) => (wav.length - 44) / 32_000; // our recordings are 16 kHz, 16 bit, one channel
/** A note that a sound passed our own checks: `mine` is a recording of somebody who agreed, `film` is a voice that Laawab made. */
export const prove = (sound, what) => sign(sound, what).toString('base64');
export function proven(sound, what, proof) {
  const given = Buffer.from(typeof proof === 'string' ? proof : '', 'base64'), real = sign(sound, what);
  return given.length === real.length && timingSafeEqual(given, real);
}
