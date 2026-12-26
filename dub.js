// Content Studio's dubbing: a finished film's voice, spoken in another language by the same voice, with the same timing.
// It is the dearest thing Laawab does, so only voices that Laawab made can be dubbed, only short ones, and only a few a day.
import { startDub } from './sarvam.js';

export const DUB_LANGUAGES = {
  'en-IN': 'English', 'hi-IN': 'Hindi', 'bn-IN': 'Bengali', 'gu-IN': 'Gujarati', 'kn-IN': 'Kannada', 'ml-IN': 'Malayalam',
  'mr-IN': 'Marathi', 'or-IN': 'Odia', 'pa-IN': 'Punjabi', 'ta-IN': 'Tamil', 'te-IN': 'Telugu', 'as-IN': 'Assamese',
};
export const LONGEST = 30; // seconds
/** Bulbul calls Odia od-IN, and Content Studio calls it or-IN. */
export const forDub = (language) => (language === 'od-IN' ? 'or-IN' : language);

const RATES = { 1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], 2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160] };
/** How long an MP3 plays, from its size and the bit rate in its first frame. Nothing, if it is not an MP3. */
export function mp3Seconds(mp3) {
  const tag = mp3.toString('latin1', 0, 3) === 'ID3' ? 10 + ((mp3[6] << 21) | (mp3[7] << 14) | (mp3[8] << 7) | mp3[9]) : 0;
  if (mp3[tag] !== 0xff || (mp3[tag + 1] & 0xe6) !== 0xe2) return 0; // the start of a layer 3 frame
  const rate = RATES[(mp3[tag + 1] >> 3 & 3) === 3 ? 1 : 2][mp3[tag + 2] >> 4];
  return rate ? (mp3.length - tag) / (rate * 125) : 0;
}

export const dub = (mp3, from, to) => startDub(mp3, forDub(from), to, mp3Seconds(mp3));
