import { Stage } from './stage.js';

const $ = (id) => document.getElementById(id);
const get = async (path, init) => { const res = await fetch(path, init); const out = await res.json(); if (!res.ok) throw new Error(out.error); return out; };
const keyOf = (id) => { try { return localStorage.getItem(`nautanki:${id}`); } catch { return null; } };
let stage, now;

async function play() {
  try { $('showStatus').textContent = ''; await stage.play(); } catch (err) { $('showStatus').textContent = err.message; }
}
async function open(id) {
  now = id;
  $('box').showModal(); $('down').hidden = !keyOf(id); $('showStatus').textContent = 'The actors are getting ready';
  stage ??= new Stage($('stage'));
  stage.rest();
  try {
    const card = new Image(); card.src = `cards/${id}.jpg`;
    const [show] = await Promise.all([get(`api/hall/${id}`), card.decode()]);
    if (now !== id) return;
    stage.setCard(card);
    await stage.load(show);
    if (now === id) play();
  } catch (err) { $('showStatus').textContent = err.message; }
}

const shows = await get('api/hall');
$('cards').append(...shows.map((s) => {
  const b = document.createElement('button'), img = new Image(), title = document.createElement('b'), by = document.createElement('span');
  img.src = `cards/${s.id}.jpg`; img.alt = `${s.name || 'A builder'}'s card`; img.loading = 'lazy';
  title.textContent = s.title; by.textContent = [s.name, s.track].filter(Boolean).join(', ');
  b.append(img, title, by); b.onclick = () => open(s.id);
  return b;
}));
if (!shows.length) $('cards').textContent = 'No shows yet. Yours could be the first.';
$('again').onclick = play;
$('close').onclick = () => $('box').close();
$('box').onclose = () => { now = null; stage.rest(); };
$('down').onclick = async () => {
  try { await get(`api/hall/${now}/remove`, { method: 'POST', body: JSON.stringify({ key: keyOf(now) }) }); localStorage.removeItem(`nautanki:${now}`); location.replace('hall'); } catch (err) { $('showStatus').textContent = err.message; }
};
if (shows.some((s) => s.id === location.hash.slice(1))) open(location.hash.slice(1));
