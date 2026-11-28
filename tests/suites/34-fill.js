// features/fill.js: the bucket that closes gaps, and works on waiting layers

const { open } = require('../lib');

const settings = (more) => ({ 'ps-on-gartic:settings': JSON.stringify({ ...more }) });

// Gartic's canvas with a box drawn on it, its right side open by a 6 px gap
const drawBoxBody = `
  const c = document.querySelector('.drawingContainer canvas');
  c.width = 1516; c.height = 848;
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 1516, 848);
  x.strokeStyle = '#000'; x.lineWidth = 4;
  x.beginPath();
  x.moveTo(600, 347); x.lineTo(600, 200); x.lineTo(200, 200); x.lineTo(200, 500); x.lineTo(600, 500); x.lineTo(600, 353);
  x.stroke();`;
const drawBox = (g) => g.ps((code) => new Function(code)(), drawBoxBody);
const boxCode = '() => {' + drawBoxBody + '}';
// the fake Gartic has no bucket: one, picked
const pickBucket = (g) => g.ps(() => {
  const tools = document.querySelector('.draw .tools');
  for (const b of tools.querySelectorAll('.tool.sel')) b.classList.remove('sel');
  const b = document.createElement('div');
  b.className = 'tool fil pick sel';
  tools.append(b);
  PsOnGartic.emit('gartic-changed');
});
const fakeReact = () => {
  const props = {
    data: [],
    setData(fn) { props.data = fn(props.data); },
    emit(d, v) { const ws = new EventTarget(); Object.setPrototypeOf(ws, WebSocket.prototype); Object.defineProperty(ws, 'readyState', { value: 1 }); ws.send('42[2,7,' + JSON.stringify({ t: 0, d, v }) + ']'); },
  };
  document.querySelector('.drawingContainer canvas').__reactFiber$test = { memoizedProps: props, return: null };
  window.__props = props;
};
// what a fill covers, as a test of points
const covers = (g, gap, pts) => g.ps(([gp, list, box]) => {
  new Function('return ' + box)()(); // drawn right before: the fake Gartic clears its canvas when it resizes
  const pieces = PsOnGartic.fill.make(400, 350, gp);
  const inside = (x, y) => pieces.some((pc) => { for (let i = 3; i < pc.length; i += 5) if (pc[i + 1] === y && x >= pc[i] && x < pc[i] + pc[i + 2]) return true; return false; });
  return { n: pieces.length, at: list.map(([x, y]) => inside(x, y)) };
}, [gap, pts, boxCode]);
const click = async (g, x, y) => {
  const p = await g.ps(() => { const pp = PsOnGartic.pen.paper(); return { l: pp.rect.left, t: pp.rect.top, u: pp.unit }; });
  await g.page.mouse.click(p.l + x * p.u, p.t + y * p.u);
  await g.page.waitForTimeout(700);
};

module.exports = {
  'a gap in the lines: Gartic\'s way leaks, ours stays inside and reaches the corners': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await drawBox(g);
    const pts = [[400, 350], [50, 50], [204, 204], [596, 496], [610, 350]];
    const off = await covers(g, 0, pts);
    t.eq(off.at, [true, true, true, true, true], 'no gap closing: out through the gap');
    const small = await covers(g, 3, pts);
    t.eq(small.at, [true, false, true, true, false], 'small gaps closed: inside only, up to the corners');
    t.eq(small.n, 1, 'one piece');
    const ok = await g.ps((code) => { new Function(code)(); return PsOnGartic.fill.make(400, 350, 3); }, drawBoxBody).then((list) => list.every((pc) => {
      const r = pc.slice(3);
      for (let i = 5; i < r.length; i += 5) { const ref = r[i + 4]; if (ref % 5 || ref >= i || Math.abs(r[ref + 1] - r[i + 1]) !== 1 || !(r[ref] < r[i] + r[i + 2] && r[i] < r[ref] + r[ref + 2])) return false; }
      return r[4] === 0 && pc[0] === 8;
    }));
    t.ok(ok, 'rects as Gartic\'s bucket makes them');
  },

  'clicked with the bucket: one fill piece in Gartic\'s drawing, or on the waiting layer picked': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await g.ps((s) => new Function('return ' + s)()(), fakeReact.toString());
    await drawBox(g);
    await pickBucket(g);
    t.ok(await g.page.locator('.opts .opt:has-text("Close gaps")').isVisible(), 'the option, with the bucket');
    t.ok(!(await g.page.locator('.opts .opt:has-text("Pressure")').isVisible()), 'the pen\'s options away');
    await click(g, 400, 350);
    const got = await g.ps(() => __props.data.map((p) => [p[0], p[2]]));
    t.eq(got.length, 1, 'one piece');
    t.eq(got[0] && got[0][0], 8, 'a fill piece');

    await g.page.click('.layers-section h2 .btn');
    await g.page.waitForTimeout(200);
    await pickBucket(g);
    const id = await g.ps(() => PsOnGartic.settings.get('layer'));
    await click(g, 300, 300);
    t.eq(await g.ps((i) => PsOnGartic.layers.pieces(i), id), 1, 'kept on the waiting layer');
    t.eq(await g.ps(() => PsOnGartic.settings.get('layer')), id, 'the layer stays picked');
    t.eq(await g.ps(() => __props.data.length), 1, 'nothing more sent');
  },

  'Off: Gartic\'s own bucket, untouched': async (t) => {
    const g = t.page(await open({ storage: settings({ fillGaps: 'off' }) }));
    await g.ps((s) => new Function('return ' + s)()(), fakeReact.toString());
    await drawBox(g);
    await pickBucket(g);
    await click(g, 400, 350);
    t.eq(await g.ps(() => __props.data.length), 0, 'nothing of ours');
  },
};
