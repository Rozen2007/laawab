// Reads recent commits from a public GitHub repo, as raw material for the story.
const REPO = /^(?:https?:\/\/)?(?:www\.)?github\.com\/([\w-]{1,39})\/([\w.-]{1,100}?)(?:\.git)?\/?(?:[?#].*)?$|^([\w-]{1,39})\/([\w.-]{1,100})$/i;

export function repoOf(text) {
  const m = REPO.exec(String(text ?? '').trim());
  const [owner, name] = m ? [m[1] ?? m[3], m[2] ?? m[4]] : [];
  return owner && !/^\.+$/.test(name) ? `${owner}/${name}` : null;
}

/** Newest first. Merge commits are left out, since they say nothing about what happened. */
export async function commitsSince(repo, since) {
  const base = process.env.GITHUB_BASE_URL || 'https://api.github.com';
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'nautanki' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(`${base}/repos/${repo}/commits?per_page=60&since=${encodeURIComponent(since)}`, { headers, signal: AbortSignal.timeout(15_000) });
  if (!res.ok) return { problem: res.status };
  const commits = (await res.json())
    .filter((c) => (c.parents?.length ?? 0) < 2)
    .map((c) => ({ at: c.commit.author.date, text: c.commit.message.split('\n')[0].trim().slice(0, 140) }))
    .filter((c) => c.text);
  return { commits: commits.slice(0, 30) };
}
