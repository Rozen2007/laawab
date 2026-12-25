// The Sarvam calls Nautanki is made of. Plain fetch, no SDK, so each request is easy to read.
async function call(path, init, timeoutMs = 30_000) {
  const base = process.env.SARVAM_BASE_URL || 'https://api.sarvam.ai';
  const res = await fetch(base + path, {
    ...init,
    headers: { 'api-subscription-key': process.env.SARVAM_API_KEY || '', ...init.headers },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`Sarvam ${path} answered ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

const json = (body) => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const chat = async (body, timeoutMs) => (await call('/v2/chat/completions', json(body), timeoutMs)).choices[0].message.content;

/** Saaras v4: speech to text. Detects the language and keeps English words in English letters. */
export async function listen(wav, keyterms) {
  const form = new FormData();
  form.append('file', new Blob([wav], { type: 'audio/wav' }), 'story.wav');
  form.append('model', 'saaras:v4');
  form.append('mode', 'codemix');
  form.append('language_code', 'unknown');
  form.append('keyterms', JSON.stringify(keyterms));
  return ((await call('/speech-to-text', { method: 'POST', body: form })).transcript || '').trim();
}

/** Bulbul: text to speech. Returns base64 MP3. */
export async function speak(text, language, voice) {
  const out = await call('/text-to-speech', json({ text, language_code: language, model: 'bulbul:v3', output_audio_codec: 'mp3', ...voice }));
  return out.audios[0];
}

/** Sarvam 105B: an answer that has to match a schema. */
export async function think(messages, name, schema) {
  return JSON.parse(await chat({
    model: 'sarvam-105b', messages, temperature: 0.8, max_tokens: 5000, reasoning_effort: 'low',
    response_format: { type: 'json_schema', json_schema: { name, schema, strict: true } },
  }, 60_000));
}

/** Gemma 4 on Sarvam's Token Factory: looks at a picture and answers in words. */
export const look = (jpeg, prompt) => chat({
  model: 'gemma4', temperature: 0, max_tokens: 300,
  messages: [{ role: 'user', content: [
    { type: 'text', text: prompt },
    { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${jpeg.toString('base64')}` } },
  ] }],
});
