// Flip note sums: a frame to buckets, the lines that hold it, the card, and the whole sequence
// with its timing. Gartic's replay (gartic/render.js player) gives each bucket 100 units and shows
// it as soon as the piece before is done, so a frame is a white sheet, its buckets, then invisible
// pen lines that keep it on screen: every frame the same length, the sheet and buckets a tenth of
// it at most.
// Unless that's more than goes in time: then shorter frames, and a busy one longer, drawn in.

(() => {
  const ps = window.PsOnGartic;
  const W = 1516, H = 848;
  const CARD_TEXT = 'Play it at 0.1 speed';
  const HOLD_MOST = 1000, HOLD_SHARE = 0.1, MIN_PX = 30, DUST = 6;
  // pieces: about 25 s at 12 every 2.6 s (gartic/socket.js), in the 37 s Masterpiece leaves
  const SEND_MOST = 115;
  const CELL = 8, WHITE = 0xffffff;
  const STEPS = [[2, 0], [0, 2], [-2, 0], [0, -2]];

  const page = () => [6, 0, ['#ffffff', 4, 10], -4, -4, W + 4, H + 4];
  const hex = (c) => '#' + c.toString(16).padStart(6, '0');
  const rgbAt = (px, i) => (px[i * 4] << 16) | (px[i * 4 + 1] << 8) | px[i * 4 + 2];
  const area = (p) => { let n = 0; for (let i = 3; i < p.length; i += 5) n += p[i + 2] * p[i + 3]; return n; };

  function paint(pieces) {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#fff';
    x.fillRect(0, 0, W, H);
    ps.render.draw(x, pieces);
    return x.getImageData(0, 0, W, H).data;
  }

  // every pixel goes to the nearest colour found in MIN_PX pixels or more; a bucket for each patch
  function frame(pieces) {
    const src = paint(pieces), n = W * H, rgb = new Int32Array(n), count = new Map();
    for (let i = 0; i < n; i++) { const c = rgb[i] = rgbAt(src, i); count.set(c, (count.get(c) || 0) + 1); }
    const palette = [...count].filter(([c, k]) => k >= MIN_PX || c === WHITE).map(([c]) => c);
    if (!palette.includes(WHITE)) palette.push(WHITE);
    const near = new Map(palette.map((c) => [c, c]));
    for (let i = 0; i < n; i++) {
      const c = rgb[i];
      let got = near.get(c);
      if (got === undefined) {
        let best = Infinity;
        for (const p of palette) {
          const d = ((c >> 16) - (p >> 16)) ** 2 + (((c >> 8) & 255) - ((p >> 8) & 255)) ** 2 + ((c & 255) - (p & 255)) ** 2;
          if (d < best) { best = d; got = p; }
        }
        near.set(c, got);
      }
      rgb[i] = got;
    }
    const mask = new Uint8Array(n), buckets = [];
    for (const c of palette) {
      if (c === WHITE) continue;
      for (let i = 0; i < n; i++) mask[i] = rgb[i] === c ? 1 : 0;
      for (const p of ps.fill.pieces(mask, [hex(c), 10])) if (area(p) >= DUST) buckets.push(p);
    }
    return { buckets, px: paint(buckets) };
  }

  // a cell of one colour, white first; with none, the one with the fewest colours in its most common
  function cell(px) {
    let solid = null, best = null;
    for (let y0 = 0; y0 + CELL <= H; y0 += CELL) for (let x0 = 0; x0 + CELL <= W; x0 += CELL) {
      const first = rgbAt(px, y0 * W + x0);
      let same = true;
      for (let y = y0; y < y0 + CELL && same; y++) for (let x = x0; x < x0 + CELL; x++) if (rgbAt(px, y * W + x) !== first) { same = false; break; }
      if (same) {
        if (first === WHITE) return { x0, y0, c: first };
        solid = solid || { x0, y0, c: first };
      } else if (!solid) {
        const seen = new Map();
        for (let y = y0; y < y0 + CELL; y++) for (let x = x0; x < x0 + CELL; x++) { const c = rgbAt(px, y * W + x); seen.set(c, (seen.get(c) || 0) + 1); }
        if (!best || seen.size < best.k) best = { x0, y0, k: seen.size, c: [...seen].sort((a, b) => b[1] - a[1])[0][0] };
      }
    }
    return solid || best;
  }

  // pen lines going round a 2-unit square inside the cell, in its colour: a point is a unit
  // at: the cell, when it was found already
  function holds(px, units, at = null) {
    units = Math.max(0, Math.round(units));
    if (!units) return [];
    at = at || cell(px);
    const n = Math.ceil(units / HOLD_MOST), out = [];
    for (let k = 0; k < n; k++) {
      const points = Math.floor(units / n) + (k < units % n ? 1 : 0);
      const p = [1, 0, [hex(at.c), 4, 10], at.x0 + 3, at.y0 + 3];
      for (let i = 1; i < points; i++) p.push(...STEPS[(i - 1) % 4]);
      out.push(p);
    }
    return out;
  }

  let words = null;
  function card() {
    if (!words) {
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const x = c.getContext('2d', { willReadFrequently: true });
      const font = (size) => '700 ' + size + 'px system-ui, -apple-system, "Segoe UI", Arial, sans-serif';
      x.textAlign = 'center';
      let size = 120;
      x.font = font(size);
      while (size > 28 && x.measureText(CARD_TEXT).width > W * 0.84) { size -= 4; x.font = font(size); }
      const m = x.measureText(CARD_TEXT);
      const base = Math.round(H / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
      x.fillStyle = '#000';
      x.fillText(CARD_TEXT, W / 2, base);
      // under the words and 3 units into them: the letters become one patch, one bucket
      x.fillRect(Math.round(W / 2 - m.actualBoundingBoxLeft), base - 3, Math.round(m.actualBoundingBoxLeft + m.actualBoundingBoxRight), 12);
      const a = x.getImageData(0, 0, W, H).data, mask = new Uint8Array(W * H);
      for (let i = 0; i < mask.length; i++) mask[i] = a[i * 4 + 3] >= 128 ? 1 : 0;
      words = ps.fill.pieces(mask, ['#000000', 10]).filter((p) => area(p) >= DUST);
    }
    return [page(), ...JSON.parse(JSON.stringify(words))];
  }

  // before, after: units of what goes out in the same drawing ahead of the frames and behind the card;
  // room: pieces that go in time
  function build(frames, { before = 0, after = 0, room = SEND_MOST } = {}) {
    const most = Math.max(0, ...frames.map((f) => f.buckets.length));
    if (!most) return { pieces: [], frameUnits: 0, total: before + after, frameS: 0, empty: true };
    const end = card();
    const own = (f) => 100 * (1 + f.buckets.length);
    const holding = (u) => frames.reduce((n, f) => n + Math.ceil(Math.max(0, u - own(f)) / HOLD_MOST), 0);
    const fixed = frames.reduce((n, f) => n + 1 + f.buckets.length, end.length);
    let frameUnits = Math.round((100 * (1 + most)) / HOLD_SHARE);
    // the longest frames whose holds still go in time
    if (fixed + holding(frameUnits) > room) {
      let lo = 0, hi = frameUnits;
      while (lo < hi) { const mid = Math.ceil((lo + hi) / 2); if (fixed + holding(mid) <= room) lo = mid; else hi = mid - 1; }
      frameUnits = lo;
    }
    const pieces = [];
    for (const f of frames) pieces.push(page(), ...f.buckets, ...holds(f.px, frameUnits - own(f), f.spot));
    pieces.push(...end);
    const total = before + frames.reduce((n, f) => n + Math.max(frameUnits, own(f)), 0) + end.reduce((n, p) => n + ps.render.units(p), 0) + after;
    return { pieces, frameUnits, total, frameS: (1200 / 0.1) * (frameUnits / total) / 1000, empty: false };
  }

  const isSheet = (p) => p[0] === 6 && Array.isArray(p[2]) && String(p[2][0]).toLowerCase() === '#ffffff' && p[2][2] === 10
    && Math.min(p[3], p[5]) <= 0 && Math.min(p[4], p[6]) <= 0 && Math.max(p[3], p[5]) >= W && Math.max(p[4], p[6]) >= H;
  // a line going round a 2-unit square, as holds() makes them
  const isHold = (p) => p[0] === 1 && Array.isArray(p[2]) && p[2][1] === 4 && p.length >= 9 && p[5] === 2 && p[6] === 0 && p[7] === 0 && p[8] === 2;
  const isBlackFill = (p) => p[0] === 8 && Array.isArray(p[2]) && String(p[2][0]).toLowerCase() === '#000000';
  // a white sheet a frame (the intro of the signature has one), and the lines that hold them, or
  // with no room for those, the card: a sheet with black buckets on it
  function isFlipnote(pieces) {
    const list = pieces || [];
    if (list.filter(isSheet).length < 2) return false;
    return list.some(isHold) || list.some((p, i) => i > 0 && isSheet(list[i - 1]) && isBlackFill(p));
  }

  ps.flipnoteMath = { W, H, CARD_TEXT, HOLD_MOST, HOLD_SHARE, MIN_PX, DUST, SEND_MOST, page, isSheet, frame, cell, holds, card, build, isFlipnote };
})();
