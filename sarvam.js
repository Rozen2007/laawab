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

/** Rupees without tax, from docs.sarvam.ai on 26 December 2026: for a million tokens in, out and in again from the cache, or for 1,000 characters. */
const TOKENS = { 'glm5.3': [126, 390, 20], 'glm5.3-flash': [13.5, 45, 2.5], gemma4: [35, 90, 10], 'deepseekv4.1-flash-1017': [14, 55, 0.25], 'sarvam-prism': [4, 0, 4] };
const CHARACTERS = { 'bulbul:v3': 3, 'bulbul:v4-flash': 2, 'mayura:v1': 2, clone: 2 };
let paid = 0;
/** What the calls have cost since the server started, in rupees. Recordings turned into text are not counted: they cost very little. */
export const cost = () => paid;
function pay(model, what, { input = 0, output = 0, cached = 0, text = '' }) {
  const [i, o, c] = TOKENS[model] ?? [0, 0, 0], rupees = ((input - cached) * i + cached * c + output * o) / 1e6 + (text.length * (CHARACTERS[model] ?? 0)) / 1000;
  paid += rupees;
  if (process.env.DEBUG_COST) console.error(`COST ${rupees.toFixed(3)} ${model} in ${input} (${cached} cached) out ${output} ${text.length} | ${what.slice(0, 60).replace(/\s+/g, ' ')}`);
}

const json = (body) => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
async function chat(body, timeoutMs) {
  const out = await call('/v2/chat/completions', json(body), timeoutMs);
  pay(body.model, body.messages[0].content, { input: out.usage?.prompt_tokens, output: out.usage?.completion_tokens, cached: out.usage?.prompt_tokens_details?.cached_tokens });
  return out.choices[0].message.content;
}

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
  pay(voice.model ?? 'bulbul:v3', 'voice', { text });
  return out.audios[0];
}

/** Mayura: translation, the way people talk. It takes at most 1,000 characters at a time. Verbs that change with the speaker's gender follow `gender`, if the person gave one. */
export async function translate(text, language, gender) {
  const out = await call('/translate', json({ input: text, model: 'mayura:v1', source_language_code: 'auto', target_language_code: language, mode: 'modern-colloquial', numerals_format: 'international', ...(gender && { speaker_gender: gender }) }));
  pay('mayura:v1', 'translation', { text });
  if (!out.translated_text?.trim()) throw new Error('Mayura sent back nothing.');
  return out.translated_text.trim();
}

/** Prism: answers typed questions about `state` with probabilities, and writes nothing. */
export async function decide(state, questions) {
  const out = await call('/v2/systemone', json({ model: 'sarvam-prism', state, questions }), 15_000);
  pay('sarvam-prism', 'decision', { input: out.usage?.input_tokens });
  return out.answers;
}

/** Speaks in the voice of a short recording. The recording is sent along and not saved as a voice. Returns base64 MP3. */
export async function speakLike(wav, text, language) {
  const form = new FormData();
  form.append('ref_audio', new Blob([wav], { type: 'audio/wav' }), 'voice.wav');
  for (const [key, value] of Object.entries({ text, language_code: language, output_audio_codec: 'mp3' })) form.append(key, value);
  const out = await call('/voices/clone', { method: 'POST', body: form }, 60_000);
  pay('clone', 'own voice', { text });
  return out.audio_b64;
}

const PER_MINUTE = 40; // rupees for a minute of dubbing into one language
/** Content Studio's dubbing: starts turning a recording into another language in the same voice. Returns the job's id. */
export async function startDub(mp3, from, to, seconds) {
  const { data } = await call('/dubbing/jobs', json({ src_lang: from, target_langs: [to], export_options: ['audio'], voice_cloning: true, num_speakers: 1, job_name: 'Laawab film' }));
  const sent = await fetch(data.upload_url, { method: 'PUT', headers: { 'Content-Type': 'audio/mpeg', 'x-ms-blob-type': 'BlockBlob' }, body: mp3, signal: AbortSignal.timeout(30_000) }); // to storage, so without the key
  if (!sent.ok) throw new Error(`The film could not be handed over for dubbing: ${sent.status}`);
  await call(`/dubbing/jobs/${data.job_id}/start`, json({}));
  paid += seconds / 60 * PER_MINUTE;
  if (process.env.DEBUG_COST) console.error(`COST ${(seconds / 60 * PER_MINUTE).toFixed(3)} dubbing ${seconds.toFixed(1)} s`);
  return data.job_id;
}

/** The dubbed voice as base64 WAV once it is ready, or else how far it is, in percent. */
export async function dubbed(id, language) {
  const { data: job } = await call(`/dubbing/jobs/${id}/live-status`, {});
  if (job.status === 'failed' || job.status === 'deleted') throw new Error(`Dubbing ${id} ${job.status}: ${job.error_message}`);
  if (job.status !== 'completed' && job.status !== 'partial_failure') return { progress: job.progress ?? 0 };
  const { data } = await call(`/dubbing/jobs/${id}/export-status?limit=20`, {}), made = data.exports.find((e) => e.target_language === language && e.export_type === 'audio');
  if (made?.status === 'failed') throw new Error(`Dubbing ${id} made no sound.`);
  if (!made?.download_url) return { progress: 95 };
  const res = await fetch(made.download_url, { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`The dubbed voice could not be fetched: ${res.status}`);
  return { audio: Buffer.from(await res.arrayBuffer()).toString('base64') };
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
