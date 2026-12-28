import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { DUB, heard, poster, seen, startGithub, startStub } from './stub-sarvam.js';

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'laawab-'));
process.env.SARVAM_API_KEY = 'test'; 
const { server } = await import('../server.js');
const store = await import('../store.js');
const { inBoth, inventedNumbers, readIdeas } = await import('../designer.js');
const { hue, lookOf, looksLike } = await import('../looks.js');
const { agreed, PASSAGES } = await import('../own-voice.js');
const { cues } = await import('../public/camera.js');
const { cleanScene, lastScene, readLines, readScenes, voiceFor } = await import('../film.js');
const { lostWords, readSlides } = await import('../carousel.js');
const { cleanPoster, readPoster } = await import('../poster.js');
const { pieces, sentences, withSubject } = await import('../writer.js');
const { endWith, reminder, week } = await import('../public/promise.js');
const { readPromise, rowsOf } = await import('../promise.js');
const { typedHindi } = await import('../aloud.js');
const { spokenAs } = await import('../languages.js');
const { repoOf } = await import('../github.js');
let base, stub, github;
const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200, 1)]);
const card = jpeg.toString('base64');
const post = (p, body, headers = { 'Content-Type': 'application/json' }) => fetch(base + p, { method: 'POST', headers, body: Buffer.isBuffer(body) ? body : JSON.stringify(body) });
const story = { name: 'Asha', story: 'I hunted a bug until 3 am and it was one missing bracket.' };

before(async () => {
  stub = await startStub('bXAz'); process.env.SARVAM_BASE_URL = stub.url; process.env.FONTS_BASE_URL = `${stub.url}/fonts`;
  github = await startGithub(); process.env.GITHUB_BASE_URL = github.url;
  await new Promise((r) => server.listen(0, r)); base = `http://localhost:${server.address().port}`;
});
after(() => { server.close(); stub.server.close(); github.server.close(); });

test('turns speech into text and refuses anything that is not our recording', async () => {
  const wav = Buffer.alloc(100); wav.write('RIFF', 0); wav.write('WAVE', 8); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(16000, 24); wav.writeUInt16LE(16, 34);
  assert.match((await (await post('/api/hear', wav, { 'Content-Type': 'audio/wav' })).json()).text, /bracket/);
  assert.equal((await post('/api/hear', Buffer.from('nope'), {})).status, 400);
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
  const out = await (await post('/api/posts', { commits, postLanguage: 'en-IN', samples: 'I write short.' })).json();
  assert.equal(out.x, 'One missing bracket cost me three hours.\n\n@SarvamAI @SarvamForDevs #SarvamYearEndHackathon');
  assert.equal(out.linkedin, 'I lost three hours to one bracket, and I looked everywhere else first.\n\nIt works now.\n\n#SarvamAI #SarvamYearEndHackathon #BuildInPublic');
  const sent = JSON.parse(seen.findLast((s) => s.body?.messages?.[0].content.includes('[LINKEDIN]')).body.messages[1].content);
  assert.deepEqual([sent.commits, sent.my_old_posts], [commits, 'I write short.']);
  assert.equal((await post('/api/posts', { commits: commits.slice(1), postLanguage: 'en-IN' })).status, 400);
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
  const count = (text) => inventedNumbers(cleanPoster({ layers: [{ type: 'text', text }] }), { name: '', story: 'I had five ideas', commits: [], answer: '' });
  assert.deepEqual(count('1 2 3 4 5'), []); // counting up to a number they gave
  assert.equal(count('1 2 3 4 5 6').length, 1); assert.equal(count('4 loads').length, 1);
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
  const asked = await (await post('/api/question', story)).json();
  assert.equal(asked.question, 'Who else was awake when the bracket broke?');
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
  const posts = await (await post('/api/posts', { ...mine, picture: ideas[0].form, postLanguage: 'en-IN' })).json();
  assert.ok(posts.x && posts.linkedin);
});

test('shows the model their screenshot, and insists that a post built on it has it', async () => {
  const mine = { ...story, photo: card }, idea = { line: 'yes', form: 'The chat', kind: 'PHOTO a cropped chat' };
  const made = await (await post('/api/design', { ...mine, idea })).json();
  assert.ok(made.poster.layers.some((l) => l.type === 'photo'));
  assert.ok(Array.isArray(seen.findLast((s) => s.body?.messages?.[0].content.includes('senior graphic designer')).body.messages[1].content)); // words and a picture
  assert.ok(!(await (await post('/api/design', { ...mine, idea: { ...idea, kind: 'type only' } })).json()).poster.layers.some((l) => l.type === 'photo'));
  assert.equal((await post('/api/ideas', { ...story, photo: 'AAAA' })).status, 400);
});

test('writes, lays out, corrects and voices a film that ends on the post', async () => {
  const made = await (await post('/api/design', { ...story, answer: '', idea: { line: 'One bracket', form: 'One word', kind: 'one word' } })).json();
  const idea = { line: 'One bracket', form: 'One word', kind: 'one word' };
  const { lines } = await (await post('/api/film/lines', { ...story, idea, language: 'hi-IN' })).json();
  assert.deepEqual(lines.map((l) => l.english), ['I looked for a bug all night.', 'It was a bracket.', 'One.']);
  const base = { ...story, lines, poster: made.poster };
  const film = await (await post('/api/film/scenes', base)).json();
  assert.equal(film.scenes.length, 3); assert.deepEqual(film.scenes.at(-1), lastScene(made.poster));
  assert.deepEqual([film.scenes[0].layers.length, film.scenes[0].layers[0].enter, film.scenes[0].layers[0].on], [1, 'cut', 'bug']); // no unknown layers or moves
  assert.ok(film.faults.some((f) => f.startsWith('Scene 2: The number 99')));
  assert.equal((await (await post('/api/film/scenes', { ...base, scenes: film.scenes.slice(0, -1), faults: film.faults, picture: card })).json()).scenes.length, 3);
  assert.equal((await post('/api/film/scenes', { ...base, scenes: ['nope'], picture: card })).status, 400);
  const before = seen.length, { audio } = await (await post('/api/film/voice', { lines, language: 'hi-IN', voice: 'dry' })).json();
  assert.equal(audio, 'bXAz'); // one take for the whole film
  assert.deepEqual(seen.slice(before).map((s) => [s.body.text, s.body.language_code, s.body.speaker]), [['मैं रात भर bug ढूँढता रहा।\n\nएक bracket था।\n\nबस एक।', 'hi-IN', 'rahul']]);
  assert.equal((await post('/api/film/voice', { lines, language: 'hi-IN', voice: 'toString' })).status, 400);
  assert.throws(() => readLines('a | b | c')); assert.throws(() => readScenes('{"scenes": []}', 1)); assert.throws(() => cleanScene({ layers: [] }));
});

test('stops at the daily limit and never serves files outside public', async () => {
  process.env.DAILY_CALL_LIMIT = '0';
  assert.equal((await post('/api/question', story)).status, 429);
  delete process.env.DAILY_CALL_LIMIT;
  Object.assign(process.env, { VISITOR_CALL_LIMIT: '1', VISITOR_HEADER: 'cf-connecting-ip' });
  const from = async (address) => post('/api/question', story, { 'Content-Type': 'application/json', 'CF-Connecting-IP': address });
  assert.deepEqual([(await from('203.0.113.7')).status, (await from('203.0.113.7')).status, (await from('203.0.113.8')).status], [200, 429, 200]); // one visitor's limit is not another's
  assert.deepEqual([(await from('2001:db8:1:2::5')).status, (await from('2001:db8:1:2::6')).status], [200, 429]); // one home, many addresses
  delete process.env.VISITOR_CALL_LIMIT; delete process.env.VISITOR_HEADER;
  assert.equal((await post('/api/question', story, { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'cross-site' })).status, 403);
  assert.equal((await fetch(`${base}/..%2fpackage.json`)).status, 404);
  assert.match(await (await fetch(`${base}/`)).text(), /Make it laawab/);
  for (const gone of ['/show', '/hall', '/api/hall']) assert.equal((await fetch(base + gone)).status, 404);
});

test('keeps repeated shapes when a post is cleaned a second time', () => {
  const dots = { type: 'circle', x: 56, y: 56, w: 40, h: 40, repeat: { copies: 10, dx: 90 } }, once = cleanPoster({ layers: [{ type: 'word', text: 'ten' }, dots] });
  assert.deepEqual(cleanPoster(once), once); assert.deepEqual([once.layers[1].copies, once.layers[1].dx], [10, 90]);
});

test('hears how somebody talks, and passes it to whoever writes for them', async () => {
  const { tone } = await (await post('/api/tone', { ...story, samples: 'shipped it. finally.' })).json();
  assert.match(tone, /^You talk in short lines\. Words you use: finally$/);
  const before = seen.length;
  await post('/api/ideas', { ...story, answer: '', tone }); await post('/api/posts', { ...story, tone, postLanguage: 'same' });
  const asked = seen.slice(before).map((s) => s.body.messages?.map((m) => m.content).join('\n') ?? '');
  for (const who of ['You are the creative director', 'You draft posts']) assert.ok(asked.find((a) => a.includes(who)).includes(tone));
  assert.ok(!asked.find((a) => a.includes('You check facts')).includes(tone)); // how they talk is never a fact
});

test('tells a story with steps in slides, and says when there are none', async () => {
  const idea = { line: 'One bracket', form: 'One word', kind: 'one word' }, made = await (await post('/api/design', { ...story, answer: '', idea })).json();
  const { words } = await (await post('/api/slides/words', { ...story, idea })).json();
  assert.deepEqual(words.map((w) => [w.big, w.small]), [['I looked all night', ''], ['Then I saw it', ''], ['One bracket was missing', 'It works now.']]);
  const base = { ...story, words, poster: made.poster }, { deck, faults } = await (await post('/api/slides', base)).json();
  assert.deepEqual(deck.map((s) => s.layers.length), [1, 1, 1]); // no dots or frames, and not the line that went
  assert.ok(faults.some((f) => f.startsWith('Slide 4: the words "it works now" are missing')));
  assert.equal((await (await post('/api/slides', { ...base, deck, faults, picture: card })).json()).deck.length, 3);
  assert.equal((await post('/api/slides', { ...base, deck: [], picture: card })).status, 400);
  assert.deepEqual(readSlides('ONE MOMENT'), []); assert.throws(() => readSlides('a | b | c'));
  assert.match(lostWords([{ layers: [{ type: 'word', cut: {}, text: 'saw it', y: 0, h: 90 }, { type: 'word', cut: {}, text: 'Then I', y: 200, h: 90 }] }], [words[1]])[0], /read from top to bottom/);
});

test('speaks in somebody\'s own voice only after they agreed out loud', async () => {
  const clip = (s) => { const w = Buffer.alloc(44 + 32000 * s); wav.copy(w, 0, 0, 44); w.writeUInt32LE(36 + 32000 * s, 4); w.writeUInt32LE(32000 * s, 40); return w; };
  const wav = Buffer.alloc(44); wav.write('RIFF', 0); wav.write('WAVE', 8); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(16000, 24); wav.writeUInt16LE(16, 34);
  const mine = clip(8), send = (w) => post('/api/film/mine', w, { 'Content-Type': 'audio/wav' }), lines = [{ english: 'One.', say: 'One.' }, { english: 'Two.', say: 'Two.' }];
  assert.equal((await send(mine)).status, 400); // they said something else
  heard.text = PASSAGES.en.replace('happy', 'heavy');
  assert.equal((await send(clip(3))).status, 400); assert.equal((await send(clip(16))).status, 400);
  const { proof } = await (await send(mine)).json(), say = (more) => post('/api/film/voice', { lines, language: 'en-IN', voice: 'mine', ...more });
  heard.text = '';
  assert.equal((await say({ mine: mine.toString('base64') })).status, 400);
  assert.equal((await say({ mine: clip(9).toString('base64'), proof })).status, 400); // another recording
  assert.equal((await (await say({ mine: mine.toString('base64'), proof })).json()).audio, 'bXAz');
  assert.ok(seen.at(-1).path === '/voices/clone' && !seen.some((s) => s.path === '/voices/create')); // nothing is saved
  assert.ok(agreed(PASSAGES.hi, 'hi')); assert.ok(!agreed('this is a voice', 'en'));
});

test('recaps earlier posts with one spoken line for each', async () => {
  const { readRecap } = await import('../recap.js'), { dayName, recapOf } = await import('../public/recap.js');
  assert.throws(() => readRecap('0 | a | a\n1 | b | b', 2)); // a post was skipped
  const made = readPoster(poster, false), at = Date.now(), old = at - 3 * 864e5;
  const saturday = Date.UTC(2026, 11, 26, 12);
  assert.deepEqual([dayName(saturday, 'en-IN', saturday), dayName(saturday, 'hi-IN', saturday), dayName(saturday, 'en-IN', saturday + 7 * 864e5)], ['Saturday', 'शनिवार', '26 December']);
  const { scenes, told } = recapOf([{ at: old, poster: made }, { at: old + 1, line: 'Kept before layouts were' }, { at, large: 'data:,' }], 'Utho', 'hi-IN');
  assert.deepEqual(told.map((t) => t.english ?? t), [0, `${dayName(old, 'en-IN')}.`, 1, 2, `${dayName(at, 'en-IN')}.`, 3]); // two posts on one day share its card
  assert.ok(scenes.at(-1).picture && scenes[2].whole && !scenes[1].whole && scenes[1].paper !== made.paper);
  const posts = [{ told_us: 'It woke the bus.', post_says: 'It worked.' }, { told_us: 'It woke me.' }], ask = (more) => post('/api/film/recap', { name: 'Utho', language: 'hi-IN', posts, scenes: scenes.slice(0, 3), ...more });
  const { lines } = await (await ask()).json();
  assert.equal(lines[0].say, 'Utho में अब तक।'); assert.deepEqual(lines[2], { english: 'Then it woke me.', say: 'फिर मैं जागा।' });
  assert.equal((await ask({ posts: posts.slice(1) })).status, 400); assert.equal((await ask({ language: 'toString' })).status, 400);
});

test('dubs only a voice that Laawab made, and only a few times a day', async () => {
  const { mp3Seconds } = await import('../sound.js'), lines = [{ english: 'One.', say: 'One.' }, { english: 'Two.', say: 'Two.' }];
  const mp3 = (s) => { const m = Buffer.alloc(16_000 * s); m.writeUInt32BE(0xfff3c0c4, 0); return m; }; // 128 kbit a second, like Bulbul's
  assert.deepEqual([mp3Seconds(mp3(12)), mp3Seconds(Buffer.concat([Buffer.from([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, 0, 10]), Buffer.alloc(10), mp3(3)])), mp3Seconds(Buffer.from('nope'))], [12, 3, 0]);
  const voiced = async (s) => { stub.audio = mp3(s).toString('base64'); const out = await (await post('/api/film/voice', { lines, language: 'en-IN', voice: 'dry' })).json(); stub.audio = 'bXAz'; return out; };
  const good = await voiced(12), dub = (more) => post('/api/film/dub', { ...good, from: 'en-IN', language: 'ta-IN', ...more });
  assert.equal((await dub({ proof: undefined })).status, 400);
  assert.equal((await dub({ audio: mp3(13).toString('base64') })).status, 400); // not the one we made
  assert.equal((await dub({ language: 'en-IN' })).status, 400); assert.equal((await dub({ language: 'toString' })).status, 400);
  assert.equal((await dub(await voiced(31))).status, 400); // too long
  assert.ok(!seen.some((s) => s.path.startsWith('/dubbing'))); // nothing was paid for so far
  const { id } = await (await dub()).json(), look = async () => (await post('/api/film/dubbed', { id, language: 'ta-IN' })).json();
  assert.equal(id, DUB);
  assert.equal(seen.find((s) => s.path === '/storage/in').key, undefined); // the key goes to Sarvam only
  assert.deepEqual(seen.find((s) => s.path === '/dubbing/jobs').body.target_langs, ['ta-IN']);
  assert.deepEqual(await look(), { progress: 40 });
  assert.equal(Buffer.from((await look()).audio, 'base64').toString(), 'dubbed');
  assert.equal((await post('/api/film/dubbed', { id: '../../x', language: 'ta-IN' })).status, 400);
  assert.equal((await dub()).status, 200); assert.equal((await dub()).status, 429); // two for each visitor
});

test('finds the lines in one recording by its pauses', () => {
  // Said: "At 4:22," (0.9 s), "one person answered." (1.2 s), "Yes." (0.3 s), "Nobody else was awake." (1.4 s), with a pause after each.
  const rate = 8000, data = new Float32Array(rate * 6), ends = [];
  let at = 0.2;
  for (const long of [0.9, 1.2, 0.3, 1.4]) { for (let i = Math.round(at * rate); i < (at + long) * rate; i++) data[i] = Math.sin(i) * 0.5; ends.push([at, at + long]); at += long + 0.35; }
  const found = cues({ getChannelData: () => data, sampleRate: rate }, ['At 4:22, one person answered.', 'Yes.', 'Nobody else was awake.']);
  const near = (a, b) => assert.ok(Math.abs(a - b) < 0.04, `${a} is not ${b}`);
  near(found[0].from, ends[0][0]); near(found[0].to, ends[1][1]); near(found[1].from, ends[2][0]); near(found[2].from, ends[3][0]); near(found[2].to, ends[3][1]);
  near(found[0].at(0.5), 1.6); // the middle of what is said, not of the pause
  assert.equal(cues({ getChannelData: () => data, sampleRate: rate }, Array(9).fill('More lines than pauses.')).length, 9);
});

test('translates a caption with Mayura, in pieces it accepts, and leaves the tags alone', async () => {
  const long = 'One line of the story, told again. '.repeat(45).trim(), from = seen.length;
  const out = await (await post('/api/posts/translate', { post: `${long}\n\nIt took 3 hours.\n\n@SarvamAI #Year`, language: 'ta-IN', gender: 'Female' })).json();
  const sent = seen.slice(from).filter((s) => s.path === '/translate').map((s) => s.body);
  assert.match(out.text, /\n\n\[ta-IN\] It took 3 hours\.\n\n@SarvamAI #Year$/);
  assert.equal(out.numbersKept, true);
  assert.ok(sent.length === 3 && sent.every((b) => b.input.length <= 1000 && b.model === 'mayura:v1' && b.speaker_gender === 'Female' && !/[#@]/.test(b.input)));
  assert.equal(pieces(long).join(' '), long);
  assert.equal(pieces('x'.repeat(2100)).length, 3);
  for (const bad of [{ language: 'toString' }, { language: 'ta-IN', gender: 'x' }, { language: 'ta-IN', post: '' }]) assert.equal((await post('/api/posts/translate', { post: 'a', ...bad })).status, 400);
});

test('Prism reads each sentence of a caption and helps to rank the ideas', async () => {
  assert.deepEqual(sentences({ x: 'It broke at 3 am. I slept.\n\n@SarvamAI', linkedin: 'It broke at 3 am.\n\nThen it worked! Ha.' }), ['It broke at 3 am.', 'I slept.', 'Then it worked!']);
  const posts = await (await post('/api/posts', { ...story, postLanguage: 'en-IN' })).json();
  assert.equal(posts.doubts.length, 1);
  assert.match(posts.doubts[0], /everywhere else first/);
  const asked = seen.filter((s) => s.path === '/v2/systemone').map((s) => s.body);
  assert.ok(asked.every((b) => b.model === 'sarvam-prism') && asked.some((b) => b.questions.A?.type === 'score') && asked.some((b) => b.questions.s0?.type === 'noul'));
});

test('uses Bulbul v4 Flash only when asked, and only where it has a voice for the language', () => {
  assert.equal(voiceFor('dry', 'en-IN', '').speaker, 'rahul');
  assert.deepEqual([voiceFor('dry', 'hi-IN', 'v4-flash').model, voiceFor('dry', 'ta-IN', 'v4-flash').model], ['bulbul:v4-flash', undefined]);
});

test('stops for the day when the models have cost enough', async () => {
  const { tooDear } = await import('../limits.js');
  process.env.DAILY_RUPEES = '5';
  assert.deepEqual([tooDear(0), tooDear(4), tooDear(6)], [false, false, true]);
  delete process.env.DAILY_RUPEES;
});

test('tells the models what was posted before, and that it is background', async () => {
  const from = seen.length;
  await post('/api/ideas', { ...story, earlier: [{ when: 'yesterday', told_us: 'The bracket broke.', post_said: 'One bracket' }, { when: 'today' }] });
  const asked = JSON.parse(seen.slice(from).find((s) => s.body?.messages?.[0].content.includes('You are the creative director')).body.messages[1].content);
  assert.deepEqual(asked.earlier_posts, [{ when: 'yesterday', told_us: 'The bracket broke.', post_said: 'One bracket' }]);
  assert.match(asked.about_earlier_posts, /background/);
});

test('ideas keep words in Indian letters, and posts in two languages need both', () => {
  const idea = (line) => `LINE: ${line}\nSMALL: मैंने एक app बनाया\nFORM: a sign\nLOOK: #FF0000 paper\nMOOD: loud\nMOMENT: You slept\nKIND: a loud sign`;
  const ideas = readIdeas([idea('पूरी बस जाग गई / except me'), idea('"except me"'), idea('conductor ने हिलाया / still asleep')].join('\n\n'));
  assert.deepEqual(ideas.map((i) => i.line), ['पूरी बस जाग गई / except me', 'except me', 'conductor ने हिलाया / still asleep']);
  assert.equal(ideas[0].small, 'मैंने एक app बनाया'); assert.equal(ideas[0].look, '#FF0000 paper');
  assert.deepEqual(inBoth(ideas, 'hi-IN').map((i) => i.line), ['पूरी बस जाग गई except me', 'conductor ने हिलाया still asleep']);
  assert.deepEqual(inBoth(ideas.slice(1), 'hi-IN').map((i) => i.line), ['conductor ने हिलाया still asleep']);
  assert.equal(inBoth(ideas, '').length, 3);
  assert.deepEqual(inBoth([{ line: 'पूरी बस जाग गई / main soya raha' }, { line: 'सब उठे / मैं सोया' }], 'hi-IN'), []);
});

test('words in Indian letters are always set in a face that has them', () => {
  const { layers } = cleanPoster({ paper: '#ffffff', layers: [{ type: 'word', text: 'पूरी बस', x: 56, y: 56, w: 900, h: 300, font: 'Anton', color: '#000000' }, { type: 'word', text: 'எல்லாரும்', x: 56, y: 456, w: 900, h: 300, font: 'Baloo 2', color: '#000000' }] });
  assert.deepEqual(layers.map((l) => l.cut.font), ['Anek Devanagari', 'Anek Tamil']);
});

test('a caption says who did it before it is translated', () => {
  assert.equal(withSubject('Built an alarm. Tested it twice. It woke me. Built in India.'), 'I built an alarm. I tested it twice. It woke me. Built in India.');
});

test('ideas survive when the model forgets to say what kind they are', () => {
  const [idea] = readIdeas('LINE: The dog owes 340 rupees\nSMALL: A stranger added his dog.\nFORM: A flat member card for "Bruno", cropped, with Rupees 340 set large.\nLOOK: #FF0000 paper\nMOOD: object\nMOMENT: A stranger came');
  assert.match(idea.kind, /^object: A flat member card/); assert.doesNotMatch(idea.kind, /Bruno|340|Rupees/);
});

test('ends a post on a promise, and draws it in the type and colours of the post', async () => {
  const last = { paper: '#ffcb05', layers: [{ type: 'word', text: 'One bracket', x: 56, y: 56, w: 968, h: 500, font: 'Anton', color: '#111111' }] };
  const out = await (await post('/api/promise', { ...story, promised: 'Move the alarm into my earphones', poster: last })).json();
  assert.equal(out.line, 'Next I move the alarm into my earphones.'); assert.equal(out.big, 'Will it wake me?');
  assert.equal(out.poster.paper, '#111111');
  const words = out.poster.layers.filter((l) => l.type === 'word');
  assert.equal(words.map((l) => l.text).join(' '), 'Will it wake me?'); assert.ok(words.every((l) => l.cut.font === 'Anton' && l.color === '#ffcb05'));
  assert.ok(out.poster.layers.some((l) => l.text === 'Move the alarm into my earphones'));
  const from = seen.length;
  assert.equal((await (await post('/api/promise', { promised: 'Move the alarm', big: 'And then?', poster: last })).json()).big, 'And then?');
  assert.ok(!seen.slice(from).some((s) => s.path.includes('chat')), 'drawing it again asks no model');
  assert.equal((await post('/api/promise', { ...story, promised: '', poster: last })).status, 400);
  assert.throws(() => readPromise('LINE: Stay tuned #soon\nBIG: What?', 'Move it'));
  assert.throws(() => readPromise('LINE: Tomorrow I move it\nBIG: Will it ring?', 'Move it')); assert.equal(readPromise('LINE: Tomorrow I move it\nBIG: Will it ring?', 'Move it tomorrow').line, 'Tomorrow I move it.');
  assert.deepEqual(rowsOf('Will it wake me?'), ['Will it', 'wake me?']);
});

test('the next post hears what came of the promise', async () => {
  const asked = async (promise) => { const from = seen.length; const res = await post('/api/question', { story: 'It rang early.', promise }); return [res.status, seen.slice(from).find((s) => s.body?.messages)?.body.messages[1].content]; };
  const [status, told] = await asked({ text: 'Move the alarm into my earphones', outcome: 'wrong' });
  assert.equal(status, 200); assert.match(JSON.stringify(told), /last_promise.*earphones.*went wrong/);
  assert.equal((await asked({ text: 'Move it', outcome: 'made up' }))[0], 400);
});

test('puts the promise before the tags, takes an old one out, and into a calendar', async () => {
  const x = 'It broke.\n\n@SarvamAI #Hack', once = endWith(x, 'Next I fix it.', '');
  assert.equal(once, 'It broke.\n\nNext I fix it.\n\n@SarvamAI #Hack');
  assert.equal(endWith(once, 'Next I sleep.', 'Next I fix it.'), 'It broke.\n\nNext I sleep.\n\n@SarvamAI #Hack'); assert.equal(endWith(once, '', 'Next I fix it.'), x);
  const file = await reminder(`Move it, ${'x'.repeat(90)}`, 'https://laawab.example/', new Date('2026-12-27T10:00:00Z')).text();
  assert.match(file, /DTSTART:20261228T100000Z\r\n/); assert.match(file, /You promised: Move it\\, x/); assert.ok(file.split('\r\n').every((l) => l.length <= 75));
});

test('counts the posts of this week from Monday', () => {
  const at = (d) => new Date(2026, 11, d, 12).getTime(); // the 21st is a Monday
  assert.deepEqual(week([{ at: at(20) }, { at: at(21) }, { at: at(27) }, { at: at(27) }, { at: at(28) }], at(27)), [1, 0, 0, 0, 0, 0, 2]);
});

test('asks its question out loud, in letters and a voice that fit', async () => {
  const from = seen.length, said = await post('/api/aloud', { text: 'पूरी bus में कौन जागा?', mix: 'mr-IN' });
  assert.equal(said.status, 200); assert.equal((await said.json()).audio, 'bXAz');
  const { body } = seen.slice(from).find((s) => s.body?.speaker);
  assert.equal(body.language_code, 'mr-IN'); assert.equal(spokenAs('क्या हुआ?', ''), 'hi-IN'); assert.equal(spokenAs('Who woke up?', 'ta-IN'), 'en-IN');
  assert.ok(typedHindi('Jab bus ruki, tab aapne kya kiya?')); assert.ok(!typedHindi('What did the main driver say to you?')); assert.ok(!typedHindi('तब driver ने kya bola, aur tha?'));
  assert.equal((await post('/api/aloud', { text: '' })).status, 400);
});
