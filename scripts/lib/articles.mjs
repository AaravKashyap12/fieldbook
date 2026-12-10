import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { esc, rise, humanDate } from './util.mjs';
import { SITE, inlineLink } from './shell.mjs';
import { codeBlock } from './parts.mjs';

// Text lives in content/articles/<slug>.md. The owner approves each final version before it is published.
export const articles = [{
  slug: 'agent-skills-change',
  title: 'I tracked 136 agent skills for 73 days. 62% of them changed.',
  metaTitle: 'How Often Agent Skills Change: 136 Tracked for 73 Days',
  description: '84 of 136 agent skills changed within 73 days. See what changed, and how to lock the version you use and still hear about updates.',
  published: '2026-12-10'
}];
export const articleUrl = slug => `/articles/${slug}/`;

// The small part of Markdown the articles use. Everything is escaped; an unknown block stays a paragraph.
export function inline(text) {
  return text.split(/(`[^`]+`)/).map((part, i) => i % 2 ? `<code>${esc(part.slice(1, -1))}</code>` : esc(part)).join('')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, (_, label, url) => url.startsWith(`${SITE.origin}/`)
      ? `<a class="inline-link" href="${url.slice(SITE.origin.length)}">${label}</a>`
      : inlineLink(url.replace(/&amp;/g, '&'), label));
}

export function renderArticle(markdown, images = {}) {
  const sections = [{ html: '' }];
  let code = 0;
  const add = html => { sections.at(-1).html += html; };
  const blocks = markdown.trim().match(/```[\s\S]*?\n```|(?:^>.*(?:\n|$))+|[^\n](?:.|\n(?!\n))*/gm) || [];
  for (const block of blocks.map(b => b.trim())) {
    const lines = block.split('\n');
    const image = block.match(/^!\[([^\]]+)\]\(([^\s)]+) "([^"]+)"\)$/);
    if (block.startsWith('## ')) sections.push({ title: block.slice(3), html: '' });
    else if (block.startsWith('```')) add(codeBlock(lines.slice(1, -1).join('\n'), 'Terminal', `code-${++code}`));
    else if (block.startsWith('>')) {
      const quote = lines.map(l => l.replace(/^> ?/, '')).join('\n');
      // A quote of several paragraphs is a prompt to copy; a single line is tool output.
      add(quote.includes('\n\n') ? codeBlock(quote, 'Prompt for your agent', `code-${++code}`) : `<blockquote class="output"><p>${inline(quote)}</p></blockquote>`);
    } else if (image) {
      if (!images[image[2]]) throw new Error(`Missing article image: ${image[2]}`);
      add(`<figure class="article-chart">${images[image[2]].replace('<svg ', `<svg role="img" aria-label="${esc(image[1])}" `)}<figcaption>${inline(image[3])}</figcaption></figure>`);
    } else if (lines.every(l => l.startsWith('- '))) add(`<ul class="bullets">${lines.map(l => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`);
    else add(`<p class="prose">${inline(lines.join(' '))}</p>`);
  }
  return sections;
}

export async function loadArticles(root) {
  const dir = path.join(root, 'content/articles');
  return Promise.all(articles.map(async article => {
    const markdown = await readFile(path.join(dir, `${article.slug}.md`), 'utf8');
    const names = [...markdown.matchAll(/^!\[[^\]]+\]\(([\w-]+\.svg) /gm)].map(m => m[1]);
    const images = Object.fromEntries(await Promise.all(names.map(async n => [n, (await readFile(path.join(dir, n), 'utf8')).trim()])));
    return { ...article, sections: renderArticle(markdown, images) };
  }));
}

export function articlePage({ title, published, sections }) {
  const [intro, ...rest] = sections;
  const contents = `<aside class="contents page-contents" aria-label="On this page"><h2 class="contents-title">On this page</h2><ol role="list">${rest.map((s, i) => `<li><a href="#s${i + 1}" data-contents-for="s${i + 1}"><span class="ct-n">${i + 1}</span><span class="ct-t">${inline(s.title)}</span><span class="ct-dots" aria-hidden="true"></span></a></li>`).join('')}</ol></aside>`;
  return `<main id="main" class="wrap narrow is-notebook is-article"><header class="page-head"><h1 ${rise(0)}>${esc(title)}</h1><p class="lede" ${rise(1)}>By <a class="inline-link" href="${SITE.github}" rel="author noopener noreferrer" target="_blank">${esc(SITE.author)}<span class="sr-only"> (opens in a new tab)</span></a>, <time datetime="${published}">${humanDate(published)}</time></p></header>
${contents}<article class="page-sheet"><div class="section">${intro.html}</div>${rest.map((s, i) => `<section class="section" aria-labelledby="s${i + 1}"><h2 id="s${i + 1}">${inline(s.title)}</h2>${s.html}</section>`).join('')}</article></main>`;
}
