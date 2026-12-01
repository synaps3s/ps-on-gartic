// The first time on Gartic's home page: which look, Ps On Gartic's own screens or Gartic's
// (interface/gartic-look.js). A window in Gartic's style, Gartic Phone's logo from its own site.
// Asked once; Settings › Gartic changes it any time.

(() => {
  const ps = window.PsOnGartic;
  const { el } = ps.ui;
  const s = ps.settings;

  let box = null;
  let byPage = false; // opened because this is the home page: leaving it closes it

  // Gartic's home: / or /en, /it-IT ... (its own test for the home page, _app)
  const home = () => /^\/([a-z]{2}(-[A-Za-z]{2})?)?\/?$/.test(location.pathname) && !!document.querySelector('#__next button');

  // badge: under the logo, so Gartic's side doesn't read as plain Gartic
  function choice(look, logo, name, note, badge) {
    return el('button', { class: 'lc-pick', 'data-look': look, onclick: () => choose(look) },
      el('span', { class: 'lc-logo' }, el('img', { src: logo, alt: '' })),
      badge ? el('span', { class: 'lc-badge' }, el('img', { src: ps.logo, alt: '' }), badge) : null,
      el('b', null, name),
      el('small', null, note));
  }

  function show(home = false) {
    if (box) return;
    byPage = home;
    box = el('div', { class: 'lc-wrap', role: 'dialog', 'aria-modal': 'true', 'aria-label': ps.t('choice.title') },
      el('div', { class: 'lc-popup' },
        el('div', { class: 'lc-title' }, el('h2', null, ps.t('choice.title'))),
        el('div', { class: 'lc-body' },
          el('div', { class: 'lc-picks' },
            choice('studio', ps.logoFull, ps.t('choice.studio'), ps.t('choice.studio.note')),
            choice('gartic', '/images/phone.svg', ps.t('choice.gartic'), ps.t('choice.gartic.note'), ps.t('choice.gartic.badge'))),
          el('p', { class: 'lc-later' }, ps.t('choice.later')))));
    ps.ui.frame().append(box);
    ps.log.info('look', 'Asked which look');
  }

  function choose(look) {
    s.set('look', look);
    s.set('lookChosen', true);
    ps.log.info('look', 'Look chosen: ' + look);
    close();
  }

  function close() {
    if (!box) return;
    box.remove();
    box = null;
  }

  // polled by interface/layout.js
  function tick() {
    if (s.get('lookChosen')) { close(); return; }
    if (home()) show(true); else if (byPage) close();
  }

  // the language changed: the words again
  ps.on('language', () => { if (box) { close(); tick(); } });

  ps.lookChoice = { tick, show, close, open: () => !!box };
})();
