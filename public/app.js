import { Recorder } from './recorder.js';
import { sample } from './sample.js';
import { plainCard, Stage } from './stage.js';

const $ = (id) => document.getElementById(id);
const TAGS = '@SarvamAI @SarvamForDevs #SarvamYearEndHackathon';
const TRACKS = ['Read More Books', 'Hit the Gym', 'Save More Money', 'Learn a New Skill', 'Stop Procrastinating', 'Call Family More', 'Post More Online', 'Open Initiative', 'Beta Testers'];
const stage = new Stage($('stage'));
let picture = null; // the person's card, if they brought one
let show = null; // the show made from their story
let on = null; // the show now loaded on stage

const say = (id, text, bad = false) => { $(id).textContent = text; $(id).classList.toggle('bad', bad); };
const cardJpeg = () => (picture ?? plainCard($('name').value.trim(), $('track').value)).toDataURL('image/jpeg', 0.85).split(',')[1];

async function api(path, body) {
  const wav = body instanceof Blob;
  const res = await fetch(`api/${path}`, body && { method: 'POST', headers: { 'Content-Type': wav ? 'audio/wav' : 'application/json' }, body: wav ? body : JSON.stringify(body) });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error || 'Something went wrong. Please try again.');
  return out;
}

/** Runs one job from a button, keeps the button from being pressed twice, and shows what went wrong. */
function press(button, status, job) {
  $(button).onclick = async () => {
    $(button).disabled = true;
    try { await job(); } catch (err) { say(status, err.message, true); } finally { $(button).disabled = false; }
  };
}

function hangCard() { stage.setCard(picture ?? plainCard($('name').value.trim(), $('track').value)); }

async function bring(file) {
  if (!file) return;
  say('cardStatus', '');
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const s = Math.min(1, 800 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * s)); c.height = Math.max(1, Math.round(img.naturalHeight * s));
    const g = c.getContext('2d');
    g.fillStyle = '#17181f'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    picture = c;
  } catch {
    return say('cardStatus', 'That file is not a picture I can open. Try the PNG or GIF from the Studio.', true);
  } finally { URL.revokeObjectURL(url); }
  $('dropText').textContent = `${file.name}. Choose another?`;
  stage.rest(); hangCard();
  if (!live) return;
  say('cardStatus', 'Reading your card');
  try {
    const read = await api('card', { card: cardJpeg() });
    if (read.name) $('name').value = read.name;
    if (read.track) $('track').value = read.track;
    say('cardStatus', read.name ? 'Check that I read it right.' : "I couldn't read the name. Please type it.");
  } catch (err) { say('cardStatus', `${err.message} You can type your name instead.`, true); }
}

async function put(next) {
  if (on === next) return;
  await stage.load(next);
  on = next;
}
async function perform(options) {
  $('play').disabled = $('sample').disabled = true;
  try { return await stage.play({ onTime: (t) => { $('time').value = t; }, ...options }); }
  finally { $('play').disabled = !on; $('sample').disabled = false; }
}
const playSoon = (next) => put(next).then(() => perform()).catch((err) => say('makeStatus', err.message, true));

$('file').onchange = (e) => bring(e.target.files[0]);
for (const kind of ['dragover', 'dragleave', 'drop']) $('drop').addEventListener(kind, (e) => { e.preventDefault(); $('drop').classList.toggle('over', kind === 'dragover'); if (kind === 'drop') bring(e.dataTransfer.files[0]); });
$('name').oninput = $('track').onchange = () => { if (!picture) hangCard(); };
$('play').onclick = () => playSoon(on);
$('sample').onclick = () => playSoon({ ...sample, name: $('name').value.trim() || 'Asha' });

const recorder = new Recorder();
let mic = null;
$('mic').onclick = async () => {
  const label = (state, text) => { $('mic').dataset.state = state; $('mic').lastChild.textContent = text; };
  if ($('mic').dataset.state === 'listening') return recorder.stop();
  if ($('mic').dataset.state !== 'idle') return;
  label('thinking', 'One moment');
  try {
    mic ??= new AudioContext();
    await mic.resume();
    if (!recorder.node) await recorder.open(mic);
    label('listening', 'Tap when done'); say('micStatus', 'Listening');
    const wav = await recorder.record((level) => $('mic').style.setProperty('--level', level));
    if (!wav) return say('micStatus', "I didn't hear anything. Try again, a little closer.");
    label('thinking', 'Writing it down');
    const { text } = await api('hear', wav);
    if (!text) return say('micStatus', "I couldn't make that out. Try once more, or type it.");
    $('story').value = `${$('story').value.trim()} ${text}`.trim();
    say('micStatus', 'Got it. Tap again to add more.');
  } catch (err) {
    say('micStatus', err.name === 'NotAllowedError' ? 'The microphone is blocked. You can type instead.' : err.message, true);
  } finally { label('idle', 'Tap and talk'); }
};

press('make', 'makeStatus', async () => {
  say('makeStatus', 'Writing the play and calling the actors. This can take up to a minute.');
  const made = await api('show', { name: $('name').value, track: $('track').value, story: $('story').value, language: $('language').value, voice: $('voice').value });
  show = made;
  say('makeStatus', `"${made.title}" is ready.`);
  $('post').value = `${made.post}\n\n${TAGS}`; $('post').oninput();
  $('share').hidden = false; $('hang').hidden = false; $('hangIt').hidden = false; $('mine').checked = false; say('hangStatus', '');
  playSoon(made);
});

$('post').oninput = () => { $('x').href = `https://x.com/intent/post?text=${encodeURIComponent($('post').value)}`; };
press('copy', 'filmStatus', async () => { await navigator.clipboard.writeText($('post').value); say('filmStatus', 'Copied.'); });
press('film', 'filmStatus', async () => {
  await put(show);
  say('filmStatus', 'Filming. Keep this tab open until the curtain closes.');
  const video = await perform({ film: true });
  if (!video) return say('filmStatus', 'Filming was stopped before the end. Try again.', true);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(video); a.download = `nautanki.${video.type.includes('mp4') ? 'mp4' : 'webm'}`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
  say('filmStatus', video.postable ? 'Saved. Attach the file to your post.' : 'Saved, but this browser used a format X may not accept. Chrome or Safari on a Mac or phone should do better.');
});
press('hangIt', 'hangStatus', async () => {
  if (!$('mine').checked) throw new Error('Please tick the box first, to confirm it is yours.');
  const { id, removeKey } = await api('hall', { id: show.id, card: cardJpeg(), mine: true });
  try { localStorage.setItem(`nautanki:${id}`, removeKey); } catch { /* private window: they can still ask us to remove it */ }
  $('hangIt').hidden = true;
  const link = document.createElement('a'); link.href = `hall#${id}`; link.textContent = 'See it in the hall';
  say('hangStatus', 'It is up. '); $('hangStatus').append(link);
});

for (const t of TRACKS) $('track').add(new Option(t));
const LANGUAGES = { 'hi-IN': 'Hindi and English mixed', 'en-IN': 'English', 'bn-IN': 'Bengali', 'gu-IN': 'Gujarati', 'kn-IN': 'Kannada', 'ml-IN': 'Malayalam', 'mr-IN': 'Marathi', 'od-IN': 'Odia', 'pa-IN': 'Punjabi', 'ta-IN': 'Tamil', 'te-IN': 'Telugu' };
for (const [code, name] of Object.entries(LANGUAGES)) $('language').add(new Option(name, code));
document.fonts.load('800 40px "Baloo 2"').catch(() => {}).then(hangCard);
const hello = await api('hello').catch(() => null);
const live = Boolean(hello?.live);
$('offline').hidden = live; $('toHall').hidden = !hello; $('make').disabled = $('mic').disabled = !live;
