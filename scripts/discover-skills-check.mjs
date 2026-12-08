import assert from 'node:assert/strict';
import { discover } from './discover-skills.mjs';

const revision = 'a'.repeat(40);
const tree = [
  { type: 'blob', mode: '100644', path: 'skills/basics/SKILL.md' },
  { type: 'blob', mode: '100644', path: 'skills/new-skill/SKILL.md' },
  { type: 'blob', mode: '100644', path: 'examples/fixture/SKILL.md' },
  { type: 'blob', mode: '120000', path: 'skills/symlink/SKILL.md' },
  { type: 'blob', mode: '100644', path: 'skills/unsafe](https:evil)/SKILL.md' },
  { type: 'blob', mode: '100644', path: 'skills/duplicate/SKILL.md' },
  { type: 'blob', mode: '100644', path: 'other/duplicate/SKILL.md' }
];
const calls = [];
const fetchImpl = async (url, options) => {
  calls.push(new URL(url));
  assert.equal(options.redirect, 'error');
  if (url.endsWith('/commits/HEAD')) return new Response(revision);
  if (url.includes('/vendor/truncated/')) return Response.json({ truncated: true, tree });
  if (url.includes('/vendor/down/')) return new Response(null, { status: 503 });
  return Response.json({ truncated: false, tree });
};
const { report, failures } = await discover(
  { 'vendor/library': ['skills', 'other'], 'vendor/truncated': ['skills'], 'vendor/down': ['skills'] },
  [{ id: 'Vendor/Library/basics' }],
  { fetchImpl }
);
assert.equal(failures, 2);
assert.deepEqual(calls.map(url => url.origin), Array(6).fill('https://api.github.com'));
assert.ok(calls[1].pathname.endsWith(`/git/trees/${revision}`));
assert.ok(report.includes(`[vendor/library/new-skill](https://github.com/vendor/library/blob/${revision}/skills/new-skill/SKILL.md)`));
assert.doesNotMatch(report, /basics|fixture|symlink|unsafe|duplicate|truncated\/new-skill/);
assert.match(report, /GitHub did not return a complete tree/);
assert.match(report, /GitHub HTTP 503/);
await assert.rejects(discover({ '../outside': ['skills'] }, [], { fetchImpl }), /Invalid discovery source/);
assert.equal(calls.length, 6);
console.log('Passed: discovery pins candidate links, skips existing or ambiguous skills, and reports partial failures.');
