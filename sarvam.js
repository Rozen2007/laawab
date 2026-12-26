// The Sarvam calls Laawab is made of. Plain fetch, no SDK, so each request is easy to read.
async function call(path, init, timeoutMs = 30_000) {
  const base = process.env.SARVAM_BASE_URL || 'https://api.sarvam.ai';
  const send = () => fetch(base + path, {
    ...init,
    headers: { 'api-subscription-key': process.env.SARVAM_API_KEY || '', ...init.headers },
    signal: AbortSignal.timeout(timeoutMs),
  });
  let res = await send();
  for (let wait = 1500; res.status === 429 && wait < 7000; wait *= 2) { // busy: give it a moment, twice longer each time
    await new Promise((r) => { setTimeout(r, wait + Math.random() * 1000); });
    res = await send();
  }
  if (res.status === 402) throw Object.assign(new Error('Laawab has run out of credits for its models. Please try again later.'), { status: 503 });
  if (!res.ok) throw new Error(`Sarvam ${path} answered ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

const json = (body) => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const chat = async (body, timeoutMs) => (await call('/v2/chat/completions', json(body), timeoutMs)).choices[0].message.content;

const withPicture = (text, jpeg) => [{ type: 'text', text }, { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${jpeg.toString('base64')}` } }];

/** Saaras v4: speech to text. No keyterms: in testing they replaced words that were really spoken. */
export async function listen(wav) {
  const form = new FormData();
  form.append('file', new Blob([wav], { type: 'audio/wav' }), 'story.wav');
  form.append('model', 'saaras:v4');
  form.append('mode', 'codemix');
  form.append('language_code', 'unknown');
  return ((await call('/speech-to-text', { method: 'POST', body: form })).transcript || '').trim();
}

/** Bulbul: text to speech. Returns base64 MP3. */
export async function speak(text, language, voice) {
  const out = await call('/text-to-speech', json({ text, language_code: language, model: 'bulbul:v3', output_audio_codec: 'mp3', ...voice }));
  return out.audios[0];
}

/** Mayura: translation, the way people talk. It takes at most 1,000 characters at a time. Verbs that change with the speaker's gender follow `gender`, if the person gave one. */
export async function translate(text, language, gender) {
  const out = await call('/translate', json({ input: text, model: 'mayura:v1', source_language_code: 'auto', target_language_code: language, mode: 'modern-colloquial', numerals_format: 'international', ...(gender && { speaker_gender: gender }) }));
  if (!out.translated_text?.trim()) throw new Error('Mayura sent back nothing.');
  return out.translated_text.trim();
}

/** Prism: answers typed questions about `state` with probabilities, and writes nothing. */
export const decide = async (state, questions) => (await call('/v2/systemone', json({ model: 'sarvam-prism', state, questions }), 15_000)).answers;

/** Speaks in the voice of a short recording. The recording is sent along and not saved as a voice. Returns base64 MP3. */
export async function speakLike(wav, text, language) {
  const form = new FormData();
  form.append('ref_audio', new Blob([wav], { type: 'audio/wav' }), 'voice.wav');
  for (const [key, value] of Object.entries({ text, language_code: language, output_audio_codec: 'mp3' })) form.append(key, value);
  return (await call('/voices/clone', { method: 'POST', body: form }, 60_000)).audio_b64;
}

/**
 * Asks models on Sarvam's Token Factory in order, and returns the first answer that `read` accepts.
 * Plain text on purpose: with a JSON schema the models skip their thinking, and long scripts came back cut off.
 */
export async function write(models, system, user, read, { maxTokens = 9000, timeoutMs = 45_000, effort, temperature = 0.8, picture } = {}) {
  let problem;
  for (const model of models) {
    try {
      const answer = await chat({
        model, temperature, max_tokens: maxTokens, ...(effort && { reasoning_effort: effort }),
        messages: [{ role: 'system', content: system }, { role: 'user', content: picture ? withPicture(user, picture) : user }],
      }, timeoutMs);
      return read(answer ?? '');
    } catch (err) {
      if (err.status) throw err; // no other model will do better without credits
      console.error(`${model}: ${err.message}`);
      problem = err;
    }
  }
  throw problem;
}
