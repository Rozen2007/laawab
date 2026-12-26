// Plays a film made of a post: flat scenes that move in time with a voice. Every frame depends only on the time, so what you see is what is saved.
import { Camera, spoken } from './camera.js';
import { fitText, fitWord, H, loadFonts, other, render, W } from './paint.js';

const LEAD = 0.2, GAP = 0.26, HOLD = 2.4; // seconds before the first word, between lines, and on the finished post
const MOVE = 0.55; // how long something takes to become its place in the next scene
const TAKES = { cut: 0.001, rise: 0.42, slam: 0.16, wipe: 0.45, slide: 0.4, grow: 0.4 };
const ease = (p) => 1 - (1 - Math.max(0, Math.min(1, p))) ** 4;
const swing = (p) => { const x = Math.max(0, Math.min(1, p)); return x < 0.5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2; };
const between = (a, b, p) => a + (b - a) * p;
const parts = (hex) => (hex.length === 4 ? [...hex.slice(1)].map((c) => parseInt(c + c, 16)) : [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
const blend = (a, b, p) => { const from = parts(a), to = parts(b); return `rgb(${from.map((v, i) => Math.round(between(v, to[i], p)))})`; };
const isRound = (l) => l.type === 'box' || l.type === 'circle';
const asBox = (l) => ({ ...l, type: 'box', round: l.type === 'circle' ? Math.min(l.w, l.h) / 2 : l.round });

/** Every copy of every layer, with its place on the page. */
const lay = (scene) => scene.layers.flatMap((l, n) => Array.from({ length: l.copies }, (_, copy) => {
  const at = { ...l, x: l.x + l.dx * copy, y: l.y + l.dy * copy }, made = l.cut ? (l.type === 'word' ? fitWord(at) : fitText(at)) : null;
  const box = made ? { x: made.x, y: made.y, w: made.w, h: made.h } : l.type === 'line' ? (l.w >= l.h ? { x: at.x, y: at.y, w: l.w, h: l.line } : { x: at.x, y: at.y, w: l.line, h: l.h }) : { x: at.x, y: at.y, w: l.w, h: l.h };
  return { l: at, n, copy, made, box };
}));

export class Film {
  constructor(canvas) { canvas.width = W; canvas.height = H; this.canvas = canvas; this.g = canvas.getContext('2d'); }

  /** Works out when everything happens. `audio` holds one clip for each line. */
  async load({ scenes, lines, audio, fonts, photo }, ctx = (this.ctx ??= new AudioContext())) {
    this.stop();
    await loadFonts(fonts);
    const clips = await Promise.all(audio.map((a) => ctx.decodeAudioData(Uint8Array.from(atob(a), (c) => c.charCodeAt(0)).buffer)));
    let at = 0;
    this.photo = photo;
    this.scenes = scenes.map((scene, i) => {
      const { from, to } = spoken(clips[i]), long = to - from, start = at, talk = start + (i ? GAP / 2 : LEAD), last = i === scenes.length - 1;
      at = talk + long + (last ? HOLD : GAP / 2);
      const pieces = lay(scene), before = i ? lay(scenes[i - 1]) : [], words = lines[i].english.toLowerCase();
      const biggest = pieces.filter((p) => p.made).sort((a, b) => b.box.w * b.box.h - a.box.w * a.box.h)[0];
      for (const p of pieces) {
        const { l } = p;
        const was = l.id && before.filter((b) => b.l.id === l.id);
        p.was = was?.length ? was[Math.min(p.copy, was.length - 1)] : null;
        const heard = l.on ? words.indexOf(l.on.toLowerCase()) : -1;
        p.at = heard > 0 ? talk + long * (heard / words.length) - 0.06 : start;
        p.enter = l.enter;
        if (l.copies > 1 && !p.was && !last) { const end = talk + long * 0.92, first = Math.max(p.at, start); p.at = first + (end - first) * (p.copy / l.copies); }
        if (last && !p.was && p.made) { // the post builds itself: its big words with the voice, the rest right after
          p.enter = l.turn || l.type === 'text' ? 'type' : 'rise';
          p.at = p === biggest || p.n === biggest?.n ? start + 0.05 + p.copy * 0.09 : start + 0.45 + long * 0.35;
        }
        p.takes = p.enter === 'type' ? Math.max(0.35, last ? 0.8 : (talk + long) * 0.96 - p.at) : TAKES[p.enter];
        if (i === 0 && p.at === start && p.enter !== 'type') p.takes = 0.001; // the first frame is what people see before they press play
      }
      return { ...scene, start, end: at, talk, clip: clips[i], from, long, pieces };
    });
    this.length = at;
    this.draw(0);
  }

  draw(t) {
    const { g } = this, scene = this.scenes.findLast((s) => t >= s.start) ?? this.scenes[0];
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = scene.paper; g.fillRect(0, 0, W, H);
    for (const p of scene.pieces) if (t >= p.at - 1e-6 || p.was) { g.save(); this.piece(p, t, scene); g.restore(); }
  }

  piece({ l, made, box, was, enter, at, takes }, t, scene) {
    const { g } = this, turn = (deg) => { if (!deg) return; const cx = l.x + l.w / 2, cy = l.y + l.h / 2; g.translate(cx, cy); g.rotate(deg * Math.PI / 180); g.translate(-cx, -cy); };
    const put = (part) => { if (made) { g.fillStyle = l.color; made.put(g, part); } else this.solid(l, t, scene); };
    if (was && t < scene.start + MOVE) {
      const p = swing((t - scene.start) / MOVE), from = was.box;
      if (!made && !was.made && isRound(l) && isRound(was.l) && Boolean(l.line) === Boolean(was.l.line)) { // a shape becomes another shape
        const a = asBox(was.l), b = asBox(l), now = { ...b };
        for (const k of ['x', 'y', 'w', 'h', 'round', 'line']) now[k] = between(a[k], b[k], p);
        now.color = blend(a.color, b.color, p); turn(between(was.l.turn, l.turn, p));
        return this.solid(now, t, scene);
      }
      const mid = { x: between(from.x + from.w / 2, box.x + box.w / 2, p), y: between(from.y + from.h / 2, box.y + box.h / 2, p) };
      const same = l.type === was.l.type && (!made || l.text === was.l.text), sx = same ? between(from.w / box.w, 1, p) : between(Math.min(from.w / box.w, from.h / box.h), 1, p), sy = same ? between(from.h / box.h, 1, p) : sx;
      g.translate(mid.x, mid.y); g.scale(sx, sy); g.translate(-(box.x + box.w / 2), -(box.y + box.h / 2));
      turn(between(was.l.turn, l.turn, p));
      if (!made) return put();
      g.fillStyle = blend(was.l.color, l.color, p); return made.put(g);
    }
    turn(l.turn);
    const p = was ? 1 : (t - at) / takes, e = ease(p);
    if (p >= 1) return put();
    const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
    if (enter === 'type') return made ? put(Math.max(0.001, p)) : put();
    if (enter === 'rise') { const pad = box.h * 0.12; g.beginPath(); g.rect(box.x - 40, box.y - pad, box.w + 80, box.h + pad * 2); g.clip(); g.translate(0, (box.h + pad * 2) * (1 - e)); }
    if (enter === 'wipe') { g.beginPath(); g.rect(box.x - 6, box.y - 60, (box.w + 12) * e, box.h + 120); g.clip(); }
    if (enter === 'slam') { const s = between(1.5, 1, e); g.globalAlpha = Math.min(1, p * 3); g.translate(cx, cy); g.scale(s, s); g.translate(-cx, -cy); }
    if (enter === 'slide') {
      const ways = [[-(box.x + box.w), 0], [W - box.x, 0], [0, -(box.y + box.h)], [0, H - box.y]], [dx, dy] = ways.sort((a, b) => Math.hypot(...a) - Math.hypot(...b))[0];
      g.translate(dx * (1 - e), dy * (1 - e));
    }
    if (enter === 'grow') {
      const wide = box.w > box.h * 3, tall = box.h > box.w * 3, x = wide ? box.x : cx, y = tall ? box.y + box.h : cy;
      g.translate(x, y); g.scale(tall ? 1 : Math.max(0.001, e), wide ? 1 : Math.max(0.001, e)); g.translate(-x, -y);
    }
    put();
  }

  /** Shapes and the real picture. The picture comes slowly closer, except on the finished post. */
  solid(l, t, scene) {
    const { g } = this;
    if (l.type === 'photo' && scene !== this.scenes.at(-1)) {
      const s = 1 + 0.05 * (t - scene.start) / (scene.end - scene.start), cx = l.x + l.w / 2, cy = l.y + l.h / 2;
      g.beginPath(); g.rect(l.x, l.y, l.w, l.h); g.clip(); g.translate(cx, cy); g.scale(s, s); g.translate(-cx, -cy);
    }
    other(g, l, this.photo);
  }

  /** The voice, a soft thud where big words land, and a tick for everything that is counted. */
  sounds(ctx, out, zero = 0) {
    const nodes = this.scenes.map((s) => { const n = ctx.createBufferSource(); n.buffer = s.clip; n.connect(out); n.start(zero + s.talk, s.from, s.long); return n; });
    const note = (at, from, to, long, loud) => {
      const o = ctx.createOscillator(), v = ctx.createGain(); o.connect(v); v.connect(out);
      o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + long);
      v.gain.setValueAtTime(0.0001, at); v.gain.linearRampToValueAtTime(loud, at + 0.004); v.gain.exponentialRampToValueAtTime(0.0001, at + long);
      o.start(at); o.stop(at + long + 0.02); nodes.push(o);
    };
    for (const s of this.scenes) for (const p of s.pieces) {
      if (p.was || p.at <= s.start) continue;
      if (p.enter === 'slam' && p.copy === 0) note(zero + p.at + 0.06, 120, 42, 0.22, 0.32);
      else if (p.l.copies > 1 && s !== this.scenes.at(-1)) note(zero + p.at, 1500, 900, 0.035, 0.07);
    }
    return nodes;
  }

  /** Plays it. With `film`, resolves to a video file of exactly what was shown, or to nothing if it was stopped. */
  async play({ film = false } = {}) {
    this.stop();
    const { ctx } = this;
    await ctx.resume();
    const out = film ? ctx.createMediaStreamDestination() : ctx.destination, camera = film ? new Camera(this.canvas, out.stream, 8_000_000) : null;
    this.draw(0); camera?.start();
    const zero = ctx.currentTime + 0.1, nodes = this.sounds(ctx, out, zero);
    const ended = await new Promise((done) => {
      let live = true;
      this.halt = () => { live = false; done(false); };
      const frame = () => {
        if (!live) return;
        const t = Math.max(0, ctx.currentTime - zero);
        this.draw(Math.min(t, this.length));
        if (t >= this.length) done(true); else requestAnimationFrame(frame);
      };
      frame();
    });
    this.halt = null;
    nodes.forEach((n) => { try { n.stop(); } catch { /* it had already ended */ } });
    if (!camera) return null;
    const video = await camera.stop();
    return ended ? video : null;
  }

  stop() { this.halt?.(); }
}

/** The end of every scene side by side, for a model to look at, and what we can measure ourselves. */
export function board(scenes, photo) {
  const w = 360, h = w * H / W, c = Object.assign(document.createElement('canvas'), { width: scenes.length * (w + 12) + 12, height: h + 24 }), g = c.getContext('2d'), faults = [];
  g.fillStyle = '#808080'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high';
  scenes.forEach((s, i) => {
    const made = render({ poster: s }, photo);
    g.drawImage(made.canvas, 12 + i * (w + 12), 12, w, h);
    if (i < scenes.length - 1) faults.push(...made.faults.map((f) => `Scene ${i + 1}: ${f}`));
  });
  return { canvas: c, faults };
}
