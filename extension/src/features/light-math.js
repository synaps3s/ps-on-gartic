// The Light's arithmetic, for features/light.js. The paper's pixels become zones of one colour; the
// zones touching two sides of the paper are the background (the sky, the grass, the white round a
// line drawing), the others, joined across their lines, are the objects that get volume.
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
    day: { shadow: ['#2E2A6B', 4], light: ['#FFF4C8', 4], cast: ['#2E2A6B', 3], veils: [], sky: null, lamps: false },
    sunset: { shadow: ['#5A1F6B', 4], light: ['#FFC46B', 5], cast: ['#5A1F6B', 4], veils: [['#FF6A3D', 3, ALL]], sky: ['#FF8A3D', 4], lamps: false },
    night: { shadow: ['#050B2A', 4], light: ['#B8C8FF', 3], cast: ['#050B2A', 4], veils: [['#0C1445', 6, ALL]], sky: null, lamps: true },
    fog: { shadow: ['#4A5468', 2], light: ['#FFFFFF', 2], cast: ['#4A5468', 2], veils: [['#EEF1F5', 3, ALL], ['#EEF1F5', 3, [0, H / 2, W, H / 2]]], sky: null, lamps: false },
  };
  const SHARP = [-0.22], SOFT = [-0.1, -0.25, -0.45];
  const HIGHLIGHT = 0.18;
  const SQUASH = 0.35;      // how flat a shadow lies on the ground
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

  // how much each pixel of the objects turns from the sun: 0 flat, below 0 away, above 0 towards it,
  // more so as the sun gets lower. A pillow over each object, at half the paper's size: high in the
  // middle, round to its outline
  function* facing(scene, sun) {
    const { obj, objects } = scene;
    const w = W >> 1, h = H >> 1;
    const half = new Int32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) half[y * w + x] = obj[(y * 2) * W + x * 2];
    yield;
    // the edge: outside, or next to another object
    const d = distance(w, h, (i) => {
      const o = half[i], x = i % w;
      return o < 0 || (x > 0 && half[i - 1] !== o) || (x < w - 1 && half[i + 1] !== o) || (i >= w && half[i - w] !== o) || (i + w < half.length && half[i + w] !== o);
    });
    yield;
    const most = new Float32Array(objects.length);
    for (let i = 0; i < d.length; i++) if (half[i] >= 0 && d[i] > most[half[i]]) most[half[i]] = d[i];
    const hgt = new Float32Array(w * h);
    for (let i = 0; i < d.length; i++) {
      if (half[i] < 0) continue;
      const R = clamp(most[half[i]] * 0.5, 4, 40), k = 1 - Math.min(d[i], R) / R;
      hgt[i] = R * Math.sqrt(1 - k * k);
    }
    // a light blur inside each object, twice: the slopes stay smooth along diagonals and rough outlines
    const soft = new Float32Array(w * h);
    for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, o = half[i];
      if (o < 0) continue;
      let sum = 0, n = 0;
      for (let ay = -1; ay <= 1; ay++) for (let ax = -1; ax <= 1; ax++) {
        const qx = x + ax, qy = y + ay;
        if (qx < 0 || qy < 0 || qx >= w || qy >= h) { n++; continue; }
        const j = qy * w + qx;
        if (half[j] === o) sum += hgt[j];
        n++;
      }
      soft[i] = sum / n;
    }
    hgt.set(soft);
    }
    const { dir: [lx, ly], el } = sunOf(sun);
    const low = Math.cos(el);
    const f = new Float32Array(w * h).fill(NaN);
    const at = (i, j) => (half[j] === half[i] ? hgt[j] : 0);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (half[i] < 0) continue;
      const hx = (at(i, i + 1) - at(i, i - 1)) / 2, hy = (at(i, i + w) - at(i, i - w)) / 2;
      const n = Math.hypot(hx, hy, 1);
      f[i] = ((-hx * lx - hy * ly) / n) * low;
    }
    yield;
    // back to the paper's size, the outline's pixels taking their nearest neighbour inside
    const full = new Float32Array(N).fill(NaN);
    for (let p = 0; p < N; p++) {
      if (p % (W * 64) === 0) yield;
      if (obj[p] < 0) continue;
      const x = p % W, y = (p - x) / W, o = obj[p];
      const hx = Math.min(w - 1, x >> 1), hy = Math.min(h - 1, y >> 1);
      // between the half-size pixels around it, the ones of its own object
      let v = 0, wt = 0;
      const ux = x / 2 - hx, uy = y / 2 - hy;
      for (const [ax, ay, k] of [[0, 0, (1 - ux) * (1 - uy)], [1, 0, ux * (1 - uy)], [0, 1, (1 - ux) * uy], [1, 1, ux * uy]]) {
        if (!k || hx + ax >= w || hy + ay >= h) continue;
        const j = (hy + ay) * w + hx + ax, q = f[j];
        if (Number.isNaN(q) || half[j] !== o) continue;
        v += q * k;
        wt += k;
      }
      v = wt ? v / wt : NaN;
      if (Number.isNaN(v)) {
        for (const [ax, ay] of [[1, 0], [0, 1], [1, 1], [-1, 0], [0, -1], [-1, -1], [1, -1], [-1, 1]]) {
          const qx = hx + ax, qy = hy + ay;
          if (qx < 0 || qy < 0 || qx >= w || qy >= h) continue;
          const q = f[qy * w + qx];
          if (!Number.isNaN(q) && half[qy * w + qx] === o) { v = q; break; }
        }
      }
      full[p] = v;
    }
    return full;
  }

  // the objects' shadows laid on the ground away from the sun, longer as it gets lower
  function castOn(scene, sun) {
    const { zone, zones, obj, objects } = scene;
    const mask = new Uint8Array(N);
    const { dir: [lx], el } = sunOf(sun);
    const len = clamp(1 / Math.tan(el), 0.2, 2.5), kx = -lx * len, ky = SQUASH * len;
    const ground = (p) => obj[p] < 0 && zone[p] >= 0 && zones[zone[p]].ground;
    objects.forEach((o, k) => {
      const base = o.base;
      if (sun[1] >= base) return;
      const tall = base - o.box[1];
      for (let Y = base + 1; Y < H && Y <= base + ky * tall; Y++) {
        const up = (Y - base) / ky, y = Math.round(base - up);
        if (y < o.box[1]) break;
        const from = Math.max(0, Math.floor(o.box[0] + kx * up)), to = Math.min(W - 1, Math.ceil(o.box[2] + kx * up));
        for (let X = from; X <= to; X++) {
          const x = Math.round(X - kx * up);
          if (x < 0 || x >= W || obj[y * W + x] !== k) continue;
          const P = Y * W + X;
          if (ground(P)) mask[P] = 1;
        }
      }
    });
    return mask;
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
    const { zone, zones, obj, objects } = scene;
    const parts = [];
    if (objects.length) {
      const f = yield* facing(scene, sun);
      const bands = soft ? SOFT : SHARP;
      for (const cut of bands) {
        const mask = new Uint8Array(N);
        for (let p = 0; p < N; p++) if (f[p] < cut) mask[p] = 1;
        parts.push({ kind: 'shadow', look: [hr.shadow[0], soft ? 2 : hr.shadow[1]], mask });
        yield;
      }
      const lit = new Uint8Array(N);
      for (let p = 0; p < N; p++) if (f[p] > HIGHLIGHT && zone[p] >= 0 && obj[p] >= 0) lit[p] = 1;
      parts.push({ kind: 'light', look: hr.light.slice(), mask: lit });
      yield;
      if (cast) parts.push({ kind: 'cast', look: hr.cast.slice(), mask: castOn(scene, sun) });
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
