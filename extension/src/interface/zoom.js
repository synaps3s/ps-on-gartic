// Drives Gartic's own zoom through its keys, so lines still land under the pen.

(() => {
  const ps = window.PsOnGartic;
  const MIN = 1, MAX = 3, STEP = 0.4; // Gartic's own limits and step

  let zoom = 1;       // tracked: Gartic's own can't be read
  let hand = false;
  let middle = false;

  const key = (type, code) => {
    const ev = new KeyboardEvent(type, { bubbles: true, cancelable: true });
    Object.defineProperty(ev, 'keyCode', { get: () => code });
    Object.defineProperty(ev, 'which', { get: () => code });
    document.dispatchEvent(ev);
  };
  const changed = () => ps.emit('zoom', zoom);

  function zoomIn() { key('keydown', 187); key('keyup', 187); zoom = Math.min(MAX, zoom + STEP); changed(); }
  function zoomOut() { key('keydown', 189); key('keyup', 189); zoom = Math.max(MIN, zoom - STEP); if (zoom === MIN) setHand(false); changed(); }
  function whole() { key('keydown', 48); key('keyup', 48); zoom = 1; setHand(false); changed(); }

  // Gartic pans while Space is held
  function setHand(on) {
    on = !!on && zoom > MIN;
    if (on === hand) return;
    hand = on;
    key(on ? 'keydown' : 'keyup', 32);
    changed();
  }

  // real keys and wheel: count them the way Gartic does
  window.addEventListener('keydown', (e) => {
    if (!e.isTrusted || !ps.gartic.book() || ps.elsewhere(e)) return;
    const t = e.composedPath ? e.composedPath()[0] : e.target;
    if (t && (t.isContentEditable || t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && t.type === 'text'))) return;
    if (e.keyCode === 187 || e.keyCode === 107) { zoom = Math.min(MAX, zoom + STEP); changed(); }
    else if (e.keyCode === 189 || e.keyCode === 109) { zoom = Math.max(MIN, zoom - STEP); changed(); }
    else if (e.keyCode === 48) { zoom = 1; changed(); }
  }, true);
  window.addEventListener('wheel', (e) => {
    if (!(e.ctrlKey || e.metaKey) || !ps.gartic.onPaper(e.target)) return;
    zoom = Math.min(Math.max(MIN, zoom - 0.002 * e.deltaY), MAX);
    changed();
  }, { capture: true, passive: true });

  // middle-button drag pans (holds Space). Gartic ends a pan on its own mouseup by putting its
  // hand cursor back ("grab", pages/draw) and takes it off on Space's keyup: so Space is let go
  // after that mouseup. Let go before it, the hand stayed on and the pen took it for a pan
  let letGo = 0;
  window.addEventListener('mousedown', (e) => {
    if (!e.isTrusted || ps.classic() || e.button !== 1 || zoom <= MIN || !ps.gartic.onPaper(e.target)) return;
    e.preventDefault();
    letGo++;
    if (!middle && !hand) key('keydown', 32);
    middle = true;
  }, true);
  function releaseMiddle() {
    if (!middle) return;
    const t = ++letGo;
    setTimeout(() => {
      if (t !== letGo) return;
      middle = false;
      if (!hand) key('keyup', 32);
      unstick();
    }, 0);
  }
  window.addEventListener('mouseup', (e) => { if (e.button === 1) releaseMiddle(); else setTimeout(unstick, 0); }, true);
  // let go outside the window: no mouseup came, the next move says so
  window.addEventListener('pointermove', (e) => { if (middle && e.isTrusted && !(e.buttons & 4)) releaseMiddle(); }, true);

  // Space let go before the mouse button: Gartic's mouseup puts its hand back all the same, and
  // there it would stay. Taken off once nothing holds Space
  let space = false; // the real key
  for (const type of ['keydown', 'keyup']) window.addEventListener(type, (e) => { if (e.isTrusted && e.keyCode === 32) space = type === 'keydown'; }, true);
  window.addEventListener('blur', () => { space = false; releaseMiddle(); });
  function unstick() {
    if (space || hand || middle || (ps.pen && ps.pen.panning && ps.pen.panning())) return;
    for (const x of document.querySelectorAll('.draw [style*="cursor"]')) if (x.style.cursor === 'grab') x.style.cursor = '';
  }

  // Gartic resets zoom each turn
  ps.on('turn', () => { zoom = 1; hand = false; changed(); });
  // taken here: other extensions use Escape too (Streamer Tools hides everything with it)
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && hand && !ps.elsewhere(e) && !ps.ui.opened()) { e.stopPropagation(); setHand(false); } }, true);

  ps.zoom = { zoomIn, zoomOut, whole, setHand, level: () => zoom, hand: () => hand, middle: () => middle };
})();
