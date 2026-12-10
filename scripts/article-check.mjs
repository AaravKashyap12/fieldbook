import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { articles, articleUrl, inline, renderArticle } from './lib/articles.mjs';
import { SITE } from './lib/shell.mjs';

const read = route => readFile(new URL(`../dist${route}index.html`, import.meta.url), 'utf8');
const text = html => html.replace(/<[^>]+>/g, '');

assert.equal(inline('a <b> & `x < y` **c**'), 'a &lt;b&gt; &amp; <code>x &lt; y</code> <strong>c</strong>');
assert.ok(!inline('[x](javascript:alert(1))').includes('href'), 'Only https links become links');
assert.ok(inline(`[x](${SITE.origin}/skills/)`).includes('href="/skills/"'), 'Own links stay in the same tab');
assert.equal(renderArticle('one\n\n## Two\n\n- a\n- b').length, 2);
assert.throws(() => renderArticle('![alt](none.svg "caption")'), /Missing article image/);

const [updates, review, llms] = [await read('/updates/'), await read('/review/'), await readFile(new URL('../dist/llms.txt', import.meta.url), 'utf8')];
for (const a of articles) {
  const route = articleUrl(a.slug);
  const html = await read(route);
  const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
  const graph = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1])['@graph'];
  const data = graph.find(n => n['@type'] === 'Article');
  assert.equal(data.headline, a.title);
  assert.equal(data.datePublished, a.published);
  assert.ok(main.includes(`<time datetime="${a.published}">`) && text(main).includes(data.author.name), `${route}: author and date are visible`);
  assert.equal([...main.matchAll(/<h1/g)].length, 1);
  for (const [, id] of main.matchAll(/href="#([^"]+)"/g)) assert.ok(main.includes(`id="${id}"`), `${route}: #${id} exists`);
  assert.ok(!main.includes('is-command'), `${route}: article commands are not counted as skill installs`);
  assert.doesNotMatch(text(main.replace(/<pre[\s\S]*?<\/pre>/g, '')), /\*\*|\]\(|```|\[IMAGE|\[COVER/, `${route}: no leftover Markdown`);
  for (const [name, page] of [['updates', updates], ['review', review]]) assert.ok(page.includes(`href="${route}"`), `${name} links to ${route}`);
  assert.ok(llms.includes(SITE.origin + route), 'llms.txt lists the article');
}
console.log(`Passed: ${articles.length} article, renderer escaping, structured data, contents links and internal links.`);
