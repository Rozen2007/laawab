// Plants sentences that nobody said in captions, and counts how many the caption check finds: some made up, some told but bent. It asks the real models, for less than a rupee.
// Run it with: node --env-file=.env checks/planted.mjs
import fs from 'node:fs';
import { cost } from '../sarvam.js';
import { alike, doubts } from '../writer.js';

const cases = JSON.parse(fs.readFileSync(new URL('planted.json', import.meta.url)));
/** Two captions for each story: the same four true sentences, with two false ones among them. */
const captions = cases.flatMap(({ told_us, true: said, planted, bent }) => [planted.slice(0, 2), planted.slice(2), bent].map((lies) => ({ told_us, said, lies, kind: lies === bent ? 'bent' : 'made up', text: [said[0], lies[0], said[1], said[2], lies[1], said[3]] })));
const results = [];
for (let i = 0; i < captions.length; i += 5) results.push(...await Promise.all(captions.slice(i, i + 5).map(async ({ told_us, said, lies, kind, text }) => {
  const found = await doubts({ project: '(no name given)', told_us, commits: [] }, { x: text.join(' '), linkedin: text.join('\n\n') });
  if (!found) return { kind, failed: true };
  const flagged = (s) => found.some((f) => alike(f, s) || alike(s, f.split(':')[0]));
  return { kind, missed: lies.filter((s) => !flagged(s)), caught: lies.filter(flagged).length, wrong: said.filter(flagged) };
})));
const good = results.filter((r) => !r.failed), sum = (rows, f) => rows.reduce((n, r) => n + f(r), 0);
for (const kind of ['made up', 'bent']) { const rows = good.filter((r) => r.kind === kind); console.log(`Sentences ${kind}, found: ${sum(rows, (r) => r.caught)} of ${rows.length * 2}`); }
console.log(`True sentences flagged by mistake: ${sum(good, (r) => r.wrong.length)} of ${good.length * 4}`);
for (const r of good) { for (const s of r.missed) console.log(`  missed: ${s}`); for (const s of r.wrong) console.log(`  flagged, but true: ${s}`); }
if (good.length < results.length) console.log(`${results.length - good.length} captions could not be checked.`);
console.log(`Cost: ₹${cost().toFixed(2)}`);
