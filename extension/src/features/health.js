// Watches the parts of Gartic that Ps On Gartic relies on. When Gartic changes its site, one of
// these stops being true: a notice says what doesn't work and offers Gartic's own screen instead.
// It tells errors piling up in one part, and pieces of the drawing lost on the way, too.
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

  const has = (o, f) => !!o && typeof o[f] === 'function';
  const penProblems = () => (has(ps.pen, 'problems') ? ps.pen.problems() || [] : []);
  // Gartic's lobby data, while our lobby is on
  const lobbyData = () => { const st = ps.studio('studioLobby') && ps.lobby.here() && ps.lobby.store(); return st && st.data ? st.data : null; };
  const modOn = () => ps.modPage.site() && ps.studio('studioMod');

  // pieces of ours that never got to Gartic, or not into the album (gartic/socket.js): the ones
  // lost over the last two minutes, so a single one now and then is no alarm
  const LOST = 5, LOST_MS = 120000;
  let lostSeen = null;
  const lostAt = []; // [time, how many]
  function lostLately() {
    const l = ps.socket.losses() || {};
    const total = (+l.dropped || 0) + (+l.missing || 0), now = Date.now();
    if (lostSeen !== null && total > lostSeen) lostAt.push([now, total - lostSeen]);
    lostSeen = total;
    while (lostAt.length && now - lostAt[0][0] > LOST_MS) lostAt.shift();
    return lostAt.reduce((n, [, k]) => n + k, 0);
  }

  // fix: what the notice offers when it fails; strikes: failed looks in a row before it counts
  const CHECKS = [
    { id: 'draw.paper', when: drawing, ok: () => !!ps.gartic.core() && !!ps.gartic.canvas(), fix: 'classic' },
    { id: 'draw.tools', when: drawing, fix: 'classic',
      ok: () => !!ps.gartic.toolButton('pen') && !!ps.gartic.toolButton('ers') && ps.gartic.sizeButtons().length >= 5 && !!ps.gartic.colourInput() && !!ps.gartic.opacityInput() },
    { id: 'draw.done', when: drawing, ok: () => !!ps.gartic.doneButton(), fix: 'classic' },
    // Gartic's mousedown on the paper, which the pen goes through (pen/engine.js)
    { id: 'draw.pen', when: () => drawing() && !ps.classic(), ok: () => !ps.pen.broken() && !penProblems().includes('hook'), fix: 'classic' },
    // its onChangeThickness, for the sizes between its five buttons
    { id: 'draw.sizes', when: () => drawing() && !ps.classic() && has(ps.pen, 'problems'), ok: () => !penProblems().includes('thickness'), fix: 'classic' },
    { id: 'draw.pieces', when: () => drawing() && react(ps.gartic.canvas()), ok: () => ps.inject.ready() },
    { id: 'draw.clock', when: () => drawing() && react($('.draw .time')), ok: () => !!ps.lobby.propsOf($('.draw .time'), (x) => 'timeStarted' in x && 'elapsedTime' in x, 6) },
    { id: 'draw.fit', when: () => drawing() && s.get('mode') === 'ps' && !!ps.fit.target(), ok: placed, fix: 'classic' },
    // not Gartic changing: the connection, or a turn that ended while pieces were waiting
    { id: 'send.lost', when: () => has(ps.socket, 'losses'), ok: () => lostLately() < LOST, strikes: 1, net: true },
    { id: 'lobby.store', when: () => ps.lobby.here() && react($('.lobby')), ok: () => !!ps.lobby.store(), fix: 'lobby' },
    { id: 'lobby.rules', when: () => ps.lobby.here() && !!$('.lobby .config .listconf'), ok: () => ps.lobby.rules().length === 9, fix: 'lobby' },
    { id: 'lobby.games', when: () => ps.lobby.here() && !!$('.lobby .game'), ok: () => ps.lobby.games().every((g) => typeof g.mode === 'number'), fix: 'lobby' },
    // the host's Invite and Start (pages/lobby: .actions), and the players Gartic lists
    { id: 'lobby.start', when: () => { const d = lobbyData(); return !!(d && d.user && d.user.owner); }, ok: () => ps.lobby.actions().length >= 2, fix: 'lobby' },
    { id: 'lobby.players', when: () => { const d = lobbyData(); return !!(d && Array.isArray(d.users) && d.users.length); }, ok: () => ps.lobby.players().some((u) => !u.empty), fix: 'lobby' },
    { id: 'book.store', when: () => ps.book.here() && react($('.book')), ok: () => !!ps.book.state(), fix: 'album' },
    { id: 'turn.store', when: () => ps.turnPage.here() && react(document.querySelector('.first, .write, .result')), ok: () => !!ps.turnPage.state(), fix: 'turns' },
    { id: 'popups', when: () => ps.studio('studioPopups') && !!$('.popup-wrapper'), ok: () => ps.popups.readable(), fix: 'popups' },
    // the moderator's page (gartic/mod.js): the cards' data, the cards and Confirm
    { id: 'mod.rate', when: () => modOn() && react($('[class*="Rate_rate"]')), ok: () => !!ps.modPage.state(), fix: 'mod' },
    { id: 'mod.cards', when: () => { const st = modOn() && ps.modPage.state(); return !!st && st.cards.length > 0; },
      ok: () => ps.modPage.state().cards.every((c) => !!c.el) && !!$('[class*="Rate_bottom"] button'), fix: 'mod' },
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
      } else if (++st.strikes >= (c.strikes || STRIKES) && st.state !== 'broken') {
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

  // done: the fix is already on, nothing to offer
  const FIXES = {
    classic: { key: 'health.fix.classic', go: () => s.set('mode', 'classic'), done: () => ps.classic() },
    lobby: { key: 'health.fix.lobby', go: () => s.set('studioLobby', false), done: () => !s.get('studioLobby') },
    album: { key: 'health.fix.album', go: () => s.set('studioAlbum', false), done: () => !s.get('studioAlbum') },
    turns: { key: 'health.fix.turns', go: () => s.set('studioTurns', false), done: () => !s.get('studioTurns') },
    popups: { key: 'health.fix.popups', go: () => s.set('studioPopups', false), done: () => !s.get('studioPopups') },
    mod: { key: 'health.fix.mod', go: () => s.set('studioMod', false), done: () => s.get('studioMod') === false },
  };
  // errors piling up in a screen's part (interface/layout.js): the same way out as its checks
  const AREA_FIX = { draw: 'classic', pen: 'classic', layers: 'classic', lobby: 'lobby', album: 'album', turns: 'turns', popups: 'popups', mod: 'mod' };
  const areaName = (a) => { const k = 'health.area.' + a, t = ps.t(k); return t === k ? a : t; };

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
    const fixes = [...new Set([...list.map((c) => c.fix), ...areas.map((a) => AREA_FIX[a])].filter((f) => f && FIXES[f] && !FIXES[f].done()))];
    const copied = el('span', { class: 'muted' });
    box.replaceChildren(
      el('div', { class: 'health-head' }, icon('debug'), el('b', null, ps.t('health.title')),
        el('button', { class: 'btn square small', title: ps.t('common.close'), 'aria-label': ps.t('common.close'), onclick: () => { hidden = true; notice(); } }, icon('close'))),
      el('ul', null,
        list.map((c) => el('li', null, el('b', null, ps.t('health.' + c.id)), ' ', ps.t('health.' + c.id + '.note'))),
        areas.map((a) => el('li', null, el('b', null, ps.t('health.errors', { area: areaName(a) })), ' ', brokenAreas.get(a)))),
      ...(areas.length || list.some((c) => !c.net) ? [el('p', null, ps.t(build() && build() !== CHECKED_BUILD ? 'health.updated' : 'health.maybe'))] : []),
      el('div', { class: 'health-actions' },
        fixes.map((f) => el('button', { class: 'btn main small', onclick: () => { FIXES[f].go(); hidden = true; notice(); } }, ps.t(FIXES[f].key))),
        el('button', { class: 'btn line small', onclick: () => {
          navigator.clipboard.writeText(ps.debug.report()).then(() => { copied.textContent = ps.t('debug.report.copied'); }, () => {});
        } }, icon('copy'), ps.t('health.copy')),
        el('button', { class: 'btn line small', onclick: () => ps.debug.open('health') }, ps.t('health.details')),
        copied));
  }

  // the game's pages, and the moderator's (start.js)
  function begin() {
    if (box) return;
    box = ps.ui.el('div', { class: 'health hidden', role: 'alert' });
    ps.ui.frame().append(box);
    setInterval(ps.safe('health', run), EVERY_MS);
  }
  ps.on('start', begin);
  ps.on('mod-start', begin);
  ps.on('language', () => notice());

  ps.health = {
    run,
    build, checkedBuild: CHECKED_BUILD,
    // for the Debug window and the report
    list: () => CHECKS.map((c) => ({ id: c.id, ...status.get(c.id) })),
    errors: () => [...brokenAreas.entries()],
    areaName,
  };
})();
