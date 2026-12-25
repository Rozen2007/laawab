// Draws a show on one canvas, plays its voices, and can film itself. Every frame depends only on the time.
import { ACTORS, dress, pose } from './actors.js';
import { opening, punchline } from './drums.js';

export const W = 1080, H = 1350;
const INTRO = 1.25, OUTRO = 2.8;
// Silence before a line, in seconds. Cutting in starts just before the last voice ends.
const BEAT = { normal: 0.2, cut_in: -0.12, pause: 0.95 };
const RED = '#b3172b', DEEP = '#7d0d20', SUN = '#ffc21a', INK = '#2a0a10', PAPER = '#fff6dc', TEAL = '#0b7a75';
const FONT = '"Baloo 2", "Nirmala UI", system-ui, sans-serif';
const ease = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };

/** The backdrop never changes, so it is painted once. */
function backdrop() {
  const c = new OffscreenCanvas(W, H), g = c.getContext('2d');
  g.fillStyle = TEAL; g.fillRect(0, 0, W, H);
  for (let y = 0; y < 10; y++) for (let x = 0; x < 9; x++) {
    const px = x * 140 + (y % 2 ? 70 : 0), py = 90 + y * 105;
    g.fillStyle = '#0f918b';
    for (let a = 0; a < 6; a++) { g.save(); g.translate(px, py); g.rotate(a * Math.PI / 3); g.beginPath(); g.ellipse(0, -22, 7, 11, 0, 0, 7); g.fill(); g.restore(); }
    g.fillStyle = SUN; g.beginPath(); g.arc(px, py, 13, 0, 7); g.fill();
  }
  g.fillStyle = '#5b2a12'; g.fillRect(0, 930, W, 420); // boards
  g.fillStyle = '#713718'; for (let x = 0; x < 9; x++) g.fillRect(x * 124, 930, 118, 420);
  for (const [side, x] of [[1, 0], [-1, W]]) { // side curtains
    for (let i = 0; i < 3; i++) {
      g.fillStyle = i % 2 ? DEEP : RED; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + side * (112 - i * 34), 0);
      g.quadraticCurveTo(x + side * (150 - i * 40), 520, x + side * (70 - i * 22), 1010); g.lineTo(x, 1010); g.fill();
    }
  }
  for (let i = 0; i < 9; i++) { // scalloped top
    g.fillStyle = i % 2 ? DEEP : RED; g.beginPath(); g.moveTo(i * 120, 0); g.lineTo(i * 120 + 120, 0); g.lineTo(i * 120 + 120, 40); g.arc(i * 120 + 60, 40, 60, 0, Math.PI); g.fill();
    g.fillStyle = SUN; g.beginPath(); g.arc(i * 120 + 60, 100, 11, 0, 7); g.fill();
  }
  return c;
}

/** A plain card for people who have not made one in the Studio. */
export function plainCard(name, track) {
  const c = document.createElement('canvas'); c.width = 600; c.height = 600;
  const g = c.getContext('2d');
  g.fillStyle = PAPER; g.fillRect(0, 0, 600, 600);
  g.fillStyle = RED; g.fillRect(0, 0, 600, 170);
  g.textAlign = 'center'; g.fillStyle = SUN; fit(g, 'LAAWAB', 520, 92, 800); g.fillText('LAAWAB', 300, 118);
  g.fillStyle = INK; const who = name || 'Your name'; fit(g, who, 520, 92, 800); g.fillText(who, 300, 340);
  g.fillStyle = TEAL; const what = track || 'Year-End Hackathon'; fit(g, what, 520, 46, 700); g.fillText(what, 300, 430);
  g.fillStyle = SUN; for (let i = 0; i < 11; i++) { g.beginPath(); g.arc(50 + i * 50, 540, 14, 0, 7); g.fill(); }
  return c;
}

function fit(g, text, width, size, weight) {
  do g.font = `${weight} ${size}px ${FONT}`; while (g.measureText(text).width > width && (size -= 2) > 14);
  return size;
}

function wrap(g, text, width) {
  const rows = [''];
  for (const word of text.split(' ')) {
    const tried = rows.at(-1) ? `${rows.at(-1)} ${word}` : word;
    if (g.measureText(tried).width > width && rows.at(-1)) rows.push(word); else rows[rows.length - 1] = tried;
  }
  return rows;
}

export class Stage {
  constructor(canvas) {
    canvas.width = W; canvas.height = H;
    this.canvas = canvas; this.g = canvas.getContext('2d'); this.back = backdrop();
    this.card = plainCard(); this.show = null; this.idle = true;
    const tick = (now) => { if (this.idle) this.draw(0, now / 1000); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }

  setCard(picture) { this.card = picture; }

  /** Decodes the voices and works out when every line starts and ends. Lines with no sound get time to be read. */
  async load(show) {
    this.stop();
    this.ctx ??= new AudioContext();
    await document.fonts.load(`700 40px "Baloo 2"`).catch(() => {});
    const cast = [...new Set(show.lines.map((l) => l.who).filter((w) => w !== 'you'))];
    const pictures = Object.fromEntries(await Promise.all(cast.map(async (id) => [id, await dress(id)])));
    let at = INTRO;
    const lines = [];
    for (const l of show.lines) {
      const sound = l.audio ? await this.ctx.decodeAudioData(Uint8Array.from(atob(l.audio), (c) => c.charCodeAt(0)).buffer) : null;
      if (lines.length) at += BEAT[l.beat] ?? BEAT.normal;
      const { from, to } = sound ? spoken(sound) : {};
      const long = sound ? to - from : 1.1 + l.caption.length * 0.05;
      lines.push({ ...l, sound, from, levels: sound && loudness(sound, from, to), start: at, end: at + long });
      at += long;
    }
    // Drums only play with voices: the silent sample stays silent.
    const drums = lines.some((l) => l.sound) ? [{ sound: opening(this.ctx), start: 0 }, { sound: punchline(this.ctx), start: at + 0.12 }] : [];
    this.show = { ...show, cast, pictures, lines, drums, length: at + 0.6 + OUTRO };
  }

  level(line, t) {
    if (!line || t > line.end) return 0;
    return line.levels ? line.levels[Math.floor((t - line.start) * 30)] ?? 0 : Math.abs(Math.sin(t * 17)) * 0.8;
  }

  draw(t, wall = t) {
    const { g, show } = this;
    g.drawImage(this.back, 0, 0);
    const line = show && !this.idle ? show.lines.findLast((l) => t >= l.start) : null;
    const talking = line && t <= line.end ? line : null;
    const level = this.level(talking, t);
    this.drawCard(wall, talking?.who === 'you' ? level : 0, talking?.who === 'you');
    if (show && !this.idle) {
      // Whoever is talking is drawn last, so nobody stands in front of them.
      [...show.cast.entries()].sort(([, a], [, b]) => (a === talking?.who) - (b === talking?.who)).forEach(([i, id]) => {
        const slot = show.cast.length === 1 ? 0.5 : i / (show.cast.length - 1);
        const first = show.lines.find((l) => l.who === id).start;
        const inn = ease((t - first + 0.45) / 0.45);
        if (inn <= 0) return;
        const on = talking?.who === id, size = on ? 410 + level * 30 : 318;
        const x = 210 + slot * 660, y = 1010 + (1 - inn) * 420;
        g.save(); g.translate(x, y); g.rotate(Math.sin(wall * (on ? 9 : 2) + i) * (on ? 0.05 : 0.015));
        g.fillStyle = '#0005'; g.beginPath(); g.ellipse(0, 4, size * 0.4, 16, 0, 0, 7); g.fill();
        g.drawImage(pose(show.pictures[id], on ? level : 0), -size / 2, -size * 1.15, size, size * 1.15); g.restore();
      });
      if (line && t < show.length - OUTRO) this.drawCaption(line);
      this.drawCurtain(t);
    } else this.drawHint();
  }

  drawCard(wall, level, on) {
    const { g } = this, pic = this.card, s = Math.min(540 / pic.width, 520 / pic.height) * (on ? 1.07 + level * 0.05 : 1);
    const w = pic.width * s, h = pic.height * s;
    g.save(); g.translate(W / 2, 0); g.rotate(Math.sin(wall * (on ? 5 : 1.4)) * (on ? 0.045 : 0.03));
    g.fillStyle = SUN; g.fillRect(-13, 0, 26, 132);
    g.fillStyle = '#0006'; roundRect(g, -w / 2 + 12, 144, w, h, 26);
    g.beginPath(); g.roundRect(-w / 2, 130, w, h, 26); g.save(); g.clip(); g.drawImage(pic, -w / 2, 130, w, h); g.restore();
    g.lineWidth = on ? 14 : 8; g.strokeStyle = on ? SUN : PAPER; g.stroke(); g.restore();
  }

  drawCaption(line) {
    const { g } = this, you = line.who === 'you';
    const who = you ? this.show.name || 'The Builder' : ACTORS[line.who].name;
    let size = 58, rows;
    do { g.font = `700 ${size}px ${FONT}`; rows = wrap(g, line.caption, 910); } while (rows.length > 3 && (size -= 4) > 30);
    g.fillStyle = PAPER; roundRect(g, 45, 1058, 990, 262, 30);
    g.textAlign = 'left'; g.fillStyle = you ? '#a3411a' : ACTORS[line.who].colour; fit(g, who, 900, 36, 800); g.fillText(who, 85, 1112);
    g.fillStyle = INK; g.font = `700 ${size}px ${FONT}`; rows.forEach((r, i) => g.fillText(r, 85, 1180 + i * size * 1.04));
  }

  drawCurtain(t) {
    const { g, show } = this, closing = ease((t - (show.length - OUTRO)) / 0.8), open = ease((t - 0.75) / 0.45) * (1 - closing);
    if (open >= 1) return;
    const half = (W / 2) * (1 - open);
    for (const side of [0, 1]) for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? DEEP : RED; const w = half / 6; g.fillRect(side ? W - (i + 1) * w : i * w, 0, w + 1, H); }
    const shown = 1 - open * 3; if (shown <= 0) return;
    g.globalAlpha = Math.min(1, shown); g.textAlign = 'center'; g.fillStyle = SUN;
    const big = closing > 0 ? show.name || 'A builder' : show.title;
    g.font = `800 120px ${FONT}`; const rows = wrap(g, big, 900); const size = Math.min(...rows.map((r) => fit(g, r, 900, 120, 800)));
    g.font = `800 ${size}px ${FONT}`; rows.forEach((r, i) => g.fillText(r, W / 2, 600 + (i - (rows.length - 1) / 2) * size));
    g.fillStyle = PAPER; const under = closing > 0 ? 'built this at the Sarvam Year-End Hackathon' : `starring ${show.name || 'a builder'}`;
    const drop = 600 + (rows.length / 2) * size + 40; fit(g, under, 880, 50, 700); g.fillText(under, W / 2, drop);
    if (closing > 0) {
      const turn = ease((t - (show.length - 1.35)) / 0.45); // BAWAAL turns round and becomes LAAWAB
      g.save(); g.translate(W / 2, 1190); g.scale(Math.abs(1 - turn * 2), 1);
      g.font = `800 104px ${FONT}`; g.fillStyle = SUN; g.fillText(turn < 0.5 ? 'BAWAAL' : 'LAAWAB', 0, 0); g.restore();
      g.fillStyle = PAPER; g.font = `500 36px ${FONT}`; g.fillText('Voices and script by Sarvam AI', W / 2, 1262);
    }
    g.globalAlpha = 1;
  }

  drawHint() {
    const { g } = this;
    g.fillStyle = PAPER; roundRect(g, 45, 1058, 990, 200, 30);
    g.textAlign = 'center'; g.fillStyle = INK; g.font = `700 50px ${FONT}`; g.fillText('Your card is on stage.', W / 2, 1144);
    g.fillStyle = '#a3411a'; g.fillText('It only needs a story.', W / 2, 1210);
  }

  /** Plays the loaded show. With `film`, resolves to a video file of exactly what was on stage. */
  async play({ film = false, onTime = () => {} } = {}) {
    this.stop();
    await this.ctx.resume();
    const { show, ctx } = this, out = film ? ctx.createMediaStreamDestination() : ctx.destination;
    let filmed = null, recorder = null;
    if (film) {
      const type = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.42E028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m));
      if (!type) throw new Error('This browser cannot save video. Please try Chrome or Safari.');
      const stream = new MediaStream([...this.canvas.captureStream(30).getTracks(), ...out.stream.getTracks()]);
      recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 6_000_000 });
      const parts = [];
      recorder.ondataavailable = (e) => e.data.size && parts.push(e.data);
      filmed = new Promise((done) => { recorder.onstop = () => { const file = new Blob(parts, { type: type.split(';')[0] }); file.postable = type.includes('mp4') && !/vp0?9|av01|opus/.test(recorder.mimeType); done(file); }; });
    }
    this.idle = false; this.draw(0); recorder?.start(1000);
    const zero = ctx.currentTime + 0.1;
    const sources = [...show.lines, ...show.drums].filter((l) => l.sound).map((l) => { const s = ctx.createBufferSource(); s.buffer = l.sound; s.connect(out); s.start(zero + l.start, l.from ?? 0, l.from === undefined ? undefined : l.end - l.start); return s; });
    const ended = await new Promise((done) => {
      let live = true;
      this.halt = () => { live = false; done(false); };
      const frame = () => {
        if (!live) return;
        const t = Math.max(0, ctx.currentTime - zero);
        this.draw(Math.min(t, show.length)); onTime(t / show.length);
        if (t >= show.length) done(true); else requestAnimationFrame(frame);
      };
      frame();
    });
    this.halt = null;
    sources.forEach((s) => s.stop());
    if (recorder) { recorder.stop(); const video = await filmed; return ended ? video : null; }
    return null;
  }

  /** Four pictures that tell the story: the title, the opening, the middle and the punchline. */
  async comic() {
    this.stop();
    const { lines } = this.show, middle = lines.slice(1, -1), turn = middle[Math.floor(middle.length / 2)];
    this.idle = false;
    const pictures = [];
    for (const t of [0, ...[lines[0], turn, lines.at(-1)].map((l) => this.loudest(l))]) {
      this.draw(t);
      pictures.push(await new Promise((done) => { this.canvas.toBlob(done, 'image/jpeg', 0.92); }));
    }
    return pictures;
  }

  /** The moment a line has its mouth widest open, once whoever says it has walked on. */
  loudest(line) {
    if (!line.levels) return (line.start + line.end) / 2;
    const from = Math.min(12, line.levels.length - 1), after = line.levels.slice(from);
    return Math.min(line.end, line.start + (from + after.indexOf(Math.max(...after)) + 0.5) / 30);
  }

  stop() { this.halt?.(); }
  rest() { this.stop(); this.idle = true; }
}

function roundRect(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }

/** Where the voice starts and stops, in seconds. The clips have quiet ends, which would ruin a quick reply. */
function spoken(sound) {
  const data = sound.getChannelData(0), loud = 0.02, margin = 0.06;
  const first = data.findIndex((v) => Math.abs(v) > loud), last = data.findLastIndex((v) => Math.abs(v) > loud);
  if (first < 0) return { from: 0, to: sound.duration };
  return { from: Math.max(0, first / sound.sampleRate - margin), to: Math.min(sound.duration, last / sound.sampleRate + margin) };
}

/** How loud each thirtieth of a second is, from 0 to 1. Mouths follow this. */
function loudness(sound, from, to) {
  const data = sound.getChannelData(0).subarray(Math.floor(from * sound.sampleRate), Math.ceil(to * sound.sampleRate)), step = Math.floor(sound.sampleRate / 30), out = [];
  for (let i = 0; i < data.length; i += step) { let sum = 0; const end = Math.min(data.length, i + step); for (let j = i; j < end; j++) sum += data[j] ** 2; out.push(Math.sqrt(sum / (end - i))); }
  const top = Math.max(0.02, ...out);
  return out.map((v) => Math.min(1, (v / top) * 1.3));
}
