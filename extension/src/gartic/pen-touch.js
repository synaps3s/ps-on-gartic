// On Windows with a touch screen (a Cintiq Pro, a 2-in-1) Chrome sends touch events for the pen too, at its
// tip, right after each of its pointer events. Gartic draws with touches: they went into our lines where the
// pen really was, ahead of the smoothing and the pieces still waiting, or started a line of Gartic's own, and
// their touchend closed ours halfway. A pen stroke Ps On Gartic took (its pointerdown prevented) keeps them,
// and so does a finger's tap it took (the bucket on a flip note's frame, features/fill.js).

(() => {
  'use strict';
  const ps = window.PsOnGartic;

  // the latest pen and finger pointerdowns; prevented or not is known once their listeners are done
  let pen = null, tap = null;
  const ours = new Set(); // touch identifiers that are such a pen or tap
  let kept = 0;

  // before fill.js and the pen engine, which stop the pointerdowns they take
  window.addEventListener('pointerdown', (e) => {
    if (!e.isTrusted) return;
    if (e.pointerType === 'pen') pen = e;
    else if (e.pointerType === 'touch') tap = e;
  }, true);

  const same = (down, t, e) => down && down.defaultPrevented && Math.abs(e.timeStamp - down.timeStamp) < 100
    && Math.abs(t.clientX - down.clientX) < 4 && Math.abs(t.clientY - down.clientY) < 4;

  function guard(e) {
    if (!e.isTrusted) return;
    const changed = [...e.changedTouches];
    // a new touch: an identifier left from before (its end went missing) is free again
    if (e.type === 'touchstart') {
      for (const t of changed) {
        ours.delete(t.identifier);
        if (same(pen, t, e)) { ours.add(t.identifier); pen = null; }
        else if (same(tap, t, e)) { ours.add(t.identifier); tap = null; }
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
