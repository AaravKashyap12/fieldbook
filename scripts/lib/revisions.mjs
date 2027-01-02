// Keep public listing IDs and kit references stable. Only use verified moves,
// never follow a redirect with the review token.
const moves = new Map([
  ['affaan-m/everything-claude-code', 'affaan-m/ECC'], // GitHub repo 1136590548
  ['get-convex/templates', 'convex/templates'] // GitHub repo 711295534
]);
export const upstreamRepo = repo => moves.get(repo.toLowerCase()) ?? repo;

// A file hash alone cannot identify the repository checkout an installer uses.
export const isRevision = value => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value);
export const sourceUrl = (entry, revision = 'HEAD') => `https://raw.githubusercontent.com/${entry.repo}/${revision}/${entry.path}`;
export function reviewedRevision(review, entry) {
  return isRevision(review?.revision) && /^[a-f0-9]{64}$/.test(review.sha256 || '')
    && review.source === sourceUrl(entry) && review.pinnedSource === sourceUrl(entry, review.revision)
    ? review.revision : null;
}
