// Watches the parts of Gartic that Ps On Gartic relies on. When Gartic changes its site, one of
// these stops being true: a notice says what doesn't work and offers Gartic's own screen instead.
// A check counts only where it applies (e.g. the clock on the drawing screen), and only after
// failing STRIKES times in a row, so a screen still loading is not taken for a broken one.

(() => {
  const ps = window.PsOnGartic;
  const s = ps.settings;
  // the Gartic build our code was read from (ps-on-gartic-lab recordings)
  const CHECKED_BUILD = '7ZN9U_-DiX_eLmlWfyVr6';
  const EVERY_MS = 3000;
  const STRIKES = 3;
  const ERRORS = 3, ERRORS_MS = 60000;
  const $ = (q) => document.querySelector(q);
  const react = (el) => !!el && Object.keys(el).some((k) => k.startsWith('__reactFiber$'));
  const drawing = () => ps.gartic.screen() === 'draw' && !!ps.gartic.book();

  function placed() {
    // a turned paper is measured as if it were straight (gartic/rotate.js)
    const r = ps.rotate.on() ? ps.rotate.layoutRect(ps.gartic.core()) : ps.fit.paperRect(), t = ps.fit.target();
    return !r || !t || (Math.abs(r.left - t.left) < 3 && Math.abs(r.top - t.top) < 3 && Math.abs(r.width - t.width) < 3);
  }

  // fix: what the notice offers when it fails
  const CHECKS = [
    { id: 'draw.paper', when: drawing, ok: () => !!ps.gartic.core() && !!ps.gartic.canvas(), fix: 'classic' },
    { id: 'draw.tools', when: drawing, fix: 'classic',
      ok: () => !!ps.gartic.toolButton('pen') && !!ps.gartic.toolButton('ers') && ps.gartic.sizeButtons().length >= 5 && !!ps.gartic.colourInput() && !!ps.gartic.opacityInput() },
    { id: 'draw.done', when: drawing, ok: () => !!ps.gartic.doneButton(), fix: 'classic' },
    { id: 'draw.pen', when: drawing, ok: () => !ps.pen.broken(), fix: 'classic' },
    { id: 'draw.pieces', when: () => drawing() && react(ps.gartic.canvas()), ok: () => ps.inject.ready() },
    { id: 'draw.clock', when: () => drawing() && react($('.draw .time')), ok: () => !!ps.lobby.propsOf($('.draw .time'), (x) => 'timeStarted' in x && 'elapsedTime' in x, 6) },
    { id: 'draw.fit', when: () => drawing() && s.get('mode') === 'ps' && !!ps.fit.target(), ok: placed, fix: 'classic' },
    { id: 'lobby.store', when: () => ps.lobby.here() && react($('.lobby')), ok: () => !!ps.lobby.store(), fix: 'lobby' },
    { id: 'lobby.rules', when: () => ps.lobby.here() && !!$('.lobby .config .listconf'), ok: () => ps.lobby.rules().length === 9, fix: 'lobby' },
    { id: 'lobby.games', when: () => ps.lobby.here() && !!$('.lobby .game'), ok: () => ps.lobby.games().every((g) => typeof g.mode === 'number'), fix: 'lobby' },
    { id: 'book.store', when: () => ps.book.here() && react($('.book')), ok: () => !!ps.book.state(), fix: 'album' },
    { id: 'turn.store', when: () => ps.turnPage.here() && react(document.querySelector('.first, .write, .result')), ok: () => !!ps.turnPage.state(), fix: 'turns' },
    { id: 'popups', when: () => !!s.get('studioPopups') && !!$('.popup-wrapper'), ok: () => ps.popups.readable(), fix: 'popups' },
  ];
  // id -> { strikes, state: 'ok' | 'broken' | null (not checked yet), at }
  const status = new Map(CHECKS.map((c) => [c.id, { strikes: 0, state: null, at: 0 }]));
  const errorsAt = new Map(); // area -> times
  const brokenAreas = new Map(); // area -> last message
  const told = new Set();      // what the notice already said, this page

  function run() {
    for (const c of CHECKS) {
      const st = status.get(c.id);
      let applies = false, ok = true;
      try { applies = !!c.when(); if (applies) ok = !!c.ok(); } catch (e) { applies = true; ok = false; }
      if (!applies) continue;
      st.at = Date.now();
      if (ok) {
        if (st.state === 'broken') ps.log.info('health', c.id + ' works again');
        st.strikes = 0;
        st.state = 'ok';
        told.delete(c.id);
      } else if (++st.strikes >= STRIKES && st.state !== 'broken') {
        st.state = 'broken';
        ps.log.warn('health', c.id + ' does not work: Gartic may have changed');
      }
    }
    notice();
  }

  ps.on('log', (entry) => {
    if (!entry || entry.level !== 'error') return;
    const now = Date.now();
    const list = (errorsAt.get(entry.area) || []).filter((t) => now - t < ERRORS_MS);
    list.push(now);
    errorsAt.set(entry.area, list);
    if (list.length >= ERRORS && !brokenAreas.has(entry.area)) { brokenAreas.set(entry.area, entry.message); notice(); }
  });

  const build = () => (window.__NEXT_DATA__ && window.__NEXT_DATA__.buildId) || null;
  const broken = () => CHECKS.filter((c) => status.get(c.id).state === 'broken');

  // ----- the notice -----

  let box = null, hidden = false;

  const FIXES = {
    classic: { key: 'health.fix.classic', go: () => s.set('mode', 'classic') },
    lobby: { key: 'health.fix.lobby', go: () => s.set('studioLobby', false) },
    album: { key: 'health.fix.album', go: () => s.set('studioAlbum', false) },
    turns: { key: 'health.fix.turns', go: () => s.set('studioTurns', false) },
    popups: { key: 'health.fix.popups', go: () => s.set('studioPopups', false) },
  };

  function notice() {
    if (!box) return;
    const list = broken();
    const areas = [...brokenAreas.keys()];
    const fresh = [...list.map((c) => c.id), ...areas.map((a) => 'errors.' + a)].filter((id) => !told.has(id));
    if (fresh.length) { hidden = false; fresh.forEach((id) => told.add(id)); }
    const show = !hidden && (list.length || areas.length);
    box.classList.toggle('hidden', !show);
    if (!show) return;
    const { el, icon } = ps.ui;
    const fixes = [...new Set(list.map((c) => c.fix).filter((f) => f && FIXES[f]))];
    const copied = el('span', { class: 'muted' });
    box.replaceChildren(
      el('div', { class: 'health-head' }, icon('debug'), el('b', null, ps.t('health.title')),
        el('button', { class: 'btn square small', title: ps.t('common.close'), 'aria-label': ps.t('common.close'), onclick: () => { hidden = true; notice(); } }, icon('close'))),
      el('ul', null,
        list.map((c) => el('li', null, el('b', null, ps.t('health.' + c.id)), ' ', ps.t('health.' + c.id + '.note'))),
        areas.map((a) => el('li', null, el('b', null, ps.t('health.errors', { area: a })), ' ', brokenAreas.get(a)))),
      el('p', null, ps.t(build() && build() !== CHECKED_BUILD ? 'health.updated' : 'health.maybe')),
      el('div', { class: 'health-actions' },
        fixes.map((f) => el('button', { class: 'btn main small', onclick: () => { FIXES[f].go(); hidden = true; notice(); } }, ps.t(FIXES[f].key))),
        el('button', { class: 'btn line small', onclick: () => {
          navigator.clipboard.writeText(ps.debug.report()).then(() => { copied.textContent = ps.t('debug.report.copied'); }, () => {});
        } }, icon('copy'), ps.t('health.copy')),
        el('button', { class: 'btn line small', onclick: () => ps.debug.open('health') }, ps.t('health.details')),
        copied));
  }

  ps.on('start', () => {
    box = ps.ui.el('div', { class: 'health hidden', role: 'alert' });
    ps.ui.frame().append(box);
    setInterval(ps.safe('health', run), EVERY_MS);
  });
  ps.on('language', () => notice());

  ps.health = {
    run,
    build, checkedBuild: CHECKED_BUILD,
    // for the Debug window and the report
    list: () => CHECKS.map((c) => ({ id: c.id, ...status.get(c.id) })),
    errors: () => [...brokenAreas.entries()],
  };
})();
