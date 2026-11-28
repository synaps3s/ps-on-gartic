// Done asks first: for the host Done starts the clock for everyone, and it's easy to press by
// mistake. Settings › Gartic: only when you're the host (from the lobby), always, or never.

(() => {
  const ps = window.PsOnGartic;
  const s = ps.settings;
  const HOST = 'ps-on-gartic:host';

  // the draw screen doesn't say who the host is: the lobby does, and it stays so for the game
  setInterval(ps.safe('done', () => {
    if (ps.lobby && ps.lobby.here && ps.lobby.here()) sessionStorage.setItem(HOST, ps.lobby.host() ? '1' : '0');
  }), 1000);
  const host = () => sessionStorage.getItem(HOST) === '1';

  // pressed again after Done it takes it back: no question then
  let doneThisTurn = false;
  ps.on('turn', () => { doneThisTurn = false; });

  const wanted = () => {
    if (doneThisTurn) return false;
    const when = s.get('confirmDone');
    return when === 'always' || (when === 'host' && host());
  };

  function ask(go) {
    const { el, icon } = ps.ui;
    ps.windows.show({
      title: ps.t('done.title'), iconName: 'check',
      body: () => [
        el('p', { class: 'explain' }, ps.t(host() ? 'done.host' : 'done.note')),
        el('div', { class: 'inline done-actions' },
          el('button', { class: 'btn line', onclick: () => ps.windows.close() }, ps.t('done.notYet')),
          el('button', { class: 'btn main', onclick: () => { ps.windows.close(); go(); } }, icon('check'), ps.t('bar.done'))),
      ],
    });
  }

  const done = ps.controls.done;
  ps.controls.done = () => {
    const go = () => { doneThisTurn = !doneThisTurn; done(); };
    if (wanted()) ask(go); else go();
  };

  // Gartic's own Done button (Classic mode); our clicks on it aren't trusted and pass
  document.addEventListener('click', (e) => {
    if (!e.isTrusted || !wanted()) return;
    const b = ps.gartic.doneButton();
    if (!b || !(e.target === b || b.contains(e.target))) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    ps.controls.done();
  }, true);

  ps.doneGuard = { host, wanted };
})();
