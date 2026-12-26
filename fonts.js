// The typefaces Laawab designs with. A short list of good ones beats the whole of Google Fonts, and every one of them has been seen to work.
// w: weights from lightest to heaviest. wide: narrowest and widest, in percent, for faces that can change their width. script: the Indian script it has besides latin. big: too odd or too heavy for small lines.
export const FACES = {
  'Archivo': { w: [100, 900], wide: [62, 125], is: 'sturdy grotesque, from very condensed to very wide' },
  'Anybody': { w: [100, 900], wide: [50, 150], is: 'squarish and elastic, from needle thin to enormously wide' },
  'Instrument Sans': { w: [400, 700], wide: [75, 100], is: 'crisp modern brand sans' },
  'Familjen Grotesk': { w: [400, 700], is: 'friendly grotesque with odd corners' },
  'Bricolage Grotesque': { w: [200, 800], wide: [75, 100], is: 'quirky, full of character when big' },
  'Schibsted Grotesk': { w: [400, 900], is: 'news-like, direct' },
  'Hanken Grotesk': { w: [100, 900], is: 'neutral, quiet' },
  'Overpass': { w: [100, 900], is: 'road and railway signs' },
  'Barlow Semi Condensed': { w: [400, 500, 600, 700, 800], is: 'number plates, labels, equipment' },
  'Barlow Condensed': { w: [400, 500, 600, 700, 800, 900], is: 'tall industrial labels' },
  'Saira Extra Condensed': { w: [400, 600, 800, 900], big: true, is: 'sports shirts, very tall' },
  'Anton': { w: [400], big: true, is: 'heavy poster headline' },
  'Unbounded': { w: [200, 900], big: true, is: 'round, very wide, playful' },
  'Climate Crisis': { w: [400], big: true, is: 'enormous melting black letters' },
  'Rubik Mono One': { w: [400], big: true, is: 'fat square capitals' },
  'Titan One': { w: [400], big: true, is: 'fat, soft, snack packet' },
  'Chango': { w: [400], big: true, is: 'bouncy, fat, sweet shop' },
  'Shrikhand': { w: [400], big: true, script: 'Gujarati', is: 'fat Indian truck and shop script' },
  'Rozha One': { w: [400], big: true, script: 'Devanagari', is: 'very high contrast display' },
  'Abril Fatface': { w: [400], big: true, is: 'glamorous fat serif' },
  'Gloock': { w: [400], big: true, is: 'dramatic newspaper serif' },
  'Instrument Serif': { w: [400], is: 'elegant condensed serif' },
  'Fraunces': { w: [100, 900], is: 'soft old-style serif, wonky when heavy' },
  'Newsreader': { w: [200, 800], is: 'book and essay serif' },
  'Young Serif': { w: [400], is: 'heavy honest old serif' },
  'Alfa Slab One': { w: [400], big: true, is: 'very heavy slab' },
  'Zilla Slab': { w: [300, 400, 500, 600, 700], is: 'forms and typewritten notices' },
  'Courier Prime': { w: [700], is: 'typewriter, telegram, screenplay' },
  'JetBrains Mono': { w: [100, 800], is: 'code and terminals' },
  'DotGothic16': { w: [400], big: true, is: 'pixel display board' },
  'Doto': { w: [100, 900], big: true, is: 'dot matrix board' },
  'Caveat Brush': { w: [400], big: true, is: 'quick marker pen' },
  // For Indian scripts. Each has latin letters too. The Anek of a script is what we fall back on.
  'Anek Devanagari': { w: [100, 800], wide: [75, 125], script: 'Devanagari', is: 'modern sans, thin to heavy' },
  'Baloo 2': { w: [400, 500, 600, 700, 800], script: 'Devanagari', is: 'fat and friendly' },
  'Mukta': { w: [200, 300, 400, 500, 600, 700, 800], script: 'Devanagari', is: 'clean, signs' },
  'Tiro Devanagari Hindi': { w: [400], script: 'Devanagari', is: 'fine book serif' },
  'Khand': { w: [300, 400, 500, 600, 700], script: 'Devanagari', is: 'tall headline' },
  'Modak': { w: [400], big: true, script: 'Devanagari', is: 'enormously fat, sweet shop' },
  'Yatra One': { w: [400], big: true, script: 'Devanagari', is: 'painted railway and shop signs' },
  'Gajraj One': { w: [400], big: true, script: 'Devanagari', is: 'heavy film poster' },
  'Anek Bangla': { w: [100, 800], wide: [75, 125], script: 'Bengali', is: 'modern sans, thin to heavy' },
  'Baloo Da 2': { w: [400, 500, 600, 700, 800], script: 'Bengali', is: 'fat and friendly' },
  'Tiro Bangla': { w: [400], script: 'Bengali', is: 'fine book serif' },
  'Galada': { w: [400], big: true, script: 'Bengali', is: 'bold brush script' },
  'Anek Gujarati': { w: [100, 800], wide: [75, 125], script: 'Gujarati', is: 'modern sans, thin to heavy' },
  'Baloo Bhai 2': { w: [400, 500, 600, 700, 800], script: 'Gujarati', is: 'fat and friendly' },
  'Rasa': { w: [300, 400, 500, 600, 700], script: 'Gujarati', is: 'text serif' },
  'Mogra': { w: [400], big: true, script: 'Gujarati', is: 'bouncy sign painting' },
  'Anek Gurmukhi': { w: [100, 800], wide: [75, 125], script: 'Gurmukhi', is: 'modern sans, thin to heavy' },
  'Baloo Paaji 2': { w: [400, 500, 600, 700, 800], script: 'Gurmukhi', is: 'fat and friendly' },
  'Tiro Gurmukhi': { w: [400], script: 'Gurmukhi', is: 'fine book serif' },
  'Anek Tamil': { w: [100, 800], wide: [75, 125], script: 'Tamil', is: 'modern sans, thin to heavy' },
  'Baloo Thambi 2': { w: [400, 500, 600, 700, 800], script: 'Tamil', is: 'fat and friendly' },
  'Tiro Tamil': { w: [400], script: 'Tamil', is: 'fine book serif' },
  'Arima': { w: [100, 700], script: 'Tamil', is: 'soft, round ends' },
  'Coiny': { w: [400], big: true, script: 'Tamil', is: 'very fat and round' },
  'Anek Telugu': { w: [100, 800], wide: [75, 125], script: 'Telugu', is: 'modern sans, thin to heavy' },
  'Baloo Tammudu 2': { w: [400, 500, 600, 700, 800], script: 'Telugu', is: 'fat and friendly' },
  'Tiro Telugu': { w: [400], script: 'Telugu', is: 'fine book serif' },
  'Ramabhadra': { w: [400], big: true, script: 'Telugu', is: 'heavy film title' },
  'Ravi Prakash': { w: [400], big: true, script: 'Telugu', is: 'brush lettering' },
  'Anek Kannada': { w: [100, 800], wide: [75, 125], script: 'Kannada', is: 'modern sans, thin to heavy' },
  'Baloo Tamma 2': { w: [400, 500, 600, 700, 800], script: 'Kannada', is: 'fat and friendly' },
  'Tiro Kannada': { w: [400], script: 'Kannada', is: 'fine book serif' },
  'Akaya Kanadaka': { w: [400], big: true, script: 'Kannada', is: 'bold pen lettering' },
  'Anek Malayalam': { w: [100, 800], wide: [75, 125], script: 'Malayalam', is: 'modern sans, thin to heavy' },
  'Baloo Chettan 2': { w: [400, 500, 600, 700, 800], script: 'Malayalam', is: 'fat and friendly' },
  'Manjari': { w: [100, 400, 700], script: 'Malayalam', is: 'smooth, round curves' },
  'Chilanka': { w: [400], script: 'Malayalam', is: 'handwriting' },
  'Anek Odia': { w: [100, 800], wide: [75, 125], script: 'Oriya', is: 'modern sans, thin to heavy' },
  'Baloo Bhaina 2': { w: [400, 500, 600, 700, 800], script: 'Oriya', is: 'fat and friendly' },
  'Noto Serif Oriya': { w: [400, 500, 600, 700], script: 'Oriya', is: 'text serif' },
};
const BROWSER = { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/140 Safari/537.36' }; // Google sends WOFF2 only to browsers it knows
const between = (n, [low, high]) => Math.max(low, Math.min(high, n));

/** The faces made for an Indian script. The first one works at every size and weight. */
export const facesFor = (script) => Object.keys(FACES).filter((f) => FACES[f].script === script).sort((a, b) => b.startsWith('Anek') - a.startsWith('Anek'));

/** The closest cut of a face that really exists. */
export function cut(font, weight, wide) {
  const { w, wide: range } = FACES[font];
  const near = w.length === 2 && w[1] - w[0] > 100 ? Math.round(between(weight, w) / 100) * 100 : w.reduce((a, b) => (Math.abs(b - weight) < Math.abs(a - weight) ? b : a));
  return { font, weight: near, wide: range ? Math.round(between(wide, range)) : 100 };
}
export const cutId = (c) => `${c.font} ${c.weight} ${c.wide}`;

/** Fetches the cuts a poster uses, cut down to its letters. Google sees which letters appear, sorted, and never the words. Also says which did not come. */
export async function fontsFor(used) {
  const wanted = new Map();
  for (const { cut: c, text } of used) wanted.set(cutId(c), { c, letters: (wanted.get(cutId(c))?.letters ?? '') + text });
  const came = await Promise.allSettled([...wanted].map(async ([id, { c, letters }]) => {
    const axes = FACES[c.font].wide ? `:wdth,wght@${c.wide},${c.weight}` : `:wght@${c.weight}`;
    const text = [...new Set(letters.replace(/\s/g, ''))].sort().join('') + ' ';
    const sheet = await fetch(`${process.env.FONTS_BASE_URL || 'https://fonts.googleapis.com'}/css2?family=${encodeURIComponent(c.font)}${axes}&text=${encodeURIComponent(text)}`, { headers: BROWSER, signal: AbortSignal.timeout(8000) });
    const url = sheet.ok && /url\((https:\/\/fonts\.gstatic\.com\/[^)\s]+)\)/.exec(await sheet.text())?.[1];
    if (!url) throw new Error(`No font for ${id}`);
    const file = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!file.ok) throw new Error(`No font file for ${id}`);
    return { id, data: Buffer.from(await file.arrayBuffer()).toString('base64') };
  }));
  return { fonts: came.flatMap((f) => f.value ?? []), missing: [...wanted.values()].filter((_, i) => came[i].status === 'rejected').map(({ c }) => c.font) };
}
