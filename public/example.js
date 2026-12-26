// A finished run to look at, start to end. Everything in it came out of Laawab once and was kept in example/run.json, so looking costs nothing.
import { Film } from './film.js';
import { hearing } from './hearing.js';
import { loadFonts, render } from './paint.js';
import { press, say } from './story.js';

const $ = (id) => document.getElementById(id);
let run = null, film = null, dub; // dub: the language it is heard in, if not the one it was made in
async function picture({ poster, fonts }, alt) {
  await loadFonts(fonts);
  return Object.assign(new Image(), { src: render({ poster }).canvas.toDataURL('image/jpeg', 0.9), alt });
}
const words = (poster) => poster.layers.map((l) => l.text).filter(Boolean).join(' ');

async function show() {
  if (!run) {
    say('exampleStatus', 'Opening it');
    const res = await fetch('example/run.json');
    if (!res.ok) throw new Error('The example did not open. Please try again.');
    const got = await res.json();
    $('toldStory').textContent = got.story; $('toldQuestion').textContent = got.question; $('toldAnswer').textContent = got.answer;
    $('threePosts').replaceChildren(...await Promise.all(got.posts.map((p) => picture(p, words(p.poster)))));
    $('swipe').replaceChildren(...await Promise.all([got.after, ...got.deck.posters.map((poster) => ({ poster, fonts: got.deck.fonts }))].map((p) => picture(p, words(p.poster)))));
    const caption = (lang) => { $('exampleCaption').textContent = lang === 'en-IN' ? got.x : got.other[lang]; $('exampleCaption').lang = lang; };
    $('exampleLanguage').onchange = () => caption($('exampleLanguage').value);
    caption('en-IN');
    hearing($('exampleHeard'), { 'en-IN': 'English', 'ta-IN': 'Dubbed into Tamil' }, 'en-IN', (language) => { film?.stop(); film = null; dub = language; });
    run = got;
  }
  $('example').hidden = false; say('exampleStatus', 'It is below. Scroll down.');
  $('example').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
}
press('showExample', 'exampleStatus', show);

$('playExample').onclick = async () => {
  if (film?.halt) return film.stop();
  try {
    if (!film) { const f = new Film($('exampleFilm')); await f.load({ ...run.film, dub: run.dubs[dub] }); film = f; }
    $('playExample').textContent = 'Stop';
    await film.play();
  } catch (err) { film = null; say('exampleFilmStatus', `The film did not play. ${err.message}`, true); } finally { $('playExample').textContent = 'Play with sound'; }
};
/** Puts the story of the example in the box, so that somebody without one can see it made afresh. */
export const useExample = (then) => { $('useExample').onclick = () => { film?.stop(); then(run); }; };
