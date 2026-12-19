// The ASCII brush (pen/ascii.js, the pen's 'ascii' effect): characters on a grid instead of the line,
// each one Gartic pen lines, chosen by the line's way, how hard you press or how slowly you go

const lib = require('../lib');
const open = (o = {}) => lib.open({ height: 1000, ...o });

const paper = (g) => g.ps(() => { const r = document.querySelector('.draw .core').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
async function idle(g) {
  for (let i = 0; i < 120 && (await g.ps(() => PsOnGartic.pen.busy())); i++) await g.page.waitForTimeout(100);
  await g.page.waitForTimeout(300);
}
async function drag(g, from, to, { steps = 16, wait = 0 } = {}) {
  const p = await paper(g);
  await g.page.mouse.move(p.x + from[0], p.y + from[1]);
  await g.page.mouse.down();
  for (let i = 1; i <= steps; i++) {
    await g.page.mouse.move(p.x + from[0] + (to[0] - from[0]) * i / steps, p.y + from[1] + (to[1] - from[1]) * i / steps);
    if (wait) await g.page.waitForTimeout(wait);
  }
  await g.page.mouse.up();
}
// a tablet pen through Chrome's own input
async function penStroke(g, from, to, forces) {
  const p = await paper(g);
  const cdp = await g.page.context().newCDPSession(g.page);
  const n = forces.length;
  const at = (i) => [p.x + from[0] + (to[0] - from[0]) * i / (n - 1), p.y + from[1] + (to[1] - from[1]) * i / (n - 1)];
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: at(0)[0], y: at(0)[1], pointerType: 'pen' });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: at(0)[0], y: at(0)[1], button: 'left', buttons: 1, clickCount: 1, force: forces[0], pointerType: 'pen' });
  for (let i = 1; i < n; i++) {
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: at(i)[0], y: at(i)[1], button: 'left', buttons: 1, force: forces[i], pointerType: 'pen' });
    await g.page.waitForTimeout(16);
  }
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: at(n - 1)[0], y: at(n - 1)[1], button: 'left', buttons: 0, clickCount: 1, pointerType: 'pen' });
}
const SETTINGS = (more = {}) => ({ storage: { 'ps-on-gartic:settings': JSON.stringify({ ends: 'off', smoothing: 'off', ...more }) } });

module.exports = {
  'the grid: the line\'s way, + where two cross, the weight picks along the ramp, only what the font draws': async (t) => {
    const g = t.page(await open());
    const r = await g.ps(() => {
      const A = PsOnGartic.ascii, grid = { cw: 12, ch: 20, ox: 0, oy: 0 };
      const chars = (pts, style = 'lines', own = '') => A.cells(pts, grid).sort((a, b) => a.order - b.order).map((c) => A.pick(c, style, own)).join('');
      const w = (pts, k = 0.5) => pts.map(([x, y]) => [x, y, k]);
      return {
        across: chars(w([[2, 10], [118, 10]])),
        down: chars(w([[6, 2], [6, 196]])),
        slash: chars(w([[2, 198], [118, 2]])),
        back: chars(w([[2, 2], [118, 198]])),
        cross: A.cells(w([[2, 50], [118, 50], [118, 5], [54, 5], [54, 110]]), grid).find((c) => c.i === 4 && c.j === 2),
        light: chars(w([[2, 10], [118, 10]], 0.02), 'shades'),
        full: chars(w([[2, 10], [118, 10]], 1), 'shades'),
        mixed: [0.1, 0.5, 0.8, 1].map((k) => chars(w([[2, 10], [30, 10]], k), 'mixed')[0]),
        mine: chars(w([[2, 10], [118, 10]], 1), 'mine', 'ab'),
        typed: A.mine('aé b c'),
        corner: A.glyph('L', 0, 0, 6, 9).map((l) => l.length),
        dot: A.glyph('.', 0, 0, 6, 9).map((l) => l.length),
        font: Object.keys(A.FONT).length,
      };
    });
    t.eq(r.across, '----------', 'across: -');
    t.eq(r.down, '||||||||||', 'down: |');
    t.ok(/^\/{8,}$/.test(r.slash), 'up and right: / (' + r.slash + ')');
    t.ok(/^\\{8,}$/.test(r.back), 'down and right: \\ (' + r.back + ')');
    t.eq(r.cross && r.cross.way, '+', 'where the line comes back across itself: +');
    t.eq([r.light[0], r.full[0]], ['.', '@'], 'Shades: . pressed lightly, @ hard');
    t.eq(r.mixed, ['.', '-', '#', '@'], 'Mixed: a dot, the way, then # and @');
    t.eq(r.mine, 'bbbbbbbbbb', 'Yours: the last one is the fullest');
    t.eq(r.typed, 'a bc', 'what the font has no glyph for is left out');
    t.eq(r.corner, [4], 'a corner goes twice, so Gartic\'s curve keeps it sharp');
    t.eq(r.dot, [1], 'a dot is one point');
    t.eq(r.font, 94, 'every printable ASCII character');
  },

  'on the paper: Gartic\'s pen at the characters\' width, the picked size back, one undo takes them all': async (t) => {
    const g = t.page(await open(SETTINGS({ asciiStyle: 'lines' })));
    await g.ps(() => PsOnGartic.settings.set('brush', 'ascii'));
    await g.page.waitForTimeout(200);
    t.eq(await g.ps(() => PsOnGartic.pen.settings.effect), 'ascii', 'the brush puts the effect on the pen');
    await drag(g, [100, 200], [400, 200], { steps: 20 });
    await idle(g);
    const r = await g.ps(() => ({ pieces: __g.data.map((d) => [d[0], d[1], d.length - 2]), size: __g.size, picked: PsOnGartic.controls.size() }));
    // size 12: characters 24 units tall, lines 3 wide
    t.ok(r.pieces.length >= 15, r.pieces.length + ' characters along it');
    t.ok(r.pieces.every(([tool, size, n]) => tool === 'pen' && size === 3 && n === 2), 'each a - , one pen line at width 3: ' + JSON.stringify(r.pieces.slice(0, 3)));
    t.eq([r.size, r.picked], [12, 12], 'Gartic back on the picked size');
    await g.ps(() => PsOnGartic.controls.undo());
    await idle(g);
    t.eq(await g.ps(() => __g.data.length), 0, 'one undo takes the whole line');
  },

  'pressed harder, fuller characters; with a mouse, slower is fuller': async (t) => {
    const g = t.page(await open(SETTINGS({ asciiStyle: 'shades', penPressure: true, pressureFeel: 'medium' })));
    await g.ps(() => PsOnGartic.settings.set('brush', 'ascii'));
    await g.page.waitForTimeout(200);
    await penStroke(g, [100, 200], [460, 200], Array.from({ length: 24 }, (_, i) => 0.05 + (0.95 * i) / 23));
    await idle(g);
    const pen = await g.ps(() => __g.data.map((d) => d.length - 2));
    t.ok(pen.length > 10, pen.length + ' pieces');
    t.eq(pen[0], 1, 'a dot where it touched lightly');
    t.ok(pen[pen.length - 1] > 8, 'a long line (@ or #) where it pressed hard: ' + pen.slice(-3).join(', ') + ' points');
    // the mouse: fast, then the same length slowly
    const m = t.page(await open(SETTINGS({ asciiStyle: 'shades', penPressure: false })));
    await m.ps(() => PsOnGartic.settings.set('brush', 'ascii'));
    await m.page.waitForTimeout(200);
    await drag(m, [100, 150], [500, 150], { steps: 4 });
    await idle(m);
    const fast = await m.ps(() => __g.data.reduce((n, d) => n + d.length - 2, 0) / __g.data.length);
    await drag(m, [100, 350], [220, 350], { steps: 40, wait: 25 });
    await idle(m);
    const slow = await m.ps((k) => __g.data.slice(k).reduce((n, d) => n + d.length - 2, 0) / (__g.data.length - k), (await m.ps(() => __g.data.length)) - 1);
    t.ok(slow > fast, 'slow: ' + slow.toFixed(1) + ' points a character, fast: ' + fast.toFixed(1));
  },

  'on a waiting layer it waits; with symmetry a copy, the right way round': async (t) => {
    const g = t.page(await open(SETTINGS({ asciiStyle: 'lines', symmetryAxis: 'v' })));
    await g.ps(() => PsOnGartic.settings.set('brush', 'ascii'));
    const id = await g.ps(() => PsOnGartic.layers.add());
    await g.page.waitForTimeout(200);
    await drag(g, [100, 100], [300, 300], { steps: 20 });
    await idle(g);
    t.eq(await g.ps(() => __g.data.length), 0, 'nothing sent');
    const kept = await g.ps((l) => PsOnGartic.layers.pieces(l), id);
    t.ok(kept > 8, kept + ' pieces waiting on the layer');
    await g.ps(() => { PsOnGartic.settings.set('layer', 'drawing'); PsOnGartic.pen.setSymmetry(true); });
    await g.page.waitForTimeout(200);
    await drag(g, [100, 400], [300, 450], { steps: 20 });
    await idle(g);
    const xs = await g.ps(() => { const c = document.querySelector('.drawingContainer canvas').getBoundingClientRect(); return __g.data.map((d) => d[2][0] < c.left + c.width / 2); });
    t.ok(xs.some(Boolean) && xs.some((x) => !x), 'on both sides');
  },

  'the options: the style and your characters, in the Gartic look too': async (t) => {
    for (const look of ['studio', 'gartic']) {
      const g = t.page(await open(SETTINGS({ look })));
      await g.ps(() => PsOnGartic.settings.set('brush', 'ascii'));
      await g.page.waitForTimeout(300);
      if (look === 'gartic') { await g.page.click('.gk-tool[data-tool="pen"]'); await g.page.waitForTimeout(400); }
      const where = look === 'gartic' ? '.gk-pop ' : '';
      const label = await g.ps(() => PsOnGartic.t('ascii.style'));
      t.ok(await g.page.locator(where + '.opts .opt-label:text-is("' + label + '")').isVisible(), look + ': Characters there');
      t.eq(await g.page.locator(where + '.ascii-chars').isVisible(), false, look + ': your characters only with Yours');
      await g.ps(() => PsOnGartic.settings.set('asciiStyle', 'mine'));
      await g.page.waitForTimeout(200);
      await g.page.fill(where + '.ascii-chars', 'xé#');
      await g.page.press(where + '.ascii-chars', 'Enter');
      await g.page.waitForTimeout(200);
      t.eq(await g.ps(() => PsOnGartic.settings.get('asciiChars')), 'x#', look + ': yours kept, what it can\'t draw left out');
      if (look === 'gartic') t.ok(await g.page.locator('.gk-pop .brush[data-brush="ascii"]').isVisible(), 'the brush in the pen\'s window');
      await g.ps(() => PsOnGartic.settings.set('brush', 'soft'));
      await g.page.waitForTimeout(200);
      t.eq(await g.page.locator(where + '.opts .opt-label:text-is("' + label + '")').isVisible(), false, look + ': gone with another brush');
    }
  },
};
