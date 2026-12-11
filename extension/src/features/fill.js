// The bucket, done here instead of by Gartic: it closes gaps in the lines up to a size you pick
// (options bar), and works on waiting layers too. The result is the same kind of piece Gartic's
// bucket makes: rects [x, y, w, 1, ref], one piece per patch.
// Loaded before pen/engine.js, so its pointerdown comes first.

(() => {
  const ps = window.PsOnGartic;
  const s = ps.settings;
  const W = 1516, H = 848, FILL = 8;
  const GAPS = { off: 0, small: 3, medium: 6, large: 10 };
  const TOLERANCE = 32; // per channel, on 0-255: keeps the soft edge of lines out

  // ----- the paper as it looks: Gartic's canvas, then the shown waiting layers -----

  const flipping = () => !!ps.flipnote && ps.flipnote.on();
  function paperPixels() {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, W, H);
    // a flip note's frame is on white, on its own
    if (flipping()) { ps.render.draw(ctx, ps.layers.piecesOf(ps.layers.FLIP)); return ctx.getImageData(0, 0, W, H).data; }
    const gartic = ps.gartic.canvas();
    try { if (gartic) ctx.drawImage(gartic, 0, 0, W, H); } catch (_) { /* nothing to draw */ }
    if (ps.layers) ps.render.draw(ctx, ps.layers.held());
    try { return ctx.getImageData(0, 0, W, H).data; } catch (_) { return null; }
  }

  // ----- the fill -----

  // how far each pixel is from the one clicked (largest channel difference); like it: within TOLERANCE
  function differences(px, sx, sy) {
    const i0 = (sy * W + sx) * 4;
    const r0 = px[i0], g0 = px[i0 + 1], b0 = px[i0 + 2];
    const d = new Uint8Array(W * H);
    for (let i = 0, j = 0; i < d.length; i++, j += 4) d[i] = Math.max(Math.abs(px[j] - r0), Math.abs(px[j + 1] - g0), Math.abs(px[j + 2] - b0));
    return d;
  }
  const fillableOf = (diff) => Uint8Array.from(diff, (v) => (v <= TOLERANCE ? 1 : 0));

  // the soft edge of the lines: it was left white, in dots. Taken in up to 3 px, each step only
  // where it's lighter, never the solid middle of a line
  const EDGE = [200, 170, 130];
  function edges(region, diff) {
    let edge = [];
    for (let i = 0; i < region.length; i++) if (region[i]) edge.push(i);
    for (const most of EDGE) {
      const next = [];
      for (const i of edge) {
        const x = i % W;
        for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) {
          if (j < 0 || j >= region.length || region[j] || diff[j] > most) continue;
          region[j] = 1;
          next.push(j);
        }
      }
      edge = next;
    }
    return region;
  }

  // distance to the nearest line pixel (chamfer 3-4, in thirds of a pixel)
  function distance(f) {
    const d = new Uint16Array(W * H);
    const BIG = 65000;
    for (let i = 0; i < d.length; i++) d[i] = f[i] ? BIG : 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!d[i]) continue;
      let v = d[i];
      if (x > 0) v = Math.min(v, d[i - 1] + 3);
      if (y > 0) {
        v = Math.min(v, d[i - W] + 3);
        if (x > 0) v = Math.min(v, d[i - W - 1] + 4);
        if (x < W - 1) v = Math.min(v, d[i - W + 1] + 4);
      }
      d[i] = v;
    }
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) {
      const i = y * W + x;
      if (!d[i]) continue;
      let v = d[i];
      if (x < W - 1) v = Math.min(v, d[i + 1] + 3);
      if (y < H - 1) {
        v = Math.min(v, d[i + W] + 3);
        if (x < W - 1) v = Math.min(v, d[i + W + 1] + 4);
        if (x > 0) v = Math.min(v, d[i + W - 1] + 4);
      }
      d[i] = v;
    }
    return d;
  }

  // 4-way flood from the seed over pixels that pass ok(i)
  function flood(seed, ok, out) {
    const stack = [seed];
    out[seed] = 1;
    while (stack.length) {
      const i = stack.pop();
      const x = i % W;
      if (x > 0 && !out[i - 1] && ok(i - 1)) { out[i - 1] = 1; stack.push(i - 1); }
      if (x < W - 1 && !out[i + 1] && ok(i + 1)) { out[i + 1] = 1; stack.push(i + 1); }
      if (i >= W && !out[i - W] && ok(i - W)) { out[i - W] = 1; stack.push(i - W); }
      if (i < W * (H - 1) && !out[i + W] && ok(i + W)) { out[i + W] = 1; stack.push(i + W); }
    }
    return out;
  }

  // the area to fill: away from the lines by more than the gap, then back up to them
  function area(px, sx, sy, gap) {
    const diff = differences(px, sx, sy);
    return edges(inside(diff, sx, sy, gap), diff);
  }

  function inside(diff, sx, sy, gap) {
    const f = fillableOf(diff);
    const seed = sy * W + sx;
    const region = new Uint8Array(W * H);
    if (!gap) return flood(seed, (i) => f[i] === 1, region);
    const d = distance(f);
    const far = gap * 3;
    if (d[seed] <= far) return flood(seed, (i) => f[i] === 1, region); // a spot narrower than the gap
    // every open area away from the lines gets a number, the clicked one first
    const N = W * H;
    const owner = new Int32Array(N); // 0: nobody yet
    let next = 1;
    const queue = new Int32Array(N);
    let head = 0, tail = 0;
    const claim = (start, id) => {
      const stack = [start];
      owner[start] = id;
      queue[tail++] = start;
      while (stack.length) {
        const i = stack.pop(), x = i % W;
        for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) {
          if (j < 0 || j >= N || owner[j] || !f[j] || d[j] <= far) continue;
          owner[j] = id;
          queue[tail++] = j;
          stack.push(j);
        }
      }
    };
    claim(seed, next++);
    for (let i = 0; i < N; i++) if (f[i] && d[i] > far && !owner[i]) claim(i, next++);
    // then they all spread over the same colour together, one pixel at a time: where two meet
    // is a gap, and stays closed; a corner or a pocket only one of them reaches is filled to the end
    while (head < tail) {
      const i = queue[head++], x = i % W, id = owner[i];
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) {
        if (j < 0 || j >= N || owner[j] || !f[j]) continue;
        owner[j] = id;
        queue[tail++] = j;
      }
    }
    for (let i = 0; i < N; i++) if (owner[i] === 1) region[i] = 1;
    return region;
  }

  // Gartic fill rects per patch of touching rows
  function pieces(region, look) {
    const runs = [];
    const rowStart = new Int32Array(H + 1);
    for (let y = 0; y < H; y++) {
      rowStart[y] = runs.length;
      let x = 0;
      while (x < W) {
        if (!region[y * W + x]) { x++; continue; }
        const x0 = x;
        while (x < W && region[y * W + x]) x++;
        runs.push({ x0, x1: x, y });
      }
    }
    rowStart[H] = runs.length;
    const parent = runs.map((_, i) => i);
    const find = (a) => { while (parent[a] !== a) a = parent[a] = parent[parent[a]]; return a; };
    for (let y = 1; y < H; y++) {
      let a = rowStart[y - 1];
      for (let j = rowStart[y]; j < rowStart[y + 1]; j++) {
        while (a < rowStart[y] && runs[a].x1 <= runs[j].x0) a++;
        for (let b = a; b < rowStart[y] && runs[b].x0 < runs[j].x1; b++) { const ra = find(j), rb = find(b); if (ra !== rb) parent[ra] = rb; }
      }
    }
    const groups = new Map();
    runs.forEach((r, i) => { const g = find(i); if (!groups.has(g)) groups.set(g, []); groups.get(g).push(r); });
    return [...groups.values()].map((g) => [FILL, 0, look, ...rectsOf(g)]);
  }

  function rectsOf(runs) {
    const byRow = new Map();
    for (const r of runs) { if (!byRow.has(r.y)) byRow.set(r.y, []); byRow.get(r.y).push(r); }
    const out = [], at = new Map(), seen = new Set([runs[0]]), queue = [[runs[0], 0]];
    for (let q = 0; q < queue.length; q++) {
      const [r, from] = queue[q];
      at.set(r, out.length / 5);
      out.push(r.x0, r.y, r.x1 - r.x0, 1, from * 5);
      for (const ny of [r.y - 1, r.y + 1]) for (const o of byRow.get(ny) || []) {
        if (seen.has(o) || o.x1 <= r.x0 || o.x0 >= r.x1) continue;
        seen.add(o);
        queue.push([o, at.get(r)]);
      }
    }
    return out;
  }

  // the fill for a click at (sx, sy) in paper units, with the colour and opacity in use
  function make(sx, sy, gap = GAPS[s.get('fillGaps')] || 0) {
    const px = paperPixels();
    if (!px) return null;
    const look = [ps.controls.colour().toLowerCase(), ps.controls.opacity()];
    return pieces(area(px, sx, sy, gap), look);
  }

  // pieces go out like a brush stroke's: in order, one undo, kept by a waiting layer if one is picked
  function put(list) {
    if (!list || !list.length) return;
    ps.pen.action(async () => {
      if (ps.pen.into()) return ps.pen.keep(list);
      let n = 0;
      for (const pc of list) if (ps.pen.inject(pc) !== null) n++;
      return n;
    });
  }

  // ----- the click -----

  // a finger is Gartic's, but not on a flip note's frame
  const wants = (e) => e.button === 0 && !e.altKey && (e.pointerType !== 'touch' || flipping()) && (s.get('fillGaps') !== 'off' || flipping()) && !ps.classic() && !ps.gartic.handedIn()
    && ps.gartic.book() && ps.gartic.selectedTool() === 'fil' && ps.pen && ps.pen.mode() === 'draw' && !ps.pen.panning()
    && ps.gartic.onPaper(e.target) && ps.inject.ready();

  window.addEventListener('pointerdown', (e0) => {
    const e = ps.rotate.event(e0); // the point on the straight paper
    if (!wants(e)) return;
    const p = ps.pen.paper();
    if (!p) return;
    const sx = Math.floor((e.clientX - p.rect.left) / p.unit), sy = Math.floor((e.clientY - p.rect.top) / p.unit);
    if (sx < 0 || sy < 0 || sx >= W || sy >= H) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const t = performance.now();
    const list = make(sx, sy);
    if (!list) { ps.log.warn('fill', 'Could not read the paper'); return; }
    ps.log.info('fill', list.length + ' piece(s), ' + list.reduce((n, pc) => n + (pc.length - 3) / 5, 0) + ' rects in ' + Math.round(performance.now() - t) + ' ms');
    put(list);
  }, true);

  ps.fill = { make, put, area, pieces, paper: paperPixels, GAPS };
})();
