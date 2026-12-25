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

export async function startStub(audio) {
  const server = http.createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks);
    const body = req.headers['content-type'].startsWith('application/json') ? JSON.parse(raw) : raw.toString('latin1');
    seen.push({ path: req.url, body });
    const words = body.model === 'gemma4' ? 'Here it is:\n```json\n{"name": "Asha Rao", "handle": "@asha", "track": "post more online"}\n```' : body.messages?.[0].content.includes('[LINKEDIN]') ? `[X]\n${drafts.x}\n[LINKEDIN]\n${drafts.linkedin}\n[PLAN]\n${drafts.plan.map((i) => `- ${i}`).join('\n')}`
      : body.model === 'glm5.3-flash' ? 'TITLE: cut o' : `**TITLE: ${script.title}**\n\n${script.lines.map((l) => `${l.who} | ${l.beat ?? 'normal'} | ${l.caption} | ${l.say}`).join('\n')}`;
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
