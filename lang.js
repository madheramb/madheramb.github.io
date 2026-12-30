// EN / FR switch in the top bar. It shows the other language, the way Canadian sites do.
(() => {
  document.querySelectorAll('.lang-btn').forEach((b) => b.addEventListener('click', () => {
    const to = document.documentElement.lang === 'fr-CA' ? 'en' : 'fr';
    try { localStorage.setItem('hp-lang', to); } catch (e) {}
    try { sessionStorage.setItem('hp-studio-seen', '1'); } catch (e) {}   // changing language should not replay the intro
    const here = [...document.querySelectorAll('main section[id], .cs-canvas > .fr[id]')].filter((s) => s.getBoundingClientRect().top < innerHeight * .4).pop();
    const u = new URL(location.href); u.searchParams.set('lang', to); u.hash = here && !/^(home|creative)$/.test(here.id) ? here.id : '';
    location.href = u.href;
  }));
})();
