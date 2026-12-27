// The end of an episode: what the builder promises to do next. The next time they come back, Laawab asks how it went.
import { facts, IGNORE, mixOf, QUICK, THINKERS, voiceOf } from './brief.js';
import { H, W } from './poster.js';
import { styleOf } from './public/recap.js';
import { write } from './sarvam.js';
import { clean, unsaid } from './writer.js';

const count = (s) => s.split(/\s+/).filter(Boolean).length;
/** Says when, which is theirs to promise and not ours. */
const WHEN = /\b(?:today|tonight|tomorrow|soon|(?:next|this) (?:week|month|time)|monday|tuesday|wednesday|thursday|friday|saturday|sunday|kal|aaj)\b/gi;
const dates = (s) => (s.toLowerCase().match(WHEN) ?? []);
/** The line that ends the captions, and the few words that stand alone on the picture. */
export function readPromise(answer, promise) {
  const part = (name) => clean((new RegExp(`^\\W*${name}\\W*:([^\\n]+)`, 'im').exec(answer)?.[1] ?? '').replace(/["*]/g, ''), 160);
  const line = part('LINE'), big = part('BIG');
  if (!line || !big || count(line) > 18 || count(big) > 6 || /[#@]/.test(line + big)) throw new Error('The ending came back wrong.');
  if (dates(`${line} ${big}`).some((d) => !dates(promise).includes(d))) throw new Error('The ending names a day they did not.');
  return { line: /[.!?।…]$/.test(line) ? line : `${line}.`, big };
}

/** Ends the post on an open question. If a check finds something in it that nobody said, their own words are used as they are. */
export async function writePromise(given, promise) {
  const told = { ...JSON.parse(facts(given)), they_promise: promise };
  const plain = { line: `Next: ${promise}`, big: 'What happens next?' };
  const said = await write(THINKERS, `Somebody who is building something has just told what happened, and now promises what they will do next. You write how the post ends, so that people come back tomorrow to see whether they did it.
- LINE: the last line of the post, at most 14 words, first person, one or two short sentences. It says what they will do next in concrete words and leaves open how it will go. From another story: "Next I teach it bells. Let's see if I stay rich."
- BIG: 2 to 5 words that stand alone on a picture, for somebody who has just read the post. Best is the one question that everybody now wants answered, with a question mark.
- Promise only what they_promise says. Never add a day (not even "tomorrow"), a number, a person, a stake, a feeling or a result.
- Dry and exact, like a friend. Never "stay tuned", "to be continued", "coming soon", "will I make it" or anything else a trailer says. No emoji, no hashtags, no dashes.
${mixOf(given)}${voiceOf(given)}${IGNORE}
Answer in exactly this format:
LINE: the line
BIG: the words`, JSON.stringify(told), (answer) => readPromise(answer, promise), { ...QUICK }).catch(() => plain);
  if (said === plain) return plain;
  const invented = await unsaid(told, [said.line, said.big]).catch(() => []);
  return { line: invented.includes(said.line) ? plain.line : said.line, big: invented.includes(said.big) ? plain.big : said.big };
}

/** The words in up to four rows of about the same length, so that each can fill the page. */
export function rowsOf(text) {
  const words = text.split(/\s+/).filter(Boolean), most = Math.min(4, words.length);
  let best = [text], waste = Infinity;
  for (let cuts = 0; cuts < 2 ** (words.length - 1); cuts++) {
    const rows = [[words[0]]];
    words.slice(1).forEach((w, i) => { if (cuts & (1 << i)) rows.push([w]); else rows.at(-1).push(w); });
    if (rows.length > most) continue;
    const long = Math.max(...rows.map((r) => r.join(' ').length)), empty = rows.reduce((sum, r) => sum + long - r.join(' ').length, 0) + long + rows.length * 2; // short rows make large letters, and so do few rows
    if (empty < waste) { waste = empty; best = rows.map((r) => r.join(' ')); }
  }
  return best;
}

/** The picture that follows the post, in its own type with its colours turned inside out. No model lays it out. */
export function nextCard(poster, big, promise) {
  const { cut: face, paper, ink } = styleOf(poster), rows = rowsOf(big), edge = 56, top = 170, room = 830, gap = 24;
  const h = Math.min(420, (room - gap * (rows.length - 1)) / rows.length), font = { font: face.font, weight: face.weight, wide: face.wide, color: paper };
  return { paper: ink, layers: [
    { type: 'text', text: 'Next episode', x: edge, y: edge, w: W - edge * 2, h: 70, size: 46, weight: 600, font: 'Archivo', color: paper },
    ...rows.map((text, i) => ({ type: 'word', text, x: edge, y: top + i * (h + gap), w: W - edge * 2, h, sit: 'top', ...font })),
    { type: 'text', text: promise, x: edge, y: H - edge - 190, w: W - edge * 2 - 80, h: 190, size: 46, weight: 600, font: 'Archivo', color: paper },
  ] };
}
