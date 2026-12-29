// A finished run to look at, start to end. Everything in it came out of Laawab once and was kept in example/run.json, so looking costs nothing.
import { Film } from './film.js';
import { hearing } from './hearing.js';
import { loadFonts, render } from './paint.js';
import { press, say } from './story.js';

const $ = (id) => document.getElementById(id);
let run = null, dub; // dub: the language it is heard in, if not the one it was made in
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
    $('mixedPosts').replaceChildren(...await Promise.all(got.mixed.map((p) => picture(p, words(p.poster)))));
    $('swipe').replaceChildren(...await Promise.all([got.after, ...got.deck.posters.map((poster) => ({ poster, fonts: got.deck.fonts }))].map((p) => picture(p, words(p.poster)))));
    const { languages } = await (await fetch('api/hello')).json();
    $('exampleLanguage').replaceChildren(...Object.entries(languages).map(([id, name]) => new Option(name, id)));
    const caption = (lang) => { $('exampleCaption').textContent = lang === 'en-IN' ? got.x : got.other[lang]; $('exampleCaption').lang = lang; };
    $('exampleLanguage').onchange = () => caption($('exampleLanguage').value);
    caption('en-IN');
    hearing($('exampleHeard'), { 'en-IN': 'English', 'ta-IN': 'Dubbed into Tamil' }, 'en-IN', (language) => { films.exampleFilm?.stop(); delete films.exampleFilm; dub = language; });
    run = got;
    for (const [canvas, given] of Object.entries(shown)) ready(canvas, given()).then((f) => { if (!f.halt) f.draw(f.length); }, () => {}); // an empty box would look broken. If it fails, playing says why
  }
  $('example').hidden = false; say('exampleStatus', 'It is below. Scroll down.');
  $('example').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
}
press('showExample', 'exampleStatus', show);

const films = {}; // the players, once they have been loaded
const shown = { exampleFilm: () => ({ ...run.film, dub: run.dubs[dub] }), exampleRecap: () => run.recap };
async function ready(canvas, given) { const f = new Film($(canvas)); await f.load(given); films[canvas] ??= f; return films[canvas]; }
/** A button that plays one of the films, and stops the other. */
function plays(button, canvas, status) {
  $(button).onclick = async () => {
    const running = films[canvas]?.halt;
    Object.values(films).forEach((f) => f.stop());
    if (running) return;
    try {
      if (!films[canvas]) await ready(canvas, shown[canvas]());
      $(button).textContent = 'Stop';
      await films[canvas].play();
    } catch (err) { delete films[canvas]; say(status, `The film did not play. ${err.message}`, true); } finally { $(button).textContent = 'Play with sound'; }
  };
}
plays('playExample', 'exampleFilm', 'exampleFilmStatus');
plays('playRecap', 'exampleRecap', 'exampleRecapStatus');
/** Puts the story of the example in the box, so that somebody without one can see it made afresh. */
export const useExample = (then) => { $('useExample').onclick = () => { Object.values(films).forEach((f) => f.stop()); then(run); }; };
