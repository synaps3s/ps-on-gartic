// features/shapes.js: triangle, diamond, star, polygon, heart, arrow

const { open } = require('../lib');

const settings = (more) => ({ 'ps-on-gartic:settings': JSON.stringify({ ends: 'off', smoothing: 'off', ...more }) });
const fakeReact = () => {
  const props = {
    data: [],
    setData(fn) { props.data = fn(props.data); },
    emit(d, v) { const ws = new EventTarget(); Object.setPrototypeOf(ws, WebSocket.prototype); Object.defineProperty(ws, 'readyState', { value: 1 }); ws.send('42[2,7,' + JSON.stringify({ t: 0, d, v }) + ']'); },
  };
  document.querySelector('.drawingContainer canvas').__reactFiber$test = { memoizedProps: props, return: null };
  window.__props = props;
};
async function drag(g, a, b, shift) {
  const p = await g.ps(() => { const pp = PsOnGartic.pen.paper(); return { l: pp.rect.left, t: pp.rect.top, u: pp.unit }; });
  const at = ([x, y]) => [p.l + x * p.u, p.t + y * p.u];
  if (shift) await g.page.keyboard.down('Shift');
  await g.page.mouse.move(...at(a));
  await g.page.mouse.down();
  await g.page.mouse.move(...at(b), { steps: 6 });
  await g.page.mouse.up();
  if (shift) await g.page.keyboard.up('Shift');
  await g.page.waitForTimeout(1500);
}

module.exports = {
  'a star outlined: one pen line in Gartic, round the box dragged': async (t) => {
    const g = t.page(await open({ storage: settings({ shapeKind: 'star', filledShapes: false }) }));
    await g.page.keyboard.press('t');
    t.eq(await g.ps(() => PsOnGartic.pen.mode()), 'shapes', 'T: Shapes');
    t.ok(await g.page.locator('.opts .opt:has-text("Shape")').isVisible(), 'its options');
    await drag(g, [300, 200], [700, 600]);
    const lines = await g.ps(() => __g.data.map((d) => ({ tool: d[0], n: d.length })));
    t.eq(lines.length, 1, 'one line');
    t.ok(lines[0] && lines[0].n > 20, 'with every point and corner: ' + (lines[0] && lines[0].n));
    const shape = await g.ps(() => PsOnGartic.shapes.outline('star', [300, 200, 700, 600]).pts.length);
    t.eq(shape, 10, 'ten points to a star');
  },

  'filled, a heart is fill pieces; on a waiting layer it stays there': async (t) => {
    const g = t.page(await open({ storage: settings({ shapeKind: 'heart', filledShapes: true }) }));
    await g.ps((s) => new Function('return ' + s)()(), fakeReact.toString());
    await g.page.click('nav.tools .tool[aria-label="Shapes"]');
    await drag(g, [400, 200], [800, 600]);
    const fills = await g.ps(() => __props.data.filter((p) => p[0] === 8).length);
    t.eq(fills, 1, 'one fill piece');
    t.eq(await g.ps(() => __g.data.length), 0, 'no line');

    await g.page.click('.layers-section h2 .btn');
    await g.page.waitForTimeout(200);
    const id = await g.ps(() => PsOnGartic.settings.get('layer'));
    await g.page.click('nav.tools .tool[aria-label="Shapes"]');
    await g.ps(() => PsOnGartic.settings.set('filledShapes', false));
    await drag(g, [900, 200], [1200, 500]);
    t.eq(await g.ps((i) => PsOnGartic.layers.piecesOf(i).map((p) => p[0]), id), [1], 'an outline kept on the layer');
  },

  'the arrow goes the way you drag': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    const r = await g.ps(() => {
      const right = PsOnGartic.shapes.outline('arrow', [100, 300, 500, 500], [100, 400], [500, 400]).pts;
      const up = PsOnGartic.shapes.outline('arrow', [200, 200, 400, 600], [300, 600], [300, 200]).pts;
      const tip = (pts) => pts[3].map(Math.round);
      return { right: tip(right), up: tip(up) };
    });
    t.eq(r, { right: [500, 400], up: [300, 200] }, 'the tip where you stop');
  },
};
