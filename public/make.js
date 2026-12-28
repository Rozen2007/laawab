// One post and its captions, from one person's own story.
import { hearIt, hush, outLoud, setOutLoud, tell, wake } from './aloud.js';
import { hearing } from './hearing.js';
import { board, Film, mend } from './film.js';
import { canvas, jpeg, loadFonts, render, resize } from './paint.js';
import { pdf } from './pdf.js';
import { making, task } from './notice.js';
import { photo, photoIn, withPhoto } from './photo.js';
import { recapOf } from './recap.js';
import { quickShare, ready } from './quick.js';
import { endWith, reminder, week } from './promise.js';
import { earlier, episodes, forget, goal, keep, setGoal, settle, when } from './series.js';
import { useExample } from './example.js';
import { api, commitsPicked, listenTo, press, readCommits, record, save, say } from './story.js';

const $ = (id) => document.getElementById(id);
const FIXES = 2; // how often a design is sent back before we judge it as it is
let chosen = null; // { idea, poster, canvas }
let before = []; // earlier versions of the chosen post
let round = 0; // goes up when new ideas are asked for, so late designs of old ones are dropped

let going = null; // the project whose series goes on, if one does
let owed = null; // its last post, if that ended on a promise
const material = () => ({ name: $('name').value, mix: $('mix').value, story: $('story').value, answer: $('answer').value, shown: photo?.shown ?? '', tone: $('tone').value, commits: commitsPicked(), ...(going && { earlier: earlier(going), ...(owed?.outcome && { promise: { text: owed.promise, outcome: owed.outcome } }) }) });
const open = (id) => { $(id).hidden = false; $(id).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); };

async function look(made) {
  await loadFonts(made.fonts);
  const { canvas, faults, polish } = render(made, photo?.full);
  return { poster: made.poster, canvas, faults: [...made.faults, ...faults], polish };
}

/** Has a second model look at a design. If it cannot, the design counts as unread, not as approved. */
async function judge(story, idea, seen) {
  const said = await api('review', { ...story, idea, poster: seen.poster, picture: jpeg(resize(seen.canvas, 720)) }).catch(() => ({ claims: [], looks: [], weak: false, unread: true }));
  return { ...seen, ...said, wrong: seen.faults.length * 2 + seen.polish.length + said.looks.length + said.claims.length * 4 + (said.weak ? 6 : 0) };
}
const fit = (made) => !made.unread && !made.claims.length && !made.faults.length && !made.weak;
const problems = (made) => [...made.claims.map((c) => `Not true, take it out: ${c}`), ...made.faults, ...made.polish, ...made.looks];

/** Has a design corrected until nothing is wrong. A correction that makes things worse is not used. */
async function improve(story, idea, first, wish) {
  let best = first;
  for (let i = 0; i < FIXES && (i ? !fit(best) || best.wrong > 1 : best.wrong || wish); i++) { // one small thing is worth one more look, not two
    const asked = wish && i === 0;
    try {
      const next = await judge(story, idea, await look(await api('redesign', { ...story, idea, poster: best.poster, faults: problems(best), hasPhoto: Boolean(photo), picture: jpeg(resize(best.canvas, 720)), ...(asked && { wish }) })));
      if (asked || next.wrong < best.wrong) best = next;
    } catch (err) {
      if (asked) throw err;
      break; // the design we have is still a design
    }
  }
  return best;
}

/** Designs an idea. If it is still weak, broken or untrue after correction, starts over once. Says whether the better of the two is good enough. */
async function make(story, idea, tell) {
  let problem, best;
  for (let go = 0; go < 2; go++) {
    tell(go ? 'Starting over, the first one wasn’t good enough' : 'Designing');
    try {
      const first = await look(await api('design', { ...story, ...withPhoto(), idea }));
      tell('Checking it');
      const made = await improve(story, idea, await judge(story, idea, first));
      if (fit(made)) return { made, good: true };
      if (!best || made.wrong < best.wrong) best = made;
    } catch (err) { problem = err; }
  }
  if (!best) throw problem;
  return { made: best, good: false };
}

async function pick(idea, made, card) {
  document.querySelectorAll('.idea').forEach((c) => c.setAttribute('aria-pressed', c === card));
  chosen = { idea, ...made, id: `${born}-${round}` }; before = [];
  $('filmBox').hidden = $('deckBox').hidden = true; film?.stop(); reel = null; slides = null;
  place('voiceHere', 'filmHere'); $('goalHere').append($('goal')); $('promised').value = owed?.outcome === 'open' ? owed.promise : ''; put(); offerRecap(project()); $('recap').hidden = $('openRecap').hidden; open('result');
  api('chosen', { idea, poster: made.poster }).catch(() => {}); // only makes the next person's ideas more different
  $('x').value = $('linkedin').value = ''; // the last post's captions are not this one's
  const end = making('Writing your captions');
  await draft().then((done) => end(done && 'Your captions are ready.', 'share'), (err) => { say('draftStatus', err.message, true); end('The captions didn’t work. Here is why.', 'draftStatus'); });
}
const picture = (made, alt) => Object.assign(new Image(), { src: made.canvas.toDataURL('image/png'), alt });
const project = () => $('name').value.trim() || going || 'My project';
/** Shows the post, and keeps it as the newest episode of its series. */
function put() {
  $('picture').src = chosen.canvas.toDataURL('image/png'); $('picture').alt = `${chosen.idea.line}. ${chosen.idea.small}`; $('undo').hidden = !before.length;
  keep({ id: chosen.id, name: project(), story: [$('story').value, $('answer').value].filter(Boolean).join(' '), line: chosen.idea.line, small: chosen.idea.small, poster: chosen.poster, canvas: chosen.canvas, promise: chosen.next?.promise });
  showGoal(); showNext();
}

/** How they talk, heard once for each story. Without it the posts still work, only plainer. */
let heard = '';
async function hearThem() {
  const said = JSON.stringify([$('story').value, $('answer').value, $('samples').value]);
  if (said === heard) return;
  const { tone } = await api('tone', { ...material(), samples: $('samples').value });
  heard = said; $('tone').value = tone;
}
async function ideas() {
  hush(); const mine = ++round, end = making('Finding ideas in your story');
  try { await design(mine, end); } finally { end(); }
}
/** How far the posts are, so that people know whether to wait. Empty once there is nothing left to wait for. */
function progress(ready, dropped, of) {
  const left = of - ready - dropped;
  return left && `${ready} of ${of} ready${dropped ? `, ${dropped} dropped` : ''}. ${left === 1 ? 'One more is' : `${left} more are`} coming.`;
}
async function design(mine, end) {
  $('pick').hidden = $('result').hidden = true;
  say('findStatus', 'Listening to how you talk');
  await hearThem().catch(() => {});
  if (mine !== round) return;
  const story = material();
  say('findStatus', 'Looking for an idea nobody has used. This takes about half a minute.');
  const { ideas: found } = await api('ideas', { ...story, ...withPhoto() });
  if (mine !== round) return;
  say('findStatus', ''); say('pickStatus', '');
  const cards = found.map((idea) => {
    const card = document.createElement('button'), frame = document.createElement('span'), about = document.createElement('span');
    card.className = 'idea'; card.disabled = true; frame.className = 'frame'; frame.textContent = 'Designing'; about.textContent = idea.moment || idea.line;
    card.append(frame, about);
    const put = (made) => { frame.replaceChildren(picture(made, `${idea.line}. ${idea.small}`)); card.disabled = false; card.onclick = () => pick(idea, made, card); };
    const drop = () => { frame.textContent = 'I dropped this one. It didn’t come out well enough.'; };
    const done = make(story, idea, (text) => { frame.textContent = text; }).then(({ made, good }) => { if (good) put(made); else drop(); return { made, good, put }; }, () => { drop(); return null; });
    return { card, done };
  });
  $('ideas').replaceChildren(...cards.map((c) => c.card));
  open('pick');
  end(); const drawn = making('Designing your posts');
  let ready = 0, dropped = 0;
  for (const c of cards) c.done.then((d) => {
    if (mine !== round) return;
    if (d?.good) ready++; else dropped++;
    const now = progress(ready, dropped, cards.length);
    if (!now) return;
    drawn.say(now); say('pickStatus', now);
    if (d?.good && ready === 1) making('')('Your first post is ready.', 'pick');
  });
  // Nobody should leave with nothing. If none was good enough, show the least bad one and say what is wrong with it.
  const all = (await Promise.all(cards.map((c) => c.done))).filter(Boolean);
  if (mine !== round) return drawn();
  const good = all.filter((c) => c.good).length;
  say('pickStatus', '');
  if (good) return drawn(good > 1 ? `${good < cards.length ? '' : 'All '}${good} posts are ready. Pick the one you like.` : 'Your post is ready.', 'pick');
  const best = all.sort((a, b) => a.made.wrong - b.made.wrong)[0];
  if (best) best.put(best.made);
  drawn(best ? 'I made one post, but it needs a look.' : 'None of the posts worked. Here is why.', 'pick');
  say('pickStatus', best ? `None of these came out right. This is the closest. ${problems(best.made)[0] ?? ''}` : 'None of these worked. Try three new ideas, or add one more detail to your story.', true);
}

const YOURS = 'Your turn. Tap and talk, or type.';
press('next', 'nextStatus', async () => {
  hush(); if (outLoud()) wake(); // while we are still in their tap
  say('nextStatus', 'Reading it');
  const { question, shown } = await api('question', { ...material(), ...withPhoto() });
  if (photo) photo.shown = shown;
  say('nextStatus', ''); $('question').textContent = question; $('answer').value = '';
  $('askAloud').checked = outLoud(); say('hearStatus', '');
  open('one'); $($('askAloud').checked ? 'mic2' : 'answer').focus({ preventScroll: true }); // no keyboard over the page for somebody who talks
  if ($('askAloud').checked) tell('hear', 'hearStatus', question, $('mix').value, YOURS);
});
hearIt('hear', 'hearStatus', () => ({ text: $('question').textContent, mix: $('mix').value }), YOURS);
$('askAloud').onchange = () => { setOutLoud($('askAloud').checked); if (!$('askAloud').checked) hush(); else if ($('hear').textContent === 'Hear it') $('hear').click(); };
press('find', 'findStatus', ideas);
press('again', 'findStatus', ideas);

task('change', 'changeStatus', { doing: 'Changing your post', ready: 'Your post is changed.', where: 'picture' }, async () => {
  const wish = $('wish').value.trim();
  if (!wish) throw new Error('Say or type what should change.');
  const from = chosen;
  say('changeStatus', 'Changing it');
  const story = material(), next = await improve({ ...story, answer: `${story.answer} ${wish}`.trim() }, from.idea, from, wish);
  if (chosen !== from) return; // they picked another one meanwhile
  before.push(from); chosen = { idea: from.idea, ...next, id: from.id };
  if (from.next) chosen.next = await dress(from.next, chosen.poster).catch(() => from.next);
  put(); slides = null; $('deckBox').hidden = true; $('wish').value = ''; say('changeStatus', next.claims.length ? `Done, but check this. ${next.claims[0]}` : 'Done. Is that better?', next.claims.length > 0);
  return true;
});
$('undo').onclick = () => { const { next } = chosen; chosen = before.pop(); chosen.next ??= next; put(); slides = null; $('deckBox').hidden = true; say('changeStatus', 'Back to the one before.'); };
press('download', 'changeStatus', async () => {
  const file = await new Promise((done) => { chosen.canvas.toBlob(done, 'image/png'); });
  save(file, 'laawab.png'); say('changeStatus', 'Saved.');
});

// The film of the post they picked, or a recap of several. There is one player, and it goes where it is needed.
const place = (voice, box) => { $(voice).append($('voiceChoice')); $(box).append($('filmBox')); };
let film = null, reel = null; // the player, and what it plays: { of, lines, audio, scenes, fonts, language }
let mine = null; // their own voice: { mine, proof }. It lives only in this page
const inVoice = (voice) => (voice === 'mine' ? { voice, ...mine } : { voice });
const needVoice = (voice) => { if (voice === 'mine' && !mine) throw new Error('Record your voice first, just above.'); };
const VOICES = () => ({ language: $('filmLanguage').value, ...inVoice($('filmVoice').value) });
async function shoot() {
  const from = chosen, story = material(), { language, voice } = VOICES(), hasPhoto = photoIn(from.poster);
  needVoice(voice);
  $('filmBox').hidden = true; film?.stop(); place('voiceHere', 'filmHere');
  say('filmStatus', 'Writing what is said');
  const { lines } = await api('film/lines', { ...story, idea: from.idea, language });
  say('filmStatus', 'Recording the voice and laying out the scenes');
  const base = { ...story, lines, poster: from.poster, hasPhoto };
  const [first, { audio, proof }] = await Promise.all([api('film/scenes', { ...base, ...(hasPhoto && withPhoto()) }), api('film/voice', { lines, language, ...inVoice(voice) })]);
  await loadFonts(first.fonts);
  const trial = new Film(canvas(1, 1));
  const seen = async (made) => { // laid out, measured, and timed against the real voice
    const { canvas, faults } = board(made.scenes, photo?.full);
    await trial.load({ lines, audio, scenes: made.scenes, fonts: made.fonts, photo: photo?.full });
    return { ...made, canvas, faults: [...made.faults, ...faults, ...trial.still()] };
  };
  let best = await seen(first);
  for (let i = 0; i < FIXES && (!i || best.faults.some((f) => !/nothing moves/.test(f))); i++) { // a still moment alone isn't worth a second round
    say('filmStatus', 'Watching it and fixing what’s off');
    try {
      const next = await api('film/scenes', { ...base, scenes: best.scenes.slice(0, -1), faults: best.faults, picture: jpeg(best.canvas) });
      await loadFonts(next.fonts);
      const now = await seen(next);
      if (now.faults.length <= best.faults.length) best = now;
    } catch { break; } // the film we have is still a film
  }
  if (chosen !== from) return; // they picked or changed the post meanwhile
  await show({ lines, audio, proof, scenes: mend(best.scenes), fonts: best.fonts, photo: photo?.full, language });
  say('filmStatus', 'Watch it once before you post. Every word was written by AI.');
  return true;
}
async function show(made) {
  reel = { ...made, dubs: {} };
  film ??= new Film($('film'));
  await film.load(reel); showHeard();
  $('spoken').value = reel.lines.map((l) => l.say).join('\n');
  $('filmBox').hidden = false; for (const id of ['saveStatus', 'dubStatus', 'spokenStatus']) say(id, NOTES[id]);
}
const NOTES = { saveStatus: '', dubStatus: $('dubStatus').textContent, spokenStatus: $('spokenStatus').textContent };
task('shoot', 'filmStatus', { doing: 'Making your film', ready: 'Your film is ready.', where: 'film' }, shoot);
$('playFilm').onclick = $('film').onclick = async () => {
  if (film.halt) return film.stop();
  $('playFilm').textContent = 'Stop';
  try { await film.play(); } finally { $('playFilm').textContent = 'Play'; }
};
press('saveFilm', 'saveStatus', async () => {
  say('saveStatus', 'Saving. It plays through once, so keep this tab in front.');
  $('playFilm').disabled = true;
  try {
    const video = await film.play({ film: true });
    if (!video) return say('saveStatus', 'Stopped before the end. Try again.', true);
    save(video, `laawab.${video.type.includes('mp4') ? 'mp4' : 'webm'}`);
    say('saveStatus', video.postable ? 'Saved. Attach the file to your post.' : 'Saved, but X may not accept this browser’s format. Try Chrome or Safari on a Mac or phone.');
  } finally { $('playFilm').disabled = false; }
});
press('revoice', 'spokenStatus', async () => {
  const now = $('spoken').value.split('\n').map((l) => l.trim()).filter(Boolean);
  if (now.length !== reel.lines.length) throw new Error(`The film has ${reel.lines.length} scenes, so it needs ${reel.lines.length} lines.`);
  needVoice($('filmVoice').value);
  say('spokenStatus', 'Recording it');
  const was = reel, lines = was.lines.map((l, i) => ({ ...l, say: now[i], ...(was.language === 'en-IN' && { english: now[i] }) })); film.stop();
  const { audio, proof } = await api('film/voice', { lines, language: was.language, ...inVoice($('filmVoice').value) });
  if (reel !== was) return;
  reel = { ...was, lines, audio, proof, dubs: {} }; await film.load(reel); showHeard(); say('spokenStatus', 'Done. Press play.');
});

// "Previously on...": the last posts of a series as one film. The posts are played as they are, so only the voice-over is written.
let recapped = null; // the project it is about
function offerRecap(name) {
  recapped = name; const many = name ? episodes().filter((e) => e.name === name).length : 0;
  $('recapTitle').textContent = !name || name === 'My project' ? 'Previously' : `Previously on ${name}`;
  $('openRecap').hidden = many < 2; if (many < 2) $('recap').hidden = true;
}
$('openRecap').onclick = () => { if ($('result').hidden) place('recapVoice', 'recapFilm'); open('recap'); };
task('makeRecap', 'recapStatus', { doing: 'Making your recap', ready: 'Your recap is ready.', where: 'film' }, async () => {
  const { language, voice } = VOICES(), title = recapped === 'My project' ? '' : recapped;
  needVoice(voice);
  film?.stop(); $('filmBox').hidden = true; reel = null; place($('result').hidden ? 'recapVoice' : 'voiceHere', 'recapFilm');
  const { scenes, told, shown } = recapOf(episodes().filter((e) => e.name === recapped), title, language), of = recapped;
  say('recapStatus', 'Writing the story so far');
  const { lines: rows, fonts } = await api('film/recap', { name: title, tone: $('tone').value, language, posts: shown.map((e) => ({ told_us: e.story, post_says: [e.line, e.small].filter(Boolean).join(' ') })), scenes: scenes.filter((s) => !s.picture).map(({ paper, layers }) => ({ paper, layers })) });
  const lines = told.map((row) => (typeof row === 'number' ? rows[row] : row));
  say('recapStatus', 'Recording the voice');
  const [{ audio, proof }] = await Promise.all([api('film/voice', { lines, language, ...inVoice(voice) }), loadFonts(fonts), ...scenes.map(async (s) => { if (s.picture) { const image = Object.assign(new Image(), { src: s.picture }); await image.decode(); s.picture = image; } })]);
  if (of !== recapped || reel) return; // they went on to something else meanwhile
  await show({ lines, audio, proof, scenes, fonts, language });
  say('recapStatus', 'Watch it once before you post. The voice-over was written by AI from what you told Laawab.');
  return true;
});

// The film's voice in other languages, by Content Studio.
const DUBS = () => hello?.dubLanguages ?? {}, sameAs = (language) => (language === 'od-IN' ? 'or-IN' : language);
/** What can be heard, and what can still be dubbed. */
function showHeard(now = sameAs(reel.language)) {
  const own = sameAs(reel.language), made = [own, ...Object.keys(reel.dubs)];
  hearing($('heard'), Object.fromEntries(made.map((l) => [l, l === own ? hello.languages[reel.language] : DUBS()[l]])), now, async (language) => {
    const of = reel; await film.load({ ...of, dub: of.dubs[language] });
    if (of === reel) say('saveStatus', '');
  });
  $('heard').hidden = made.length < 2;
  $('dubLanguage').replaceChildren(...Object.entries(DUBS()).filter(([l]) => !made.includes(l)).map(([l, name]) => new Option(name, l)));
}
task('dub', 'dubStatus', { doing: 'Dubbing your film', ready: 'Your dubbed film is ready.', where: 'film' }, async () => {
  const of = reel, language = $('dubLanguage').value;
  say('dubStatus', 'Handing it over');
  const { id } = await api('film/dub', { audio: of.audio, proof: of.proof, from: of.language, language });
  for (let tries = 0, missed = 0; tries < 90; tries++) {
    say('dubStatus', `Dubbing into ${DUBS()[language]}. It takes about a minute.`);
    await new Promise((r) => { setTimeout(r, 4000); });
    if (of !== reel) return say('dubStatus', 'You changed the film meanwhile. Dub the new one if you like.');
    let got;
    try { got = await api('film/dubbed', { id, language }); missed = 0; } catch (err) { if (++missed > 2) throw err; continue; } // one bad answer is not the end: it is already paid for
    if (!got.audio) continue;
    if (of !== reel) return;
    of.dubs[language] = got.audio;
    await film.load({ ...of, dub: got.audio }); showHeard(language);
    say('dubStatus', `Done. Press play. Ask someone who speaks ${DUBS()[language]} to listen before you post it.`);
    return true;
  }
  throw new Error('That is taking too long. Please try again later.');
});

// What happens next: a promise that ends the captions, the carousel and a second picture, and that they are asked about when they come back.
/** The picture for a promise, in the type and colours of a post. The words are written once, so drawing it again costs nothing. */
async function dress({ promise, line, big }, poster) {
  const made = await api('promise', { ...(big ? { big } : material()), promised: promise, poster });
  await loadFonts(made.fonts);
  return { promise, line: line ?? made.line, big: made.big, canvas: render(made).canvas };
}
function showNext() {
  const { next } = chosen; $('promiseBox').hidden = !next;
  if (next) { $('nextCard').src = next.canvas.toDataURL('image/png'); $('nextCard').alt = `Next episode: ${next.big} ${next.promise}`; }
  if (slides) putDeck();
}
let ended = ''; // the line that now ends the captions
function endCaptions() {
  const line = chosen.next?.line ?? '', x = endWith($('x').value, line, ended), room = [...x].length <= 280;
  $('linkedin').value = endWith($('linkedin').value, line, ended); $('x').value = room ? x : endWith($('x').value, '', ended); $('x').oninput(); ended = line;
  return room;
}
press('promise', 'promiseStatus', async () => {
  const promise = $('promised').value.trim(), from = chosen;
  if (promise.length < 6) throw new Error('Say or type what you will do next.');
  say('promiseStatus', 'Finding the last line');
  const next = await dress({ promise }, from.poster);
  if (chosen !== from) return; // they picked or changed the post meanwhile
  chosen.next = next; put();
  say('promiseStatus', `${endCaptions() ? 'Done. Your captions now end with' : 'Done. There was no room for it on X, but your LinkedIn caption now ends with'} “${next.line}” Come back in this browser and I’ll ask how it went.`);
});
press('saveNext', 'remindStatus', async () => { save(await new Promise((done) => { chosen.next.canvas.toBlob(done, 'image/png'); }), 'laawab-next.png'); say('remindStatus', 'Saved. Add it after your post.'); });
press('remind', 'remindStatus', async () => { save(reminder(chosen.next.promise, location.origin + location.pathname), 'laawab-tomorrow.ics'); say('remindStatus', 'Open the file to add it to your calendar, for this time tomorrow.'); });

// The carousel: the post they picked, and what happened next.
/** Every page of it, with the promise as the last one. */
const pages = () => [...slides.canvases, ...(chosen.next ? [chosen.next.canvas] : [])];
let slides = null, deckBefore = []; // slides: { of, words, deck, fonts, canvases }
function putDeck() {
  $('deck').replaceChildren(...pages().map((c, i) => Object.assign(new Image(), { src: c.toDataURL('image/png'), alt: i ? (slides.words[i - 1] ? `${slides.words[i - 1].big}. ${slides.words[i - 1].small}` : $('nextCard').alt) : $('picture').alt })));
  $('deckUndo').hidden = !deckBefore.length; say('deckSaved', '');
}
async function deal(wish) {
  const from = chosen, was = slides, story = material(), hasPhoto = photoIn(from.poster), tell = (t) => say('deckStatus', t);
  let words = was?.words;
  if (!wish) {
    $('deckBox').hidden = true; tell('Looking for the steps in your story');
    ({ words } = await api('slides/words', { ...story, idea: from.idea }));
    if (!words.length) return tell('Your story is one moment, so a carousel would only stretch it. Your post says it all. If more happened after it, add that to your story and try again.');
  }
  const base = { ...story, words, poster: from.poster, hasPhoto }, options = { name: 'Slide', done: 0 };
  const seen = async (made) => { await loadFonts(made.fonts); const { canvas, faults } = board([from.poster, ...made.deck], photo?.full, options); return { ...made, canvas, faults: [...made.faults, ...faults] }; };
  tell(wish ? 'Changing it' : 'Laying out the slides');
  let best = await seen(wish ? { deck: was.deck, fonts: was.fonts, faults: [] } : await api('slides', base));
  for (let i = 0; i < FIXES && (!i || best.faults.length); i++) {
    const asked = wish && !i;
    if (!asked) tell('Looking at them and fixing what’s off');
    try {
      const next = await seen(await api('slides', { ...base, deck: best.deck, faults: best.faults, picture: jpeg(best.canvas), ...(asked ? { wish } : wish && { changed: true }) }));
      if (asked || next.faults.length <= best.faults.length) best = next;
    } catch (err) { if (asked) throw err; break; }
  }
  if (chosen !== from || slides !== was) return; // they picked or changed the post meanwhile
  if (wish) deckBefore.push(was); else deckBefore = [];
  const deck = mend([...best.deck, from.poster]).slice(0, -1);
  slides = { words, deck, fonts: best.fonts, canvases: [from.canvas, ...deck.map((poster) => render({ poster }, photo?.full).canvas)] };
  putDeck(); $('deckBox').hidden = false; tell('Read every slide before you post. AI wrote them.');
  return true;
}
task('deal', 'deckStatus', { doing: 'Making your carousel', ready: 'Your carousel is ready.', where: 'deck' }, () => deal());
press('deckChange', 'deckStatus', async () => {
  const wish = $('deckWish').value.trim();
  if (!wish) throw new Error('Say what should change, and on which slide.');
  await deal(wish); $('deckWish').value = '';
});
$('deckUndo').onclick = () => { slides = deckBefore.pop(); putDeck(); say('deckStatus', 'Back to the one before.'); };
press('deckPdf', 'deckSaved', async () => { save(await pdf(pages()), 'laawab.pdf'); say('deckSaved', 'Saved. On LinkedIn, start a post, choose “Add a document” and pick this file.'); });
press('deckPictures', 'deckSaved', async () => {
  for (const [i, c] of pages().entries()) { save(await new Promise((done) => { c.toBlob(done, 'image/png'); }), `laawab-${i + 1}.png`); await new Promise((r) => { setTimeout(r, 400); }); }
  say('deckSaved', pages().length > 4 ? 'Saved. X takes four pictures in one post, so put the others in a reply to it.' : 'Saved. Add them to your post on X in this order.');
});

async function draft() {
  say('draftStatus', 'Writing your caption'); ready('Your caption is being written.', false, true);
  const from = chosen, still = () => chosen.id === from.id && chosen.idea === from.idea; // false if they picked another one meanwhile
  const posts = await api('posts', { ...material(), picture: `${chosen.idea.line}. ${chosen.idea.small} ${chosen.idea.form}`.slice(0, 600), postLanguage: $('postLanguage').value, samples: $('samples').value }).catch((err) => { if (still()) ready('The caption didn’t come. Write your own below, or try again there.', true); throw err; });
  if (!still()) return;
  $('linkedin').value = posts.linkedin; $('x').value = posts.x; $('x').oninput(); $('translated').hidden = true; say('translateStatus', '');
  endCaptions(); ready(posts.doubts.length ? `Read the caption first. You may not have said this: ${posts.doubts.join(' ')}` : '', posts.doubts.length > 0);
  say('draftStatus', posts.doubts.length ? `You may not have said this. ${posts.doubts.join(' ')}` : posts.checked ? 'Checked against your story. Read it once yourself before you post.' : 'I couldn’t check this against your story. Read every fact before you post.', posts.doubts.length > 0);
  return true;
}
press('draft', 'draftStatus', draft);
quickShare(() => chosen.canvas);
const translations = new Map(); // so that going back to a language costs nothing
for (const [button, from, site] of [['translateX', 'x', 'X'], ['translateLinkedin', 'linkedin', 'LinkedIn']]) press(button, 'translateStatus', async () => {
  const language = $('otherLanguage').value, name = $('otherLanguage').selectedOptions[0].text;
  say('translateStatus', `Translating into ${name}`);
  const wanted = { post: $(from).value, language, gender: $('gender').value }, key = JSON.stringify(wanted);
  if (!translations.has(key)) translations.set(key, await api('posts/translate', wanted));
  const { text, numbersKept } = translations.get(key);
  $('other').value = text; $('other').lang = language; $('translatedFor').textContent = `For ${site}, in ${name}`;
  const count = () => { const n = [...$('other').value].length; say('otherCount', site === 'X' ? `${n} of 280 characters` : '', n > 280); };
  $('other').oninput = count; count(); $('translated').hidden = false;
  say('translateStatus', numbersKept ? 'Done. If you can’t read it, ask somebody who can before you post it.' : 'A number changed on the way. Compare it with your caption before you post it.', !numbersKept);
});
$('x').oninput = () => {
  const n = [...$('x').value].length;
  $('openX').href = `https://x.com/intent/post?text=${encodeURIComponent($('x').value)}`;
  say('xCount', `${n} of 280 characters`, n > 280);
};
for (const [button, from, status] of [['copyX', 'x', 'copyStatus'], ['copyLinkedin', 'linkedin', 'copyStatus'], ['copyOther', 'other', 'copy2Status']]) press(button, status, async () => { await navigator.clipboard.writeText($(from).value); say(status, 'Copied.'); });

/** This week against their resolution, and how many promises they kept. Counted from the posts this browser remembers. */
function showGoal() {
  const all = episodes(), days = week(all), made = days.reduce((a, b) => a + b, 0), want = goal(), due = all.filter((e) => e.outcome), kept = due.filter((e) => e.outcome === 'kept').length;
  $('goalPick').value = want;
  $('week').replaceChildren(...days.map((n, i) => { const li = document.createElement('li'); li.textContent = 'MTWTFSS'[i]; li.classList.toggle('done', n > 0); li.ariaLabel = `${['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][i]}: ${n} made`; return li; }));
  say('goalStatus', `${made} of ${want} made this week. ${made >= want ? 'Resolution kept.' : `${want - made} to go.`}${due.length ? ` Promises kept: ${kept} of ${due.length}.` : ''}`);
}
$('goalPick').onchange = () => { setGoal(Number($('goalPick').value)); showGoal(); };
const ASK = { kept: 'You did it. What happened?', open: 'What got in the way?', wrong: 'What went wrong?' };
/** What came of their last promise. It is asked until there is a newer post. */
function askOwed(outcome) {
  if (outcome) { settle(owed.id, outcome); owed = { ...owed, outcome }; showGoal(); $('story').focus(); }
  $('owed').hidden = !owed; if (!owed) return;
  $('owedWhat').textContent = /[.!?।]$/.test(owed.promise) ? owed.promise : `${owed.promise}.`;
  for (const b of document.querySelectorAll('[data-outcome]')) b.setAttribute('aria-pressed', b.dataset.outcome === owed.outcome);
  $('ask').textContent = ASK[owed.outcome] ?? 'What happened since?';
}
for (const b of document.querySelectorAll('[data-outcome]')) b.onclick = () => { hush(); askOwed(b.dataset.outcome); };
hearIt('hearOwed', 'owedStatus', () => ({ text: `You promised: ${$('owedWhat').textContent} How did it go?`, mix: $('mix').value }), 'Pick one, then tell me what happened.');

// Where the last post stopped. Somebody who comes back is asked what happened since.
const born = Date.now();
function shelf(name) {
  going = name;
  offerRecap(name); $('shelf').hidden = !name; $('why').hidden = Boolean(name);
  $('ask').textContent = name ? 'What happened since?' : 'What are you building, and what happened?';
  const last = name && episodes().filter((e) => e.name === name).at(-1);
  owed = last?.promise ? last : null; askOwed(); $('goalHome').append($('goal')); showGoal();
  if (!name) { $('name').value = ''; return; }
  $('name').value = name === 'My project' ? '' : name;
  $('episodes').replaceChildren(...episodes().filter((e) => e.name === name).slice(-4).map((e) => {
    const item = document.createElement('li'), at = document.createElement('small');
    at.textContent = when(e.at); item.append(Object.assign(new Image(), { src: e.picture, alt: e.line }), at);
    return item;
  }));
}
shelf(episodes().at(-1)?.name ?? null);
$('fresh').onclick = () => { shelf(null); $('story').focus(); };
$('forget').onclick = () => { forget(); shelf(null); };
useExample(({ story }) => { shelf(null); $('story').value = story; $('name').value = ''; $('story').scrollIntoView({ block: 'center' }); $('next').focus({ preventScroll: true }); });

listenTo('mic', 'micStatus', 'story'); listenTo('mic2', 'mic2Status', 'answer'); listenTo('mic3', 'mic3Status', 'wish'); listenTo('mic5', 'mic5Status', 'promised');
readCommits();
const hello = await api('hello').catch(() => null);
$('offline').hidden = Boolean(hello?.live);
for (const [id, list] of [['mix', hello?.languages], ['filmLanguage', hello?.languages], ['postLanguage', hello?.languages], ['otherLanguage', hello?.languages], ['filmVoice', hello?.narrators]]) for (const [value, name] of Object.entries(list ?? {})) $(id).add(new Option(name, value));
$('otherLanguage').value = 'hi-IN';
$('mix').onchange = () => { $('postLanguage').value = $('mix').value || 'same'; if ($('mix').value) $('filmLanguage').value = $('mix').value; }; // one choice for everything, and each can still be changed
$('filmVoice').add(new Option('My own voice', 'mine'));
$('filmVoice').onchange = () => { $('mineBox').hidden = $('filmVoice').value !== 'mine'; };
$('passage').onchange = () => { $('reading').textContent = hello?.passages?.[$('passage').value] ?? ''; };
$('passage').onchange();
record('mic4', 'mic4Status', 'Checking it', async (wav) => {
  const { proof } = await api('film/mine', wav, { 'X-Passage': $('passage').value });
  const bytes = new Uint8Array(await wav.arrayBuffer()); let s = '';
  for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768));
  mine = { mine: btoa(s), proof }; say('mic4Status', 'Got it. Your films now speak in your voice until you close this page.');
}, { most: 14.5 });
for (const id of ['next', 'mic', 'fetch', 'hearOwed']) $(id).disabled = !hello?.live;
