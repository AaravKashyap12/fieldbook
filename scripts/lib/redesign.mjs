import { SITE } from './shell.mjs';
import { esc, plural } from './util.mjs';
import { MCP_SETUP } from './agents.mjs';
import { SUPPORTED_VERSIONS } from './mcp-core.mjs';
import { listNote } from './parts.mjs';
import { kitAvailability } from './kits.mjs';
import { taskUrl } from './tasks.mjs';

// Fieldbook's own icon set (scripts/lib/icons.mjs), 1.5px stroke, plus a few Tabler outlines (MIT) for what it lacks.
const shapes = {
  chevron: '<path d="m9 6 6 6-6 6"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5L16 8Z"/>',
  terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3M13 15h4"/>',
  shield: '<path d="M12 3 5 6v5.5c0 4.2 2.9 7.9 7 9.5 4.1-1.6 7-5.3 7-9.5V6l-7-3Z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
  bug: '<rect x="7.5" y="7" width="9" height="13" rx="4.5"/><path d="M12 11v9M9.5 4.5 11 7M14.5 4.5 13 7M7.5 12H4M7.5 16H4.5M16.5 12H20M16.5 16h3"/>',
  review: '<circle cx="6" cy="6" r="2"/><circle cx="18" cy="18" r="2"/><path d="M6 8v6a4 4 0 0 0 4 4h6M18 16v-6a4 4 0 0 0-4-4H8"/>',
  gauge: '<path d="M4.5 17a8 8 0 1 1 15 0"/><path d="m12 15 4-5"/><circle cx="12" cy="15.5" r="1"/>',
  ship: '<path d="M20.5 3.5 3.5 10.2l6.8 2.9 2.9 6.8 7.3-16.4Z"/><path d="m10.3 13.1 4.3-4.3"/>',
  nodes: '<circle cx="12" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="M12 7v5M12 12l-5.6 5.3M12 12l5.6 5.3"/>',
  cloud: '<path d="M7.5 18.5h9.5a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.1 9.6 4.5 4.5 0 0 0 7.5 18.5Z"/>',
  database: '<ellipse cx="12" cy="6" rx="7" ry="2.8"/><path d="M5 6v12c0 1.55 3.13 2.8 7 2.8s7-1.25 7-2.8V6"/><path d="M5 12c0 1.55 3.13 2.8 7 2.8s7-1.25 7-2.8"/>',
  braces: '<path d="M8.5 4.5c-2 0-2.5 1-2.5 3v2c0 1.2-.7 2.5-2 2.5 1.3 0 2 1.3 2 2.5v2c0 2 .5 3 2.5 3M15.5 4.5c2 0 2.5 1 2.5 3v2c0 1.2.7 2.5 2 2.5-1.3 0-2 1.3-2 2.5v2c0 2-.5 3-2.5 3"/>',
  flask: '<path d="M9.5 3h5M10.5 3v5.5L5.2 17.8A2.1 2.1 0 0 0 7 21h10a2.1 2.1 0 0 0 1.8-3.2L13.5 8.5V3"/><path d="M7.4 14.5h9.2"/>',
  book: '<path d="M12 6C9 4 5 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-2-1-6-1-9 1Zm0 0v14"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  // Tabler Icons (MIT): coffee, brand-x, brand-linkedin, menu-2, x, share-2, link, arrow-up-right, corner-down-left
  coffee: '<path d="M3 14c.83.642 2.077 1.017 3.5 1 1.423.017 2.67-.358 3.5-1 .83-.642 2.077-1.017 3.5-1 1.423-.017 2.67.358 3.5 1"/><path d="M8 3a2.4 2.4 0 0 0-1 2 2.4 2.4 0 0 0 1 2"/><path d="M12 3a2.4 2.4 0 0 0-1 2 2.4 2.4 0 0 0 1 2"/><path d="M3 10h14v5a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6v-5"/><path d="M16.746 16.726a3 3 0 1 0 .252-5.555"/>',
  x: '<path d="M4 4l11.733 16h4.267L8.267 4H4"/><path d="M4 20l6.768-6.768m2.46-2.46L20 4"/>',
  linkedin: '<path d="M8 11v5"/><path d="M8 8v.01"/><path d="M12 16v-5"/><path d="M16 16v-3a2 2 0 1 0-4 0"/><path d="M3 7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  link: '<path d="m9 15 6-6"/><path d="m11 6 .463-.536a5 5 0 0 1 7.071 7.072l-.534.464"/><path d="m13 18-.397.534a5.068 5.068 0 0 1-7.127 0 4.972 4.972 0 0 1 0-7.071l.524-.463"/>',
  out: '<path d="M17 7 7 17"/><path d="M8 7h9v9"/>',
  enter: '<path d="M18 6v6a3 3 0 0 1-3 3H5l4-4m0 8-4-4"/>',
  reset: '<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 4v4.5h4.5"/>'
};
const icon = (name, cls = '') => `<svg class="icon${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[name] || shapes.book}</svg>`;
const stageIcon = { plan: 'compass', build: 'terminal', debug: 'bug', review: 'review', security: 'shield', performance: 'gauge', ship: 'ship', agents: 'nodes', cloud: 'cloud', data: 'database', languages: 'braces' };
const ghMark = '<svg class="icon gh" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg>';
const brandMark = '<svg class="brand-mark" viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="1.5" width="14" height="17" rx="2.5" fill="currentColor"/><path d="M6.5 1.5v17" stroke="var(--paper)" stroke-width="1.1"/><path d="M9.25 6.5h4.5M9.25 9.25h3" stroke="var(--paper)" stroke-width="1.3" stroke-linecap="round"/><path d="M14.75 1.5v17" stroke="var(--paper)" stroke-width=".9" opacity=".55"/></svg>';

export function buildDesign({ data, entries, categories, taxonomy, kitDefinitions, agents, guides, originals, traffic }) {
  const index = data;
  const REPO_URL = `https://github.com/${SITE.repo}`;
  const COFFEE = SITE.coffee;
  const loaded = new Map(entries.map(entry => [entry.id, entry]));
  const skills = data.skills.map(s => ({
    id: s.id, name: s.name, path: new URL(s.url).pathname, author: s.author,
    stage: s.categorySlug, stageName: s.category, summary: s.summary, access: s.access,
    accessKeys: loaded.get(s.id).access, read: !!loaded.get(s.id).readAt,
    install: s.install, original: s.original, source: s.source, installs: s.installs,
    addedAt: s.addedAt, today: s.today, week: s.week, tasks: s.tasks, stack: s.stack,
    paused: s.paused, reviewedAt: s.reviewedAt, unpinned: !s.sourceRevision,
    retained: s.reviewRetained
  }));
  const byId = new Map(skills.map(s => [s.id, s]));
  const available = skills.filter(s => !s.paused);
  const stages = categories.map(c => ({ ...c, count: available.filter(s => s.stage === c.slug).length }));
  const tasks = taxonomy.tasks.map(t => ({ ...t, count: available.filter(s => s.tasks.includes(t.slug)).length }));
  const kits = kitDefinitions.map(k => ({ ...k, steps: k.checklist || [], members: k.ids }));
  const compact = count => count == null ? '' : new Intl.NumberFormat('en', {
    notation: 'compact', maximumFractionDigits: count >= 1e6 ? 2 : 0
  }).format(count);
  const fmtDate = iso => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

  const glyph = s => `<span class="glyph${s.original ? ' is-original' : ''}" data-st="${s.stage}" aria-hidden="true">${icon(stageIcon[s.stage] || 'book')}</span>`;
  const accessTags = s => s.access.length ? `<span class="access">${esc(s.access.map((a, i) => i ? a.toLowerCase().replace('needs mcp', 'needs MCP') : a).join(', '))}</span>` : '<span class="tag-calm">Guidance only</span>';
  const copyBtn = (cmd, label, cls = 'copy') => `<button class="${cls}" type="button" data-copy-text="${esc(cmd)}" data-copied="Install command copied" aria-label="${esc(label)}" title="${esc(label)}">${icon('copy', 'i-copy')}${icon('check', 'i-done')}</button>`;

  function entry(s, { stage = true } = {}) {
    const flags = [s.original ? '<span class="flag">Fieldbook original</span>' : '', s.unpinned ? '<span class="flag flag-warn">Unpinned source</span>' : '', s.retained ? '<span class="flag flag-warn">Last good scan</span>' : ''].join('');
    return `<article class="entry" data-id="${esc(s.id)}">
  ${glyph(s)}
  <div class="entry-body">
    <h3 class="entry-name"><a href="${esc(s.path)}" translate="no">${esc(s.name)}</a></h3>
    <p class="entry-sum">${esc(s.summary)}</p>
    <p class="entry-meta"><span class="by">${esc(s.author)}</span>${stage ? `<span class="stage-name">${esc(stages.find(c => c.slug === s.stage)?.short || '')}</span>` : ''}${accessTags(s)}${s.installs != null ? `<span class="num" title="Recorded by skills.sh">${compact(s.installs)} installs</span>` : ''}${flags}</p>
  </div>
  ${s.install ? copyBtn(s.install, `Copy install command for ${s.name}`) : '<span class="paused">Paused</span>'}
</article>`;
  }

  // ---------------------------------------------------------------- chrome
  const nav = [['Skills', '/skills/', 'skills'], ['Kits', '/kits/', 'kits'], ['Agents', '/agents/', 'agents']];
  const dot = slug => `data-st="${slug}"`;
  const coffeeCup = `<svg class="icon cup" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="steam s1" d="M8 3a2.4 2.4 0 0 0-1 2 2.4 2.4 0 0 0 1 2"/><path class="steam s2" d="M12 3a2.4 2.4 0 0 0-1 2 2.4 2.4 0 0 0 1 2"/><path d="M3 10h14v5a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6v-5"/><path d="M16.746 16.726a3 3 0 1 0 .252-5.555"/></svg>`;
  const claudeCmd = MCP_SETUP.claude;

  // Mega menu panels (Radix NavigationMenu pattern: one shared viewport that morphs between panels).
  const megaSkills = () => `<div class="mega-panel mp-skills" id="mega-skills" data-mega-panel="skills" hidden>
  <div class="mp-col">
    <p class="mp-label">Stages of the work</p>
    <ul class="mp-stages" role="list">${stages.map(c => `<li><a href="/c/${c.slug}/" ${dot(c.slug)}><span class="glyph sm" ${dot(c.slug)} aria-hidden="true">${icon(stageIcon[c.slug])}</span><span>${esc(c.short)}</span><span class="n">${c.count}</span></a></li>`).join('')}</ul>
    <div class="mp-new"><p class="mp-label">Newest in the book</p>${[...available].filter(s => s.reviewedAt).sort((a, b) => String(b.reviewedAt).localeCompare(String(a.reviewedAt)) || a.name.localeCompare(b.name)).slice(0, 2).map(s => `<a href="${esc(s.path)}"><span class="glyph sm" ${dot(s.stage)} aria-hidden="true">${icon(stageIcon[s.stage])}</span><b translate="no">${esc(s.name)}</b><time datetime="${esc(String(s.reviewedAt).slice(0, 10))}">Reviewed ${fmtDate(s.reviewedAt)}</time></a>`).join('')}</div>
  </div>
  <div class="mp-col mp-side">
    <p class="mp-label">Start with a task</p>
    <ul class="mp-tasks" role="list">${['ui-design', 'motion-design', 'game-development', 'work-with-files', 'fix-bug', 'write-tests', 'review-code', 'secure-app', 'speed-up', 'ship-release'].map(t => tasks.find(x => x.slug === t)).map(t => `<li><a href="${taskUrl(t.slug)}">${esc(t.name)}<span class="n">${t.count}</span></a></li>`).join('')}</ul>
    <a class="mp-feature" href="/skills/"><span class="mp-f-title">Open the directory${icon('chevron')}</span><span class="mp-f-sub">Filter ${available.length} skills by stage, task and what they may touch.</span></a>
  </div>
</div>`;
  const megaKits = () => `<div class="mega-panel mp-kits" id="mega-kits" data-mega-panel="kits" hidden>
  <a class="mp-kit-feature" href="/kits/${featuredKit.slug}/">
    <span class="mkf-page" aria-hidden="true">${featuredKit.steps.slice(0, 4).map(s => `<span class="mkf-line"><span class="mkf-box"></span>${esc(s.title)}</span>`).join('')}</span>
    <span class="mp-f-title">${esc(featuredKit.name)}${icon('chevron')}</span><span class="mp-f-sub">${esc(featuredKit.blurb)}</span>
    <span class="mkf-foot"><span>${plural(featuredKit.steps.length, 'step')}</span><span>Ticks stay in this browser</span></span>
  </a>
  <div class="mp-col">
    <p class="mp-label">Checklists</p>
    <ul class="mp-kits-list" role="list">${checklistKits.filter(k => k !== featuredKit).slice(0, 5).map(k => `<li><a href="/kits/${k.slug}/" data-kit-progress="${k.slug}" data-steps="${k.steps.length}"><span class="mk-name">${esc(k.name)}</span><span class="mk-meta"><span data-kit-done></span>${plural(k.steps.length, 'step')}</span></a></li>`).join('')}</ul>
    <a class="mp-all" href="/kits/">All ${kits.length} kits${icon('chevron')}</a>
  </div>
</div>`;
  const megaAgents = () => `<div class="mega-panel mp-agents" id="mega-agents" data-mega-panel="agents" hidden>
  <div class="mp-col">
    <p class="mp-label">Connect with MCP</p>
    <p class="mp-text">A read-only server you run locally. Two tools: <code translate="no">search_skills</code> and <code translate="no">get_skill</code>.</p>
    <div class="mp-cmd"><code translate="no">${esc(claudeCmd)}</code>${copyBtn(claudeCmd, 'Copy the Claude Code command')}</div>
    <a class="mp-all" href="/agents/">Setup for every client${icon('chevron')}</a>
  </div>
  <div class="mp-col mp-side">
    <p class="mp-label">Plain files</p>
    <ul class="mp-files" role="list"><li><a href="/llms.txt" translate="no">llms.txt</a><span>Short index</span></li><li><a href="/llms-full.txt" translate="no">llms-full.txt</a><span>Every listing</span></li><li><a href="/index.json" translate="no">index.json</a><span>Full catalog</span></li></ul>
  </div>
</div>`;

  const header = active => `<a class="skip" href="#main">Skip to content</a>
<header class="site-header" data-header>
  <div class="wrap header-row">
    <a class="brand" href="/" aria-label="Fieldbook home">${brandMark}<span translate="no">Fieldbook</span></a>
    <nav class="mega" aria-label="Main" data-mega>
      <ul class="mega-list" role="list">
        ${nav.map(([l, h, k]) => `<li><a class="mega-trigger" href="${h}" data-mega-trigger="${k}" aria-expanded="false" aria-controls="mega-${k}"${active === k ? ' aria-current="page"' : ''}><span class="mega-label">${l}</span><svg class="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="m3 4.5 3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></a></li>`).join('')}
        <li><a class="mega-trigger plain" href="/review/"${active === 'review' ? ' aria-current="page"' : ''}><span class="mega-label">Review</span></a></li>
      </ul>
      <span class="mega-hover" aria-hidden="true" data-mega-hover></span>
      <div class="mega-viewport" data-mega-viewport>
        <span class="mega-caret" aria-hidden="true" data-mega-caret></span>
        <div class="mega-stage" data-mega-stage>${megaSkills()}${megaKits()}${megaAgents()}</div>
      </div>
    </nav>
    <div class="header-tools">
      <button class="search-trigger" type="button" data-palette-open aria-label="Search skills, kits and pages" aria-keyshortcuts="Meta+K Control+K /">${icon('search')}<span class="st-label">Search skills</span><kbd class="st-kbd" data-mod>⌘K</kbd></button>
      <a class="tool coffee" href="${COFFEE}" rel="noopener" target="_blank" aria-label="Buy me a coffee" data-tip="Buy me a coffee">${coffeeCup}<span class="coffee-label">Support</span></a>
      <a class="tool icon-only" href="${REPO_URL}" rel="noopener" target="_blank" aria-label="Fieldbook on GitHub" data-tip="Fieldbook on GitHub">${ghMark}</a>
      <button class="tool icon-only theme-toggle" type="button" data-theme-toggle aria-label="Switch to dark theme" data-tip="Switch theme">${icon('moon', 'i-moon')}${icon('sun', 'i-sun')}</button>
      <button class="tool icon-only menu-btn" type="button" data-drawer-open="menu" aria-label="Open menu" aria-haspopup="dialog">${icon('menu')}</button>
    </div>
  </div>
</header>`;

  const footer = () => `<footer class="site-footer">
  <div class="wrap">
    <div class="foot-grid">
      <div class="foot-brand">
        <a class="brand" href="/">${brandMark}<span translate="no">Fieldbook</span></a>
        <p>Reviewed skills for coding agents. Every listing keeps its own author, repository and licence.</p>
        <p class="if-found">If found, please return to <a href="${REPO_URL}" rel="noopener" target="_blank" translate="no">github.com/AaravKashyap12/fieldbook</a></p>
      </div>
      <nav class="foot-col" aria-label="Explore"><h2>Explore</h2>
        <a href="/skills/">Skills directory</a><a href="/kits/">Kits</a><a href="/agents/">For agents</a><a href="/review/">How review works</a><a href="/updates/">Updates</a></nav>
      <nav class="foot-col" aria-label="Data"><h2>Data</h2>
        <a href="/llms.txt" translate="no">llms.txt</a><a href="/index.json" translate="no">index.json</a><a href="/feed.xml">RSS feed</a></nav>
      <div class="foot-col"><h2>Support</h2>
        <a class="coffee-link" href="${COFFEE}" rel="noopener" target="_blank">${icon('coffee')}Buy me a coffee</a>
        <a href="${REPO_URL}" rel="noopener" target="_blank">${ghMark}Source on GitHub</a>
        <button class="foot-link" type="button" data-analytics-choices>Analytics choices</button></div>
    </div>
    <ul class="foot-metrics" aria-label="Fieldbook in numbers" role="list">
      <li><strong>${available.length.toLocaleString('en-US')}</strong> listed skills</li>
      <li><strong>${kits.length.toLocaleString('en-US')}</strong> kits</li>
      ${traffic ? `<li><strong>${traffic.visitors.toLocaleString('en-US')}</strong> visitors who opted in <small>through <time datetime="${traffic.through}">${fmtDate(traffic.through)}</time></small></li>` : ''}
    </ul>
    <div class="foot-base">
      <p class="built">Built by ${esc(SITE.author)}</p>
      <div class="socials">
        <button class="tool icon-only" type="button" data-redesign-sound aria-label="Interface sounds" data-tip="Interface sounds" aria-pressed="false">${icon('sound')}</button>
        <a href="${SITE.x}" rel="noopener" target="_blank" aria-label="Aarav on X" title="Aarav on X">${icon('x')}</a>
        <a href="${SITE.github}" rel="noopener" target="_blank" aria-label="Aarav on GitHub" title="Aarav on GitHub">${ghMark}</a>
        <a href="${SITE.linkedin}" rel="noopener" target="_blank" aria-label="Aarav on LinkedIn" title="Aarav on LinkedIn">${icon('linkedin')}</a>
      </div>
      <p class="fine">A review is not a security audit or a guarantee. Read what you install.</p>
    </div>
  </div>
</footer>`;

  const overlays = () => `<div class="palette" data-palette hidden>
  <div class="palette-scrim" data-palette-close></div>
  <div class="palette-panel" role="dialog" aria-modal="true" aria-label="Search Fieldbook">
    <div class="palette-field">${icon('search')}
      <input type="text" role="combobox" aria-label="Search Fieldbook" aria-expanded="true" aria-controls="palette-list" aria-autocomplete="list" placeholder="Search skills, kits and pages…" autocomplete="off" spellcheck="false" data-palette-input>
      <kbd>Esc</kbd></div>
    <div class="palette-list" id="palette-list" role="listbox" aria-label="Results" data-palette-list></div>
    <div class="palette-foot"><span><kbd>↑</kbd><kbd>↓</kbd> to move</span><span><kbd>↵</kbd> to open</span><span class="pf-copy"><kbd data-mod>⌘C</kbd> copies an install command</span></div>
  </div>
</div>
<div class="drawer" data-drawer="menu" hidden>
  <div class="drawer-scrim" data-drawer-close></div>
  <div class="drawer-panel" role="dialog" aria-modal="true" aria-label="Menu">
    <div class="drawer-handle" aria-hidden="true"></div>
    <div class="drawer-scroll">
      <p class="mp-label">Stages</p>
      <ul class="drawer-stages" role="list">${stages.map(c => `<li><a href="/c/${c.slug}/" ${dot(c.slug)}><span class="glyph sm" ${dot(c.slug)} aria-hidden="true">${icon(stageIcon[c.slug])}</span>${esc(c.short)}</a></li>`).join('')}</ul>
      <nav class="drawer-nav" aria-label="Main"><a href="/skills/">Skills directory${icon('chevron')}</a><a href="/kits/">Kits and checklists${icon('chevron')}</a><a href="/agents/">For agents${icon('chevron')}</a><a href="/review/">How review works${icon('chevron')}</a><a href="/updates/">Updates${icon('chevron')}</a></nav>
    </div>
    <div class="drawer-row">
      <a class="btn btn-quiet" href="${COFFEE}" rel="noopener" target="_blank">${icon('coffee')}Buy me a coffee</a>
      <button class="btn btn-quiet" type="button" data-theme-toggle>${icon('moon', 'i-moon')}${icon('sun', 'i-sun')}<span data-theme-label>Dark theme</span></button>
    </div>
    <button class="btn btn-ghost drawer-close" type="button" data-drawer-close>Close</button>
  </div>
</div>
<div class="toaster" aria-live="polite" aria-atomic="true" data-toaster></div>`;

  // ---------------------------------------------------------------- home
  const topInstalled = (list, n) => [...list].sort((a, b) => (b.installs ?? -1) - (a.installs ?? -1) || a.name.localeCompare(b.name)).slice(0, n);
  const starterPicks = [
    'mattpocock/skills/tdd',
    'mattpocock/skills/diagnosing-bugs',
    'anthropics/skills/frontend-design',
    'addyosmani/agent-skills/code-review-and-quality'
  ].map(id => byId.get(id)).filter(s => s && !s.paused && !s.unpinned && !s.retained);
  const frontSkills = starterPicks.length ? starterPicks : topInstalled(available, 4);
  const frontInstall = frontSkills[0]?.install || '';
  const heroTasks = ['ui-design', 'motion-design', 'game-development'].map(slug => tasks.find(t => t.slug === slug));
  const taskIcon = { 'ui-design': 'compass', 'motion-design': 'gauge', 'game-development': 'terminal' };
  const featuredKit = kits.find(k => k.slug === 'launch-week') || kits.find(k => k.steps.length);
  const checklistKits = kits.filter(k => k.steps.length);

  const agentMarks = agents.map(a => `<li><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${esc(a.path)}"/></svg><span translate="no">${esc(a.name)}</span></li>`).join('');

  const homeBody = `
<section class="hero wrap" aria-labelledby="hero-title">
  <div class="hero-copy">
    <h1 id="hero-title" class="display" data-enter>Reviewed skills for <mark class="hl">coding agents</mark>.</h1>
    <p class="lede" data-enter>Search by the job in front of you. Every listing says what the skill can touch, who wrote it and how to install it. Free to browse, with no account.</p>
    <form class="search" role="search" action="/skills/" method="get" data-hero-search data-enter>
      <label class="sr-only" for="hero-q">Search skills</label>
      ${icon('search', 'search-icon')}
      <input id="hero-q" name="q" type="search" placeholder="Search skills" autocomplete="off" spellcheck="false" enterkeyhint="search">
      <button class="scope" type="button" data-scope aria-label="Clear search filters" hidden><span data-scope-label></span>${icon('close')}</button>
      <kbd class="search-kbd" aria-hidden="true">/</kbd>
      <button class="btn btn-primary" type="submit">Search</button>
    </form>
    <div class="chips" role="group" aria-label="Start with a task" data-enter>
      ${heroTasks.map(t => `<a class="chip" href="/skills/?task=${t.slug}" aria-pressed="false" data-task="${t.slug}">${icon(taskIcon[t.slug])}<span>${esc(t.name)}</span><span class="chip-n">${t.count}</span></a>`).join('')}
    </div>
    <div class="head-actions hero-actions" data-enter>
      <a class="btn btn-primary" href="/kits/launch-week/">Prelaunch checklist${icon('chevron')}</a>
      <a class="btn btn-quiet" href="/skills/">Browse skills</a>
    </div>
    <p class="hero-note" data-enter><span class="live-dot" aria-hidden="true"></span>Install counts from skills.sh, updated ${index.statsFetchedAt ? fmtDate(index.statsFetchedAt) : 'when a snapshot is available'}<a href="/review/">How review works${icon('chevron')}</a></p>
  </div>
  <div class="hero-preview">
  <div class="book" data-enter>
    <div class="book-cover" aria-hidden="true"><span class="band"></span></div>
    <div class="book-tabs" role="group" aria-label="Turn to a stage" data-book-tabs>
      ${stages.map((c, i) => `<button class="book-tab" type="button" style="--i:${i}" ${dot(c.slug)} data-book-stage="${c.slug}" aria-pressed="false" aria-label="${esc(c.short)}" data-tip="${esc(c.short)}" data-tip-side="right">${icon(stageIcon[c.slug])}</button>`).join('')}
    </div>
    <section class="sheet" aria-labelledby="sheet-title" data-sheet>
      <svg class="stamp-mark" viewBox="0 0 120 120" aria-hidden="true"><defs><path id="stamp-arc" d="M60 60m-45 0a45 45 0 1 1 90 0a45 45 0 1 1-90 0"/></defs><circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="60" cy="60" r="33" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="1.5 3"/><text font-size="9" font-weight="560" fill="currentColor"><textPath href="#stamp-arc" textLength="280" lengthAdjust="spacing">read before listing  fieldbook.tech  coding agents  </textPath></text><text class="st-word" x="60" y="60" text-anchor="middle" font-size="21" fill="currentColor">Reviewed</text><path d="m50 68 7 6 13-13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <header class="sheet-head">
        <h2 id="sheet-title" class="hand" data-sheet-title>${starterPicks.length ? 'Start here' : 'Most installed'}</h2>
        <p class="sheet-count" data-sheet-count>${available.length} skills listed</p>
      </header>
      <div class="sheet-list" data-sheet-list aria-live="polite">
        ${frontSkills.map(s => entry(s)).join('')}
      </div>
      <div class="install-strip" data-install-strip${frontInstall ? '' : ' hidden'}>
        <span class="is-label">Install</span>
        <code translate="no" data-install-code title="${esc(frontInstall)}">${esc(frontInstall)}</code>
        ${copyBtn(frontInstall, 'Copy this install command', 'copy is-copy')}
      </div>
      <a class="sheet-more" href="/skills/" data-sheet-more>Open the directory${icon('chevron')}</a>
    </section>
  </div>
  ${listNote(entries.filter(e => !e.paused))}
  </div>
</section>

<div class="legacy-content home-guides">${guides}</div>

<section class="agents-strip wrap" aria-label="Works with your agent">
  <p>Install with the Skills CLI in the agent you already use.</p>
  <div class="marquee" data-marquee><ul>${agentMarks}</ul><ul aria-hidden="true">${agentMarks}</ul></div>
  <button class="marquee-toggle" type="button" data-marquee-toggle aria-pressed="false">Pause</button>
</section>

<section class="kits-home" aria-labelledby="kits-title">
  <div class="wrap">
    <div class="section-head">
      <h2 id="kits-title" class="h2">Checklists for the work around the code</h2>
      <p class="section-sub">Each kit is a short list of checks with the skill that helps on each step. Ticks stay in this browser.</p>
    </div>
    <div class="kits-layout">
      ${kitCard(featuredKit, true)}
      <ul class="kit-lines" role="list">
        ${checklistKits.filter(k => k !== featuredKit).slice(0, 6).map(k => `<li><a href="/kits/${k.slug}/" class="kit-line" data-kit-progress="${k.slug}" data-steps="${k.steps.length}">
          <span class="kl-name">${esc(k.name)}</span><span class="kl-blurb">${esc(k.blurb)}</span>
          <span class="kl-meta"><span class="kl-done" data-kit-done></span>${plural(k.steps.length, 'step')}${icon('chevron')}</span></a></li>`).join('')}
        <li><a href="/kits/" class="kit-line kit-line-all"><span class="kl-name">All ${kits.length} kits</span>${icon('chevron')}</a></li>
      </ul>
    </div>
  </div>
</section>

<section class="agent-band" aria-labelledby="agents-band-title">
  <div class="wrap agent-grid">
    <div class="agent-copy">
      <h2 id="agents-band-title" class="h2">Let your agent look things up</h2>
      <p>Fieldbook ships a small read-only MCP server you run on your machine, plus plain files any agent can read. Two tools: <code>search_skills</code> and <code>get_skill</code>.</p>
      <ul class="facts" role="list">
        <li>${icon('check')}Never installs a skill or runs a command</li>
        <li>${icon('check')}No hosted endpoint; stdio only</li>
        <li>${icon('check')}Results are as fresh as your last build</li>
      </ul>
      <div class="agent-actions"><a class="btn btn-invert" href="/agents/">Set up the MCP server${icon('chevron')}</a><a class="btn btn-ghost-invert" href="/llms.txt" translate="no">llms.txt</a><a class="btn btn-ghost-invert" href="/index.json" translate="no">index.json</a></div>
    </div>
    ${setupCard()}
  </div>
</section>

<div class="legacy-content home-originals">${originals}</div>

<section class="review-home wrap" aria-labelledby="promise-title">
  <div class="section-head">
    <h2 id="promise-title" class="h2">Checked before it is listed</h2>
    <p class="section-sub">Each mark records what was actually checked. Missing or failed checks pause a listing and remove its install command.</p>
    <div class="review-foot"><a class="link-strong" href="/review/">How review works${icon('chevron')}</a></div>
  </div>
  <ol class="stamps" role="list">
    <li><span class="stamp">${icon('book')}</span><h3>Source and licence</h3><p>The upstream repository, author and licence are on every listing.</p></li>
    <li><span class="stamp">${icon('search')}</span><h3>Automated scan</h3><p>The published <code>SKILL.md</code> is checked for frontmatter problems and scanner matches. Nothing is executed.</p></li>
    <li><span class="stamp">${icon('shield')}</span><h3>Access labels</h3><p>Edits code, runs commands, network, git, browser, MCP and subagents, named where the instructions ask for them.</p></li>
    <li><span class="stamp">${icon('check')}</span><h3>Read in full</h3><p>Shown only when Aarav has read every instruction file end to end.</p></li>
  </ol>
</section>`;

  function kitCard(k, featured = false) {
    const steps = k.steps;
    return `<article class="kit-card${featured ? ' is-featured' : ''}" data-kit="${k.slug}" data-kit-mini>
  <header class="kc-head">
    <div><h3 class="kc-title"><a href="/kits/${k.slug}/">${esc(k.name)}</a></h3><p class="kc-blurb">${esc(k.blurb)}</p></div>
    <p class="kc-progress" data-progress-label>${plural(steps.length, 'step')}</p>
  </header>
  <ol class="mini-steps" role="list">
    ${steps.map((st, i) => `<li><label class="tick-row"><input type="checkbox" data-step="${esc(st.id)}"><span class="tick" aria-hidden="true"><svg viewBox="0 0 20 20"><path d="m5 10.5 3.2 3.2L15 7"/></svg></span><span class="tick-label">${esc(st.title)}</span></label></li>`).join('')}
  </ol>
  <footer class="kc-foot"><a class="link-strong" href="/kits/${k.slug}/">Open the checklist${icon('chevron')}</a><span class="kc-skills">${plural(k.members.length, 'skill')}</span></footer>
</article>`;
  }

  function setupCard() {
    const clients = [
      ['claude', 'Claude Code', 'Terminal'],
      ['codex', 'Codex', '~/.codex/config.toml'],
      ['json', 'Other clients', 'mcpServers JSON'],
    ];
    return `<div class="setup" data-tabs>
<div class="setup-tabs" role="tablist" aria-label="Agent client">${clients.map(([id, label], i) => `<button role="tab" id="t-${id}" aria-controls="p-${id}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" type="button">${esc(label)}</button>`).join('')}<span class="tab-thumb" aria-hidden="true"></span></div>
${clients.map(([id, , file], i) => `<div class="setup-panel" role="tabpanel" id="p-${id}" aria-labelledby="t-${id}"${i ? ' hidden' : ''}>
  <div class="code-head"><span translate="no">${esc(file)}</span><button class="copy copy-text" type="button" data-copy="agent-${id}" aria-label="Copy ${esc(file)} configuration">${icon('copy', 'i-copy')}${icon('check', 'i-done')}</button></div>
  <pre id="agent-${id}" tabindex="0"><code>${esc(MCP_SETUP[id])}</code></pre>
</div>`).join('')}
<p class="setup-note">Build the catalog first with <code>npm run build</code> in your clone, then replace the path with yours.</p>
</div>`;
  }

// ---------------------------------------------------------------- directory
  function option(name, value, label, style = 'opt') {
    return `<label class="${style}"><input type="checkbox" name="${name}" value="${esc(value)}" data-label="${esc(label)}"><span>${esc(label)}</span></label>`;
  }
  const directoryBody = `
<section class="wrap page-head dir-head">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a>${icon('chevron')}<span aria-current="page">Skills</span></nav>
  <h1 class="display-2">Skills directory</h1>
  <p class="lede">Find a skill by task, stack or the access it needs.</p>
</section>
<section class="wrap dir" data-directory>
  <aside class="facets" aria-label="Filters" data-facets>
    <form data-facet-form>
      <fieldset><legend>Task</legend>
        <div class="task-pills">${tasks.filter(t => t.count).map(t => option('task', t.slug, t.name, 'pill')).join('')}</div>
      </fieldset>
      <fieldset><legend>Only skills that</legend>
        ${[['guidance', 'Give guidance only'], ['no-commands', 'Run no commands'], ['no-edits', 'Make no code edits'], ['no-network', 'Use no network'], ['no-mcp', 'Need no MCP server']].map(([v,l]) => option('limit', v, l)).join('')}
      </fieldset>
      <fieldset><legend>Stage</legend>
        ${stages.map(c => `<label class="opt"><input type="checkbox" name="stage" value="${c.slug}" data-label="${esc(c.short)}"><span>${esc(c.short)}</span><span class="n" data-count-stage="${c.slug}">${c.count}</span></label>`).join('')}
      </fieldset>
      <details class="fold stack-options"><summary>Stack</summary>
        ${option('stack', 'any', 'General skills only')}
        ${taxonomy.stacks.filter(t => available.some(s => s.stack.includes(t.slug))).map(t => option('stack', t.slug, t.name)).join('')}
      </details>
      <fieldset><legend>Source</legend>
        ${[['original', 'Fieldbook originals'], ['official', 'Official maintainers'], ['community', 'Community'], ['read', 'Read in full']].map(([v,l]) => option('source', v, l)).join('')}
      </fieldset>
    </form>
  </aside>
  <div class="results">
    <form class="search search-sm dir-search" role="search" action="/skills/" data-dir-search>
      <label class="sr-only" for="dir-q">Search skills</label>
      ${icon('search', 'search-icon')}<input id="dir-q" name="q" type="search" placeholder="Search skills" autocomplete="off" spellcheck="false" enterkeyhint="search">
    </form>
    <div class="results-bar">
      <div class="results-tools">
        <button class="btn btn-quiet filters-btn" type="button" data-drawer-open="filters">${icon('filter')}Filters<span class="badge" data-filter-badge hidden></span></button>
        <label class="sort"><span class="sr-only">Sort skills</span><select data-sort><option value="match">Best match</option><option value="installs" selected>Most installed</option><option value="today">Rising today</option><option value="week">Rising this week</option><option value="added">Newest</option><option value="name">A to Z</option></select></label>
      </div>
    </div>
    <div class="active-filters" data-active-filters></div>
    <p class="results-count" aria-live="polite" data-results-count>${available.length} skills</p>
    ${listNote(entries.filter(e => !e.paused))}
    <div class="entries" data-results>${topInstalled(available, available.length).map(s => entry(s)).join('')}</div>
    <div class="empty" data-empty hidden><h2>No skills found</h2><p>Try a tool name like Playwright, or start again with a task.</p><button class="btn btn-quiet" type="button" data-clear>Reset search and filters</button></div>
    <button class="btn btn-quiet more-btn" type="button" data-more hidden>Show more</button>
  </div>
</section>
<div class="drawer" data-drawer="filters" hidden>
  <div class="drawer-scrim" data-drawer-close></div>
  <div class="drawer-panel tall" role="dialog" aria-modal="true" aria-labelledby="filters-title">
    <div class="drawer-handle" aria-hidden="true"></div>
    <h2 class="filter-title" id="filters-title" tabindex="-1" data-drawer-focus>Filters</h2>
    <div class="drawer-slot" data-facet-slot></div>
    <div class="drawer-row"><button class="btn btn-quiet" type="button" data-clear>Clear</button><button class="btn btn-primary" type="button" data-drawer-close data-show-results>Show results</button></div>
  </div>
</div>`;

  // ---------------------------------------------------------------- kits
  const kitsIndexBody = `
<section class="wrap page-head">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a>${icon('chevron')}<span aria-current="page">Kits</span></nav>
  <h1 class="display-2">Kits</h1>
  <p class="lede">Short checklists for launches, incidents, reviews and database changes. Each step names the skill that helps and what to record.</p>
</section>
<section class="wrap kit-grid">
  ${kits.map(k => k.steps.length ? kitCard(k) : `<article class="kit-card is-bundle"><header class="kc-head"><div><h3 class="kc-title"><a href="/kits/${k.slug}/">${esc(k.name)}</a></h3><p class="kc-blurb">${esc(k.blurb)}</p></div><p class="kc-progress">${plural(k.members.length, 'skill')}</p></header>
  <ul class="bundle" role="list">${k.members.map(id => byId.get(id)).map(s => `<li>${glyph(s)}<span translate="no">${esc(s.name)}</span></li>`).join('')}</ul>
  <footer class="kc-foot"><a class="link-strong" href="/kits/${k.slug}/">Open the kit${icon('chevron')}</a><span class="kc-skills">${kitAvailability(k)}</span></footer></article>`).join('')}
</section>`;

  function kitBody(k) {
    const members = k.members.map(id => byId.get(id));
    const allCmd = members.filter(s => s.install).map(s => s.install).join('\n');
    const steps = k.steps;
    const kitUrl = `${SITE.origin}/kits/${k.slug}/`;
    const checklist = [
      `# ${k.name}`, '', ...steps.map(st => `- [ ] ${st.title}. ${st.evidence}`),
      '', '## Notes for the handoff', '', '- Project or preview link', '- What I found', '- What still needs a check', '', kitUrl
    ].join('\n');
    const launchBrief = k.slug === 'launch-week' && steps.length ? [
      'Help me check this project before launch. Read the repository and start with the main user journey. Ask me for any test context you need before going further.',
      'Ask before running commands, editing files, installing skills, or contacting external services. Use only local or staging targets I approve and use test data. Do not deploy, run migrations, or change production settings.',
      'Use this checklist:',
      ...steps.map((step, index) => `${index + 1}. ${step.title}. ${step.evidence}`),
      'Mark each step Pass, Fail, Blocked, or Not applicable. Include evidence or explain what is missing. If part of a step does not apply, check the parts that do. End with the first thing I should check or fix. Keep secrets and private data out of the report.'
    ].join('\n\n') : '';
    const copyKitLink = `<button class="btn btn-quiet" type="button" data-copy-text="${kitUrl}" data-copied="Kit link copied">${icon('link')}Copy kit link</button>`;
    return `
<section class="wrap page-head kit-head">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/kits/">Kits</a>${icon('chevron')}<span aria-current="page">${esc(k.name)}</span></nav>
  <div class="kit-title-row">
    <div>
      <h1 class="display-2">${esc(k.name)}</h1>
      <p class="lede">${esc(k.blurb)}</p>
      ${steps.length ? '' : `<p class="fine-print">${kitAvailability(k)}</p>`}
      ${launchBrief ? '<p class="section-sub">Paste the prompt into your agent or work through the steps yourself.</p>' : steps.length ? '<p class="section-sub">Tick each step after you check it. Ticks stay in this browser.</p>' : ''}
    </div>
    <div class="kit-actions">
      ${launchBrief ? `<button class="btn btn-primary" type="button" data-copy="launch-brief-text" data-copied="Launch prompt copied">${icon('copy', 'i-copy')}${icon('check', 'i-done')}Copy prompt for your agent</button>` : steps.length ? `<a class="btn btn-quiet" href="#kit-handoff">Share progress${icon('chevron')}</a>` : copyKitLink}
    </div>
  </div>
  ${launchBrief ? `<details class="fold prompt-preview" id="launch-brief">
    <summary>Read the launch prompt</summary>
    <div class="code"><pre id="launch-brief-text" tabindex="0"><code>${esc(launchBrief)}</code></pre></div>
  </details>` : ''}
</section>
${steps.length ? `<section class="wrap kit-read" data-kit-page="${k.slug}" data-kit-checklist="${k.slug}">
  <code id="kit-checklist-copy" class="sr-only">${esc(checklist)}</code>
  <aside class="contents" aria-label="Contents">
    <div class="progress" data-progress>
      <p role="status" aria-atomic="true"><strong data-progress-done>0</strong> of ${steps.length} done</p>
      <div class="bar" role="progressbar" aria-label="Checklist progress" aria-valuemin="0" aria-valuemax="${steps.length}" aria-valuenow="0"><span></span></div>
      <button class="link-quiet" type="button" data-reset hidden>${icon('reset')}Start again</button>
      <p class="progress-note" data-kit-storage role="status" hidden>Progress stays on this page until you leave or reload.</p>
    </div>
    <h2 class="contents-title">Contents</h2>
    <ol role="list">${steps.map((st, i) => `<li><a href="#step-${esc(st.id)}" data-contents-step="${esc(st.id)}"><span class="ct-n">${i + 1}</span><span class="ct-t">${esc(st.title)}</span><span class="ct-dots" aria-hidden="true"></span><span class="ct-state" aria-hidden="true"></span></a></li>`).join('')}
      <li><a href="#kit-skills"><span class="ct-n"></span><span class="ct-t">Optional skills</span><span class="ct-dots" aria-hidden="true"></span><span class="ct-state">${members.length}</span></a></li></ol>
  </aside>
  <ol class="steps" role="list">
    ${steps.map((st, i) => { const s = st.skill ? byId.get(st.skill) : null; return `<li class="step" id="step-${esc(st.id)}">
      <h2 class="step-title"><label class="step-check" for="check-${esc(st.id)}">
        <input type="checkbox" id="check-${esc(st.id)}" data-step="${esc(st.id)}" aria-labelledby="title-${esc(st.id)}" aria-describedby="ev-${esc(st.id)}">
        <span class="tick tick-lg" aria-hidden="true"><svg viewBox="0 0 20 20"><path d="m5 10.5 3.2 3.2L15 7"/></svg></span>
        <span><span class="step-n hand">Step ${i + 1}</span><span class="step-name" id="title-${esc(st.id)}">${esc(st.title)}</span></span>
      </label></h2>
      <div class="step-body">
        <p class="step-ev" id="ev-${esc(st.id)}"><span class="ev-label">Evidence</span>${esc(st.evidence)}</p>
        ${s ? `<div class="step-skill">${glyph(s)}<div><a href="${esc(s.path)}" translate="no">${esc(s.name)}</a><span>${esc(s.summary)}</span></div>${s.paused ? '<span class="paused">Paused</span>' : ''}</div>` : ''}
      </div>
    </li>`; }).join('')}
  </ol>
</section>` : ''}
${steps.length ? `<section class="wrap kit-handoff" id="kit-handoff" aria-labelledby="kit-handoff-title">
  <h2 class="h3" id="kit-handoff-title">Share your progress</h2>
  <p class="section-sub">Copy your progress and add notes before sending it. Copy the kit link to share the checklist itself.</p>
  <div class="head-actions">
    <button class="btn btn-quiet" type="button" data-copy-checklist>${icon('copy', 'i-copy')}${icon('check', 'i-done')}Copy progress</button>
    ${copyKitLink}
  </div>
</section>` : ''}
${steps.length ? '<details class="wrap kit-skills fold" id="kit-skills"><summary>Optional skills and install commands</summary><div class="kit-skills-body">' : '<section class="wrap kit-skills" id="kit-skills" aria-labelledby="ks-title">'}
  <div class="section-head row">
    <div>${steps.length ? '' : '<h2 id="ks-title" class="h2">Skills in this kit</h2>'}<p class="section-sub">Choose the skills you need and read their source before installing.</p></div>
    ${allCmd ? `<button class="btn btn-quiet" type="button" data-copy-text="${esc(allCmd)}" data-copied="Install commands copied">${icon('copy', 'i-copy')}${icon('check', 'i-done')}Copy all commands</button>` : ''}
  </div>
  ${allCmd ? listNote(k.entries.filter(e => !e.paused)) : '<p class="fine-print">All skills in this kit are paused. Install commands are unavailable.</p>'}
  <div class="entries two">${members.map(s => entry(s)).join('')}</div>
${steps.length ? '</div></details>' : '</section>'}`;
  }

  // ---------------------------------------------------------------- agents
  const lookupPrompt = `Read ${SITE.origin}/llms.txt and follow the links for my task. If I haven't told you my task or stack, ask first. Recommend one available skill and link to its Fieldbook page. Explain why it fits, what it can access, and which review evidence is available. Ask me before installing anything.`;
  const agentsBody = `
<section class="wrap page-head agents-head">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a>${icon('chevron')}<span aria-current="page">Agents</span></nav>
  <h1 class="display-2">Fieldbook for coding agents</h1>
  <p class="lede">Ask your agent to find a skill for your project. If it can open links, paste the lookup prompt to get started.</p>
  <div class="head-actions">
    <button class="btn btn-primary" type="button" data-copy="agent-lookup-prompt" data-copied="Lookup prompt copied">${icon('copy', 'i-copy')}${icon('check', 'i-done')}Copy lookup prompt</button>
    <a class="btn btn-quiet" href="#setup">Set up MCP${icon('chevron')}</a>
  </div>
  <details class="fold prompt-preview">
    <summary>Read the lookup prompt</summary>
    <div class="code"><pre id="agent-lookup-prompt" tabindex="0"><code>${esc(lookupPrompt)}</code></pre></div>
  </details>
</section>
<section class="wrap doc" data-doc>
  <aside class="contents" aria-label="On this page">
    <h2 class="contents-title">On this page</h2>
    <ol role="list">
      <li><a href="#setup"><span class="ct-n">1</span><span class="ct-t">Clone and build</span><span class="ct-dots" aria-hidden="true"></span></a></li>
      <li><a href="#client"><span class="ct-n">2</span><span class="ct-t">Add it to your client</span><span class="ct-dots" aria-hidden="true"></span></a></li>
      <li><a href="#ask"><span class="ct-n">3</span><span class="ct-t">Ask your agent</span><span class="ct-dots" aria-hidden="true"></span></a></li>
      <li><a href="#tools"><span class="ct-n"></span><span class="ct-t">Tools</span><span class="ct-dots" aria-hidden="true"></span></a></li>
      <li><a href="#files"><span class="ct-n"></span><span class="ct-t">Plain files</span><span class="ct-dots" aria-hidden="true"></span></a></li>
      <li><a href="#limits"><span class="ct-n"></span><span class="ct-t">Limits</span><span class="ct-dots" aria-hidden="true"></span></a></li>
    </ol>
  </aside>
  <div class="doc-body">
    <section id="setup" class="doc-step">
      <p class="step-n hand">Step 1</p>
      <h2 class="h3">Clone Fieldbook and build the catalog</h2>
      <p>The server reads <code translate="no">dist/index.json</code> from your build. Use Node.js 20 or later. There are no packages to install.</p>
      <div class="code"><div class="code-head"><span>Terminal</span><button class="copy copy-text" type="button" data-copy="agent-clone" aria-label="Copy clone and build commands">${icon('copy', 'i-copy')}${icon('check', 'i-done')}</button></div><pre id="agent-clone" tabindex="0"><code>${esc(MCP_SETUP.clone)}</code></pre></div>
    </section>
    <section id="client" class="doc-step">
      <p class="step-n hand">Step 2</p>
      <h2 class="h3">Add the server to your client</h2>
      <p>Replace <code translate="no">/absolute/path/to/fieldbook</code> with the path to your clone. Start it with <code>node</code>, not <code>npm run</code>, because npm prints to stdout.</p>
      ${setupCard()}
    </section>
    <section id="ask" class="doc-step">
      <p class="step-n hand">Step 3</p>
      <h2 class="h3">Ask for a skill in plain words</h2>
      <p>Your agent calls <code translate="no">search_skills</code> with the words, task or stack you mention, then <code translate="no">get_skill</code> for the one you pick. The exchange below is an example of the shape, not a recorded session.</p>
      <div class="transcript" aria-label="Example exchange">
        <div class="tr-row tr-you"><span class="tr-who">You</span><p>Find a skill that helps me fix a flaky Playwright test.</p></div>
        <div class="tr-row tr-call"><span class="tr-who">Tool call</span><pre><code translate="no">search_skills({ "query": "flaky test", "task": "fix-bug", "limit": 3 })</code></pre></div>
        <div class="tr-row tr-result"><span class="tr-who">Returns</span><div class="tr-hits" data-transcript></div></div>
      </div>
    </section>
    <section id="tools" class="doc-step">
      <h2 class="h3">Tools</h2>
      <dl class="defs">
        <div><dt><code translate="no">search_skills</code></dt><dd>Words, <code>task</code>, <code>stack</code>, <code>stage</code>, <code>limit</code> up to 25 and <code>includePaused</code>. Read-only.</dd></div>
        <div><dt><code translate="no">get_skill</code></dt><dd>One listing by its <code translate="no">owner/repo/skill</code> id, with review notes and the install command. Read-only.</dd></div>
        <div><dt><code translate="no">fieldbook://catalog</code></dt><dd>A resource that returns the catalog JSON.</dd></div>
      </dl>
    </section>
    <details class="fold"><summary>MCP protocol versions</summary><p>${SUPPORTED_VERSIONS.join(', ')}. The server uses stdio with one JSON-RPC message per line.</p></details>
    <section id="files" class="doc-step">
      <h2 class="h3">Plain files</h2>
      <p>Any agent that can fetch a URL can read these. No server needed.</p>
      <ul class="file-list" role="list">
        <li><a href="/llms.txt" translate="no">/llms.txt</a><span>A short index of the site with its limits stated up front.</span></li>
        <li><a href="/llms-full.txt" translate="no">/llms-full.txt</a><span>Every available listing in Markdown, grouped by stage.</span></li>
        <li><a href="/index.json" translate="no">/index.json</a><span>The full catalog. <code>install</code> is <code>null</code> for paused listings.</span></li>
        <li><a href="/agents.json" translate="no">/agents.json</a><span>Describes these files and the local MCP server. Not a standard discovery format.</span></li>
      </ul>
    </section>
    <section id="limits" class="doc-step">
      <h2 class="h3">Limits</h2>
      <ul class="facts dark-safe" role="list">
        <li>${icon('check')}Fieldbook does not host an MCP endpoint. The server runs over stdio on your machine.</li>
        <li>${icon('check')}It never installs a skill, runs a command, writes a file or uses the network.</li>
        <li>${icon('check')}Paused listings always return <code>install: null</code>.</li>
        <li>${icon('check')}Results are only as fresh as your last build. A review is still not a security audit or a guarantee.</li>
      </ul>
    </section>
  </div>
</section>`;


  const wrap = active => ({ header: header(active), footer: footer(), overlays: overlays() });
  const catalog = { generatedAt: data.generatedAt, statsFetchedAt: data.statsFetchedAt, skills, stages, tasks, kits, stacks: taxonomy.stacks };
  return { wrap, catalog, home: homeBody, directory: directoryBody, kits: kitsIndexBody, kit: slug => kitBody(kits.find(k => k.slug === slug)), agents: agentsBody };
}
