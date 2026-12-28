// Says what Laawab is making and when it is ready, wherever somebody is on the page or in their browser.
import { press } from './story.js';

const box = document.getElementById('notices'), title = document.title, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const show = (id) => document.getElementById(id).scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
const button = (text, onclick) => Object.assign(document.createElement('button'), { textContent: text, onclick });
const inView = (id) => { const { top, bottom } = document.getElementById(id).getBoundingClientRect(); return top >= 0 && bottom <= innerHeight; };

/** Reaches somebody who went to another tab: in the title of this one, and by their system if they allowed it. */
function callBack(text) {
  if (!document.hidden) return;
  document.title = `Ready: ${text}`;
  if (globalThis.Notification?.permission !== 'granted') return;
  try { Object.assign(new Notification('Laawab', { body: text, icon: 'icon.svg' }), { onclick() { window.focus(); this.close(); } }); } catch { /* Android allows these only from a service worker. The title still says it */ }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) document.title = title; });

/** Only the newest good news stays, so that notes never pile up over the page. */
const clear = () => box.querySelectorAll('.ready').forEach((n) => n.remove());

/** Shows that something is being made. Returns what to call when it is ready, with where it is on the page, or with nothing if there is nothing to tell. Its `say` changes the words until then. */
export function making(text) {
  const note = document.createElement('div'), words = document.createElement('p');
  clear(); note.className = 'note'; words.textContent = text; note.append(words); box.append(note);
  if (globalThis.Notification?.permission === 'default') note.append(button('Tell me if I leave this tab', async (e) => { const ask = e.target; await Notification.requestPermission(); ask.remove(); }));
  const end = (ready, where) => {
    if (!ready) return note.remove();
    clear(); note.classList.add('ready'); words.textContent = ready;
    note.replaceChildren(words, button('Show me', () => { note.remove(); show(where); }), Object.assign(button('×', () => note.remove()), { ariaLabel: 'Close' }));
    box.append(note); callBack(ready);
    if (inView(where) && !document.hidden) setTimeout(() => note.remove(), 6000); // they are already looking at it
  };
  return Object.assign(end, { say: (now) => { words.textContent = now; } });
}

/** A job that takes a while, started from a button. It returns true once there is something to see. */
export const task = (id, status, { doing, ready, where }, job) => press(id, status, async () => {
  const end = making(doing);
  let done = false;
  try { done = await job() === true; } catch (err) { end('That didn’t work. Here is why.', status); throw err; }
  end(done && ready, where);
});

/** The four steps at the top: which one somebody is on, and a way back to those they have been to. */
const steps = [...document.querySelectorAll('#steps button')], part = (step) => document.getElementById(step.dataset.part);
function where() {
  const at = steps.findLastIndex((s) => !part(s).hidden && part(s).getBoundingClientRect().top < innerHeight / 2);
  steps.forEach((s, i) => { s.disabled = part(s).hidden; if (i === Math.max(0, at)) s.setAttribute('aria-current', 'step'); else s.removeAttribute('aria-current'); });
}
for (const s of steps) s.onclick = () => show(s.dataset.part);
for (const link of document.querySelectorAll('[data-go]')) link.onclick = () => show(link.dataset.go);
addEventListener('scroll', where, { passive: true }); addEventListener('resize', where);
new MutationObserver(where).observe(document.querySelector('main'), { attributes: true, attributeFilter: ['hidden'], subtree: true });
where();
