// The promise a post ends on, as the browser needs it: at the end of a caption, in a calendar, and against the week they set out to have.

/** A caption that ends on a line, just before its tags. The line it ended on before is taken out. */
export function endWith(post, line, before) {
  const [, body, tags] = /^([\s\S]*?)((?:\s*[#@][\p{L}\p{N}_]+)*)\s*$/u.exec(before ? post.replace(`\n\n${before}`, '') : post);
  return [body.trimEnd(), line, tags.trim()].filter(Boolean).join('\n\n');
}

const stamp = (d) => d.toISOString().replace(/[-:]|\.\d+/g, '');
const safe = (s) => s.replace(/[\\;,]/g, '\\$&').replace(/\s+/g, ' ');
/** A line of a calendar file holds 75 bytes, and goes on after a line break and a space. */
const fold = (line) => { const out = ['']; let bytes = 0; for (const c of line) { const n = new TextEncoder().encode(c).length; if (bytes + n > 74) { out.push(' '); bytes = 1; } out[out.length - 1] += c; bytes += n; } return out.join('\r\n'); };
/** A calendar event for this time tomorrow. */
export function reminder(promise, page, now = new Date()) {
  const at = new Date(now), end = new Date(now); at.setDate(at.getDate() + 1); end.setTime(at.getTime() + 15 * 60_000);
  return new Blob([['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Laawab//EN', 'BEGIN:VEVENT', `UID:${now.getTime()}@laawab`, `DTSTAMP:${stamp(now)}`, `DTSTART:${stamp(at)}`, `DTEND:${stamp(end)}`,
    `SUMMARY:${safe(`You promised: ${promise}`)}`, `DESCRIPTION:${safe(`How did it go? Tell Laawab, and post the next episode. ${page}`)}`, `URL:${page}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Laawab', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].map(fold).join('\r\n')], { type: 'text/calendar' });
}

/** Monday to Sunday: how many posts were made on each day. */
export function week(all, now = Date.now()) {
  const monday = new Date(now); monday.setHours(0, 0, 0, 0); monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => { const from = new Date(monday), to = new Date(monday); from.setDate(from.getDate() + i); to.setDate(to.getDate() + i + 1); return all.filter((e) => e.at >= from && e.at < to).length; });
}
