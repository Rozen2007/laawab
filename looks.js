// How a finished post looks in three words, mood, paper and face, so that the next one can be made to look different.
export const usesPhoto = (idea) => /^\W*PHOTO/i.test(idea.kind);
/** The family a colour belongs to, the way somebody scrolling past would name it. */
export function hue(hex) {
  const [r, g, b] = (hex.length === 4 ? [...hex.slice(1)].map((c) => c + c) : hex.slice(1).match(/../g)).map((c) => parseInt(c, 16) / 255);
  const high = Math.max(r, g, b), low = Math.min(r, g, b), d = high - low;
  if (high < 0.2) return 'black';
  if (d < 0.07) return high > 0.9 ? 'white' : 'grey';
  const h = 60 * (high === r ? ((g - b) / d + 6) % 6 : high === g ? (b - r) / d + 2 : (r - g) / d + 4);
  const name = ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'pink', 'red'][[15, 42, 68, 160, 195, 250, 290, 345, 361].findIndex((end) => h < end)];
  return `${high < 0.5 ? 'deep ' : low > 0.65 ? 'pale ' : ''}${name}`;
}
/** How a finished post looks: its mood, its paper and its main face. Kept with its kind, so that later posts can be made to look different. */
export function lookOf(poster, idea) {
  const main = poster.layers.filter((l) => l.cut).sort((a, b) => (b.type === 'word' ? b.h : b.size) - (a.type === 'word' ? a.h : a.size))[0];
  return `[${usesPhoto(idea) ? 'photo' : idea.mood}, ${hue(poster.paper)}, ${main.cut.font}]`;
}
export const readLook = (used) => { const [, mood, paper, face] = /\[([^,\]]+), ([^,\]]+), ([^\]]+)\]$/.exec(used) ?? []; return { mood, paper, face }; };
export const plan = (idea) => ({ mood: usesPhoto(idea) ? 'photo' : idea.mood, paper: hue(/#[\da-f]{6}\b/i.exec(idea.look)?.[0] ?? '#ffffff') });
export const sameness = (idea, looks, weight) => { const mine = plan(idea); return looks.reduce((n, l) => n + (l.mood === mine.mood ? weight : 0) + (l.paper && l.paper.split(' ').at(-1) === mine.paper.split(' ').at(-1) ? weight : 0), 0); };
/** What makes a finished post look like one of the latest: two of its three parts are the same. */
export function looksLike(poster, idea, used) {
  const mine = readLook(lookOf(poster, idea));
  const twin = used.slice(-40).map(readLook).find((l) => l.mood && (l.mood === mine.mood) + (l.paper === mine.paper) + (l.face === mine.face) >= 2 && l.paper === mine.paper);
  return twin ? [`This looks like an earlier post, which was also on ${mine.paper} paper${twin.face === mine.face ? ` in ${mine.face}` : ''}: change the paper to a clearly different colour that still suits the story`] : [];
}
