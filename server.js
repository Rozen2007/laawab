import { timingSafeEqual } from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { askOne, design, findIdeas, inventedNumbers, looksLike, lookOf, MOODS, nameMarks, readPicture, redesign, review } from './designer.js';
import { cleanScene, drawScenes, fixScenes, lastScene, NARRATORS, writeLines } from './film.js';
import { FACES, fontsFor } from './fonts.js';
import { commitsSince, repoOf } from './github.js';
import { listen, speak } from './sarvam.js';
import { cleanPoster, lettering } from './poster.js';
import * as store from './store.js';
import { isOurWav } from './wav.js';
import { CAST, FORMATS, LANGUAGES, POST_LANGUAGES, readCard, TRACKS, writePosts, writeShow, YOUR_VOICES } from './writer.js';

const MAX_BODY = 1_000_000; // about 31 seconds of speech, or a picture with its code; Saaras takes up to 30 seconds per request
const MAX_CARD = 600_000;
const KEEP_MS = 2 * 3600_000; // how long an unshared show stays in memory
const PUBLIC = path.join(import.meta.dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png' };
const recent = new Map();
const spent = { day: '', shows: 0, calls: 0, pictures: 0, films: 0 };

const callLimit = () => Number(process.env.DAILY_CALL_LIMIT || 600);
const pictureLimit = () => Number(process.env.DAILY_PICTURE_LIMIT || 300);

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function spend(kind, limit) {
  const today = new Date().toISOString().slice(0, 10);
  if (spent.day !== today) Object.assign(spent, { day: today, shows: 0, calls: 0, pictures: 0, films: 0 });
  if (spent[kind] >= limit) throw new HttpError(429, 'The theatre is full for today. Please come back tomorrow.');
  spent[kind]++;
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

/** What a show and its posts are both written from. */
function material(input) {
  const story = text(input.story, 3000);
  const commits = (Array.isArray(input.commits) ? input.commits : []).slice(0, 30).map((c) => ({ at: text(c?.at, 40), text: text(c?.text, 140) })).filter((c) => c.text);
  if (story.length < 30 && commits.length < 2) throw new HttpError(400, 'Tell a little more first, or add your commits. What went wrong, and what happened next?');
  return { name: text(input.name, 40), answer: text(input.answer, 1000), shown: text(input.shown, 900), track: TRACKS.includes(input.track) ? input.track : '', story, commits, ...(input.photo && { photo: jpeg(input.photo) }) };
}

/** Voices every line, four at a time, keeping the order. */
async function voiceAll(lines, language, you) {
  const audio = new Array(lines.length);
  let next = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (next < lines.length) {
      const i = next++;
      audio[i] = await speak(lines[i].say, language, lines[i].who === 'you' ? you : CAST[lines[i].who].voice);
    }
  }));
  return audio;
}

function ideaOf(given) {
  const idea = Object.fromEntries(['line', 'small', 'form', 'look', 'moment', 'kind'].map((k) => [k, text(given?.[k], 900)]));
  idea.mood = Object.hasOwn(MOODS, given?.mood) ? given.mood : 'loud';
  idea.faces = (Array.isArray(given?.faces) ? given.faces : []).filter((f) => typeof f === 'string' && Object.hasOwn(FACES, f)).slice(0, 4);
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

function linesOf(given) {
  const lines = (Array.isArray(given) ? given : []).slice(0, 6).map((l) => ({ english: text(l?.english, 200), say: text(l?.say, 240), screen: text(l?.screen, 300) })).filter((l) => l.say);
  if (lines.length < 2) throw new HttpError(400, 'The film needs at least two lines.');
  return lines;
}

const same = (a, b) => typeof a === 'string' && typeof b === 'string' && b.length > 0 && a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const onShow = ({ title, name, track, lines }) => ({ title, name, track, lines: lines.map(({ who, beat, caption, audio }) => ({ who, beat, caption, audio })) });

const routes = {
  'GET /api/hello': async () => ({ live: Boolean(process.env.SARVAM_API_KEY), languages: LANGUAGES, tracks: TRACKS, narrators: Object.entries(NARRATORS).map(([id, { is }]) => [id, is]) }),

  async 'POST /api/card'({ req }) {
    const card = jpeg((await bodyJson(req)).card);
    spend('calls', callLimit());
    return readCard(card);
  },

  async 'POST /api/hear'({ req }) {
    const wav = await body(req);
    if (!isOurWav(wav)) throw new HttpError(400, 'Could not read that recording.');
    spend('calls', callLimit());
    return { text: await listen(wav) };
  },

  async 'POST /api/question'({ req }) {
    const given = material(await bodyJson(req));
    spend('calls', callLimit());
    const shown = given.photo ? await readPicture(given.photo).catch(() => '') : '';
    return { question: await askOne({ ...given, shown }), shown };
  },

  async 'POST /api/ideas'({ req }) {
    const given = material(await bodyJson(req));
    spend('calls', callLimit());
    return findIdeas(given, store.usedPictures());
  },

  async 'POST /api/design'({ req }) {
    const input = await bodyJson(req);
    const given = material(input), idea = ideaOf(input.idea);
    spend('pictures', pictureLimit());
    return finished(await design(given, idea), given, idea);
  },

  /** Corrects a post from how it really looked in the browser, or changes it as the person asked. */
  async 'POST /api/redesign'({ req }) {
    const input = await bodyJson(req);
    const given = material(input), idea = ideaOf(input.idea), wish = text(input.wish, 400), poster = posterOf(input.poster);
    const faults = (Array.isArray(input.faults) ? input.faults : []).slice(0, 20).map((f) => text(f, 220)).filter(Boolean);
    spend('pictures', pictureLimit());
    // What the person asks for is also something they told us, so a number in it is not invented.
    const told = wish ? { ...given, answer: `${given.answer} ${wish}`.trim() } : given;
    return finished(await redesign(told, idea, { poster, faults, wish, picture: jpeg(input.picture), hasPhoto: input.hasPhoto === true }), told, wish ? null : idea);
  },

  /** Says what is untrue or badly designed in a post, from how it really looked in the browser. */
  async 'POST /api/review'({ req }) {
    const input = await bodyJson(req);
    const given = material(input), idea = ideaOf(input.idea), poster = posterOf(input.poster);
    spend('calls', callLimit());
    return review(given, idea, { poster, picture: jpeg(input.picture) });
  },

  /** Says which numbered marks on a screenshot are people's names or pictures, so that the browser can cover them. */
  async 'POST /api/names'({ req }) {
    const { picture, count } = await bodyJson(req);
    spend('calls', callLimit());
    return { marks: await nameMarks(jpeg(picture), Math.max(1, Math.min(200, Math.trunc(Number(count)) || 1))) };
  },

  /** Remembers the kind of post somebody chose, so nobody else gets the same one. */
  async 'POST /api/chosen'({ req }) {
    const input = await bodyJson(req), idea = ideaOf(input.idea);
    const look = input.poster ? ` ${lookOf(posterOf(input.poster), idea)}` : '';
    spend('calls', callLimit());
    await store.usePicture(idea.kind.replace(/[\s[\]]+/g, ' ').slice(0, 110) + look);
    return {};
  },

  async 'POST /api/show'({ req }) {
    const input = await bodyJson(req);
    const given = material(input);
    if (!Object.hasOwn(LANGUAGES, input.language)) throw new HttpError(400, 'Please pick a language.');
    if (!Object.hasOwn(YOUR_VOICES, input.voice)) throw new HttpError(400, 'Please pick a voice.');
    spend('shows', Number(process.env.DAILY_SHOW_LIMIT || 80));
    const script = await writeShow({ ...given, language: input.language, voice: input.voice });
    const audio = await voiceAll(script.lines, input.language, YOUR_VOICES[input.voice].voice);
    const show = { title: script.title, name: given.name, track: given.track, lines: script.lines.map((line, i) => ({ ...line, audio: audio[i] })) };
    const id = store.newId();
    for (const [old, { at }] of recent) if (Date.now() - at > KEEP_MS) recent.delete(old);
    recent.set(id, { at: Date.now(), show });
    return { id, ...onShow(show) };
  },

  /** The words of a film: what is said, and what is seen while it is said. */
  async 'POST /api/film/lines'({ req }) {
    const input = await bodyJson(req), given = material(input);
    if (!Object.hasOwn(LANGUAGES, input.language)) throw new HttpError(400, 'Please pick a language.');
    spend('films', Number(process.env.DAILY_FILM_LIMIT || 100));
    return { lines: await writeLines(given, ideaOf(input.idea), input.language) };
  },

  /** The scenes of a film. Given earlier scenes, a picture of them and their faults, it corrects them. */
  async 'POST /api/film/scenes'({ req }) {
    const input = await bodyJson(req), given = material(input), lines = linesOf(input.lines), poster = posterOf(input.poster), hasPhoto = Boolean(input.hasPhoto);
    spend('pictures', pictureLimit());
    let scenes;
    if (input.scenes) {
      let old;
      try { old = input.scenes.slice(0, lines.length - 1).map((s) => cleanScene(s, hasPhoto)); } catch { throw new HttpError(400, 'Could not read those scenes.'); }
      scenes = await fixScenes(lines, poster, { scenes: old, picture: jpeg(input.picture), faults: (Array.isArray(input.faults) ? input.faults : []).slice(0, 16).map((f) => text(f, 260)), hasPhoto });
    } else scenes = await drawScenes(given, lines, poster, hasPhoto);
    const all = [...scenes, lastScene(poster)], { fonts, missing } = await fontsFor(all.flatMap(lettering));
    return { scenes: all, fonts, faults: [...scenes.flatMap((s, i) => inventedNumbers(s, given).map((f) => `Scene ${i + 1}: ${f}`)), ...missing.map((f) => `The face ${f} did not load: use another`)] };
  },

  /** The voice of a film, one clip for each line. */
  async 'POST /api/film/voice'({ req }) {
    const input = await bodyJson(req), lines = linesOf(input.lines);
    if (!Object.hasOwn(LANGUAGES, input.language)) throw new HttpError(400, 'Please pick a language.');
    if (!Object.hasOwn(NARRATORS, input.voice)) throw new HttpError(400, 'Please pick a voice.');
    spend('films', Number(process.env.DAILY_FILM_LIMIT || 100));
    return { audio: await voiceAll(lines.map(({ say }) => ({ who: 'you', say })), input.language, NARRATORS[input.voice].voice) };
  },

  async 'POST /api/posts'({ req }) {
    const input = await bodyJson(req);
    const given = material(input);
    if (!Object.hasOwn(POST_LANGUAGES, input.postLanguage)) throw new HttpError(400, 'Please pick a language for the posts.');
    const picture = text(input.picture, 600);
    const days = picture ? 0 : Math.max(1, Math.min(FORMATS.length, Math.trunc(Number(input.days)) || 1));
    spend('calls', callLimit());
    return writePosts({ ...given, picture, story: [given.story, given.answer, given.shown && `(My screenshot shows: ${given.shown})`].filter(Boolean).join('\n'), formats: FORMATS.slice(0, days), postLanguage: input.postLanguage, samples: text(input.samples, 4000) });
  },

  async 'POST /api/commits'({ req }) {
    const { repo: given, since } = await bodyJson(req);
    const repo = repoOf(given);
    if (!repo) throw new HttpError(400, 'That does not look like a GitHub repo. Try github.com/you/project.');
    const from = new Date(since);
    if (typeof since !== 'string' || Number.isNaN(from.getTime())) throw new HttpError(400, 'Please pick which days to read.');
    spend('calls', callLimit());
    const { problem, commits } = await commitsSince(repo, from.toISOString());
    if (problem === 404) throw new HttpError(404, 'I could not find that repo. It has to be public.');
    if (problem === 403 || problem === 429) throw new HttpError(429, 'GitHub is asking us to slow down. Try again in a while, or just tell the story.');
    if (problem === 409) return { commits: [] }; // an empty repo
    if (problem) throw new Error(`GitHub answered ${problem}`);
    return { commits };
  },

  /** Hanging a show takes only its id, so nobody can put words in the hall that the theatre did not write. */
  async 'POST /api/hall'({ req }) {
    const { id, card, mine } = await bodyJson(req);
    if (mine !== true) throw new HttpError(400, 'Please confirm that this is your own card and story.');
    const picture = jpeg(card);
    const made = recent.get(id);
    if (!made) throw new HttpError(404, 'This show is too old to hang up. Please make it again.');
    recent.delete(id);
    const entry = await store.hang(made.show, picture);
    return { id: entry.id, removeKey: entry.removeKey };
  },

  'GET /api/hall': async () => store.newest(60).map(({ id, title, name, track }) => ({ id, title, name, track })),

  async 'GET /api/hall/:id'({ id }) {
    const entry = store.find(id);
    if (!entry) throw new HttpError(404, 'This show has been taken down.');
    return onShow(entry);
  },

  async 'POST /api/hall/:id/remove'({ req, id }) {
    const { key } = await bodyJson(req);
    const entry = store.find(id);
    if (!entry) throw new HttpError(404, 'This show has already been taken down.');
    if (!same(key, entry.removeKey) && !same(key, process.env.ADMIN_KEY)) throw new HttpError(403, 'Only the person who hung this show can take it down.');
    await store.takeDown(id);
    return {};
  },

  async 'GET /cards/:id.jpg'({ id }) {
    if (!store.find(id)) throw new HttpError(404, 'Not found');
    return store.cardOf(id);
  },
};

const compiled = Object.entries(routes).map(([route, handler]) => {
  const [method, pattern] = route.split(' ');
  return { method, handler, regex: new RegExp(`^${pattern.replace('.', '\\.').replace(/:(\w+)/g, '(?<$1>[\\w-]+)')}$`) };
});

const SAFE = {
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; frame-ancestors 'none'",
};

async function serveFile(pathname, res) {
  const page = pathname === '/' ? '/index.html' : pathname === '/hall' ? '/hall.html' : pathname === '/show' ? '/show.html' : pathname;
  const file = path.join(PUBLIC, path.normalize(page));
  if (!file.startsWith(PUBLIC + path.sep)) throw new HttpError(404, 'Not found');
  const content = await fs.readFile(file).catch(() => { throw new HttpError(404, 'Not found'); });
  res.writeHead(200, { ...SAFE, 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  res.end(content);
}

export const server = http.createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, 'http://local');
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
    res.end(JSON.stringify({ error: err.status ? err.message : 'The actors forgot their lines. Please try again.' }));
  }
});

if (process.argv[1] === import.meta.filename) {
  await store.load();
  if (!process.env.SARVAM_API_KEY) console.warn('SARVAM_API_KEY is not set, so only the sample show will work.');
  const port = Number(process.env.PORT || 3000);
  server.listen(port, () => console.log(`Laawab is on http://localhost:${port}`));
}
