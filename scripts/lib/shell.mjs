import { structuredData, jsonLd } from './seo.mjs';
import { esc } from './util.mjs';
import { icon } from './icons.mjs';

export const SITE = {
  name: 'Fieldbook',
  tagline: 'Reviewed engineering skills for coding agents',
  author: 'Aarav Kashyap',
  description: 'Find reviewed skills for coding agents. Use a checklist to test a release, check a SaaS app or work through an incident.',
  origin: (process.env.SITE_URL || 'https://fieldbook.tech').replace(/\/$/, ''),
  github: 'https://github.com/AaravKashyap12',
  x: 'https://x.com/byaarav',
  linkedin: 'https://www.linkedin.com/in/aaravkashyapsingh/',
  coffee: 'https://buymeacoffee.com/aaravkashyap',
  repo: 'AaravKashyap12/fieldbook',
  skillsCli: 'https://github.com/vercel-labs/skills',
  skillsSh: 'https://skills.sh'
};

export const external = (url, label, cls = '') => `<a${cls ? ` class="${cls}"` : ''} href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}${icon('arrow')}<span class="sr-only"> (opens in a new tab)</span></a>`;

// Links inside running text carry no arrow icon, so punctuation never wraps away from them.
export const inlineLink = (url, label) => `<a class="inline-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}<span class="sr-only"> (opens in a new tab)</span></a>`;

// Restore a saved choice before rendering. The stylesheet handles the system default.
export const headScript = `(function(){var d=document.documentElement;d.classList.add('js');try{var t=localStorage.getItem('fieldbook:theme')||localStorage.getItem('aarav-skills:theme');if(t==='dark'||t==='light')d.dataset.theme=t}catch(e){}['pagereveal','pageswap'].forEach(function(n){addEventListener(n,function(e){if(!e.viewTransition)return;if(n==='pagereveal')d.classList.add('vt');['ready','finished','updateCallbackDone'].forEach(function(p){e.viewTransition[p]&&e.viewTransition[p].catch(function(){})})})})})()`;

export function page({ title, description, route, content, headExtra = '', breadcrumbs = [], items, skill, article, noindex = false, design }) {
  const url = SITE.origin + route;
  const previewAlt = 'Fieldbook. Skills for coding agents. The notebook shows the Secure Launch skill.';
  const metadata = noindex ? '' : `<script type="application/ld+json">${jsonLd(structuredData(SITE, { title, description, route, breadcrumbs, items, skill, article }))}</script>`;
  const legacyAssets = design.legacyAssets ? '<link rel="stylesheet" href="/styles.css"><script type="module" src="/app.js"></script>' : '';
  const styles = '<link rel="stylesheet" href="/redesign.css">' + legacyAssets;
  const body = design.legacy ? `<div class="legacy-content${design.inner ? ' inner-page' : ''}">${content}</div>` : content;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(description)}"><meta name="robots" content="${noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large'}">${route === '/' ? '<meta name="google-site-verification" content="6SBSLkbaNCQ8AxKOoH-VQq7enckOAOxHDpVOsPpbqKA">' : ''}<meta name="theme-color" content="#f7f7f2"><link rel="canonical" href="${esc(url)}"><link rel="icon" href="/favicon.png" type="image/png" sizes="96x96"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180"><link rel="alternate" type="application/rss+xml" title="New skills on ${SITE.name}" href="/feed.xml"><link rel="alternate" type="application/json" title="${SITE.name} catalog as JSON" href="/index.json"><link rel="alternate" type="text/plain" title="${SITE.name} for language models (llms.txt)" href="/llms.txt"><link rel="preload" href="/fonts/geist-latin.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/fonts/instrument-serif-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/fonts/instrument-serif-latin-400-italic.woff2" as="font" type="font/woff2" crossorigin>${styles}<meta property="og:type" content="${article ? 'article' : 'website'}"><meta property="og:locale" content="en_US"><meta property="og:site_name" content="${SITE.name}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${esc(url)}"><meta property="og:image" content="${SITE.origin}/social-preview.png"><meta property="og:image:type" content="image/png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(previewAlt)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${SITE.origin}/social-preview.png"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(description)}"><meta name="twitter:image:alt" content="${esc(previewAlt)}">${metadata}${headExtra}<script>${headScript}</script><script type="module" src="/redesign.js"></script><script type="module" src="/analytics.js"></script></head><body class="${esc(design.bodyClass || '')}">${design.header}${body}${design.footer}${design.overlays}<div id="copy-status" class="sr-only" role="status" aria-live="polite"></div></body></html>`;
}
