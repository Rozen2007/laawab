import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { poster, script, seen, startGithub, startStub } from './stub-sarvam.js';

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'laawab-'));
process.env.SARVAM_API_KEY = 'test'; process.env.DAILY_SHOW_LIMIT = '3'; process.env.ADMIN_KEY = 'boss';
const { server } = await import('../server.js');
const store = await import('../store.js');
const { tidy } = await import('../writer.js');
const { hue, inventedNumbers, lookOf, looksLike, readIdeas } = await import('../designer.js');
const { cleanPoster, readPoster } = await import('../poster.js');
const { repoOf } = await import('../github.js');
let base, stub, github;
const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200, 1)]);
const card = jpeg.toString('base64');
const post = (p, body, headers = { 'Content-Type': 'application/json' }) => fetch(base + p, { method: 'POST', headers, body: Buffer.isBuffer(body) ? body : JSON.stringify(body) });
const story = { name: 'Asha', track: 'Post More Online', story: 'I hunted a bug until 3 am and it was one missing bracket.', language: 'hi-IN', voice: 'light' };

before(async () => {
  stub = await startStub('bXAz'); process.env.SARVAM_BASE_URL = stub.url; process.env.FONTS_BASE_URL = `${stub.url}/fonts`;
  github = await startGithub(); process.env.GITHUB_BASE_URL = github.url;
  await new Promise((r) => server.listen(0, r)); base = `http://localhost:${server.address().port}`;
});
after(() => { server.close(); stub.server.close(); github.server.close(); });

test('reads a card, even when the model wraps its answer in chatter', async () => {
  assert.deepEqual(await (await post('/api/card', { card })).json(), { name: 'Asha Rao', handle: '@asha', track: 'Post More Online' });
  assert.equal((await post('/api/card', { card: Buffer.alloc(300, 65).toString('base64') })).status, 400);
});

test('keeps three characters at most and drops strangers and empty lines', () => {
  const out = tidy(script);
  assert.deepEqual(out.lines.map((l) => l.who), ['you', 'bug', 'key', 'chai', 'you']);
  assert.deepEqual(out.lines.map((l) => l.beat), ['normal', 'cut_in', 'normal', 'normal', 'pause']);
  assert.throws(() => tidy({ ...script, lines: script.lines.slice(0, 2) }));
});

test('never cuts the punchline, however long the script or late the speaker', () => {
  const say = (who, n) => ({ who, say: `${who} ${n}`, caption: '' });
  const long = tidy({ title: 't', lines: [...Array(14)].map((_, i) => say(i % 2 ? 'bug' : 'you', i)) });
  assert.equal(long.lines.length, 10); assert.equal(long.lines.at(-1).say, 'bug 13');
  const late = tidy({ title: 't', lines: [say('you', 0), say('bug', 1), say('key', 2), say('chai', 3), say('you', 4), say('deadline', 5)] });
  assert.deepEqual(late.lines.map((l) => l.who), ['you', 'bug', 'key', 'you', 'deadline']);
});

test('turns speech into text and refuses anything that is not our recording', async () => {
  const wav = Buffer.alloc(100); wav.write('RIFF', 0); wav.write('WAVE', 8); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(16000, 24); wav.writeUInt16LE(16, 34);
  assert.match((await (await post('/api/hear', wav, { 'Content-Type': 'audio/wav' })).json()).text, /bracket/);
  assert.equal((await post('/api/hear', Buffer.from('nope'), {})).status, 400);
});

test('makes a show, hangs it only with consent, and lets only its owner take it down', async () => {
  assert.equal((await post('/api/show', { ...story, story: 'short' })).status, 400);
  const made = await (await post('/api/show', story)).json();
  assert.equal(made.lines.length, 5); // the stand-in's first model gives a cut-off script, so this came from the second
  assert.equal(made.title, 'Teen Baje Ka Bracket');
  assert.ok(made.lines.every((l) => l.audio === 'bXAz' && !('say' in l)));
  const voices = seen.filter((s) => s.path === '/text-to-speech').map((s) => s.body.speaker);
  assert.deepEqual([...voices].sort(), ['ishita', 'ishita', 'kavitha', 'ritu', 'sunny']);
  assert.deepEqual(await (await fetch(`${base}/api/hall`)).json(), []);
  assert.equal((await post('/api/hall', { id: made.id, card })).status, 400);
  const hung = await (await post('/api/hall', { id: made.id, card, mine: true })).json();
  assert.equal((await post('/api/hall', { id: made.id, card, mine: true })).status, 404);
  const listed = await (await fetch(`${base}/api/hall`)).text();
  assert.match(listed, /Teen Baje/); assert.doesNotMatch(listed, /removeKey|audio/);
  const seenShow = await (await fetch(`${base}/api/hall/${hung.id}`)).text();
  assert.match(seenShow, /bXAz/); assert.doesNotMatch(seenShow, /removeKey|bug until 3 am/);
  assert.deepEqual(Buffer.from(await (await fetch(`${base}/cards/${hung.id}.jpg`)).arrayBuffer()), jpeg);
  await store.load(); // as after a restart
  assert.equal((await post(`/api/hall/${hung.id}/remove`, { key: 'wrong' })).status, 403);
  assert.equal((await post(`/api/hall/${hung.id}/remove`, {})).status, 403);
  assert.equal((await post(`/api/hall/${hung.id}/remove`, { key: hung.removeKey })).status, 200);
  assert.equal((await fetch(`${base}/cards/${hung.id}.jpg`)).status, 404);
  assert.deepEqual(fs.readdirSync(process.env.DATA_DIR), []);
});

test('reads commits from a public repo, and only from GitHub', async () => {
  assert.equal(repoOf('https://github.com/asha/demo.git'), 'asha/demo');
  assert.equal(repoOf('github.com/asha/demo/'), 'asha/demo');
  for (const bad of ['', 'https://evil.com/asha/demo', 'asha/..', 'asha/demo/../../user', 'github.com/asha']) assert.equal(repoOf(bad), null, bad);
  const since = '2026-12-25T00:00:00.000Z';
  const { commits } = await (await post('/api/commits', { repo: 'asha/demo', since })).json();
  assert.deepEqual(commits.map((c) => c.text), ['fix bracket', 'fix the fix']);
  assert.equal((await post('/api/commits', { repo: 'asha/private', since })).status, 404);
  assert.equal((await post('/api/commits', { repo: 'asha/demo', since: 'soon' })).status, 400);
});

test('drafts both posts from commits alone, with our tags and no others', async () => {
  const commits = [{ at: 'Sat, 3:12 am', text: 'fix bracket' }, { at: 'Sat, 3:40 am', text: 'fix the fix' }];
  const out = await (await post('/api/posts', { commits, postLanguage: 'en', days: 2, samples: 'I write short.' })).json();
  assert.equal(out.x, 'One missing bracket cost me three hours.\n\n@SarvamAI @SarvamForDevs #SarvamYearEndHackathon');
  assert.equal(out.linkedin, 'I lost three hours to one bracket, and I looked everywhere else first.\n\nIt works now.\n\n#SarvamAI #SarvamYearEndHackathon #BuildInPublic');
  assert.deepEqual(out.plan, [{ format: 'The show, as a video', idea: 'Post the show and say which bracket it was.' }, { format: 'The comic, as four pictures', idea: 'Show the bug asking for rent.' }]);
  const sent = JSON.parse(seen.findLast((s) => s.body?.messages?.[0].content.includes('[LINKEDIN]')).body.messages[1].content);
  assert.deepEqual([sent.commits, sent.my_old_posts], [commits, 'I write short.']);
  assert.equal((await post('/api/posts', { commits: commits.slice(1), postLanguage: 'en' })).status, 400);
  assert.equal((await post('/api/posts', { commits, postLanguage: 'toString' })).status, 400);
});

test('lets only known layers, colours and faces into a post', () => {
  const out = readPoster(poster, false);
  assert.deepEqual(out.layers.map((l) => l.type), ['word', 'text']); // no script, no broken shape, and no photo when none was added
  assert.doesNotMatch(JSON.stringify(out), /evil|steal|Comic/);
  assert.deepEqual(out.layers[0].cut, { font: 'Anybody', weight: 900, wide: 150 }); // the nearest cut that exists
  assert.equal(out.layers[1].size, 38); // never too small for a phone
  assert.deepEqual(cleanPoster(out), out); // a post that comes back from the browser stays the same
  const photo = readPoster(poster, true).layers.find((l) => l.type === 'photo');
  assert.ok(!('src' in photo)); assert.deepEqual(photo.crop, [0, 0, 1, 1]);
  assert.throws(() => readPoster('Sorry, I cannot do that.')); assert.throws(() => cleanPoster({ layers: [{ type: 'box' }] }));
});

test('notices numbers that nobody mentioned', () => {
  const made = cleanPoster({ layers: [{ type: 'word', text: '6 loops' }, { type: 'text', text: '108 bells\nat 3 am' }] });
  assert.deepEqual(inventedNumbers(made, { name: '', story: 'It went round six times at 3 am', commits: [], answer: '' }), ['The number 108 was never told to us: remove it']);
  const coins = cleanPoster({ layers: [{ type: 'word', text: 'Nine coins' }, { type: 'text', text: 'at three, one bell' }] });
  assert.deepEqual(inventedNumbers(coins, { name: '', story: 'A bell rang at 3 am', commits: [], answer: '' }), ['The number nine was never told to us: remove it']);
  assert.throws(() => readIdeas('no ideas today'));
});

test('compares finished posts by how they look', () => {
  assert.deepEqual(['#ffffff', '#fff', '#000000', '#d42828', '#b8f2d8', '#1c4030'].map(hue), ['white', 'white', 'black', 'red', 'pale green', 'deep green']);
  const made = (paper, font) => cleanPoster({ paper, layers: [{ type: 'word', text: 'Rich', font, h: 400 }, { type: 'text', text: 'It was the bells.', font: 'Inter' }] });
  const quiet = { kind: 'one small line', mood: 'quiet' }, loud = { kind: 'one huge word', mood: 'loud' };
  const used = [`somebody else's idea ${lookOf(made('#d42828', 'Archivo'), quiet)}`];
  assert.match(used[0], /\[quiet, red, Archivo\]$/);
  assert.equal(looksLike(made('#d42828', 'Archivo'), loud, used).length, 1); // another idea, but the same paper and face
  assert.deepEqual(looksLike(made('#1c4030', 'Archivo'), quiet, used), []);
  assert.deepEqual(looksLike(made('#d42828', 'Archivo'), quiet, ['an old line without a look']), []);
});

test('asks which pieces of a screenshot are people', async () => {
  assert.deepEqual(await (await post('/api/names', { picture: card, count: 5 })).json(), { marks: [2, 5] });
  assert.equal((await post('/api/names', { picture: 'AAAA', count: 5 })).status, 400);
});

test('asks one question, replaces ideas that were used before, repairs facts, and designs', async () => {
  const mine = { ...story, answer: 'My mother was awake.' };
  assert.equal((await (await post('/api/question', story)).json()).question, 'Who else was awake when the bracket broke?');
  await store.usePicture('a tin full of bells');
  const { ideas } = await (await post('/api/ideas', mine)).json();
  assert.equal(ideas.length, 3); assert.ok(!ideas.some((i) => i.kind === 'a tin full of bells'));
  assert.equal(ideas.find((i) => i.kind === 'one huge tree').small, 'I lost one bracket and looked for it all night.');
  assert.equal(new Set(ideas.map((i) => i.form.split('PLACEMENT')[1])).size, 3); // three posts, three layouts
  const made = await (await post('/api/design', { ...mine, idea: ideas[0] })).json();
  assert.deepEqual(made.faults, ['The number 108 was never told to us: remove it', 'The face Anybody did not load: use another', 'The face Archivo did not load: use another']);
  assert.match(seen.findLast((s) => s.body?.messages?.[0].content.includes('senior graphic designer')).body.messages[1].content, /My mother was awake/);
  assert.equal((await post('/api/design', mine)).status, 400);
  const again = { ...mine, idea: ideas[0], poster: made.poster, faults: made.faults, picture: card };
  assert.deepEqual(await (await post('/api/review', again)).json(), { weak: true, claims: ['108 bells: nobody said it'], looks: ['too small'] });
  const changed = await (await post('/api/redesign', { ...again, wish: 'Make it 108 bells' })).json();
  assert.ok(!changed.faults.some((f) => f.includes('108'))); // now they did mention it
  assert.equal((await post('/api/redesign', { ...again, poster: 'nope' })).status, 400);
  await post('/api/chosen', { idea: ideas[0], poster: made.poster }); await store.load();
  assert.deepEqual(store.usedPictures(), ['a tin full of bells', `${ideas[0].kind} ${lookOf(made.poster, ideas[0])}`]);
  assert.deepEqual(await (await fetch(`${base}/api/hall`)).json(), []);
  const posts = await (await post('/api/posts', { ...mine, picture: ideas[0].form, postLanguage: 'en' })).json();
  assert.deepEqual(posts.plan, []);
});

test('shows the model their screenshot, and insists that a post built on it has it', async () => {
  const mine = { ...story, photo: card }, idea = { line: 'yes', form: 'The chat', kind: 'PHOTO a cropped chat' };
  const made = await (await post('/api/design', { ...mine, idea })).json();
  assert.ok(made.poster.layers.some((l) => l.type === 'photo'));
  assert.ok(Array.isArray(seen.findLast((s) => s.body?.messages?.[0].content.includes('senior graphic designer')).body.messages[1].content)); // words and a picture
  assert.ok(!(await (await post('/api/design', { ...mine, idea: { ...idea, kind: 'type only' } })).json()).poster.layers.some((l) => l.type === 'photo'));
  assert.equal((await post('/api/ideas', { ...story, photo: 'AAAA' })).status, 400);
});

test('stops at the daily limit and never serves files outside public', async () => {
  await post('/api/show', story); await post('/api/show', story);
  assert.equal((await post('/api/show', story)).status, 429);
  assert.equal((await fetch(`${base}/..%2fpackage.json`)).status, 404);
  assert.match(await (await fetch(`${base}/hall`)).text(), /The hall/);
  assert.match(await (await fetch(`${base}/show`)).text(), /Raise the curtain/);
});
