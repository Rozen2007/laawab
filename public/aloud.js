// Asks a question out loud. It costs a little, so it happens on its own only for people who talk to Laawab, or who asked for it.
import { api, say } from './story.js';

const $ = (id) => document.getElementById(id);
const said = new Map(); // so that hearing the same question again costs nothing
let ctx = null, now = null; // now: { button, source }, the question being said or fetched

/** Call this right in a tap: browsers let a page make a sound only after one. */
export function wake() { ctx ??= new AudioContext(); ctx.resume(); }

export function hush() {
  if (!now) return;
  const { button, source } = now; now = null;
  $(button).textContent = 'Hear it'; try { source?.stop(); } catch { /* it had not started */ }
}
document.addEventListener('microphone', hush); // or it would hear itself

/** Says a question. `then` is what the page shows once it has been said. */
export async function tell(button, status, text, mix, then) {
  hush(); const mine = now = { button, source: null };
  $(button).textContent = 'One moment'; say(status, '');
  try {
    const key = `${mix} ${text}`;
    if (!said.has(key)) said.set(key, await api('aloud', { text, mix }));
    const sound = await ctx.decodeAudioData(Uint8Array.from(atob(said.get(key).audio), (c) => c.charCodeAt(0)).buffer);
    if (now !== mine) return; // they stopped it, or began to answer
    if (ctx.state !== 'running') { hush(); return; } // no sound without another tap, and the button is there for that
    const source = mine.source = ctx.createBufferSource(); source.buffer = sound; source.connect(ctx.destination);
    source.onended = () => { if (now === mine) { hush(); say(status, then); } };
    $(button).textContent = 'Stop'; source.start();
  } catch (err) {
    if (now === mine) { hush(); say(status, `I couldn’t say it out loud. ${err.message}`, true); }
  }
}
/** A button that says a question, and stops it. `what` gives the text to say and the language of the post. */
export function hearIt(button, status, what, then) {
  $(button).onclick = () => { if (now?.button === button) return hush(); wake(); const { text, mix } = what(); return tell(button, status, text, mix, then); };
}

/** Whether to ask out loud without being told to. What they chose lasts. Until they choose, people who talk are talked to. */
const KEY = 'laawab.aloud';
export const outLoud = () => { let chose = null; try { chose = localStorage.getItem(KEY); } catch { /* no storage, no memory */ } return chose ? chose === 'yes' : $('mic').dataset.used === 'yes'; };
export const setOutLoud = (yes) => { try { localStorage.setItem(KEY, yes ? 'yes' : 'no'); } catch { /* it holds until the page closes */ } };
