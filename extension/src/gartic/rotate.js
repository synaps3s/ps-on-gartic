// Turning the paper while you draw, as in Procreate: only the view turns. Gartic works out where
// the pen is from the paper's box on screen, which turning changes, so while it's turned every
// stroke goes through pen/engine.js, which gives Gartic the point as if the paper were straight
// (tried on the real Gartic: the pieces sent are the same as with a straight paper).
//   client: where things are on the screen; layout: where they'd be with the paper straight.

(() => {
  const ps = window.PsOnGartic;
  let angle = 0; // degrees, clockwise
  let fit = 1;   // made smaller so the turned paper still fits the room (layout.js tells the room)
  let room = null;

  const core = () => ps.gartic.core();
  const rad = () => (angle * Math.PI) / 180;

  // boxes as if the paper were straight: the turn taken off for a moment (no repaint happens)
  let cache = new Map(), cacheFrame = 0;
  function layoutRect(el) {
    if (!el) return null;
    const c = core();
    if (!angle || !c || !c.contains(el)) return el.getBoundingClientRect();
    if (!cacheFrame) cacheFrame = requestAnimationFrame(() => { cache = new Map(); cacheFrame = 0; });
    if (cache.has(el)) return cache.get(el);
    const was = c.style.transform;
    c.style.transform = 'none';
    const r = el.getBoundingClientRect();
    c.style.transform = was;
    cache.set(el, r);
    return r;
  }

  // the turn goes round the middle of the paper's frame
  function centre() {
    const r = layoutRect(core());
    return r ? [r.left + r.width / 2, r.top + r.height / 2] : [0, 0];
  }
  function turn([x, y], by, k) {
    const [cx, cy] = centre();
    const c = Math.cos(by), s = Math.sin(by);
    const dx = (x - cx) * k, dy = (y - cy) * k;
    return [cx + dx * c - dy * s, cy + dx * s + dy * c];
  }
  const toLayout = (x, y) => (angle ? turn([x, y], -rad(), 1 / fit) : [x, y]);
  const toClient = (x, y) => (angle ? turn([x, y], rad(), fit) : [x, y]);

  // what Gartic needs for a layout point: it measures from the turned canvas's box
  function forGartic(x, y) {
    if (!angle) return [x, y];
    const c = ps.gartic.canvas();
    if (!c) return [x, y];
    const box = c.getBoundingClientRect(), straight = layoutRect(c);
    return [box.left + (x - straight.left), box.top + (y - straight.top)];
  }

  // an event with its pointer where it would be on the straight paper
  function event(e) {
    if (!angle || !e || typeof e.clientX !== 'number') return e;
    const [x, y] = toLayout(e.clientX, e.clientY);
    return new Proxy(e, {
      get(t, k) {
        if (k === 'clientX') return x;
        if (k === 'clientY') return y;
        if (k === 'getCoalescedEvents') return () => (t.getCoalescedEvents ? t.getCoalescedEvents() : []).map(event);
        if (k === 'getPredictedEvents') return () => (t.getPredictedEvents ? t.getPredictedEvents() : []).map(event);
        const v = t[k];
        return typeof v === 'function' ? v.bind(t) : v;
      },
    });
  }

  // a move as Gartic's pan reads it (its movement, in the paper's own pixels): turned back, so the
  // drawing follows the pointer and not the paper's slant
  function movement(e) {
    if (!angle || !e || typeof e.movementX !== 'number') return e;
    const c = Math.cos(-rad()), sn = Math.sin(-rad());
    const mx = (e.movementX * c - e.movementY * sn) / fit, my = (e.movementX * sn + e.movementY * c) / fit;
    return new Proxy(e, {
      get(t, k) {
        if (k === 'movementX') return mx;
        if (k === 'movementY') return my;
        const v = t[k];
        return typeof v === 'function' ? v.bind(t) : v;
      },
    });
  }

  // the paper's corners on screen, for the desk around a turned paper (its frame: zoomed in, the canvas is bigger)
  function corners() {
    const r = layoutRect(core());
    if (!r) return null;
    return [[r.left, r.top], [r.right, r.top], [r.right, r.bottom], [r.left, r.bottom]].map((p) => toClient(...p));
  }

  // as big as it can be once turned, never bigger than straight. The paper's frame, not the canvas:
  // Gartic's zoom makes the canvas bigger inside it
  function fitNow() {
    const c = core();
    if (!angle || !room || !c) return 1;
    const was = c.style.transform;
    c.style.transform = 'none';
    const r = c.getBoundingClientRect();
    c.style.transform = was;
    const cos = Math.abs(Math.cos(rad())), sin = Math.abs(Math.sin(rad()));
    const w = r.width * cos + r.height * sin, h = r.width * sin + r.height * cos;
    return Math.min(1, (room.w * 0.96) / w, (room.h * 0.96) / h);
  }
  const transform = () => (angle ? 'rotate(' + angle + 'deg)' + (fit < 1 ? ' scale(' + fit.toFixed(4) + ')' : '') : '');

  function apply() {
    const c = core();
    if (!c) return;
    fit = fitNow();
    const want = transform();
    if (c.style.transform !== want) { c.style.transform = want; c.style.transformOrigin = angle ? '50% 50%' : ''; }
    document.documentElement.classList.toggle('ps-turned', !!angle);
    cache = new Map();
  }

  function set(deg) {
    let a = Math.round(deg) % 360;
    if (a > 180) a -= 360;
    if (a <= -180) a += 360;
    if (a === angle) return;
    angle = a;
    apply();
    ps.log.info('rotate', 'Paper turned to ' + angle + '°');
    ps.emit('rotate', angle);
  }

  // a new turn can bring a new paper: keep it turned; Classic and other screens: straight
  setInterval(ps.safe('rotate', () => {
    if (angle && (ps.classic() || ps.gartic.screen() !== 'draw')) { set(0); return; }
    const c = core();
    if (c && angle && c.style.transform !== transform()) apply();
  }), 300);

  ps.rotate = {
    angle: () => angle, on: () => !!angle, set, by: (d) => set(angle + d), reset: () => set(0),
    // the space the paper has (layout.js): a turned paper is made to fit it
    room(r) { const k = r && [r.x, r.y, r.w, r.h].join(); if (k === (room && [room.x, room.y, room.w, room.h].join())) return; room = r; if (angle) apply(); },
    layoutRect, toLayout, toClient, forGartic, event, movement, corners,
    // the paper's turn as CSS, for what goes over it the same way (grid, shadow)
    css: () => transform(),
  };
})();
