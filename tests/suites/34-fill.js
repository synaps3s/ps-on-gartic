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

module.exports['the soft edge of a line is filled too: no white dots left inside'] = async (t) => {
  const { open } = require('../lib');
  const g = t.page(await open());
  const r = await g.ps(() => {
    const c = document.querySelector('.drawingContainer canvas');
    c.width = 758; c.height = 424; // a smaller canvas, as Gartic's often is: softer edges once scaled up
    const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, 758, 424);
    x.strokeStyle = '#000'; x.lineWidth = 3;
    x.beginPath(); x.arc(300, 200, 120, 0, Math.PI * 2); x.stroke();
    const px = PsOnGartic.fill.paper();
    const region = PsOnGartic.fill.area(px, 600, 400, 3);
    // inside the circle (paper units: centre 600, 400, radius 240): light pixels left out
    let light = 0, dark = 0, covered = 0;
    for (let y = 150; y < 650; y++) for (let xx = 350; xx < 850; xx++) {
      const d = Math.hypot(xx - 600, y - 400);
      if (d > 238) continue; // inside the line: it is 6 px thick at radius 240
      const i = y * 1516 + xx, v = px[i * 4];
      if (region[i]) { covered++; if (v < 60) dark++; } else if (v > 120) light++;
    }
    return { light, dark, covered };
  });
  t.eq(r.light, 0, 'no light pixel left out inside the line');
  t.ok(r.dark < r.covered * 0.01, 'the solid line itself mostly left alone (' + r.dark + ' dark pixels covered)');
};

module.exports['a huge fill piece goes in whole (it overflowed before)'] = async (t) => {
  const { open } = require('../lib');
  const g = t.page(await open());
  await g.ps(() => {
    const props = { data: [], setData(fn) { props.data = fn(props.data); }, emit() {} };
    document.querySelector('.drawingContainer canvas').__reactFiber$test = { memoizedProps: props, return: null };
    window.__props = props;
  });
  const r = await g.ps(() => {
    const rects = [];
    for (let y = 0; y < 848; y++) for (let x = 0; x < 1516; x += 4) rects.push(x, y, 2, 1, y ? ((y - 1) * 379 + x / 4) * 5 : 0);
    try { return { id: PsOnGartic.inject.piece([8, 0, ['#ff0000', 10]].concat(rects)), n: __props.data.length, numbers: rects.length }; } catch (e) { return { error: String(e) }; }
  });
  t.ok(!r.error && r.n === 1, 'in Gartic\'s drawing: ' + JSON.stringify(r));
};

module.exports['pixel art: corners and narrow pockets are filled to the end, a gap still stays closed'] = async (t) => {
  const { open } = require('../lib');
  const g = t.page(await open());
  const r = await g.ps(() => {
    const c = document.querySelector('.drawingContainer canvas');
    c.width = 1516; c.height = 848;
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    x.fillStyle = '#fff'; x.fillRect(0, 0, 1516, 848);
    x.fillStyle = '#000';
    // a box of 4 px blocks, its inner edge a staircase, with three dead-end pockets 4 wide and 16 deep
    x.fillRect(300, 200, 400, 8); x.fillRect(300, 500, 400, 8); x.fillRect(300, 200, 8, 308); x.fillRect(692, 200, 8, 308);
    for (let k = 0; k < 6; k++) x.fillRect(308 + k * 4, 208 + k * 4, 4, 40 - k * 4);
    for (const px of [400, 480, 560]) { x.fillRect(px, 208, 4, 16); x.fillRect(px + 8, 208, 4, 16); }
    // and a 6 px gap in the right side, which must stay closed
    x.clearRect(692, 347, 8, 6); x.fillStyle = '#fff'; x.fillRect(692, 347, 8, 6);
    const px = PsOnGartic.fill.paper();
    const region = PsOnGartic.fill.area(px, 500, 350, 3);
    const at = (xx, yy) => region[yy * 1516 + xx];
    // the far ends of the pockets, and the staircase's corners
    const pockets = [[405, 210], [485, 210], [565, 210]].map(([xx, yy]) => at(xx, yy));
    let leftWhite = 0;
    for (let yy = 209; yy < 499; yy++) for (let xx = 309; xx < 691; xx++) { const i = (yy * 1516 + xx) * 4; if (px[i] > 200 && !region[yy * 1516 + xx]) leftWhite++; }
    return { pockets, leftWhite, outside: at(750, 350) };
  });
  t.eq(r.pockets, [1, 1, 1], 'the narrow pockets filled to the end');
  t.eq(r.leftWhite, 0, 'no white left inside, corners included');
  t.eq(r.outside, 0, 'the gap stays closed');
};
