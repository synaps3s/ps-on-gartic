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
    if (!(e.ctrlKey || e.metaKey) || !e.target.closest || !e.target.closest('.draw .core')) return;
    zoom = Math.min(Math.max(MIN, zoom - 0.002 * e.deltaY), MAX);
    changed();
  }, { capture: true, passive: true });

  // middle-button drag pans (holds Space)
  window.addEventListener('mousedown', (e) => {
    if (!e.isTrusted || ps.classic() || e.button !== 1 || zoom <= MIN || !e.target.closest || !e.target.closest('.draw .core')) return;
    e.preventDefault();
    middle = true;
    if (!hand) key('keydown', 32);
  }, true);
  window.addEventListener('mouseup', (e) => {
    if (!middle || e.button !== 1) return;
    middle = false;
    if (!hand) key('keyup', 32);
  }, true);

  // Gartic resets zoom each turn
  ps.on('turn', () => { zoom = 1; hand = false; changed(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && hand && !ps.elsewhere(e)) setHand(false); }, true);

  ps.zoom = { zoomIn, zoomOut, whole, setHand, level: () => zoom, hand: () => hand };
})();
