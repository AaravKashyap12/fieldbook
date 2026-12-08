// A read-only candidate queue. Git paths are data and never used as commands.
import { appendFile, readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { isRevision } from './lib/revisions.mjs';

const safeSegment = /^[a-z\d_][a-z\d._-]*$/i;
const skillName = /^[a-z\d]+(?:-[a-z\d]+)*$/;
const maxPerSource = 20;

function unlistedSkills(repo, roots, tree, listed) {
  const existing = new Set(listed.map(entry => entry.id.toLowerCase()));
  const names = new Map();
  for (const item of tree) {
    if (item.type !== 'blob' || item.mode !== '100644' || typeof item.path !== 'string') continue;
    const segments = item.path.split('/');
    const file = segments.pop();
    const name = segments.pop();
    if (file !== 'SKILL.md' || !name || name.length > 64 || !skillName.test(name) || !roots.includes(segments.join('/'))) continue;
    const id = `${repo}/${name}`;
    if (existing.has(id.toLowerCase())) continue;
    const matches = names.get(id) ?? [];
    matches.push({ id, path: item.path });
    names.set(id, matches);
  }
  // Duplicate folder names in a repository are ambiguous to --skill.
  return [...names.values()].filter(matches => matches.length === 1).map(matches => matches[0])
    .sort((a, b) => a.id.localeCompare(b.id));
}

async function github(path, accept, fetchImpl, token) {
  const response = await fetchImpl(`https://api.github.com${path}`, {
    redirect: 'error',
    signal: AbortSignal.timeout(15_000),
    headers: { Accept: accept, 'User-Agent': 'fieldbook-discovery', ...(token ? { Authorization: `Bearer ${token}` } : {}) }
  });
  if (!response.ok) throw new Error(`GitHub HTTP ${response.status}`);
  return response;
}

export async function discover(sources, listed, { fetchImpl = fetch, token = process.env.GITHUB_TOKEN } = {}) {
  const sections = ['## Fieldbook skill candidates', 'Run the checks in [REVIEWING.md](https://github.com/AaravKashyap12/fieldbook/blob/main/REVIEWING.md) before adding a candidate. This report only checks paths.'];
  let failures = 0;
  for (const [repo, roots] of Object.entries(sources)) {
    const segments = repo.split('/');
    if (segments.length !== 2 || !segments.every(part => safeSegment.test(part)) ||
        !Array.isArray(roots) || !roots.every(root => typeof root === 'string' &&
          root.split('/').every(part => safeSegment.test(part.replace(/^\./, ''))))) {
      throw new Error('Invalid discovery source configuration.');
    }
    sections.push(`### ${repo}`);
    try {
      const ref = await github(`/repos/${repo}/commits/HEAD`, 'application/vnd.github.sha', fetchImpl, token);
      const revision = (await ref.text()).trim();
      if (!isRevision(revision)) throw new Error('Invalid upstream commit.');
      const response = await github(`/repos/${repo}/git/trees/${revision}?recursive=1`, 'application/vnd.github+json', fetchImpl, token);
      const { tree, truncated } = await response.json();
      if (truncated !== false || !Array.isArray(tree)) throw new Error('GitHub did not return a complete tree.');
      const candidates = unlistedSkills(repo, roots, tree, listed);
      if (!candidates.length) sections.push('No unlisted skill folders found.');
      else {
        const shown = candidates.slice(0, maxPerSource);
        sections.push(`Showing ${shown.length} of ${candidates.length} unlisted skill folders.`,
          shown.map(({ id, path }) => `- [${id}](https://github.com/${repo}/blob/${revision}/${path})`).join('\n'));
      }
    } catch (error) {
      failures += 1;
      // Fetch and parser errors may include upstream response content.
      const message = /^(GitHub HTTP \d+|Invalid upstream commit\.|GitHub did not return a complete tree\.)$/.test(error.message)
        ? error.message : 'GitHub request or response failed.';
      sections.push(`Source unavailable. ${message}`);
    }
  }
  return { report: sections.join('\n\n') + '\n', failures };
}

async function main() {
  const [sources, listed] = await Promise.all(['discovery-sources.json', 'directory.json']
    .map(async file => JSON.parse(await readFile(new URL(`../content/${file}`, import.meta.url), 'utf8'))));
  const { report, failures } = await discover(sources, listed);
  process.stdout.write(report);
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, report);
  if (failures) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
