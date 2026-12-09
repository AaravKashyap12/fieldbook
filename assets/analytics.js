// Optional Google Analytics, off until the visitor allows it. Nothing loads and
// no cookie is set before "Allow". Counts page views and one event: a successful
// copy of an install command. Global Privacy Control counts as "No thanks".
const ID = 'G-WS870HWTZQ';
const KEY = 'fieldbook:analytics';
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const store = value => { try { localStorage.setItem(KEY, value); } catch {} };
let started = false;

function start() {
  if (started) return;
  started = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`;
  document.head.append(script);
}

function ask() {
  if (document.querySelector('.analytics-choice')) return;
  const bar = document.createElement('section');
  bar.className = 'analytics-choice';
  bar.setAttribute('aria-label', 'Analytics choice');
  bar.innerHTML = '<p>May Fieldbook count visits and install-command copies with Google Analytics? It sets cookies. No ads, nothing else.</p>'
    + '<div><button type="button" class="btn btn-quiet" data-choice="granted">Allow</button>'
    + '<button type="button" class="btn btn-quiet" data-choice="denied">No thanks</button></div>';
  bar.addEventListener('click', event => {
    const choice = event.target.closest('[data-choice]')?.dataset.choice;
    if (!choice) return;
    store(choice);
    bar.remove();
    if (choice === 'granted') return start();
    for (const name of document.cookie.split(';').map(c => c.split('=')[0].trim()).filter(n => n.startsWith('_ga'))) {
      document.cookie = `${name}=; Max-Age=0; path=/; domain=.${location.hostname}`;
    }
    if (started) location.reload(); // stop a running tag on this page
  });
  document.body.append(bar);
}

// An install command: a command block on a skill page, an entry's "Copy install",
// or a kit's list of commands.
const isInstall = button => Boolean(button?.closest('.is-command')
  || /^Copy the install command/.test(button?.getAttribute('aria-label') || '')
  || button?.dataset.copy === 'kit-commands');

document.addEventListener('fieldbook:copied', event => {
  const button = event.detail?.button;
  if (!started || !isInstall(button)) return;
  window.gtag('event', 'install_command_copy', { page_path: location.pathname });
});
document.addEventListener('click', event => {
  if (event.target.closest('[data-analytics-choices]')) ask();
});

const choice = read();
if (choice === 'granted') start();
else if (choice === null && navigator.globalPrivacyControl !== true) ask();
