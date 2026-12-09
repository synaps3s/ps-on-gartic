// Turning the paper while you draw, as in Procreate: only the view turns. Gartic works out where
// the pen is from the paper's box on screen, which turning changes, so while it's turned every
// stroke goes through pen/engine.js, which gives Gartic the point as if the paper were straight
// (tried on the real Gartic: the pieces sent are the same as with a straight paper).
// Mirroring the view (left and right swapped, to see a drawing with fresh eyes) works the same way:
// the paper, the waiting layers and the Sketch show mirrored, the pieces sent are as drawn.
//   client: where things are on the screen; layout: where they'd be with the paper straight.

(() => {
  const ps = window.PsOnGartic;
  let angle = 0; // degrees, clockwise
  let flipped = false; // mirrored left to right, before the turn
  let fit = 1;   // made smaller so the turned paper still fits the room (layout.js tells the room)
  let room = null;

  const core = () => ps.gartic.core();
  const rad = () => (angle * Math.PI) / 180;
  const on = () => !!angle || flipped;

  // boxes as if the paper were straight: the turn taken off for a moment (no repaint happens)
  let cache = new Map(), cacheFrame = 0;
  function layoutRect(el) {
    if (!el) return null;
    const c = core();
    if (!on() || !c || !c.contains(el)) return el.getBoundingClientRect();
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
  // as the CSS does it: mirrored first, then made smaller and turned; back the other way round
  function toClient(x, y) {
    if (!on()) return [x, y];
    const [cx, cy] = centre();
    const c = Math.cos(rad()), s = Math.sin(rad());
    const dx = (flipped ? cx - x : x - cx) * fit, dy = (y - cy) * fit;
    return [cx + dx * c - dy * s, cy + dx * s + dy * c];
  }
  function toLayout(x, y) {
    if (!on()) return [x, y];
    const [cx, cy] = centre();
    const c = Math.cos(-rad()), s = Math.sin(-rad());
    const dx = (x - cx) / fit, dy = (y - cy) / fit;
    const lx = dx * c - dy * s, ly = dx * s + dy * c;
    return [flipped ? cx - lx : cx + lx, cy + ly];
  }

  // what Gartic needs for a layout point: it measures from the turned box of its canvas (the
  // paper's, or its ring's)
  function forGartic(x, y, c = ps.gartic.canvas()) {
    if (!on()) return [x, y];
    if (!c) return [x, y];
    const box = c.getBoundingClientRect(), straight = layoutRect(c);
    return [box.left + (x - straight.left), box.top + (y - straight.top)];
  }

  // an event with its pointer where it would be on the straight paper
  function event(e) {
    if (!on() || !e || typeof e.clientX !== 'number') return e;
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
    if (!on() || !e || typeof e.movementX !== 'number') return e;
    const c = Math.cos(-rad()), sn = Math.sin(-rad());
    const tx = (e.movementX * c - e.movementY * sn) / fit, my = (e.movementX * sn + e.movementY * c) / fit;
    const mx = flipped ? -tx : tx;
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
  const transform = () => [angle ? 'rotate(' + angle + 'deg)' : '', angle && fit < 1 ? 'scale(' + fit.toFixed(4) + ')' : '', flipped ? 'scaleX(-1)' : ''].filter(Boolean).join(' ');

  function apply() {
    const c = core();
    if (!c) return;
    fit = fitNow();
    const want = transform();
    if (c.style.transform !== want) { c.style.transform = want; c.style.transformOrigin = on() ? '50% 50%' : ''; }
    document.documentElement.classList.toggle('ps-turned', !!angle);
    document.documentElement.classList.toggle('ps-mirrored', flipped);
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

  function mirror(yes = !flipped) {
    if (!!yes === flipped) return;
    flipped = !!yes;
    apply();
    ps.log.info('rotate', flipped ? 'View mirrored' : 'View as drawn');
    ps.emit('rotate', angle);
  }

  // a move as Gartic's ring or zoom reads it: the pointer where it is on the straight paper, measured
  // from el's box
  function hover(e, el) {
    if (!on() || !e || typeof e.clientX !== 'number') return e;
    const [x, y] = forGartic(...toLayout(e.clientX, e.clientY), el || undefined);
    return new Proxy(e, {
      get(t, k) {
        if (k === 'clientX') return x;
        if (k === 'clientY') return y;
        const v = t[k];
        return typeof v === 'function' ? v.bind(t) : v;
      },
    });
  }

  // a new turn can bring a new paper: keep it turned; Classic and other screens: straight
  setInterval(ps.safe('rotate', () => {
    if (on() && (ps.classic() || ps.gartic.screen() !== 'draw')) { mirror(false); set(0); return; }
    const c = core();
    if (c && on() && c.style.transform !== transform()) apply();
  }), 300);

  ps.rotate = {
    angle: () => angle, on, set, by: (d) => set(angle + d), reset: () => set(0),
    // the view mirrored left to right (Shift + M); mirror() swaps it
    mirrored: () => flipped, mirror,
    // the space the paper has (layout.js): a turned paper is made to fit it
    room(r) { const k = r && [r.x, r.y, r.w, r.h].join(); if (k === (room && [room.x, room.y, room.w, room.h].join())) return; room = r; if (angle) apply(); },
    layoutRect, toLayout, toClient, forGartic, event, movement, hover, corners,
    // the paper's turn as CSS, for what goes over it the same way (grid, shadow)
    css: () => transform(),
  };
})();
