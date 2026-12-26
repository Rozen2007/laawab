// The series: what somebody posted before, kept in their own browser, so that the next post can pick up where the last one stopped.
const KEY = 'laawab.series', MOST = 24, GIVEN = 4; // how many are kept, and how many of them the models hear about
const read = () => { try { const all = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(all) ? all : []; } catch { return []; } };
const write = (all) => { try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* a private window, or no room: the post itself is safe */ } };

export const episodes = read;
export const forget = () => { try { localStorage.removeItem(KEY); } catch { /* nothing was kept */ } };
/** Keeps a post. Picking another one from the same three replaces it. */
export function keep({ id, name, story, line, canvas }) {
  const small = Object.assign(document.createElement('canvas'), { width: 216, height: 270 });
  small.getContext('2d').drawImage(canvas, 0, 0, 216, 270);
  const all = read(), was = all.find((e) => e.id === id);
  write([...all.filter((e) => e.id !== id), { id, at: was?.at ?? Date.now(), name, story: story.slice(0, 700), line, picture: small.toDataURL('image/jpeg', 0.8) }].slice(-MOST));
}

const day = (t) => new Date(t).setHours(0, 0, 0, 0);
const ago = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
/** "today", "yesterday", "3 days ago". */
export const when = (at) => ago.format(Math.round((day(at) - day(Date.now())) / 864e5), 'day');
/** The latest posts about one project, for the models. */
export const earlier = (name) => read().filter((e) => e.name === name).slice(-GIVEN).map((e) => ({ when: when(e.at), told_us: e.story, post_said: e.line }));
