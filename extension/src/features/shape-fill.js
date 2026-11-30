// Two pen modes that paint with fill pieces, like the bucket (features/fill.js):
//   Lasso: draw a loop by hand, its inside fills when you lift the pen.
//   Gradient: drag across a shape, it fills with bands from one colour to another (or to clear).
// On Drawing or the waiting layer picked, one undo each. On until another tool or Esc.

(() => {
  const ps = window.PsOnGartic;
  const s = ps.settings;
  const W = 1516, H = 848;
  const STEPS = { few: 6, some: 12, many: 24 };

  const paperAt = (e) => { const p = ps.pen.paper(); return p ? [(e.clientX - p.rect.left) / p.unit, (e.clientY - p.rect.top) / p.unit] : null; };
  const onPaper = (e) => !!(e.target && e.target.closest && e.target.closest('.draw .core'));
  const clear = (ctx) => { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore(); };

  // ----- lasso -----

  let loop = null; // { pointer, pts }

  function showLoop() {
    const ctx = ps.pen.overlay('ps-lasso');
    if (!ctx) return;
    ctx.canvas.style.zIndex = '4';
    clear(ctx);
    const p = ps.pen.paper();
    if (!loop || !p || loop.pts.length < 2) return;
    const at = ([x, y]) => [p.rect.left + x * p.unit, p.rect.top + y * p.unit];
    ctx.save();
    ctx.beginPath();
    loop.pts.forEach((pt, i) => (i ? ctx.lineTo(...at(pt)) : ctx.moveTo(...at(pt))));
    ctx.closePath();
    ctx.globalAlpha = ps.controls.opacity() / 10 * 0.6;
    ctx.fillStyle = ps.controls.colour();
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 1;
    for (const [colour, offset] of [['#fff', 0], ['#000', 5]]) {
      ctx.strokeStyle = colour;
      ctx.setLineDash([5, 5]);
      ctx.lineDashOffset = offset;
      ctx.stroke();
    }
    ctx.restore();
  }

  // the inside of a loop, in paper pixels (half covered counts)
  function inside(pts) {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fill();
    const a = ctx.getImageData(0, 0, W, H).data;
    const region = new Uint8Array(W * H);
    let n = 0;
    for (let i = 0; i < region.length; i++) if (a[i * 4 + 3] >= 128) { region[i] = 1; n++; }
    return n ? region : null;
  }

  const look = () => [ps.controls.colour().toLowerCase(), ps.controls.opacity()];

  const lassoRoutes = {
    pointerdown(e) {
      if (e.button !== 0 || !onPaper(e) || ps.pen.panning()) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const at = paperAt(e);
      if (!at) return;
      try { e.target.setPointerCapture(e.pointerId); } catch (_) {}
      loop = { pointer: e.pointerId, pts: [at] };
    },
    pointermove(e) {
      if (!loop || e.pointerId !== loop.pointer) return;
      e.stopImmediatePropagation();
      for (const c of (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e])) {
        const at = paperAt(c);
        const last = loop.pts[loop.pts.length - 1];
        if (at && Math.hypot(at[0] - last[0], at[1] - last[1]) >= 1.5) loop.pts.push(at);
      }
      showLoop();
    },
    pointerup(e) {
      if (!loop || (e.pointerId !== undefined && e.pointerId !== loop.pointer)) return;
      const pts = loop.pts;
      loop = null;
      showLoop();
      if (pts.length < 3) return;
      const region = inside(pts);
      if (region) ps.fill.put(ps.fill.pieces(region, look()));
    },
  };
  lassoRoutes.pointercancel = lassoRoutes.lostpointercapture = lassoRoutes.pointerup;
  ps.pen.addMode('lasso', { cls: 'ps-lasso-on', enter: () => { loop = null; showLoop(); }, leave: () => { loop = null; showLoop(); } }, lassoRoutes);

  // ----- gradient -----

  let drag = null; // { pointer, from, to }

  function showDrag() {
    const ctx = ps.pen.overlay('ps-gradient');
    if (!ctx) return;
    ctx.canvas.style.zIndex = '4';
    clear(ctx);
    const p = ps.pen.paper();
    if (!drag || !drag.to || !p) return;
    const at = ([x, y]) => [p.rect.left + x * p.unit, p.rect.top + y * p.unit];
    const [ax, ay] = at(drag.from), [bx, by] = at(drag.to);
    ctx.save();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(0,0,0,.55)';
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#fff';
    ctx.stroke();
    for (const [x, y, colour] of [[ax, ay, ps.controls.colour()], [bx, by, s.get('gradientFade') ? 'rgba(255,255,255,.3)' : s.get('gradientTo')]]) {
      ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fillStyle = colour; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.lineWidth = 1; ctx.strokeStyle = '#000'; ctx.beginPath(); ctx.arc(x, y, 8.5, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const toHex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

  // bands across the area under the start, from the colour in use to the other one (or to clear)
  function gradient(from, to, region) {
    const n = STEPS[s.get('gradientSteps')] || STEPS.some;
    const [ax, ay] = from, dx = to[0] - ax, dy = to[1] - ay;
    const L = dx * dx + dy * dy;
    if (L < 4) return [];
    const c1 = hex(ps.controls.colour()), c2 = hex(s.get('gradientTo'));
    const op = ps.controls.opacity();
    const fade = !!s.get('gradientFade');
    const band = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!region[i]) continue;
      const t = Math.max(0, Math.min(1, ((x + 0.5 - ax) * dx + (y + 0.5 - ay) * dy) / L));
      band[i] = 1 + Math.min(n - 1, Math.floor(t * n));
    }
    const out = [];
    const mask = new Uint8Array(W * H);
    for (let k = 0; k < n; k++) {
      const f = n > 1 ? k / (n - 1) : 0;
      const colour = fade ? toHex(c1) : toHex(c1.map((v, j) => v + (c2[j] - v) * f));
      const o = fade ? Math.round(op * (1 - k / n)) : op;
      if (o < 1) continue;
      let any = false;
      for (let i = 0; i < mask.length; i++) { mask[i] = band[i] === k + 1 ? 1 : 0; if (mask[i]) any = true; }
      if (any) out.push(...ps.fill.pieces(mask, [colour, o]));
    }
    return out;
  }

  function regionAt(at) {
    const px = ps.fill.paper();
    if (!px) return null;
    const x = Math.max(0, Math.min(W - 1, Math.floor(at[0]))), y = Math.max(0, Math.min(H - 1, Math.floor(at[1])));
    return ps.fill.area(px, x, y, ps.fill.GAPS[s.get('fillGaps')] || 0);
  }

  const gradientRoutes = {
    pointerdown(e) {
      if (e.button !== 0 || !onPaper(e) || ps.pen.panning()) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const at = paperAt(e);
      if (!at) return;
      try { e.target.setPointerCapture(e.pointerId); } catch (_) {}
      drag = { pointer: e.pointerId, from: at, to: null };
    },
    pointermove(e) {
      if (!drag || e.pointerId !== drag.pointer) return;
      e.stopImmediatePropagation();
      drag.to = paperAt(e) || drag.to;
      showDrag();
    },
    pointerup(e) {
      if (!drag || (e.pointerId !== undefined && e.pointerId !== drag.pointer)) return;
      const d = drag;
      drag = null;
      showDrag();
      if (!d.to) return;
      const region = regionAt(d.from);
      if (!region) return;
      const t = performance.now();
      const list = gradient(d.from, d.to, region);
      ps.log.info('gradient', list.length + ' pieces in ' + Math.round(performance.now() - t) + ' ms');
      ps.fill.put(list);
    },
  };
  gradientRoutes.pointercancel = gradientRoutes.lostpointercapture = gradientRoutes.pointerup;
  ps.pen.addMode('gradient', { cls: 'ps-gradient-on', enter: () => { drag = null; showDrag(); }, leave: () => { drag = null; showDrag(); } }, gradientRoutes);

  window.addEventListener('keydown', (e) => {
    const mode = ps.pen.mode();
    if (e.key !== 'Escape' || (mode !== 'lasso' && mode !== 'gradient') || ps.elsewhere(e)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (loop || drag) { loop = drag = null; showLoop(); showDrag(); } else ps.pen.setMode('draw');
  }, true);

  ps.shapeFill = { inside, gradient, STEPS };
})();
