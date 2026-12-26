// Turns a drawing from the server into something safe to look at, measure and save.
// The code was written by a model, so it is only ever shown as an image, or measured in a frame that cannot run scripts.
export const W = 1080, H = 1350;

const bytes = (base64) => Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));

/** The drawing with its fonts inside it, as an image. Images cannot run code or load anything. */
export async function show({ svg, fonts }) {
  const faces = fonts.map((f) => `@font-face{font-family:"${f.family}";font-weight:${f.weight};src:url(data:font/woff2;base64,${f.data})}`).join('');
  const file = new Blob([svg.replace(/^(<svg[^>]*>)/, `$1<style>${faces}</style>`)], { type: 'image/svg+xml' });
  const img = new Image();
  img.src = URL.createObjectURL(file);
  await img.decode();
  // Some browsers need a moment before fonts inside an image are ready, so the first drawing is thrown away.
  paint(img, W); await new Promise((r) => { setTimeout(r, 120); });
  return img;
}

export function paint(img, width) {
  const c = document.createElement('canvas');
  c.width = width; c.height = Math.round(width * H / W);
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

/** Finds text that runs off the picture, sits on other text, or is too small for a phone. */
export async function measure({ svg, fonts }) {
  const frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-same-origin'); // lets us measure it, and still runs no scripts
  frame.className = 'measure'; frame.setAttribute('aria-hidden', 'true'); frame.tabIndex = -1;
  const loaded = new Promise((done) => { frame.onload = done; });
  frame.srcdoc = `<!DOCTYPE html><body>${svg}`;
  document.body.append(frame);
  try {
    await loaded;
    const page = frame.contentDocument;
    await Promise.all(fonts.map(async (f) => { const face = new frame.contentWindow.FontFace(f.family, bytes(f.data), { weight: f.weight }); await face.load().then(() => page.fonts.add(face), () => {}); }));
    const box = page.querySelector('svg').getBoundingClientRect(), faults = new Set(), seen = [];
    for (const text of page.querySelectorAll('text')) {
      const words = text.textContent.replace(/\s+/g, ' ').trim(), r = text.getBoundingClientRect(), m = text.getScreenCTM();
      if (!words || !m || r.width < 2) continue;
      const name = `"${words.slice(0, 40)}"`, size = parseFloat(frame.contentWindow.getComputedStyle(text).fontSize) * Math.hypot(m.a, m.b);
      if (r.left < box.left + 10 || r.right > box.right - 10 || r.top < box.top + 4 || r.bottom > box.bottom - 4) faults.add(`${name} runs off the edge of the picture`);
      if (size < 28) faults.add(`${name} is too small to read, only ${Math.round(size)}px`);
      for (const other of seen) {
        const x = Math.min(other.r.right, r.right) - Math.max(other.r.left, r.left), y = Math.min(other.r.bottom, r.bottom) - Math.max(other.r.top, r.top);
        if (x > 8 && y > Math.min(other.size, size) * 0.5) faults.add(`${name} overlaps ${other.name}`);
      }
      seen.push({ r, size, name });
    }
    return [...faults].slice(0, 10);
  } finally { frame.remove(); }
}
