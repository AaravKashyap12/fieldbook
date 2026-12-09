// Read-only SEO check of a deployed origin: status, robots, canonical, sitemap,
// redirects and 404. Run after each production deploy:
//   node scripts/seo-live.mjs [https://fieldbook.tech]
// Exits 1 and lists every failure. Sends GET requests only; needs no secrets.
import { pathToFileURL } from 'node:url';

const PAGES = ['/', '/skills/', '/kits/', '/agents/', '/review/', '/tasks/fix-bug/', '/tasks/write-tests/'];

export function liveVariants(origin) {
  const { host } = new URL(origin);
  return [
    [`${origin}/index.html`, `${origin}/`],
    [`https://www.${host}/`, `${origin}/`],
    [`http://${host}/`, `${origin}/`],
    ['https://fieldbook-two.vercel.app/skills/', `${origin}/skills/`],
  ];
}

export async function checkLive(origin, { variants = liveVariants(origin), fetchImpl = fetch } = {}) {
  origin = origin.replace(/\/$/, '');
  const failures = [];
  const get = url => fetchImpl(url, { redirect: 'manual', signal: AbortSignal.timeout(15000) });
  const expect = (ok, message) => { if (!ok) failures.push(message); };
  const attempt = async (label, run) => {
    try { await run(); } catch (error) { failures.push(`${label}: request failed (${error.name})`); }
  };

  for (const path of PAGES) {
    await attempt(path, async () => {
      const response = await get(origin + path);
      expect(response.status === 200, `${path}: status ${response.status}, expected 200 in one hop`);
      expect(/^text\/html\b/i.test(response.headers.get('content-type') ?? ''), `${path}: not served as HTML`);
      expect(!/\b(?:noindex|none)\b/i.test(response.headers.get('x-robots-tag') ?? ''), `${path}: X-Robots-Tag blocks indexing`);
      const html = await response.text();
      expect(/<meta name="robots" content="index, follow\b/.test(html), `${path}: robots meta is not "index, follow"`);
      const canonicals = [...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map(([, url]) => url);
      expect(canonicals.length === 1 && canonicals[0] === origin + path,
        `${path}: canonical is ${JSON.stringify(canonicals)}, expected ["${origin + path}"]`);
    });
  }

  await attempt('robots.txt', async () => {
    const response = await get(`${origin}/robots.txt`);
    const text = await response.text();
    expect(response.status === 200, `robots.txt: status ${response.status}`);
    expect(!/^Disallow:\s*\/\s*$/im.test(text), 'robots.txt: disallows the whole site');
    expect(text.includes(`Sitemap: ${origin}/sitemap.xml`), 'robots.txt: does not name the sitemap');
  });

  await attempt('sitemap.xml', async () => {
    const response = await get(`${origin}/sitemap.xml`);
    const text = await response.text();
    expect(response.status === 200, `sitemap.xml: status ${response.status}`);
    expect(/xml/i.test(response.headers.get('content-type') ?? ''), 'sitemap.xml: not served as XML');
    expect(text.includes(`<loc>${origin}/</loc>`), 'sitemap.xml: does not list the home page');
    const outside = [...text.matchAll(/<loc>([^<]+)<\/loc>/g)].filter(([, url]) => !url.startsWith(`${origin}/`));
    expect(outside.length === 0, `sitemap.xml: ${outside.length} URLs outside ${origin}`);
  });

  for (const [from, to] of variants) {
    await attempt(from, async () => {
      const response = await get(from);
      await response.arrayBuffer();
      const location = response.headers.get('location');
      expect([301, 308].includes(response.status) && location && new URL(location, from).href === to,
        `${from}: ${response.status} to ${location}, expected a permanent redirect to ${to}`);
    });
  }

  await attempt('missing page', async () => {
    const response = await get(`${origin}/missing-page-live-check/`);
    await response.arrayBuffer();
    expect(response.status === 404, `missing page: status ${response.status}, expected 404`);
  });
  return failures;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const origin = (process.argv[2] || 'https://fieldbook.tech').replace(/\/$/, '');
  const failures = await checkLive(origin);
  if (failures.length) {
    console.error(`Live SEO check failed for ${origin}:\n- ${failures.join('\n- ')}`);
    process.exit(1);
  }
  console.log(`Passed: live SEO check of ${origin} (${PAGES.length} pages, robots, sitemap, redirects, 404).`);
}
