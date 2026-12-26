// Content Studio's dubbing: a finished film's voice, spoken in another language by the same voice, with the same timing.
// It is the dearest thing Laawab does, so only voices that Laawab made can be dubbed, only short ones, and only a few a day.
import { startDub } from './sarvam.js';
import { mp3Seconds } from './sound.js';

export const DUB_LANGUAGES = {
  'en-IN': 'English', 'hi-IN': 'Hindi', 'bn-IN': 'Bengali', 'gu-IN': 'Gujarati', 'kn-IN': 'Kannada', 'ml-IN': 'Malayalam',
  'mr-IN': 'Marathi', 'or-IN': 'Odia', 'pa-IN': 'Punjabi', 'ta-IN': 'Tamil', 'te-IN': 'Telugu', 'as-IN': 'Assamese',
};
export const LONGEST = 30; // seconds
/** Bulbul calls Odia od-IN, and Content Studio calls it or-IN. */
export const forDub = (language) => (language === 'od-IN' ? 'or-IN' : language);

export const dub = (mp3, from, to) => startDub(mp3, forDub(from), to, mp3Seconds(mp3));
