// Turns a finished post into a short film: a few spoken lines, one scene for each, in the post's own look, ending on the post itself.
import { DRAWERS, facts, IGNORE, JUDGES, QUICK, THINKERS, voiceOf } from './brief.js';
import { faceList, LAYERS, PHOTO } from './designer.js';
import { cleanLayer, readJson } from './poster.js';
import { write } from './sarvam.js';
import { clean } from './writer.js';

/** How a layer can come in. public/film.js knows how to draw each of them. */
const ENTRIES = ['cut', 'rise', 'slam', 'type', 'wipe', 'slide', 'grow'];
const EXITS = ['cut', 'slide', 'fall'];
/**
 * Sarvam's Bulbul voices we offer, by what they sound like. `flash` is the nearest voice of Bulbul v4 Flash, which has other voices for each language.
 * BULBUL=v4-flash turns those on. Languages without one stay on v3.
 */
export const NARRATORS = {
  dry: { is: 'Dry and calm, a man', voice: { speaker: 'rahul', pace: 1.02, temperature: 0.4 }, flash: { 'en-IN': 'sunny_en_social', 'hi-IN': 'rahul_hi_conversational' } },
  warm: { is: 'Warm and close, a woman', voice: { speaker: 'ishita', pace: 1.02, temperature: 0.4 }, flash: { 'en-IN': 'neha_en_latenight', 'hi-IN': 'roopa_hi_companion' } },
  bright: { is: 'Bright and quick, a woman', voice: { speaker: 'ritu', pace: 1.06, temperature: 0.4 }, flash: { 'en-IN': 'simran_en_sales', 'hi-IN': 'ritu_hi_customer' } },
  deep: { is: 'Deep and serious, a man', voice: { speaker: 'ashutosh', pace: 0.98, temperature: 0.4 }, flash: { 'en-IN': 'varun_en_suspense', 'hi-IN': 'ratan_hi_documentary' } },
};
export function voiceFor(narrator, language, bulbul = process.env.BULBUL) {
  const { voice, flash } = NARRATORS[narrator];
  return bulbul === 'v4-flash' && flash[language] ? { ...voice, model: 'bulbul:v4-flash', speaker: flash[language] } : voice;
}
export const LANGUAGES = {
  'en-IN': 'English', 'hi-IN': 'Hindi and English mixed', 'bn-IN': 'Bengali', 'gu-IN': 'Gujarati', 'kn-IN': 'Kannada', 'ml-IN': 'Malayalam',
  'mr-IN': 'Marathi', 'od-IN': 'Odia', 'pa-IN': 'Punjabi', 'ta-IN': 'Tamil', 'te-IN': 'Telugu',
};
/** The letters each language is written in. Bulbul mispronounces words that are spelled out in English letters. */
const LETTERS = {
  'hi-IN': 'Devanagari', 'mr-IN': 'Devanagari', 'bn-IN': 'Bengali', 'gu-IN': 'Gujarati', 'kn-IN': 'Kannada', 'ml-IN': 'Malayalam', 'od-IN': 'Oriya', 'pa-IN': 'Gurmukhi', 'ta-IN': 'Tamil', 'te-IN': 'Telugu',
};
/** What goes in the spoken column. */
export const spokenIn = (language) => (LETTERS[language] ? `the way a native speaker would really say it to a friend, in ${LANGUAGES[language]}, with correct grammar and gender, not translated word by word. Its words are in ${LETTERS[language]} letters, never spelled out in English letters${language === 'hi-IN' ? ' (मेरे app ने, not "mere app ne")' : ''}. Only names and words people really say in English stay in English letters` : 'exactly the same English line again');
/** Refuses lines that a voice would stumble over. */
const ROMAN = /\b(?:main|maine|mera|mere|meri|hai|hain|nahi|nahin|aur|phir|kiya|gaya|tha|thi|bhi|kya|ka|ki|ke|ko)\b/i;
export function inOwnLetters(lines, language) {
  const own = LETTERS[language] && new RegExp(`\\p{Script=${LETTERS[language]}}`, 'gu');
  if (!own) return lines.map((l) => ({ ...l, say: l.english }));
  if (lines.some((l) => (l.say.match(own)?.length ?? 0) < l.say.replace(/[^\p{L}\p{M}]/gu, '').length * 0.3 || (language === 'hi-IN' && ROMAN.test(l.say)))) throw new Error('The spoken lines are not in their own letters.');
  return lines;
}
const sayable = (language) => (answer) => inOwnLetters(readLines(answer), language);
const MOST = 6;

/** Rows of "what is said in English | the same in the chosen language | what is on screen". */
export function readLines(answer) {
  const lines = answer.split('\n').map((row) => row.replace(/\*\*/g, '').split('|').map((c) => c.trim())).map((c) => (c[0] === '' ? c.slice(1) : c))
    .filter((c) => c.length >= 3 && !/^(?:english|[-: ]+)$/i.test(c[0])).map(([english, say, screen]) => ({ english: clean(english.replace(/^\W*(?:line )?\d+[.):]\s*/i, ''), 200), say: clean(say, 200), screen: clean(screen.replace(/^screen: */i, ''), 300) })).filter((l) => l.english && l.say);
  if (lines.length < 3) throw new Error('The film came back too short.');
  if (lines.some((l) => l.english.split(' ').length > 22)) throw new Error('A line is too long to say.');
  return lines.length > MOST ? [...lines.slice(0, MOST - 1), lines.at(-1)] : lines;
}

/** Writes what is said and what is seen, then has a second model take out what nobody told us. */
export async function writeLines(input, idea, language) {
  const system = `You write very short films for builders to post: 12 to 20 seconds, one voice, no music, and only lettering on screen. The builder already has a finished post. The film tells how it came to that, and its last frame IS that post.
- 4 or 5 lines, first person, spoken by the builder like a friend telling it over chai: dry, exact, funny because it is true. 4 to 12 words each, at most 45 words in all.
- It is about ONE thing that happened: the one in the post. Leave out everything else they told us, even if it is good.
- Line 1 stops somebody scrolling: the strangest true thing, stated flatly. Never a greeting, a question, or "so".
- Every next line makes it worse or turns it. Leave out whatever can be left out.
- The last line is said over the finished post. It does not read the post aloud: it is the dry afterthought that makes the post land. It is the funniest line, and it is short. It never says why something exists, what caused it or what it was worth, unless they said so.
- No line says again what an earlier line, or the post, already said. No line introduces or advertises what they built.
- A stranger who does not code has to follow every line.
- No dashes. Say "4:17" and other numbers the way people say them.
- Use only what the builder told us. No new number, time, person, reply, feeling, reason or result. "That kept me going" or "it was all I needed" is a new fact if they never said it.
- SCREEN is what is seen during that line. It is lettering that ACTS: one to four of the words that matter, or a number or a time from the story, and what happens to them as they are said. The words are the actors, so there are no pictures, icons or symbols of things. Ways to act: counted up one by one, repeated until it hurts, shrinking to nothing, falling over, shoved off the page by the next word, struck out by a thick line, stretched as long as the wait was, left alone on an empty page, a word swapped for its opposite. Choose what the line MEANS, use a different way for each line, and let one word stay on from one line into the next while its meaning changes.
${voiceOf(input)}${IGNORE}
Answer with only one row for each line, in this format:
the line in English | the same line as it is spoken: ${spokenIn(language)} | SCREEN`;
  const given = `WHAT THE BUILDER TOLD US\n${facts(input)}\n\nTHE FINISHED POST\nBIG WORDS: ${idea.line}\nSMALL LINE: ${idea.small}\nLOOK: ${idea.form} ${idea.look}`;
  const lines = await write(THINKERS, system, given, sayable(language), { effort: 'low', timeoutMs: 80_000 });
  // English is checked by the quick model. Other languages need the better writer's ear.
  return write(LETTERS[language] ? THINKERS : JUDGES, `You are the script editor of a very short film. You get everything the builder told us and the lines. Return the lines, corrected:
- Go line by line and ask: which words of theirs is this from? Rewrite a line that says anything they did not: a number, a time, a person, a reply, a result, but also a feeling, a reason, or what it meant to them. "One yes was all it took" is such a line when they only said that one person answered. Irony about something they did say, and treating the app as if it had a will, are fine.
- Each line is a natural spoken sentence, and follows from the one before it.
- If a line is about something else that happened, and not about what is in the post, cut it.
- If a line explains the joke, advertises, or says again what another line said, replace it with something else they told us that belongs to the same moment. Keep at least 4 lines and keep their order. If a line is right, copy it exactly.
- The second column is ${spokenIn(language)}. Read it aloud in your head, and rewrite whatever sounds translated.
- The third column must not show a fact they did not tell us either.
${voiceOf(input)}${IGNORE}
Answer with only the rows, in the same format: English | spoken | SCREEN`, `${given}\n\nLINES\n${lines.map((l) => `${l.english} | ${l.say} | ${l.screen}`).join('\n')}`, sayable(language), { ...QUICK, temperature: 0.2 }).catch(() => lines);
}

const MOTION = `Something changes on screen at least every second and a half while a line is spoken. A line of more than seven words needs three or more things that happen, each on its own word. Every layer also says how it comes in:
- "on": the ONE word of that scene's English line at which it appears, copied from the line. The main word appears early in the line. Leave it out for what is there from the first moment.
- "enter": ${ENTRIES.join(', ')}. cut: it is simply there. rise: the words come up from behind their own baseline. slam: big words land hard. type: words appear one after another as they are spoken. wipe: uncovered from left to right. slide: comes in from the nearest edge. grow: a shape grows from nothing.
- "strike": a word of the line at which a thick bar goes through this lettering. Always use this to strike something out, never a line of your own.
- "off": a word of the line at which this layer goes, and "leave": cut, slide or fall. Use it when one word takes the place of another: give both the same place, and let the first go when the second comes. A word can also fall over and be gone.
- "id": a short name. A layer with the same id in the next scene is the SAME thing: it moves, turns, resizes and changes colour smoothly into its new place. This is the most beautiful thing you can do, so at least one thing carries over at every cut, and the last scene can carry over into the finished post through the ids you see there.
A layer with "repeat" appears one copy at a time, which is how you count.`;

/** The scenes as data: cleaned layers, each with how and when it comes in. */
export function readScenes(answer, count, hasPhoto) {
  const given = readJson(answer).scenes;
  if (!Array.isArray(given) || given.length < count) throw new Error('Some scenes are missing.');
  return given.slice(0, count).map((s) => cleanScene(s, hasPhoto));
}
const word = (v, max) => (typeof v === 'string' ? clean(v, max) : '');
export function cleanScene(scene, hasPhoto) {
  const layers = (Array.isArray(scene?.layers) ? scene.layers : []).slice(0, 20).flatMap((l) => {
    const made = cleanLayer(l, hasPhoto);
    if (made?.type === 'text') made.size = Math.max(made.size, 60); // a film is watched on a phone, at a glance
    if (made?.type === 'word') made.h = Math.max(made.h, 60);
    return made ? [{ ...made, id: word(l.id, 30), on: word(l.on, 60), off: word(l.off, 60), strike: made.cut ? word(l.strike, 60) : '', enter: ENTRIES.includes(l.enter) ? l.enter : 'cut', leave: EXITS.includes(l.leave) ? l.leave : 'cut' }] : [];
  });
  if (!layers.length) throw new Error('A scene is empty.');
  return { paper: /^#[\da-f]{6}$/i.test(scene.paper) ? scene.paper : '#ffffff', layers };
}
/** The finished post as the last scene. Its layers are named, so that earlier scenes can turn into them. */
export const lastScene = (poster) => ({ paper: poster.paper, layers: poster.layers.map((l, i) => ({ ...l, id: `post${i + 1}`, on: '', off: '', strike: '', enter: 'cut', leave: 'cut' })) });

const studio = (hasPhoto, faces) => `You are the motion designer of a small studio known for flat, quiet, exact kinetic typography. Lay out the scenes of a very short film. Each scene is one flat page, held while one line is spoken.
${LAYERS.replace('Answer with one JSON object: {"paper": "#hex", "layers": [...]}, at most 26 layers', 'Each scene is {"paper": "#hex", "layers": [...]}, at most 12 layers')}${hasPhoto ? PHOTO : ''}

${MOTION}

- The film belongs to the finished post: the same faces and the same few colours. The paper may change to another of its colours once, when the story turns.
- The lettering is the picture. Each scene is one to four words, a number or a time, set so that the layout does what the line says: size is importance, distance is time, repetition is count, a gap is what is missing. The main word is enormous: it fills most of the width, or stands nearly as tall as the page. A small word is small on purpose, against a lot of empty paper.
- Every scene has a clearly different composition: one word filling the page, then the same word tiny in a corner, then rows of it, then two sizes against each other, then one turned on its side.
- Shapes only help the words: one dot, one rule, a block of colour. Never a drawing, an icon, a bell, a clock, a phone, a lock, a ring that stands for something, or a caption of the whole spoken line.
- Words are whole and inside the page with a margin of 56, unless one is cropped on purpose. Nothing collides.
- Do not give away the finished post before the last scene.
- No fact that is not in the lines.
Faces you may use:
${faces}

${IGNORE}`;

const storyboard = (lines, poster) => `LINES AND SCREENS\n${lines.slice(0, -1).map((l, i) => `${i + 1}. "${l.english}" SCREEN: ${l.screen}`).join('\n')}\nLAST. "${lines.at(-1).english}" is said over the finished post, which is already made.\n\nTHE FINISHED POST, with its ids\n${JSON.stringify(lastScene(poster))}`;

/** Lays out every scene but the last, which is the post. */
export async function drawScenes(input, lines, poster, hasPhoto) {
  const count = lines.length - 1;
  return write(DRAWERS, `${studio(hasPhoto, faceList(poster))}\nAnswer with only this JSON, with exactly ${count} scenes: {"scenes": [{"paper": "#hex", "layers": [...]}, ...]}`, storyboard(lines, poster), (a) => readScenes(a, count, hasPhoto), { effort: 'low', maxTokens: 16_000, timeoutMs: 110_000 });
}

/** Sees all scenes side by side as they came out, and corrects them. */
export const fixScenes = (lines, poster, { scenes, picture, faults, hasPhoto }) => write(['glm5.3-flash', 'gemma4'], `${studio(hasPhoto, faceList(poster))}
You see the end of every scene side by side, in order, with the finished post last. Fix the faults we measured. Then fix what a good designer would see at once: a main word that could be much bigger, a scene that looks empty by mistake or cluttered, two scenes that look the same, and any shape that is a drawing of something or means nothing, which goes. Leave a scene that is good exactly as it is, with its ids.
Answer with only the complete JSON of all ${scenes.length} scenes without the finished post: {"scenes": [...]}`, `${storyboard(lines, poster)}\n\nFAULTS\n${faults.join('\n') || 'none measured'}\n\nSCENES\n${JSON.stringify({ scenes })}`, (a) => readScenes(a, scenes.length, hasPhoto), { effort: 'low', maxTokens: 16_000, timeoutMs: 100_000, picture });
