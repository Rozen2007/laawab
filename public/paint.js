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

const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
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
function fitWord(l) {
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
  return { x, y, w, h, size: 200 * sy, put: (g) => { g.save(); g.translate(x - i.left * sx, y - i.top * sy); g.scale(sx, sy); setType(g, l.cut, 200, l.text); g.fillText(l.text, 0, 0); g.restore(); } };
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
function fitText(l) {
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
  return { x: start, y, w: wide, h, size, tooWide: wide > w + 1, put: (g) => {
    setType(g, l.cut, size, l.text);
    rows.forEach((row, i) => { const rw = g.measureText(row).width; g.fillText(row, x + (l.align === 'right' ? w - rw : l.align === 'center' ? (w - rw) / 2 : 0), y + size * l.leading * i + size * (l.leading / 2 + 0.34)); });
  } };
}

function other(g, l, photo) {
  const { x, y, w, h } = l;
  g.fillStyle = g.strokeStyle = l.color; g.lineWidth = l.line || 1; g.lineJoin = g.lineCap = 'round';
  if (l.type === 'box') { g.beginPath(); g.roundRect(x, y, w, h, Math.min(l.round, w / 2, h / 2)); l.line ? g.stroke() : g.fill(); }
  if (l.type === 'circle') { g.beginPath(); g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); l.line ? g.stroke() : g.fill(); }
  if (l.type === 'line') { g.lineCap = 'butt'; if (w >= h) g.fillRect(x, y, w, l.line); else g.fillRect(x, y, l.line, h); }
  if (l.type === 'stripes') { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); if (w >= h || l.thick < w) for (let i = 0; i * l.step < w; i++) g.fillRect(x + i * l.step, y, l.thick, h); g.restore(); }
  if (l.type === 'shape') { g.save(); g.translate(x, y); g.scale(w / 100, h / 100); const p = new Path2D(l.d); if (l.line) { g.restore(); g.save(); const m = new Path2D(); m.addPath(p, new DOMMatrix().translate(x, y).scale(w / 100, h / 100)); g.stroke(m); } else g.fill(p); g.restore(); }
  if (l.type === 'photo' && photo) placePhoto(g, l, photo);
}

/** Finds what is on a flat background, such as the messages in a screenshot. Returns null for a real photo, which has no flat background. */
function subject(photo, [cx, cy, cw, ch]) {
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
  const x0 = cols.findIndex(Boolean), x1 = cols.findLastIndex(Boolean), y0 = rows.findIndex(Boolean), y1 = rows.findLastIndex(Boolean);
  if (x0 < 0 || y0 < 0) return null;
  // The real colour of the background, from a pixel that has it.
  let color = back;
  for (let i = 0; i < data.length; i += 4) if (((data[i] >> 3 << 10) | (data[i + 1] >> 3 << 5) | (data[i + 2] >> 3)) === flat) { color = [data[i], data[i + 1], data[i + 2]]; break; }
  return { x: sx + x0 / w * sw, y: sy + y0 / h * sh, w: (x1 - x0 + 1) / w * sw, h: (y1 - y0 + 1) / h * sh, color: `rgb(${color})`, crop: [sx, sy, sw, sh] };
}

/** Shows the chosen part of a picture as large as its frame allows. It is only ever cropped and enlarged, never stretched or changed. */
function placePhoto(g, l, photo) {
  const { x, y, w, h } = l, found = subject(photo, l.crop);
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

/** Draws the poster at 1080 by 1350 and says what a stranger would find hard to read. */
export function render({ poster }, photo) {
  const c = canvas(W, H), g = c.getContext('2d');
  const faults = new Set(), seen = [];
  g.fillStyle = poster.paper; g.fillRect(0, 0, W, H);
  for (const [n, l] of poster.layers.entries()) {
    for (let i = 0; i < l.copies; i++) {
      const at = { ...l, x: l.x + l.dx * i, y: l.y + l.dy * i };
      const turned = () => { g.translate(at.x + at.w / 2, at.y + at.h / 2); g.rotate(at.turn * Math.PI / 180); g.translate(-at.x - at.w / 2, -at.y - at.h / 2); };
      g.save();
      if (!l.cut) { if (at.turn) turned(); other(g, at, photo); g.restore(); seen.push({ n, solid: true, name: `the ${l.type}`, r: around(at, at), full: at.w * at.h > W * H * 0.2 || l.type === 'stripes' || l.line > 0 }); continue; }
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
      seen.push({ n, r, name, turn: at.turn });
    }
  }
  // Something solid drawn later on top of words hides them.
  poster.layers.forEach((l, n) => { if (l.cut || (l.line && l.type !== 'shape') || l.type === 'line' || l.type === 'stripes') return; const b = around(l, l); for (const s of seen) if (!s.solid && s.n < n) { const ox = Math.min(b.x + b.w, s.r.x + s.r.w) - Math.max(b.x, s.r.x), oy = Math.min(b.y + b.h, s.r.y + s.r.h) - Math.max(b.y, s.r.y); if (ox > 0 && oy > 0 && ox * oy > s.r.w * s.r.h * 0.08) faults.add(`${s.name} has a ${l.type} drawn over it: move that off the words or take it out`); } });
  return { canvas: c, faults: [...faults].slice(0, 10) };
}

export function resize(from, width) {
  const c = canvas(width, width * H / W), g = c.getContext('2d');
  g.imageSmoothingQuality = 'high'; g.drawImage(from, 0, 0, c.width, c.height);
  return c;
}
