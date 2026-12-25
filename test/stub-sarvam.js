// Stands in for api.sarvam.ai in tests only, with fixed answers.
import http from 'node:http';
export const seen = [];
export const script = { title: 'Teen Baje Ka Bracket', post: 'Raat teen baje ek bracket ne mujhe rulaya.', lines: [
  { who: 'you', say: 'रात के तीन बजे हैं। यह चल क्यों नहीं रहा?', caption: 'Raat ke teen baje hain. Yeh chal kyun nahin raha?' },
  { who: 'bug', say: 'क्योंकि मैं यहाँ रहता हूँ।', caption: 'Kyunki main yahan rehta hoon.' },
  { who: 'key', say: 'पहले मुझे ढूँढो!', caption: 'Pehle mujhe dhoondo!' },
  { who: 'stranger', say: 'hello', caption: 'hello' },
  { who: 'you', say: '  ', caption: '' },
  { who: 'chai', say: 'पहले मुझे पियो।', caption: 'Pehle mujhe piyo.' },
  { who: 'deadline', say: 'मैं आ गया।', caption: 'Main aa gaya.' },
  { who: 'you', say: 'बस एक bracket था।', caption: 'Bas ek bracket tha.' },
] };

export async function startStub(audio) {
  const server = http.createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks);
    const body = req.headers['content-type'].startsWith('application/json') ? JSON.parse(raw) : raw.toString('latin1');
    seen.push({ path: req.url, body });
    const words = body.model === 'gemma4' ? 'Here it is:\n```json\n{"name": "Asha Rao", "handle": "@asha", "track": "post more online"}\n```' : JSON.stringify(script);
    const out = req.url === '/speech-to-text' ? { transcript: 'Raat teen baje tak bug mila hi nahin, phir dekha bracket band nahin tha.', language_code: 'hi-IN' }
      : req.url === '/text-to-speech' ? { audios: [audio] } : { choices: [{ message: { content: words } }] };
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(out));
  });
  await new Promise((r) => server.listen(0, r));
  return { server, url: `http://localhost:${server.address().port}` };
}
