// Makes Gartic's paper fill the space our panels leave free.
//
// Gartic picks its own size from the window, roughly
//     scale = min((window width - 180) / 1150, window height / 766)
// and uses that same scale to turn the mouse position into a point on the
// paper. Stretching the page with CSS would put your lines in the wrong
// place, so instead we tell Gartic a different window height for a moment
// while it handles a resize, and it picks the scale we want itself. Then
// we slide its screen over so the paper sits in the middle of the free space.
// Only the white paper is fitted: Gartic's notebook around it (the purple
// frame, the header) goes under our panels.

(() => {
  const ps = window.PsOnGartic;
  const g = ps.gartic;
  const BASE_H = 766;

  const real = (name) => Object.getOwnPropertyDescriptor(window, name) || Object.getOwnPropertyDescriptor(Window.prototype, name);
  const realWidth = real('innerWidth'), realHeight = real('innerHeight');
  let pretend = null;
  let usable = true;
  try {
    Object.defineProperty(window, 'innerWidth', { configurable: true, enumerable: true, get() { return pretend ? pretend.w : realWidth.get.call(window); }, set() {} });
    Object.defineProperty(window, 'innerHeight', { configurable: true, enumerable: true, get() { return pretend ? pretend.h : realHeight.get.call(window); }, set() {} });
  } catch (e) {
    usable = false;
    ps.log.error('fit', 'Cannot resize the paper in this browser', e);
  }

  function tellGartic(scale) {
    pretend = scale ? { w: 100000, h: BASE_H * scale } : null;
    try { window.dispatchEvent(new Event('resize')); } finally { pretend = null; }
  }

  let on = false;
  let lastScale = 0;
  let freeArea = null;

  // Real resizes: Gartic would undo our size, so it gets ours instead
  window.addEventListener('resize', (e) => {
    if (!e.isTrusted || !on) return;
    e.stopImmediatePropagation();
    lastScale = 0;
    ps.fit.update();
  }, true);

  ps.fit = {
    // area: the free space in window pixels, { x, y, w, h }, or null to give
    // Gartic its own layout back
    set(area) {
      freeArea = area;
      ps.fit.update();
    },
    update() {
      const paper = g.core(), box = g.screenBox();
      if (!usable || !freeArea || !paper || !box || !paper.offsetWidth || realWidth.get.call(window) <= 640) { ps.fit.off(); return; }
      on = true;
      const a = freeArea;
      const scale = Math.min(a.w / paper.offsetWidth, a.h / paper.offsetHeight);
      if (Math.abs(scale - lastScale) > 0.001) {
        lastScale = scale;
        tellGartic(scale);
        ps.stats.set('paper scale', scale.toFixed(2));
      }
      requestAnimationFrame(() => {
        const r = paper.getBoundingClientRect();
        const now = (box.style.translate || '0px 0px').split(' ').map(parseFloat);
        const dx = a.x + a.w / 2 - (r.left + r.width / 2);
        const dy = a.y + a.h / 2 - (r.top + r.height / 2);
        if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) box.style.translate = (now[0] + dx) + 'px ' + ((now[1] || 0) + dy) + 'px';
      });
    },
    // Gartic sometimes works out its own size again (when a screen opens,
    // for example) and undoes ours. If the paper isn't the size we asked
    // for, ask again.
    check() {
      if (!on || !lastScale) return;
      const paper = g.core();
      if (!paper || !paper.offsetWidth) return;
      const real = paper.getBoundingClientRect().width / paper.offsetWidth;
      if (Math.abs(real - lastScale) / lastScale > 0.01) {
        ps.log.info('fit', 'Gartic changed the paper size, putting ours back');
        lastScale = 0;
        ps.fit.update();
      }
    },
    off() {
      if (!on) return;
      on = false;
      lastScale = 0;
      const box = g.screenBox();
      if (box) box.style.translate = '';
      tellGartic(0);
    },
    // Where the paper is on screen right now
    paperRect() {
      const c = g.core();
      return c ? c.getBoundingClientRect() : null;
    },
  };
})();
