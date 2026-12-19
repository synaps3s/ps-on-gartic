// Painting brushes and the local-only sketch layer. Gartic has no soft brush, so a
// stroke is rasterized, cut into alpha bands and sent as low-opacity fill pieces.

(() => {
  const ps = window.PsOnGartic;
  const W = 1516, H = 848;
  const MIN_PATCH = 12; // paper pixels; smaller patches are dropped
  const FILL = 8;

  // A brush is one or more coats, each painted on its own mask and cut into bands.
  // size: multiple of the toolbar size; bands: [min alpha, Gartic opacity];
  // grain: share of the coat taken out, in specks of grainSize px; most: patches kept per copy, largest first.
  // levels: instead of bands, how strong the stacked bands get, step by step, as the coat's alpha
  // (pieces()); so the sent stroke is as bright as the preview, not just a faint veil.
  // glow: the coat is the line's shape blurred like light, sigma = this many toolbar sizes, then
  // brought up by gain (1 - (1 - a)^gain): crossing the line again doesn't pile it up into blotches.
  // Every patch is a piece, so grainy coats keep few: under ~35% grain the coat stays mostly in one piece.
  // The veil under a grainy coat (pencil, charcoal, bristle) is at Gartic's lowest opacity, 10%: it only
  // just fills the gaps.
  const BRUSHES = {
    pen: { group: 'general', kind: 'line' },
    soft: { group: 'general', coats: [{ size: 2.2, hard: 0.15, flow: 0.35, spacing: 0.12, bands: [[0.06, 3], [0.35, 4], [0.72, 9]] }] },
    air: { group: 'general', coats: [{ size: 4, hard: 0, flow: 0.08, spacing: 0.08, levels: [0.08, 0.18, 0.3, 0.44, 0.6, 0.76, 0.9] }] },
    marker: { group: 'general', coats: [{ size: 1.6, hard: 0.9, flow: 1, spacing: 0.08, bands: [[0.5, 5]] }] },
    pencil: { group: 'dry', coats: [
      { size: 0.5, hard: 1, flow: 1, spacing: 0.12, bands: [[0.5, 1]] },
      { size: 0.5, hard: 1, flow: 1, spacing: 0.12, bands: [[0.5, 8]], grain: 0.28, most: 6 }] },
    chalk: { group: 'dry', coats: [{ size: 1.4, hard: 0.9, flow: 1, spacing: 0.12, bands: [[0.5, 9]], grain: 0.33, most: 4 }] },
    charcoal: { group: 'dry', coats: [
      { size: 2.4, hard: 0.5, flow: 1, spacing: 0.1, bands: [[0.25, 1]] },
      { size: 2.2, hard: 0.8, flow: 1, spacing: 0.1, bands: [[0.5, 9]], grain: 0.36, grainSize: [6, 1], most: 5 }] },
    crayon: { group: 'dry', coats: [{ size: 1.6, hard: 0.9, flow: 1, spacing: 0.1, bands: [[0.5, 10]], grain: 0.3, grainSize: [3, 3], most: 4 }] },
    water: { group: 'wet', coats: [{ size: 2, hard: 0.85, flow: 1, spacing: 0.1, bands: [[0.5, 3]], rim: [1.6, 4] }] },
    ink: { group: 'wet', coats: [{ size: 2.2, tip: 'flat', ratio: 0.22, angle: -45, hard: 1, flow: 1, spacing: 0.04, bands: [[0.5, 10]] }] },
    // ink: how far it goes, in brush widths, before it's dry
    sumi: { group: 'wet', coats: [{ size: 2.4, tip: 'sumi', bristles: 11, thin: 0.085, ink: 34, hard: 1, flow: 1, spacing: 0.06, bands: [[0.5, 10]], most: 12 }] },
    paint: { group: 'wet', coats: [{ size: 1.8, hard: 0.75, flow: 0.9, spacing: 0.08, bands: [[0.15, 5], [0.6, 10]] }] },
    // textures that stay in one piece: lines held together by a thin edge, a lattice, a dot screen
    hatch: { group: 'texture', coats: [{ size: 2.6, hard: 1, flow: 1, spacing: 0.08, bands: [[0.5, 10]], pattern: 'hatch', most: 2 }] },
    cross: { group: 'texture', coats: [{ size: 2.6, hard: 1, flow: 1, spacing: 0.08, bands: [[0.5, 10]], pattern: 'cross' }] },
    dots: { group: 'texture', coats: [{ size: 2.6, hard: 1, flow: 1, spacing: 0.08, bands: [[0.5, 10]], pattern: 'dots' }] },
    // manga: no edge and no veil. Lines apart are pieces apart: they reach the others a few a second
    mangaHatch: { group: 'manga', coats: [{ size: 2.6, hard: 1, flow: 1, spacing: 0.08, bands: [[0.5, 10]], pattern: 'lines' }] },
    mesh: { group: 'manga', coats: [{ size: 2.6, hard: 1, flow: 1, spacing: 0.08, bands: [[0.5, 10]], pattern: 'mesh', most: 2 }] },
    tone: { group: 'manga', coats: [{ size: 2.6, hard: 1, flow: 1, spacing: 0.08, bands: [[0.5, 7]], pattern: 'tone', most: 2 }] },
    speed: { group: 'manga', coats: [{ size: 2.4, tip: 'rake', bristles: 5, thin: 0.07, hard: 1, flow: 1, spacing: 0.05, bands: [[0.5, 10]] }] },
    // Big Canvas's pen effects: Gartic's pen, plus lines drawn when you lift it (pen/engine.js)
    glass: { group: 'special', kind: 'line', effect: 'glass' },
    neon: { group: 'special', kind: 'line', effect: 'neon' },
    outline: { group: 'special', kind: 'line', effect: 'outline' },
    shadow: { group: 'special', kind: 'line', effect: 'shadow' },
    rainbow: { group: 'special', kind: 'line', effect: 'rainbow' },
    pixel: { group: 'special', kind: 'line', effect: 'pixel' },
    ascii: { group: 'special', kind: 'line', effect: 'ascii' },
    glow: { group: 'special', coats: [
      { size: 0.7, hard: 0.95, flow: 1, spacing: 0.1, glow: 0.8, gain: 4, levels: [0.08, 0.18, 0.3, 0.44, 0.6, 0.76, 0.9] },
      { size: 0.7, hard: 0.95, flow: 1, spacing: 0.1, bands: [[0.5, 10]] }] },
    bristle: { group: 'special', coats: [
      { size: 1.8, hard: 0.9, flow: 1, spacing: 0.1, bands: [[0.5, 1]] },
      { size: 1.8, tip: 'bristle', bristles: 7, hard: 1, flow: 1, spacing: 0.05, bands: [[0.5, 9]], most: 8 }] },
  };
  const GROUPS = ['general', 'dry', 'wet', 'texture', 'manga', 'special'];

  // yours are made in pen/my-brushes.js
  const find = (id) => BRUSHES[id] || (ps.myBrushes ? ps.myBrushes.brush(id) : null);
  const brush = () => find(ps.settings.get('brush')) || BRUSHES.pen;
  const painting = () => brush().kind !== 'line';

  let stroke = null;
  let sketch = []; // lines of [x, y], paper units
  let sketchLine = null; // { id, pts, before: the lines till then, for its undo }
  let shownAt = '';

  // over Gartic's drawing, or under it: first in the paper's box, under Gartic's own canvas, whose
  // white is the box's background (pages/draw: .core is #FFF, the drawing's canvas is clear). A game
  // with a picture behind the drawing paints it white on a canvas of its own: there it stays over
  const opaqueUnder = () => !!ps.lobby && [...document.querySelectorAll('.draw .core .drawingContainer canvas')]
    .some((c) => ps.lobby.propsOf(c, (x) => x.background === true && 'data' in x, 3));
  function placeSketch(c) {
    const core = ps.gartic.core();
    if (!c || !core || c.parentNode !== core) return;
    const under = !!ps.settings.get('sketchUnder') && !opaqueUnder();
    // a flip note's frame is on a white sheet (features/flipnote.js): under it is over the sheet
    const sheet = under && ps.flipnote && ps.flipnote.on() && document.getElementById('ps-flip-onion');
    if (sheet && sheet.parentNode === core) {
      c.style.zIndex = '2';
      if (sheet.nextSibling !== c) core.insertBefore(c, sheet.nextSibling);
      return;
    }
    c.style.zIndex = under ? '0' : '';
    if (under && core.firstChild !== c) core.insertBefore(c, core.firstChild);
    else if (!under && core.firstChild === c) core.appendChild(c);
  }

  // lines: what to show instead, while Select and move drags some (features/layers.js)
  function showSketch(force, lines = sketch) {
    const p = ps.pen.paper();
    const key = p ? [p.rect.left, p.rect.top, p.unit, sketch.length].join('|') : '';
    if (!force && key === shownAt) return;
    shownAt = key;
    const ctx = ps.pen.overlay('ps-pen-sketch');
    if (!ctx) return;
    placeSketch(ctx.canvas);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
    if (!p || !ps.settings.get('sketchShown')) return;
    ctx.save();
    ctx.globalAlpha = ps.settings.get('sketchOpacity') / 10;
    ctx.strokeStyle = ps.settings.get('sketchColour');
    ctx.lineWidth = Math.max(1.5, 3 * p.unit);
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const line of lines) {
      ctx.beginPath();
      line.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](p.rect.left + x * p.unit, p.rect.top + y * p.unit));
      ctx.stroke();
    }
    ctx.restore();
  }

  function toPaper(e) {
    const p = ps.pen.paper();
    return p ? [(e.clientX - p.rect.left) / p.unit, (e.clientY - p.rect.top) / p.unit] : null;
  }

  const onPaper = (e) => ps.gartic.onPaper(e.target);

  // ----- painting a stroke -----

  // seeded per brush, so bristles stay put along the stroke
  const rand = (n) => { const v = Math.sin(n * 91.7 + 13.1) * 43758.5453; return v - Math.floor(v); };
  // where (x, y) + v lands after the symmetry map f
  const along = (f, at, v) => { const a = f(at), b = f([at[0] + v[0], at[1] + v[1]]); return [b[0] - a[0], b[1] - a[1]]; };
  const same = (p) => p;

  // size: toolbar size, paper units; maps: identity + symmetry copies
  function newStroke(b, at, size, { w = W, h = H, maps = [same], pressure = false, colour = '#000000', op = 10 } = {}) {
    const coats = b.coats.map((c) => {
      const mask = document.createElement('canvas');
      mask.width = w; mask.height = h;
      // a rake: lines evenly apart across the tip
      const bristles = c.tip === 'bristle' ? Array.from({ length: c.bristles }, (_, i) => [rand(i + 1) * 2 - 1, 0.7 + 0.5 * rand(i + 40)])
        : c.tip === 'sumi' ? Array.from({ length: c.bristles }, (_, i) => [i === 0 ? -0.97 : i === 1 ? 0.97 : rand(i + 1) * 2 - 1, 0.7 + 0.6 * rand(i + 40)])
        : c.tip === 'rake' ? Array.from({ length: c.bristles }, (_, i) => [c.bristles > 1 ? -1 + (2 * i) / (c.bristles - 1) : 0, 1]) : null;
      // past size 10 the halo grows slowly: wide, its bands show as flat rings
      const sigma = c.glow ? Math.max(1.5, Math.min(size * c.glow, 6 + size * 0.2)) : 0;
      return { c, mask, ctx: mask.getContext('2d'), box: [Infinity, Infinity, -Infinity, -Infinity], radius: Math.max(1.2, size * c.size / 2), bristles, sigma, pad: 3 * sigma };
    });
    return { brush: b, coats, w, h, maps, pressure, colour, op, last: at, dir: [1, 0] };
  }

  // box: all the coat has reached; dirty: what changed since it was last shown
  function grow(k, x, y, r) {
    k.box = [Math.min(k.box[0], x - r), Math.min(k.box[1], y - r), Math.max(k.box[2], x + r), Math.max(k.box[3], y + r)];
    const d = k.dirty || [Infinity, Infinity, -Infinity, -Infinity];
    k.dirty = [Math.min(d[0], x - r), Math.min(d[1], y - r), Math.max(d[2], x + r), Math.max(d[3], y + r)];
  }

  function stamp(s, k, f, at, r) {
    const c = k.c, ctx = k.ctx;
    ctx.fillStyle = `rgba(0,0,0,${c.flow})`;
    if (c.tip === 'sumi') {
      sumi(s, k, f, at, r);
    } else if (c.tip === 'flat') {
      const a = (c.angle * Math.PI) / 180;
      const u = along(f, at, [Math.cos(a) * r, Math.sin(a) * r]);
      const [x, y] = f(at);
      ctx.beginPath();
      ctx.ellipse(x, y, r, Math.max(0.8, r * c.ratio), Math.atan2(u[1], u[0]), 0, Math.PI * 2);
      ctx.fill();
      grow(k, x, y, r);
    } else if (c.tip === 'bristle' || c.tip === 'rake') {
      const side = [-s.dir[1], s.dir[0]];
      // a rake's lines go from one dab to the next, so they stay whole round bends (one piece each)
      const rake = c.tip === 'rake';
      const prev = rake ? (k.prev || (k.prev = new Map())).get(f) : null;
      const now = [];
      for (const [o, q] of k.bristles) {
        const [x, y] = f([at[0] + side[0] * o * r, at[1] + side[1] * o * r]);
        const br = Math.max(0.8, r * (c.thin || 0.16) * q);
        const from = prev && prev[now.length];
        now.push([x, y]);
        ctx.beginPath();
        if (from) {
          ctx.lineWidth = br * 2;
          ctx.lineCap = 'round';
          ctx.strokeStyle = ctx.fillStyle;
          ctx.moveTo(from[0], from[1]);
          ctx.lineTo(x, y);
          ctx.stroke();
          grow(k, from[0], from[1], br);
        } else {
          ctx.arc(x, y, br, 0, Math.PI * 2);
          ctx.fill();
        }
        grow(k, x, y, br);
      }
      if (rake) k.prev.set(f, now);
    } else {
      const [x, y] = f(at);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(0,0,0,${c.flow})`);
      g.addColorStop(Math.min(0.99, c.hard), `rgba(0,0,0,${c.flow})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      grow(k, x, y, r + k.pad);
    }
  }

  function dab(s, k, at, pressure) {
    const r = Math.max(1, k.radius * (s.pressure ? 0.35 + 0.65 * pressure : 1));
    if (k.c.tip === 'sumi') {
      const st = k.sumi || (k.sumi = { travel: 0, last: at });
      st.travel += Math.hypot(at[0] - st.last[0], at[1] - st.last[1]);
      st.last = at;
    }
    for (const f of s.maps) stamp(s, k, f, at, r);
  }

  // The zen brush: a full body, wider slow and thinner fast, that thins as the ink runs out and opens
  // into dry streaks along the stroke. The body is one piece, each streak apart another (most: the
  // longest are kept). Specks and single hairs would be hundreds of pieces: left out.
  function sumi(s, k, f, at, r) {
    const c = k.c, ctx = k.ctx, st = k.sumi;
    const ink = Math.max(0, 1 - st.travel / (k.radius * 2 * c.ink));
    const wet = ink * ink * (3 - 2 * ink);
    // the width follows the speed gently: pressed at the start, thinner as the hand speeds up
    const v = (s.speed || 0) / Math.max(1, k.radius);
    const target = Math.max(0.5, Math.min(1.15, 1.15 - 0.6 * v));
    st.width = st.width == null ? 0.85 : st.width + (target - st.width) * 0.2;
    const width = st.width;
    const body = Math.max(0.8, r * width * (0.22 + 0.78 * wet));
    const [x, y] = f(at);
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(x, y, body, 0, Math.PI * 2);
    ctx.fill();
    grow(k, x, y, body);
    // each streak dries in patches of its own length along the stroke, the outer ones first, more
    // of them as the ink goes
    const side = [-s.dir[1], s.dir[0]];
    const prevs = (k.prev || (k.prev = new Map())).get(f) || [];
    const now = [];
    k.bristles.forEach(([o, q], i) => {
      const seg = Math.max(4, r * (0.5 + 1.1 * rand(i + 21)));
      const patch = Math.floor((st.travel + rand(i + 7) * seg) / seg);
      if (rand(i * 131 + patch * 17) < 0.8 * (1 - wet) * (0.55 + 0.6 * Math.abs(o)) - 0.05) { now.push(null); return; }
      const [bx, by] = f([at[0] + side[0] * o * r * width, at[1] + side[1] * o * r * width]);
      const br = Math.max(0.8, r * c.thin * q);
      const from = prevs[i];
      ctx.beginPath();
      if (from) {
        ctx.lineWidth = br * 2;
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#000';
        ctx.moveTo(from[0], from[1]);
        ctx.lineTo(bx, by);
        ctx.stroke();
        grow(k, from[0], from[1], br);
      } else {
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      }
      grow(k, bx, by, br);
      now.push([bx, by]);
    });
    k.prev.set(f, now);
  }

  function paintTo(s, x, y, pressure) {
    const [lx, ly] = s.last;
    const d = Math.hypot(x - lx, y - ly);
    if (d > 0.5) s.dir = [(x - lx) / d, (y - ly) / d];
    // how fast the hand goes, smoothed: the zen brush thins with it
    s.speed = s.speed == null ? d : s.speed * 0.7 + d * 0.3;
    for (const k of s.coats) {
      const step = Math.max(0.6, k.radius * 2 * k.c.spacing);
      const n = Math.max(1, Math.ceil(d / step));
      for (let i = 1; i <= n; i++) dab(s, k, [lx + (x - lx) * i / n, ly + (y - ly) * i / n], pressure);
    }
    s.last = [x, y];
  }

  // A fill bigger than this many numbers is cut up: under about 800 KB a message
  const MOST_NUMBERS = 200000;

  // the runs of a row (sorted by x) from the first that reaches past x0
  function firstPast(row, x0) {
    let lo = 0, hi = row.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (row[m].x1 <= x0) lo = m + 1; else hi = m; }
    return lo;
  }

  // Gartic fill pieces for one patch: one [x, y, w, 1, ref] rect per row run, ref = flat index of
  // the run it grew from (sharing an edge), the first pointing at itself. The server checks this.
  // A patch over `most` rects is cut into connected parts, each a valid piece of its own.
  function patchRects(runs, most = MOST_NUMBERS / 5) {
    const byRow = new Map();
    for (const r of runs) { if (!byRow.has(r.y)) byRow.set(r.y, []); byRow.get(r.y).push(r); }
    for (const row of byRow.values()) row.sort((a, b) => a.x0 - b.x0);
    // a tree over the runs, breadth first from the first one
    const order = [runs[0]], up = [-1], seen = new Set([runs[0]]);
    for (let q = 0; q < order.length; q++) {
      const r = order[q];
      for (const ny of [r.y - 1, r.y + 1]) {
        const row = byRow.get(ny);
        if (!row) continue;
        for (let k = firstPast(row, r.x0); k < row.length && row[k].x0 < r.x1; k++) {
          const o = row[k];
          if (seen.has(o)) continue;
          seen.add(o);
          order.push(o);
          up.push(q);
        }
      }
    }
    // too big: cut off branches, biggest first, till what's left under each run fits
    const n = order.length;
    const cut = new Uint8Array(n);
    if (n > most) {
      const kids = Array.from({ length: n }, () => []);
      for (let i = 1; i < n; i++) kids[up[i]].push(i);
      const size = new Int32Array(n);
      for (let i = n - 1; i >= 0; i--) {
        let s = 1;
        for (const c of kids[i]) s += size[c];
        if (s > most) {
          for (const c of kids[i].slice().sort((a, b) => size[b] - size[a])) {
            if (s <= most) break;
            cut[c] = 1;
            s -= size[c];
          }
        }
        size[i] = s;
      }
    }
    const pieces = [], part = new Int32Array(n), at = new Int32Array(n);
    for (let i = 0; i < n; i++) {
      const r = order[i], root = i === 0 || cut[i];
      part[i] = root ? pieces.push([]) - 1 : part[up[i]];
      const out = pieces[part[i]];
      at[i] = out.length / 5;
      out.push(r.x0, r.y, r.x1 - r.x0, 1, (root ? at[i] : at[up[i]]) * 5);
    }
    return pieces;
  }

  // connected patches of the pixels that pass keep(), with their size
  function patches(alpha, bw, bh, ox, oy, min, keep) {
    const runs = [];
    const rowAt = []; // index of each row's first run
    for (let y = 0; y < bh; y++) {
      rowAt.push(runs.length);
      let x = 0;
      while (x < bw) {
        if (!keep(alpha[y * bw + x])) { x++; continue; }
        const x0 = x;
        while (x < bw && keep(alpha[y * bw + x])) x++;
        runs.push({ x0: x0 + ox, x1: x + ox, y: y + oy });
      }
    }
    rowAt.push(runs.length);
    // join runs that touch into patches; both rows go left to right
    const parent = runs.map((_, i) => i);
    const find = (i) => {
      let r = i;
      while (parent[r] !== r) r = parent[r];
      while (parent[i] !== r) { const next = parent[i]; parent[i] = r; i = next; }
      return r;
    };
    for (let y = 1; y < bh; y++) {
      let j = rowAt[y - 1];
      for (let i = rowAt[y]; i < rowAt[y + 1]; i++) {
        const a = runs[i];
        while (j < rowAt[y] && runs[j].x1 <= a.x0) j++;
        for (let k = j; k < rowAt[y] && runs[k].x0 < a.x1; k++) parent[find(i)] = find(k);
      }
    }
    const groups = new Map();
    runs.forEach((r, i) => { const k = find(i); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); });
    return [...groups.values()].map((g) => ({ runs: g, size: g.reduce((n, r) => n + r.x1 - r.x0, 0) })).filter((g) => g.size >= min);
  }

  // deterministic hash noise for the grain
  const grainAt = (x, y) => { const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return n - Math.floor(n); };

  // a pattern cut out of the coat, made so the coat stays one patch: diagonal lines with the
  // stroke's edge to hold them, a lattice, or a screen of round holes. The manga ones: lines alone
  // (each its own patch), a tight lattice of thin lines, a light screen of big holes. 'own': a
  // 16 x 16 tile of yours (c.tile, 1 = colour), c.cell px a square; c.edge keeps the edge as hatch does
  // scale: the pattern grows with the brush, so a big stroke isn't thousands of tiny rects
  function texture(alpha, bw, bh, ox, oy, c, scale = 1) {
    const kind = c.pattern;
    let P = Math.round(7 * scale), L = Math.max(2, Math.round(2 * scale)), C = Math.round(8 * scale), R = 2 * scale;
    const cs = Math.max(1, Math.round((c.cell || 2) * scale));
    // 2 px is the thinnest a diagonal line can be and still hold together
    if (kind === 'lines') { P = Math.max(6, Math.round(10 * scale)); L = Math.max(2, Math.round(1.6 * scale)); }
    if (kind === 'mesh') { C = Math.max(5, Math.round(5 * scale)); L = 2; }
    if (kind === 'tone') { P = Math.max(6, Math.round(4 * scale)); R = P / 2 - 1.2; }
    const n = bw * bh;
    // hatch: within 2 px of the outside, any way, is edge, thick enough to stay joined round tight
    // bends. The 5 x 5 look-around in two passes (a row, then a column), outside the box counts as out
    let edge = null;
    if (kind === 'hatch' || c.edge) {
      const row = new Uint8Array(n);
      for (let y = 0; y < bh; y++) {
        const base = y * bw;
        for (let x = 0; x < bw; x++) {
          let all = x >= 2 && x < bw - 2 ? 1 : 0;
          for (let dx = -2; all && dx <= 2; dx++) if (!(alpha[base + x + dx] >= 0.5)) all = 0;
          row[base + x] = all;
        }
      }
      edge = new Uint8Array(n);
      for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
        let all = y >= 2 && y < bh - 2 ? 1 : 0;
        for (let dy = -2; all && dy <= 2; dy++) if (!row[(y + dy) * bw + x]) all = 0;
        edge[y * bw + x] = all ? 0 : 1;
      }
    }
    for (let y = 0; y < bh; y++) {
      const Y = y + oy;
      for (let x = 0; x < bw; x++) {
        const i = y * bw + x;
        if (!(alpha[i] >= 0.5)) continue;
        const X = x + ox;
        let keep;
        if (edge && edge[i] === 1) keep = true;
        else if (kind === 'own') keep = c.tile[(Math.floor(Y / cs) & 15) * 16 + (Math.floor(X / cs) & 15)] === 1;
        else if (kind === 'hatch' || kind === 'lines') keep = ((X - Y) % P + P) % P < L;
        else if (kind === 'cross' || kind === 'mesh') keep = ((X - Y) % C + C) % C < L || (X + Y) % C < L;
        else { const u = (X % P) - (P - 1) / 2, v = (Y % P) - (P - 1) / 2; keep = u * u + v * v > R * R; }
        if (!keep) alpha[i] = 0;
      }
    }
  }

  // the coat's box, blurred, on a canvas of its own (at 0, 0)
  function blurred(k, x0, y0, bw, bh) {
    const c = document.createElement('canvas');
    c.width = bw; c.height = bh;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.filter = 'blur(' + k.sigma + 'px)';
    g.drawImage(k.mask, x0, y0, bw, bh, 0, 0, bw, bh);
    return g;
  }

  // [[min alpha, Gartic opacity]] whose stack reaches each level (times the pen's opacity k):
  // Gartic's opacities go by tenths, so each band takes the one that lands nearest, and covers
  // the pixels past halfway between the last total and the new one
  function stacked(levels, k) {
    const out = [];
    let total = 0;
    for (const level of levels) {
      const op = Math.max(1, Math.min(10, Math.round(10 * (1 - (1 - level * k) / (1 - total)))));
      const next = 1 - (1 - total) * (1 - op / 10);
      if (next > level * k + 0.08 && out.length) continue;
      out.push([(total + next) / 2 / k, op]);
      total = next;
    }
    return out;
  }

  // [[colour, opacity], rects] per piece, faint ones first
  function pieces(s) {
    const out = [];
    const opOf = (op) => Math.max(1, Math.min(10, Math.round(op * s.op / 10)));
    for (const k of s.coats) {
      const c = k.c;
      if (k.box[0] === Infinity) continue;
      const [x0, y0, x1, y1] = k.box.map((v, i) => Math.max(0, Math.min(i % 2 ? s.h : s.w, Math[i < 2 ? 'floor' : 'ceil'](v))));
      const bw = x1 - x0, bh = y1 - y0;
      if (bw < 1 || bh < 1) continue;
      const data = (c.glow ? blurred(k, x0, y0, bw, bh) : k.ctx).getImageData(c.glow ? 0 : x0, c.glow ? 0 : y0, bw, bh).data;
      const alpha = new Float32Array(bw * bh);
      const [gx, gy] = c.grainSize || [1, 1];
      for (let i = 0; i < alpha.length; i++) {
        let a = data[i * 4 + 3] / 255;
        if (c.glow) a = 1 - Math.pow(1 - a, c.gain);
        if (a > 0 && c.grain && grainAt(Math.floor((x0 + (i % bw)) / gx), Math.floor((y0 + ((i / bw) | 0)) / gy)) < c.grain) a = 0;
        alpha[i] = a;
      }
      if (c.pattern) texture(alpha, bw, bh, x0, y0, c, Math.max(1, k.radius / 14));
      const most = c.most ? c.most * s.maps.length : Infinity;
      const add = (list, op, exact = false) => {
        list.sort((a, b) => b.size - a.size);
        for (const g of list.slice(0, most)) for (const rects of patchRects(g.runs)) out.push([[s.colour, exact ? op : opOf(op)], rects]);
      };
      if (c.levels) for (const [min, op] of stacked(c.levels, s.op / 10)) add(patches(alpha, bw, bh, x0, y0, MIN_PATCH, (a) => a >= min), op, true);
      else for (const [min, op] of c.bands) add(patches(alpha, bw, bh, x0, y0, MIN_PATCH, (a) => a >= min), op);
      // watercolour: darker rim at the edge
      if (c.rim) {
        const [width, op] = c.rim;
        const r = Math.max(1, Math.round(k.radius * 0.12 * width));
        const inside = (i) => alpha[i] >= 0.5;
        const rim = new Float32Array(alpha.length);
        for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
          const i = y * bw + x;
          if (!inside(i)) continue;
          let edge = false;
          for (let d = 1; d <= r && !edge; d++) {
            if (x - d < 0 || x + d >= bw || y - d < 0 || y + d >= bh) { edge = true; break; }
            edge = !inside(i - d) || !inside(i + d) || !inside(i - d * bw) || !inside(i + d * bw);
          }
          rim[i] = edge ? 1 : 0;
        }
        add(patches(rim, bw, bh, x0, y0, MIN_PATCH, (a) => a > 0), op);
      }
    }
    // stable: the order inside each opacity stays
    return out.map((p, i) => [p, i]).sort((a, b) => a[0][0][1] - b[0][0][1] || a[1] - b[1]).map(([p]) => p);
  }

  // ----- what you see while painting -----

  // the tint is brought up to date only where the coat changed since last time; the overlay is drawn
  // again over the stroke's whole box, whose border is clear, so no seam shows where old and new meet.
  // A short stroke no longer redraws the whole paper at every move.
  function showStroke(s) {
    const ctx = ps.pen.overlay('ps-pen-paint');
    const p = ps.pen.paper();
    if (!ctx || !p) return;
    const box = [Infinity, Infinity, -Infinity, -Infinity];
    for (const k of s.coats) {
      if (k.box[0] === Infinity) continue;
      box[0] = Math.min(box[0], k.box[0]); box[1] = Math.min(box[1], k.box[1]); box[2] = Math.max(box[2], k.box[2]); box[3] = Math.max(box[3], k.box[3]);
    }
    const r = snap(box, s);
    if (!r) return;
    const [x0, y0, w, h] = r;
    const u = (W / s.w) * p.unit;
    const at = [p.rect.left, p.rect.top, u].join();
    if (s.shownAt !== at) {
      s.shownAt = at;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.restore();
    } else ctx.clearRect(p.rect.left + x0 * u, p.rect.top + y0 * u, w * u, h * u);
    ctx.save();
    ctx.globalAlpha = s.op / 10;
    for (const k of s.coats) ctx.drawImage(k.c.glow ? halo(s, k, r) : tinted(s, k), x0, y0, w, h, p.rect.left + x0 * u, p.rect.top + y0 * u, w * u, h * u);
    ctx.restore();
  }

  // whole pixels, 2 more round it, inside the paper; null if nothing
  function snap(b, s) {
    if (!b || b[0] === Infinity) return null;
    const x0 = Math.max(0, Math.floor(b[0]) - 2), y0 = Math.max(0, Math.floor(b[1]) - 2);
    const x1 = Math.min(s.w, Math.ceil(b[2]) + 2), y1 = Math.min(s.h, Math.ceil(b[3]) + 2);
    return x1 - x0 >= 1 && y1 - y0 >= 1 ? [x0, y0, x1 - x0, y1 - y0] : null;
  }

  // a glow coat as pieces() will send it: blurred, then drawn gain times over itself
  function halo(s, k, [x, y, w, h]) {
    const t = tinted(s, k);
    const make = () => { const c = document.createElement('canvas'); c.width = s.w; c.height = s.h; return c.getContext('2d'); };
    const a = k.blurA || (k.blurA = make()), b = k.blurB || (k.blurB = make());
    a.clearRect(x, y, w, h);
    a.save();
    a.beginPath(); a.rect(x, y, w, h); a.clip();
    a.filter = 'blur(' + k.sigma + 'px)';
    a.drawImage(t, x, y, w, h, x, y, w, h);
    a.restore();
    b.clearRect(x, y, w, h);
    for (let i = 0; i < k.c.gain; i++) b.drawImage(a.canvas, x, y, w, h, x, y, w, h);
    return b.canvas;
  }

  // the coat in the stroke's colour, brought up to date where it changed
  function tinted(s, k) {
    if (!k.tint) { k.tint = document.createElement('canvas'); k.tint.width = s.w; k.tint.height = s.h; k.dirty = k.box; }
    const r = snap(k.dirty, s);
    k.dirty = null;
    if (!r) return k.tint;
    const [x, y, w, h] = r;
    const t = k.tint.getContext('2d');
    t.save();
    t.beginPath();
    t.rect(x, y, w, h);
    t.clip();
    t.clearRect(x, y, w, h);
    t.drawImage(k.mask, x, y, w, h, x, y, w, h);
    t.globalCompositeOperation = 'source-in';
    t.fillStyle = s.colour;
    t.fillRect(x, y, w, h);
    t.restore();
    return k.tint;
  }

  function clearShown() {
    const ctx = ps.pen.overlay('ps-pen-paint');
    if (!ctx) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
  }

  // the brush as it ends up in Gartic, on a small canvas; colour: CSS colour
  function preview(id, canvas, colour) {
    const b = typeof id === 'string' ? find(id) : id;
    const w = canvas.width, h = canvas.height;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    if (!b) return;
    const path = Array.from({ length: 41 }, (_, i) => {
      const t = i / 40;
      return [w * (0.08 + 0.84 * t), h * (0.5 + 0.22 * Math.sin(t * Math.PI * 2 - 0.6))];
    });
    if (b.kind === 'line') { previewLine(ctx, b.effect, path, h * (b.effect ? 0.2 : 0.12), colour); return; }
    const s = newStroke(b, path[0], h * 0.15, { w, h, colour });
    for (const k of s.coats) dab(s, k, path[0], 0.5);
    for (const [x, y] of path.slice(1)) paintTo(s, x, y, 0.5);
    for (const [[c, op], rects] of pieces(s)) {
      ctx.fillStyle = c;
      ctx.globalAlpha = op / 10;
      ctx.beginPath();
      for (let i = 0; i < rects.length; i += 5) ctx.rect(rects[i], rects[i + 1], rects[i + 2], rects[i + 3]);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // close to what pen/engine.js draws for each effect
  function previewLine(ctx, effect, path, w, colour) {
    const trace = (dx = 0, dy = 0) => { ctx.beginPath(); path.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x + dx, y + dy)); };
    const line = (width, style, alpha = 1, dx = 0, dy = 0) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = style;
      ctx.lineWidth = width;
      trace(dx, dy);
      ctx.stroke();
      ctx.restore();
    };
    ctx.lineCap = ctx.lineJoin = 'round';
    if (effect === 'glass') {
      line(w, colour, 0.9);
      ctx.globalCompositeOperation = 'destination-out';
      line(w - 4, '#000', 0.7);
      ctx.globalCompositeOperation = 'source-over';
      line(w * 0.16, '#fff', 0.8, -w * 0.18, -w * 0.18);
    } else if (effect === 'neon') {
      line(w * 2.2, colour, 0.12);
      line(w * 1.5, colour, 0.22);
      line(w * 0.8, colour, 1);
      line(w * 0.3, '#fff', 0.75);
    } else if (effect === 'outline') {
      line(w, colour);
      ctx.globalCompositeOperation = 'destination-out';
      line(w - 5, '#000');
      ctx.globalCompositeOperation = 'source-over';
      line(w - 5, colour, 0.4);
    } else if (effect === 'shadow') {
      ctx.save();
      ctx.filter = 'blur(' + Math.round(w * 0.15) + 'px)';
      line(w, colour, 0.3, w * 0.25, w * 0.3);
      ctx.restore();
      line(w * 0.8, colour);
    } else if (effect === 'rainbow') {
      for (let i = 1; i < path.length; i++) {
        ctx.strokeStyle = 'hsl(' + Math.round((i / path.length) * 330) + ' 85% 60%)';
        ctx.lineWidth = w * 0.7;
        ctx.beginPath();
        ctx.moveTo(...path[i - 1]);
        ctx.lineTo(...path[i]);
        ctx.stroke();
      }
    } else if (effect === 'pixel') {
      const cell = Math.max(3, Math.round(w * 0.55)), seen = new Set();
      ctx.fillStyle = colour;
      for (let i = 1; i < path.length; i++) {
        for (let k = 0; k <= 8; k++) {
          const x = path[i - 1][0] + (path[i][0] - path[i - 1][0]) * k / 8, y = path[i - 1][1] + (path[i][1] - path[i - 1][1]) * k / 8;
          const key = Math.floor(x / cell) + ',' + Math.floor(y / cell);
          if (seen.has(key)) continue;
          seen.add(key);
          ctx.fillRect(Math.floor(x / cell) * cell, Math.floor(y / cell) * cell, cell, cell);
        }
      }
    } else if (effect === 'ascii') {
      // light to full along the stroke
      const tall = w * 1.9, g = { ch: tall, cw: tall * 0.6, ox: 0, oy: 0 };
      ctx.strokeStyle = colour;
      ps.ascii.draw(ctx, ps.ascii.lines(path.map(([x, y], i) => [x, y, 0.1 + (0.9 * i) / (path.length - 1)]), g), Math.max(1.2, tall / 9));
    } else {
      line(w, colour);
    }
  }

  // ----- pointer -----

  function wants(e) {
    if (e.type !== 'pointerdown' || e.button !== 0 || e.pointerType === 'touch' || !onPaper(e) || ps.pen.panning()) return false;
    if (ps.pen.mode() !== 'draw') return false;
    if (ps.settings.get('layer') === 'sketch') return true;
    return painting() && ps.gartic.selectedTool() === 'pen' && ps.inject.ready();
  }

  const painter = {
    owns: (e) => (stroke && e.pointerId === stroke.id) || (sketchLine && e.pointerId === sketchLine.id) || wants(e),

    down(e) {
      if (!wants(e)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      try { e.target.setPointerCapture(e.pointerId); } catch (_) {}
      const at = toPaper(e);
      if (!at) return;
      // along the perspective guides, Shift for a free line
      const rule = ps.perspective && ps.perspective.snaps() && !e.shiftKey ? ps.perspective.ruler(at) : null;
      if (ps.settings.get('layer') === 'sketch') {
        if (!ps.settings.get('sketchShown')) ps.settings.set('sketchShown', true);
        sketchLine = { id: e.pointerId, pts: [at], before: sketch.slice(), rule };
        sketch.push(sketchLine.pts);
        showSketch(true);
        return;
      }
      stroke = newStroke(brush(), at, ps.controls.size(), {
        maps: [same, ...ps.pen.mirrorsOnPaper()],
        pressure: e.pointerType === 'pen' && ps.settings.get('penPressure'),
        colour: ps.controls.colour().toLowerCase(), op: ps.controls.opacity(),
      });
      stroke.id = e.pointerId;
      stroke.rule = rule;
      for (const k of stroke.coats) dab(stroke, k, at, e.pressure || 0.5);
      showStroke(stroke);
    },

    move(e) {
      const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      if (sketchLine && e.pointerId === sketchLine.id) {
        e.stopImmediatePropagation();
        for (const c of list.length ? list : [e]) {
          const at = toPaper(c);
          if (at) sketchLine.pts.push(sketchLine.rule ? sketchLine.rule(at) : at);
        }
        showSketch(true);
        return;
      }
      if (!stroke || e.pointerId !== stroke.id) return;
      e.stopImmediatePropagation();
      for (const c of list.length ? list : [e]) {
        const at = toPaper(c);
        if (!at) continue;
        const [x, y] = stroke.rule ? stroke.rule(at) : at;
        paintTo(stroke, x, y, c.pressure || 0.5);
      }
      showStroke(stroke);
    },

    up(e) {
      if (sketchLine && e.pointerId === sketchLine.id) {
        const { before } = sketchLine;
        sketchLine = null;
        ps.emit('sketch', { before });
        return;
      }
      if (!stroke || e.pointerId !== stroke.id) return;
      const s = stroke;
      stroke = null;
      const list = pieces(s);
      ps.log.info('brush', 'Stroke: ' + list.length + ' fill pieces');
      if (!list.length) { clearShown(); return; }
      // keep the preview until the pieces are sent (or kept by a waiting layer)
      ps.pen.action(async () => {
        let n = 0;
        const pieces = list.map(([look, rects]) => [FILL, 0, look].concat(rects));
        if (ps.pen.into()) n = ps.pen.keep(pieces);
        else for (const pc of pieces) if (ps.pen.inject(pc) !== null) n++;
        clearShown();
        return n;
      });
    },
  };

  ps.pen.setPainter(painter);

  // a special brush is the pen with an effect: picking one sets the effect, picking the effect
  // in the options bar picks it here. Effects start off each time, so do they.
  const fxBrush = (fx) => Object.keys(BRUSHES).find((id) => BRUSHES[id].effect === fx) || 'pen';
  if (brush().effect) ps.settings.set('brush', 'pen');
  ps.on('settings', (k) => {
    if (k !== 'brush' && k !== '*') return;
    const want = brush().effect || 'off';
    if (ps.pen.settings.effect !== want) ps.pen.setEffect(want);
  });
  // only when the effect itself changed: 'pen' also fires while a brush is being picked
  let lastFx = ps.pen.settings.effect;
  ps.on('pen', () => {
    const fx = ps.pen.settings.effect;
    if (fx === lastFx) return;
    lastFx = fx;
    if ((brush().effect || 'off') !== fx && (brush().kind === 'line' || fx !== 'off')) ps.settings.set('brush', fxBrush(fx));
  });

  // wiped by hand: one undo brings it back; at a new turn it's gone for good
  const wipe = () => { const before = sketch; if (!before.length) return; sketch = []; showSketch(true); ps.emit('sketch', { before }); };
  ps.on('settings', (k) => { if (['sketchShown', 'sketchOpacity', 'sketchColour', 'sketchUnder', '*'].includes(k)) showSketch(true); });
  ps.on('flipnote', () => showSketch(true));
  ps.on('turn', () => { sketch = []; sketchLine = null; showSketch(true); ps.emit('sketch'); });

  // a stroke of any brush on a canvas of its own (the brush window's pad), w x h paper units
  const trial = {
    start(b, at, size, opts) {
      const s = newStroke(b, at, size, opts);
      for (const k of s.coats) dab(s, k, at, 0.5);
      return s;
    },
    to: (s, x, y) => paintTo(s, x, y, 0.5),
    pieces,
    // as it looks while painting
    show(s, ctx) {
      ctx.save();
      ctx.globalAlpha = s.op / 10;
      for (const k of s.coats) ctx.drawImage(tinted(s, k), 0, 0);
      ctx.restore();
    },
  };

  ps.brushes = {
    list: Object.keys(BRUSHES),
    isLine: (id) => (find(id) || BRUSHES.pen).kind === 'line',
    effectOf: (id) => (find(id) || BRUSHES.pen).effect || null,
    nameOf: (id) => (BRUSHES[id] ? ps.t('brush.' + id) : find(id) ? find(id).name : ps.t('brush.pen')),
    trial,
    groups: GROUPS.map((g) => ({ id: g, brushes: Object.keys(BRUSHES).filter((id) => BRUSHES[id].group === g) })),
    painting,
    preview,
    clearSketch: wipe,
    // the Sketch's lines, for Select and move (features/layers.js)
    sketchLines: () => sketch,
    setSketch: (lines) => { sketch = lines; showSketch(true); },
    drawSketch: (lines) => showSketch(true, lines),
    // polled by the layout; redraws only when the paper moved
    tick: () => showSketch(false),
    patchRects, patches, // for the tests
  };
})();
