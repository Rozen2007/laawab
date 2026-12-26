// Puts pictures in a PDF, one on each page, which is how LinkedIn takes a carousel. The pictures are kept exactly as they are.
export async function pdf(canvases) {
  const parts = [], places = [], write = (s) => parts.push(typeof s === 'string' ? new TextEncoder().encode(s) : s), size = () => parts.reduce((n, p) => n + p.length, 0);
  const object = (n, head, data) => { places[n] = size(); write(`${n} 0 obj\n`); if (data) { write(`<<${head}/Length ${data.length}>>\nstream\n`); write(data); write('\nendstream'); } else write(`<<${head}>>`); write('\nendobj\n'); };
  write('%PDF-1.4\n');
  object(1, '/Type/Catalog/Pages 2 0 R');
  object(2, `/Type/Pages/Count ${canvases.length}/Kids[${canvases.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]`);
  for (const [i, c] of canvases.entries()) {
    const { data } = c.getContext('2d').getImageData(0, 0, c.width, c.height), rgb = new Uint8Array(c.width * c.height * 3), page = 3 + i * 3, w = c.width * 0.75, h = c.height * 0.75;
    for (let from = 0, to = 0; from < data.length; from += 4) { rgb[to++] = data[from]; rgb[to++] = data[from + 1]; rgb[to++] = data[from + 2]; }
    const packed = new Uint8Array(await new Response(new Blob([rgb]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
    object(page, `/Type/Page/Parent 2 0 R/MediaBox[0 0 ${w} ${h}]/Contents ${page + 1} 0 R/Resources<</XObject<</P ${page + 2} 0 R>>>>`);
    object(page + 1, '', new TextEncoder().encode(`${w} 0 0 ${h} 0 0 cm /P Do`));
    object(page + 2, `/Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/FlateDecode`, packed);
  }
  const start = size();
  write(`xref\n0 ${places.length}\n0000000000 65535 f \n${places.slice(1).map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<</Size ${places.length}/Root 1 0 R>>\nstartxref\n${start}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}
