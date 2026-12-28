// Readies a question to be said out loud. Bulbul stumbles over Hindi in English letters, which is how many people type it.
import { IGNORE, JUDGES, QUICK } from './brief.js';
import { scriptsIn } from './languages.js';
import { write } from './sarvam.js';
import { clean } from './writer.js';

/** Hindi words as people type them. None of them is also an English word. */
const TYPED = /\b(?:maine|mera|mere|meri|mujhe|aap|aapne|aapko|apne|apna|tum|tumne|tumhe|hai|hain|nahi|nahin|aur|phir|kiya|gaya|gaye|gayi|tha|thi|bhi|kya|kaise|kaun|kahan|kab|kyun|kyon|ka|ki|ke|ko|se|mein|hua|hui|raha|rahe|rahi|karna|karke|karunga|karungi|wala|yaar|abhi|kal|aaj)\b/gi;
export const typedHindi = (text) => !scriptsIn(text).length && new Set(text.toLowerCase().match(TYPED)).size > 1;

/** The same words, with the Hindi ones in Devanagari. If that fails, the text as it was. */
export async function forVoice(text) {
  if (!typedHindi(text)) return text;
  return write(JUDGES.slice(0, 1), `Respell this text for a voice that cannot read Hindi in English letters. Put every Hindi word in Devanagari, and leave every English word in English letters. Keep every word from the first to the last, in the same order: leave nothing out, add nothing, translate nothing, and do not answer it. Digits stay as they are.
Example: "You promised: kal bus me test karunga. How did it go?" becomes: You promised: कल bus में test करूँगा. How did it go?
${IGNORE}
Answer with only the text.`, text, (answer) => {
    const spelled = clean(answer.replace(/["*]/g, ''), 260);
    if (!scriptsIn(spelled).length || Math.abs(spelled.split(' ').length - text.split(' ').length) > 2) throw new Error('That was not the same text.');
    return spelled;
  }, { ...QUICK, temperature: 0 }).catch(() => text);
}
