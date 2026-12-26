// "Previously on...": the voice-over for a film that plays somebody's earlier posts one after the other, up to the newest.
import { IGNORE, JUDGES, THINKERS, voiceOf } from './brief.js';
import { inOwnLetters, spokenIn } from './film.js';
import { write } from './sarvam.js';
import { clean } from './writer.js';

export const MOST = 5; // posts in one recap

/** Rows of "number | the line in English | the same line as it is spoken". Every post has one row, and row 0 is the opening, unless `opening` has it already. English has nothing to say in the last column. */
export function readRecap(answer, count, opening) {
  const rows = new Map([...answer.replace(/\*\*/g, '').matchAll(/^\W*(?:line )?(\d+)\W*?\|([^|\n]+)(?:\|([^|\n]+))?/gim)].map(([, n, english, say]) => [Number(n), { english: clean(english, 200), say: clean(say ?? english, 200) }]));
  if (opening) rows.set(0, opening);
  const lines = Array.from({ length: count + 1 }, (_, n) => rows.get(n));
  if (lines.some((l) => !l?.english || !l.say)) throw new Error('The recap skipped a post.');
  if (lines.some((l) => l.english.split(' ').length > 22)) throw new Error('A line is too long to say.');
  return lines;
}

/** Writes one spoken line for each post, then has a second model take out what nobody told us. */
export async function writeRecap({ name, tone, posts }, language) {
  const count = posts.length, english = language === 'en-IN', title = name ? `Previously, on ${name}.` : 'Previously.';
  const opening = english ? { english: title, say: title } : language === 'hi-IN' ? { english: title, say: name ? `${name} में अब तक।` : 'अब तक।' } : null; // what TV says there
  const rules = `- Exactly ${count} lines, line 1 for post 1 up to line ${count} for post ${count}, each spoken while that post is on screen. Never two lines for one post.
- 4 to 11 words each, first person. Only the ONE thing in that post that moves the story. Leave everything else out, even if it is good: the post is there to be read.
- Together they are one story that somebody who never saw a post can follow. Each line picks up from the one before: it makes things worse, turns them or answers them. The last one is where things stand now, and it is the driest.
- Never read a post aloud, and never copy a whole sentence of theirs. Never say a day or a date: the film says those by itself.
- Dry, exact and spoken, like a friend telling it over chai. No greeting, no lesson, no thanks, no advertising, no dashes. A stranger who does not code follows every line.
- Use only what the builder told us. No new number, time, person, reply, feeling, reason or result.
An example of the tone, from another story: "I taught my app to hear money." "It heard the temple bells. I was rich." "Now it knows bells. I am poor again."`;
  const format = `Answer with only these rows and nothing else, each starting with its number:
${opening ? '' : `0 | ${title} | the same opening, the way a TV series would say it in ${spokenIn(language)}\n`}1 | the line in English${english ? '' : ` | the same line as it is spoken: ${spokenIn(language)}`}
and so on up to ${count}`;
  const given = JSON.stringify({ product: name || '(no name given)', posts: posts.map((p, i) => ({ number: i + 1, ...p })) });
  const read = (answer) => inOwnLetters(readRecap(answer, count, opening), language);
  const lines = await write(THINKERS, `You write the "Previously on" that opens the next episode of a series. The series is what somebody is building, and its episodes are the posts they made about it, oldest first. The film shows their real posts one after the other, and one voice tells the story so far.
${rules}
${voiceOf({ tone })}${IGNORE}
${format}`, given, read, { effort: 'low', timeoutMs: 80_000 });
  return write(english ? JUDGES : THINKERS, `You are the script editor of a recap film. You get what the builder told us about each post, and one spoken line for each. Return the lines, corrected:
- Go line by line and ask: which words of theirs is this from? Rewrite a line that says anything they did not, also a feeling, a reason or what it meant. Irony about something they did say is fine.
- Rewrite a line that reads its post aloud, sounds translated or does not follow from the one before. If a line is right, copy it exactly.
The rules the lines were written by:
${rules}
${voiceOf({ tone })}${IGNORE}
${format}`, `${given}\n\nLINES\n${lines.map((l, n) => `${n} | ${l.english}${english ? '' : ` | ${l.say}`}`).slice(opening ? 1 : 0).join('\n')}`, read, { effort: 'low', timeoutMs: 60_000, temperature: 0.2 }).catch(() => lines);
}
