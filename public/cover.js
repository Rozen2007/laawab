// Covers people's names and pictures in a screenshot. The page finds the pieces exactly, a model only says which of them are people, and the person has the last word.
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });

/** The separate words, pictures and buttons on a screenshot's flat background, as boxes in its own pixels. A real photo has none. */
export function pieces(picture) {
  const scale = Math.min(1, 1400 / picture.width), w = Math.round(picture.width * scale), h = Math.round(picture.height * scale), c = canvas(w, h), g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(picture, 0, 0, w, h);
  const { data } = g.getImageData(0, 0, w, h), count = new Map(), key = (i) => (data[i] >> 4 << 8) | (data[i + 1] >> 4 << 4) | (data[i + 2] >> 4);
  for (let i = 0; i < data.length; i += 4) count.set(key(i), (count.get(key(i)) ?? 0) + 1);
  const flat = [...count].filter(([, n]) => n > w * h * 0.04).map(([k]) => k); // screenshots can have more than one background, such as a side bar
  if (flat.reduce((n, k) => n + count.get(k), 0) < w * h * 0.5) return [];
  const backs = flat.map((k) => [(k >> 8 << 4) + 8, ((k >> 4 & 15) << 4) + 8, ((k & 15) << 4) + 8]), on = new Uint8Array(w * h);
  for (let i = 0, p = 0; i < data.length; i += 4, p++) on[p] = backs.every((b) => Math.abs(data[i] - b[0]) + Math.abs(data[i + 1] - b[1]) + Math.abs(data[i + 2] - b[2]) > 70) ? 1 : 0;
  // Join letters into words and names: pixels close to each other on a row belong together.
  const reach = Math.max(3, Math.round(6 * scale * (picture.width > 1600 ? 2 : 1))), wide = new Uint8Array(on);
  for (let y = 0; y < h; y++) for (let x = 0, last = -99; x < w; x++) if (on[y * w + x]) { if (x - last <= reach) wide.fill(1, y * w + last, y * w + x); last = x; }
  const seen = new Uint8Array(w * h), boxes = [];
  for (let start = 0; start < wide.length; start++) {
    if (!wide[start] || seen[start]) continue;
    let x0 = w, x1 = 0, y0 = h, y1 = 0; const stack = [start]; seen[start] = 1;
    while (stack.length) {
      const p = stack.pop(), x = p % w, y = (p - x) / w;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 2], [0, -2]]) { const nx = x + dx, ny = y + dy, q = ny * w + nx; if (nx >= 0 && ny >= 0 && nx < w && ny < h && wide[q] && !seen[q]) { seen[q] = 1; stack.push(q); } }
    }
    if (x1 - x0 > 5 && (y1 - y0 > 5 || y0 === 0 || y1 === h - 1) && x1 - x0 < w * 0.9 && y1 - y0 < h * 0.8) boxes.push({ x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 });
  }
  return boxes.sort((a, b) => a.y - b.y || a.x - b.x).slice(0, 160).map((b) => ({ x: b.x / scale - 3, y: b.y / scale - 3, w: b.w / scale + 6, h: b.h / scale + 6 }));
}

/** The screenshot with every piece outlined and numbered, for a model to point at. */
export function numbered(picture, boxes) {
  const scale = Math.min(1.5, 1600 / picture.width), c = canvas(picture.width * scale, picture.height * scale), g = c.getContext('2d');
  g.drawImage(picture, 0, 0, c.width, c.height);
  g.font = 'bold 15px Arial, sans-serif'; g.textBaseline = 'middle'; g.lineWidth = 1.5; g.strokeStyle = '#f00';
  boxes.forEach((b, i) => {
    const x = b.x * scale, y = b.y * scale, bh = b.h * scale, label = String(i + 1), tw = g.measureText(label).width + 4;
    g.strokeRect(x, y, b.w * scale, bh);
    const lx = x - tw >= 0 ? x - tw : x;
    g.fillStyle = '#fff'; g.fillRect(lx, y + bh / 2 - 8, tw, 16); g.fillStyle = '#e00'; g.fillText(label, lx + 2, y + bh / 2 + 1);
  });
  return c;
}

/** The picture with some boxes covered by a plain bar, or a plain disc where something was round. What was there is gone, not blurred. */
export function covered(picture, boxes) {
  const c = canvas(picture.width, picture.height), g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(picture, 0, 0);
  for (const b of boxes) {
    const x = Math.max(0, Math.floor(b.x)), y = Math.max(0, Math.floor(b.y)), w = Math.min(c.width - x, Math.ceil(b.w)), h = Math.min(c.height - y, Math.ceil(b.h));
    if (w < 1 || h < 1) continue;
    const [r, gr, bl] = g.getImageData(x, y, 1, 1).data, dark = r * 0.3 + gr * 0.59 + bl * 0.11 < 128, to = dark ? 255 : 0, soft = (v) => Math.round(v + (to - v) * 0.28);
    g.fillStyle = `rgb(${r},${gr},${bl})`; g.fillRect(x, y, w, h);
    g.fillStyle = `rgb(${soft(r)},${soft(gr)},${soft(bl)})`; g.beginPath();
    const square = w / h > 0.7 && w / h < 1.4; g.roundRect(x + 2, y + 2, w - 4, h - 4, square ? w / 2 : Math.min(8, h / 3)); g.fill();
  }
  return c;
}

/** The pieces that the top or bottom edge of the screenshot cuts through. Half a word is no use to a post, and nobody can tell whether it is a name, so these are covered too. */
export const cutOff = (picture, boxes) => boxes.flatMap((b, i) => b.y < 0 || b.y + b.h > picture.height ? [i] : []);

/** A name that fell apart into pieces, such as Asha_07, is covered whole: pieces that nearly touch a marked one go with it. */
export function whole(marks, boxes) {
  const all = new Set(marks);
  for (const m of all) boxes.forEach((b, i) => { const a = boxes[m], gap = b.x - (a.x + a.w); if (!all.has(i) && gap > -8 && gap < Math.min(a.h, b.h) * 0.55 && a.w / a.h > 1.4 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > Math.min(a.h, b.h) * 0.6) all.add(i); });
  return [...all];
}
