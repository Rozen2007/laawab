// Stands in for api.sarvam.ai in tests only, with fixed answers.
import http from 'node:http';
export const seen = [];
export const drafts = { x: 'One missing bracket cost me three hours. #winning @someone', linkedin: 'I lost three hours to one bracket, and I looked everywhere else first.\n\n\n\nIt works now. #blessed', plan: ['Post the show and say which bracket it was.', 'Show the bug asking for rent.'] };
export const script = { title: 'Teen Baje Ka Bracket', lines: [
  { who: 'you', say: 'रात के तीन बजे हैं। यह चल क्यों नहीं रहा?', caption: 'Raat ke teen baje hain. Yeh chal kyun nahin raha?' },
  { who: 'bug', beat: 'cut_in', say: 'क्योंकि मैं यहाँ रहता हूँ।', caption: 'Kyunki main yahan rehta hoon.' },
  { who: 'key', beat: 'louder', say: 'पहले मुझे ढूँढो!', caption: 'Pehle mujhe dhoondo!' },
  { who: 'stranger', say: 'hello', caption: 'hello' },
  { who: 'you', say: '  ', caption: '' },
  { who: 'chai', say: 'पहले मुझे पियो।', caption: 'Pehle mujhe piyo.' },
  { who: 'deadline', say: 'मैं आ गया।', caption: 'Main aa gaya.' },
  { who: 'you', beat: 'pause', say: 'बस एक bracket था।', caption: 'Bas ek bracket tha.' },
] };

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
// What the design prompts get back, by a phrase in each prompt.
const answers = [
  ['thin red outlines', '2, 5, 5, 99'],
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

export async function startStub(audio) {
  const server = http.createServer(async (req, res) => {
    if (req.url.startsWith('/fonts/')) return res.writeHead(400).end(); // as Google answers for a font it does not have
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks);
    const body = req.headers['content-type'].startsWith('application/json') ? JSON.parse(raw) : raw.toString('latin1');
    seen.push({ path: req.url, body });
    const found = answers.find(([mark]) => body.messages?.[0].content.includes?.(mark))?.[1];
    const words = (typeof found === 'function' ? found(body.messages[1].content) : found) ?? (body.model === 'gemma4' ? 'Here it is:\n```json\n{"name": "Asha Rao", "handle": "@asha", "track": "post more online"}\n```' : body.messages?.[0].content.includes('[LINKEDIN]') ? `[X]\n${drafts.x}\n[LINKEDIN]\n${drafts.linkedin}\n[PLAN]\n${drafts.plan.map((i) => `- ${i}`).join('\n')}`
      : body.model === 'glm5.3-flash' ? 'TITLE: cut o' : `**TITLE: ${script.title}**\n\n${script.lines.map((l) => `${l.who} | ${l.beat ?? 'normal'} | ${l.caption} | ${l.say}`).join('\n')}`);
    const out = req.url === '/speech-to-text' ? { transcript: 'Raat teen baje tak bug mila hi nahin, phir dekha bracket band nahin tha.', language_code: 'hi-IN' }
      : req.url === '/text-to-speech' ? { audios: [audio] } : { choices: [{ message: { content: words } }] };
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(out));
  });
  await new Promise((r) => server.listen(0, r));
  return { server, url: `http://localhost:${server.address().port}` };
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
