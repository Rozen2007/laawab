// Stands in for api.sarvam.ai in tests only, with fixed answers.
import http from 'node:http';
export const seen = [];
export const heard = { text: '' }; // what speech to text answers, if not the usual
export const drafts = { x: 'One missing bracket cost me three hours. #winning @someone', linkedin: 'I lost three hours to one bracket, and I looked everywhere else first.\n\n\n\nIt works now. #blessed' };
export const poster = `Here you go:
\`\`\`json
{"paper": "#ffcb05", "layers": [
  {"type": "word", "text": "108 bells", "x": 56, "y": 56, "w": 968, "h": 300, "font": "Anybody", "weight": 950, "wide": 400, "color": "url(https://evil.example)", "onclick": "steal()"},
  {"type": "script", "text": "steal()"},
  {"type": "shape", "d": "M0 0L9 9\\"/><script>", "x": 0, "y": 0, "w": 10, "h": 10},
  {"type": "photo", "x": 0, "y": 0, "w": 1080, "h": 500, "src": "https://evil.example/x.png"},
  {"type": "text", "text": "At 3 am, one bracket.", "x": 56, "y": 1200, "w": 900, "size": 12, "font": "Comic Sans MS"},
]}
\`\`\``;
const idea = (n, kind) => `**LINE:** Line ${n}\nSMALL: I looked for one bracket all night.\nFORM: Form ${n}\nLOOK: Blue\nMOMENT: You heard it.\nKIND: ${kind}`;
const LETTERS = [...'ABCDEFGHIJKL'];
const RECAP = '0 | Previously, on Utho. | पिछली बार, Utho में।\n1 | It woke the whole bus. | पूरी बस जाग गई।\n2 | Then it woke me. | फिर मैं जागा।';
const LINES = 'English | spoken | SCREEN\nI looked for a bug all night. | मैं रात भर bug ढूँढता रहा। | BUG\nIt was a bracket. | एक bracket था। | a bracket\nOne. | बस एक। | the post';
// What the design prompts get back, by a phrase in each prompt.
const SLIDES = 'BIG WORDS | SMALL LINE | LAYOUT\nI looked all night | Everywhere else first. | huge\nThen I saw it | none | small\nOne bracket was missing | It works now. | the post';
const DECK = JSON.stringify({ slides: [
  { paper: '#ffcb05', layers: [{ type: 'word', text: 'I looked all night' }, { type: 'text', text: 'Everywhere else first.', y: 1100 }, { type: 'circle' }] },
  { paper: '#ffcb05', layers: [{ type: 'word', text: 'Then I saw it' }] },
  { paper: '#111111', layers: [{ type: 'word', text: 'One bracket was missing' }, { type: 'box', w: 400, h: 90 }] },
] });
const answers = [
  ['now promises what they will do next', 'LINE: Next I move the alarm into my earphones.\n**BIG:** Will it wake me?'],
  ['Describe how they talk', 'You talk in short lines.\nWords you use: finally'],
  ['You write carousels', SLIDES],
  ['You are the editor of a carousel', SLIDES],
  ['laying out a carousel', DECK],
  ['thin red outlines', '2, 5, 5, 99'],
  ['You write very short films', LINES],
  ['You are the script editor of a very short film', LINES],
  ['You write the "Previously on"', RECAP],
  ['You are the script editor of a recap film', RECAP],
  ['You are the motion designer', '{"scenes": [{"paper": "#ffffff", "layers": [{"type": "word", "text": "bug", "on": "bug", "enter": "explode"}, {"type": "video"}]}, {"paper": "red", "layers": [{"type": "word", "text": "99 bugs", "enter": "slam"}]}]}'],
  ['Ask the one question', '"Who else was awake when the bracket broke?"'],
  ['Already used. Do not suggest', [idea(4, 'a kite caught on a tower'), idea(5, 'a river of buttons'), idea(6, 'a dog asleep on cables')].join('\n\n')],
  ['You are the creative director', [idea(1, 'a tin full of bells'), idea(2, 'one huge tree'), idea(3, 'a washing line of numbers')].join('\n\n')],
  // Only an idea like one in the USED list is close, as with the real judge.
  ['You stop social posts', (asked) => { const [used, fresh] = asked.split('\n\nNEW\n'); return fresh.split('\n').map((row) => `${row[0]} | ${used.includes(row.slice(3).split('.')[0]) ? 'CLOSE' : 'OK'} | `).join('\n'); }],
  ['You check facts', LETTERS.map((l, i) => (i === 1 ? `${l} | FIX | I lost one bracket and looked for it all night.` : `${l} | OK |`)).join('\n')],
  ['You are the hardest editor', LETTERS.map((l, i) => `${l} | ${12 - i} | fine`).join('\n')],
  ['You are a senior graphic designer', poster],
  ['You are the design director', poster],
  ['You check social posts', 'TRUE | one bracket | said so'],
  ['You are the last person', 'CLAIM | FALSE | 108 bells | nobody said it\nDESIGN | OK | all fine\nDESIGN | WRONG | too small\n**VERDICT** | WEAK | dull'],
];

export const DUB = '4586ec89-5adf-471f-8b7f-64499c067016';
let looks = 0;
/** Content Studio: a job that is halfway at the first look and done at the second. */
function dubbing({ url, headers }) {
  const store = `http://${headers.host}/storage`;
  if (url === '/dubbing/jobs') return JSON.stringify({ data: { job_id: DUB, upload_url: `${store}/in` } });
  if (url.endsWith('/live-status')) return JSON.stringify({ data: ++looks % 2 ? { status: 'in_progress', progress: 40 } : { status: 'completed', progress: 100 } });
  if (url.includes('/export-status')) return JSON.stringify({ data: { exports: [{ target_language: 'ta-IN', export_type: 'audio', status: 'completed', download_url: `${store}/out` }] } });
  return url === '/storage/out' ? 'dubbed' : '{}';
}

export async function startStub(audio) {
  const stub = { audio };
  const server = http.createServer(async (req, res) => {
    if (req.url.startsWith('/fonts/')) return res.writeHead(400).end(); // as Google answers for a font it does not have
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks);
    const body = req.headers['content-type']?.startsWith('application/json') ? JSON.parse(raw) : raw.toString('latin1');
    seen.push({ path: req.url, body, key: req.headers['api-subscription-key'] });
    if (req.url.startsWith('/dubbing') || req.url.startsWith('/storage')) return res.writeHead(200, { 'Content-Type': 'application/json' }).end(dubbing(req));
    const found = answers.find(([mark]) => body.messages?.[0].content.includes?.(mark))?.[1];
    const words = (typeof found === 'function' ? found(body.messages[1].content) : found)
      ?? (body.messages?.[0].content.includes('[LINKEDIN]') ? `[X]\n${drafts.x}\n[LINKEDIN]\n${drafts.linkedin}` : 'no idea');
    const out = req.url === '/speech-to-text' ? { transcript: heard.text || 'Raat teen baje tak bug mila hi nahin, phir dekha bracket band nahin tha.', language_code: 'hi-IN' }
      : req.url === '/voices/clone' ? { audio_b64: stub.audio }
      : req.url === '/text-to-speech' ? { audios: [stub.audio] }
      : req.url === '/translate' ? { translated_text: `[${body.target_language_code}] ${body.input}` }
      : req.url === '/v2/systemone' ? { answers: Object.fromEntries(Object.entries(body.questions).map(([id, q]) => [id, q.type === 'score' ? { type: 'score', score: /Line 1/.test(JSON.stringify(q)) ? 4 : 1 } : { type: 'noul', noul: /everywhere else/i.test(JSON.stringify(q)) ? 0.97 : 0.4 }])) } : { choices: [{ message: { content: words } }] };
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(out));
  });
  await new Promise((r) => server.listen(0, r));
  return Object.assign(stub, { server, url: `http://localhost:${server.address().port}` });
}

/** Stands in for GitHub: one repo with a normal commit, a merge and an empty message. */
export async function startGithub() {
  const commit = (message, parents = 1) => ({ commit: { message, author: { date: '2026-12-25T21:42:00Z' } }, parents: Array(parents).fill({}) });
  const server = http.createServer((req, res) => {
    seen.push({ path: req.url });
    const ok = req.url.startsWith('/repos/asha/demo/');
    res.writeHead(ok ? 200 : 404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(ok ? [commit('fix bracket\n\nlong story'), commit('Merge branch main', 2), commit(''), commit('fix the fix')] : {}));
  });
  await new Promise((r) => server.listen(0, r));
  return { server, url: `http://localhost:${server.address().port}` };
}
