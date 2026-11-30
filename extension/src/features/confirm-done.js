// Done asks first: for the host Done starts the clock for everyone, and it's easy to press by
// mistake. Settings › Gartic: only when you're the host (from the lobby), always, or never.
//
// Every press of Done passes here, ours and Gartic's own button (Classic), and other extensions
// get it first: an extension that asks "are you sure?" on Gartic's button (listening on document)
// sees a press of it before we act. If it asks, we don't, and its yes comes back here as a click
// on the button: only then the waiting layers and the signature go (layers.js, signature.js).

(() => {
  const ps = window.PsOnGartic;
  const s = ps.settings;
  const HOST = 'ps-on-gartic:host';

  // the draw screen doesn't say who the host is: the lobby does, and it stays so for the game
  setInterval(ps.safe('done', () => {
    if (ps.lobby && ps.lobby.here && ps.lobby.here()) sessionStorage.setItem(HOST, ps.lobby.host() ? '1' : '0');
  }), 1000);
  const host = () => sessionStorage.getItem(HOST) === '1';

  // pressed again after Done it takes the drawing back: no question then
  const wanted = () => {
    if (ps.gartic.handedIn()) return false;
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

  // Gartic's button pressed for a moment and stopped before Gartic: if the press never gets this
  // far, another extension took it to ask
  let probing = false, reached = false;
  function othersAsk() {
    const b = ps.gartic.doneButton();
    if (!b || b.disabled) return false;
    probing = true;
    reached = false;
    try { b.click(); } finally { probing = false; }
    return !reached;
  }

  // layers → signature → Gartic's button. checked: the others already had this press;
  // asked: one of them asked, and this is its yes
  const done = ps.controls.done;
  ps.controls.done = (o = {}) => {
    if (!o.checked && othersAsk()) { ps.log.info('done', 'Another extension asks first'); return; }
    if (!o.asked && wanted()) ask(() => done()); else done();
  };

  const onDone = (e) => {
    const b = ps.gartic.doneButton();
    return !!b && (e.target === b || b.contains(e.target));
  };
  const stop = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
  // on the root element: after the listeners on document (other extensions'), before Gartic's page
  document.documentElement.addEventListener('click', (e) => {
    if (!onDone(e) || ps.controls.pressing()) return;
    if (probing) { reached = true; stop(e); return; }
    // after this click is over: a button doesn't take a click() while its own click() runs
    if (!e.isTrusted) { stop(e); setTimeout(() => ps.controls.done({ checked: true, asked: true }), 0); return; }
    // a real click on Gartic's own button (Classic): ours only when something of ours is due
    if (wanted() || ps.signature.due() || ps.layers.waiting()) { stop(e); setTimeout(() => ps.controls.done({ checked: true }), 0); }
  }, true);

  ps.doneGuard = { host, wanted, othersAsk };
})();
