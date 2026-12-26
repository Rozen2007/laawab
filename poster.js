// A poster is a short list of flat layers. Models write the list, this file decides what may be in it, and public/paint.js draws it.
// Nothing in a poster is code: only numbers, colours, words and the names of faces we know.
import { cut, FACES, facesFor } from './fonts.js';
import { scriptsIn } from './languages.js';

export const W = 1080, H = 1350;
const KINDS = ['word', 'text', 'box', 'circle', 'line', 'stripes', 'shape', 'photo'];
const MOST = 26;

const number = (v, low, high, otherwise) => { const n = typeof v === 'string' && v.trim() ? Number(v) : v; return Number.isFinite(n) ? Math.max(low, Math.min(high, n)) : otherwise; };
const colour = (v, otherwise) => (typeof v === 'string' && /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(v.trim()) ? v.trim() : otherwise);
const one = (v, allowed) => (allowed.includes(v) ? v : allowed[0]);
const words = (v, max) => (typeof v === 'string' ? v.replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/[^\P{C}\n\u200c\u200d]/gu, '').trim().slice(0, max) : '');

function layer(l, hasPhoto) {
  if (!l || !KINDS.includes(l.type) || (l.type === 'photo' && !hasPhoto)) return null;
  const out = {
    type: l.type,
    x: number(l.x, -W, W * 2, 0), y: number(l.y, -H, H * 2, 0), w: number(l.w, 1, W * 3, W), h: number(l.h, 1, H * 3, 100),
    turn: number(l.turn, -180, 180, 0), color: colour(l.color, '#111111'),
    copies: Math.round(number(l.repeat?.copies, 1, 12, 1)), dx: number(l.repeat?.dx, -W, W, 0), dy: number(l.repeat?.dy, -H, H, 0),
  };
  const script = scriptsIn(typeof l.text === 'string' ? l.text : '')[0], asked = Object.hasOwn(FACES, l.font) ? l.font : 'Archivo', able = !script || FACES[asked].script === script;
  const font = able ? asked : facesFor(script)[0]; // a face without these letters would show boxes, or somebody else's font
  const face = () => cut(font, number(l.weight, 100, 900, 700), number(l.wide, 50, 150, 100));
  if (l.type === 'word') {
    const text = words(l.text, 60).replace(/\n+/g, ' ');
    return text ? { ...out, text, cut: face(), align: one(l.align, ['left', 'center', 'right']), sit: one(l.sit, ['top', 'middle', 'bottom']), stretch: l.stretch === true, bleed: l.bleed === true && text.length < 8 } : null;
  }
  if (l.type === 'text') {
    const text = words(l.text, 400), size = number(l.size, 38, 400, 44), small = size < 72;
    const plain = small && FACES[font].big ? (script ? facesFor(script)[0] : 'Hanken Grotesk') : font;
    return text ? { ...out, text, cut: small ? cut(plain, Math.max(500, number(l.weight, 100, 900, 600)), Math.max(90, number(l.wide, 50, 150, 100))) : face(), size, leading: number(l.leading, 0.8, 1.3, 1.2), align: one(l.align, ['left', 'center', 'right']) } : null;
  }
  if (l.type === 'box') return { ...out, round: number(l.round, 0, 700, 0), line: number(l.line, 0, 60, 0) };
  if (l.type === 'circle' || l.type === 'line') return { ...out, line: number(l.line, l.type === 'line' ? 2 : 0, 80, l.type === 'line' ? 8 : 0) };
  if (l.type === 'stripes') return { ...out, thick: number(l.thick, 2, 500, 20), step: number(l.step, 4, 700, 60) };
  if (l.type === 'shape') {
    const d = typeof l.d === 'string' && l.d.length < 1500 && /^[MmLlHhVvCcSsQqTtAaZz\d\s,.+e-]+$/.test(l.d) ? l.d : '';
    return d ? { ...out, d, line: number(l.line, 0, 60, 0) } : null;
  }
  const crop = Array.isArray(l.crop) ? l.crop : [];
  const cx = number(crop[0], 0, 0.95, 0), cy = number(crop[1], 0, 0.95, 0);
  return { ...out, crop: [cx, cy, number(crop[2], 0.05, 1 - cx, 1 - cx), number(crop[3], 0.05, 1 - cy, 1 - cy)], round: number(l.round, 0, 200, 0) };
}

/** One layer, from a model or already cleaned once, or null if it can't be drawn. */
export const cleanLayer = (l, hasPhoto) => layer(l && { ...l, ...(l.cut && { font: l.cut.font, weight: l.cut.weight, wide: l.cut.wide }), repeat: l.repeat ?? l }, hasPhoto);

/** Any list of layers, from a model or from a browser, made safe to draw. */
export function cleanPoster(given, hasPhoto = false) {
  const layers = (Array.isArray(given?.layers) ? given.layers : []).slice(0, MOST).map((l) => cleanLayer(l, hasPhoto)).filter(Boolean);
  if (!layers.some((l) => l.type === 'word' || l.type === 'text')) throw new Error('The poster has no words.');
  return { paper: colour(given.paper, '#ffffff'), layers };
}

export function readJson(answer) {
  const from = answer.indexOf('{'), to = answer.lastIndexOf('}');
  if (from < 0 || to < from) throw new Error('No layout came back.');
  return JSON.parse(answer.slice(from, to + 1).replace(/^\s*\/\/.*$/gm, '').replace(/,\s*([}\]])/g, '$1'));
}
export const readPoster = (answer, hasPhoto) => cleanPoster(readJson(answer), hasPhoto);

export const lettering = (poster) => poster.layers.filter((l) => l.cut);
export const wordsIn = (poster) => lettering(poster).map((l) => l.text.replace(/\n/g, ' '));
