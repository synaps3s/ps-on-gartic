// Gartic's scale ~ min((innerWidth - m) / 1150, innerHeight / 766), m 180 below 1920 px wide and 320
// from there up, also used to map the mouse,
// so CSS scaling would misplace lines: fake innerWidth/innerHeight during a resize event instead,
// then translate .screen to centre the paper (the notebook frame goes under our panels).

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

  // A real resize resets Gartic's scale (_app: K() reads innerWidth at once). It goes on to
  // everyone, other extensions too, and ours is put back once they've all had it: in an animation
  // frame, which comes before the next paint, so the paper never shows at Gartic's size. (Not a
  // microtask: the browser runs those between one listener and the next, before Gartic's.)
  window.addEventListener('resize', (e) => {
    if (!e.isTrusted || !on) return;
    requestAnimationFrame(() => {
      if (!on) return;
      lastScale = 0;
      ps.fit.update();
    });
  }, true);

  function centre() {
    const paper = g.core(), box = g.screenBox(), a = freeArea;
    if (!on || !paper || !box || !a) return;
    const r = paper.getBoundingClientRect();
    const now = (box.style.translate || '0px 0px').split(' ').map(parseFloat);
    const dx = a.x + a.w / 2 - (r.left + r.width / 2);
    const dy = a.y + a.h / 2 - (r.top + r.height / 2);
    if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) box.style.translate = Math.round(now[0] + dx) + 'px ' + Math.round((now[1] || 0) + dy) + 'px';
  }

  ps.fit = {
    // area: { x, y, w, h } in window px, or null for Gartic's own layout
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
      requestAnimationFrame(centre);
    },
    // Gartic recomputes its size on some screen changes: reapply ours
    check() {
      if (!on || !lastScale) return;
      const paper = g.core();
      if (!paper || !paper.offsetWidth) return;
      const real = ps.rotate.layoutRect(paper).width / paper.offsetWidth;
      if (Math.abs(real - lastScale) / lastScale > 0.01) {
        ps.log.info('fit', 'Gartic changed the paper size, putting ours back');
        lastScale = 0;
        ps.fit.update();
        return;
      }
      centre();
    },
    off() {
      if (!on) return;
      on = false;
      lastScale = 0;
      const box = g.screenBox();
      if (box) box.style.translate = '';
      tellGartic(0);
    },
    paperRect() {
      const c = g.core();
      return c ? c.getBoundingClientRect() : null;
    },
    // where the paper ends up once Gartic has taken our scale
    target() {
      const paper = g.core(), a = freeArea;
      if (!on || !paper || !a || !paper.offsetWidth) return null;
      const k = Math.min(a.w / paper.offsetWidth, a.h / paper.offsetHeight);
      const w = paper.offsetWidth * k, h = paper.offsetHeight * k;
      const left = a.x + (a.w - w) / 2, top = a.y + (a.h - h) / 2;
      return { left, top, width: w, height: h, right: left + w, bottom: top + h };
    },
  };
})();
