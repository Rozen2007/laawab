// Tells a story with several steps as a few slides to swipe through. The finished post is the first one, and the rest are laid out to belong to it.
import { DRAWERS, facts, IGNORE, JUDGES, mixOf, QUICK, THINKERS, voiceOf } from './brief.js';
import { faceList, LAYERS, PHOTO } from './designer.js';
import { cleanPoster, readJson, wordsIn } from './poster.js';
import { write } from './sarvam.js';
import { clean, unsaid } from './writer.js';

const MOST = 5; // slides after the first
const TURNS = 'The languages take turns: the big words of one slide are NATIVE, those of the next are English, and so on, each slide only once and never the same thing in both. Small lines are the mix.';

/** Rows of "big words | small line | layout", or nothing at all when the story is a single moment. */
export function readSlides(answer, words = 11) {
  if (/^\W*ONE MOMENT/im.test(answer) && !answer.includes('|')) return [];
  const slides = answer.split('\n').map((row) => row.replace(/\*\*/g, '').split('|').map((c) => c.replace(/^\W*(?:BIG WORDS|SMALL LINE|LAYOUT)\s*:\s*/i, '').trim())).map((c) => (c[0] === '' ? c.slice(1) : c))
    .filter((c) => c.length >= 3 && !/^(?:big(?: words)?|[-: ]+)$/i.test(c[0])).map(([big, small, form]) => ({ big: clean(big.replace(/^\W*(?:slide )?\d+[.):]\s+/i, ''), 90), small: /^[^\p{L}\p{N}]*(?:none|empty)?[^\p{L}\p{N}]*$/iu.test(small) ? '' : clean(small, 260), form: clean(form, 400) })).filter((s) => s.big);
  if (slides.some((s) => s.big.split(' ').length > words)) throw new Error('The big words of a slide are too many.');
  if (slides.length < 2) throw new Error('The carousel came back too short.');
  return slides.length > MOST ? [...slides.slice(0, MOST - 1), slides.at(-1)] : slides;
}

/** Writes what each slide says, then has a second model take out what nobody told us. An empty list means the story has no steps. */
export async function writeSlides(input, idea) {
  const system = `You write carousels for builders to post on LinkedIn and X: a few slides that people swipe through. The builder already has a finished post, and it is slide 1. You write the slides after it.
Slide 1 stops people and only hints at the story. Yours go back to the beginning and tell it, up to where it stands now.
First decide if the story has steps: at least three different things that happened one after the other, or caused one another. A story told in two or three sentences is nearly always one moment. If it is a single moment, answer only: ONE MOMENT
Otherwise write 3 to 5 slides:
- Each slide is one step: one thing that happened. In order, as it happened. Each ends so that somebody wants to know what came next.
- BIG WORDS: at most 7. The step itself, said flatly, so that somebody who reads only the big words of every slide still gets the whole story. Never a title, a label or a number of a step such as "The problem", "Step 2" or "What I learned".
- SMALL LINE: one or two short sentences, at most 22 words, that add what the big words leave out. Never the same thing again. Leave it empty where the big words are enough, at least once.
- The last slide is where the story really stands now, the newest thing they told us, so that nobody asks how it ended. No lesson, no advice, no thanks, no question to the reader, no "follow me".
- No dashes. First person, in the language and alphabet the builder used. A stranger who does not code follows every slide.
- Use only what the builder told us. No new number, time, person, reply, feeling, reason or result.
- LAYOUT: how this slide's lettering acts out what it says, with only lettering, flat colour and empty space, never a shape, a line, a picture or a symbol of something: what is enormous, what is tiny, what is repeated, missing, crossed out, upside down or alone. A different way for each slide. Only the words of that slide are on it.
${voiceOf(input)}${mixOf(input, TURNS)}${IGNORE}
Answer with only one row for each slide after the first, in this format:
BIG WORDS | SMALL LINE | LAYOUT`;
  const given = `WHAT THE BUILDER TOLD US\n${facts(input)}\n\nSLIDE 1, ALREADY MADE\nBIG WORDS: ${idea.line}\nSMALL LINE: ${idea.small}\nLOOK: ${idea.form} ${idea.look}`;
  const read = (a, words) => { const all = readSlides(a, words), rest = all.filter((s) => !same(s.big, idea.line)); if (all.length && rest.length < 2) throw new Error('The slides only repeat the post.'); return rest; }; // slide 1 comes back as slide 2 now and then
  const slides = await write([THINKERS[0], ...THINKERS], system, given, (a) => read(a, 18), { effort: 'low', timeoutMs: 80_000 });
  if (!slides.length) return slides;
  const edited = await write(JUDGES, `You are the editor of a carousel. You get everything the builder told us, slide 1, and the slides after it. Return those slides, corrected:
- Go slide by slide and ask: which words of theirs is this from? Take out every number, time, person, reply, result, feeling, reason or lesson they did not tell us. Irony about something they did say is fine.
- The order is the order in which it happened, and the last slide is where the story stands now. If that is missing, add it from their words. No slide says again what another slide said. Slide 1 only hints at the story, so a slide may tell fully what it hints at. Keep at least 3 slides.
- Big words are at most 7 words and make sense alone. Cut longer ones down, and put what matters of the rest into the small line. Small lines are natural, whole sentences.
- If a slide is right, copy it exactly. Do not make it more polished than the builder talks.
${voiceOf(input)}${mixOf(input, TURNS)}${IGNORE}
Answer with only the rows, in the same format: BIG WORDS | SMALL LINE | LAYOUT`, `${given}\n\nSLIDES\n${slides.map((s) => `${s.big} | ${s.small || 'none'} | ${s.form}`).join('\n')}`, (a) => { const out = read(a); if (out.length < Math.min(3, slides.length)) throw new Error('The editor cut too much.'); return out; }, { ...QUICK, temperature: 0.2 }).catch(() => slides);
  // Steps make a model fill the gaps between them. What Prism is sure they never said goes: a small line alone, or the slide if it is the big words.
  const made = new Set(await unsaid({ what_they_told_us: facts(input) }, edited.flatMap((s) => [s.big, s.small]).filter(Boolean)).catch(() => []));
  const left = edited.filter((s) => !made.has(s.big)).map((s) => (made.has(s.small) ? { ...s, small: '' } : s));
  return left.length < 2 ? [] : left;
}

/** The slides as posters, cleaned like any other. */
function readDeck(answer, count, hasPhoto) {
  const given = readJson(answer).slides;
  if (!Array.isArray(given) || given.length < count) throw new Error('Some slides are missing.');
  return given.slice(0, count).map((s) => {
    const slide = cleanPoster(s, hasPhoto);
    // Lettering is the picture. Left alone, models add dots, pills and bars that mean nothing.
    return { ...slide, layers: slide.layers.filter((l) => l.cut || l.type === 'photo' || l.type === 'line' || (l.type === 'box' && !l.line && l.w >= 1080)) };
  });
}

const same = (a, b) => bare(a).join() === bare(b).join();
const bare = (s) => s.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
/** Takes out lettering that belongs to no part of its slide, such as a word left over from the one before. */
export const dropStrays = (deck, slides, name) => deck.map((s, i) => {
  const own = new Set(bare(`${slides[i].big} ${slides[i].small} ${i === deck.length - 1 ? name : ''}`)), layers = s.layers.filter((l) => !l.cut || bare(l.text).some((w) => own.has(w)));
  return layers.some((l) => l.cut) ? { ...s, layers } : s;
});

/** The lettering of a slide in the order it is read: row by row, each from left to right. */
function readAloud(slide) {
  const all = slide.layers.filter((l) => l.cut).sort((a, b) => a.y - b.y), rows = [];
  for (const l of all) { const h = l.type === 'word' ? l.h : l.size, row = rows.at(-1); if (row && l.y + h / 2 < row.y + row.h) row.of.push(l); else rows.push({ y: l.y, h, of: [l] }); }
  return rows.flatMap((r) => r.of.sort((a, b) => a.x - b.x).map((l) => l.text)).join(' ');
}
/** Words that a slide should say and doesn't, or says in the wrong order. A layout likes to swallow half a sentence. */
export const lostWords = (deck, slides) => deck.flatMap((s, i) => {
  const there = new Set(bare(wordsIn(s).join(' '))), solid = wordsIn(s).join('').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '');
  const lost = bare(`${slides[i].big} ${slides[i].small}`).filter((w) => !there.has(w) && !solid.includes(w));
  return lost.length ? [`Slide ${i + 2}: the words "${lost.slice(0, 12).join(' ')}" are missing. Set all of "${slides[i].big}"${slides[i].small ? ` and "${slides[i].small}"` : ''}`]
    : bare(readAloud(s)).join('').includes(bare(slides[i].big).join('')) ? [] : [`Slide ${i + 2}: read from top to bottom it says "${readAloud(s).slice(0, 120)}". The big words have to read in order, with nothing between them: "${slides[i].big}"`];
});

const studio = (hasPhoto, faces) => `You are a senior graphic designer laying out a carousel: slides of 1080 by 1350 that people swipe through on a phone. Slide 1 is finished, and yours follow it. Work out the positions and sizes first, silently, so that everything lines up and nothing collides.
${LAYERS.replace('Answer with one JSON object: {"paper": "#hex", "layers": [...]}, at most 26 layers', 'Each slide is {"paper": "#hex", "layers": [...]}, at most 10 layers')}${hasPhoto ? PHOTO : ''}

How this studio works:
- The slides are one piece of work: slide 1's faces and its two or three colours, full strength, and nothing else. The paper may change to another of those colours where the story turns, once or twice.
- Each slide is a poster in its own right. The big words are the picture: size is importance, distance is time, repetition is count, a gap is what is missing. On at least two slides they fill most of the width or half the page. On one they are small and alone.
- No two slides have the same layout, and none repeats slide 1. But something holds still from slide to slide, so that swiping feels like one page changing: the same left edge, and the small line always in the same size, 44 to 52, at the same place.
- Outer margin 56. Things line up on shared edges. Empty space is in one piece and on purpose. No word touches a rule, a border or another word.
- Set only the words you are given: all of the big words and all of the small line of each slide, each once, unless the layout repeats a word on purpose. No slide numbers, no "swipe", no arrows, no headings, no emoji. The product's name appears only on the last slide, small.
- Only lettering, on flat paper. No dots, bars, boxes, frames, icons, gradients, shadows or drawings. The one shape allowed is a thick rule that strikes a word out.
- The big words read in order from top to bottom, with nothing else between them. Nothing from another slide is on it. Repeat a word only where that is what the slide says, and never a made-up line.
Faces you may use:
${faces}

${IGNORE}`;
const outline = (slides, poster) => `SLIDE 1, FINISHED\n${JSON.stringify(poster)}\n\nTHE SLIDES TO LAY OUT\n${slides.map((s, i) => `${i + 2}. BIG WORDS: ${s.big}\nSMALL LINE: ${s.small || '(none)'}\nLAYOUT: ${s.form}`).join('\n\n')}`;

export const drawSlides = (input, slides, poster, hasPhoto) => write(DRAWERS, `${studio(hasPhoto, faceList(poster, input.mix))}
Answer with only this JSON, with exactly ${slides.length} slides, not slide 1: {"slides": [{"paper": "#hex", "layers": [...]}, ...]}`, `PRODUCT\n${input.name || '(no name given)'}\n\n${outline(slides, poster)}`, (a) => readDeck(a, slides.length, hasPhoto), { effort: 'low', maxTokens: 18_000, timeoutMs: 110_000 });

/** Sees all slides side by side as they came out, and corrects them, or changes them as the person asked. */
export const fixSlides = (slides, poster, { deck, picture, faults, wish, hasPhoto, mix }) => write(['glm5.3-flash', 'gemma4'], `${studio(hasPhoto, faceList(poster, mix))}
You see all slides side by side, with slide 1 on the left. ${wish ? 'The builder asked for a change. Do exactly that, also where it changes the words, keep everything else, and fix the measured faults.' : 'Fix the faults we measured. Then fix what a good designer would see at once: big words that could be much bigger, words that are missing, things that nearly line up, a slide that looks empty by mistake, two slides that look the same. Leave a slide that is good exactly as it is.'}
Answer with only the complete JSON of your ${deck.length} slides, without slide 1: {"slides": [...]}`, `${outline(slides, poster)}\n\nFAULTS\n${faults.join('\n') || 'none measured'}${wish ? `\n\nTHE BUILDER ASKED FOR\n${wish}` : ''}\n\nYOUR SLIDES NOW\n${JSON.stringify({ slides: deck })}`, (a) => readDeck(a, deck.length, hasPhoto), { effort: 'low', maxTokens: 18_000, timeoutMs: 100_000, picture });
