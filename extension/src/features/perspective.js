// Perspective guides over the paper, on screen only: never drawn, never sent. A kind (one, two or
// three vanishing points, isometric, a tiled floor, fish-eye) puts its points where artists usually
// start; a click on the paper brings the nearest point there, a drag moves it. The two points on
// the horizon stay level with each other. While the guides show, the Line tool runs along them
// (pen/engine.js), bent along the fish-eye's. Off at the next turn: a new drawing rarely wants the
// last one's perspective.

(() => {
  const ps = window.PsOnGartic;
  const s = ps.settings;
  const W = 1516, H = 848;
  const KINDS = ['one', 'two', 'threeUp', 'threeDown', 'iso', 'floor', 'fish'];
  // paper units; the horizon a little above the middle, as for someone standing
  const START = {
    one: [[758, 360]],
    two: [[40, 330], [1476, 330]],
    // seen from above, the third point far below; from below, far above
    threeUp: [[40, 250], [1476, 250], [758, 836]],
    threeDown: [[40, 600], [1476, 600], [758, 12]],
    // a point the lines go through
    iso: [[758, 424]],
    // the vanishing point, and the one the squares' diagonals run to: the nearer, the deeper they look
    floor: [[758, 330], [1476, 330]],
    // the middle of the view, and its edge on the horizon
    fish: [[758, 424], [1458, 424]],
  };
  const RAYS = { few: 16, some: 32, many: 64 };
  const ISO_STEP = { few: 120, some: 70, many: 40 };
  const FLOOR_ACROSS = { few: 6, some: 10, many: 16 }; // squares along the bottom of the paper
  const FISH = { few: [4, 8], some: [7, 12], many: [12, 24] }; // curves each side of the middle, lines through it
  const MIN_DEPTH = 20, MIN_VIEW = 60;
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
  const level = () => ['two', 'threeUp', 'threeDown', 'floor'].includes(kind());
  const lines = () => (RAYS[s.get('perspLines')] ? s.get('perspLines') : 'some');
  const editing = () => ps.pen.mode() === 'persp';

  // ----- on screen -----

  function line(ctx, [x, y], [dx, dy], reach) {
    ctx.moveTo(x - dx * reach, y - dy * reach);
    ctx.lineTo(x + dx * reach, y + dy * reach);
  }

  // ----- the tiled floor -----
  // Seen from a distance d (from the vanishing point to the other point), a floor point z deep and
  // x across shows at x' = vx + (x - vx) d / (d + z), y = vy + (H - vy) d / (d + z): squares along
  // the bottom of the paper, each row a square further.
  function floor() {
    const [[vx, vy], [ox]] = pts;
    const d = Math.max(MIN_DEPTH, Math.abs(ox - vx)), w = W / FLOOR_ACROSS[lines()];
    const rows = [];
    for (let i = 0; i < 400 && H - vy > 2; i++) {
      const y = vy + ((H - vy) * d) / (d + i * w);
      // closer than this the rows run together
      if (rows.length && rows[rows.length - 1] - y < 2) break;
      rows.push(y);
    }
    // how much smaller things are on a row
    const scale = (y) => (y - vy) / (H - vy);
    return { vx, vy, w, rows, scale };
  }

  // ----- fish-eye -----
  // A view circle of radius R round the middle C: level lines are circles through the two points
  // where it meets the horizon, upright ones through the two above and below C, and lines through
  // C stay straight. The circle of each kind through a point a: centre C + (0, k) or (k, 0), with
  // k = (|a - C|^2 - R^2) / 2 (a - C)y or x.
  function fishGuides(a) {
    const [c, e] = pts, R = Math.abs(e[0] - c[0]);
    const dx = a[0] - c[0], dy = a[1] - c[1], q = dx * dx + dy * dy - R * R;
    const circle = (o) => ({ o, r: Math.hypot(a[0] - o[0], a[1] - o[1]) });
    const out = [Math.abs(dy) < 0.5 ? { d: [1, 0] } : circle([c[0], c[1] + q / (2 * dy)]),
      Math.abs(dx) < 0.5 ? { d: [0, 1] } : circle([c[0] + q / (2 * dx), c[1]])];
    const l = Math.hypot(dx, dy);
    if (l > 2) out.push({ d: [dx / l, dy / l] });
    return out;
  }

  function horizon(ctx, p, y) {
    ctx.strokeStyle = HORIZON;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 2 / p.unit;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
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
    const many = lines();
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
      const step = ISO_STEP[many];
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
    } else if (k === 'floor') {
      const { vx, vy, w, rows, scale } = floor();
      // every other square faintly filled, so the depth reads at a glance
      const at = (x, y) => vx + (x - vx) * scale(y);
      // the squares a row shows, left to right
      const span = (y) => { const u = scale(y) * w; return [Math.floor(-vx / u) - 1, Math.ceil((W - vx) / u) + 1]; };
      ctx.fillStyle = COLOURS[1];
      ctx.globalAlpha = 0.08;
      ctx.beginPath();
      for (let i = 0; i + 1 < rows.length; i++) {
        const [y0, y1] = [rows[i], rows[i + 1]], [j0, j1] = span(y1);
        for (let j = j0; j < j1; j++) {
          if ((((i + j) % 2) + 2) % 2) continue;
          const xa = vx + j * w, xb = xa + w;
          ctx.moveTo(at(xa, y0), y0); ctx.lineTo(at(xb, y0), y0); ctx.lineTo(at(xb, y1), y1); ctx.lineTo(at(xa, y1), y1); ctx.closePath();
        }
      }
      ctx.fill();
      ctx.globalAlpha = 0.38;
      ctx.strokeStyle = COLOURS[0];
      ctx.beginPath();
      // the ones from the bottom edge run on to the point; the side ones stop at the last row
      const last = rows[rows.length - 1] || H, [j0, j1] = span(last), [b0, b1] = span(H);
      for (let j = Math.max(j0, -60); j <= Math.min(j1, 60); j++) {
        const end = j > b0 && j < b1 ? [vx, vy] : [at(vx + j * w, last), last];
        ctx.moveTo(vx + j * w, H);
        ctx.lineTo(...end);
      }
      ctx.stroke();
      ctx.strokeStyle = COLOURS[1];
      ctx.beginPath();
      for (const y of rows) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
      ctx.stroke();
      horizon(ctx, p, vy);
    } else if (k === 'fish') {
      const [c, e] = pts, R = Math.abs(e[0] - c[0]), [arcs, through] = FISH[many];
      ctx.globalAlpha = 0.38;
      // level curves in the first colour, upright ones in the second, each side of the middle; only
      // inside the view, where they bend round its middle
      ctx.save();
      ctx.beginPath();
      ctx.arc(c[0], c[1], R, 0, Math.PI * 2);
      ctx.clip();
      [0, 1].forEach((upright) => {
        ctx.strokeStyle = COLOURS[upright];
        ctx.beginPath();
        for (let i = 1; i <= arcs; i++) {
          for (const side of [-1, 1]) {
            const t = (side * R * i) / (arcs + 1), k2 = (t * t - R * R) / (2 * t), r = Math.hypot(R, k2);
            const o = upright ? [c[0] + k2, c[1]] : [c[0], c[1] + k2];
            ctx.moveTo(o[0] + r, o[1]);
            ctx.arc(o[0], o[1], r, 0, Math.PI * 2);
          }
        }
        ctx.stroke();
      });
      ctx.restore();
      ctx.strokeStyle = COLOURS[2];
      ctx.beginPath();
      for (let r = 0; r < through; r++) line(ctx, c, [Math.cos((Math.PI * r) / through), Math.sin((Math.PI * r) / through)], reach);
      ctx.stroke();
      // the edge of the view
      ctx.strokeStyle = '#555555';
      ctx.beginPath();
      ctx.arc(c[0], c[1], R, 0, Math.PI * 2);
      ctx.stroke();
      horizon(ctx, p, c[1]);
    } else {
      const n = RAYS[many];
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
      horizon(ctx, p, pts[0][1]);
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
    if (kind() === 'fish') {
      // the middle takes the view along (its edge to the other side at the paper's edge); the edge
      // point stays on the horizon
      const r = Math.abs(pts[1][0] - pts[0][0]);
      if (i === 0) pts = [[x, y], [x + r <= W ? x + r : x - r, y]];
      else pts[1] = [pts[0][0] + (x < pts[0][0] ? -1 : 1) * Math.max(MIN_VIEW, Math.abs(x - pts[0][0])), pts[0][1]];
    } else {
      pts[i] = [x, y];
      if (level() && i < 2) pts[1 - i][1] = y;
    }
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
    else if (k !== 'fish') {
      // the floor's second point only sets its depth
      for (const v of k === 'floor' ? pts.slice(0, 1) : pts) {
        const vx = v[0] - a[0], vy = v[1] - a[1], l = Math.hypot(vx, vy);
        if (l > 2) dirs.push([vx / l, vy / l]);
      }
      if (k === 'one' || k === 'floor') dirs.push([1, 0], [0, 1]);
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

  // the fish-eye guide through a that b is nearest to
  function fishNearest(a, b) {
    let best = null, off = Infinity;
    for (const g of fishGuides(a)) {
      const o = g.d ? Math.abs((b[0] - a[0]) * g.d[1] - (b[1] - a[1]) * g.d[0]) : Math.abs(Math.hypot(b[0] - g.o[0], b[1] - g.o[1]) - g.r);
      if (o < off) { off = o; best = g; }
    }
    return best;
  }

  // the fish-eye's Line tool: from a along the guide through it that b is nearest to, to b moved onto
  // it; paper units
  function path(a, b) {
    if (!pts || kind() !== 'fish' || Math.hypot(b[0] - a[0], b[1] - a[1]) < 3) return null;
    const best = fishNearest(a, b);
    if (best.d) {
      const t = (b[0] - a[0]) * best.d[0] + (b[1] - a[1]) * best.d[1];
      return [a.slice(), [a[0] + best.d[0] * t, a[1] + best.d[1] * t]];
    }
    // the short way round the circle
    const { o, r } = best, from = Math.atan2(a[1] - o[1], a[0] - o[0]);
    let turn = Math.atan2(b[1] - o[1], b[0] - o[0]) - from;
    turn = ((turn + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
    const n = Math.max(2, Math.min(120, Math.ceil((Math.abs(turn) * r) / 8)));
    const out = [a.slice()];
    for (let i = 1; i <= n; i++) out.push([o[0] + r * Math.cos(from + (turn * i) / n), o[1] + r * Math.sin(from + (turn * i) / n)]);
    return out;
  }

  const along = (a, d) => (p) => { const t = (p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]; return [a[0] + d[0] * t, a[1] + d[1] * t]; };
  // the pen: the guide its first stretch goes nearest to, kept to the end; it waits at its start till
  // that stretch is long enough to tell. Paper units
  function ruler(a) {
    let put = null;
    return (b) => {
      if (put) return put(b);
      if (!pts || Math.hypot(b[0] - a[0], b[1] - a[1]) < 20) return a.slice();
      if (kind() === 'fish') {
        const g = fishNearest(a, b);
        put = g.d ? along(a, g.d) : (p) => { const t = Math.atan2(p[1] - g.o[1], p[0] - g.o[0]); return [g.o[0] + g.r * Math.cos(t), g.o[1] + g.r * Math.sin(t)]; };
      } else {
        const g = guide(a, b), l = Math.hypot(g[0] - a[0], g[1] - a[1]);
        put = l > 0.5 ? along(a, [(g[0] - a[0]) / l, (g[1] - a[1]) / l]) : (q) => q;
      }
      return put(b);
    };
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
    // the Line tool and the pen follow the guides
    snaps: () => shown && !!pts && !!s.get('perspSnap') && !ps.classic(),
    guide,
    ruler,
    // the guides bend: the Line tool goes along path() instead
    curved: () => kind() === 'fish',
    path,
    floorRows: () => (pts && kind() === 'floor' ? floor().rows : null),
    // polled by the layout; redraws only when the paper moved
    tick: () => render(false),
  };
})();
