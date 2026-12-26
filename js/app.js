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
