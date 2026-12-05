import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { SITE } from './lib/shell.mjs';

const preview = fork(new URL('./serve.mjs', import.meta.url), {
  env: { ...process.env, FIELDBOOK_PREVIEW_PORT: '0' },
  stdio: ['ignore', 'ignore', 'inherit', 'ipc'],
});

try {
  const [port] = await once(preview, 'message', { signal: AbortSignal.timeout(5000) });
  assert.ok(Number.isInteger(port) && port > 0, 'Preview reports a listening port');
  const request = path => fetch(`http://127.0.0.1:${port}${path}`, {
    redirect: 'manual', signal: AbortSignal.timeout(5000),
  });

  const pages = ['/', '/skills/', '/kits/', '/agents/', '/c/security/', '/tasks/review-code/'];
  for (const route of [...pages, '/skills/?stage=security']) {
    const response = await request(route);
    assert.equal(response.status, 200, route);
    assert.match(response.headers.get('content-type') ?? '', /^text\/html\b/i, route);
    assert.doesNotMatch(response.headers.get('x-robots-tag') ?? '', /\b(?:noindex|none)\b/i, route);
    const html = await response.text();
    assert.match(html, /<title>[^<]+<\/title>/, route);
    assert.match(html, /<meta name="robots" content="index, follow\b/, route);
    const canonicals = [...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map(([, url]) => url);
    assert.deepEqual(canonicals, [SITE.origin + route.split('?')[0]], route);
  }

  for (const [file, mediaType] of [['robots.txt', 'text/plain'], ['sitemap.xml', 'application/xml']]) {
    const response = await request(`/${file}`);
    assert.equal(response.status, 200, file);
    assert.equal(response.headers.get('content-type')?.split(';')[0], mediaType, file);
    assert.equal(await response.text(), await readFile(new URL(`../dist/${file}`, import.meta.url), 'utf8'), file);
  }

  for (const [path, destination] of [['/index.html', `${SITE.origin}/`], ['/submit/', '/review/']]) {
    const response = await request(path);
    assert.equal(response.status, 308, path);
    assert.equal(response.headers.get('location'), destination, path);
    await response.text();
  }

  const missing = await request('/missing-page-seo-check/');
  assert.equal(missing.status, 404, 'Missing pages return a real 404');
  assert.match(await missing.text(), /<meta name="robots" content="noindex, follow">/);
  console.log('Passed: served SEO pages, filtered canonical, robots, sitemap, redirects and 404.');
} finally {
  if (preview.exitCode === null && preview.signalCode === null) {
    const stopped = once(preview, 'exit');
    preview.kill();
    await stopped;
  }
}
