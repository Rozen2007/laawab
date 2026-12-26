// A picture has to carry its own fonts, because an SVG shown as an image cannot load anything.
import { wordsIn } from './designer.js';

const BROWSER = { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/140 Safari/537.36' }; // Google sends WOFF2 only to browsers it knows
const css = async (family, query) => {
  const base = process.env.FONTS_BASE_URL || 'https://fonts.googleapis.com';
  const res = await fetch(`${base}/css2?family=${encodeURIComponent(family)}${query}`, { headers: BROWSER, signal: AbortSignal.timeout(8000) });
  return res.ok ? res.text() : null;
};

/** The fonts a picture names, cut down to the letters it uses. Google sees which letters appear, sorted, and never the words. Also says which fonts do not exist. */
export async function fontsFor(svg) {
  const letters = [...new Set(wordsIn(svg).join('').replace(/&#?\w+;/g, ''))].sort().join('');
  if (!letters) return { fonts: [], missing: [] };
  const families = [...new Set([...svg.matchAll(/font-family="([^"]+)"/g)].map(([, f]) => f.split(',')[0].replace(/&quot;|&apos;|'/g, '').trim()))].filter((f) => /^[A-Za-z0-9 ]{2,40}$/.test(f)).slice(0, 5);
  const weights = [...new Set(['400', ...[...svg.matchAll(/font-weight="(\w+)"/g)].map(([, w]) => (w === 'bold' ? '700' : w)).filter((w) => /^[1-9]00$/.test(w))])].sort().join(';');
  const text = `&text=${encodeURIComponent(letters)}`;
  const found = await Promise.all(families.map(async (family) => {
    const sheet = await css(family, `:wght@${weights}${text}`) ?? await css(family, `:wght@400;700${text}`) ?? await css(family, text);
    return Promise.all([...(sheet ?? '').matchAll(/@font-face\s*{([^}]+)}/g)].map(async ([, rule]) => {
      const url = /url\((https:\/\/fonts\.gstatic\.com\/[^)\s]+)\)/.exec(rule)?.[1];
      if (!url) return null;
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      return res.ok ? { family, weight: /font-weight:\s*([\d ]+)/.exec(rule)?.[1].trim() ?? '400', data: Buffer.from(await res.arrayBuffer()).toString('base64') } : null;
    }));
  }));
  return { fonts: found.flat().filter(Boolean), missing: families.filter((_, i) => !found[i].some(Boolean)) };
}
