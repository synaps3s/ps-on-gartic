// pen/engine.js: tapered ends, whole-line undo, symmetry, effects, copy/paste

const { open } = require('../lib');

const paper = (g) => g.ps(() => { const r = document.querySelector('.draw .core').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
const pieces = (g) => g.ps(() => __g.data.map((d) => ({ tool: d[0], size: d[1], pts: d.slice(2).length })));

async function line(g, from, to, steps = 16) {
  const p = await paper(g);
  await g.page.mouse.move(p.x + from[0], p.y + from[1]);
  await g.page.mouse.down();
  for (let i = 1; i <= steps; i++) {
    await g.page.mouse.move(p.x + from[0] + (to[0] - from[0]) * i / steps, p.y + from[1] + (to[1] - from[1]) * i / steps);
  }
  await g.page.mouse.up();
  await g.page.waitForTimeout(900);
}

module.exports = {
  'a line with tapered ends is a few pieces, and one undo takes it all back': async (t) => {
    const g = t.page(await open());
    await line(g, [120, 120], [520, 160]);
    const sizes = (await pieces(g)).map((x) => x.size);
    t.ok(sizes.length >= 3 && sizes[0] < 12 && sizes[sizes.length - 1] < 12, 'thin at both ends (' + sizes.join(', ') + ')');
    t.eq((await g.ps(() => __g.size)), 12, 'your size back afterwards');
    await g.page.click('.paperbar button[aria-label="Undo"]');
    await g.page.waitForTimeout(1500);
    t.eq((await pieces(g)).length, 0, 'all of it undone');
    await g.page.click('.paperbar button[aria-label="Redo"]');
    await g.page.waitForTimeout(1800);
    t.eq((await pieces(g)).length, sizes.length, 'and all of it back');
  },

  'Classic is plain Gartic: no tapered ends, fine tip, pen keys or undo of ours': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ fineTip: '2' }) } }));
    await g.page.keyboard.press('1');
    await g.page.waitForTimeout(300);
    t.eq(await g.ps(() => __g.size), 2, 'in Studio the fine tip replaces the smallest size');
    await g.page.keyboard.press('2');
    await line(g, [120, 120], [520, 160]);
    const studio = (await pieces(g)).length;
    t.ok(studio >= 3, 'in Studio the line has tapered ends (' + studio + ' pieces)');
    await g.page.keyboard.press('1');
    await g.page.waitForTimeout(300);

    await g.ps(() => PsOnGartic.settings.set('mode', 'classic'));
    await g.page.waitForTimeout(400);
    t.eq(await g.ps(() => __g.size), 4, 'Gartic\'s own smallest size again');
    await g.page.keyboard.press('2');
    await g.page.waitForTimeout(200);
    await line(g, [120, 300], [520, 340]);
    const after = await pieces(g);
    t.eq(after.length, studio + 1, 'one plain line, as Gartic draws it');
    t.eq(after[after.length - 1].size, 12, 'in the size picked in Gartic');
    await g.page.keyboard.press('Alt+KeyP');
    t.eq(await g.ps(() => PsOnGartic.settings.get('penPressure')), true, 'Alt+P is Gartic\'s again');
    await g.page.keyboard.press('z');
    await g.page.waitForTimeout(600);
    t.eq((await pieces(g)).length, studio, 'Z is Gartic\'s undo: only its newest piece goes');

    await g.ps(() => PsOnGartic.settings.set('mode', 'ps'));
    await g.page.waitForTimeout(400);
    await g.page.keyboard.press('1');
    await g.page.waitForTimeout(300);
    t.eq(await g.ps(() => __g.size), 2, 'back in Studio, the fine tip is there again');
  },

  'symmetry: the mirrored copy comes right after the line': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ ends: 'off', smoothing: 'low' }) } }));
    await g.page.click('nav.tools button[aria-label="Symmetry"]');
    await g.page.click('.pick-list button:has-text("Left and right")');
    t.eq(await g.page.locator('nav.tools button[aria-label="Symmetry"]').getAttribute('aria-pressed'), 'true', 'switched on');
    await line(g, [100, 100], [300, 200]);
    const data = await g.ps(() => __g.data.map((d) => d.slice(2)));
    t.eq(data.length, 2, 'the line and its mirror');
    const p = await paper(g);
    const [a, b] = [data[0][0], data[1][0]];
    t.ok(Math.abs((a[0] + b[0]) / 2 - (p.x + p.w / 2)) < 3, 'mirrored around the middle');
  },

  'outline effect: a dark border drawn under the line': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ ends: 'off' }) } }));
    await g.page.click('.opts .opt:has-text("Effect") .pick');
    await g.page.click('.pick-list button:has-text("Outline")');
    await g.page.keyboard.press('3');
    await g.page.waitForTimeout(300);
    await line(g, [150, 150], [500, 260]);
    await g.page.waitForTimeout(1200);
    const n = (await pieces(g)).length;
    t.ok(n >= 2, 'more than the line itself (' + n + ' pieces)');
    t.eq(await g.ps(() => __g.color.toUpperCase()), await g.ps(() => PsOnGartic.controls.colour()), 'your colour back afterwards');
  },

  'curve: drag a line, drag again to bend it': async (t) => {
    const g = t.page(await open());
    await g.page.click('nav.tools button[aria-label="Curve"]');
    t.eq(await g.ps(() => PsOnGartic.pen.mode()), 'curve', 'curve mode');
    t.eq(await g.page.locator('nav.tools button[aria-label="Curve"]').getAttribute('aria-pressed'), 'true', 'shown as on');
    await line(g, [100, 300], [500, 300], 6);
    t.eq((await pieces(g)).length, 0, 'nothing drawn yet, waiting for the bend');
    await line(g, [300, 300], [300, 150], 6);
    await g.page.waitForTimeout(600);
    const drawn = await g.ps(() => __g.data.map((d) => d.slice(2)));
    t.eq(drawn.length, 1, 'one line');
    const p = await paper(g);
    const top = Math.min(...drawn[0].map(([, y]) => y)) - p.y;
    t.ok(top < 260, 'bent upwards (highest point ' + Math.round(top) + ')');
  },

  'copy and paste: drag a box, click somewhere else, the copy is drawn': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ ends: 'off' }) } }));
    await line(g, [100, 100], [200, 140]);
    const before = (await pieces(g)).length;
    await g.page.click('nav.tools button[aria-label="Copy and paste"]');
    t.eq(await g.ps(() => PsOnGartic.pen.mode()), 'copy', 'copy mode');
    const p = await paper(g);
    await g.page.mouse.move(p.x + 80, p.y + 80);
    await g.page.mouse.down();
    await g.page.mouse.move(p.x + 160, p.y + 120);
    await g.page.mouse.move(p.x + 230, p.y + 170);
    await g.page.mouse.up();
    await g.page.mouse.click(p.x + 400, p.y + 300);
    await g.page.waitForTimeout(1500);
    t.eq((await pieces(g)).length, before * 2, 'a copy of the line');
    await g.page.keyboard.press('Escape');
    t.eq(await g.ps(() => PsOnGartic.pen.mode()), 'draw', 'Esc ends it');
  },
};

// Gartic's ring under the pen follows it while our pen draws (it gets no mouse moves then)
module.exports['Gartic\'s ring follows the pen during our strokes, at the size being drawn'] = async (t) => {
  const { open } = require('../lib');
  const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ smoothing: 'high', ends: 'off' }) } }));
  const p = await g.ps(() => { const r = document.querySelector('.draw .core').getBoundingClientRect(); return { x: r.left, y: r.top }; });
  await g.page.mouse.move(p.x + 100, p.y + 100);
  await g.page.mouse.down();
  for (let i = 1; i <= 10; i++) await g.page.mouse.move(p.x + 100 + i * 30, p.y + 100 + i * 10);
  const during = await g.ps(() => __g.hover);
  await g.page.mouse.up();
  t.ok(during && Math.abs(during[0] - (p.x + 400)) < 2 && Math.abs(during[1] - (p.y + 200)) < 2, 'the ring is where the pen is now, not where it went down: ' + JSON.stringify(during));
  t.eq(during && during[2], await g.ps(() => PsOnGartic.controls.size()), 'as big as the size being drawn');
};

// each turn Gartic's drawing screen starts again at its own size (12): the size picked goes on in it
module.exports['a new turn: Gartic is given the size picked, for its ring and its own tools'] = async (t) => {
  const { open } = require('../lib');
  const g = t.page(await open());
  await g.ps(() => PsOnGartic.controls.setSize(36));
  await g.page.waitForTimeout(400);
  t.eq(await g.ps(() => __g.size), 36, 'Gartic on 36');
  await g.ps(() => __newTurn(true));
  await g.page.waitForTimeout(600);
  t.eq(await g.ps(() => PsOnGartic.controls.size()), 36, 'ours still says 36');
  t.eq(await g.ps(() => __g.size), 36, 'and so does Gartic, without a line drawn first');
  // a rectangle is Gartic's own line
  await g.page.keyboard.press('u');
  await g.page.waitForTimeout(300);
  const p = await g.ps(() => { const r = document.querySelector('.draw .core').getBoundingClientRect(); return { x: r.left, y: r.top }; });
  await g.page.mouse.move(p.x + 100, p.y + 100);
  await g.page.mouse.down();
  await g.page.mouse.move(p.x + 200, p.y + 180);
  await g.page.mouse.up();
  await g.page.waitForTimeout(500);
  t.eq(await g.ps(() => { const d = __g.data[__g.data.length - 1]; return d && [d[0], d[1]]; }), ['rec', 36], 'its rectangle in 36');
};

// a tablet pen through Chrome's own input: pressure from light to hard and back
async function penStroke(g, from, to, forces) {
  const cdp = await g.page.context().newCDPSession(g.page);
  const n = forces.length;
  const at = (i) => [from[0] + (to[0] - from[0]) * i / (n - 1), from[1] + (to[1] - from[1]) * i / (n - 1)];
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: at(0)[0], y: at(0)[1], pointerType: 'pen' });
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: at(0)[0], y: at(0)[1], button: 'left', buttons: 1, clickCount: 1, force: forces[0], pointerType: 'pen' });
  for (let i = 1; i < n; i++) {
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: at(i)[0], y: at(i)[1], button: 'left', buttons: 1, force: forces[i], pointerType: 'pen' });
    await g.page.waitForTimeout(16);
  }
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: at(n - 1)[0], y: at(n - 1)[1], button: 'left', buttons: 0, clickCount: 1, pointerType: 'pen' });
  await g.page.waitForTimeout(2000);
}

module.exports['pressure: any picked size, from the lightest touch to the hardest press set in Settings › Pen'] = async (t) => {
  const { open } = require('../lib');
  const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ ends: 'off', smoothing: 'off', penPressure: true, pressureFeel: 'high', pressureMin: 25, pressureMax: 100 }) } }));
  await g.ps(() => PsOnGartic.controls.setSize(20));
  t.eq(await g.ps(() => PsOnGartic.pen.pressureSizes()), [5, 7, 9, 11, 14, 16, 18, 20], 'size 20: from 5 to 20, eight steps');
  await g.ps(() => PsOnGartic.controls.setSize(3));
  t.eq(await g.ps(() => PsOnGartic.pen.pressureSizes()), [1, 2, 3], 'size 3 works too (it had no step before)');
  await g.ps(() => PsOnGartic.controls.setSize(60));
  const p = await g.ps(() => { const r = document.querySelector('.draw .core').getBoundingClientRect(); return { x: r.left, y: r.top }; });
  const forces = [0.05, 0.05, 0.1, 0.2, 0.35, 0.5, 0.7, 0.9, 1, 1, 1, 0.8, 0.5, 0.2, 0.05, 0.05];
  await penStroke(g, [p.x + 100, p.y + 150], [p.x + 700, p.y + 300], forces);
  const sizes = await g.ps(() => __g.data.map((d) => d[1]));
  t.ok(sizes.length >= 3, 'the line in several pieces as the pressure changes: ' + sizes.join(' '));
  t.ok(Math.min(...sizes) <= 20 && Math.max(...sizes) >= 50, 'thin when light, thick when hard: ' + Math.min(...sizes) + ' to ' + Math.max(...sizes));
  t.ok(sizes.every((s) => s >= 15 && s <= 60), 'never under 25% or over the picked size');
  t.eq(await g.ps(() => PsOnGartic.pen.lastInput().used), true, 'the pen\'s pressure was used');
};

module.exports['special pens at small sizes: glass, outline and neon still draw their parts'] = async (t) => {
  const { open } = require('../lib');
  for (const [fx, size, least] of [['glass', 12, 3], ['outline', 4, 2], ['neon', 12, 3]]) {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ ends: 'off', smoothing: 'off' }) } }));
    // special pens start off on every load: picked here, as you would
    await g.ps(([b, n]) => { PsOnGartic.settings.set('brush', b); PsOnGartic.controls.setSize(n); }, [fx, size]);
    const p = await g.ps(() => { const r = document.querySelector('.draw .core').getBoundingClientRect(); return { x: r.left, y: r.top }; });
    await g.page.mouse.move(p.x + 150, p.y + 150);
    await g.page.mouse.down();
    for (let i = 1; i <= 12; i++) await g.page.mouse.move(p.x + 150 + i * 30, p.y + 150 + Math.sin(i / 2) * 40);
    await g.page.mouse.up();
    await g.page.waitForTimeout(2500);
    const lines = await g.ps(() => __g.data.map((d) => d[1]));
    t.ok(lines.length >= least, fx + ' at size ' + size + ': ' + lines.length + ' lines (' + lines.join(' ') + ')');
    await g.close();
  }
};
