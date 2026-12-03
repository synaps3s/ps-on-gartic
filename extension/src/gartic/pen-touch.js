// On Windows with a touch screen (a Cintiq Pro, a 2-in-1) Chrome sends touch events for the pen too, at its
// tip, right after each of its pointer events. Gartic draws with touches: they went into our lines where the
// pen really was, ahead of the smoothing and the pieces still waiting, or started a line of Gartic's own, and
// their touchend closed ours halfway. A pen stroke Ps On Gartic took (its pointerdown prevented) keeps them.

(() => {
  'use strict';
  const ps = window.PsOnGartic;

  let pen = null;         // the latest pen pointerdown; prevented or not is known once its listeners are done
  const ours = new Set(); // touch identifiers that are such a pen
  let kept = 0;

  // before fill.js and the pen engine, which stop the pointerdowns they take
  window.addEventListener('pointerdown', (e) => { if (e.isTrusted && e.pointerType === 'pen') pen = e; }, true);

  const sameAsPen = (t, e) => pen && pen.defaultPrevented && Math.abs(e.timeStamp - pen.timeStamp) < 100
    && Math.abs(t.clientX - pen.clientX) < 4 && Math.abs(t.clientY - pen.clientY) < 4;

  function guard(e) {
    if (!e.isTrusted) return;
    const changed = [...e.changedTouches];
    // a new touch: an identifier left from before (its end went missing) is free again
    if (e.type === 'touchstart') {
      for (const t of changed) {
        ours.delete(t.identifier);
        if (sameAsPen(t, e)) { ours.add(t.identifier); pen = null; }
      }
    }
    if (!changed.some((t) => ours.has(t.identifier))) return;
    e.stopImmediatePropagation();
    if (e.cancelable) e.preventDefault();
    kept++;
    if (e.type === 'touchend' || e.type === 'touchcancel') for (const t of changed) ours.delete(t.identifier);
  }
  for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) {
    window.addEventListener(type, guard, { capture: true, passive: false });
  }

  ps.penTouch = { kept: () => kept };
})();
