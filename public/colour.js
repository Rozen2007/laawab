// Sums with #hex colours.
const between = (a, b, p) => a + (b - a) * p;
const parts = (hex) => (hex.length === 4 ? [...hex.slice(1)].map((c) => parseInt(c + c, 16)) : [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
/** A colour on the way from one to another. */
export const blend = (a, b, p) => { const from = parts(a), to = parts(b); return `rgb(${from.map((v, i) => Math.round(between(v, to[i], p)))})`; };

const light = (hex) => { const [r, g, b] = parts(hex).map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return r * 0.2126 + g * 0.7152 + b * 0.0722; };
/** How well one colour reads on another, from 1 to 21. */
export const apart = (a, b) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);
