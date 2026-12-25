import { timingSafeEqual } from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { listen, speak } from './sarvam.js';
import * as store from './store.js';
import { isOurWav } from './wav.js';
import { CAST, LANGUAGES, readCard, TRACKS, writeShow, YOUR_VOICES } from './writer.js';

const MAX_BODY = 1_000_000; // about 31 seconds of speech; Saaras takes up to 30 per request
const MAX_CARD = 600_000;
const KEEP_MS = 2 * 3600_000; // how long an unshared show stays in memory
const PUBLIC = path.join(import.meta.dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml' };
const recent = new Map();
const spent = { day: '', shows: 0, calls: 0 };

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function spend(kind, limit) {
  const today = new Date().toISOString().slice(0, 10);
  if (spent.day !== today) Object.assign(spent, { day: today, shows: 0, calls: 0 });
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
  if (card.length > MAX_CARD) throw new HttpError(413, 'That card picture is too big.');
  if (card.length < 100 || card.readUIntBE(0, 3) !== 0xffd8ff) throw new HttpError(400, 'Could not read that card picture.');
  return card;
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

const same = (a, b) => typeof a === 'string' && typeof b === 'string' && b.length > 0 && a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const onShow = ({ title, name, track, lines }) => ({ title, name, track, lines: lines.map(({ who, caption, audio }) => ({ who, caption, audio })) });

const routes = {
  'GET /api/hello': async () => ({ live: Boolean(process.env.SARVAM_API_KEY), languages: LANGUAGES, tracks: TRACKS }),

  async 'POST /api/card'({ req }) {
    const card = jpeg((await bodyJson(req)).card);
    spend('calls', Number(process.env.DAILY_CALL_LIMIT || 600));
    return readCard(card);
  },

  async 'POST /api/hear'({ req }) {
    const wav = await body(req);
    if (!isOurWav(wav)) throw new HttpError(400, 'Could not read that recording.');
    spend('calls', Number(process.env.DAILY_CALL_LIMIT || 600));
    return { text: await listen(wav, ['Sarvam', 'Bulbul', 'Saaras', 'API key', 'hackathon', 'deadline', 'bug']) };
  },

  async 'POST /api/show'({ req }) {
    const input = await bodyJson(req);
    const story = text(input.story, 3000);
    const name = text(input.name, 40);
    const track = TRACKS.includes(input.track) ? input.track : '';
    if (story.length < 30) throw new HttpError(400, 'Tell a little more first. What went wrong, and what happened next?');
    if (!Object.hasOwn(LANGUAGES, input.language)) throw new HttpError(400, 'Please pick a language.');
    if (!Object.hasOwn(YOUR_VOICES, input.voice)) throw new HttpError(400, 'Please pick a voice.');
    spend('shows', Number(process.env.DAILY_SHOW_LIMIT || 80));
    const script = await writeShow({ name, track, story, language: input.language });
    const audio = await voiceAll(script.lines, input.language, YOUR_VOICES[input.voice]);
    const show = { title: script.title, name, track, lines: script.lines.map((line, i) => ({ ...line, audio: audio[i] })) };
    const id = store.newId();
    for (const [old, { at }] of recent) if (Date.now() - at > KEEP_MS) recent.delete(old);
    recent.set(id, { at: Date.now(), show });
    return { id, post: script.post, ...onShow(show) };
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
  const page = pathname === '/' ? '/index.html' : pathname === '/hall' ? '/hall.html' : pathname;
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
  server.listen(port, () => console.log(`Nautanki is on http://localhost:${port}`));
}
