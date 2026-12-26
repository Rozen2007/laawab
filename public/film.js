// Plays a film made of a post: flat scenes that move in time with a voice. Every frame depends only on the time, so what you see is what is saved.
import { Camera, cues } from './camera.js';
import { fitText, fitWord, H, loadFonts, other, render, W } from './paint.js';

const LEAD = 0.2, HOLD = 2.4; // seconds before the first word, and on the finished post
const LEAVES = 0.38, MOVE = 0.55; // how long something takes to become its place in the next scene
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

  /** Works out when everything happens. `audio` is one recording of all the lines. `dub` is the same recording in another language, with the same timing, to be heard in its place. */
  async load({ scenes, lines, audio, dub, fonts, photo }, ctx = (this.ctx ??= new AudioContext())) {
    this.stop();
    await loadFonts(fonts);
    const sound = (base64) => ctx.decodeAudioData(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)).buffer), spoken = await sound(audio);
    this.voice = dub ? await sound(dub) : spoken;
    const said = cues(spoken, lines.map((l) => l.say)), shift = LEAD - said[0].from;
    this.from = said[0].from;
    this.photo = photo;
    this.scenes = scenes.map((scene, i) => {
      const { from, to, at: when } = said[i], last = i === scenes.length - 1, talk = from + shift, long = to - from;
      const start = i ? (said[i - 1].to + from) / 2 + shift : 0, end = last ? to + shift + HOLD : (to + said[i + 1].from) / 2 + shift;
      const pieces = lay(scene), before = i ? lay(scenes[i - 1]) : [], words = lines[i].english.toLowerCase();
      const big = pieces.filter((p) => p.made && p.made.size >= 72).sort((a, b) => a.box.y - b.box.y);
      for (const p of pieces) {
        const { l } = p;
        const was = l.id && before.filter((b) => b.l.id === l.id);
        p.was = was?.length ? was[Math.min(p.copy, was.length - 1)] : null;
        const heard = (what, otherwise) => { const n = what ? words.indexOf(what.toLowerCase()) : -1; return n > 0 ? when(n / words.length) + shift - 0.06 : otherwise; };
        p.at = heard(l.on, start);
        p.gone = heard(l.off, Infinity); if (p.gone < p.at + 0.2) p.gone = Infinity;
        p.struck = l.strike ? Math.max(heard(l.strike, talk + long * 0.6), p.at + 0.4) + p.copy * 0.12 : Infinity;
        p.enter = l.enter;
        if (l.copies > 1 && !p.was && !last) { // counting: one at a time, done when the line is
          const end = talk + long * 0.92, first = Math.min(p.at, talk + long * 0.3);
          p.at = first + (end - first) * (p.copy / l.copies);
          if (p.enter === 'type') p.enter = 'rise';
        }
        if (last && !p.was && p.made) { // the post builds itself: its big words with the voice, the rest right after
          const small = p.made.size < 72;
          p.enter = l.turn ? 'cut' : small ? 'type' : 'rise';
          p.at = start + (small ? 0.65 : 0.04 + big.indexOf(p) * Math.min(0.09, 0.5 / big.length));
        }
        if (last && !p.was && l.type === 'line') { p.enter = 'wipe'; p.at = start + 0.5; }
      }
      const share = (a, b) => { // how much of the smaller one lies under the other
        const x = Math.min(a.box.x + a.box.w, b.box.x + b.box.w) - Math.max(a.box.x, b.box.x), y = Math.min(a.box.y + a.box.h, b.box.y + b.box.h) - Math.max(a.box.y, b.box.y);
        return x < 6 || y < 6 ? 0 : x * y / Math.min(a.box.w * a.box.h, b.box.w * b.box.h);
      };
      const upright = pieces.filter((p) => p.made && !p.l.turn).sort((a, b) => a.at - b.at || a.n - b.n);
      // The main word doesn't wait for the end of the line. If words take turns in its place, that goes for the first of them.
      const biggest = pieces.filter((p) => p.made && p.l.copies === 1).sort((a, b) => b.box.w * b.box.h - a.box.w * a.box.h)[0];
      const main = biggest && (upright.find((p) => p !== biggest && p.at <= biggest.at && share(p, biggest) > 0.2) ?? biggest);
      if (main && !last) main.at = i ? Math.min(main.at, talk + long * 0.45) : 0;
      // Of two words in the same place, the first goes when the second comes.
      if (!last) upright.forEach((a, k) => upright.slice(k + 1).forEach((b) => {
        if (share(a, b) < 0.08 || a.gone <= b.at + 0.1) return;
        if (b.at < a.at + 0.3) b.at = a.at + 0.3;
        a.gone = b.at; a.leaves = 'cut';
      }));
      const opening = pieces.filter((p) => p.made).sort((a, b) => a.at - b.at)[0];
      if (!i && opening) opening.at = 0;
      // The cut comes when this scene's first word does, so the page is never empty while somebody talks.
      const lead = pieces.filter((p) => p.made).sort((a, b) => a.at - b.at)[0];
      const cut = i && lead && !pieces.some((p) => p.made && p.was) ? Math.max(start, Math.min(lead.at, start + 1.1)) : start;
      if (lead) lead.at = Math.min(lead.at, cut);
      for (const p of pieces) {
        p.at = Math.max(p.at, cut);
        const typing = p.l.type === 'word' ? [...p.l.text].length * 0.05 : (p.l.text ?? '').split(/\s+/).length * 0.17;
        p.takes = p.enter === 'type' ? Math.max(0.2, Math.min(typing, last ? 1.1 : long)) : TAKES[p.enter];
        if (!i && p.at === 0) p.at = -1; // the first frame is what people see before they press play
      }
      return { cut, ...scene, start, end, talk, long, pieces };
    });
    this.length = this.scenes.at(-1).end;
    this.draw(0);
  }

  /** Stretches in which nothing new happens, for whoever lays out the scenes. */
  still() {
    return this.scenes.slice(0, -1).flatMap((s, i) => {
      const events = s.pieces.flatMap((p) => [Math.max(0, p.at) + (p.takes < 1 ? 0 : p.takes), p.gone, p.struck]).filter((t) => t > s.cut + 0.3 && t < s.end), times = [s.cut, ...events.sort((a, b) => a - b), s.end];
      const gaps = times.slice(1).map((t, k) => t - times[k]), most = Math.max(...gaps);
      return most > 2 ? [`Scene ${i + 1}: nothing moves for ${most.toFixed(1)} seconds. Let more happen, each on its own word: a word that arrives, goes, is struck out or is counted`] : [];
    });
  }

  draw(t) {
    const { g } = this, scene = this.scenes.findLast((s) => t >= s.cut) ?? this.scenes[0];
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = scene.paper; g.fillRect(0, 0, W, H);
    // A slow push in on one scene and back on the next, so that the page is never frozen. The finished post stands still.
    const n = this.scenes.indexOf(scene), left = this.scenes.length - 1 - n, near = left > 0 ? (t - scene.cut) / (this.scenes[n + 1].cut - scene.cut) : 0, s = left > 0 ? 1 + 0.045 * (left % 2 ? 1 - near : near) : 1;
    g.translate(W / 2, H / 2); g.scale(s, s); g.translate(-W / 2, -H / 2);
    for (const p of scene.pieces) if ((t >= p.at - 1e-6 || p.was) && t < p.gone + ((p.leaves ?? p.l.leave) === 'cut' ? 0 : LEAVES)) { g.save(); this.piece(p, t, scene); g.restore(); }
  }

  piece({ l, made, box, was, enter, at, takes, gone, struck }, t, scene) {
    const { g } = this, turn = (deg) => { if (!deg) return; const cx = l.x + l.w / 2, cy = l.y + l.h / 2; g.translate(cx, cy); g.rotate(deg * Math.PI / 180); g.translate(-cx, -cy); };
    const put = (part) => {
      if (!made) return this.solid(l, t, scene);
      g.fillStyle = l.color; made.put(g, part);
      if (t > struck) { const thick = Math.max(6, Math.min(34, made.size * 0.11)); g.fillRect(box.x - thick, box.y + box.h * 0.54 - thick / 2, (box.w + thick * 2) * ease((t - struck) / 0.28), thick); }
    };
    if (t > gone) { // out by the nearest edge, or over and down
      const p = ((t - gone) / LEAVES) ** 2, side = box.x + box.w / 2 < W / 2 ? -1 : 1;
      if (l.leave === 'slide') g.translate(side * (side < 0 ? box.x + box.w + 20 : W - box.x + 20) * p, 0);
      else { g.translate(box.x, box.y + box.h + H * p); g.rotate(0.9 * p); g.translate(-box.x, -(box.y + box.h)); }
    }
    if (was && t < scene.cut + MOVE) {
      const p = swing((t - scene.cut) / MOVE), from = was.box;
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
    const voice = ctx.createBufferSource(), nodes = [voice];
    voice.buffer = this.voice; voice.connect(out); voice.start(zero + LEAD, this.from);
    const note = (at, from, to, long, loud) => {
      const o = ctx.createOscillator(), v = ctx.createGain(); o.connect(v); v.connect(out);
      o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + long);
      v.gain.setValueAtTime(0.0001, at); v.gain.linearRampToValueAtTime(loud, at + 0.004); v.gain.exponentialRampToValueAtTime(0.0001, at + long);
      o.start(at); o.stop(at + long + 0.02); nodes.push(o);
    };
    for (const s of this.scenes) for (const p of s.pieces) {
      if (p.was || p.at < 0) continue;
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

const light = (hex) => { const [r, g, b] = parts(hex).map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return r * 0.2126 + g * 0.7152 + b * 0.0722; };
const apart = (a, b) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);
/** The last resort when a scene is still wrong after it was corrected: words nobody can read get another of its colours, and of two words on top of each other the smaller one goes. */
export function mend(scenes) {
  const post = scenes.at(-1), colours = [...new Set([post.paper, ...post.layers.map((l) => l.color), '#111111', '#ffffff'])];
  return scenes.map((given) => {
    if (given === post) return post;
    let s = given;
    s = { ...s, layers: s.layers.filter((l) => !l.cut || l.text.length < 25 || !post.layers.some((o) => o.text === l.text)) }; // the post's small print waits for the end
    if (!s.layers.length) return given;
    const pieces = lay(s), solid = pieces.filter((p) => !p.made && p.l.type !== 'line'), out = new Set();
    const hits = (a, b) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 6 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 6;
    const words = pieces.filter((p) => p.made && !p.l.turn).sort((a, b) => b.box.w * b.box.h - a.box.w * a.box.h);
    words.forEach((a, i) => words.slice(i + 1).forEach((b) => { if (a.n !== b.n && !a.l.off && !b.l.off && !out.has(a.n) && hits(a.box, b.box)) out.add(b.n); }));
    return { ...s, layers: s.layers.map((l, n) => {
      if (!l.cut || solid.some((p) => hits(p.box, pieces.find((q) => q.n === n).box)) || apart(l.color, s.paper) > 2.4) return l;
      return { ...l, color: [...colours].sort((a, b) => apart(b, s.paper) - apart(a, s.paper))[0] };
    }).filter((_, n) => !out.has(n)) };
  });
}

/** The end of every scene side by side, for a model to look at, and what we can measure ourselves. */
export function board(scenes, photo, { name = 'Scene', done = scenes.length - 1 } = {}) { // done: the finished post, which is not judged again
  const w = 360, h = w * H / W, c = Object.assign(document.createElement('canvas'), { width: scenes.length * (w + 12) + 12, height: h + 24 }), g = c.getContext('2d'), faults = [];
  g.fillStyle = '#808080'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high';
  scenes.forEach((s, i) => {
    const made = render({ poster: { ...s, layers: s.layers.filter((l) => !l.off) } }, photo);
    g.drawImage(made.canvas, 12 + i * (w + 12), 12, w, h);
    if (i !== done) faults.push(...made.faults.map((f) => `${name} ${i + 1}: ${f}`));
  });
  return { canvas: c, faults };
}
