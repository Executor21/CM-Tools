// Opens the page in the language the visitor chose last. Runs before the page is drawn.
(() => {
  const KEY = 'cm-tools.language';
  const here = document.documentElement.lang;
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch { /* storage is off: the links still work */ }
  if (saved !== here && (saved === 'en' || saved === 'el')) {
    // The address of the other language is on the page itself; it is relative, so it works everywhere.
    addEventListener('DOMContentLoaded', () => {
      const link = document.querySelector(`[data-language="${saved}"]`);
      if (link) location.replace(link.href + location.hash);
    });
  }
  addEventListener('click', (event) => {
    const link = event.target.closest?.('[data-language]');
    if (!link) return;
    try { localStorage.setItem(KEY, link.dataset.language); } catch { /* not remembered */ }
  });
})();
