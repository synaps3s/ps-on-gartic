// More shapes than Gartic's rectangle and ellipse: triangle, diamond, star, polygon, heart,
// drawn by dragging a box (Shift: as wide as tall), and the arrow, along the drag. Outlined:
// one pen line in your size; filled (the Filled switch): fill pieces. On Drawing or the
// waiting layer picked, one undo. A pen mode, on until another tool or Esc.

(() => {
  const ps = window.PsOnGartic;
  const s = ps.settings;
  const W = 1516, H = 848;
  const KINDS = ['triangle', 'diamond', 'star', 'polygon', 'heart', 'arrow'];

  // the shape in a box [x0, y0, x1, y1], as a closed list of points, corners where it has them
  function outline(kind, [x0, y0, x1, y1], from, to) {
    const w = x1 - x0, h = y1 - y0, cx = x0 + w / 2, cy = y0 + h / 2;
    const box = (pts) => pts.map(([u, v]) => [x0 + u * w, y0 + v * h]);
    if (kind === 'triangle') return { pts: box([[0.5, 0], [1, 1], [0, 1]]), corners: true };
    if (kind === 'diamond') return { pts: box([[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]]), corners: true };
    if (kind === 'star' || kind === 'polygon') {
      const n = kind === 'star' ? 10 : Math.max(5, Math.min(12, s.get('shapeSides') || 6));
      const pts = [];
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
        const r = kind === 'star' && i % 2 ? 0.4 : 1;
        pts.push([cx + Math.cos(a) * r * w / 2, cy + Math.sin(a) * r * h / 2]);
      }
      return { pts, corners: true };
    }
    if (kind === 'heart') {
      const pts = [];
      for (let i = 0; i < 64; i++) {
        const t = (i / 64) * 2 * Math.PI;
        const u = 16 * Math.sin(t) ** 3, v = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        pts.push([cx + (u / 34) * w, y0 + ((v + 12) / 29.5) * h]);
      }
      return { pts, corners: false };
    }
    // arrow: from where you start to where you stop, half as wide as long
    const dx = to[0] - from[0], dy = to[1] - from[1], L = Math.hypot(dx, dy) || 1;
    const ux = dx / L, uy = dy / L, nx = -uy, ny = ux, half = L * 0.25;
    const at = (along, side) => [from[0] + ux * along + nx * side, from[1] + uy * along + ny * side];
    return { pts: [at(0, -half * 0.45), at(L * 0.6, -half * 0.45), at(L * 0.6, -half), at(L, 0), at(L * 0.6, half), at(L * 0.6, half * 0.45), at(0, half * 0.45)], corners: true };
  }

  // Gartic smooths every point: extra points just beside each corner keep it sharp, and the
  // line goes a little past the first corner so it closes without a gap
  function penPath(shape) {
    const p = shape.pts, k = p.length;
    if (!shape.corners) return [...p, p[0], p[1]];
    const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const near = (a, b) => { const L = dist(a, b) || 1, e = Math.min(1.5, L / 4) / L; return [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e]; };
    const out = [];
    for (let i = 0; i <= k; i++) {
      const a = p[i % k];
      if (i) out.push(near(a, p[i - 1]));
      out.push(a);
      if (i < k) out.push(near(a, p[(i + 1) % k]));
    }
    const e = Math.min(6, dist(p[0], p[1]) / 3) / (dist(p[0], p[1]) || 1);
    out.push([p[0][0] + (p[1][0] - p[0][0]) * e, p[0][1] + (p[1][1] - p[0][1]) * e]);
    return out;
  }

  // a Gartic pen piece: first point, then steps, in whole paper units
  function penPiece(pts, look) {
    const r = pts.map(([x, y]) => [Math.round(x), Math.round(y)]);
    const out = [1, 0, look, r[0][0], r[0][1]];
    for (let i = 1; i < r.length; i++) {
      const dx = r[i][0] - r[i - 1][0], dy = r[i][1] - r[i - 1][1];
      if (dx || dy) out.push(dx, dy);
    }
    if (out.length === 5) out.push(0, 0);
    return out;
  }

  function pieces(kind, boxOrDrag) {
    const shape = outline(kind, boxOrDrag.box, boxOrDrag.from, boxOrDrag.to);
    const colour = ps.controls.colour().toLowerCase(), op = ps.controls.opacity();
    if (s.get('filledShapes')) {
      const region = ps.shapeFill.inside(shape.pts);
      return region ? ps.fill.pieces(region, [colour, op]) : [];
    }
    return [penPiece(penPath(shape), [colour, ps.controls.size(), op])];
  }

  // kept on the waiting layer picked, or drawn with Gartic's pen (fills straight in)
  function put(list) {
    if (!list.length) return;
    if (ps.layers.waitingPicked()) ps.fill.put(list);
    else ps.pen.sendPieces(list);
  }

  // ----- dragging it -----

  let drag = null; // { pointer, from, to, square }

  function boxOf(d) {
    let [x0, y0] = d.from, [x1, y1] = d.to;
    if (d.square) {
      const size = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      x1 = x0 + Math.sign(x1 - x0 || 1) * size;
      y1 = y0 + Math.sign(y1 - y0 || 1) * size;
    }
    return [Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1)];
  }

  function show() {
    const ctx = ps.pen.overlay('ps-shapes');
    if (!ctx) return;
    ctx.canvas.style.zIndex = '4';
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
    const p = ps.pen.paper();
    if (!drag || !drag.to || !p) return;
    const shape = outline(s.get('shapeKind'), boxOf(drag), drag.from, drag.to);
    ctx.save();
    ctx.translate(p.rect.left, p.rect.top);
    ctx.scale(p.unit, p.unit);
    ctx.beginPath();
    shape.pts.forEach((pt, i) => (i ? ctx.lineTo(...pt) : ctx.moveTo(...pt)));
    ctx.closePath();
    ctx.globalAlpha = ps.controls.opacity() / 10;
    if (s.get('filledShapes')) { ctx.fillStyle = ps.controls.colour(); ctx.fill(); } else {
      ctx.strokeStyle = ps.controls.colour();
      ctx.lineWidth = ps.controls.size();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.restore();
  }

  const paperAt = (e) => { const p = ps.pen.paper(); return p ? [Math.max(0, Math.min(W, (e.clientX - p.rect.left) / p.unit)), Math.max(0, Math.min(H, (e.clientY - p.rect.top) / p.unit))] : null; };
  const onPaper = (e) => !!(e.target && e.target.closest && e.target.closest('.draw .core'));

  const routes = {
    pointerdown(e) {
      if (e.button !== 0 || !onPaper(e) || ps.pen.panning()) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const at = paperAt(e);
      if (!at) return;
      try { e.target.setPointerCapture(e.pointerId); } catch (_) {}
      drag = { pointer: e.pointerId, from: at, to: null, square: e.shiftKey };
    },
    pointermove(e) {
      if (!drag || e.pointerId !== drag.pointer) return;
      e.stopImmediatePropagation();
      drag.to = paperAt(e) || drag.to;
      drag.square = e.shiftKey;
      show();
    },
    pointerup(e) {
      if (!drag || (e.pointerId !== undefined && e.pointerId !== drag.pointer)) return;
      const d = drag;
      drag = null;
      show();
      if (!d.to) return;
      const box = boxOf(d);
      if (box[2] - box[0] < 3 && box[3] - box[1] < 3) return;
      put(pieces(s.get('shapeKind'), { box, from: d.from, to: d.to }));
    },
  };
  routes.pointercancel = routes.lostpointercapture = routes.pointerup;
  ps.pen.addMode('shapes', { cls: 'ps-shapes-on', enter: () => { drag = null; show(); }, leave: () => { drag = null; show(); } }, routes);

  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || ps.pen.mode() !== 'shapes' || ps.elsewhere(e)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (drag) { drag = null; show(); } else ps.pen.setMode('draw');
  }, true);

  ps.shapes = { KINDS, outline, penPath, penPiece, pieces };
})();
