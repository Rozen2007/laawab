// What the page is made of: talking, typing, commits, and calls to our own server.
import { Recorder } from './recorder.js';
import { commitsUrl, pickCommits, repoOf } from './commits.js';

const $ = (id) => document.getElementById(id);
export const say = (id, text, bad = false) => { $(id).textContent = text; $(id).classList.toggle('bad', bad); };

export async function api(path, body, headers) {
  const wav = body instanceof Blob;
  const res = await fetch(`api/${path}`, body && { method: 'POST', headers: { 'Content-Type': wav ? 'audio/wav' : 'application/json', ...headers }, body: wav ? body : JSON.stringify(body) });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(out.error || 'Something went wrong. Please try again.'), { status: res.status });
  return out;
}

/** Runs one job from a button, keeps the button from being pressed twice, and shows what went wrong. */
export function press(button, status, job) {
  $(button).onclick = async () => {
    $(button).disabled = true;
    try { await job(); } catch (err) { say(status, err.message, true); } finally { $(button).disabled = false; }
  };
}

export function save(file, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}

const recorder = new Recorder();
let mic = null;
/** A button that writes down what somebody says, at the end of a text box. */
export function listenTo(button, status, box) {
  record(button, status, 'Writing it down', async (wav) => {
    const { text } = await api('hear', wav);
    if (!text) return say(status, "I couldn't make that out. Try once more, or type it.");
    $(box).value = `${$(box).value.trim()} ${text}`.trim();
    say(status, 'Got it. Tap again to add more.');
  });
}
/** A microphone button that hands over what it recorded. */
export function record(button, status, busy, use, options) {
  const label = (state, text) => { $(button).dataset.state = state; $(button).lastChild.textContent = text; };
  const idle = $(button).lastChild.textContent;
  $(button).onclick = async () => {
    if ($(button).dataset.state === 'listening') return recorder.stop();
    if (document.querySelector('.mic:not([data-state=idle])')) return;
    document.dispatchEvent(new Event('microphone'));
    label('thinking', 'One moment');
    try {
      mic ??= new AudioContext();
      await mic.resume();
      if (!recorder.node) await recorder.open(mic);
      label('listening', 'Tap when done'); say(status, 'Listening');
      const wav = await recorder.record((level) => $(button).style.setProperty('--level', level), options);
      if (!wav) return say(status, "I didn't hear anything. Try again, a little closer.");
      label('thinking', busy);
      await use(wav); $(button).dataset.used = 'yes';
    } catch (err) {
      say(status, err.name === 'NotAllowedError' ? 'The microphone is blocked. Allow it for this page in your browser’s settings.' : err.message, true);
    } finally { label('idle', idle); }
  };
}

const when = new Intl.DateTimeFormat('en-IN', { weekday: 'short', hour: 'numeric', minute: '2-digit' });
/** Our server shares its address with others, so GitHub may turn it away. Then the page asks GitHub itself, from the visitor's own address. */
async function commitsOf(given, since) {
  try { return await api('commits', { repo: given, since }); } catch (err) {
    if (err.status !== 429 || !repoOf(given)) throw err;
    const res = await fetch(commitsUrl(repoOf(given), since), { signal: AbortSignal.timeout(15_000) }).catch(() => null);
    if (!res?.ok) throw res?.status === 404 ? new Error('I could not find that repo. It has to be public.') : err;
    return { commits: pickCommits(await res.json()) };
  }
}
export function readCommits() {
  press('fetch', 'gitStatus', async () => {
    say('gitStatus', 'Asking GitHub'); $('commits').replaceChildren();
    const from = new Date(); from.setHours(0, 0, 0, 0); from.setDate(from.getDate() - Number($('since').value));
    const { commits } = await commitsOf($('repo').value, from.toISOString());
    $('commits').append(...commits.map((c) => {
      const row = document.createElement('label'), tick = document.createElement('input'), at = document.createElement('b'), words = document.createElement('span');
      tick.type = 'checkbox'; tick.checked = true; at.textContent = when.format(new Date(c.at)); words.textContent = c.text;
      row.append(tick, at, words);
      return row;
    }));
    say('gitStatus', commits.length ? 'Untick anything you want to keep out.' : 'No commits in those days.');
  });
}
export const commitsPicked = () => [...$('commits').children].filter((row) => row.children[0].checked).map((row) => ({ at: row.children[1].textContent, text: row.children[2].textContent }));
