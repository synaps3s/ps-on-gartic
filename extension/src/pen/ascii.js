// ASCII (the pen's 'ascii' effect, pen/engine.js): the line on a grid of character cells, a
// character in each cell it goes through, each drawn with Gartic's pen. Which character: the
// line's way (Lines), how hard you press or, with a mouse, how slowly you go (Shades, Letters,
// Yours), or both (Mixed).

(() => {
  const ps = window.PsOnGartic;

  // A stroke font of my own, every printable ASCII character, on a 6 x 9 grid: caps from y 0 to 7
  // (the baseline), small letters from 3, tails down to 9. Each glyph is its lines; a point with
  // ~ is round (Gartic's pen curves through the middle of each step, so a round point is only
  // pulled at), the others are corners and go twice, so the curve keeps them sharp. Most are one
  // line, going back over itself where it has to: each line is one piece for the server.
  const FONT = {
    '!': ['3,0 3,5', '3,7'],
    '"': ['2,0 2,2', '4,0 4,2'],
    '#': ['0,3 6,3 4,3 4,1 4,7 4,5 6,5 0,5 2,5 2,7 2,1'],
    '$': ['5,1 3,0~ 1,1~ 1,2.5~ 3,3.5~ 5,4.5~ 5,6~ 3,7~ 1,6', '3,0 3,8'],
    '%': ['0,7 6,0', '1,0 2,1~ 1,2~ 0,1~ 1,0', '5,5 6,6~ 5,7~ 4,6~ 5,5'],
    '&': ['6,7 1,2~ 1,0.5~ 3,0~ 4,1~ 3,2.5~ 0,5~ 0.5,7~ 3,7~ 5,5'],
    "'": ['3,0 3,2'],
    '(': ['4,0 2,1.5~ 1,4~ 2,6.5~ 4,8'],
    ')': ['2,0 4,1.5~ 5,4~ 4,6.5~ 2,8'],
    '*': ['3,2 3,6 3,4 1,2 5,6 3,4 5,2 1,6'],
    '+': ['1,4 5,4 3,4 3,2 3,6'],
    ',': ['3,6 3,7 2,8'],
    '-': ['1,4 5,4'],
    '.': ['3,7'],
    '/': ['0,8 6,0'],
    '0': ['3,0 5,1~ 5,6~ 3,7~ 1,6~ 1,1~ 3,0'],
    '1': ['1.5,1.5 3,0 3,7'],
    '2': ['1,1 3,0~ 5,1~ 5,3~ 0,7 6,7'],
    '3': ['1,1 3,0~ 5,1~ 5,2.5~ 2.5,3.5 5,4.5~ 5,6~ 3,7~ 1,6'],
    '4': ['4.5,7 4.5,0 0,5 6,5'],
    '5': ['5.5,0 1,0 1,3 3,3~ 5,4~ 5,6~ 3,7~ 1,6'],
    '6': ['5,0.5 2,1~ 1,4~ 1,6~ 3,7~ 5,6~ 5,4~ 3,3.5~ 1,4.5'],
    '7': ['0,0 6,0 2,7'],
    '8': ['3,3.5 1,2.5~ 1,1~ 3,0~ 5,1~ 5,2.5~ 3,3.5~ 1,4.5~ 1,6~ 3,7~ 5,6~ 5,4.5~ 3,3.5'],
    '9': ['5,3 3,4~ 1,3~ 1,1~ 3,0~ 5,1~ 5,4~ 4,6.5~ 1.5,7'],
    ':': ['3,3', '3,6.5'],
    ';': ['3,3', '3,6 3,7 2,8'],
    '<': ['5,1 0,4 5,7'],
    '=': ['1,3 5,3', '1,5 5,5'],
    '>': ['1,1 6,4 1,7'],
    '?': ['1,1 3,0~ 5,1~ 5,2.5~ 3,3.5 3,5', '3,7'],
    '@': ['4,2.5 2.5,2.5~ 2,4.5~ 3.5,5~ 4.5,4 4,2.5 4.5,5~ 6,4.5~ 6,1.5~ 3,0~ 0,1.5~ 0,5.5~ 2,7~ 5,7'],
    'A': ['0,7 3,0 6,7 5.14,5 0.86,5'],
    'B': ['0,3.5 4,3.5~ 6,2.5~ 6,1~ 4,0 0,0 0,7 4,7 6,6~ 6,4.5~ 4,3.5'],
    'C': ['6,1 3,0~ 0,1~ 0,6~ 3,7~ 6,6'],
    'D': ['0,0 0,7 3,7~ 6,6~ 6,1~ 3,0~ 0,0'],
    'E': ['6,0 0,0 0,3.5 4,3.5 0,3.5 0,7 6,7'],
    'F': ['6,0 0,0 0,3.5 4,3.5 0,3.5 0,7'],
    'G': ['6,1 3,0~ 0,1~ 0,6~ 3,7~ 6,6 6,4 3.5,4'],
    'H': ['0,0 0,7 0,3.5 6,3.5 6,0 6,7'],
    'I': ['1,0 5,0 3,0 3,7 1,7 5,7'],
    'J': ['2,0 6,0 5,0 5,5 5,6.5~ 3,7~ 1,6.5~ 0.5,5'],
    'K': ['0,0 0,7 0,4.5 6,0 2,3 6,7'],
    'L': ['0,0 0,7 6,7'],
    'M': ['0,7 0,0 3,4 6,0 6,7'],
    'N': ['0,7 0,0 6,7 6,0'],
    'O': ['3,0 6,1~ 6,6~ 3,7~ 0,6~ 0,1~ 3,0'],
    'P': ['0,7 0,0 4,0 6,1~ 6,3~ 4,4 0,4'],
    'Q': ['3,0 6,1~ 6,6~ 3,7~ 0,6~ 0,1~ 3,0', '4,5 6,8'],
    'R': ['0,7 0,0 4,0 6,1~ 6,3~ 4,4 0,4 3,4 6,7'],
    'S': ['6,1 3,0~ 0,1~ 0,3~ 3,3.5~ 6,4~ 6,6~ 3,7~ 0,6'],
    'T': ['0,0 6,0 3,0 3,7'],
    'U': ['0,0 0,4 0,6.5~ 3,7~ 6,6.5~ 6,4 6,0'],
    'V': ['0,0 3,7 6,0'],
    'W': ['0,0 1.5,7 3,2 4.5,7 6,0'],
    'X': ['0,0 6,7 3,3.5 6,0 0,7'],
    'Y': ['0,0 3,3.5 6,0 3,3.5 3,7'],
    'Z': ['0,0 6,0 0,7 6,7'],
    '[': ['4,0 2,0 2,8 4,8'],
    '\\': ['0,0 6,8'],
    ']': ['2,0 4,0 4,8 2,8'],
    '^': ['1,3 3,0 5,3'],
    '_': ['0,8 6,8'],
    '`': ['2,0 3.5,1.5'],
    'a': ['5,4 3,3~ 0.5,4~ 0.5,6~ 3,7~ 5,6 5,3 5,7'],
    'b': ['0.5,0 0.5,7 0.5,6 3,7~ 5.5,5~ 3,3~ 0.5,4'],
    'c': ['5,3.5 3,3~ 0.5,4~ 0.5,6~ 3,7~ 5,6.5'],
    'd': ['5.5,0 5.5,7 5.5,6 3,7~ 0.5,5~ 3,3~ 5.5,4'],
    'e': ['0.5,5 5.5,5 5.5,4~ 3,3~ 0.5,4~ 0.5,6~ 3,7~ 5,6.5'],
    'f': ['5,0.5 3.5,0~ 2,1~ 2,7 2,3 0.5,3 4.5,3'],
    'g': ['5,4 3,3~ 0.5,4~ 0.5,6~ 3,7~ 5,6 5,3 5,8~ 3,9~ 1,8.5'],
    'h': ['0.5,0 0.5,7 0.5,4.5 2.5,3~ 5,3.5~ 5,5 5,7'],
    'i': ['3,3 3,7', '3,1'],
    'j': ['4,3 4,8~ 3,9~ 1,8.5', '4,1'],
    'k': ['0.5,0 0.5,7 0.5,5 5,3 2.3,4.2 5,7'],
    'l': ['2,0 2,6 2.5,7~ 4,7'],
    'm': ['0,7 0,3 0,4.5 1.5,3~ 3,4~ 3,7 3,4.5 4.5,3~ 6,4~ 6,7'],
    'n': ['0.5,7 0.5,3 0.5,4.5 2.5,3~ 5,4~ 5,7'],
    'o': ['3,3 5.5,4~ 5.5,6~ 3,7~ 0.5,6~ 0.5,4~ 3,3'],
    'p': ['0.5,9 0.5,3 0.5,4 3,3~ 5.5,5~ 3,7~ 0.5,6'],
    'q': ['5.5,9 5.5,3 5.5,4 3,3~ 0.5,5~ 3,7~ 5.5,6'],
    'r': ['0.5,3 0.5,7 0.5,5 2.5,3~ 5,3.5'],
    's': ['5,3.5 3,3~ 0.5,3.5~ 0.5,4.5~ 3,5~ 5.5,5.5~ 5.5,6.5~ 3,7~ 0.5,6.5'],
    't': ['2,0.5 2,3 0,3 4.5,3 2,3 2,6~ 3,7~ 5,6.5'],
    'u': ['0.5,3 0.5,6~ 2.5,7~ 5,5.5 5,3 5,7'],
    'v': ['0,3 3,7 6,3'],
    'w': ['0,3 1.5,7 3,4 4.5,7 6,3'],
    'x': ['0.5,3 5.5,7 3,5 5.5,3 0.5,7'],
    'y': ['0.5,3 2.83,7 5.5,3 1.5,9'],
    'z': ['0.5,3 5.5,3 0.5,7 5.5,7'],
    '{': ['4,0 3,1~ 3,3~ 1,4 3,5~ 3,7~ 4,8'],
    '|': ['3,0 3,8'],
    '}': ['2,0 3,1~ 3,3~ 5,4 3,5~ 3,7~ 2,8'],
    '~': ['1,4.5 2,3.5~ 3,4~ 4,4.5~ 5,3.5'],
  };
  // parsed once: [[x, y, round]] per line
  const LINES = {};
  for (const [ch, list] of Object.entries(FONT)) {
    LINES[ch] = list.map((line) => line.split(' ').map((p) => { const r = p.endsWith('~'); const [x, y] = p.replace('~', '').split(',').map(Number); return [x, y, r]; }));
  }
  const has = (ch) => ch === ' ' || !!LINES[ch];

  const STYLES = ['lines', 'shades', 'mixed', 'letters', 'mine'];
  // light to full, as much ink as the one before or more
  const RAMP = { shades: '.:-=+*%#@', letters: 'ilcoeaNMW' };
  const MAX_MINE = 16;
  // what's typed, as this font can draw it: printable ASCII, a space for nothing
  const mine = (text) => [...String(text || '')].filter(has).join('').slice(0, MAX_MINE);

  // the line's way in a cell, on the screen (y down)
  function wayChar(dx, dy) {
    const a = ((Math.atan2(dy, dx) * 180) / Math.PI + 180) % 180;
    return a < 22.5 || a >= 157.5 ? '-' : a < 67.5 ? '\\' : a < 112.5 ? '|' : '/';
  }
  // the same cell gone through again: two ways cross
  function cross(a, b) {
    if (a === b || a === '+') return a;
    const pair = a + b;
    if (pair === '-|' || pair === '|-') return '+';
    if (pair === '/\\' || pair === '\\/') return 'X';
    return '*';
  }
  const angle = (u, v) => {
    const n = Math.hypot(...u) * Math.hypot(...v);
    return n ? (Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / n))) * 180) / Math.PI : 0;
  };

  // The cells a line goes through, first ones first. pts: [x, y, weight 0-1]; grid: { cw, ch, ox, oy }.
  // A cell only grazed at a corner is left out, or a slanted line gets steps of extra characters.
  function cells(pts, grid) {
    const { cw, ch, ox, oy } = grid;
    if (!pts.length) return [];
    const step = Math.min(cw, ch) / 5;
    const samples = [pts[0]];
    for (let k = 1; k < pts.length; k++) {
      const [ax, ay, aw] = pts[k - 1], [bx, by, bw] = pts[k];
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / step));
      for (let m = 1; m <= n; m++) samples.push([ax + ((bx - ax) * m) / n, ay + ((by - ay) * m) / n, aw + ((bw - aw) * m) / n]);
    }
    const at = ([x, y]) => [Math.floor((x - ox) / cw), Math.floor((y - oy) / ch)];
    // runs of samples in the same cell
    const visits = [];
    for (let k = 0; k < samples.length; k++) {
      const [i, j] = at(samples[k]);
      const last = visits[visits.length - 1];
      if (last && last.i === i && last.j === j) last.to = k;
      else visits.push({ i, j, from: k, to: k });
    }
    const dir = (k) => { const a = samples[Math.max(0, k - 1)], b = samples[Math.min(samples.length - 1, k + 1)]; return [b[0] - a[0], b[1] - a[1]]; };
    const out = new Map();
    visits.forEach((v, n) => {
      const len = (v.to - v.from) * step;
      if (len < Math.min(cw, ch) * 0.3 && n && n < visits.length - 1 && visits.length > 1) return;
      const a = samples[v.from], b = samples[v.to];
      let w = 0;
      for (let k = v.from; k <= v.to; k++) w = Math.max(w, samples[k][2]);
      const dIn = dir(v.from), dOut = dir(v.to);
      const turn = v.to > v.from && angle(dIn, dOut) > 60;
      const way = turn ? '+' : v.to > v.from ? wayChar(b[0] - a[0], b[1] - a[1]) : wayChar(...dIn);
      const key = v.i + ',' + v.j;
      const had = out.get(key);
      if (had) { had.w = Math.max(had.w, w); had.way = cross(had.way, way); } else out.set(key, { i: v.i, j: v.j, w, way, order: out.size });
    });
    return [...out.values()];
  }

  // the character for a cell
  function pick(cell, style, own) {
    const from = (ramp) => ramp[Math.min(ramp.length - 1, Math.floor(cell.w * ramp.length))];
    if (style === 'lines') return cell.way;
    if (style === 'mixed') return cell.w < 0.25 ? '.' : cell.w < 0.7 ? cell.way : cell.w < 0.9 ? '#' : '@';
    if (style === 'mine') { const r = mine(own); return r ? from(r) : ''; }
    return from(RAMP[style] || RAMP.shades);
  }

  // a glyph's lines in a cell, screen points; corners twice
  function glyph(ch, x0, y0, cw, chh) {
    const list = LINES[ch];
    if (!list) return [];
    const X = (x) => x0 + cw * (0.16 + (0.68 * x) / 6), Y = (y) => y0 + chh * (0.06 + (0.88 * y) / 9);
    return list.map((line) => {
      const out = [];
      line.forEach(([x, y, round], k) => {
        const p = [X(x), Y(y)];
        out.push(p);
        if (!round && k && k < line.length - 1) out.push([p[0], p[1]]);
      });
      return out;
    });
  }

  // grid and pen width for a size, in screen px (unit: px per paper unit)
  function grid(size, unit, ox, oy) {
    const tall = Math.max(16, size * 2);
    return { ch: tall * unit, cw: tall * 0.6 * unit, ox, oy, pen: Math.max(2, Math.round(tall / 9)) };
  }

  const style = () => (STYLES.includes(ps.settings.get('asciiStyle')) ? ps.settings.get('asciiStyle') : 'mixed');

  // what the line becomes: Gartic pen lines, in the order the cells were gone through
  function lines(pts, g, st = style(), own = ps.settings.get('asciiChars')) {
    return cells(pts, g).sort((a, b) => a.order - b.order)
      .flatMap((c) => glyph(pick(c, st, own), g.ox + c.i * g.cw, g.oy + c.j * g.ch, g.cw, g.ch));
  }

  // as Gartic draws a pen piece (gartic/render.js): straight to the middle of each step, curving
  // there; a single point is a dot as wide as the line
  function stroke(ctx, pts) {
    ctx.beginPath();
    if (pts.length === 1) { ctx.arc(pts[0][0], pts[0][1], ctx.lineWidth / 2, 0, Math.PI * 2); ctx.fillStyle = ctx.strokeStyle; ctx.fill(); return; }
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let k = 1; k < pts.length; k++) ctx.quadraticCurveTo(pts[k - 1][0], pts[k - 1][1], (pts[k - 1][0] + pts[k][0]) / 2, (pts[k - 1][1] + pts[k][1]) / 2);
    ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
    ctx.stroke();
  }
  function draw(ctx, list, width) {
    ctx.save();
    ctx.lineWidth = width;
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const l of list) stroke(ctx, l);
    ctx.restore();
  }

  ps.ascii = { STYLES, MAX_MINE, FONT, has, mine, style, cells, pick, glyph, grid, lines, draw };
})();
