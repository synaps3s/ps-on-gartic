// Perspective guides over the paper, on screen only: never drawn, never sent. A kind (one, two or
// three vanishing points, or isometric) puts its points where artists usually start; a click on
// the paper brings the nearest point there, a drag moves it. The two points on the horizon stay
// level with each other. While the guides show, the Line tool runs along them (pen/engine.js).
// Off at the next turn: a new drawing rarely wants the last one's perspective.

(() => {
  const ps = window.PsOnGartic;
  const s = ps.settings;
  const W = 1516, H = 848;
  const KINDS = ['one', 'two', 'threeUp', 'threeDown', 'iso'];
  // paper units; the horizon a little above the middle, as for someone standing
  const START = {
    one: [[758, 360]],
    two: [[40, 330], [1476, 330]],
    // seen from above, the third point far below; from below, far above
    threeUp: [[40, 250], [1476, 250], [758, 836]],
    threeDown: [[40, 600], [1476, 600], [758, 12]],
    // a point the lines go through
    iso: [[758, 424]],
  };
  const RAYS = { few: 16, some: 32, many: 64 };
  const ISO_STEP = { few: 120, some: 70, many: 40 };
  const COLOURS = ['#e0485a', '#2f86e8', '#22a35a'];
  const HORIZON = '#7a3cf0';
  const NEAR_PX = 14;

  let shown = false;
  let pts = null;
  let drag = null; // { pointer, i }
  let hot = -1;    // the point under the pointer
  let drawnKey = '';

  const kind = () => (KINDS.includes(s.get('perspKind')) ? s.get('perspKind') : 'one');
  const fresh = () => START[kind()].map((p) => p.slice());
  const level = () => ['two', 'threeUp', 'threeDown'].includes(kind());
  const editing = () => ps.pen.mode() === 'persp';

  // ----- on screen -----

  function line(ctx, [x, y], [dx, dy], reach) {
    ctx.moveTo(x - dx * reach, y - dy * reach);
    ctx.lineTo(x + dx * reach, y + dy * reach);
  }

  function render(force) {
    const p = ps.pen.paper();
    const on = shown && !!pts && !!p && !ps.classic() && !!ps.gartic.book();
    const key = on ? [p.rect.left, p.rect.top, p.unit, kind(), s.get('perspLines'), JSON.stringify(pts), hot, editing(), !!drag].join('|') : '';
    if (!force && key === drawnKey) return;
    drawnKey = key;
    const ctx = ps.pen.overlay('ps-persp');
    if (!ctx) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
    if (!on) return;
    ctx.canvas.style.zIndex = '3';
    const lines = RAYS[s.get('perspLines')] ? s.get('perspLines') : 'some';
    const reach = Math.hypot(W, H) * 2;
    ctx.save();
    ctx.translate(p.rect.left, p.rect.top);
    ctx.scale(p.unit, p.unit);
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();
    ctx.lineWidth = 1 / p.unit;
    const k = kind();
    if (k === 'iso') {
      // lines at 30° each way and upright, one of each through the point
      const step = ISO_STEP[lines];
      ctx.strokeStyle = COLOURS[1];
      ctx.globalAlpha = 0.4;
      ctx.beginPath();
      for (const deg of [30, 150, 90]) {
        const a = (deg * Math.PI) / 180, d = [Math.cos(a), Math.sin(a)], n = [-d[1], d[0]];
        const across = [[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) => (x - pts[0][0]) * n[0] + (y - pts[0][1]) * n[1]);
        for (let c = Math.ceil(Math.min(...across) / step) * step; c <= Math.max(...across); c += step) {
          line(ctx, [pts[0][0] + n[0] * c, pts[0][1] + n[1] * c], d, reach);
        }
      }
      ctx.stroke();
    } else {
      const n = RAYS[lines];
      pts.forEach((v, i) => {
        ctx.strokeStyle = COLOURS[i];
        ctx.globalAlpha = 0.38;
        ctx.beginPath();
        for (let r = 0; r < n / 2; r++) {
          const a = (Math.PI * 2 * r) / n;
          line(ctx, v, [Math.cos(a), Math.sin(a)], reach);
        }
        ctx.stroke();
      });
      // upright lines stay upright with two points
      if (k === 'two') {
        ctx.strokeStyle = '#555555';
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        const step = W / (n / 2);
        for (let x = step; x < W; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
        ctx.stroke();
      }
      ctx.strokeStyle = HORIZON;
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 2 / p.unit;
      ctx.beginPath();
      ctx.moveTo(0, pts[0][1]);
      ctx.lineTo(W, pts[0][1]);
      ctx.stroke();
    }
    ctx.restore();

    // the points: handles while editing, a dot otherwise
    ctx.save();
    pts.forEach((v, i) => {
      const x = p.rect.left + v[0] * p.unit, y = p.rect.top + v[1] * p.unit;
      const colour = k === 'iso' ? COLOURS[1] : COLOURS[i];
      ctx.beginPath();
      if (editing()) {
        const r = i === hot || (drag && drag.i === i) ? 9 : 7;
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = colour;
        ctx.stroke();
        ctx.beginPath();
        ctx.lineWidth = 1.5;
        ctx.moveTo(x - 3.5, y); ctx.lineTo(x + 3.5, y);
        ctx.moveTo(x, y - 3.5); ctx.lineTo(x, y + 3.5);
        ctx.stroke();
      } else {
        ctx.arc(x, y, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = colour;
        ctx.fill();
      }
    });
    ctx.restore();
  }

  // ----- the points -----

  const paperAt = (e) => { const p = ps.pen.paper(); return p ? [(e.clientX - p.rect.left) / p.unit, (e.clientY - p.rect.top) / p.unit] : null; };
  const onPaper = (e) => ps.gartic.onPaper(e.target);
  const clamp = ([x, y]) => [Math.max(0, Math.min(W, x)), Math.max(0, Math.min(H, y))];

  function handleAt(at) {
    const p = ps.pen.paper();
    if (!p || !pts) return -1;
    let best = -1, d = NEAR_PX / p.unit;
    pts.forEach((v, i) => { const e = Math.hypot(v[0] - at[0], v[1] - at[1]); if (e <= d) { d = e; best = i; } });
    return best;
  }
  function nearest(at) {
    let best = 0, d = Infinity;
    pts.forEach((v, i) => { const e = Math.hypot(v[0] - at[0], v[1] - at[1]); if (e < d) { d = e; best = i; } });
    return best;
  }

  function moveTo(i, at) {
    const [x, y] = clamp(at);
    pts = pts.map((v) => v.slice());
    pts[i] = [x, y];
    if (level() && i < 2) pts[1 - i][1] = y;
    render();
  }

  function cursor() {
    const html = document.documentElement;
    const v = drag ? 'grabbing' : hot >= 0 ? 'grab' : '';
    if (v) html.dataset.psPersp = v; else delete html.dataset.psPersp;
  }

  const routes = {
    pointerdown(e) {
      if (e.button !== 0 || !onPaper(e) || ps.pen.panning()) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const at = paperAt(e);
      if (!at) return;
      if (!shown) show(true);
      let i = handleAt(at);
      if (i < 0) i = nearest(at);
      try { e.target.setPointerCapture(e.pointerId); } catch (_) {}
      drag = { pointer: e.pointerId, i };
      moveTo(i, at);
      cursor();
    },
    pointermove(e) {
      const at = paperAt(e);
      if (!drag) {
        const h = at && onPaper(e) ? handleAt(at) : -1;
        if (h !== hot) { hot = h; cursor(); render(); }
        return;
      }
      if (e.pointerId !== drag.pointer) return;
      e.stopImmediatePropagation();
      if (at) moveTo(drag.i, at);
    },
    pointerup(e) {
      if (!drag || (e.pointerId !== undefined && e.pointerId !== drag.pointer)) return;
      drag = null;
      ps.log.info('perspective', 'Points at ' + pts.map((v) => v.map(Math.round).join(',')).join(' '));
      cursor();
      render();
    },
  };
  routes.pointercancel = routes.lostpointercapture = routes.pointerup;
  const quit = () => { drag = null; hot = -1; cursor(); render(true); };
  ps.pen.addMode('persp', { cls: 'ps-persp-on', enter() { show(true); quit(); }, leave: quit }, routes);

  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !editing() || ps.elsewhere(e) || ps.ui.opened()) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (drag) { drag = null; cursor(); render(); } else ps.pen.setMode('draw');
  }, true);

  // ----- showing, the Line tool -----

  function show(on) {
    on = !!on;
    if (on && !pts) pts = fresh();
    if (on === shown) { render(true); return; }
    shown = on;
    ps.log.info('perspective', on ? 'Guides on: ' + kind() : 'Guides off');
    render(true);
    ps.emit('perspective');
  }

  // b moved onto the guide through a it's closest to, paper units: towards a vanishing point, or
  // upright or level where those stay so
  function guide(a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    if (!pts || len < 3) return b;
    const k = kind();
    const dirs = [];
    if (k === 'iso') for (const deg of [30, 150, 90]) dirs.push([Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)]);
    else {
      for (const v of pts) {
        const vx = v[0] - a[0], vy = v[1] - a[1], l = Math.hypot(vx, vy);
        if (l > 2) dirs.push([vx / l, vy / l]);
      }
      if (k === 'one') dirs.push([1, 0], [0, 1]);
      if (k === 'two') dirs.push([0, 1]);
    }
    let best = null, off = Infinity;
    for (const d of dirs) {
      const sin = Math.abs(dx * d[1] - dy * d[0]) / len;
      if (sin < off) { off = sin; best = d; }
    }
    if (!best) return b;
    const t = dx * best[0] + dy * best[1];
    return [a[0] + best[0] * t, a[1] + best[1] * t];
  }

  ps.on('settings', (k) => {
    if (k === 'perspKind') { pts = fresh(); if (!shown) show(true); else { render(true); ps.emit('perspective'); } }
    if (k === 'perspLines' || k === 'mode' || k === '*') render(true);
    if (k === 'perspSnap') ps.emit('perspective');
  });
  ps.on('turn', () => { pts = null; drag = null; if (shown) show(false); });

  ps.perspective = {
    KINDS,
    shown: () => shown,
    show,
    toggle: () => show(!shown),
    // the kind's own points again
    reset() { pts = fresh(); if (!shown) show(true); else { render(true); ps.emit('perspective'); } },
    points: () => (pts ? pts.map((v) => v.slice()) : null),
    // the Line tool follows the guides
    snaps: () => shown && !!pts && !!s.get('perspSnap') && !ps.classic(),
    guide,
    // polled by the layout; redraws only when the paper moved
    tick: () => render(false),
  };
})();
