// The languages Laawab writes and speaks, and the letters each is written in. Any of them comes mixed with English, the way people talk. English stays English.
export const LANGUAGES = {
  'en-IN': { name: 'English' }, 'hi-IN': { name: 'Hindi', letters: 'Devanagari' }, 'bn-IN': { name: 'Bengali', letters: 'Bengali' }, 'gu-IN': { name: 'Gujarati', letters: 'Gujarati' },
  'kn-IN': { name: 'Kannada', letters: 'Kannada' }, 'ml-IN': { name: 'Malayalam', letters: 'Malayalam' }, 'mr-IN': { name: 'Marathi', letters: 'Devanagari' }, 'od-IN': { name: 'Odia', letters: 'Oriya' },
  'pa-IN': { name: 'Punjabi', letters: 'Gurmukhi' }, 'ta-IN': { name: 'Tamil', letters: 'Tamil' }, 'te-IN': { name: 'Telugu', letters: 'Telugu' },
};
/** For people: "Hindi + English". */
export const LABELS = Object.fromEntries(Object.entries(LANGUAGES).map(([id, { name, letters }]) => [id, letters ? `${name} + English` : name]));

const SCRIPTS = [...new Set(Object.values(LANGUAGES).flatMap((l) => l.letters ?? []))].map((script) => [script, new RegExp(`\\p{Script=${script}}`, 'u')]);
/** The Indian scripts that appear in a text. */
export const scriptsIn = (text) => SCRIPTS.filter(([, letter]) => letter.test(text)).map(([script]) => script);

/** The language to say a text in, by its letters. Two languages can share theirs, so `likely` decides if it fits. */
export function spokenAs(text, likely) {
  const [script] = scriptsIn(text);
  if (!script) return 'en-IN';
  return LANGUAGES[likely]?.letters === script ? likely : Object.keys(LANGUAGES).find((id) => LANGUAGES[id].letters === script);
}

/** For a writer: how the mix sounds, and how it is written. */
export function mixed(language) {
  const { name, letters } = LANGUAGES[language];
  return letters ? `${name} and English mixed, the way people who speak ${name} really talk: ${name} carries the sentence, and the words they would say in English anyway stay English, such as app, alarm, test or bug. ${name} words are always in ${letters} letters, never spelled out in English letters, and English words are always in English letters. It has natural grammar and is never translated word by word. If nothing they said shows whether they are a man or a woman, word it so that it does not show` : 'plain English';
}
