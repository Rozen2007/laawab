// "Previously on...": earlier posts as the scenes of a film. Nothing is laid out by a model. The posts are the real ones, and the title and the days borrow their type and colours.
import { apart } from './colour.js';

export const MOST = 5; // posts in one recap
const size = (l) => (l.type === 'word' ? l.h * Math.min(l.w, 1080) : l.size * l.size * 3);

/** A post's main face, its paper, and the colour that reads best against it. */
export function styleOf({ paper, layers }) {
  const main = layers.filter((l) => l.cut).sort((a, b) => size(b) - size(a))[0];
  const colours = [main.color, ...layers.map((l) => l.color), '#111111', '#ffffff'];
  return { cut: main.cut, paper, ink: colours.find((c) => apart(c, paper) > 3) ?? colours.at(-1) };
}
const word = (text, at, cut, color) => ({ type: 'word', text, x: 56, w: 968, turn: 0, copies: 1, dx: 0, dy: 0, align: 'left', sit: 'top', stretch: false, bleed: false, cut, color, id: '', on: '', off: '', strike: '', enter: 'cut', leave: 'cut', ...at });
/** A post whose layout was not kept, because it held a photo or is from before we kept them: its picture, or else its words. */
const flat = (e) => ({ paper: '#ffffff', layers: [e.large ? { ...word('', { y: 0, h: 1350 }), type: 'photo', x: 0, w: 1080, crop: [0, 0, 1, 1], round: 0, cut: undefined }
  : { ...word(e.line, { y: 300, h: 100 }, { font: 'Archivo', weight: 800, wide: 100 }, '#111111'), type: 'text', size: 150, leading: 1 }] });

const day = (at) => new Date(at).setHours(0, 0, 0, 0);
/** "Tuesday", or "12 December" when it is a week ago or more, as said in a language. Never "today": a film is still watched tomorrow. */
export function dayName(at, language, now = Date.now()) {
  const recent = day(now) - day(at) < 6.5 * 864e5, name = new Intl.DateTimeFormat(language === 'od-IN' ? 'or-IN' : language, recent ? { weekday: 'long' } : { day: 'numeric', month: 'long' }).format(at);
  return name[0].toUpperCase() + name.slice(1);
}

/**
 * The film, scene by scene: a title, a card for each new day, and the posts.
 * `told` says which spoken row belongs to a scene, and a day is spoken as it is.
 */
export function recapOf(all, name, language) {
  const shown = all.slice(-MOST), posts = shown.map((e) => e.poster ?? flat(e)), styles = posts.map((p, i) => (shown[i].large ? null : styleOf(p)));
  const lent = (i) => styles[i] ?? styles.find(Boolean) ?? { cut: { font: 'Archivo', weight: 800, wide: 75 }, paper: '#ffffff', ink: '#111111' };
  const first = lent(0), scenes = [{ paper: first.ink, layers: name
    ? [word('Previously on', { y: 56, h: 260 }, first.cut, first.paper), word(name, { y: 330, h: 964, sit: 'bottom', on: name, enter: 'slam' }, first.cut, first.paper)]
    : [word('Previously', { y: 56, h: 1238, sit: 'bottom' }, first.cut, first.paper)] }], told = [0];
  posts.forEach((post, i) => {
    if (!i || day(shown[i].at) !== day(shown[i - 1].at)) { // turned inside out, so that the post after it lands
      const { cut, paper, ink } = lent(i), english = dayName(shown[i].at, 'en-IN');
      scenes.push({ paper: ink, layers: [word(english, { y: 56, h: 1238, sit: ['top', 'bottom', 'middle'][i % 3], enter: 'slam' }, cut, paper)] });
      told.push({ english: `${english}.`, say: `${dayName(shown[i].at, language)}.` });
    }
    scenes.push({ paper: post.paper, whole: true, picture: shown[i].large, layers: post.layers.map((l, n) => ({ ...l, id: `post${i}-${n}`, on: '', off: '', strike: '', enter: 'cut', leave: 'cut' })) });
    told.push(i + 1);
  });
  return { scenes, told, shown };
}
