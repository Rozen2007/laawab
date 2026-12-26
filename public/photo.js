// Their picture. People in it are covered before any other step sees it, and what is covered is painted over, not hidden.
import { covered, cutOff, numbered, pieces, whole } from './cover.js';
import { canvas, jpeg } from './paint.js';
import { api, say } from './story.js';

const $ = (id) => document.getElementById(id);
/** The picture they added, with people covered. It stays in the browser at full size, and a small copy goes to the model. */
export let photo = null;
export const withPhoto = () => photo && { photo: photo.small };
export const photoIn = (poster) => Boolean(photo) && poster.layers.some((l) => l.type === 'photo');

let original = null, boxes = [], hidden = [];
function putPhoto() {
  const full = covered(original, hidden), scale = Math.min(1, 1000 / Math.max(full.width, full.height));
  const c = canvas(full.width * scale, full.height * scale), g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(full, 0, 0, c.width, c.height);
  photo = { full, small: jpeg(c), shown: '' };
  const seen = $('photoSeen'); seen.width = full.width; seen.height = full.height; seen.getContext('2d').drawImage(full, 0, 0);
}
async function addPhoto() {
  const file = $('photo').files[0];
  photo = original = null; hidden = []; boxes = []; $('photoRow').hidden = true; say('photoStatus', '');
  if (!file) return;
  let picture;
  try {
    const raw = await createImageBitmap(file), scale = Math.min(1, 2800 / Math.max(raw.width, raw.height));
    picture = canvas(raw.width * scale, raw.height * scale);
    const g = picture.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, picture.width, picture.height); g.imageSmoothingQuality = 'high'; g.drawImage(raw, 0, 0, picture.width, picture.height);
  } catch { say('photoStatus', 'I couldn’t open that picture. Try a PNG or JPG.', true); return; }
  say('photoStatus', 'Looking for names and faces to cover');
  const found = pieces(picture);
  let marks = null;
  if (found.length) marks = await api('names', { picture: jpeg(numbered(picture, found)), count: found.length }).then((r) => r.marks, () => null);
  if (file !== $('photo').files[0]) return; // they chose another one meanwhile
  original = picture; boxes = found; hidden = marks?.length ? [...new Set([...whole(marks.map((m) => m - 1), found), ...cutOff(picture, found)])].map((i) => found[i]) : [];
  putPhoto(); $('photoRow').hidden = false;
  say('photoStatus', hidden.length ? 'I covered the names and pictures of people. Tap a bar to uncover it, such as your own name. Drag over anything else you want covered.'
    : marks ? 'I found no names in it. Drag over anything you want covered.' : 'I couldn’t check this one for people. Drag over any names or faces you want covered.', !marks);
}
$('photo').onchange = () => addPhoto().catch((err) => say('photoStatus', err.message, true));
$('photoGone').onclick = () => { photo = original = null; $('photo').value = ''; $('photoRow').hidden = true; say('photoStatus', ''); };
{
  const seen = $('photoSeen'); let from = null;
  const at = (e) => { const r = seen.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * seen.width, y: (e.clientY - r.top) / r.height * seen.height }; };
  const area = (a, b) => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) });
  const holds = (b, p) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
  seen.onpointerdown = (e) => { from = at(e); seen.setPointerCapture(e.pointerId); };
  seen.onpointermove = (e) => { if (!from) return; const { x, y, w, h } = area(from, at(e)), g = seen.getContext('2d'); g.drawImage(photo.full, 0, 0); g.strokeStyle = '#c8160c'; g.lineWidth = seen.width / 250; g.strokeRect(x, y, w, h); };
  seen.onpointercancel = () => { from = null; putPhoto(); };
  seen.onpointerup = (e) => {
    if (!from) return;
    const to = at(e), drawn = area(from, to), small = seen.width / 60, point = from; from = null;
    if (drawn.w > small && drawn.h > small / 3) hidden.push(drawn);
    else { // a tap uncovers a bar, or covers the piece under it
      const old = hidden.findLastIndex((b) => holds(b, point)), piece = boxes.find((b) => holds(b, point));
      if (old >= 0) hidden.splice(old, 1); else if (piece) hidden.push(piece);
    }
    putPhoto();
  };
}
