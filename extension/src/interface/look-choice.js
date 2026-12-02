// The first time on Gartic's home page: which look, Gartic's (recommended) or Ps On Gartic's own
// screens, and the other Gartic extensions found (features/other-extensions.js). A window in Gartic's
// style, Gartic Phone's logo from its own site. Asked once; Settings › Gartic changes it any time.
// Later, an extension seen for the first time is told about once, in a small notice.

(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;
  const s = ps.settings;

  let box = null, found = null;
  let byPage = false; // opened because this is the home page: leaving it closes it
  let homeSince = 0;  // the other extensions need a moment to show up on the page

  // Gartic's home: / or /en, /it-IT ... (its own test for the home page, _app)
  const home = () => /^\/([a-z]{2}(-[A-Za-z]{2})?)?\/?$/.test(location.pathname) && !!document.querySelector('#__next button');

  // badge: under the logo, so Gartic's side doesn't read as plain Gartic
  function choice(look, logo, name, note, badge, rec) {
    return el('button', { class: 'lc-pick', 'data-look': look, onclick: () => choose(look) },
      rec ? el('span', { class: 'lc-rec' }, ps.t('choice.recommended')) : null,
      el('span', { class: 'lc-logo' }, el('img', { src: logo, alt: '' })),
      badge ? el('span', { class: 'lc-badge' }, el('img', { src: ps.logo, alt: '' }), badge) : null,
      el('b', null, name),
      el('small', null, note));
  }

  // the other extensions here: in the Gartic look the rest of the game stays theirs
  function drawFound() {
    if (!found) return;
    const list = ps.others.present();
    found.classList.toggle('hidden', !list.length);
    found.replaceChildren(...(list.length ? [
      el('div', { class: 'lc-found-list' }, list.map((id) => el('span', { class: 'lc-found-item' }, ps.others.icon(id), ps.others.byId(id).name))),
      el('p', null, ps.t('choice.found.note'))] : []));
  }

  function show(onHome = false) {
    if (box) return;
    byPage = onHome;
    found = el('div', { class: 'lc-found hidden' });
    box = el('div', { class: 'lc-wrap', role: 'dialog', 'aria-modal': 'true', 'aria-label': ps.t('choice.title') },
      el('div', { class: 'lc-popup' },
        el('div', { class: 'lc-title' }, el('h2', null, ps.t('choice.title'))),
        el('div', { class: 'lc-body' },
          el('div', { class: 'lc-picks' },
            choice('gartic', '/images/phone.svg', ps.t('choice.gartic'), ps.t('choice.gartic.note'), ps.t('choice.gartic.badge'), true),
            choice('studio', ps.logoFull, ps.t('choice.studio'), ps.t('choice.studio.note'))),
          found,
          el('p', { class: 'lc-later' }, ps.t('choice.later')))));
    drawFound();
    ps.ui.frame().append(box);
    ps.log.info('look', 'Asked which look');
  }

  function choose(look) {
    s.set('look', look);
    s.set('lookChosen', true);
    // the ones it listed have been told about
    tell(ps.others.present());
    ps.log.info('look', 'Look chosen: ' + look);
    close();
  }

  function close() {
    if (!box) return;
    box.remove();
    box = found = null;
  }

  // polled by interface/layout.js
  function tick() {
    if (s.get('lookChosen')) { close(); return; }
    if (home()) {
      if (!homeSince) homeSince = performance.now();
      if (performance.now() - homeSince > 1500) show(true);
    } else {
      homeSince = 0;
      if (byPage) close();
    }
  }

  // ----- an extension seen for the first time, for whoever already chose -----

  let notice = null, noticeTimer = 0;
  function tell(ids) {
    const told = s.get('othersTold');
    const add = ids.filter((id) => !told.includes(id));
    if (add.length) s.set('othersTold', [...told, ...add]);
  }
  function closeNotice() {
    clearTimeout(noticeTimer);
    if (notice) notice.remove();
    notice = null;
  }
  function showNotice(ids) {
    closeNotice();
    const names = ids.map((id) => ps.others.byId(id).name).join(', ');
    notice = el('div', { class: 'others-notice', role: 'status' },
      el('div', { class: 'on-icons' }, ids.map((id) => ps.others.icon(id))),
      el('div', { class: 'on-text' }, el('b', null, ps.t('others.notice', { names })), el('small', null, ps.t('others.notice.note'))),
      el('button', { class: 'btn main', onclick: () => { closeNotice(); ps.settingsWindow.open('extensions'); } }, ps.t('others.open')),
      el('button', { class: 'btn square', title: ps.t('common.close'), 'aria-label': ps.t('common.close'), onclick: closeNotice }, icon('close')));
    ps.ui.frame().append(notice);
    tell(ids);
    noticeTimer = setTimeout(closeNotice, 12000);
  }

  ps.on('others', () => {
    drawFound();
    if (!s.get('lookChosen') || box) return;
    const told = s.get('othersTold');
    const fresh = ps.others.present().filter((id) => !told.includes(id));
    if (fresh.length) showNotice(fresh);
  });

  // the language changed: the words again
  ps.on('language', () => { if (box) { close(); show(byPage); } });

  ps.lookChoice = { tick, show, close, open: () => !!box };
})();
