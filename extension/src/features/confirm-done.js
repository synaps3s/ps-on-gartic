// Done asks first: for the host Done starts the clock for everyone, and it's easy to press by
// mistake. Settings › Gartic: only when you're the host (from the lobby), always, or never.
//
// Every press of Done passes here, ours and Gartic's own button (Classic), and other extensions
// get it first: an extension that asks "are you sure?" on Gartic's button (listening on document)
// sees a press of it before we act. If it asks, we don't, and its yes comes back here as a click
// on the button: only then the waiting layers and the signature go (layers.js, signature.js).
//
// Gartic's Done (chunk 69, module 4560) is a switch: each press hands in or takes back, and two
// presses before it renders cancel out. So once Done is on its way (after the lines still to
// send), more presses are left out till it gets to Gartic. In one of Gartic's events Done opens
// Gartic's own "send?" popup instead: we ask before the layers and the signature go, and answer
// Gartic's popup ourselves.

(() => {
  const ps = window.PsOnGartic;
  const s = ps.settings;
  const HOST = 'ps-on-gartic:host';
  const OTHERS_MS = 1000;

  // the draw screen doesn't say who the host is: the lobby does, and it stays so for the game
  setInterval(ps.safe('done', () => {
    if (ps.lobby && ps.lobby.here && ps.lobby.here()) sessionStorage.setItem(HOST, ps.lobby.host() ? '1' : '0');
  }), 1000);
  const host = () => sessionStorage.getItem(HOST) === '1';
  const drawing = () => ps.gartic.screen() === 'draw' && !!ps.gartic.book();

  // a new drawing: a turn, a game, a screen
  let drawingNo = 0;

  // pressed again after Done it takes the drawing back: no question then
  const wanted = () => {
    if (!drawing() || ps.gartic.handedIn()) return false;
    const when = s.get('confirmDone');
    return when === 'always' || (when === 'host' && host());
  };
  // something of ours goes before Gartic's Done
  const ours = () => ps.signature.due() || ps.layers.waiting() || ps.pen.busy();

  // ----- the question -----

  let question = null;
  function ask(go, event) {
    const { el, icon } = ps.ui;
    const at = drawingNo;
    const me = ps.windows.show({
      title: ps.t('done.title'), iconName: 'check',
      onClose: () => { if (question === me) question = null; },
      body: () => [
        el('p', { class: 'explain' }, ps.t(event ? 'done.event' : host() ? 'done.host' : 'done.note')),
        el('div', { class: 'inline done-actions' },
          el('button', { class: 'btn line', onclick: () => ps.windows.close() }, ps.t('done.notYet')),
          el('button', { class: 'btn main', onclick: () => {
            ps.windows.close();
            // only for the drawing it was asked on
            if (at === drawingNo && drawing()) go();
          } }, icon('check'), ps.t('bar.done'))),
      ],
    });
    question = me;
  }

  // ----- on its way -----

  // From the press till Gartic has it (gartic/controls.js presses after the lines still to send),
  // and shows it: handed in or taken back, at its next render. A press quicker than HOLD_MS after
  // that is a double click, not Edit (our button may still say Sending)
  const HOLD_MS = 500, SETTLE_MS = 1500;
  let since = 0, sinceNo = 0, settle = null;
  const settling = () => { const now = performance.now(); return !!settle && now < settle.until && (now < settle.hold || ps.gartic.handedIn() === settle.was); };
  const pending = () => sinceNo === drawingNo && (since > 0 || settling());
  const start = () => { since = performance.now(); sinceNo = drawingNo; settle = null; };
  const stop = () => { since = 0; settle = null; };
  // in an event: Gartic's "send?" to answer once our press gets there
  let armed = false, watch = null;

  function newDrawing() {
    drawingNo++;
    stop();
    armed = false;
    eventWatch(null);
    if (question) ps.windows.close();
  }
  ps.on('turn', newDrawing);
  ps.on('game', newDrawing);
  ps.on('screen', newDrawing);

  // never left on: the lines went and the press didn't come (no button, a button Gartic left off)
  setInterval(ps.safe('done', () => {
    if (!since || waitingOthers || ps.pen.busy() || performance.now() - since < 4000) return;
    ps.log.warn('done', 'Done did not get to Gartic');
    stop();
  }), 1000);

  // ----- other extensions -----

  // another extension's window coming up (or shown again), outside Gartic's page and ours, from
  // now till ms later: { promise (true if one did), cancel }
  let waitingOthers = false;
  function othersWindow(ms = OTHERS_MS) {
    const page = document.getElementById('__next');
    const theirs = (n) => n && n.nodeType === 1 && n !== document.documentElement && n !== document.body && n.tagName !== 'PS-ON-GARTIC'
      && !['SCRIPT', 'STYLE', 'LINK', 'META'].includes(n.tagName) && !(page && page.contains(n)) && n.isConnected && n.getClientRects().length > 0;
    let answer;
    const promise = new Promise((r) => { answer = r; });
    const end = (v) => { if (!mo) return; mo.disconnect(); clearTimeout(timer); mo = null; waitingOthers = false; answer(v); };
    let mo = new MutationObserver((list) => {
      for (const m of list) for (const n of m.type === 'childList' ? m.addedNodes : [m.target]) if (theirs(n)) { end(true); return; }
    });
    mo.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class', 'hidden', 'open'] });
    waitingOthers = true;
    const timer = setTimeout(() => end(false), ms);
    return { promise, cancel: () => end(false) };
  }

  // Gartic's button pressed for a moment and stopped before Gartic: if the press never gets this
  // far, another extension took it, to ask or (an anti double click) for nothing. Null when it
  // got here; else whether a window of the other one came up
  let probing = false, reached = false, quiet = false;
  function othersAsk() {
    const b = ps.gartic.doneButton();
    if (!b || b.disabled) return null;
    const look = othersWindow();
    probing = true;
    reached = false;
    try { b.click(); } finally { probing = false; }
    if (reached) { look.cancel(); return null; }
    return look.promise;
  }

  // ----- Done -----

  // layers → signature → Gartic's button. checked: the others already had this press;
  // asked: one of them asked, and this is its yes
  const done = ps.controls.done;
  ps.controls.done = (o = {}) => {
    if (!drawing()) return;
    if (pending()) { ps.log.info('done', 'Done is on its way: this press is left out'); return; }
    const b = ps.gartic.doneButton();
    if (!b) { done(); return; }
    // Gartic's Done is off on an empty paper: nothing of ours would turn it on
    if (b.disabled && !ours()) { ps.log.info('done', 'Gartic\'s Done is off: nothing to hand in'); return; }
    const asking = o.checked ? null : othersAsk();
    if (asking) {
      start();
      const at = drawingNo;
      asking.then((asks) => {
        if (at !== drawingNo) return;
        stop();
        if (asks) { ps.log.info('done', 'Another extension asks first'); return; }
        quiet = true;
        ps.log.warn('done', 'Another extension stopped Done and asked nothing: Done goes on');
        ps.controls.done({ ...o, checked: true });
      });
      return;
    }
    const event = ps.gartic.eventMode();
    const go = () => {
      if (pending()) return;
      start();
      armed = event;
      done();
    };
    // in an event Gartic asks anyway, before anything is sent: we ask in its place
    if (event) ask(go, true);
    else if (!o.asked && wanted()) ask(go);
    else go();
  };

  // ----- Gartic's popup in an event -----

  // the yes of a popup of Gartic's, its last button: from the popup's data (_app gives it as
  // { data: { buttons } }), else the last button on screen
  function popupYes(w) {
    const has = (x) => Array.isArray(x.buttons) || !!(x.data && Array.isArray(x.data.buttons)) || !!(x.popup && Array.isArray(x.popup.buttons));
    const p = ps.lobby.propsOf(w.querySelector('button') || w, has, 30);
    const list = p && (p.buttons || (p.data && p.data.buttons) || (p.popup && p.popup.buttons));
    const last = list && list.length >= 2 ? list[list.length - 1] : null;
    if (last && typeof last.onClick === 'function') return () => last.onClick();
    const shown = [...w.querySelectorAll('.action-popup button')];
    const all = shown.length ? shown : [...w.querySelectorAll('button')];
    return all.length >= 2 ? () => all[all.length - 1].click() : null;
  }
  // the "send?" Gartic opens for our press: a popup that wasn't there before it
  function eventWatch(before) {
    if (watch) { watch.mo.disconnect(); clearInterval(watch.timer); watch = null; }
    if (before === null) return;
    const t0 = performance.now();
    const look = () => {
      const w = [...document.querySelectorAll('.popup-wrapper')].find((x) => x !== before.wrapper);
      const yes = w && popupYes(w);
      if (yes) {
        eventWatch(null);
        yes();
        ps.log.info('done', 'Sent, in Gartic\'s event');
      } else if (performance.now() - t0 > 3000) {
        eventWatch(null);
        ps.log.warn('done', 'Gartic did not ask to send: press its Done again');
      }
    };
    const mo = new MutationObserver(look);
    mo.observe(document.documentElement, { childList: true, subtree: true });
    watch = { mo, timer: setInterval(look, 50) };
  }

  // ----- the clicks -----

  const onDone = (e) => {
    const b = ps.gartic.doneButton();
    return !!b && (e.target === b || b.contains(e.target));
  };
  const halt = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };

  // our last press, got as far as Gartic's page
  let arrivedAt = null;
  function arrived(e) {
    arrivedAt = e;
    since = 0;
    const now = performance.now();
    settle = { was: ps.gartic.handedIn(), hold: now + HOLD_MS, until: now + SETTLE_MS };
    if (armed) { armed = false; eventWatch({ wrapper: document.querySelector('.popup-wrapper') }); }
  }

  // our last press as it leaves: if it never gets to the page, another extension stopped it
  window.addEventListener('click', (e) => {
    if (!ps.controls.pressing() || !onDone(e)) return;
    const b = ps.gartic.doneButton();
    const look = othersWindow();
    Promise.resolve().then(() => {
      if (arrivedAt === e || quiet) look.cancel();
      if (arrivedAt === e) return;
      ps.log.warn('done', 'Another extension stopped Done on its way to Gartic');
      look.promise.then((asks) => {
        if (asks) { stop(); armed = false; ps.log.info('done', 'Another extension asks first'); return; }
        // pressed through Gartic's own handler: no click for anyone to stop
        const p = b && b.isConnected && ps.lobby.propsOf(b, (x) => typeof x.onClick === 'function', 2);
        if (!p) { stop(); armed = false; ps.log.warn('done', 'Done did not get to Gartic'); return; }
        arrived(null);
        p.onClick();
      });
    });
  }, true);

  // on the root element: after the listeners on document (other extensions'), before Gartic's page
  document.documentElement.addEventListener('click', (e) => {
    if (!drawing() || !onDone(e)) return;
    if (ps.controls.pressing()) { arrived(e); return; }
    if (probing) { reached = true; halt(e); return; }
    // a second press would take the first one back
    if (pending()) { halt(e); ps.log.info('done', 'Done is on its way: this press is left out'); return; }
    // after this click is over: a button doesn't take a click() while its own click() runs
    if (!e.isTrusted) { halt(e); setTimeout(() => ps.controls.done({ checked: true, asked: true }), 0); return; }
    // a real click on Gartic's own button (Classic): ours only when something of ours is due
    if (wanted() || ours()) { halt(e); setTimeout(() => ps.controls.done({ checked: true }), 0); }
  }, true);

  ps.doneGuard = { host, wanted, othersAsk, pending };
})();
