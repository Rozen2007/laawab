// What a GitHub repo's address looks like, and which of its commits make a story. The server and the page both use it.
const REPO = /^(?:https?:\/\/)?(?:www\.)?github\.com\/([\w-]{1,39})\/([\w.-]{1,100}?)(?:\.git)?\/?(?:[?#].*)?$|^([\w-]{1,39})\/([\w.-]{1,100})$/i;

export function repoOf(text) {
  const m = REPO.exec(String(text ?? '').trim());
  const [owner, name] = m ? [m[1] ?? m[3], m[2] ?? m[4]] : [];
  return owner && !/^\.+$/.test(name) ? `${owner}/${name}` : null;
}

/** GitHub's address for a repo's commits since a day. */
export const commitsUrl = (repo, since, base = 'https://api.github.com') => `${base}/repos/${repo}/commits?per_page=60&since=${encodeURIComponent(since)}`;

/** Newest first. Merge commits are left out, since they say nothing about what happened. */
export const pickCommits = (list) => list
  .filter((c) => (c.parents?.length ?? 0) < 2)
  .map((c) => ({ at: c.commit.author.date, text: c.commit.message.split('\n')[0].trim().slice(0, 140) }))
  .filter((c) => c.text)
  .slice(0, 30);
