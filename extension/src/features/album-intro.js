// Local-only card over each album drawing as its replay starts: author and prompt.

(() => {
  const ps = window.PsOnGartic;
  const el = (...a) => ps.ui.el(...a); // ps.ui loads after this file
  const SHOW_MS = 2600;

  let card = null, hideAt = 0, target = null;

  // The prompt is the page before the drawing in album order. From the end it hasn't arrived yet.
  function promptOf(page) {
    const s = ps.book.state();
    if (!s) return '';
    const i = s.pages.findIndex((p) => p.id === page.id && p.type === ps.book.TYPE.drawing);
    const before = i > 0 ? s.pages[i - 1] : null;
    return before && before.type === ps.book.TYPE.text && before.active && typeof before.data === 'string' ? before.data : '';
  }

  const newest = () => {
    const all = document.querySelectorAll('.scrapbook canvas, .book .timeline canvas');
    return all.length ? all[all.length - 1] : null;
  };

  function follow() {
    if (!card) return;
    if (performance.now() > hideAt || !target || !target.isConnected) { card.classList.add('hidden'); return; }
    const r = target.getBoundingClientRect();
    Object.assign(card.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    requestAnimationFrame(follow);
  }

  async function show(page) {
    if (!ps.settings.get('introReplay') || !card || (ps.albumScreen && ps.albumScreen.on())) return;
    await new Promise((r) => setTimeout(r, 60)); // let Gartic add the canvas first
    target = newest();
    if (!target) return;
    const lastText = promptOf(page);
    const by = ps.words.nick(page.user && (page.user.nick || page.user.name) || '');
    const said = el('div', { class: 'intro-prompt' }, ps.words.cover(lastText).text);
    const original = el('div', { class: 'intro-original' });
    if (!lastText && !by) return;
    const who = !lastText ? ps.t('intro.by', { name: by }) : by ? ps.t('intro.had', { name: by }) : ps.t('intro.hadSomeone');
    card.replaceChildren(...[el('div', { class: 'intro-who' }, who), lastText ? said : null, original].filter(Boolean));
    card.classList.remove('hidden');
    hideAt = performance.now() + SHOW_MS;
    follow();
    if (lastText && ps.settings.get('translate')) {
      const r = await ps.translate.text(lastText);
      if (r.status === 'done') { said.textContent = ps.words.cover(r.translated, lastText).text; original.textContent = ps.t('intro.original', { text: ps.words.cover(lastText).text }); }
    }
  }

  ps.on('album-page', (page) => {
    if (page && ps.render.isDrawing(page.data)) show(page);
  });

  ps.on('start', () => {
    card = el('div', { class: 'album-intro hidden', 'aria-hidden': 'true' });
    ps.ui.frame().append(card);
  });
})();
