// The series: what somebody posted before, kept in their own browser, so that the next post can pick up where the last one stopped.
import { canvas as blank } from './paint.js';

const KEY = 'laawab.series', MOST = 24, GIVEN = 4; // how many are kept, and how many of them the models hear about
const read = () => { try { const all = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(all) ? all : []; } catch { return []; } };
const write = (all) => { try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* a private window, or no room: the post itself is safe */ } };

export const episodes = read;
export const forget = () => { try { localStorage.removeItem(KEY); localStorage.removeItem('laawab.goal'); } catch { /* nothing was kept */ } };
/** Keeps a post: its layout, so that a recap can play it, or a larger picture of it if it holds a photo, which we don't keep by itself. Picking another one from the same three replaces it. */
export function keep({ id, name, story, line, small, poster, canvas, promise }) {
  const drawn = (w, h) => { const c = blank(w, h); c.getContext('2d').drawImage(canvas, 0, 0, w, h); return c.toDataURL('image/jpeg', 0.8); }, photo = poster.layers.some((l) => l.type === 'photo');
  const all = read(), was = all.find((e) => e.id === id);
  write([...all.filter((e) => e.id !== id), { id, at: was?.at ?? Date.now(), name, story: story.slice(0, 700), line, small, ...(promise && { promise }), ...(was?.outcome && { outcome: was.outcome }), picture: drawn(216, 270), ...(photo ? { large: drawn(720, 900) } : { poster }) }].slice(-MOST));
}

/** Notes what came of the promise that a post ended on: "kept", "open" or "wrong". */
export const settle = (id, outcome) => write(read().map((e) => (e.id === id ? { ...e, outcome } : e)));

const GOAL = 'laawab.goal';
/** How many posts a week they set out to make. */
export const goal = () => { try { return Number(localStorage.getItem(GOAL)) || 3; } catch { return 3; } };
export const setGoal = (n) => { try { localStorage.setItem(GOAL, n); } catch { /* it still counts until the page is closed */ } };

const day = (t) => new Date(t).setHours(0, 0, 0, 0);
const ago = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
/** "today", "yesterday", "3 days ago". */
export const when = (at) => ago.format(Math.round((day(at) - day(Date.now())) / 864e5), 'day');
/** The latest posts about one project, for the models. */
export const earlier = (name) => read().filter((e) => e.name === name).slice(-GIVEN).map((e) => ({ when: when(e.at), told_us: e.story, post_said: e.line }));
