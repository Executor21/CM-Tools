// Menu on small screens and the category filter. Without JavaScript the menu and all the cards are simply open.
document.documentElement.classList.add('js');

const menu = document.querySelector('.menu');
menu.addEventListener('click', () => {
  menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') !== 'true'));
});
addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || menu.getAttribute('aria-expanded') !== 'true') return;
  menu.setAttribute('aria-expanded', 'false');
  menu.focus();
});

const filter = document.querySelector('.filter');
if (filter) {
  filter.hidden = false;
  const show = (category) => {
    for (const button of filter.children) button.setAttribute('aria-pressed', String(button.dataset.filter === category));
    for (const card of document.querySelectorAll('.card')) card.hidden = category !== '' && card.dataset.category !== category;
  };
  filter.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (button) show(button.dataset.filter);
  });
  // A link to a card that the filter hides shows all the cards again.
  addEventListener('hashchange', () => {
    const card = document.getElementById(location.hash.slice(1));
    if (card?.hidden) { show(''); card.scrollIntoView(); }
  });
}

// Visit counter. A browser counts once a day. Without an answer from the service the line stays hidden.
const visits = document.querySelector('.visits');
const published = document.querySelector('link[rel=canonical]')?.href;
// After "load", so that a page that sends the visitor on to the other language does not count too.
if (visits && published && new URL(published).origin === location.origin) addEventListener('load', async () => {
  const KEY = 'cm-tools.counted';
  const today = new Date().toDateString();
  let counted = true; // with storage off, only show the number
  try { counted = localStorage.getItem(KEY) === today; } catch { /* storage is off */ }
  try {
    const response = await fetch(`${visits.dataset.origin}/${counted ? 'get' : 'hit'}/${visits.dataset.key}`, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(8000) });
    const { value } = await response.json();
    if (!response.ok || !Number.isInteger(value)) return;
    if (!counted) localStorage.setItem(KEY, today);
    visits.querySelector('strong').textContent = value.toLocaleString(document.documentElement.lang);
    visits.hidden = false;
  } catch { /* the service is down: nothing is shown */ }
});
