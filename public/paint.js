// Draws a poster on a canvas. It measures the ink of every word, so nothing is cut off by accident, and reports what still looks wrong.
export const W = 1080, H = 1350;
const EDGE = 40; // nothing that has to be read comes closer to the edge
const loaded = new Map();
const faceOf = ({ font, weight, wide }) => `L ${font} ${weight} ${wide}`;

export async function loadFonts(fonts) {
  await Promise.all(fonts.map(async ({ id, data }) => {
    if (loaded.get(id) === data) return;
    const face = new FontFace(`L ${id}`, Uint8Array.from(atob(data), (c) => c.charCodeAt(0)));
    await face.load(); document.fonts.add(face); loaded.set(id, data);
  }));
}

export const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
/** A picture of a canvas for a model to look at. */
export const jpeg = (from) => from.toDataURL('image/jpeg', 0.8).split(',')[1];
const ruler = canvas(10, 10).getContext('2d');
const tight = (size) => (size > 90 ? -0.03 : size > 56 ? -0.015 : 0) * size;
const latin = (text) => !/[^\u0000-\u024f\u2000-\u22ff]/.test(text); // joined scripts break when letters are pushed together

function setType(g, cut, size, text) {
  g.font = `${size}px "${faceOf(cut)}", sans-serif`;
  if ('letterSpacing' in g) g.letterSpacing = `${latin(text) ? tight(size) : 0}px`;
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';
}
/** The box the ink really fills, which is not the box the font reports. */
function ink(cut, size, text) {
  setType(ruler, cut, size, text);
  const m = ruler.measureText(text);
  return { left: -m.actualBoundingBoxLeft, right: m.actualBoundingBoxRight, top: -m.actualBoundingBoxAscent, bottom: m.actualBoundingBoxDescent };
}

/** One word or short line, sized until its ink fills the box it was given. */
export function fitWord(l) {
  const box = { ...l };
  if (!l.bleed && !l.turn) { // a word that is meant to be read whole stays on the page
    box.x = Math.max(EDGE, l.x); box.w = Math.min(l.x + l.w, W - EDGE) - box.x;
    box.y = Math.max(EDGE, l.y); box.h = Math.min(l.y + l.h, H - EDGE) - box.y;
    if (box.w < 20 || box.h < 10) Object.assign(box, { x: EDGE, y: Math.min(Math.max(EDGE, l.y), H - EDGE - 100), w: W - EDGE * 2, h: 100 });
  }
  const i = ink(l.cut, 200, l.text), iw = i.right - i.left, ih = i.bottom - i.top;
  let sx = box.w / iw, sy = box.h / ih;
  if (l.stretch) { if (sx / sy > 2.6) sx = sy * 2.6; if (sy / sx > 2.6) sy = sx * 2.6; } else sx = sy = Math.min(sx, sy);
  const w = iw * sx, h = ih * sy;
  const x = box.x + (l.align === 'right' ? box.w - w : l.align === 'center' ? (box.w - w) / 2 : 0);
  const y = box.y + (l.sit === 'bottom' ? box.h - h : l.sit === 'middle' ? (box.h - h) / 2 : 0);
  return { x, y, w, h, size: 200 * sy, put: (g, part = 1) => { g.save(); g.translate(x - i.left * sx, y - i.top * sy); g.scale(sx, sy); setType(g, l.cut, 200, l.text); const all = [...l.text]; g.fillText(part < 1 ? all.slice(0, Math.ceil(all.length * part)).join('') : l.text, 0, 0); g.restore(); } };
}

function wrap(cut, size, text, width) {
  setType(ruler, cut, size, text);
  const rows = [];
  for (const paragraph of text.split('\n')) {
    let row = '';
    for (const word of paragraph.split(' ')) {
      const longer = row ? `${row} ${word}` : word;
      if (row && ruler.measureText(longer).width > width) { rows.push(row); row = word; } else row = longer;
    }
    rows.push(row);
  }
  return rows;
}
/** A few lines at a chosen size. It gets smaller only if it would leave the page or its column. */
export function fitText(l) {
  const x = l.turn ? l.x : Math.max(EDGE, Math.min(l.x, W - EDGE - 120)), w = l.turn ? l.w : Math.min(l.w, W - EDGE - x);
  let size = l.size, rows, wide, h;
  for (;;) {
    rows = wrap(l.cut, size, l.text, w);
    setType(ruler, l.cut, size, l.text);
    wide = Math.max(...rows.map((r) => ruler.measureText(r).width)); h = rows.length * size * l.leading;
    if (size <= 36 || (wide <= w + 1 && h <= H - EDGE * 2)) break;
    size = Math.max(36, size * 0.94);
  }
  const y = l.turn ? l.y : Math.max(EDGE, Math.min(l.y, H - EDGE - h));
  // Even rows: the narrowest column that still gives the same number of them.
  for (let narrow = w * 0.97; narrow > w * 0.5 && !l.text.includes('\n'); narrow *= 0.97) { const next = wrap(l.cut, size, l.text, narrow); if (next.length > rows.length) break; rows = next; }
  setType(ruler, l.cut, size, l.text); wide = Math.max(...rows.map((r) => ruler.measureText(r).width));
  const start = x + (l.align === 'right' ? w - wide : l.align === 'center' ? (w - wide) / 2 : 0);
  return { x: start, y, w: wide, h, size, tooWide: wide > w + 1, put: (g, part = 1) => { // part: how much of it is there yet, whole words at a time
    setType(g, l.cut, size, l.text);
    let left = Math.ceil(rows.join(' ').split(' ').length * part);
    rows.forEach((row, i) => { const rw = g.measureText(row).width, words = row.split(' '), now = words.slice(0, Math.max(0, left)).join(' '); left -= words.length; g.fillText(now, x + (l.align === 'right' ? w - rw : l.align === 'center' ? (w - rw) / 2 : 0), y + size * l.leading * i + size * (l.leading / 2 + 0.34)); });
  } };
}

export function other(g, l, photo) {
  const { x, y, w, h } = l;
  g.fillStyle = g.strokeStyle = l.color; g.lineWidth = l.line || 1; g.lineJoin = g.lineCap = 'round';
  if (l.type === 'box') { g.beginPath(); g.roundRect(x, y, w, h, Math.min(l.round, w / 2, h / 2)); l.line ? g.stroke() : g.fill(); }
  if (l.type === 'circle') { g.beginPath(); g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); l.line ? g.stroke() : g.fill(); }
  if (l.type === 'line') { g.lineCap = 'butt'; if (w >= h) g.fillRect(x, y, w, l.line); else g.fillRect(x, y, l.line, h); }
  if (l.type === 'stripes') { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); if (w >= h || l.thick < w) for (let i = 0; i * l.step < w; i++) g.fillRect(x + i * l.step, y, l.thick, h); g.restore(); }
  if (l.type === 'shape') { g.save(); g.translate(x, y); g.scale(w / 100, h / 100); const p = new Path2D(l.d); if (l.line) { g.restore(); g.save(); const m = new Path2D(); m.addPath(p, new DOMMatrix().translate(x, y).scale(w / 100, h / 100)); g.stroke(m); } else g.fill(p); g.restore(); }
  if (l.type === 'photo' && photo) placePhoto(g, l, photo);
}

/** Models are poor at coordinates. When a crop holds an empty stretch of a screenshot, it slides sideways to where the words are. */
function aim(photo, [cx, cy, cw, ch]) {
  const w = 240, h = 160, c = canvas(w, h), g = c.getContext('2d', { willReadFrequently: true }), wide = Math.max(1, Math.round(cw * w));
  if (wide >= w) return [cx, cy, cw, ch];
  g.drawImage(photo, 0, cy * photo.height, photo.width, ch * photo.height, 0, 0, w, h);
  const { data } = g.getImageData(0, 0, w, h), ink = Array(w).fill(0);
  // Ink is where the brightness changes from one pixel to the next: panels and long rules hardly count.
  for (let y = 0; y < h; y++) for (let x = 1; x < w; x++) { const i = (y * w + x) * 4; if (Math.abs(data[i] - data[i - 4]) + Math.abs(data[i + 1] - data[i - 3]) + Math.abs(data[i + 2] - data[i - 2]) > 60) ink[x]++; }
  const held = (from) => ink.slice(from, from + wide).reduce((a, b) => a + b, 0), starts = Array.from({ length: w - wide + 1 }, (_, i) => i);
  const now = Math.min(w - wide, Math.round(cx * w)), best = starts.reduce((a, b) => (held(b) > held(a) ? b : a), 0);
  if (held(now) >= held(best) * 0.35) return [cx, cy, cw, ch];
  const near = starts.filter((s) => held(s) >= held(best) * 0.9).reduce((a, b) => (Math.abs(b - now) < Math.abs(a - now) ? b : a), best); // no further than it has to
  return [near / w, cy, cw, ch];
}

/** Finds what is on a flat background, such as the messages in a screenshot. Returns null for a real photo, which has no flat background. */
function subject(photo, crop) {
  const [cx, cy, cw, ch] = aim(photo, crop);
  const sx = cx * photo.width, sy = cy * photo.height, sw = cw * photo.width, sh = ch * photo.height;
  const w = 240, h = Math.max(20, Math.min(400, Math.round(w * sh / sw))), c = canvas(w, h), s = c.getContext('2d', { willReadFrequently: true });
  s.drawImage(photo, sx, sy, sw, sh, 0, 0, w, h);
  const { data } = s.getImageData(0, 0, w, h), count = new Map();
  for (let i = 0; i < data.length; i += 4) { const k = (data[i] >> 3 << 10) | (data[i + 1] >> 3 << 5) | (data[i + 2] >> 3); count.set(k, (count.get(k) ?? 0) + 1); }
  const [flat, many] = [...count].sort((a, b) => b[1] - a[1])[0];
  if (many < w * h * 0.45) return null;
  const back = [flat >> 10 << 3, (flat >> 5 & 31) << 3, (flat & 31) << 3].map((v) => v + 4), cols = Array(w).fill(0), rows = Array(h).fill(0);
  for (let y = 0; y < h; y++) {
    const on = [];
    for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (Math.abs(data[i] - back[0]) + Math.abs(data[i + 1] - back[1]) + Math.abs(data[i + 2] - back[2]) > 60) on.push(x); }
    if (!on.length || on.length > w * 0.9) continue; // a rule across the whole width is not the subject
    rows[y] = on.length; for (const x of on) cols[x]++;
  }
  // A lone badge or side bar far from the rest is not the subject: keep the group of columns with the most in it.
  const groups = [];
  cols.forEach((n, x) => { if (!n) return; const g = groups.at(-1); if (g && x - g.to <= w * 0.1) { g.to = x; g.ink += n; } else groups.push({ from: x, to: x, ink: n }); });
  const { from: x0, to: x1 } = groups.sort((a, b) => b.ink - a.ink)[0] ?? { from: -1, to: -1 };
  const y0 = rows.findIndex(Boolean), y1 = rows.findLastIndex(Boolean);
  if (x0 < 0 || y0 < 0) return null;
  // Nothing is cut in half: if the crop goes through a line of text or a picture, it moves to the nearest gap.
  const gap = (from, step, most) => { // rows of the whole picture, at the crop's width
    const strip = canvas(w, 1), g = strip.getContext('2d', { willReadFrequently: true });
    for (let i = 0; i < most; i++) {
      const row = from + step * i;
      if (row < 0 || row >= photo.height) return Math.max(0, Math.min(photo.height, row));
      g.drawImage(photo, sx, row, sw, 1, 0, 0, w, 1);
      const d = g.getImageData(0, 0, w, 1).data; let on = 0;
      for (let k = 0; k < d.length; k += 4) if (Math.abs(d[k] - back[0]) + Math.abs(d[k + 1] - back[1]) + Math.abs(d[k + 2] - back[2]) > 60) on++;
      if (!on || on > w * 0.9) return row;
    }
    return from;
  };
  const top = y0 <= 1 ? Math.round(gap(Math.round(sy), -1, photo.height * 0.12)) : sy, end = y1 >= h - 2 ? Math.round(gap(Math.round(sy + sh), 1, photo.height * 0.12)) : sy + sh;
  // The same on the left, where a chat has its pictures.
  let left = sx;
  if (x0 <= 1 && sx > 0) {
    const reach = Math.min(sx, photo.width * 0.08), n = Math.max(1, Math.round(reach)), side = canvas(n, 200), g2 = side.getContext('2d', { willReadFrequently: true });
    g2.drawImage(photo, sx - n, top, n, end - top, 0, 0, n, 200);
    const d = g2.getImageData(0, 0, n, 200).data;
    for (let k = n - 1; k >= 0; k--) { let on = 0; for (let r = 0; r < 200; r++) { const p = (r * n + k) * 4; if (Math.abs(d[p] - back[0]) + Math.abs(d[p + 1] - back[1]) + Math.abs(d[p + 2] - back[2]) > 60) on++; } if (on < 3) { left = sx - n + k; break; } }
  }
  // The real colour of the background, from a pixel that has it.
  let color = back;
  for (let i = 0; i < data.length; i += 4) if (((data[i] >> 3 << 10) | (data[i + 1] >> 3 << 5) | (data[i + 2] >> 3)) === flat) { color = [data[i], data[i + 1], data[i + 2]]; break; }
  const at = top < sy ? top : sy + y0 / h * sh, to = end > sy + sh ? end : sy + (y1 + 1) / h * sh;
  const from = left < sx ? left : sx + x0 / w * sw;
  return { x: from, y: at, w: sx + (x1 + 1) / w * sw - from, h: to - at, color: `rgb(${color})`, crop: [left, top, sx + sw - left, end - top] };
}

/** Shows the chosen part of a picture as large as its frame allows. It is only ever cropped and enlarged, never stretched or changed. */
const subjects = new WeakMap(); // finding the subject is slow, and a film draws the same crop many times
function subjectOf(photo, crop) {
  if (!subjects.has(photo)) subjects.set(photo, new Map());
  const known = subjects.get(photo), key = crop.join();
  if (!known.has(key)) known.set(key, subject(photo, crop));
  return known.get(key);
}
function placePhoto(g, l, photo) {
  const { x, y, w, h } = l, found = subjectOf(photo, l.crop);
  g.save(); g.beginPath(); g.roundRect(x, y, w, h, l.round); g.clip(); g.imageSmoothingQuality = 'high';
  if (found) {
    const edge = Math.min(56, w * 0.08), scale = Math.min((w - edge * 2) / found.w, (h - edge * 2) / found.h, 1080 / 260), [sx, sy, sw, sh] = found.crop;
    g.fillStyle = found.color; g.fillRect(x, y, w, h);
    g.drawImage(photo, sx, sy, sw, sh, x + edge - (found.x - sx) * scale, y + (h - found.h * scale) / 2 - (found.y - sy) * scale, sw * scale, sh * scale);
  } else {
    const [cx, cy, cw, ch] = l.crop, sw = cw * photo.width, sh = ch * photo.height, scale = Math.max(w / sw, h / sh), vw = w / scale, vh = h / scale;
    g.drawImage(photo, cx * photo.width + (sw - vw) / 2, cy * photo.height + (sh - vh) / 2, vw, vh, x, y, w, h);
  }
  g.restore();
}

const light = (r, g, b) => [r, g, b].map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
const parts = (hex) => (hex.length === 4 ? [...hex.slice(1)].map((c) => parseInt(c + c, 16)) : [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
/** The worst contrast a word has against what is behind it, leaving out the odd stray pixel. */
function contrast(g, r, color) {
  const x = Math.max(0, r.x), y = Math.max(0, r.y), w = Math.min(W, r.x + r.w) - x, h = Math.min(H, r.y + r.h) - y;
  if (w < 2 || h < 2) return 21;
  const small = canvas(24, 24), s = small.getContext('2d', { willReadFrequently: true });
  s.drawImage(g.canvas, x, y, w, h, 0, 0, 24, 24);
  const { data } = s.getImageData(0, 0, 24, 24), mine = light(...parts(color)), all = [];
  for (let i = 0; i < data.length; i += 4) { const back = light(data[i], data[i + 1], data[i + 2]); all.push((Math.max(mine, back) + 0.05) / (Math.min(mine, back) + 0.05)); }
  return all.sort((a, b) => a - b)[Math.floor(all.length * 0.12)];
}

const around = (l, r) => { // the upright box around a turned one
  const t = l.turn * Math.PI / 180, cx = l.x + l.w / 2, cy = l.y + l.h / 2, xs = [], ys = [];
  for (const [px, py] of [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.h], [r.x + r.w, r.y + r.h]]) { xs.push(cx + (px - cx) * Math.cos(t) - (py - cy) * Math.sin(t)); ys.push(cy + (px - cx) * Math.sin(t) + (py - cy) * Math.cos(t)); }
  const x = Math.min(...xs), y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
};

const inside = (a, b, by = 0) => a.x >= b.x + by && a.y >= b.y + by && a.x + a.w <= b.x + b.w - by && a.y + a.h <= b.y + b.h - by;
/** The small things a designer sees at once: words on a rule or a border, and words that line up with nothing. */
function* finish(seen) {
  const words = seen.filter((s) => !s.solid && !s.turn && !s.bleed), things = seen.filter((s) => s.solid && !s.turn);
  for (const s of words) {
    const { r } = s;
    for (const t of things) {
      const x = Math.min(r.x + r.w, t.r.x + t.r.w) - Math.max(r.x, t.r.x), y = Math.min(r.y + r.h, t.r.y + t.r.h) - Math.max(r.y, t.r.y);
      if (x < 4) continue;
      if (t.type === 'line') {
        const middle = (t.r.y + t.r.h / 2 - r.y) / r.h; // a rule through the middle is a word crossed out on purpose
        if (y > -6 && !(t.r.w > t.r.h && middle > 0.35 && middle < 0.7)) yield `${s.name} sits on a rule: leave at least 20 between them`;
      } else if (t.type === 'box' && s.size < 170 && y > 0 && !inside(r, t.r, 12) && (t.line || !(r.x <= t.r.x && r.y <= t.r.y && r.x + r.w >= t.r.x + t.r.w && r.y + r.h >= t.r.y + t.r.h))) yield `${s.name} runs over the edge of a box, or touches its border: put it well inside or well outside`;
    }
    for (const big of words) {
      if (big.size < s.size * 2 || Math.min(r.x + r.w, big.r.x + big.r.w) - Math.max(r.x, big.r.x) < 4) continue;
      const between = Math.max(r.y - big.r.y - big.r.h, big.r.y - r.y - r.h);
      if (between > -6 && between < 26) yield `${s.name} nearly touches ${big.name}: leave at least 40 between them`;
    }
    if (s.size > 120 || things.some((t) => t.type === 'box' && t.r.w < W * 0.95 && inside(r, t.r))) continue; // words in a box belong to the box
    const lines = [56, W - 56, W / 2, ...seen.filter((o) => o !== s && !o.turn).flatMap((o) => [o.r.x, o.r.x + o.r.w, o.r.x + o.r.w / 2])];
    if (![r.x, r.x + r.w, r.x + r.w / 2].some((mine) => lines.some((l) => Math.abs(l - mine) < 9))) yield `${s.name} lines up with nothing: give it the same left edge, right edge or centre as the other words`;
  }
}

/** Draws the poster at 1080 by 1350 and says what a stranger would find hard to read (faults) and what only a designer would mind (polish). */
export function render({ poster }, photo) {
  const c = canvas(W, H), g = c.getContext('2d');
  const faults = new Set(), seen = [];
  g.fillStyle = poster.paper; g.fillRect(0, 0, W, H);
  for (const [n, l] of poster.layers.entries()) {
    for (let i = 0; i < l.copies; i++) {
      const at = { ...l, x: l.x + l.dx * i, y: l.y + l.dy * i };
      const turned = () => { g.translate(at.x + at.w / 2, at.y + at.h / 2); g.rotate(at.turn * Math.PI / 180); g.translate(-at.x - at.w / 2, -at.y - at.h / 2); };
      g.save();
      if (!l.cut) { if (at.turn) turned(); other(g, at, photo); g.restore(); seen.push({ n, solid: true, type: l.type, line: l.line, turn: at.turn, r: l.type === 'line' ? (at.w >= at.h ? { ...at, h: l.line } : { ...at, w: l.line }) : around(at, at) }); continue; }
      const made = l.type === 'word' ? fitWord(at) : fitText(at), r = at.turn ? around(at, made) : made, name = `"${l.text.replace(/\n/g, ' ').slice(0, 40)}"`;
      const clear = contrast(g, r, l.color);
      if (at.turn) turned();
      g.fillStyle = l.color; made.put(g); g.restore();
      if (clear < (made.size > 70 ? 2.6 : 3.2)) faults.add(`${name} is hard to read against what is behind it: use a colour that contrasts more, or move it`);
      if (made.size < 32) faults.add(`${name} comes out too small to read on a phone: give it a bigger box or fewer words`);
      if (made.tooWide) faults.add(`${name} is wider than its column`);
      const out = r.x < -4 || r.y < -4 || r.x + r.w > W + 4 || r.y + r.h > H + 4;
      if (out && !l.bleed) faults.add(`${name} runs off the page`);
      if (l.bleed) { const inside = Math.max(0, Math.min(W, r.x + r.w) - Math.max(0, r.x)) * Math.max(0, Math.min(H, r.y + r.h) - Math.max(0, r.y)); if (inside < r.w * r.h * 0.8) faults.add(`Too much of ${name} is off the page to read it`); }
      for (const o of seen) {
        if (o.solid || (o.n === n && l.copies > 1 && Math.abs(l.dy) > made.h * 0.7)) continue;
        const ox = Math.min(o.r.x + o.r.w, r.x + r.w) - Math.max(o.r.x, r.x), oy = Math.min(o.r.y + o.r.h, r.y + r.h) - Math.max(o.r.y, r.y);
        if (ox > 6 && oy > 6 && at.turn % 90 === 0 && (o.turn ?? 0) % 90 === 0) faults.add(`${name} runs into ${o.name}`);
      }
      seen.push({ n, r, name, turn: at.turn, size: made.size, bleed: l.bleed });
    }
  }
  // Something solid drawn later on top of words hides them.
  for (const l of photo ? poster.layers.filter((l) => l.type === 'photo') : []) { // a wide strip of a screenshot in a tall frame ends up tiny
    const found = subject(photo, l.crop), edge = Math.min(56, l.w * 0.08);
    if (found && (l.w - edge * 2) / found.w * found.h < (l.h - edge * 2) * 0.45) faults.add(`The screenshot is too small to read: crop it to a narrower part, at most ${Math.max(0.1, l.crop[2] * 0.5).toFixed(2)} wide, that holds only the lines that matter`);
  }
  poster.layers.forEach((l, n) => { if (l.cut || (l.line && l.type !== 'shape') || l.type === 'line' || l.type === 'stripes') return; const b = around(l, l); for (const s of seen) if (!s.solid && s.n < n) { const ox = Math.min(b.x + b.w, s.r.x + s.r.w) - Math.max(b.x, s.r.x), oy = Math.min(b.y + b.h, s.r.y + s.r.h) - Math.max(b.y, s.r.y); if (ox > 0 && oy > 0 && ox * oy > s.r.w * s.r.h * 0.08) faults.add(`${s.name} has a ${l.type} drawn over it: move that off the words or take it out`); } });
  return { canvas: c, faults: [...faults].slice(0, 10), polish: [...new Set(finish(seen))].slice(0, 6) };
}

export function resize(from, width) {
  const c = canvas(width, width * H / W), g = c.getContext('2d');
  g.imageSmoothingQuality = 'high'; g.drawImage(from, 0, 0, c.width, c.height);
  return c;
}
