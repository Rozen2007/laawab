// The cast, drawn as SVG on a 200 by 230 sheet. `open` is how wide the mouth is, from 0 to 1.
const INK = '#2a0a10';
const eyes = (x1, x2, y, r = 11, look = 2) => [x1, x2].map((x) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x + look}" cy="${y + 1}" r="${r * 0.5}" fill="${INK}"/>`).join('');
const mouth = (x, y, w, open, lip = INK) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${3 + open * 13}" fill="${lip}"/><ellipse cx="${x}" cy="${y + 2 + open * 6}" rx="${w * 0.55}" ry="${open * 5}" fill="#ff7d7d"/>`;
const line = (d, w = 6, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

export const ACTORS = {
  bug: { name: 'The Bug', colour: '#d3122c', draw: (o) => `
    ${line('M48 120L14 100M44 146L8 150M52 172L20 200M152 120L186 100M156 146L192 150M148 172L180 200', 8)}
    ${line('M78 44Q66 14 44 14M122 44Q134 14 156 14', 6)}<circle cx="42" cy="14" r="8" fill="#ffc21a"/><circle cx="158" cy="14" r="8" fill="#ffc21a"/>
    <ellipse cx="100" cy="148" rx="60" ry="66" fill="#d3122c"/><path d="M100 82A60 66 0 0 1 100 214Q136 150 100 82" fill="#9d0b1f"/>
    ${line('M100 104V214', 5)}<circle cx="70" cy="142" r="11" fill="${INK}"/><circle cx="132" cy="142" r="11" fill="${INK}"/><circle cx="76" cy="182" r="9" fill="${INK}"/><circle cx="126" cy="182" r="9" fill="${INK}"/>
    <path d="M44 88Q46 34 100 34Q154 34 156 88Q150 116 100 116Q50 116 44 88" fill="${INK}"/>${eyes(78, 122, 68, 14, 3)}
    ${line('M60 48L92 57M140 44L110 56', 6, '#ffc21a')}${mouth(102, 95, 17, o, '#ffc21a')}` },
  key: { name: 'The API Key', colour: '#c77700', draw: (o) => `
    <path d="M86 116H116V214H140V196H128V184H144V166H116" fill="#e09a00"/><rect x="86" y="112" width="28" height="112" rx="8" fill="#ffc21a"/><path d="M114 168H146V186H130V196H142V214H114Z" fill="#ffc21a"/>
    <path d="M100 10A57 57 0 1 1 99.9 10Z" fill="#ffc21a"/><path d="M100 10A57 57 0 0 1 100 124Q134 68 100 10" fill="#e09a00"/>
    <path d="M58 30L64 4L82 20L100 -4L118 20L136 4L142 30Z" fill="#ff5f8f"/><circle cx="100" cy="16" r="6" fill="#fff6dc"/>
    ${eyes(78, 122, 62, 12, -2)}${line('M64 50Q78 40 92 51M108 51Q122 40 136 50', 5)}${line('M66 56L57 49M134 56L143 49M70 50L64 41M130 50L136 41', 4)}
    ${mouth(100, 94, 13, o, '#c4122f')}<circle cx="128" cy="88" r="3.5" fill="${INK}"/>
    <path d="M60 132Q100 154 142 130L150 150Q100 176 52 152Z" fill="#ff5f8f"/><path d="M60 142L40 206L66 198L76 152Z" fill="#e0406f"/>` },
  deadline: { name: 'The Deadline', colour: '#0b7a75', draw: (o) => `
    <circle cx="52" cy="34" r="25" fill="#ffc21a"/><circle cx="148" cy="34" r="25" fill="#ffc21a"/>${line('M100 28V10M88 10H112', 8)}
    ${line('M62 186L44 220M138 186L156 220', 12)}<circle cx="100" cy="116" r="88" fill="#0b7a75"/><path d="M100 28A88 88 0 0 1 100 204Q150 116 100 28" fill="#075a56"/><circle cx="100" cy="116" r="70" fill="#fff6dc"/>
    ${[...Array(12)].map((_, i) => `<rect x="97" y="50" width="6" height="${i % 3 ? 8 : 14}" fill="${INK}" transform="rotate(${i * 30} 100 116)"/>`).join('')}
    ${eyes(76, 124, 104, 13, 0)}${line('M56 82L92 94M144 82L108 94', 9)}
    <path d="M100 126Q80 116 58 138Q80 142 100 132Q120 142 142 138Q120 116 100 126" fill="#77716e"/>${mouth(100, 150, 15, o, '#5d1018')}` },
  laptop: { name: 'The Laptop', colour: '#3b4a8c', draw: (o) => `
    <rect x="22" y="30" width="156" height="130" rx="14" fill="#3b4a8c"/><rect x="33" y="41" width="134" height="106" rx="6" fill="#9fe0ff"/><path d="M33 41H167L33 147Z" fill="#c4edff"/>
    <path d="M10 166H190L198 196Q198 206 188 206H12Q2 206 2 196Z" fill="#5a6bb5"/><path d="M36 172H164L168 186H32Z" fill="#2b376e"/><rect x="78" y="191" width="44" height="8" rx="4" fill="#3b4a8c"/>
    ${eyes(74, 126, 86, 13, 0)}<path d="M60 86A14 14 0 0 1 88 86ZM112 86A14 14 0 0 1 140 86Z" fill="#74b9da"/>${line('M62 98Q74 106 86 98M114 98Q126 106 138 98', 4, '#4f86a8')}${line('M58 68L88 62M142 68L112 62', 5)}
    ${mouth(100, 122, 15, o)}<path d="M152 52Q164 70 152 76Q140 70 152 52" fill="#2d7fd6"/><g transform="rotate(-24 44 36)"><rect x="20" y="28" width="50" height="17" rx="8" fill="#f3c79b"/><rect x="37" y="28" width="16" height="17" fill="#e3ab74"/></g>
    ${line('M70 20Q62 10 70 2M100 20Q92 10 100 0M130 20Q122 10 130 2', 5, '#ff8a1f')}` },
  chai: { name: 'The Chai', colour: '#8a4413', draw: (o) => `
    ${line('M74 44Q58 28 74 14Q86 4 76 -6M108 44Q92 28 108 14Q120 4 110 -6M138 46Q126 32 138 20', 7, '#fff6dc')}
    <path d="M42 56H158L142 212Q140 222 130 222H70Q60 222 58 212Z" fill="#f2dfc2"/><path d="M47 80H153L140 206Q139 213 131 213H69Q61 213 60 206Z" fill="#b9641f"/><path d="M112 80H153L140 206Q139 213 131 213H112Q128 146 112 80" fill="#8f4712"/>
    ${line('M66 84L76 210M134 84L124 210', 4, '#d98a45')}<ellipse cx="100" cy="80" rx="53" ry="10" fill="#e0a060"/>
    ${eyes(80, 120, 122, 12, 0)}${line('M66 106Q80 98 92 107M108 107Q120 98 134 106', 5)}<circle cx="100" cy="102" r="5" fill="#c4122f"/><circle cx="66" cy="142" r="8" fill="#ff8a5c" opacity=".7"/><circle cx="134" cy="142" r="8" fill="#ff8a5c" opacity=".7"/>${mouth(100, 152, 15, o, '#5d1018')}` },
};

const STEPS = 4;
const ready = {};

/** Turns one actor into a few still pictures with the mouth at different widths. */
export function dress(id) {
  return ready[id] ??= Promise.all([...Array(STEPS)].map((_, i) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -14 212 244" width="636" height="732">${ACTORS[id].draw(i / (STEPS - 1))}</svg>`;
    const img = new Image();
    img.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    return img.decode().then(() => img);
  }));
}
export const pose = (images, level) => images[Math.min(STEPS - 1, Math.round(level * (STEPS - 1)))];
