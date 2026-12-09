// Agent discovery files, the /agents/ page and the home directory preview.
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { loadContent } from './lib/data.mjs';
import { SITE } from './lib/shell.mjs';
import { TOOLS, SUPPORTED_VERSIONS } from './lib/mcp-core.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = path.join(root, 'dist');
const read = file => readFile(path.join(dist, file), 'utf8');
const decode = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const { entries, categories } = await loadContent(root);
const available = entries.filter(e => !e.paused);
const paused = entries.filter(e => e.paused);
const exists = async url => { const p = new URL(url).pathname; const f = path.join(dist, decodeURIComponent(p)); const info = await stat(f).catch(() => null); return info && (info.isFile() || !!(await stat(path.join(f, 'index.html')).catch(() => null))); };

// ---------------------------------------------------------------- llms.txt
const llms = await read('llms.txt');
assert.ok(llms.startsWith(`# ${SITE.name}\n\n> `), 'llms.txt opens with an H1 and a summary blockquote');
for (const h of ['## Catalog', '## Guides', '## Agents', '## Optional']) assert.ok(llms.includes(`\n${h}\n`), `llms.txt has ${h}`);
assert.ok(llms.includes('not a security audit or a guarantee'), 'llms.txt states the review limit');
assert.ok(llms.includes('does not host an MCP endpoint'), 'llms.txt does not imply a hosted server');
assert.ok(llms.includes(`${available.length} available skills and ${paused.length} paused`), 'llms.txt counts are accurate');
const links = [...llms.matchAll(/\]\((https?:\/\/[^)]+)\)/g)].map(m => m[1]);
assert.ok(links.length >= 10);
for (const link of links) { assert.ok(link.startsWith(SITE.origin + '/'), `${link}: local link`); assert.ok(await exists(link), `${link}: generated target exists`); }

// ---------------------------------------------------------------- llms-full.txt
const full = await read('llms-full.txt');
for (const e of available) {
  assert.ok(full.includes(`- ID: ${e.id}\n`), `${e.id}: listed in llms-full.txt`);
  assert.ok(full.includes(`- Install: \`${e.install}\``), `${e.id}: exact install command`);
}
for (const e of paused) {
  assert.ok(full.includes(`(${e.id})`), `${e.id}: paused listing named`);
  assert.ok(!full.includes(e.install), `${e.id}: paused install command omitted`);
}
assert.equal((full.match(/^### /gm) || []).length, available.length, 'One entry per available listing');
assert.ok(full.includes('not a security audit or a guarantee'));

// ---------------------------------------------------------------- agents.json and index.json
const discovery = JSON.parse(await read('agents.json'));
assert.equal(discovery.mcp.hosted, false, 'No hosted MCP claim');
assert.equal(discovery.mcp.transport, 'stdio');
assert.equal(discovery.mcp.readOnly, true);
assert.deepEqual(discovery.mcp.protocolVersions, SUPPORTED_VERSIONS);
assert.deepEqual(discovery.mcp.tools.map(t => t.name), TOOLS.map(t => t.name));
assert.equal(discovery.catalog.availableCount, available.length);
assert.equal(discovery.catalog.pausedCount, paused.length);
for (const key of ['documentation', 'llms', 'llmsFull']) assert.ok(await exists(discovery[key]), `agents.json ${key} exists`);
assert.ok(await exists(discovery.catalog.url));
await stat(path.join(root, discovery.mcp.args[0]));
const index = JSON.parse(await read('index.json'));
const legacyKeys = ['id', 'name', 'url', 'author', 'repository', 'path', 'tasks', 'stack', 'source', 'category', 'summary', 'license', 'access', 'install', 'original', 'installs', 'today', 'week', 'stars', 'addedAt', 'reviewedAt', 'sourceRevision', 'scannedSource', 'reviewRetained', 'reviewStatus', 'paused'];
for (const s of index.skills) {
  for (const key of legacyKeys) assert.ok(Object.hasOwn(s, key), `${s.id}: index.json keeps ${key}`);
  assert.ok(categories.some(c => c.slug === s.categorySlug && c.name === s.category), `${s.id}: categorySlug matches category`);
}

// ---------------------------------------------------------------- /agents/ page
const agents = await read('agents/index.html');
assert.ok(agents.includes('Fieldbook does not host an MCP endpoint'), 'Agents page is explicit that nothing is hosted');
assert.ok(!/https?:\/\/[^"\s<]*\/(?:mcp|sse)(?:[/"?#\s<]|$)/.test(agents), 'No remote MCP URL is advertised');
for (const id of ['agent-clone', 'agent-claude', 'agent-codex', 'agent-json']) assert.ok(agents.includes(`data-copy="${id}"`) && agents.includes(`id="${id}"`), `${id}: copyable`);
const block = id => decode(agents.match(new RegExp(`<pre id="${id}"[^>]*><code>([\\s\\S]*?)</code></pre>`))[1]);
const config = JSON.parse(block('agent-json'));
assert.equal(config.mcpServers.fieldbook.command, 'node');
assert.ok(config.mcpServers.fieldbook.args[0].endsWith('/scripts/mcp.mjs'));
assert.match(block('agent-claude'), /^claude mcp add fieldbook -- node "\/[^"]+\/scripts\/mcp\.mjs"$/, 'Claude Code command quotes the absolute path');
assert.match(block('agent-codex'), /^\[mcp_servers\.fieldbook\]\ncommand = "node"\nargs = \["\/[^"]+\/scripts\/mcp\.mjs"\]$/);
for (const t of TOOLS) assert.ok(new RegExp(`<code(?: [^>]*)?>${t.name}</code>`).test(agents), `${t.name}: documented`);
for (const v of SUPPORTED_VERSIONS) assert.ok(agents.includes(v), `${v}: documented`);

// The initial notebook uses the same catalog as client updates.
const home = await read('index.html');
assert.ok(home.includes('data-book-tabs') && !home.includes('data-stage-index'), 'The notebook is the homepage stage browser');
assert.ok(home.includes('id="agents-band-title"'), 'Visible For agents entry');
assert.ok(home.includes('<link rel="alternate" type="application/json"') && home.includes('href="/llms.txt"'), 'Alternate discovery metadata');

const catalog = JSON.parse(await read('data/catalog.json'));
assert.equal(catalog.skills.length, index.skills.length);
const skillsById = new Map(catalog.skills.map(skill => [skill.id, skill]));
assert.equal(skillsById.size, index.skills.length);
for (const entry of index.skills) {
  const skill = skillsById.get(entry.id);
  assert.equal(skill.path, new URL(entry.url).pathname);
  assert.equal(skill.stage, entry.categorySlug);
  assert.equal(skill.paused, entry.paused);
  assert.equal(skill.install, entry.paused ? null : entry.install);
}

const ranked = [...available].sort((a, b) => (b.stats.installs ?? -1) - (a.stats.installs ?? -1) || a.name.localeCompare(b.name));
const rows = html => [...html.matchAll(/<article class="entry" data-id="([^"]+)">([\s\S]*?)<\/article>/g)];
const initial = rows(home.match(/data-sheet-list[^>]*>([\s\S]*?)<\/div>\s*<div class="install-strip"/)[1]);
const starters = [
  'mattpocock/skills/tdd', 'mattpocock/skills/diagnosing-bugs',
  'anthropics/skills/frontend-design', 'addyosmani/agent-skills/code-review-and-quality'
].filter(id => available.some(skill => skill.id === id && skill.revision && !skill.retained));
assert.deepEqual(initial.map(([, id]) => id), starters.length ? starters : ranked.slice(0, 4).map(e => e.id), 'The notebook opens with available, current starter picks');
const directory = await read('skills/index.html');
assert.deepEqual(rows(directory).slice(0, 4).map(([, id]) => id), ranked.slice(0, 4).map(e => e.id), 'The unfiltered directory still ranks by installs');
for (const [, id, body] of initial) {
  const skill = skillsById.get(id);
  assert.ok(!skill.paused, `${id}: available only`);
  assert.equal(decode(body.match(/data-copy-text="([^"]+)"/)[1]), skill.install, `${id}: exact install command`);
}
const desktopStages = home.match(/<ul class="mp-stages"[\s\S]*?<\/ul>/)[0];
const mobileStages = home.match(/<ul class="drawer-stages"[\s\S]*?<\/ul>/)[0];
for (const stage of catalog.stages) {
  const count = available.filter(e => e.category === stage.slug).length;
  assert.equal(stage.count, count);
  for (const links of [desktopStages, mobileStages]) {
    assert.ok(links.includes(`href="/c/${stage.slug}/"`), `${stage.slug}: navigation links straight to the stage page`);
    assert.ok(!links.includes(`href="/skills/?stage=${stage.slug}"`), `${stage.slug}: navigation avoids the filtered duplicate`);
  }
  const stagePage = await read(`c/${stage.slug}/index.html`);
  assert.ok(stagePage.includes(`href="/skills/?stage=${stage.slug}"`), `${stage.slug}: visitors can still refine in the finder`);
  assert.ok(home.includes(`data-book-stage="${stage.slug}"`), `${stage.slug}: notebook has a stage tab`);
}
const desktopTasks = home.match(/<ul class="mp-tasks"[\s\S]*?<\/ul>/)[0];
for (const task of ['fix-bug', 'write-tests', 'review-code', 'secure-app']) {
  assert.ok(desktopTasks.includes(`href="/tasks/${task}/"`), `${task}: menu links to the guide`);
}
assert.ok(desktopTasks.includes('href="/skills/?task=ui-design"'), 'Tasks without guides open the filtered finder');
assert.ok(home.includes('not a security audit or a guarantee') && home.includes('Copying a command does not run it'), 'Preview keeps the install disclaimers');

const routes = [
  ['index.html', null], ['skills/index.html', '/skills/'], ['kits/index.html', '/kits/'],
  ['agents/index.html', '/agents/'],
  ['review/index.html', '/review/'], ['updates/index.html', null],
  [`${available[0].url.slice(1)}index.html`, '/skills/']
];
for (const [route, current] of routes) {
  const html = await read(route);
  const header = html.match(/<header class="site-header"[\s\S]*?<\/header>/)[0];
  assert.equal((html.match(/data-mega>/g) || []).length, 1, `${route}: shared header only`);
  for (const label of ['Skills', 'Kits', 'Agents', 'Review']) {
    assert.ok(header.includes(`<span class="mega-label">${label}</span>`), `${route}: shared navigation has ${label}`);
  }
  const active = header.match(/<a class="mega-trigger[^"]*" href="([^"]+)"[^>]*aria-current="page"/)?.[1] ?? null;
  assert.equal(active, current, `${route}: current navigation section`);
  assert.ok(html.includes('<a href="/agents/">For agents</a>'), `${route}: footer link`);
}
const serve = await readFile(path.join(root, 'scripts/serve.mjs'), 'utf8');
assert.ok(serve.includes("'.json':'application/json") && serve.includes("'.md':'text/markdown"), 'Local server sends JSON and Markdown types');
console.log(`Passed: llms.txt and llms-full.txt (${available.length} available, ${paused.length} paused), agents.json, catalog and install compatibility, agents setup, notebook and shared navigation.`);
