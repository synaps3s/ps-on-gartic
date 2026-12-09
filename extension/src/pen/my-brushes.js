// Your brushes: up to 5, each a few settings and maybe a tile of your own, kept in the settings
// and shared as a code. pen/brushes.js paints them like the others.

(() => {
  const ps = window.PsOnGartic;
  const s = ps.settings;
  const MAX = 5;
  const CODE = 'PSOG-BRUSH:';
  const TIPS = ['round', 'flat', 'bristle', 'rake'];
  const EDGES = ['hard', 'soft', 'air'];
  const TEXTURES = ['none', 'hatch', 'cross', 'dots', 'lines', 'mesh', 'tone', 'own'];
  const N = 16;

  // tiles: 16 x 16, 1 = colour, row by row; kept as 64 hex digits
  const tileOf = (hex) => {
    const out = new Uint8Array(N * N);
    for (let i = 0; i < 64; i++) { const v = parseInt(hex[i], 16) || 0; for (let b = 0; b < 4; b++) out[i * 4 + b] = (v >> (3 - b)) & 1; }
    return out;
  };
  const hexOf = (bits) => {
    let out = '';
    for (let i = 0; i < 64; i++) out += ((bits[i * 4] << 3) | (bits[i * 4 + 1] << 2) | (bits[i * 4 + 2] << 1) | bits[i * 4 + 3]).toString(16);
    return out;
  };
  const tileFrom = (keep) => { const b = new Uint8Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) b[y * N + x] = keep(x, y) ? 1 : 0; return hexOf(b); };
  const TILES = {
    grid: tileFrom((x, y) => x % 8 < 2 || y % 8 < 2),
    holes: tileFrom((x, y) => (x % 8 - 3.5) ** 2 + (y % 8 - 3.5) ** 2 > 6),
  };

  const DEFAULT = { tip: 'round', size: 1.6, edge: 'hard', strength: 10, grain: 0, texture: 'none', tile: TILES.grid, cell: 2, outline: false };
  // starting points, named after the brushes they come close to
  const FROM = {
    marker: { size: 1.6, strength: 5 },
    soft: { size: 2.2, edge: 'soft', strength: 9 },
    air: { size: 4, edge: 'air', strength: 9 },
    ink: { tip: 'flat', size: 2.2 },
    bristle: { tip: 'bristle', size: 1.8 },
    speed: { tip: 'rake', size: 2.4 },
    chalk: { size: 1.4, strength: 9, grain: 0.3 },
    mesh: { size: 2.6, texture: 'mesh' },
    dots: { size: 2.6, texture: 'dots' },
  };

  const num = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d);
  // a brush as this version can use it, whatever it was given
  function clean(b) {
    const o = b && typeof b === 'object' ? b : {};
    return {
      id: typeof o.id === 'string' && o.id.startsWith('my:') ? o.id : 'my:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      name: String(o.name || ps.t('mine.newName')).trim().slice(0, 30) || ps.t('mine.newName'),
      tip: TIPS.includes(o.tip) ? o.tip : DEFAULT.tip,
      size: Math.round(num(o.size, 0.5, 4, DEFAULT.size) * 10) / 10,
      edge: EDGES.includes(o.edge) ? o.edge : DEFAULT.edge,
      strength: Math.round(num(o.strength, 1, 10, DEFAULT.strength)),
      grain: Math.round(num(o.grain, 0, 0.4, 0) * 20) / 20,
      texture: TEXTURES.includes(o.texture) ? o.texture : 'none',
      tile: typeof o.tile === 'string' && /^[0-9a-f]{64}$/.test(o.tile) ? o.tile : DEFAULT.tile,
      cell: Math.round(num(o.cell, 1, 4, DEFAULT.cell)),
      outline: !!o.outline,
    };
  }

  // How the tile comes out in a stroke: each patch of squares touching side by side (round the
  // tile's edges too) is one piece. One that goes on both ways is a lattice, a single piece; one
  // way, a stripe; neither, a shape of its own in every tile. apart: the squares of pieces apart.
  function analyse(hex, outline) {
    const bits = tileOf(hex);
    const filled = bits.reduce((a, b) => a + b, 0);
    if (!filled) return { kind: 'empty', apart: [] };
    if (filled === N * N) return { kind: 'full', apart: [] };
    const at = new Array(N * N).fill(null);
    let islands = false, stripes = false;
    const apart = [];
    for (let start = 0; start < N * N; start++) {
      if (!bits[start] || at[start]) continue;
      at[start] = [start % N, (start / N) | 0];
      const queue = [start], cells = [start], ways = [];
      while (queue.length) {
        const c = queue.pop();
        const [x, y] = at[c];
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy, n = (((ny % N) + N) % N) * N + (((nx % N) + N) % N);
          if (!bits[n]) continue;
          if (!at[n]) { at[n] = [nx, ny]; queue.push(n); cells.push(n); continue; }
          const w = [nx - at[n][0], ny - at[n][1]];
          if (w[0] || w[1]) ways.push(w);
        }
      }
      if (ways.some((a) => ways.some((b) => a[0] * b[1] - a[1] * b[0] !== 0))) continue;
      // a stripe reaches the stroke's edge: the outline holds it
      if (ways.length) { stripes = true; if (!outline) apart.push(...cells); } else { islands = true; apart.push(...cells); }
    }
    return { kind: islands ? 'apart' : stripes && !outline ? 'stripes' : 'joined', apart };
  }

  // as this version reads them, whatever was saved
  const own = () => (s.get('customBrushes') || []).map(clean);
  const byId = (id) => own().find((b) => b.id === id) || null;

  // one coat, as pen/brushes.js reads it
  const built = new Map();
  function build(b) {
    const key = JSON.stringify(b);
    if (built.has(key)) return built.get(key);
    const k = b.strength;
    const c = { size: b.size, hard: 0.9, flow: 1, spacing: 0.08 };
    if (b.tip === 'flat') Object.assign(c, { tip: 'flat', ratio: 0.22, angle: -45, hard: 1, spacing: 0.04 });
    if (b.tip === 'bristle') Object.assign(c, { tip: 'bristle', bristles: 7, hard: 1, spacing: 0.05 });
    if (b.tip === 'rake') Object.assign(c, { tip: 'rake', bristles: 5, thin: 0.07, hard: 1, spacing: 0.05 });
    const edge = b.tip === 'round' ? b.edge : 'hard';
    if (edge === 'soft') Object.assign(c, { hard: 0.15, flow: 0.35, spacing: 0.12, bands: [[0.06, Math.max(1, Math.round(k * 0.3))], [0.35, Math.max(1, Math.round(k * 0.45))], [0.72, k]] });
    else if (edge === 'air') Object.assign(c, { hard: 0, flow: 0.08, levels: [0.08, 0.18, 0.3, 0.44, 0.6, 0.76, 0.9].map((v) => (v * k) / 10) });
    else c.bands = [[0.5, k]];
    if (b.grain) Object.assign(c, { grain: b.grain, grainSize: [2, 2] });
    if (b.texture !== 'none') {
      c.pattern = b.texture;
      if (b.outline) c.edge = true;
      if (b.texture === 'own') Object.assign(c, { tile: tileOf(b.tile), cell: b.cell });
      // a lattice is one piece and the crumbs the stroke's edge cuts off it: those are left out,
      // as by the ready-made lattice brushes
      const whole = b.texture === 'own' ? analyse(b.tile, b.outline).kind === 'joined' : ['hatch', 'mesh', 'tone'].includes(b.texture) || b.outline;
      if (whole && !b.grain) c.most = 2;
    }
    const out = { group: 'mine', name: b.name, coats: [c] };
    if (built.size > 40) built.clear();
    built.set(key, out);
    return out;
  }

  function save(b) {
    const next = clean(b);
    const list = own().slice();
    const i = list.findIndex((x) => x.id === next.id);
    if (i >= 0) list[i] = next;
    else if (list.length < MAX) list.push(next);
    else return null;
    s.set('customBrushes', list);
    return next;
  }
  function remove(id) {
    s.set('customBrushes', own().filter((b) => b.id !== id));
    if (s.get('brush') === id) s.set('brush', 'pen');
  }
  const fresh = (from) => clean({ ...DEFAULT, ...(FROM[from] || {}), id: null, name: from && FROM[from] ? ps.t('mine.copyOf', { name: ps.t('brush.' + from) }) : ps.t('mine.newName') });

  const code = (b) => {
    const { id, ...rest } = clean(b);
    return CODE + btoa(unescape(encodeURIComponent(JSON.stringify(rest))));
  };
  // the brush in a code, not kept yet; null if it isn't one
  function fromCode(text) {
    const t = String(text || '').trim();
    if (!t.startsWith(CODE)) return null;
    try {
      const d = JSON.parse(decodeURIComponent(escape(atob(t.slice(CODE.length)))));
      return d && typeof d === 'object' ? clean({ ...d, id: null }) : null;
    } catch (_) { return null; }
  }

  // one picked that's gone (deleted in another tab, or settings from elsewhere)
  const check = () => { const id = s.get('brush'); if (typeof id === 'string' && id.startsWith('my:') && !byId(id)) s.set('brush', 'pen'); };
  check();
  ps.on('settings', (k) => { if (k === 'customBrushes' || k === '*') check(); });

  ps.myBrushes = {
    MAX, TIPS, EDGES, TEXTURES, FROM: Object.keys(FROM), TILES, N,
    own, byId, save, remove, fresh, clean, code, fromCode, analyse, tileOf, hexOf, build,
    brush: (id) => { const b = byId(id); return b ? build(b) : null; },
    // a draft as it would paint
    draft: (b) => build(clean(b)),
  };
})();
