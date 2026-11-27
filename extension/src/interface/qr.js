// QR encoder (byte mode, level M, versions 1-9), after Project Nayuki's qrcodegen.

(() => {
  const ps = window.PsOnGartic;

  const ECC = [10, 16, 26, 18, 24, 16, 18, 22, 22, 26];   // codewords per block, level M, v1-10
  const BLOCKS = [1, 1, 1, 2, 2, 4, 4, 4, 5, 5];          // blocks, level M, v1-10

  function rawModules(v) {
    let n = (16 * v + 128) * v + 64;
    if (v >= 2) { const a = Math.floor(v / 7) + 2; n -= (25 * a - 10) * a - 55; if (v >= 7) n -= 36; }
    return n;
  }
  const dataCodewords = (v) => Math.floor(rawModules(v) / 8) - ECC[v - 1] * BLOCKS[v - 1];

  // Reed-Solomon over GF(256)
  const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z; };
  function divisor(degree) {
    const r = new Array(degree).fill(0);
    r[degree - 1] = 1;
    let root = 1;
    for (let i = 0; i < degree; i++) {
      for (let j = 0; j < r.length; j++) { r[j] = mul(r[j], root); if (j + 1 < r.length) r[j] ^= r[j + 1]; }
      root = mul(root, 2);
    }
    return r;
  }
  function remainder(data, div) {
    const r = div.map(() => 0);
    for (const b of data) {
      const f = b ^ r.shift();
      r.push(0);
      div.forEach((c, i) => { r[i] ^= mul(c, f); });
    }
    return r;
  }

  function alignments(v, size) {
    if (v === 1) return [];
    const n = Math.floor(v / 7) + 2;
    const step = Math.floor((v * 8 + n * 3 + 5) / (n * 4 - 4)) * 2;
    const out = [6];
    for (let pos = size - 7; out.length < n; pos -= step) out.splice(1, 0, pos);
    return out;
  }

  function encode(text) {
    const bytes = [...new TextEncoder().encode(text)];
    let v = 1;
    while (v <= 9 && dataCodewords(v) < bytes.length + 2) v++;
    if (v > 9) throw new Error('Link too long for a QR code');

    // byte mode, length, data, padding
    const bits = [];
    const put = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    put(4, 4);
    put(bytes.length, 8);
    for (const b of bytes) put(b, 8);
    const cap = dataCodewords(v) * 8;
    put(0, Math.min(4, cap - bits.length));
    put(0, (8 - bits.length % 8) % 8);
    for (let pad = 0xec; bits.length < cap; pad ^= 0xec ^ 0x11) put(pad, 8);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));

    // blocks with their error correction, interleaved
    const nb = BLOCKS[v - 1], ecc = ECC[v - 1], raw = Math.floor(rawModules(v) / 8);
    const short = nb - raw % nb, shortLen = Math.floor(raw / nb);
    const div = divisor(ecc);
    const blocks = [];
    for (let i = 0, k = 0; i < nb; i++) {
      const dat = data.slice(k, k + shortLen - ecc + (i < short ? 0 : 1));
      k += dat.length;
      const e = remainder(dat, div);
      if (i < short) dat.push(0);
      blocks.push(dat.concat(e));
    }
    const words = [];
    for (let i = 0; i < blocks[0].length; i++) {
      blocks.forEach((b, j) => { if (i !== shortLen - ecc || j >= short) words.push(b[i]); });
    }

    // the grid
    const size = v * 4 + 17;
    const dark = Array.from({ length: size }, () => new Array(size).fill(false));
    const fixed = Array.from({ length: size }, () => new Array(size).fill(false));
    const set = (x, y, d) => { if (x >= 0 && y >= 0 && x < size && y < size) { dark[y][x] = d; fixed[y][x] = true; } };
    for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    const finder = (cx, cy) => {
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        set(cx + dx, cy + dy, d !== 2 && d !== 4);
      }
    };
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    const al = alignments(v, size);
    al.forEach((ax, i) => al.forEach((ay, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) return;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }));
    const MASK = 0;
    const format = () => {
      const d = (0 << 3) | MASK; // level M is 0
      let rem = d;
      for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      const b = ((d << 10) | rem) ^ 0x5412;
      const bit = (i) => ((b >>> i) & 1) !== 0;
      for (let i = 0; i <= 5; i++) set(8, i, bit(i));
      set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
      for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
      for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
      for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
      set(8, size - 8, true);
    };
    format();
    if (v >= 7) {
      let rem = v;
      for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
      const b = (v << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const d = ((b >>> i) & 1) !== 0, a = size - 11 + i % 3, c = Math.floor(i / 3);
        set(a, c, d); set(c, a, d);
      }
    }

    // the codewords, in a zigzag from the bottom right, masked
    let i = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
          if (fixed[y][x]) continue;
          let d = i < words.length * 8 ? ((words[i >>> 3] >>> (7 - (i & 7))) & 1) !== 0 : false;
          i++;
          if ((x + y) % 2 === 0) d = !d; // mask 0
          dark[y][x] = d;
        }
      }
    }
    return dark;
  }

  // SVG with the quiet zone
  function svg(text, px = 260) {
    const m = encode(text), n = m.length, q = 4;
    let path = '';
    m.forEach((row, y) => row.forEach((d, x) => { if (d) path += 'M' + (x + q) + ' ' + (y + q) + 'h1v1h-1z'; }));
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    el.setAttribute('viewBox', '0 0 ' + (n + 2 * q) + ' ' + (n + 2 * q));
    el.setAttribute('width', String(px));
    el.setAttribute('height', String(px));
    el.setAttribute('shape-rendering', 'crispEdges');
    el.innerHTML = '<rect width="100%" height="100%" fill="#fff"/><path fill="#000" d="' + path + '"/>';
    return el;
  }

  ps.qr = { encode, svg };
})();
