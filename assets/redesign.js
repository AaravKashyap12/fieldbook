// Fieldbook site interactions.
import { compareMatches, defaultFinderSort } from './finder.js';
import { play, isEnabled, setEnabled } from './sound.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = {
  get: k => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => {
    try {
      if (v == null) localStorage.removeItem(k);
      else localStorage.setItem(k, v);
      return true;
    } catch { return false; }
  }
};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const compact = n => n == null ? '' : new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: n >= 1e6 ? 2 : 0 }).format(n);
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const ICON = {
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  kit: '<path d="M9 5h10M9 12h10M9 19h10"/><path d="m3.5 5 1.2 1.2L7 4M3.5 12l1.2 1.2L7 11M3.5 19l1.2 1.2L7 18"/>',
  page: '<path d="M12 6C9 4 5 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-2-1-6-1-9 1Zm0 0v14"/>',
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
  undo: '<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 4v4.5h4.5"/>'
};
const stageIcon = { plan: 'compass', build: 'terminal', debug: 'bug', review: 'review', security: 'shield', performance: 'gauge', ship: 'ship', agents: 'nodes', cloud: 'cloud', data: 'database', languages: 'braces' };
const icon = (n, cls = '') => `<svg class="icon${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n] || ICON.page}</svg>`;

let catalogPromise;
const catalog = () => (catalogPromise ||= fetch('/data/catalog.json').then(r => r.json()).then(d => {
  d.available = d.skills.filter(s => !s.paused);
  d.stageBy = Object.fromEntries(d.stages.map(c => [c.slug, c]));
  d.taskBy = Object.fromEntries(d.tasks.map(t => [t.slug, t]));
  d.stackBy = Object.fromEntries(d.stacks.map(t => [t.slug, t]));
  return d;
}));

// ------------------------------------------------------------------ search
const terms = q => q.toLowerCase().split(/\s+/).map(t => t.replace(/[^\p{L}\p{N}+#.-]/gu, '')).filter(Boolean);
function score(s, ts, d) {
  if (!ts.length) return 1;
  const name = s.name.toLowerCase(), sum = s.summary.toLowerCase();
  const extra = [s.author, s.stageName, s.id, ...s.access, ...s.stack, ...s.tasks.map(t => d.taskBy[t]?.name || t)].join(' ').toLowerCase();
  let total = 0;
  for (const t of ts) {
    const stem = t.length > 4 ? t.replace(/(ing|es|s)$/, '') : t;
    let v = 0;
    if (new RegExp(`\\b${escRe(stem)}`).test(name)) v = 10; else if (name.includes(stem)) v = 7;
    else if (sum.includes(stem)) v = 4; else if (extra.includes(stem)) v = 2;
    if (!v) return 0;
    total += v;
  }
  return total + Math.log10((s.installs || 0) + 1) * .35;
}
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function highlight(text, ts) {
  if (!ts.length) return esc(text);
  const stems = ts.map(t => t.length > 4 ? t.replace(/(ing|es|s)$/, '') : t).filter(t => t.length > 1);
  if (!stems.length) return esc(text);
  const re = new RegExp(`(${stems.map(escRe).join('|')})`, 'gi');
  return text.split(re).map((part, i) => i % 2 ? `<mark>${esc(part)}</mark>` : esc(part)).join('');
}
const accessLimits = {
  'no-commands': 'commands',
  'no-edits': 'edits',
  'no-network': 'network',
  'no-mcp': 'mcp',
};
function search(d, { q = '', task = [], stage = [], stack = [], limit = [], source = [] } = {}) {
  const ts = terms(q);
  const tasks = Array.isArray(task) ? task : task ? [task] : [];
  const stages = Array.isArray(stage) ? stage : stage ? [stage] : [];
  return d.available.map(s => ({ s, v: score(s, ts, d) })).filter(({ s, v }) => v > 0
    && (!tasks.length || s.tasks.some(t => tasks.includes(t)))
    && (!stages.length || stages.includes(s.stage))
    && (!stack.length || !s.stack.length || s.stack.some(value => stack.includes(value)))
    && (!source.length || source.includes(s.source) || (s.read && source.includes('read')))
    && limit.every(value => value === 'guidance' ? !s.accessKeys.length : !s.accessKeys.includes(accessLimits[value])));
}
const byInstalls = (a, b) => (b.s.installs ?? -1) - (a.s.installs ?? -1) || a.s.name.localeCompare(b.s.name);

function entryHTML(s, ts = [], d) {
  const flags = [s.original ? '<span class="flag">Fieldbook original</span>' : '', s.unpinned ? '<span class="flag flag-warn">Unpinned source</span>' : '', s.retained ? '<span class="flag flag-warn">Last good scan</span>' : ''].join('');
  const tags = s.access.length ? `<span class="access">${esc(s.access.map((a, i) => i ? a.toLowerCase().replace('needs mcp', 'needs MCP') : a).join(', '))}</span>` : '<span class="tag-calm">Guidance only</span>';
  return `<article class="entry" data-id="${esc(s.id)}">
  <span class="glyph${s.original ? ' is-original' : ''}" data-st="${s.stage}" aria-hidden="true">${icon(stageIcon[s.stage])}</span>
  <div class="entry-body"><h3 class="entry-name"><a href="${esc(s.path)}" translate="no">${highlight(s.name, ts)}</a></h3>
  <p class="entry-sum">${highlight(s.summary, ts)}</p>
  <p class="entry-meta"><span class="by">${esc(s.author)}</span><span class="stage-name">${esc(d.stageBy[s.stage]?.short || '')}</span>${tags}${s.installs != null ? `<span class="num" title="Recorded by skills.sh">${compact(s.installs)} installs</span>` : ''}${flags}</p></div>
  ${s.install ? `<button class="copy" type="button" data-copy-text="${esc(s.install)}" data-copied="Install command copied" aria-label="Copy install command for ${esc(s.name)}" title="Copy install command">${icon('copy', 'i-copy')}${icon('check', 'i-done')}</button>` : '<span class="paused">Paused</span>'}
</article>`;
}

// ------------------------------------------------------------------ theme + header
const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
function syncTheme() {
  root.classList.toggle('is-dark', isDark());
  for (const b of $$('[data-theme-toggle]')) { b.setAttribute('aria-label', isDark() ? 'Switch to light theme' : 'Switch to dark theme'); const l = $('[data-theme-label]', b); if (l) l.textContent = isDark() ? 'Light theme' : 'Dark theme'; }
}
syncTheme();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', syncTheme);
document.addEventListener('click', e => {
  if (!e.target.closest('[data-theme-toggle]')) return;
  root.dataset.theme = isDark() ? 'light' : 'dark';
  store.set('fieldbook:theme', root.dataset.theme);
  syncTheme();
});
const soundButtons = $$('[data-redesign-sound]');
const syncSound = () => {
  for (const button of soundButtons) button.setAttribute('aria-pressed', String(isEnabled()));
};
syncSound();
for (const button of soundButtons) button.addEventListener('click', () => {
  const on = !isEnabled();
  setEnabled(on);
  syncSound();
  play(on ? 'on' : 'off', { force: true });
});
const header = $('[data-header]');
const onScroll = () => header?.classList.toggle('is-scrolled', scrollY > 4);
addEventListener('scroll', onScroll, { passive: true }); onScroll();
const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
if (!isMac) for (const k of $$('[data-mod]')) k.textContent = k.textContent.replace('⌘', 'Ctrl ');

// ------------------------------------------------------------------ toast (Sonner pattern)
const toaster = $('[data-toaster]');
function toast(msg, { action } = {}) {
  if (!toaster) return;
  const t = document.createElement('div');
  t.className = 'toast'; t.dataset.state = 'enter';
  t.innerHTML = `${icon('check')}<span>${esc(msg)}</span>`;
  if (action) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'toast-action'; b.textContent = action.label;
    b.style.cssText = 'pointer-events:auto;margin-left:6px;padding:4px 10px;border-radius:8px;background:rgb(255 255 255 / .14);font-weight:560';
    b.addEventListener('click', () => { action.fn(); dismiss(); });
    t.append(b);
  }
  toaster.append(t);
  while (toaster.children.length > 3) toaster.firstElementChild.remove();
  requestAnimationFrame(() => requestAnimationFrame(() => { t.dataset.state = ''; }));
  let timer = setTimeout(dismiss, action ? 5000 : 2400);
  function dismiss() { clearTimeout(timer); t.dataset.state = 'exit'; setTimeout(() => t.remove(), 260); }
}

// ------------------------------------------------------------------ copy
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    const ta = Object.assign(document.createElement('textarea'), { value: text });
    ta.style.cssText = 'position:fixed;opacity:0'; document.body.append(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch {}
    ta.remove(); return ok;
  }
}
function showCopySuccess(button, message) {
  button.classList.add('is-copied');
  clearTimeout(button._t);
  button._t = setTimeout(() => button.classList.remove('is-copied'), 2400);
  toast(message);
  play('success');
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-copy-text], [data-copy]:not(.legacy-content *)');
  if (!b) return;
  e.preventDefault();
  const source = b.dataset.copy ? document.getElementById(b.dataset.copy) : null;
  const value = b.dataset.copyText ?? source?.textContent;
  if (!value) return;
  const ok = await copyText(value);
  if (!ok) {
    const disclosure = source?.closest('details');
    if (disclosure) disclosure.open = true;
    toast('Copy failed. Select the text and copy it by hand.');
    return;
  }
  showCopySuccess(b, b.dataset.copied || 'Copied');
});

// ------------------------------------------------------------------ focus trap helper
const focusables = el => $$('a[href], button:not([disabled]), input:not([type="hidden"]):not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])', el).filter(n => n.offsetParent !== null || n === document.activeElement);
function trap(e, el) {
  if (e.key !== 'Tab') return;
  const f = focusables(el); if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
const lockScroll = on => { document.body.style.overflow = on ? 'hidden' : ''; };

// ------------------------------------------------------------------ drawers (Vaul pattern)
let openDrawer = null;
function showDrawer(name, opener) {
  const d = $(`[data-drawer="${name}"]`); if (!d) return;
  d._opener = opener || document.activeElement;
  if (name === 'filters') { const form = $('[data-facet-form]'); $('[data-facet-slot]', d).append(form); }
  d.hidden = false; lockScroll(true); openDrawer = d;
  d.offsetHeight; // commit the closed position before animating
  d.classList.add('is-open');
  setTimeout(() => (focusables($('.drawer-panel', d))[0])?.focus({ preventScroll: true }), reduced() ? 0 : 60);
}
function hideDrawer(d = openDrawer) {
  if (!d) return;
  d.classList.remove('is-open'); openDrawer = null; lockScroll(false);
  const done = () => { d.hidden = true; if (d.dataset.drawer === 'filters') $('[data-facets]')?.append($('[data-facet-form]')); };
  reduced() ? done() : setTimeout(done, 480);
  d._opener?.focus?.({ preventScroll: true });
}
document.addEventListener('click', e => {
  const o = e.target.closest('[data-drawer-open]'); if (o) { showDrawer(o.dataset.drawerOpen, o); return; }
  if (e.target.closest('[data-drawer-close]') && openDrawer) hideDrawer();
});
document.addEventListener('keydown', e => { if (!openDrawer) return; if (e.key === 'Escape') hideDrawer(); else trap(e, $('.drawer-panel', openDrawer)); });
addEventListener('resize', () => { if (openDrawer && innerWidth > 960 && openDrawer.dataset.drawer === 'filters') hideDrawer(); if (openDrawer && innerWidth > 820 && openDrawer.dataset.drawer === 'menu') hideDrawer(); });

// ------------------------------------------------------------------ command palette (cmdk pattern)
const palette = $('[data-palette]');
const pInput = $('[data-palette-input]');
const pList = $('[data-palette-list]');
let pItems = [], pActive = 0, pOpener = null;
const PAGES = [
  { label: 'Skills directory', href: '/skills/', hint: 'Page' },
  { label: 'Kits', href: '/kits/', hint: 'Page' },
  { label: 'Updates', href: '/updates/', hint: 'Page' },
  { label: 'For agents', href: '/agents/', hint: 'Page' },
  { label: 'How review works', href: '/review/', hint: 'Page' }
];
async function renderPalette() {
  const d = await catalog();
  const q = pInput.value.trim(), ts = terms(q);
  const groups = [];
  if (!q) {
    groups.push(['Pages', PAGES.map(p => ({ ...p, icon: 'page' }))]);
    groups.push(['Checklists', d.kits.filter(k => k.steps.length).slice(0, 4).map(k => ({ label: k.name, sub: k.blurb, href: `/kits/${k.slug}/`, hint: plural(k.steps.length, 'step'), icon: 'kit' }))]);
    groups.push(['Most installed', search(d).sort(byInstalls).slice(0, 5).map(({ s }) => skillItem(s, ts, d))]);
  } else {
    const hits = search(d, { q }).sort((a, b) => b.v - a.v).slice(0, 8);
    if (hits.length) groups.push(['Skills', hits.map(({ s }) => skillItem(s, ts, d))]);
    const kits = d.kits.filter(k => ts.every(t => (k.name + ' ' + k.blurb + ' ' + k.steps.map(s => s.title).join(' ')).toLowerCase().includes(t))).slice(0, 4);
    if (kits.length) groups.push(['Kits', kits.map(k => ({ label: k.name, labelHTML: highlight(k.name, ts), sub: k.blurb, href: `/kits/${k.slug}/`, hint: k.steps.length ? plural(k.steps.length, 'step') : plural(k.members.length, 'skill'), icon: 'kit' }))]);
    const pages = PAGES.filter(p => ts.every(t => p.label.toLowerCase().includes(t)));
    if (pages.length) groups.push(['Pages', pages.map(p => ({ ...p, labelHTML: highlight(p.label, ts), icon: 'page' }))]);
  }
  pItems = groups.flatMap(([, items]) => items);
  pActive = 0;
  if (!pItems.length) { pList.innerHTML = `<p class="pl-empty">No skills, kits or pages match “${esc(q)}”.</p>`; pInput.removeAttribute('aria-activedescendant'); return; }
  let i = 0;
  pList.innerHTML = groups.map(([label, items], g) => `<div role="group" aria-labelledby="plg-${g}"><p class="pl-group" id="plg-${g}">${label}</p>${items.map(it => `<div class="pl-item" role="option" id="pl-${i}" data-i="${i++}" aria-selected="false">
    ${it.glyph || `<span class="glyph" aria-hidden="true">${icon(it.icon)}</span>`}
    <div><b>${it.labelHTML || esc(it.label)}</b>${it.sub ? `<small>${it.subHTML || esc(it.sub)}</small>` : ''}</div><span class="pl-hint">${esc(it.hint || '')}</span></div>`).join('')}</div>`).join('');
  setActive(0);
}
function skillItem(s, ts, d) {
  return { label: s.name, labelHTML: highlight(s.name, ts), sub: s.summary, subHTML: highlight(s.summary, ts), href: s.path, hint: d.stageBy[s.stage]?.short, install: s.install, glyph: `<span class="glyph${s.original ? ' is-original' : ''}" data-st="${s.stage}" aria-hidden="true">${icon(stageIcon[s.stage])}</span>` };
}
function setActive(i) {
  if (!pItems.length) return;
  pActive = (i + pItems.length) % pItems.length;
  for (const el of $$('.pl-item', pList)) el.setAttribute('aria-selected', String(+el.dataset.i === pActive));
  const el = $(`#pl-${pActive}`, pList);
  pInput.setAttribute('aria-activedescendant', `pl-${pActive}`);
  el?.scrollIntoView({ block: 'nearest' });
}
function openPalette(viaKeyboard) {
  if (!palette || !palette.hidden) return;
  pOpener = document.activeElement;
  palette.classList.toggle('is-animated', !viaKeyboard && !reduced());
  palette.hidden = false; lockScroll(true);
  pInput.value = ''; renderPalette(); pInput.focus();
}
function closePalette() {
  if (!palette || palette.hidden) return;
  palette.hidden = true; lockScroll(false);
  pOpener?.focus?.({ preventScroll: true });
}
function go(i) { const it = pItems[i]; if (it) { closePalette(); location.href = it.href; } }
if (palette) {
  pInput.addEventListener('input', renderPalette);
  pInput.addEventListener('keydown', async e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(pActive + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(pActive - 1); }
    else if (e.key === 'Home' && e.altKey) { e.preventDefault(); setActive(0); }
    else if (e.key === 'Enter') { e.preventDefault(); go(pActive); }
    else if (e.key === 'Escape') { e.preventDefault(); closePalette(); }
    else if (e.key === 'Tab') { e.preventDefault(); }
    else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'c' && pInput.selectionStart === pInput.selectionEnd) {
      const it = pItems[pActive]; if (it?.install) { e.preventDefault(); if (await copyText(it.install)) toast(`Install command for ${it.label} copied`); }
    }
  });
  pList.addEventListener('mousemove', e => { const el = e.target.closest('.pl-item'); if (el && +el.dataset.i !== pActive) setActive(+el.dataset.i); });
  pList.addEventListener('click', e => { const el = e.target.closest('.pl-item'); if (el) go(+el.dataset.i); });
  palette.addEventListener('click', e => { if (e.target.closest('[data-palette-close]')) closePalette(); });
}
document.addEventListener('click', e => { if (e.target.closest('[data-palette-open]')) openPalette(e.detail === 0); });
const typing = el => el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
document.addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); palette.hidden ? openPalette(true) : closePalette(); return; }
  if (e.key === '/' && !typing(document.activeElement) && palette?.hidden && !openDrawer) {
    e.preventDefault();
    const hero = $('#hero-q') || $('#dir-q');
    hero && hero.offsetParent ? hero.focus() : openPalette(true);
  }
});

// ------------------------------------------------------------------ home: live notebook search, stage tabs, install strip
const heroForm = $('[data-hero-search]');
if (heroForm) {
  const input = $('#hero-q', heroForm);
  const sheet = $('[data-sheet]'), list = $('[data-sheet-list]'), title = $('[data-sheet-title]'), count = $('[data-sheet-count]'), more = $('[data-sheet-more]');
  const chips = $$('[data-task]'), tabs = $$('[data-book-stage]');
  const scope = $('[data-scope]'), scopeLabel = $('[data-scope-label]');
  const strip = $('[data-install-strip]'), stripCode = $('[data-install-code]'), stripCopy = $('.is-copy', strip || document);
  const params = new URLSearchParams(location.search);
  let state = { q: params.get('q') || '', task: params.get('task') || '', stage: params.get('stage') || '' };
  input.value = state.q;
  const query = () => { const p = new URLSearchParams(); if (state.q) p.set('q', state.q); if (state.stage) p.set('stage', state.stage); if (state.task) p.set('task', state.task); return p; };
  const dirHref = () => { const p = query(); return `/skills/${p.size ? '?' + p : ''}`; };
  // Middle truncation keeps the package and the skill name readable in a narrow strip.
  const middle = (t, max) => t.length <= max ? t : `${t.slice(0, Math.ceil(max * .55))}…${t.slice(-Math.floor(max * .45))}`;
  function pick(id) {
    if (!strip) return;
    const entries = $$('.entry', list);
    const entry = entries.find(e => e.dataset.id === id) || entries[0];
    const copy = entry?.querySelector('[data-copy-text]');
    const install = copy?.dataset.copyText;
    strip.hidden = !install;
    if (!install) return;
    const max = Math.max(24, Math.floor(stripCode.clientWidth / 7.4));
    stripCode.textContent = middle(install, max); stripCode.title = install;
    stripCopy.dataset.copyText = install; stripCopy.setAttribute('aria-label', copy.getAttribute('aria-label'));
    for (const e of entries) e.classList.toggle('is-picked', e === entry);
  }
  async function render({ animate = false } = {}) {
    const d = await catalog();
    const ts = terms(state.q);
    const hits = search(d, state).sort(state.q ? (a, b) => b.v - a.v : byInstalls);
    const task = state.task ? d.taskBy[state.task] : null, stage = state.stage ? d.stageBy[state.stage] : null;
    for (const c of chips) c.setAttribute('aria-pressed', String(c.dataset.task === state.task));
    for (const t of tabs) t.setAttribute('aria-pressed', String(t.dataset.bookStage === state.stage));
    scope.hidden = !stage && !task;
    scopeLabel.textContent = [stage?.short, task?.name].filter(Boolean).join(', ');
    if (stage) scope.dataset.st = stage.slug;
    else delete scope.dataset.st;
    sheet.dataset.st = state.stage || '';
    const paint = () => {
      const where = [stage && stage.short.toLowerCase(), task && task.name.toLowerCase()].filter(Boolean).join(', ');
      title.textContent = state.q ? `“${state.q}”${where ? ` in ${where}` : ''}` : stage && task ? `${stage.short}, ${task.name.toLowerCase()}` : stage ? stage.name : task ? task.name : 'Most installed';
      count.textContent = state.q || task || stage ? plural(hits.length, 'match', 'matches') : `${d.available.length} skills listed`;
      list.innerHTML = hits.length ? hits.slice(0, 4).map(({ s }) => entryHTML(s, ts, d)).join('')
        : `<div class="sheet-empty"><span class="hand">No skills found</span>${stage || task ? 'Clear the search filters or try fewer words.' : 'Try fewer words, or search for a tool like Playwright.'}</div>`;
      more.innerHTML = `${hits.length > 4 ? `Open all ${hits.length} in the directory` : 'Open the directory'}${icon('chevron')}`;
      more.href = dirHref();
      list.classList.toggle('swipe', animate && !reduced());
      pick();
    };
    if (animate && !reduced()) {
      sheet.classList.remove('turn-in'); sheet.classList.add('turn-out');
      setTimeout(() => { paint(); sheet.classList.remove('turn-out'); sheet.classList.add('turn-in'); setTimeout(() => sheet.classList.remove('turn-in'), 320); }, 170);
    } else paint();
    const p = query();
    history.replaceState(null, '', `${location.pathname}${p.size ? '?' + p : ''}${location.hash}`);
  }
  input.addEventListener('input', () => { state.q = input.value.trim(); render(); });
  for (const c of chips) c.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    state.task = state.task === c.dataset.task ? '' : c.dataset.task;
    play('toggle');
    render({ animate: e.detail > 0 });
  });
  for (const t of tabs) t.addEventListener('click', e => { state.stage = state.stage === t.dataset.bookStage ? '' : t.dataset.bookStage; render({ animate: e.detail > 0 }); });
  const clearScope = () => { state.stage = ''; state.task = ''; render(); input.focus(); };
  scope.addEventListener('click', clearScope);
  input.addEventListener('keydown', e => { if (e.key === 'Backspace' && !input.value && (state.stage || state.task)) clearScope(); });
  heroForm.addEventListener('submit', e => { e.preventDefault(); location.href = dirHref(); });
  // The strip follows whichever entry the pointer or focus is on.
  list.addEventListener('pointerover', e => { const en = e.target.closest('.entry'); if (en) pick(en.dataset.id); });
  list.addEventListener('focusin', e => { const en = e.target.closest('.entry'); if (en) pick(en.dataset.id); });
  pick();
  addEventListener('resize', () => pick($('.entry.is-picked', list)?.dataset.id), { passive: true });
  if (state.q || state.task || state.stage) render();
}

// ------------------------------------------------------------------ home: stage index
const stageIndex = $('[data-stage-index]');
if (stageIndex) {
  const list = $('[data-stage-list]'), blurb = $('[data-stage-blurb]'), more = $('[data-stage-more]');
  stageIndex.addEventListener('click', async e => {
    const a = e.target.closest('[data-stage]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault();
    if (a.getAttribute('aria-current') === 'true') return;
    for (const t of $$('[data-stage]', stageIndex)) t.setAttribute('aria-current', String(t === a));
    a.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
    const d = await catalog().catch(() => null);
    if (!d) { location.assign(a.href); return; }
    const slug = a.dataset.stage, st = d.stageBy[slug];
    const hits = search(d, { stage: slug }).sort(byInstalls);
    const paint = () => {
      list.innerHTML = hits.slice(0, 8).map(({ s }) => entryHTML(s, [], d)).join('');
      blurb.textContent = st ? st.blurb : 'Every stage, ranked by recorded installs.';
      more.innerHTML = `See all ${hits.length} ${st ? `in ${st.short}` : 'in the directory'}${icon('chevron')}`;
      more.setAttribute('href', a.getAttribute('href'));
    };
    if (e.detail > 0 && !reduced()) { list.classList.add('is-swapping'); setTimeout(() => { paint(); list.classList.remove('is-swapping'); }, 180); } else paint();
  });
}

// ------------------------------------------------------------------ marquee
for (const b of $$('[data-marquee-toggle]')) b.addEventListener('click', () => {
  const m = $('[data-marquee]'); const p = m.classList.toggle('is-paused');
  b.setAttribute('aria-pressed', String(p)); b.textContent = p ? 'Play' : 'Pause';
});

// ------------------------------------------------------------------ tabs (Radix Tabs pattern)
for (const box of $$('[data-tabs]')) {
  const tabs = $$('[role="tab"]', box), thumb = $('.tab-thumb', box);
  const place = () => { const t = tabs.find(t => t.getAttribute('aria-selected') === 'true'); if (thumb && t) { thumb.style.setProperty('--x', t.offsetLeft + 'px'); thumb.style.setProperty('--w', t.offsetWidth + 'px'); } };
  const select = (t, focus) => {
    for (const x of tabs) { const on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; }
    if (focus) t.focus(); place();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', e => {
      const n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (n == null) return; e.preventDefault(); select(tabs[(n + tabs.length) % tabs.length], true);
    });
  });
  place(); addEventListener('resize', place); document.fonts?.ready.then(place);
}

// ------------------------------------------------------------------ checklists
const kitKey = slug => `fieldbook:checklist:${slug}`;
const unsavedKits = new Map();
const getDone = slug => {
  try { return new Set(unsavedKits.get(slug) ?? JSON.parse(store.get(kitKey(slug)) || '[]')); }
  catch { return new Set(); }
};
const setDone = (slug, set) => {
  const saved = store.set(kitKey(slug), set.size ? JSON.stringify([...set]) : null);
  if (saved) unsavedKits.delete(slug);
  else unsavedKits.set(slug, set);
};

for (const card of $$('[data-kit-mini]')) {
  const slug = card.dataset.kit, boxes = $$('input[data-step]', card), label = $('[data-progress-label]', card);
  const sync = () => { const n = boxes.filter(b => b.checked).length; label.textContent = n ? `${n} of ${boxes.length} done` : plural(boxes.length, 'step'); label.classList.toggle('has-progress', n > 0); };
  const done = getDone(slug); for (const b of boxes) b.checked = done.has(b.dataset.step);
  sync();
  for (const b of boxes) b.addEventListener('change', () => { const s = getDone(slug); b.checked ? s.add(b.dataset.step) : s.delete(b.dataset.step); setDone(slug, s); sync(); });
}
for (const line of $$('[data-kit-progress]')) {
  const n = getDone(line.dataset.kitProgress).size, total = +line.dataset.steps;
  const el = $('[data-kit-done]', line); if (el && n) el.textContent = `${Math.min(n, total)} of ${total} done`;
}

const kitPage = $('[data-kit-page]');
if (kitPage) {
  const slug = kitPage.dataset.kitPage;
  const boxes = $$('input[data-step]', kitPage);
  const doneEl = $('[data-progress-done]', kitPage), bar = $('.bar', kitPage), reset = $('[data-reset]', kitPage);
  const storageNotice = $('[data-kit-storage]', kitPage);
  const sync = (fromUser) => {
    const s = getDone(slug); let n = 0;
    for (const b of boxes) {
      b.checked = s.has(b.dataset.step); if (b.checked) n++;
      b.closest('.step').classList.toggle('is-done', b.checked);
      $(`[data-contents-step="${CSS.escape(b.dataset.step)}"] .ct-state`)?.classList.toggle('is-done', b.checked);
    }
    doneEl.textContent = n; bar.style.setProperty('--p', boxes.length ? n / boxes.length : 0); bar.setAttribute('aria-valuenow', n);
    reset.hidden = !n;
    storageNotice.hidden = !unsavedKits.has(slug);
    if (fromUser && n === boxes.length) toast('Every step is done. Copy the checklist to share your progress.');
  };
  sync();
  for (const b of boxes) b.addEventListener('change', () => { const s = getDone(slug); b.checked ? s.add(b.dataset.step) : s.delete(b.dataset.step); setDone(slug, s); sync(true); });
  reset.addEventListener('click', () => {
    const before = getDone(slug); setDone(slug, new Set()); sync();
    toast('Checklist cleared', { action: { label: 'Undo', fn: () => { setDone(slug, before); sync(); } } });
  });
  $('[data-copy-checklist]')?.addEventListener('click', async event => {
    const button = event.currentTarget;
    const lines = $('#kit-checklist-copy', kitPage).textContent.split('\n');
    for (const [index, box] of boxes.entries()) {
      if (box.checked) lines[index + 2] = lines[index + 2].replace('- [ ]', '- [x]');
    }
    if (await copyText(lines.join('\n'))) showCopySuccess(button, 'Progress copied');
    else toast('Could not copy progress');
  });
  // Contents follows the step in view.
  const links = $$('[data-contents-step]');
  const io = new IntersectionObserver(es => { for (const en of es) if (en.isIntersecting) for (const l of links) l.classList.toggle('is-current', l.dataset.contentsStep === en.target.id.replace(/^step-/, '')); }, { rootMargin: '-35% 0px -55% 0px' });
  for (const st of $$('.step', kitPage)) io.observe(st);
}

// ------------------------------------------------------------------ directory
const form = $('[data-facet-form]');
if (form) {
  const results = $('[data-results]');
  const count = $('[data-results-count]');
  const sort = $('[data-sort]');
  const empty = $('[data-empty]');
  const more = $('[data-more]');
  const chips = $('[data-active-filters]');
  const badge = $('[data-filter-badge]');
  const groups = ['stage', 'task', 'stack', 'limit', 'source'];
  const params = new URLSearchParams(location.search);
  const legacySort = { best: 'match', az: 'name' };
  let requestedSort = legacySort[params.get('sort')] || params.get('sort');
  if (![...sort.options].some(option => option.value === requestedSort)) requestedSort = null;
  let shown = 30;

  const checked = name => $$(`[name="${name}"]:checked`, form).map(input => input.value);
  const read = () => Object.fromEntries([['q', form.elements.q.value.trim()], ...groups.map(name => [name, checked(name)])]);
  form.elements.q.value = params.get('q') || '';
  for (const group of groups) {
    const values = [...params.getAll(group), ...(group === 'limit' ? params.getAll('only') : [])].flatMap(value => value.split(','));
    for (const input of $$('input[name="' + group + '"]', form)) input.checked = values.includes(input.value);
  }

  const matchEntry = skill => ({
    name: skill.name, installs: skill.installs ?? -1, task: new Set(skill.tasks), stack: new Set(skill.stack)
  });
  const byDate = (field, a, b) => (b.s[field] ?? -1) - (a.s[field] ?? -1) || byInstalls(a, b);
  const sorters = {
    installs: byInstalls,
    name: (a, b) => a.s.name.localeCompare(b.s.name),
    today: (a, b) => byDate('today', a, b),
    week: (a, b) => byDate('week', a, b),
    added: (a, b) => b.s.addedAt.localeCompare(a.s.addedAt) || byInstalls(a, b),
  };

  async function render() {
    const data = await catalog();
    const state = read();
    const defaultSort = defaultFinderSort(state.q, state);
    const order = requestedSort || defaultSort;
    sort.value = order;
    const hits = search(data, state).sort(sorters[order] ||
      ((a, b) => compareMatches(matchEntry(a.s), matchEntry(b.s), state.q, state)));
    results.innerHTML = hits.slice(0, shown).map(({ s }) => entryHTML(s, terms(state.q), data)).join('');
    empty.hidden = hits.length !== 0;
    more.hidden = hits.length <= shown;
    if (!more.hidden) more.textContent = `Show ${Math.min(30, hits.length - shown)} more`;
    count.textContent = plural(hits.length, 'skill');

    for (const stage of data.stages) {
      const n = search(data, { ...state, stage: stage.slug }).length;
      const el = $(`[data-count-stage="${stage.slug}"]`, form);
      if (el) el.textContent = n;
    }
    const selected = $$('input[type="checkbox"]:checked', form);
    chips.innerHTML = selected.map(input => {
      const label = input.dataset.label;
      return `<button class="af" type="button" data-remove="${input.name}:${esc(input.value)}" aria-label="Remove filter ${esc(label)}">${esc(label)}${icon('close')}</button>`;
    }).join('');
    badge.hidden = selected.length === 0;
    badge.textContent = selected.length;
    const show = $('[data-show-results]');
    if (show) show.textContent = `Show ${plural(hits.length, 'result')}`;

    const query = new URLSearchParams();
    if (state.q) query.set('q', state.q);
    for (const name of groups) if (state[name].length) query.set(name, state[name].join(','));
    if (requestedSort) query.set('sort', requestedSort);
    history.replaceState(null, '', `${location.pathname}${query.size ? '?' + query : ''}`);
  }

  const filter = () => { shown = 30; render(); };
  form.addEventListener('input', filter);
  form.elements.q.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !form.elements.q.value) return;
    form.elements.q.value = '';
    filter();
  });
  form.addEventListener('submit', event => event.preventDefault());
  sort.addEventListener('change', () => { requestedSort = sort.value; filter(); });
  more.addEventListener('click', () => { shown += 30; render(); });
  document.addEventListener('click', event => {
    const removed = event.target.closest('[data-remove]');
    if (removed) {
      const [group, value] = removed.dataset.remove.split(':');
      const input = $(`[name="${CSS.escape(group)}"][value="${CSS.escape(value)}"]`, form);
      if (input) input.checked = false;
      filter();
    }
    if (event.target.closest('[data-clear]')) {
      form.reset();
      requestedSort = null;
      filter();
    }
  });
  render();
}

// ------------------------------------------------------------------ agents: example exchange from real catalog data
const tr = $('[data-transcript]');
if (tr) catalog().then(d => {
  let hits = search(d, { q: 'flaky test', task: 'fix-bug' }).sort((a, b) => b.v - a.v);
  if (hits.length < 3) {
    const selected = new Set(hits.map(({ s }) => s.id));
    hits = hits.concat(search(d, { task: 'fix-bug' }).sort(byInstalls).filter(({ s }) => !selected.has(s.id)));
  }
  tr.innerHTML = hits.slice(0, 3).map(({ s }) => `<div class="tr-hit"><span class="glyph${s.original ? ' is-original' : ''}" data-st="${s.stage}" aria-hidden="true">${icon(stageIcon[s.stage])}</span><div><b translate="no">${esc(s.name)}</b><span translate="no">${esc(s.id)}</span></div></div>`).join('');
});

// Mark the section in view on the review contents rail.
const reviewLinks = $$('[data-contents-for]');
if (reviewLinks.length && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    const visible = entries.find(entry => entry.isIntersecting);
    if (!visible) return;
    for (const link of reviewLinks) link.classList.toggle('is-current', link.dataset.contentsFor === visible.target.id);
  }, { rootMargin: '-30% 0px -60% 0px' });
  for (const link of reviewLinks) observer.observe(document.getElementById(link.dataset.contentsFor));
}

// ------------------------------------------------------------------ mega navigation (Radix NavigationMenu pattern, written for this page)
// One shared viewport morphs its size and position between panels. Hover opens after a short intent delay,
// ArrowDown or Space opens from the keyboard, Escape and outside clicks close, and the links still navigate.
const mega = $('[data-mega]');
if (mega) {
  const triggers = $$('[data-mega-trigger]', mega), all = $$('.mega-trigger', mega);
  const vp = $('[data-mega-viewport]', mega), caret = $('[data-mega-caret]', mega), pill = $('[data-mega-hover]', mega);
  const panelOf = k => $(`[data-mega-panel="${k}"]`, mega);
  const canHover = matchMedia('(hover: hover) and (pointer: fine)');
  let current = '', openT = 0, closeT = 0, pillShown = false;
  const nr = () => mega.getBoundingClientRect();
  function movePill(el) {
    if (!el) { pill.classList.remove('is-on'); pillShown = false; return; }
    const r = el.getBoundingClientRect(), n = nr();
    if (!pillShown) pill.classList.add('no-anim');
    pill.style.setProperty('--px', `${r.left - n.left}px`); pill.style.setProperty('--pw', `${r.width}px`);
    pill.offsetWidth; pill.classList.remove('no-anim'); pill.classList.add('is-on'); pillShown = true;
  }
  function place(trigger, panel, instant) {
    const r = trigger.getBoundingClientRect(), n = nr();
    const w = panel.offsetWidth, h = panel.offsetHeight;
    const row = mega.closest('.header-row').getBoundingClientRect();
    const centre = r.left + r.width / 2;
    const x = Math.round(Math.min(Math.max(centre - w / 2, row.left - 8), row.right - w + 8) - n.left);
    if (instant) vp.classList.add('no-anim');
    vp.style.setProperty('--vx', `${x}px`); vp.style.setProperty('--vw', `${w}px`); vp.style.setProperty('--vh', `${h}px`);
    caret.style.setProperty('--cx', `${Math.round(centre - n.left - x)}px`);
    vp.offsetWidth; vp.classList.remove('no-anim');
  }
  function open(key, { focus = false } = {}) {
    clearTimeout(closeT); clearTimeout(openT);
    const trigger = triggers.find(t => t.dataset.megaTrigger === key), next = panelOf(key);
    if (!trigger || !next) return;
    if (key === current) { if (focus) focusables(next)[0]?.focus(); return; }
    const prev = current && panelOf(current);
    const dir = current ? Math.sign(triggers.findIndex(t => t.dataset.megaTrigger === key) - triggers.findIndex(t => t.dataset.megaTrigger === current)) : 0;
    next.hidden = false;
    for (const p of $$('[data-mega-panel]', mega)) p.removeAttribute('data-motion');
    if (prev && !reduced()) {
      prev.dataset.motion = dir > 0 ? 'to-start' : 'to-end';
      next.dataset.motion = dir > 0 ? 'from-end' : 'from-start';
      const done = prev; setTimeout(() => { if (current !== done.dataset.megaPanel) done.hidden = true; done.removeAttribute('data-motion'); }, 260);
    } else if (prev) prev.hidden = true;
    place(trigger, next, !current);
    for (const t of triggers) t.setAttribute('aria-expanded', String(t === trigger));
    current = key; vp.classList.add('is-open'); mega.classList.add('is-open'); movePill(trigger);
    if (focus) requestAnimationFrame(() => focusables(next)[0]?.focus());
  }
  function close({ restore = false } = {}) {
    clearTimeout(openT); clearTimeout(closeT);
    if (!current) return;
    const t = triggers.find(x => x.dataset.megaTrigger === current), p = panelOf(current);
    vp.classList.remove('is-open'); mega.classList.remove('is-open');
    for (const x of triggers) x.setAttribute('aria-expanded', 'false');
    const was = current; current = '';
    setTimeout(() => { if (current !== was) p.hidden = true; }, reduced() ? 0 : 200);
    movePill(null);
    if (restore) t?.focus();
  }
  for (const t of all) {
    t.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse') return;
      movePill(t); clearTimeout(closeT); clearTimeout(openT);
      const k = t.dataset.megaTrigger;
      if (!k) { if (current) openT = setTimeout(close, 80); return; }
      current ? open(k) : (openT = setTimeout(() => open(k), 140));
    });
    t.addEventListener('pointerleave', () => clearTimeout(openT));
  }
  for (const t of triggers) {
    // Touch and pen: the first tap opens the panel, a second tap follows the link.
    t.addEventListener('click', e => { if (e.detail > 0 && !canHover.matches && current !== t.dataset.megaTrigger) { e.preventDefault(); open(t.dataset.megaTrigger); } });
    t.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === ' ') { e.preventDefault(); open(t.dataset.megaTrigger, { focus: true }); }
    });
  }
  for (const t of all) t.addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault(); const i = all.indexOf(t); all[(i + (e.key === 'ArrowRight' ? 1 : all.length - 1)) % all.length].focus();
  });
  mega.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { closeT = setTimeout(close, 220); if (!current) movePill(null); } });
  vp.addEventListener('pointerenter', () => clearTimeout(closeT));
  mega.addEventListener('keydown', e => {
    if (e.key === 'Escape' && current) { e.preventDefault(); close({ restore: true }); return; }
    if (e.key !== 'Tab' || !current) return;
    const panel = panelOf(current), f = focusables(panel), t = triggers.find(x => x.dataset.megaTrigger === current);
    if (!panel.contains(document.activeElement)) return;
    if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); const nx = all[all.indexOf(t) + 1]; close(); (nx || $('.header-tools button, .header-tools a'))?.focus(); }
    else if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); t.focus(); }
  });
  mega.addEventListener('focusout', e => { if (current && !mega.contains(e.relatedTarget)) close(); });
  document.addEventListener('pointerdown', e => { if (current && !mega.contains(e.target)) close(); });
  addEventListener('resize', () => close(), { passive: true });
  addEventListener('scroll', () => { if (current && scrollY > 400) close(); }, { passive: true });
}

// ------------------------------------------------------------------ tooltips (Radix Tooltip timing: slow first, instant while moving between)
const tipEl = Object.assign(document.createElement('div'), { className: 'tip' });
tipEl.setAttribute('aria-hidden', 'true'); document.body.append(tipEl);
let tipT = 0, tipWarmUntil = 0, tipFor = null;
function showTip(el) {
  tipFor = el; tipEl.textContent = el.dataset.tip;
  const side = el.dataset.tipSide || 'bottom';
  tipEl.dataset.side = side; tipEl.classList.add('is-measuring');
  const r = el.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight;
  tipEl.classList.remove('is-measuring');
  const x = side === 'left' ? r.left - w - 10 : side === 'right' ? r.right + 10 : Math.min(Math.max(8, r.left + r.width / 2 - w / 2), innerWidth - w - 8);
  const y = side === 'bottom' ? r.bottom + 8 : r.top + r.height / 2 - h / 2;
  tipEl.style.left = `${Math.round(x)}px`; tipEl.style.top = `${Math.round(y)}px`;
  tipEl.classList.toggle('instant', performance.now() < tipWarmUntil);
  tipEl.classList.add('is-on');
}
function hideTip() { clearTimeout(tipT); if (tipEl.classList.contains('is-on')) tipWarmUntil = performance.now() + 400; tipEl.classList.remove('is-on'); tipFor = null; }
document.addEventListener('pointerover', e => {
  const el = e.target.closest('[data-tip]');
  if (e.pointerType !== 'mouse' || el === tipFor) return;
  hideTip(); if (!el) return;
  tipT = setTimeout(() => showTip(el), performance.now() < tipWarmUntil ? 0 : 520);
});
document.addEventListener('focusin', e => { const el = e.target.closest?.('[data-tip]'); hideTip(); if (el && el.matches(':focus-visible')) tipT = setTimeout(() => showTip(el), 300); });
document.addEventListener('focusout', hideTip);
document.addEventListener('pointerdown', hideTip);
document.addEventListener('keydown', e => { if (e.key === 'Escape') hideTip(); });
addEventListener('scroll', hideTip, { passive: true });
