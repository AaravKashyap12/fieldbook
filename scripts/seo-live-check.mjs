// Proves scripts/seo-live.mjs passes a healthy origin and reports each kind of
// regression, against a local fixture server. Offline.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { checkLive } from './seo-live.mjs';

let broken = new Set();
const server = createServer((request, response) => {
  const origin = `http://127.0.0.1:${server.address().port}`;
  const path = request.url;
  if (path === '/index.html') return response.writeHead(308, { location: `${origin}/` }).end();
  if (path === '/robots.txt') {
    return response.writeHead(200, { 'content-type': 'text/plain' })
      .end(`User-agent: *\n${broken.has('robots') ? 'Disallow: /' : 'Allow: /'}\nSitemap: ${origin}/sitemap.xml\n`);
  }
  if (path === '/sitemap.xml') {
    return response.writeHead(200, { 'content-type': 'application/xml' })
      .end(`<urlset><url><loc>${origin}/</loc></url></urlset>`);
  }
  if (!/^\/(?:skills|kits|agents|review|tasks\/fix-bug|tasks\/write-tests)?\/?$/.test(path)) {
    return response.writeHead(404, { 'content-type': 'text/html' }).end('missing');
  }
  if (broken.has('status') && path === '/kits/') return response.writeHead(500).end();
  const canonical = broken.has('canonical') && path === '/skills/' ? `${origin}/` : origin + path;
  const robots = broken.has('noindex') && path === '/agents/' ? 'noindex, follow' : 'index, follow';
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
    .end(`<meta name="robots" content="${robots}"><link rel="canonical" href="${canonical}">`);
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = `http://127.0.0.1:${server.address().port}`;
const variants = [[`${origin}/index.html`, `${origin}/`]];

try {
  assert.deepEqual(await checkLive(origin, { variants }), [], 'A healthy origin passes');

  broken = new Set(['robots', 'status', 'canonical', 'noindex']);
  const failures = await checkLive(origin, { variants });
  for (const expected of ['robots.txt: disallows the whole site', '/kits/: status 500', '/skills/: canonical is',
    '/agents/: robots meta is not']) {
    assert.ok(failures.some(failure => failure.startsWith(expected)), `Reports: ${expected}`);
  }

  broken = new Set();
  const redirect = await checkLive(origin, { variants: [[`${origin}/index.html`, `${origin}/other/`]] });
  assert.ok(redirect.some(failure => failure.includes('expected a permanent redirect')), 'Reports a wrong redirect');
  console.log('Passed: live SEO check reports status, robots, canonical, noindex and redirect regressions.');
} finally {
  server.close();
}
