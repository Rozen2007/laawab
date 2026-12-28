// How much Laawab makes in a day, for everyone together and for each visitor, so that one person can't use up the credits.
import { createHash, randomBytes } from 'node:crypto';

const DEFAULTS = {
  calls: { all: 600, each: 90 }, // questions, ideas, checks, captions, recordings
  pictures: { all: 300, each: 45 }, // posts and film scenes laid out or corrected
  dubs: { all: 5, each: 2 }, // about 9 rupees each
  voices: { all: 120, each: 12 }, // questions asked out loud, about 0.3 rupees each
  films: { all: 100, each: 12 }, // scripts and voices: two for each film
};
const NAMES = { calls: 'CALL', pictures: 'PICTURE', voices: 'VOICE', films: 'FILM', dubs: 'DUB' };
const limit = (kind, who) => Number(process.env[`${who === 'all' ? 'DAILY' : 'VISITOR'}_${NAMES[kind]}_LIMIT`] || DEFAULTS[kind][who]);

let day = '', salt, counts, dearDay = '', before = 0;
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

/** The internet address a request came from. Behind a host's proxy it is in a header that the proxy sets itself. */
export function addressOf(req) {
  const given = process.env.VISITOR_HEADER && req.headers[process.env.VISITOR_HEADER.toLowerCase()];
  const address = String(given || req.socket.remoteAddress || '').trim();
  return address.includes(':') && !address.includes('.') ? address.split(':').slice(0, 4).join(':') : address; // one home has many IPv6 addresses
}

/** Whether the models have cost as much as they may in a day. `paid` is what they cost since the server started, in rupees. */
export function tooDear(paid) {
  if (dearDay !== today()) { dearDay = today(); before = paid; }
  return paid - before >= Number(process.env.DAILY_RUPEES || 150);
}

/** Counts one use. Says who has reached the limit: "all", "each", or nobody. The address is never stored, only a scrambled form of it, until midnight. */
export function use(kind, address) {
  if (day !== today()) { day = today(); salt = randomBytes(16); counts = new Map(); }
  const one = `${kind} ${createHash('sha256').update(salt).update(address).digest('base64')}`, count = (key) => counts.get(key) ?? 0;
  if (count(one) >= limit(kind, 'each')) return 'each';
  if (count(kind) >= limit(kind, 'all')) return 'all';
  for (const key of [one, kind]) counts.set(key, count(key) + 1);
  return '';
}
