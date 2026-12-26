// One picture and one caption, from one person's own story.
import { measure, paint, show, W } from './picture.js';
import { api, commitsPicked, listenTo, press, readCommits, save, say } from './story.js';

const $ = (id) => document.getElementById(id);
const FIXES = 2; // how often a drawing is sent back before we show what we have
let chosen = null; // { idea, drawing, img }
let before = []; // earlier versions of the chosen picture
let round = 0; // goes up when new ideas are asked for, so late drawings of old ones are dropped

const material = () => ({ name: $('name').value, story: $('story').value, answer: $('answer').value, commits: commitsPicked() });
const open = (id) => { $(id).hidden = false; $(id).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); };
const jpeg = (img) => paint(img, 720).toDataURL('image/jpeg', 0.7).split(',')[1];

async function look(drawing) {
  const [img, measured] = await Promise.all([show(drawing), measure(drawing)]);
  return { drawing, img, faults: [...drawing.faults, ...measured] };
}

/** Has a drawing corrected until nothing measurable is wrong. A correction that makes things worse is not used. */
async function improve(story, idea, first, wish) {
  let best = first;
  for (let i = 0; i < FIXES; i++) {
    let next;
    try {
      next = await look(await api('redraw', { ...story, idea, svg: best.drawing.svg, faults: best.faults, picture: jpeg(best.img), ...(wish && i === 0 && { wish }) }));
    } catch (err) {
      if (wish && i === 0) throw err;
      break; // the drawing we have is still a drawing
    }
    if ((wish && i === 0) || next.faults.length <= best.faults.length) best = next;
    if (!best.faults.length) break;
  }
  return best;
}

async function pick(idea, made, card) {
  document.querySelectorAll('.idea').forEach((c) => c.setAttribute('aria-pressed', c === card));
  chosen = { idea, ...made }; before = [];
  put(); open('result');
  api('chosen', { idea }).catch(() => {}); // only makes the next person's ideas more different
  await draft().catch((err) => say('draftStatus', err.message, true));
}
function put() {
  $('picture').src = chosen.img.src; $('picture').alt = chosen.idea.form; $('undo').hidden = !before.length;
}

async function ideas() {
  const mine = ++round, story = material();
  $('pick').hidden = $('result').hidden = true;
  say('findStatus', 'Looking for ideas nobody has used');
  const { ideas: found } = await api('ideas', story);
  if (mine !== round) return;
  say('findStatus', '');
  $('ideas').replaceChildren(...found.map((idea) => {
    const card = document.createElement('button'), frame = document.createElement('span'), words = document.createElement('span');
    card.className = 'idea'; card.disabled = true; frame.className = 'frame'; frame.textContent = 'Drawing'; words.textContent = idea.moment || idea.form;
    card.append(frame, words);
    (async () => {
      try {
        const first = await look(await api('draw', { ...story, idea }));
        frame.textContent = 'Checking it';
        const made = await improve(story, idea, first);
        frame.replaceChildren(Object.assign(new Image(), { src: made.img.src, alt: '' }));
        card.disabled = false;
        card.onclick = () => pick(idea, made, card);
      } catch { frame.textContent = 'This one didn’t work out.'; }
    })();
    return card;
  }));
  open('pick');
}

press('next', 'nextStatus', async () => {
  say('nextStatus', 'Reading it');
  const { question } = await api('question', material());
  say('nextStatus', ''); $('question').textContent = question; $('answer').value = '';
  open('one'); $('answer').focus({ preventScroll: true });
});
press('find', 'findStatus', ideas);
press('again', 'findStatus', ideas);

press('change', 'changeStatus', async () => {
  const wish = $('wish').value.trim();
  if (!wish) throw new Error('Say or type what should change.');
  const from = chosen;
  say('changeStatus', 'Changing it');
  const story = material(), next = await improve({ ...story, answer: story.answer }, from.idea, from, wish);
  if (chosen !== from) return; // they picked another one meanwhile
  before.push(from); chosen = { idea: from.idea, ...next };
  put(); $('wish').value = ''; say('changeStatus', 'Done. Is that better?');
});
$('undo').onclick = () => { chosen = before.pop(); put(); say('changeStatus', 'Back to the one before.'); };
press('download', 'changeStatus', async () => {
  const file = await new Promise((done) => { paint(chosen.img, W * 2).toBlob(done, 'image/png'); });
  save(file, 'laawab.png'); say('changeStatus', 'Saved.');
});

async function draft() {
  say('draftStatus', 'Writing your caption');
  const posts = await api('posts', { ...material(), picture: chosen.idea.form, postLanguage: $('postLanguage').value, samples: $('samples').value });
  $('linkedin').value = posts.linkedin; $('x').value = posts.x; $('x').oninput();
  say('draftStatus', 'Check every fact before you post.');
}
press('draft', 'draftStatus', draft);
$('x').oninput = () => {
  const n = [...$('x').value].length;
  $('openX').href = `https://x.com/intent/post?text=${encodeURIComponent($('x').value)}`;
  say('xCount', `${n} of 280 characters`, n > 280);
};
for (const [button, from] of [['copyX', 'x'], ['copyLinkedin', 'linkedin']]) press(button, 'copyStatus', async () => { await navigator.clipboard.writeText($(from).value); say('copyStatus', 'Copied.'); });

listenTo('mic', 'micStatus', 'story'); listenTo('mic2', 'mic2Status', 'answer'); listenTo('mic3', 'mic3Status', 'wish');
readCommits();
const hello = await api('hello').catch(() => null);
$('offline').hidden = Boolean(hello?.live);
for (const id of ['next', 'mic', 'fetch']) $(id).disabled = !hello?.live;
