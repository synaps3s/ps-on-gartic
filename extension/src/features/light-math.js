// The Light's arithmetic, for features/light.js. The paper's pixels become zones of one colour; the
// zones touching two sides of the paper are the background (the sky, the grass, the white round a
// line drawing), the others, joined across their lines, are the objects. They stay as drawn: the light
// lays their shadows on the ground, a veil for the time of day and, at night, lit windows.
// Generators, so the work can go in slices while the turn's clock runs, or all at once at Done.

(() => {
  const ps = window.PsOnGartic;
  const W = 1516, H = 848, N = W * H;
  const TOLERANCE = 32; // per channel, as the bucket's
  const MIN_ZONE = 40;  // px: smaller ones are the soft edges of lines
  const LINK = 6;       // px of line that join two zones into one object
  const HUGE = 0.6;     // of the paper: background even inside a frame drawn near the edges
  const TOP = 1, RIGHT = 2, BOTTOM = 4, LEFT = 8;
  const sidesOf = (b) => (b & 1) + ((b >> 1) & 1) + ((b >> 2) & 1) + ((b >> 3) & 1);

  function* sceneSteps(px) {
    const zone = new Int32Array(N).fill(-2);
    const zones = [];
    const list = new Int32Array(N);
    for (let start = 0; start < N; start++) {
      if (start % (W * 8) === 0) yield;
      if (zone[start] !== -2) continue;
      const id = zones.length, s4 = start * 4;
      const r0 = px[s4], g0 = px[s4 + 1], b0 = px[s4 + 2];
      let head = 0, tail = 0, sides = 0;
      zone[start] = id;
      list[tail++] = start;
      while (head < tail) {
        const p = list[head++], x = p % W, y = (p - x) / W;
        if (x === 0) sides |= LEFT;
        if (x === W - 1) sides |= RIGHT;
        if (y === 0) sides |= TOP;
        if (y === H - 1) sides |= BOTTOM;
        for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, y > 0 ? p - W : -1, y < H - 1 ? p + W : -1]) {
          if (q < 0 || zone[q] !== -2) continue;
          const j = q * 4;
          if (Math.abs(px[j] - r0) > TOLERANCE || Math.abs(px[j + 1] - g0) > TOLERANCE || Math.abs(px[j + 2] - b0) > TOLERANCE) continue;
          zone[q] = id;
          list[tail++] = q;
        }
      }
      if (tail < MIN_ZONE) { for (let i = 0; i < tail; i++) zone[list[i]] = -1; continue; }
      const bg = sidesOf(sides) >= 2 || tail >= N * HUGE;
      zones.push({ area: tail, rgb: [r0, g0, b0], sides, bg, ground: bg && !!(sides & BOTTOM), sky: bg && !!(sides & TOP) });
      if (tail > 4000) yield;
    }

    // the objects: zones that aren't background, joined where they touch or across up to LINK px of line
    const parent = zones.map((_, i) => i);
    const find = (a) => { while (parent[a] !== a) a = parent[a] = parent[parent[a]]; return a; };
    const join = (a, b) => { a = find(a); b = find(b); if (a !== b) parent[Math.max(a, b)] = Math.min(a, b); };
    const solid = (z) => z >= 0 && !zones[z].bg;
    const owner = new Int32Array(N).fill(-1);
    const dist = new Uint8Array(N);
    let head = 0, tail = 0;
    for (let p = 0; p < N; p++) {
      if (p % (W * 16) === 0) yield;
      const z = zone[p];
      if (!solid(z)) continue;
      const x = p % W;
      if (x < W - 1 && solid(zone[p + 1])) join(z, zone[p + 1]);
      if (p + W < N && solid(zone[p + W])) join(z, zone[p + W]);
      if ((x > 0 && zone[p - 1] === -1) || (x < W - 1 && zone[p + 1] === -1) || (p >= W && zone[p - W] === -1) || (p + W < N && zone[p + W] === -1)) {
        owner[p] = z;
        list[tail++] = p;
      }
    }
    while (head < tail) {
      if (head % 50000 === 0) yield;
      const p = list[head++], x = p % W, o = owner[p], d = dist[p];
      for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p >= W ? p - W : -1, p + W < N ? p + W : -1]) {
        if (q < 0 || zone[q] !== -1) continue;
        if (owner[q] < 0) {
          if (d >= LINK) continue;
          owner[q] = o;
          dist[q] = d + 1;
          list[tail++] = q;
        } else join(owner[q], o);
      }
    }

    const index = new Map();
    const objects = [];
    const obj = new Int32Array(N).fill(-1);
    for (let p = 0; p < N; p++) {
      if (p % (W * 32) === 0) yield;
      const z = zone[p];
      const from = solid(z) ? z : z === -1 && owner[p] >= 0 ? owner[p] : -1;
      if (from < 0) continue;
      const root = find(from);
      let k = index.get(root);
      if (k === undefined) {
        k = objects.length;
        index.set(root, k);
        objects.push({ area: 0, box: [W, H, -1, -1], base: -1 });
      }
      obj[p] = k;
      const o = objects[k], x = p % W, y = (p - x) / W;
      o.area++;
      if (x < o.box[0]) o.box[0] = x;
      if (y < o.box[1]) o.box[1] = y;
      if (x > o.box[2]) o.box[2] = x;
      if (y > o.box[3]) o.box[3] = y;
    }
    for (const o of objects) o.base = o.box[3];
    return { zone, zones, obj, objects };
  }

  function run(gen) {
    let r;
    while (!(r = gen.next()).done);
    return r.value;
  }

  // ms of work, then a breath for the page
  function runSliced(gen, ms = 8) {
    return new Promise((resolve, reject) => {
      const step = () => {
        const t = performance.now();
        try {
          let r;
          while (!(r = gen.next()).done) if (performance.now() - t > ms) { setTimeout(step, 0); return; }
          resolve(r.value);
        } catch (e) { reject(e); }
      };
      step();
    });
  }

  // ----- the light on the scene -----

  const ALL = [0, 0, W, H];
  const HOURS = {
    day: { cast: ['#2E2A6B', 3], veils: [], sky: null, lamps: false },
    sunset: { cast: ['#5A1F6B', 4], veils: [['#FF6A3D', 3, ALL]], sky: ['#FF8A3D', 4], lamps: false },
    night: { cast: ['#050B2A', 4], veils: [['#0C1445', 6, ALL]], sky: null, lamps: true },
    fog: { cast: ['#4A5468', 2], veils: [['#EEF1F5', 3, ALL], ['#EEF1F5', 3, [0, H / 2, W, H / 2]]], sky: null, lamps: false },
  };
  const SQUASH = 0.35;      // how flat a shadow lies on the ground
  const STANDS = 0.25;      // of its height: a column whose bottom is this near the lowest stands on the ground
  const SOFT_EDGE = [8, 5]; // px: a soft shadow's light rim outside, its darker heart inside
  const HALOS = [44, 20];   // px round a lit window, at night
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // one direction for the whole paper, from its middle to the sun; high in the middle, low by the edges
  function sunOf([x, y]) {
    const dx = x - W / 2, dy = y - H / 2, d = Math.hypot(dx, dy);
    const t = clamp(d / Math.hypot(W / 2, H / 2), 0, 1);
    return { dir: d < 1e-6 ? [0, -1] : [dx / d, dy / d], el: ((85 - 67 * t) * Math.PI) / 180 };
  }

  // exact distance to the nearest pixel where edge(i) holds (Felzenszwalb and Huttenlocher), one
  // line of the grid after the other
  const FAR = 1e10;
  function distance(w, h, edge) {
    const d = new Float64Array(w * h);
    for (let i = 0; i < d.length; i++) d[i] = edge(i) ? 0 : FAR;
    const n = Math.max(w, h), f = new Float64Array(n), out = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
    const pass = (len) => {
      let k = 0;
      v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
      const cross = (q, r) => (f[q] + q * q - (f[r] + r * r)) / (2 * q - 2 * r);
      for (let q = 1; q < len; q++) {
        let s0 = cross(q, v[k]);
        while (s0 <= z[k]) s0 = cross(q, v[--k]);
        k++; v[k] = q; z[k] = s0; z[k + 1] = Infinity;
      }
      k = 0;
      for (let q = 0; q < len; q++) {
        while (z[k + 1] < q) k++;
        out[q] = (q - v[k]) * (q - v[k]) + f[v[k]];
      }
    };
    for (let x = 0; x < w; x++) {
      for (let y = 0; y < h; y++) f[y] = d[y * w + x];
      pass(h);
      for (let y = 0; y < h; y++) d[y * w + x] = out[y];
    }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) f[x] = d[y * w + x];
      pass(w);
      for (let x = 0; x < w; x++) d[y * w + x] = out[x];
    }
    for (let i = 0; i < d.length; i++) d[i] = Math.sqrt(d[i]);
    return d;
  }

  // the objects' shadows laid on the ground away from the sun, longer as it gets lower. Each column
  // of an object stands on its own foot (a bottom drawn by hand is never level), so the shadow starts
  // right under it; columns hanging in the air (eaves, arms, a tree's crown) stand where the nearest
  // ones do. Between two columns the strip their shadows span is filled whole: no gaps
  function castOn(scene, sun) {
    const { zone, zones, obj, objects } = scene;
    const mask = new Uint8Array(N);
    const { dir: [lx], el } = sunOf(sun);
    const len = clamp(1 / Math.tan(el), 0.2, 2.5), kx = -lx * len, ky = SQUASH * len;
    // the ground, and the soft edges of the lines on it
    const ground = (p) => obj[p] < 0 && (zone[p] < 0 || zones[zone[p]].ground);
    const put = (X, Y) => { if (X >= 0 && X < W && Y >= 0 && Y < H && ground(Y * W + X)) mask[Y * W + X] = 1; };
    objects.forEach((o, k) => {
      const [x0, y0, x1, base] = o.box;
      // cut by the bottom edge, it stands below the paper and so does its shadow
      if (sun[1] >= base || base >= H - 1) return;
      const n = x1 - x0 + 1, top = new Int32Array(n).fill(-1), low = new Int32Array(n).fill(-1);
      for (let y = y0; y <= base; y++) for (let x = x0; x <= x1; x++) if (obj[y * W + x] === k) { if (top[x - x0] < 0) top[x - x0] = y; low[x - x0] = y; }
      const near = Math.max(4, (base - y0) * STANDS);
      const feet = [];
      for (let i = 0; i < n; i++) if (low[i] >= 0 && low[i] >= base - near) feet.push(i);
      if (!feet.length) return;
      const foot = new Float64Array(n);
      let f = 0;
      for (let i = 0; i < n; i++) {
        while (f < feet.length - 1 && feet[f + 1] <= i) f++;
        const a = feet[f], b = feet[Math.min(f + 1, feet.length - 1)];
        foot[i] = i <= a || a === b ? low[a] : i >= b ? low[b] : low[a] + ((low[b] - low[a]) * (i - a)) / (b - a);
        if (low[i] > foot[i]) foot[i] = low[i];
      }
      // a column's shadow: from where its lowest pixel falls to where its highest one does
      const ends = (i) => {
        const F = foot[i], x = x0 + i, ha = F - low[i], hb = F - top[i];
        return [x + kx * ha, F + ky * ha, x + kx * hb, F + ky * hb];
      };
      for (let i = 0; i < n; i++) {
        if (top[i] < 0) continue;
        const A = ends(i);
        const B = i + 1 < n && top[i + 1] >= 0 ? ends(i + 1) : A;
        fill([[A[0], A[1]], [A[2], A[3]], [B[2], B[3]], [B[0], B[1]]], put);
      }
    });
    return mask;
  }

  // every pixel a convex shape touches, row by row (a pixel is the square round its point)
  function fill(poly, put) {
    let minY = Infinity, maxY = -Infinity;
    for (const [, y] of poly) { minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
    for (let Y = Math.round(minY); Y <= Math.round(maxY); Y++) {
      const lo = Math.max(minY, Y - 0.5), hi = Math.min(maxY, Y + 0.5);
      let a = Infinity, b = -Infinity;
      const take = (x) => { if (x < a) a = x; if (x > b) b = x; };
      for (let e = 0, j = poly.length - 1; e < poly.length; j = e++) {
        const [ax, ay] = poly[e], [bx, by] = poly[j];
        if (ay >= lo && ay <= hi) take(ax);
        for (const yy of [lo, hi]) if ((ay - yy) * (by - yy) < 0) take(ax + ((bx - ax) * (yy - ay)) / (by - ay));
      }
      for (let X = Math.ceil(a - 0.5); X <= Math.floor(b + 0.5); X++) put(X, Y);
    }
  }

  // soft: a light rim round the shadow, the shadow, a darker heart; on the ground only
  function* softCoats(scene, mask, [colour, op]) {
    const { zone, zones, obj } = scene;
    const ground = (p) => obj[p] < 0 && (zone[p] < 0 || zones[zone[p]].ground);
    const out = distance(W, H, (i) => mask[i] === 1);
    yield;
    const inn = distance(W, H, (i) => mask[i] !== 1);
    yield;
    const rim = new Uint8Array(N), heart = new Uint8Array(N);
    for (let p = 0; p < N; p++) {
      if (out[p] <= SOFT_EDGE[0] && ground(p)) rim[p] = 1;
      if (mask[p] && inn[p] > SOFT_EDGE[1]) heart[p] = 1;
    }
    return [
      { kind: 'cast', look: [colour, 1], mask: rim },
      { kind: 'cast', look: [colour, Math.max(1, op - 1)], mask },
      { kind: 'cast', look: [colour, 1], mask: heart },
    ];
  }

  const hexOf = (rgb) => '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
  function warm([r, g, b]) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    if (!d) return false;
    const hue = mx === r ? (((g - b) / d) % 6) * 60 : mx === g ? ((b - r) / d + 2) * 60 : ((r - g) / d + 4) * 60;
    const sat = d / (1 - Math.abs(2 * l - 1));
    // yellow lamps and windows; skin, sand and wheat (orange-ish or pale) stay dark
    const h = (hue + 360) % 360;
    return h >= 40 && h <= 65 && sat > 0.6 && l >= 0.45 && l <= 0.75;
  }

  // opts: { sun: [x, y], hour, soft, cast }. Parts bottom first: { kind, look, mask } or { kind, look, rect }
  function* shadeSteps(scene, { sun, hour = 'day', soft = false, cast = true }) {
    const hr = HOURS[hour] || HOURS.day;
    const { zone, zones, objects } = scene;
    const parts = [];
    if (objects.length && cast) {
      const mask = castOn(scene, sun);
      yield;
      if (soft) parts.push(...(yield* softCoats(scene, mask, hr.cast)));
      else parts.push({ kind: 'cast', look: hr.cast.slice(), mask });
    }
    for (const [c, op, rect] of hr.veils) parts.push({ kind: 'veil', look: [c, op], rect: rect.slice() });
    if (hr.sky) {
      const mask = new Uint8Array(N);
      for (let p = 0; p < N; p++) if (zone[p] >= 0 && zones[zone[p]].sky) mask[p] = 1;
      parts.push({ kind: 'sky', look: hr.sky.slice(), mask });
    }
    if (hr.lamps) {
      const lamps = zones.map((z) => !z.bg && warm(z.rgb));
      const on = new Uint8Array(N);
      let any = false;
      for (let p = 0; p < N; p++) if (zone[p] >= 0 && lamps[zone[p]]) { on[p] = 1; any = true; }
      if (any) {
        yield;
        const d = distance(W, H, (i) => on[i] === 1);
        yield;
        for (const r of HALOS) {
          const mask = new Uint8Array(N);
          for (let p = 0; p < N; p++) if (d[p] <= r) mask[p] = 1;
          parts.push({ kind: 'halo', look: ['#FFD75E', 2], mask });
        }
        // one pass for all the lit windows, each its own colour
        const masks = new Map();
        for (let p = 0; p < N; p++) {
          const z = zone[p];
          if (z < 0 || !lamps[z]) continue;
          if (!masks.has(z)) masks.set(z, new Uint8Array(N));
          masks.get(z)[p] = 1;
        }
        for (const [k, mask] of [...masks].sort((a, b) => a[0] - b[0])) parts.push({ kind: 'lamp', look: [hexOf(zones[k].rgb), 10], mask });
      }
    }
    return parts;
  }

  // patches smaller than least px out: too small to see, each would cost a piece
  function dropSmall(mask, least = MIN_ZONE) {
    const seen = new Uint8Array(N), list = new Int32Array(N);
    for (let s0 = 0; s0 < N; s0++) {
      if (!mask[s0] || seen[s0]) continue;
      let head = 0, tail = 0;
      seen[s0] = 1;
      list[tail++] = s0;
      while (head < tail) {
        const p = list[head++], x = p % W;
        for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p >= W ? p - W : -1, p + W < N ? p + W : -1]) {
          if (q < 0 || !mask[q] || seen[q]) continue;
          seen[q] = 1;
          list[tail++] = q;
        }
      }
      if (tail < least) for (let i = 0; i < tail; i++) mask[list[i]] = 0;
    }
    return mask;
  }

  function* piecesSteps(parts) {
    const out = [];
    for (const part of parts) {
      if (part.rect) { out.push([8, 0, part.look.slice(), ...part.rect, 0]); continue; }
      dropSmall(part.mask);
      yield;
      out.push(...ps.fill.pieces(part.mask, part.look.slice()));
      yield;
    }
    return out;
  }

  const shade = (scene, opts) => run(shadeSteps(scene, opts));
  const pieces = (parts) => run(piecesSteps(parts));

  ps.lightMath = { W, H, HOURS, sceneSteps, shadeSteps, piecesSteps, run, runSliced, sunOf, shade, pieces };
})();
