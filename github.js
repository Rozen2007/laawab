// Reads recent commits from a public GitHub repo, as raw material for the story.
import { commitsUrl, pickCommits } from './public/commits.js';
export { repoOf } from './public/commits.js';

export async function commitsSince(repo, since) {
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'laawab' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(commitsUrl(repo, since, process.env.GITHUB_BASE_URL || undefined), { headers, signal: AbortSignal.timeout(15_000) });
  if (!res.ok) return { problem: res.status };
  return { commits: pickCommits(await res.json()) };
}
