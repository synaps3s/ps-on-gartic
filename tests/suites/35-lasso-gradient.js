// features/shape-fill.js: Lasso fill and Gradient, painting with fill pieces

const { open } = require('../lib');

const settings = (more) => ({ 'ps-on-gartic:settings': JSON.stringify({ ...more }) });
const fakeReact = () => {
  const props = {
    data: [],
    setData(fn) { props.data = fn(props.data); },
    emit(d, v) { const ws = new EventTarget(); Object.setPrototypeOf(ws, WebSocket.prototype); Object.defineProperty(ws, 'readyState', { value: 1 }); ws.send('42[2,7,' + JSON.stringify({ t: 0, d, v }) + ']'); },
  };
  document.querySelector('.drawingContainer canvas').__reactFiber$test = { memoizedProps: props, return: null };
  window.__props = props;
};
const start = async (more) => {
  const g = await open({ storage: settings(more) });
  await g.ps((s) => new Function('return ' + s)()(), fakeReact.toString());
  return g;
};
const unit = (g) => g.ps(() => { const p = PsOnGartic.pen.paper(); return { l: p.rect.left, t: p.rect.top, u: p.unit }; });
async function drag(g, pts) {
  const p = await unit(g);
  const at = ([x, y]) => [p.l + x * p.u, p.t + y * p.u];
  await g.page.mouse.move(...at(pts[0]));
  await g.page.mouse.down();
  for (const pt of pts.slice(1)) await g.page.mouse.move(...at(pt), { steps: 4 });
  await g.page.mouse.up();
  await g.page.waitForTimeout(900);
}
const fills = (g) => g.ps(() => __props.data.filter((p) => p[0] === 8).map((p) => ({ look: p[2], rects: p.slice(3) })));

module.exports = {
  'Lasso fill: a loop drawn by hand fills inside, one piece, on until Esc': async (t) => {
    const g = t.page(await start());
    await g.page.click('nav.tools .tool[aria-label="Lasso fill"]');
    t.eq(await g.ps(() => PsOnGartic.pen.mode()), 'lasso', 'the lasso is on');
    t.ok((await g.page.locator('.opts .opt-hint').innerText()).includes('Draw a loop'), 'it says what to do');
    await drag(g, [[300, 200], [700, 220], [650, 600], [320, 560], [300, 210]]);
    const f = await fills(g);
    t.eq(f.length, 1, 'one fill piece');
    const xs = [], ys = [];
    for (let i = 0; i < f[0].rects.length; i += 5) { xs.push(f[0].rects[i], f[0].rects[i] + f[0].rects[i + 2]); ys.push(f[0].rects[i + 1]); }
    t.ok(Math.min(...xs) >= 295 && Math.max(...xs) <= 705 && Math.min(...ys) >= 195 && Math.max(...ys) <= 605, 'inside the loop');
    t.eq(f[0].look, [(await g.ps(() => PsOnGartic.controls.colour())).toLowerCase(), 10], 'in the colour in use');
    t.eq(await g.ps(() => __g.data.length), 0, 'no line drawn');
    t.eq(await g.ps(() => PsOnGartic.pen.mode()), 'lasso', 'still on');
    await g.page.keyboard.press('Escape');
    t.eq(await g.ps(() => PsOnGartic.pen.mode()), 'draw', 'Esc: back to the pen');
  },

  'Lasso fill on a waiting layer: kept there, one undo': async (t) => {
    const g = t.page(await start());
    await g.page.click('.layers-section h2 .btn');
    await g.page.waitForTimeout(200);
    const id = await g.ps(() => PsOnGartic.settings.get('layer'));
    await g.page.keyboard.press('a');
    t.eq(await g.ps(() => PsOnGartic.pen.mode()), 'lasso', 'A: the lasso');
    await drag(g, [[200, 200], [500, 200], [500, 500], [200, 500]]);
    t.eq(await g.ps((i) => PsOnGartic.layers.pieces(i), id), 1, 'on the layer');
    t.eq(await g.ps(() => __props.data.length), 0, 'nothing sent');
    await g.page.keyboard.press('z');
    await g.page.waitForTimeout(300);
    t.eq(await g.ps((i) => PsOnGartic.layers.pieces(i), id), 0, 'undone');
  },

  'Gradient: bands from the colour in use to the other, or to clear': async (t) => {
    const g = t.page(await start({ gradientTo: '#ffffff', gradientSteps: 'few' }));
    await g.ps(() => PsOnGartic.controls.setColour('#000000'));
    await g.page.keyboard.press('d');
    t.eq(await g.ps(() => PsOnGartic.pen.mode()), 'gradient', 'D: the gradient');
    t.ok(await g.page.locator('.opts .opt:has-text("Bands")').isVisible(), 'its options');
    await drag(g, [[100, 400], [1400, 400]]);
    const f = await fills(g);
    t.eq(f.length, 6, 'six bands over the empty paper');
    t.eq(f.map((x) => x.look), [['#000000', 10], ['#333333', 10], ['#666666', 10], ['#999999', 10], ['#cccccc', 10], ['#ffffff', 10]], 'black to white');
    const firstX = f.map((x) => Math.min(...x.rects.filter((_, i) => i % 5 === 0)));
    t.ok(firstX.every((v, i) => i === 0 || v > firstX[i - 1]), 'left to right');

    await g.ps(() => { __props.data = []; PsOnGartic.settings.set('gradientFade', true); });
    await drag(g, [[100, 400], [1400, 400]]);
    const faded = await fills(g);
    t.ok(faded.every((x) => x.look[0] === '#000000'), 'clear: one colour');
    t.ok(faded.every((x, i) => i === 0 || x.look[1] < faded[i - 1].look[1]), 'fading out: ' + faded.map((x) => x.look[1]).join(' '));
  },
};
