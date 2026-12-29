import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { forVoice } from './aloud.js';
import { askOne, design, findIdeas, inventedNumbers, MOODS, nameMarks, readPicture, redesign, review } from './designer.js';
import { OUTCOMES } from './brief.js';
import { drawSlides, dropStrays, fixSlides, lostWords, writeSlides } from './carousel.js';
import { dub, DUB_LANGUAGES, forDub, LONGEST } from './dub.js';
import { cleanScene, drawScenes, fixScenes, lastScene, NARRATORS, voiceFor, writeLines } from './film.js';
import { FACES, fontsFor } from './fonts.js';
import { commitsSince, repoOf } from './github.js';
import { LABELS, LANGUAGES, spokenAs } from './languages.js';
import { addressOf, tooDear, use } from './limits.js';
import { looksLike, lookOf } from './looks.js';
import { cost, dubbed, listen, speak, speakLike } from './sarvam.js';
import { agreed, PASSAGES, prove, proven } from './own-voice.js';
import { cleanPoster, lettering } from './poster.js';
import { nextCard, writePromise } from './promise.js';
import { MOST as RECAP, writeRecap } from './recap.js';
import * as store from './store.js';
import { isOurWav, mp3Seconds, seconds } from './sound.js';
import { hearTone, POST_LANGUAGES, translatePost, writePosts } from './writer.js';

const MAX_BODY = 1_000_000; // about 31 seconds of speech, or a picture with its code; Saaras takes up to 30 seconds per request
const MAX_CARD = 600_000;
const PUBLIC = path.join(import.meta.dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png' };

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function spend(req, kind) {
  const full = tooDear(cost()) ? 'all' : use(kind, addressOf(req));
  if (full === 'each') throw new HttpError(429, 'That is as much as one person can make here in a day. Download what you like now, and come back tomorrow for more.');
  if (full && kind === 'dubs' && !tooDear(cost())) throw new HttpError(429, 'All the dubbing for today is used up. Everything else still works, and there is more tomorrow.');
  if (full) throw new HttpError(429, 'Laawab has made all it can for today. Please come back tomorrow.');
}

async function body(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) throw new HttpError(413, 'That was too big.');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function bodyJson(req) {
  try {
    const out = JSON.parse((await body(req)).toString());
    if (out && typeof out === 'object') return out;
  } catch (err) {
    if (err instanceof HttpError) throw err;
  }
  throw new HttpError(400, 'Could not read that request.');
}

const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

function jpeg(base64) {
  const card = Buffer.from(typeof base64 === 'string' ? base64 : '', 'base64');
  if (card.length > MAX_CARD) throw new HttpError(413, 'That picture is too big.');
  if (card.length < 100 || card.readUIntBE(0, 3) !== 0xffd8ff) throw new HttpError(400, 'Could not read that picture.');
  return card;
}

/** What the builder told us. */
function material(input) {
  const story = text(input.story, 3000);
  const commits = (Array.isArray(input.commits) ? input.commits : []).slice(0, 30).map((c) => ({ at: text(c?.at, 40), text: text(c?.text, 140) })).filter((c) => c.text);
  const before = (Array.isArray(input.earlier) ? input.earlier : []).slice(-4).map((e) => ({ when: text(e?.when, 30), told_us: text(e?.told_us, 700), post_said: text(e?.post_said, 120) })).filter((e) => e.told_us);
  const promise = text(input.promise?.text, 200), outcome = input.promise?.outcome, answers = promise && Object.hasOwn(OUTCOMES, outcome);
  if (story.length < (answers ? 10 : 30) && commits.length < 2) throw new HttpError(400, 'Tell a little more first, or add your commits. What happened, and what came next?');
  return { name: text(input.name, 40), ...(Object.hasOwn(LANGUAGES, input.mix) && { mix: input.mix }), answer: text(input.answer, 1000), ...(before.length && { earlier: before }), ...(answers && { promise: { text: promise, outcome } }), shown: text(input.shown, 900), tone: text(input.tone, 900), story, commits, ...(input.photo && { photo: jpeg(input.photo) }) };
}

function ideaOf(given) {
  const idea = Object.fromEntries(['line', 'small', 'form', 'look', 'moment', 'kind'].map((k) => [k, text(given?.[k], 900)]));
  idea.mood = Object.hasOwn(MOODS, given?.mood) ? given.mood : 'loud';
  idea.faces = (Array.isArray(given?.faces) ? given.faces : []).filter((f) => typeof f === 'string' && Object.hasOwn(FACES, f)).slice(0, 6);
  if (!idea.line || !idea.form || !idea.kind) throw new HttpError(400, 'Please pick an idea first.');
  return idea;
}

function posterOf(given) {
  try { return cleanPoster(given, true); } catch { throw new HttpError(400, 'Could not read that post.'); }
}

/** A post as the browser needs it: its layers, its fonts, and anything we can already tell is wrong. */
async function finished(poster, given, idea) {
  const { fonts, missing } = await fontsFor(lettering(poster));
  return { poster, fonts, faults: [...inventedNumbers(poster, given), ...(idea ? looksLike(poster, idea, store.usedPictures()) : []), ...missing.map((f) => `The face ${f} did not load: use another`)] };
}

function linesOf(given, most = 6) {
  const lines = (Array.isArray(given) ? given : []).slice(0, most).map((l) => ({ english: text(l?.english, 200), say: text(l?.say, 240), screen: text(l?.screen, 300) })).filter((l) => l.say);
  if (lines.length < 2) throw new HttpError(400, 'The film needs at least two lines.');
  return lines;
}

const routes = {
  'GET /api/hello': async ({ req }) => ({ live: Boolean(process.env.SARVAM_API_KEY), counted: Boolean(process.env.VISITOR_HEADER && req.headers[process.env.VISITOR_HEADER.toLowerCase()]), // whether each visitor has their own limit
    languages: LABELS, dubLanguages: DUB_LANGUAGES, passages: PASSAGES, narrators: Object.fromEntries(Object.entries(NARRATORS).map(([id, { is }]) => [id, is])) }),

  async 'POST /api/hear'({ req }) {
    const wav = await body(req);
    if (!isOurWav(wav)) throw new HttpError(400, 'Could not read that recording.');
    spend(req, 'calls');
    return { text: await listen(wav) };
  },

  async 'POST /api/question'({ req }) {
    const given = material(await bodyJson(req));
    spend(req, 'calls');
    const shown = given.photo ? await readPicture(given.photo).catch(() => '') : '';
    return { question: await askOne({ ...given, shown }), shown };
  },

  /** A question in Laawab's own voice. */
  async 'POST /api/aloud'({ req }) {
    const input = await bodyJson(req), question = text(input.text, 260);
    if (question.length < 3) throw new HttpError(400, 'There is nothing to say yet.');
    spend(req, 'voices');
    const spelled = await forVoice(question), language = spokenAs(spelled, input.mix);
    return { audio: await speak(spelled, language, voiceFor('warm', language)) };
  },

  /** How this person talks, in a few sentences they can read and change. */
  async 'POST /api/tone'({ req }) {
    const input = await bodyJson(req), given = material(input);
    spend(req, 'calls');
    return { tone: await hearTone({ ...given, samples: text(input.samples, 4000) }) };
  },

  async 'POST /api/ideas'({ req }) {
    const given = material(await bodyJson(req));
    spend(req, 'calls');
    return findIdeas(given, store.usedPictures());
  },

  async 'POST /api/design'({ req }) {
    const input = await bodyJson(req);
    const given = material(input), idea = ideaOf(input.idea);
    spend(req, 'pictures');
    return finished(await design(given, idea), given, idea);
  },

  /** Corrects a post from how it really looked in the browser, or changes it as the person asked. */
  async 'POST /api/redesign'({ req }) {
    const input = await bodyJson(req);
    const given = material(input), idea = ideaOf(input.idea), wish = text(input.wish, 400), poster = posterOf(input.poster);
    const faults = (Array.isArray(input.faults) ? input.faults : []).slice(0, 20).map((f) => text(f, 220)).filter(Boolean);
    spend(req, 'pictures');
    // What the person asks for is also something they told us, so a number in it is not invented.
    const told = wish ? { ...given, answer: `${given.answer} ${wish}`.trim() } : given;
    return finished(await redesign(told, idea, { poster, faults, wish, picture: jpeg(input.picture), hasPhoto: input.hasPhoto === true }), told, wish ? null : idea);
  },

  /** Says what is untrue or badly designed in a post, from how it really looked in the browser. */
  async 'POST /api/review'({ req }) {
    const input = await bodyJson(req);
    const given = material(input), idea = ideaOf(input.idea), poster = posterOf(input.poster);
    spend(req, 'calls');
    return review(given, idea, { poster, picture: jpeg(input.picture) });
  },

  /** Says which numbered marks on a screenshot are people's names or pictures, so that the browser can cover them. */
  async 'POST /api/names'({ req }) {
    const { picture, count } = await bodyJson(req);
    spend(req, 'calls');
    return { marks: await nameMarks(jpeg(picture), Math.max(1, Math.min(200, Math.trunc(Number(count)) || 1))) };
  },

  /** Remembers the kind of post somebody chose, so nobody else gets the same one. */
  async 'POST /api/chosen'({ req }) {
    const input = await bodyJson(req), idea = ideaOf(input.idea);
    const look = input.poster ? ` ${lookOf(posterOf(input.poster), idea)}` : '';
    spend(req, 'calls');
    await store.usePicture(idea.kind.replace(/[\s[\]]+/g, ' ').slice(0, 110) + look);
    return {};
  },

  /** The words of a film: what is said, and what is seen while it is said. */
  async 'POST /api/film/lines'({ req }) {
    const input = await bodyJson(req), given = material(input);
    if (!Object.hasOwn(LANGUAGES, input.language)) throw new HttpError(400, 'Please pick a language.');
    spend(req, 'films');
    return { lines: await writeLines(given, ideaOf(input.idea), input.language) };
  },

  /** The scenes of a film. Given earlier scenes, a picture of them and their faults, it corrects them. */
  async 'POST /api/film/scenes'({ req }) {
    const input = await bodyJson(req), given = material(input), lines = linesOf(input.lines), poster = posterOf(input.poster), hasPhoto = Boolean(input.hasPhoto);
    spend(req, 'pictures');
    let scenes;
    if (input.scenes) {
      let old;
      try { old = input.scenes.slice(0, lines.length - 1).map((s) => cleanScene(s, hasPhoto)); } catch { throw new HttpError(400, 'Could not read those scenes.'); }
      scenes = await fixScenes(lines, poster, { scenes: old, picture: jpeg(input.picture), faults: (Array.isArray(input.faults) ? input.faults : []).slice(0, 16).map((f) => text(f, 260)), hasPhoto, mix: given.mix });
    } else scenes = await drawScenes(given, lines, poster, hasPhoto);
    const all = [...scenes, lastScene(poster)], { fonts, missing } = await fontsFor(all.flatMap(lettering));
    return { scenes: all, fonts, faults: [...scenes.flatMap((s, i) => inventedNumbers(s, given, { layers: scenes.flatMap((o) => o.layers) }).map((f) => `Scene ${i + 1}: ${f}`)), ...missing.map((f) => `The face ${f} did not load: use another`)] };
  },

  /** The words of a recap: one spoken line for each earlier post. `scenes` are the posts, titles and days as the browser laid them out, and only their fonts are looked up. */
  async 'POST /api/film/recap'({ req }) {
    const input = await bodyJson(req);
    if (!Object.hasOwn(LANGUAGES, input.language)) throw new HttpError(400, 'Please pick a language.');
    const posts = (Array.isArray(input.posts) ? input.posts : []).slice(0, RECAP).map((p) => ({ told_us: text(p?.told_us, 700), post_says: text(p?.post_says, 400) })).filter((p) => p.told_us);
    if (posts.length < 2) throw new HttpError(400, 'A recap needs at least two posts.');
    const scenes = (Array.isArray(input.scenes) ? input.scenes : []).slice(0, RECAP * 2 + 1).map(posterOf);
    spend(req, 'films');
    const [lines, { fonts }] = await Promise.all([writeRecap({ name: text(input.name, 40), tone: text(input.tone, 900), posts }, input.language), fontsFor(scenes.flatMap(lettering))]);
    return { lines, fonts };
  },

  /** Checks that somebody read the sentence in which they agree to have their voice copied. */
  async 'POST /api/film/mine'({ req }) {
    const wav = await body(req), language = req.headers['x-passage'] === 'hi' ? 'hi' : 'en';
    if (!isOurWav(wav)) throw new HttpError(400, 'Could not read that recording.');
    if (seconds(wav) < 5) throw new HttpError(400, 'That was too short. Read the whole sentence.');
    if (seconds(wav) > 15) throw new HttpError(400, 'That was too long. Read only the sentence, a little faster.');
    spend(req, 'calls');
    if (!agreed(await listen(wav), language)) throw new HttpError(400, 'I couldn’t hear the whole sentence. Read it again as it is written, somewhere quiet.');
    return { proof: prove(wav, 'mine') };
  },

  /** The voice of a film, in one take: lines recorded one by one each came back in a slightly different pitch and mood. */
  async 'POST /api/film/voice'({ req }) {
    const input = await bodyJson(req), lines = linesOf(input.lines, RECAP * 2 + 1);
    if (!Object.hasOwn(LANGUAGES, input.language)) throw new HttpError(400, 'Please pick a language.');
    const mine = input.voice === 'mine' && Buffer.from(typeof input.mine === 'string' ? input.mine : '', 'base64');
    if (mine && !proven(mine, 'mine', input.proof)) throw new HttpError(400, 'Please record your voice again.');
    if (!mine && !Object.hasOwn(NARRATORS, input.voice)) throw new HttpError(400, 'Please pick a voice.');
    spend(req, 'films');
    const script = lines.map(({ say }) => (/[.?!।…]$/.test(say) ? say : `${say}.`)).join('\n\n');
    if (script.length > 1500) throw new HttpError(400, 'That is too much to say in one film. Make some lines shorter.');
    if (mine && script.length > 1000) throw new HttpError(400, 'That is too much to say in your voice. Make some lines shorter.');
    const audio = mine ? await speakLike(mine, script, input.language) : await speak(script, input.language, voiceFor(input.voice, input.language));
    return { audio, proof: prove(Buffer.from(audio, 'base64'), 'film') }; // so that only voices made here can be dubbed
  },

  /** Starts dubbing the voice of a film into another language, in the same voice. */
  async 'POST /api/film/dub'({ req }) {
    const input = await bodyJson(req), voice = Buffer.from(text(input.audio, MAX_BODY), 'base64');
    if (!Object.hasOwn(LANGUAGES, input.from) || !Object.hasOwn(DUB_LANGUAGES, input.language)) throw new HttpError(400, 'Please pick a language.');
    if (forDub(input.from) === input.language) throw new HttpError(400, 'The film is already in that language. Pick another.');
    if (!proven(voice, 'film', input.proof)) throw new HttpError(400, 'Please make the film again first. Its voice is too old to dub.');
    const long = mp3Seconds(voice);
    if (!long) throw new HttpError(400, 'Could not read the voice of that film.');
    if (long > LONGEST) throw new HttpError(400, `Only films of up to ${LONGEST} seconds can be dubbed. Shorten a line first.`);
    spend(req, 'dubs');
    return { id: await dub(voice, input.from, input.language) };
  },

  /** The dubbed voice once it is ready, or how far it is. */
  async 'POST /api/film/dubbed'({ req }) {
    const { id, language } = await bodyJson(req);
    if (!/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/.test(id) || !Object.hasOwn(DUB_LANGUAGES, language)) throw new HttpError(400, 'Could not find that film.');
    return dubbed(id, language);
  },

  /** What the slides after the post say. None, if the story is a single moment. */
  async 'POST /api/slides/words'({ req }) {
    const input = await bodyJson(req), given = material(input);
    spend(req, 'calls');
    return { words: await writeSlides(given, ideaOf(input.idea)) };
  },

  /** The slides themselves. Given earlier ones, a picture of them and their faults or a wish, it corrects them. */
  async 'POST /api/slides'({ req }) {
    const input = await bodyJson(req), given = material(input), poster = posterOf(input.poster), hasPhoto = Boolean(input.hasPhoto), wish = text(input.wish, 400);
    const words = (Array.isArray(input.words) ? input.words : []).slice(0, 5).map((s) => ({ big: text(s?.big, 90), small: text(s?.small, 260), form: text(s?.form, 400) })).filter((s) => s.big);
    if (words.length < 2) throw new HttpError(400, 'A carousel needs at least two more slides.');
    spend(req, 'pictures');
    let deck;
    if (input.deck) {
      const old = (Array.isArray(input.deck) ? input.deck : []).slice(0, words.length).map(posterOf);
      if (old.length < words.length) throw new HttpError(400, 'Some slides are missing.');
      deck = await fixSlides(words, poster, { deck: old, picture: jpeg(input.picture), faults: (Array.isArray(input.faults) ? input.faults : []).slice(0, 16).map((f) => text(f, 260)), wish, hasPhoto, mix: given.mix });
    } else deck = await drawSlides(given, words, poster, hasPhoto);
    if (!wish && !input.changed) deck = dropStrays(deck, words, given.name);
    const { fonts, missing } = await fontsFor([poster, ...deck].flatMap(lettering)), told = wish ? { ...given, answer: `${given.answer} ${wish}` } : given;
    return { deck, fonts, faults: [...(wish || input.changed ? [] : lostWords(deck, words)), ...deck.flatMap((s, i) => inventedNumbers(s, told, { layers: deck.flatMap((o) => o.layers) }).map((f) => `Slide ${i + 2}: ${f}`)), ...missing.map((f) => `The face ${f} did not load: use another`)] };
  },

  async 'POST /api/posts'({ req }) {
    const input = await bodyJson(req);
    const given = material(input);
    if (!Object.hasOwn(POST_LANGUAGES, input.postLanguage)) throw new HttpError(400, 'Please pick a language for the posts.');
    const picture = text(input.picture, 600);
    spend(req, 'calls');
    return writePosts({ ...given, picture, story: [given.story, given.answer, given.shown && `(My screenshot shows: ${given.shown})`].filter(Boolean).join('\n'), postLanguage: input.postLanguage, samples: text(input.samples, 4000) });
  },

  /** How a post ends on what comes next: a line for the captions, and a second picture. Given `big`, it only draws the picture again, for a post that has changed. */
  async 'POST /api/promise'({ req }) {
    const input = await bodyJson(req), promised = text(input.promised, 200), poster = posterOf(input.poster), big = text(input.big, 60);
    if (promised.length < 6) throw new HttpError(400, 'Say what you will do next, in a few words.');
    let words = { big };
    if (!big) { const given = material(input); spend(req, 'calls'); words = await writePromise(given, promised); }
    const next = cleanPoster(nextCard(poster, words.big, promised)), { fonts } = await fontsFor(lettering(next));
    return { ...words, poster: next, fonts };
  },

  /** One caption as it stands on the page, in another language. One at a time, because Mayura costs more than writing it did. */
  async 'POST /api/posts/translate'({ req }) {
    const input = await bodyJson(req), post = text(input.post, 4000);
    if (!post) throw new HttpError(400, 'There is no caption to translate yet.');
    if (!Object.hasOwn(LANGUAGES, input.language)) throw new HttpError(400, 'Please pick a language.');
    if (input.gender && !['Male', 'Female'].includes(input.gender)) throw new HttpError(400, 'Please pick how the caption speaks.');
    spend(req, 'calls');
    return translatePost(post, input.language, input.gender);
  },

  async 'POST /api/commits'({ req }) {
    const { repo: given, since } = await bodyJson(req);
    const repo = repoOf(given);
    if (!repo) throw new HttpError(400, 'That does not look like a GitHub repo. Try github.com/you/project.');
    const from = new Date(since);
    if (typeof since !== 'string' || Number.isNaN(from.getTime())) throw new HttpError(400, 'Please pick which days to read.');
    spend(req, 'calls');
    const { problem, commits } = await commitsSince(repo, from.toISOString());
    if (problem === 404) throw new HttpError(404, 'I could not find that repo. It has to be public.');
    if (problem === 403 || problem === 429) throw new HttpError(429, 'GitHub is asking us to slow down. Try again in a while, or just tell the story.');
    if (problem === 409) return { commits: [] }; // an empty repo
    if (problem) throw new Error(`GitHub answered ${problem}`);
    return { commits };
  },
};

const compiled = Object.entries(routes).map(([route, handler]) => {
  const [method, pattern] = route.split(' ');
  return { method, handler, regex: new RegExp(`^${pattern.replace('.', '\\.').replace(/:(\w+)/g, '(?<$1>[\\w-]+)')}$`) };
});

const SAFE = {
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' https://api.github.com; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; frame-ancestors 'none'",
};

async function serveFile(pathname, res) {
  const page = pathname === '/' ? '/index.html' : pathname;
  const file = path.join(PUBLIC, path.normalize(page));
  if (!file.startsWith(PUBLIC + path.sep)) throw new HttpError(404, 'Not found');
  const content = await fs.readFile(file).catch(() => { throw new HttpError(404, 'Not found'); });
  res.writeHead(200, { ...SAFE, 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  res.end(content);
}

export const server = http.createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, 'http://local');
    if (req.method === 'POST' && req.headers['sec-fetch-site'] === 'cross-site') throw new HttpError(403, 'Please open Laawab itself.');
    for (const { method, regex, handler } of compiled) {
      const match = method === req.method && regex.exec(pathname);
      if (!match) continue;
      const out = await handler({ req, ...match.groups });
      const picture = Buffer.isBuffer(out);
      res.writeHead(200, { ...SAFE, 'Content-Type': picture ? 'image/jpeg' : 'application/json', 'Cache-Control': 'no-store' });
      return res.end(picture ? out : JSON.stringify(out));
    }
    if (req.method !== 'GET') throw new HttpError(404, 'Not found');
    await serveFile(pathname, res);
  } catch (err) {
    if (!err.status) console.error(err);
    res.writeHead(err.status || 502, { ...SAFE, 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: err.status ? err.message : 'Something went wrong. Please try again.' }));
  }
});

if (process.argv[1] === import.meta.filename) {
  await store.load();
  if (!process.env.SARVAM_API_KEY) console.warn('SARVAM_API_KEY is not set, so the page opens but cannot make posts.');
  const port = Number(process.env.PORT || 3000);
  process.on('SIGTERM', () => server.close(() => process.exit())); // the host asks for this before every new version
  if (process.env.VISITOR_HEADER) server.once('request', (req) => { if (!req.headers[process.env.VISITOR_HEADER.toLowerCase()]) console.warn(`No ${process.env.VISITOR_HEADER} on the first request. If that goes on, every visitor shares one limit.`); });
  server.listen(port, () => console.log(`Laawab is on http://localhost:${port}`));
}
