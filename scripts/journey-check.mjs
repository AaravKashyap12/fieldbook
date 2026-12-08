import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { loadContent } from './lib/data.mjs';
import { reviewEvidence, installCaution } from './lib/parts.mjs';
import { bugHuntJourney, kitAvailability, kitPage } from './lib/kits.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const { entries, kits } = await loadContent(root);
const definition = kits.find(k => k.slug === 'bug-hunt');
const actual = { ...definition, entries: definition.ids.map(id => entries.find(e => e.id === id)) };
const allAvailable = { ...actual, entries: actual.entries.map(e => ({ ...e, paused: false, retained: false, revision: null, readAt: null, original: false, review: { checkedAt: '2026-01-01' } })) };
const allPaused = { ...actual, entries: actual.entries.map(e => ({ ...e, paused: true, reviewReason: 'Fixture: waiting for review.' })) };
const mixed = { ...allAvailable, entries: allAvailable.entries.map((e, i) => ({ ...e, paused: i === 0, reviewReason: i === 0 ? 'Fixture: waiting for review.' : '' })) };
assert.equal(kitAvailability(allAvailable), '4 of 4 available · 0 paused');
assert.equal(kitAvailability(allPaused), '0 of 4 available · 4 paused');
assert.equal(kitAvailability(mixed), '3 of 4 available · 1 paused');
const mixedHtml = kitPage(mixed);
assert.ok(!mixedHtml.includes(mixed.entries[0].install), 'Paused starter command must be omitted');
assert.ok(mixedHtml.includes('Use the systematic-debugging skill'), 'Use the next available starter');
assert.ok(!mixedHtml.includes('Use the diagnosing-bugs skill'), 'Do not prompt use of a paused starter');
const pausedHtml = kitPage(allPaused);
assert.ok(!pausedHtml.includes('data-copy='), 'All-paused kit has no install or activation copy controls');
assert.ok(!pausedHtml.includes('npx skills'), 'All-paused kit has no install commands');
assert.ok(pausedHtml.includes('All starting skills are paused'));
assert.ok(pausedHtml.includes('All skills in this kit are paused'));
assert.ok(pausedHtml.includes('verification skill') || pausedHtml.includes('Verification before completion'));
const verifierPaused = { ...allAvailable, entries: allAvailable.entries.map(e => ({ ...e, paused: e.skill === 'verification-before-completion' })) };
assert.ok(!kitPage(verifierPaused).includes('id="bug-verification-prompt"'));
assert.equal(bugHuntJourney({ ...allAvailable, slug: 'other-kit' }), '');
const noStarters = { ...allAvailable, entries: allAvailable.entries.filter(e => e.skill === 'verification-before-completion') };
assert.ok(!bugHuntJourney(noStarters).includes('id="bug-starter-prompt"'));
const retained = { ...allAvailable.entries[0], retained: true };
assert.ok(reviewEvidence(retained).includes('Current upstream content is unverified'));
assert.ok(reviewEvidence(retained).includes('Latest fetch failed'));
const community = allAvailable.entries[0];
assert.ok(reviewEvidence(community).includes('No full human-reading date recorded'));
assert.ok(reviewEvidence(community).includes('No runtime-test evidence recorded here'));
const original = { ...community, original: true, readAt: '2026-01-01', data: { evidence: 'https://example.com/evaluation' } };
assert.ok(reviewEvidence(original).includes('Published evaluation notes'));
assert.ok(reviewEvidence(original).includes('Evaluation date not recorded here'));
assert.ok(reviewEvidence(original).includes('Not a test of every upstream revision'));
assert.ok(reviewEvidence(original).includes('not bound to the current source revision'));
const folded = reviewEvidence(community, { compact: true });
assert.ok(folded.startsWith('<details') && folded.includes('Automated scan:') && folded.includes('not a security audit'), 'Compact evidence is a native disclosure holding the full evidence');
assert.ok(installCaution(community).includes('not a pinned reviewed revision'), 'Unpinned caution text');
const escaped = reviewEvidence({ ...community, paused: true, reviewReason: '<script>probe</script>' });
assert.ok(!escaped.includes('<script>'));

const built = await readFile(new URL('../dist/kits/bug-hunt/index.html', import.meta.url), 'utf8');
assert.ok(built.includes(kitAvailability(actual)), 'Built kit reflects actual review state');
for (const e of actual.entries) assert.equal(built.includes(e.install), !e.paused, `${e.id}: command availability`);
for (const heading of ['Choose your starting skill', 'Install one and confirm it loaded', 'Describe the bug', 'Ask what failed and why', 'Check the fix']) assert.ok(built.includes(heading));
const index = await readFile(new URL('../dist/kits/index.html', import.meta.url), 'utf8');
assert.ok(index.includes(kitAvailability(actual)));
const detail = await readFile(new URL(`../dist${community.url}index.html`, import.meta.url), 'utf8');
const actualCommunity = actual.entries.find(e => e.id === community.id);
if (actualCommunity.paused) {
  assert.ok(!detail.includes('data-copy='), 'Paused detail offers no install or prompt copies');
} else {
  assert.ok(detail.indexOf('Automated scan:') > detail.indexOf('id="review-title"'), 'Detailed evidence stays with the review');
  assert.ok(detail.includes(actualCommunity.revision ? 'The install command targets this commit.' : 'not a pinned reviewed revision'));
  const install = detail.slice(detail.indexOf('id="install-title"'), detail.indexOf('id="review-title"'));
  assert.ok(!install.includes('class="review-evidence'), 'The install method tabs lead directly to their panels');
  assert.ok(install.indexOf(installCaution(actualCommunity)) > install.indexOf('id="install-0"'), 'Pin caution stays visible at the install command');
}
console.log('Passed: guided journey, paused/fallback states, review evidence, install disclosure and generated kit availability.');

const launchDefinition = kits.find(k => k.slug === 'launch-week');
const launch = { ...launchDefinition, entries: launchDefinition.ids.map(id => entries.find(e => e.id === id)) };
const launchBuilt = await readFile(new URL('../dist/kits/launch-week/index.html', import.meta.url), 'utf8');
const home = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8');
assert.ok(/<a[^>]*href="\/kits\/launch-week\/"[^>]*>Prelaunch checklist/.test(home), 'Homepage offers a direct path to the prelaunch kit');
const brief = launchBuilt.match(/<pre id="launch-brief-text"[^>]*><code>([\s\S]*?)<\/code><\/pre>/)?.[1];
assert.ok(brief, 'The ready-to-paste brief is served in the kit HTML');
assert.ok(launchBuilt.includes('data-copy="launch-brief-text"'), 'Copy launch brief references the displayed text');
assert.ok(launchBuilt.indexOf('data-copy="launch-brief-text"') < launchBuilt.indexOf('data-kit-page'), 'The brief action comes before the checklist');
for (const step of launchDefinition.checklist) assert.ok(brief.includes(step.title), 'The brief covers ' + step.title);
assert.match(brief, /Pass, Fail, Blocked, or Not applicable/);
assert.match(brief, /Do not deploy, run migrations, or change production settings/);
assert.doesNotMatch(brief, /npx skills@latest/);
assert.ok(!built.includes('id="launch-brief-text"'), 'The launch brief is specific to the prelaunch kit');
assert.ok(launchBuilt.indexOf('data-copy-checklist') > launchBuilt.indexOf('data-kit-page'), 'Progress sharing follows the prelaunch steps');
for (const heading of ['A pre-launch checklist for an AI-built app', 'Choose the check you need', 'Prepare a launch brief', 'Collect evidence before deciding to ship', 'When to stop the launch']) {
  assert.ok(launchBuilt.includes(heading), `Launch guide serves ${heading} without JavaScript`);
}
for (const route of ['/tasks/secure-app/', '/tasks/write-tests/', '/tasks/review-code/']) {
  assert.ok(launchBuilt.includes(`href="${route}"`), 'Launch guide links to task-specific preparation');
}
assert.ok(launchBuilt.includes('href="#launch-brief"'));
assert.ok(!built.includes('id="launch-guide-title"'), 'Launch guidance stays on its own kit');
for (const e of launch.entries) assert.equal(launchBuilt.includes(e.install), !e.paused, `${e.id}: launch command availability`);
const launchPaused = kitPage({ ...launch, entries: launch.entries.map(e => ({ ...e, paused: true, reviewReason: 'Waiting for review' })) });
assert.ok(launchPaused.includes('All skills in this kit are paused'));
assert.ok(!launchPaused.includes('npx skills'));
assert.deepEqual([...launchPaused.matchAll(/data-copy="([^"]+)"/g)].map(m => m[1]), ['kit-checklist-copy'], 'A paused kit can copy its checklist but offers no activation controls');
const launchEscaped = kitPage({ ...launch, entries: launch.entries.map(e => ({ ...e, paused: true, name: '<script>probe</script>', reviewReason: '<script>probe</script>' })) });
assert.ok(!launchEscaped.includes('<script>probe</script>'), 'Launch skill names and review reasons stay escaped');
console.log('Passed: original launch decision guide, cross-links, bounded brief and paused-state safety.');

for (const kit of kits.filter(kit => kit.checklist)) {
  const html = await readFile(new URL(`../dist/kits/${kit.slug}/index.html`, import.meta.url), 'utf8');
  assert.ok(index.includes(`href="/kits/${kit.slug}/"`), `${kit.slug}: discoverable from the kits index`);
  const section = html.match(/<section[^>]+data-kit-checklist="[^"]+"[\s\S]*?<\/section>/)?.[0];
  assert.ok(section, `${kit.slug}: checklist works without script`);
  assert.equal([...section.matchAll(/type="checkbox"/g)].length, kit.checklist.length);
  const copy = section.match(/<code id="kit-checklist-copy"[^>]*>([^<]+)<\/code>/)?.[1] || '';
  assert.equal(copy.split('\n').filter(line => line.startsWith('- [ ] ')).length, kit.checklist.length);
  assert.doesNotMatch(copy, /—/, `${kit.slug}: copied checklist has no em dashes`);
  for (const step of kit.checklist.filter(step => step.skill)) {
    const skill = entries.find(entry => entry.id === step.skill);
    assert.ok(section.includes(`href="${skill.url}"`), `${kit.slug}: ${step.id} points to its reviewed skill`);
  }
  assert.ok(!section.includes('npx skills'), `${kit.slug}: checklist copy contains no install commands`);
}
