// Agent-facing discovery: the /agents/ setup page, llms.txt, llms-full.txt and
// agents.json. Everything describes a local, read-only stdio MCP server; no
// hosted MCP endpoint exists, and nothing here claims one.
import { esc, rise } from './util.mjs';
import { icon } from './icons.mjs';
import { codeBlock, accessText } from './parts.mjs';
import { TOOLS, RESOURCES, LEGACY_VERSIONS, MODERN_VERSIONS, SERVER_INFO, LIMITS, NOTES } from './mcp-core.mjs';

const PLACEHOLDER = '/absolute/path/to/fieldbook';
const SCRIPT = `${PLACEHOLDER}/scripts/mcp.mjs`;
export const MCP_SETUP = {
  clone: 'git clone https://github.com/AaravKashyap12/fieldbook.git\ncd fieldbook\nnpm run build',
  claude: `claude mcp add fieldbook -- node "${SCRIPT}"`,
  codex: `[mcp_servers.fieldbook]\ncommand = "node"\nargs = ["${SCRIPT}"]`,
  json: JSON.stringify({ mcpServers: { fieldbook: { command: 'node', args: [SCRIPT] } } }, null, 2)
};

const LIMITATIONS = [
  'Fieldbook does not host an MCP endpoint. The server runs on your machine over stdio.',
  'The server reads dist/index.json. Pull the latest changes and run npm run build to refresh it.',
  'Read-only: it searches and reads listings. It never installs a skill, runs a command, writes a file or makes a network request.',
  'Paused listings return install: null and are excluded from search unless includePaused is true.',
  'A review is not a security audit or a guarantee. Scans cover SKILL.md, not referenced files or runtime behavior.'
];

const param = (name, rule, required) => `<li><code>${esc(name)}</code>${required ? ' <span class="agent-req">required</span>' : ''}: ${esc(rule.description || (rule.type === 'boolean' ? `true or false, default ${rule.default}` : rule.type === 'integer' ? `${rule.minimum} to ${rule.maximum}, default ${rule.default}` : rule.type))}</li>`;

export function agentsPage() {
  const clients = [
    ['codex', 'Codex', 'Add this block to ~/.codex/config.toml.'],
    ['claude', 'Claude Code', 'Run this command in your terminal.'],
    ['json', 'Other clients', 'Add this entry to your client’s mcpServers JSON file.']
  ];
  const tabs = clients.map(([id, name], i) => `<button type="button" role="tab" id="agent-tab-${id}" aria-selected="${i === 0}" aria-controls="agent-panel-${id}" tabindex="${i === 0 ? 0 : -1}">${name}</button>`).join('');
  const panels = clients.map(([id, name, instruction]) => `<div class="agent-panel" id="agent-panel-${id}" role="tabpanel" aria-labelledby="agent-tab-${id}"><h3 class="agent-client-name">${name}</h3><p class="prose">${esc(instruction)}</p>${codeBlock(MCP_SETUP[id], name + ' configuration', 'agent-' + id)}</div>`).join('');
  const tools = TOOLS.map(t => `<li><h3><code>${esc(t.name)}</code></h3><p>${esc(t.description)}</p><ul class="agent-params">${Object.entries(t.inputSchema.properties).map(([k, r]) => param(k, r, t.inputSchema.required?.includes(k))).join('')}</ul></li>`).join('');
  const files = [
    ['/index.json', 'Full catalog with source revisions and review status'],
    ['/llms.txt', 'Short index for language models'],
    ['/llms-full.txt', 'Catalog in Markdown'],
    ['/agents.json', 'Catalog and MCP metadata']
  ];

  return `<main id="main" class="wrap narrow agents-page">
<header class="page-head compact agent-intro">
<h1 ${rise(0)}>Fieldbook for <em>agents</em></h1>
<p class="lede" ${rise(1)}>Let your agent look up skills, source links and review notes.</p>
<nav class="agent-jumps" aria-label="Ways to connect"><a class="button" href="#agent-mcp-title">Set up MCP ${icon('chevron')}</a><a class="link" href="#agent-files-title">Browse catalog files ${icon('chevron')}</a></nav>
</header>
<section class="section agent-setup" aria-labelledby="agent-mcp-title">
<h2 id="agent-mcp-title">Connect with MCP</h2>
<p class="prose">Run the server on your machine with Node.js 20 or later. Fieldbook does not host an MCP endpoint.</p>
<div class="agent-step">
<h3>Clone Fieldbook and build the catalog</h3>
${codeBlock(MCP_SETUP.clone, 'Clone and build', 'agent-clone')}
</div>
<div class="agent-step">
<h3>Choose your client</h3>
<p class="prose">Replace <code>${PLACEHOLDER}</code> with the path to your clone.</p>
<div class="segmented" role="tablist" aria-label="MCP client" data-mcp-clients>${tabs}<span class="segmented-thumb" aria-hidden="true"></span></div>
${panels}
</div>
<div class="agent-example"><strong>Example request</strong><p>“Find a Fieldbook skill for reviewing a pull request without running commands.”</p></div>
</section>
<section class="section agent-files-section" aria-labelledby="agent-files-title">
<h2 id="agent-files-title">Catalog files</h2>
<p class="prose">Share one of these links with your agent.</p>
<ul class="agent-files">${files.map(([href, description]) => `<li><a class="link" href="${href}"><code>${href.slice(1)}</code>${icon('chevron')}</a><p>${description}</p></li>`).join('')}</ul>
</section>
<section class="section agent-reference" aria-label="MCP reference">
<details class="fold fold-lg">
<summary><h2 id="agent-tools-title">Tools and resources</h2>${icon('plus')}</summary>
<div class="fold-body"><p class="prose">Search accepts up to ${LIMITS.query} characters and returns at most ${LIMITS.results} results.</p><ul class="agent-tools">${tools}<li><h3><code>${esc(RESOURCES[0].uri)}</code></h3><p>${esc(RESOURCES[0].description)}</p></li></ul></div>
</details>
<details class="fold fold-lg">
<summary><h2 id="agent-protocol-title">Protocol details</h2>${icon('plus')}</summary>
<div class="fold-body"><ul class="bullets"><li><strong>${LEGACY_VERSIONS.join(', ')}</strong> support initialization, ping, tools and resources.</li><li><strong>${MODERN_VERSIONS.join(', ')}</strong> supports stateless requests with <code>_meta</code> and <code>server/discover</code>.</li><li>Transport is stdio, with one JSON-RPC message per line.</li></ul><p class="prose">Server <code>${esc(SERVER_INFO.name)}</code>, version ${esc(SERVER_INFO.version)}. <a class="inline-link" href="https://github.com/AaravKashyap12/fieldbook/blob/main/scripts/mcp.mjs">Read the source</a>.</p></div>
</details>
<details class="fold fold-lg">
<summary><h2 id="agent-limits-title">Updates and review limits</h2>${icon('plus')}</summary>
<div class="fold-body"><ul class="bullets">${LIMITATIONS.slice(1).map(l => `<li>${esc(l)}</li>`).join('')}</ul><p class="prose"><a class="inline-link" href="/review/">How Fieldbook reviews skills</a></p></div>
</details>
</section>
</main>`;
}

const line = s => String(s ?? '').replace(/\s+/g, ' ').trim();

export function llmsTxt({ origin, site, available, paused, guides, stages, articles }) {
  const u = path => origin + path;
  return `# ${site.name}

> ${line(site.description)} ${available} available skills and ${paused} paused listings, each with a source note, access labels and review status.

Fieldbook is a directory, not a package registry: each skill installs from its author's repository with the Skills CLI. Before recommending a skill, read its listing and source.

- A review is not a security audit or a guarantee. Automated scans cover SKILL.md only, not referenced files or runtime behavior.
- Paused listings have no install command (\`install\` is null in the JSON).
- Install counts come from skills.sh and measure use, not quality.
- Fieldbook does not host an MCP endpoint. A read-only stdio server ships in the repository for local use.

## Catalog

- [Directory as JSON](${u('/index.json')}): every listing with review status, source revision and install command (null when paused)
- [Full catalog in Markdown](${u('/llms-full.txt')}): available listings grouped by stage
- [Agent discovery](${u('/agents.json')}): machine-readable description of these files and the local MCP server
- [Skill finder](${u('/skills/')}): filter by task, stack and what a skill can touch

## Guides

${guides.map(g => `- [${g.name}](${u(`/tasks/${g.slug}/`)}): ${line(g.description)}`).join('\n')}
- [How Fieldbook reviews skills](${u('/review/')}): what is checked and what a review does not mean
- [Kits](${u('/kits/')}): small sets of skills for one kind of task
${articles.map(a => `- [${a.title}](${u(`/articles/${a.slug}/`)}): ${line(a.description)}`).join('\n')}

## Agents

- [Fieldbook for agents](${u('/agents/')}): local MCP server setup, tools, protocol support and limits

## Optional

${stages.map(c => `- [${c.name}](${u(`/c/${c.slug}/`)}): ${line(c.blurb)}`).join('\n')}
- [New skills feed](${u('/feed.xml')}): RSS
`;
}

export function llmsFull({ origin, site, entries, stages, generatedAt }) {
  const available = entries.filter(e => !e.paused);
  const paused = entries.filter(e => e.paused);
  const listing = e => {
    const review = e.retained ? `last good scan ${e.review.checkedAt} (latest fetch failed; current upstream content unverified)` : `scanned ${e.review.checkedAt}`;
    const revision = e.revision ? `pinned to commit ${e.revision}` : 'unpinned (installs the current upstream version)';
    return `### ${line(e.name)}

- ID: ${e.id}
- Page: ${origin}${e.url}
- Author: ${line(e.author.name)} · Licence: ${line(e.license)}
- Summary: ${line(e.summary)}
- Can touch: ${accessText(e)}
- Review: ${review}; ${revision}${e.readAt ? `; read in full ${e.readAt}` : ''}
- Install: \`${e.install}\`
`;
  };
  return `# ${site.name}: full catalog

> ${available.length} available listings and ${paused.length} paused, generated ${generatedAt.slice(0, 10)}. Source: ${origin}/index.json

A review is not a security audit or a guarantee. Automated scans cover SKILL.md only. Read each skill's source and referenced files before installing. Install commands are text: copying one does not run it. Access labels describe what the instructions ask for; they are not enforced permissions.

${stages.map(c => {
    const list = available.filter(e => e.category === c.slug).sort((a, b) => (b.stats.installs ?? -1) - (a.stats.installs ?? -1) || a.name.localeCompare(b.name));
    return list.length ? `## ${c.name}\n\n${line(c.blurb)}\n\n${list.map(listing).join('\n')}` : '';
  }).filter(Boolean).join('\n')}
## Paused listings

These listings have no install command until a new review clears them.

${paused.length ? paused.map(e => `- ${line(e.name)} (${e.id}): ${line(e.reviewReason)} ${origin}${e.url}`).join('\n') : '- None.'}
`;
}

export function agentsJson({ origin, site, available, paused, generatedAt }) {
  return {
    name: site.name, url: `${origin}/`, description: site.description, generatedAt,
    documentation: `${origin}/agents/`,
    llms: `${origin}/llms.txt`, llmsFull: `${origin}/llms-full.txt`,
    catalog: { url: `${origin}/index.json`, mediaType: 'application/json', availableCount: available, pausedCount: paused, pausedInstall: null },
    mcp: {
      hosted: false, transport: 'stdio', readOnly: true,
      command: 'node', args: ['scripts/mcp.mjs'],
      setup: 'Clone https://github.com/AaravKashyap12/fieldbook, run npm run build, then start node with the absolute path to scripts/mcp.mjs.',
      source: 'https://github.com/AaravKashyap12/fieldbook/blob/main/scripts/mcp.mjs',
      protocolVersions: [...MODERN_VERSIONS, ...LEGACY_VERSIONS],
      tools: TOOLS.map(t => ({ name: t.name, description: t.description, readOnly: true })),
      resources: RESOURCES.map(r => ({ uri: r.uri, mimeType: r.mimeType }))
    },
    limitations: [...LIMITATIONS, ...NOTES.slice(2)]
  };
}
