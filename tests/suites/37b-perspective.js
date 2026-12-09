// features/perspective.js: guides on screen only, their points moved on the paper; the Line tool along them

const { open } = require('../lib');

const settings = (more) => ({ 'ps-on-gartic:settings': JSON.stringify({ ends: 'off', smoothing: 'off', penPressure: false, ...more }) });
const box = (g) => g.ps(() => { const b = PsOnGartic.gartic.canvas().getBoundingClientRect(); return { l: b.left, t: b.top, u: b.height / 848 }; });
const near = (a, b, d = 3) => !!a && Math.abs(a[0] - b[0]) <= d && Math.abs(a[1] - b[1]) <= d;
const inked = (g) => g.ps(() => {
  const c = document.getElementById('ps-persp');
  if (!c) return 0;
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++;
  return n;
});

// the test page has no Line tool: one that picks like the others, by its button and its key (L)
const addLine = (g) => g.ps(() => {
  const b = document.createElement('button');
  b.className = 'jsx-t1 tool lin pick';
  b.dataset.t = 'lin';
  b.addEventListener('click', () => { __g.tool = 'lin'; document.querySelectorAll('.thickness')[1].click(); });
  document.querySelector('.tools .tool.dropper').before(b);
  document.addEventListener('keydown', (e) => { if (e.keyCode === 76) b.click(); });
});
// a drag on the paper, in paper units
const dragOn = async (g, b, from, to, shift = false) => {
  if (shift) await g.page.keyboard.down('Shift');
  await g.page.mouse.move(b.l + from[0] * b.u, b.t + from[1] * b.u);
  await g.page.mouse.down();
  for (let i = 1; i <= 8; i++) await g.page.mouse.move(b.l + (from[0] + (to[0] - from[0]) * i / 8) * b.u, b.t + (from[1] + (to[1] - from[1]) * i / 8) * b.u);
  await g.page.mouse.up();
  if (shift) await g.page.keyboard.up('Shift');
  await g.page.waitForTimeout(1200);
};
// Gartic's newest piece, in paper units
const lastPiece = (g) => g.ps(() => {
  const c = PsOnGartic.gartic.canvas().getBoundingClientRect(), u = c.height / 848;
  const d = __g.data[__g.data.length - 1];
  return { tool: d[0], pts: d.slice(2).map(([x, y]) => [(x - c.left) / u, (y - c.top) / u]) };
});

// Gartic's React props on the paper, as pen/inject.js finds them: what fill pieces need
const fakeReact = () => {
  const ws = new EventTarget();
  Object.setPrototypeOf(ws, WebSocket.prototype);
  Object.defineProperty(ws, 'readyState', { value: 1 });
  const props = {
    data: [],
    setData(fn) { props.data = fn(props.data); },
    emit(d, v) { ws.send('42[2,7,' + JSON.stringify({ t: 0, d, v }) + ']'); },
  };
  document.querySelector('.drawingContainer canvas').__reactFiber$test = { memoizedProps: props, return: null };
  window.__props = props;
};

module.exports = {
  'the Perspective tool: guides on your screen only; a click brings the nearest point there, a drag moves it': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    const sent = await g.ps(() => __sent.length);
    await g.page.click('nav.tools button[aria-label^="Perspective"]');
    await g.page.waitForTimeout(300);
    t.eq(await g.ps(() => PsOnGartic.pen.mode()), 'persp', 'the tool on');
    t.eq(await g.ps(() => PsOnGartic.perspective.points()), [[758, 360]], 'one point, a little above the middle');
    t.ok((await inked(g)) > 1000, 'the guides drawn');
    t.ok((await g.page.locator('.opts[role="toolbar"]').innerText()).includes('Kind'), 'its options in the bar');
    const b = await box(g);
    await g.page.mouse.click(b.l + 300 * b.u, b.t + 200 * b.u);
    await g.page.waitForTimeout(200);
    t.ok(near((await g.ps(() => PsOnGartic.perspective.points()))[0], [300, 200]), 'the point where the click was');
    await g.page.mouse.move(b.l + 300 * b.u, b.t + 200 * b.u);
    await g.page.mouse.down();
    await g.page.mouse.move(b.l + 900 * b.u, b.t + 500 * b.u, { steps: 6 });
    await g.page.mouse.up();
    await g.page.waitForTimeout(200);
    t.ok(near((await g.ps(() => PsOnGartic.perspective.points()))[0], [900, 500]), 'dragged');

    await g.ps(() => PsOnGartic.settings.set('perspKind', 'two'));
    await g.page.waitForTimeout(200);
    t.eq(await g.ps(() => PsOnGartic.perspective.points()), [[40, 330], [1476, 330]], 'two points on the horizon');
    await g.page.mouse.click(b.l + 1200 * b.u, b.t + 500 * b.u);
    await g.page.waitForTimeout(200);
    const two = await g.ps(() => PsOnGartic.perspective.points());
    t.ok(near(two[1], [1200, 500]) && Math.abs(two[0][1] - two[1][1]) < 0.01 && two[0][0] === 40, 'the nearest moved, the other level with it: ' + JSON.stringify(two));

    t.eq(await g.ps(() => __sent.length), sent, 'nothing sent');
    t.eq(await g.ps(() => __g.data.length), 0, 'nothing on Gartic\'s paper');
    await g.page.keyboard.press('Escape');
    await g.page.waitForTimeout(200);
    t.eq(await g.ps(() => PsOnGartic.pen.mode()), 'draw', 'Esc: drawing again');
    t.ok(await g.ps(() => PsOnGartic.perspective.shown()), 'the guides stay');
    await g.ps(() => { __newTurn(); PsOnGartic.emit('turn', { turnNum: 1, screen: 5 }); });
    await g.page.waitForTimeout(600);
    t.ok(!(await g.ps(() => PsOnGartic.perspective.shown())), 'a new drawing: gone');
  },

  'every kind has its points; three points, the third far off the horizon': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await g.ps(() => PsOnGartic.perspective.show(true));
    const got = await g.ps(() => PsOnGartic.perspective.KINDS.map((k) => { PsOnGartic.settings.set('perspKind', k); return [k, PsOnGartic.perspective.points().length]; }));
    t.eq(got, [['one', 1], ['two', 2], ['threeUp', 3], ['threeDown', 3], ['iso', 1], ['floor', 2], ['fish', 2]], 'points per kind');
    await g.ps(() => PsOnGartic.settings.set('perspKind', 'threeUp'));
    const p = await g.ps(() => PsOnGartic.perspective.points());
    t.ok(p[2][1] > 700 && p[0][1] === p[1][1], 'from above: the third point low, the other two level');
    await g.ps(() => PsOnGartic.settings.set('perspKind', 'fish'));
    const f = await g.ps(() => PsOnGartic.perspective.points());
    t.ok(f[0][0] === 758 && f[0][1] === 424 && f[1][1] === 424 && f[1][0] > 1300, 'fish-eye: the middle, and the edge of the view on the horizon: ' + JSON.stringify(f));
  },

  'fish-eye: dragging the middle takes the view along, its edge point makes it bigger or smaller': async (t) => {
    const g = t.page(await open({ storage: settings({ perspKind: 'fish' }) }));
    await g.page.click('nav.tools button[aria-label^="Perspective"]');
    await g.page.waitForTimeout(300);
    t.ok((await inked(g)) > 1000, 'the guides drawn');
    const b = await box(g);
    await dragOn(g, b, [758, 424], [700, 400]);
    const moved = await g.ps(() => PsOnGartic.perspective.points());
    t.ok(near(moved[0], [700, 400]) && near(moved[1], [1400, 400]), 'the view moved whole: ' + JSON.stringify(moved));
    await dragOn(g, b, [1400, 400], [1200, 300]);
    const sized = await g.ps(() => PsOnGartic.perspective.points());
    t.ok(near(sized[0], [700, 400]) && near(sized[1], [1200, 400]), 'smaller, its edge still on the horizon: ' + JSON.stringify(sized));
    t.eq(await g.ps(() => __g.data.length), 0, 'nothing on Gartic\'s paper');
  },

  'fish-eye: the Line tool bends along the guides, level ones and upright ones, and runs straight to the middle': async (t) => {
    const g = t.page(await open({ storage: settings({ perspKind: 'fish' }) }));
    await addLine(g);
    await g.ps(() => { PsOnGartic.perspective.show(true); PsOnGartic.controls.tool('lin'); });
    await g.page.waitForTimeout(400);
    t.eq(await g.ps(() => PsOnGartic.gartic.selectedTool()), 'lin', 'Line picked');
    const b = await box(g);
    // the middle at 758, 424; the view 700 wide each way: L 58, 424 and R 1458, 424; T 758, -276 and B 758, 1124
    const onCircle = (pts, p, q) => {
      // the circle through p, q and the line's first point
      const [a] = pts;
      const D = 2 * (a[0] * (p[1] - q[1]) + p[0] * (q[1] - a[1]) + q[0] * (a[1] - p[1]));
      const sq = (v) => v[0] * v[0] + v[1] * v[1];
      const o = [(sq(a) * (p[1] - q[1]) + sq(p) * (q[1] - a[1]) + sq(q) * (a[1] - p[1])) / D, (sq(a) * (q[0] - p[0]) + sq(p) * (a[0] - q[0]) + sq(q) * (p[0] - a[0])) / D];
      const r = Math.hypot(a[0] - o[0], a[1] - o[1]);
      return Math.max(...pts.map((v) => Math.abs(Math.hypot(v[0] - o[0], v[1] - o[1]) - r)));
    };
    const bow = (pts) => {
      const a = pts[0], z = pts[pts.length - 1], l = Math.hypot(z[0] - a[0], z[1] - a[1]);
      return Math.max(...pts.map((v) => Math.abs((v[0] - a[0]) * (z[1] - a[1]) - (v[1] - a[1]) * (z[0] - a[0])) / l));
    };

    await dragOn(g, b, [300, 200], [1200, 220]);
    const level = await lastPiece(g);
    t.eq(level.tool, 'pen', 'a pen line: Gartic\'s own line is only straight');
    t.ok(near(level.pts[0], [300, 200]), 'from where the drag began');
    t.ok(onCircle(level.pts, [58, 424], [1458, 424]) < 2.5, 'nearly level: round the two points on the horizon, off by ' + onCircle(level.pts, [58, 424], [1458, 424]).toFixed(2));
    t.ok(bow(level.pts) > 60 && Math.min(...level.pts.map((v) => v[1])) < 150, 'bowed up, away from the middle: ' + bow(level.pts).toFixed(0));
    t.eq(await g.ps(() => PsOnGartic.gartic.selectedTool()), 'lin', 'the Line tool picked again after it');

    await dragOn(g, b, [400, 100], [420, 700]);
    const upright = await lastPiece(g);
    t.ok(onCircle(upright.pts, [758, -276], [758, 1124]) < 2.5, 'nearly upright: round the two points above and below, off by ' + onCircle(upright.pts, [758, -276], [758, 1124]).toFixed(2));
    t.ok(Math.min(...upright.pts.map((v) => v[0])) < 360, 'bowed left, away from the middle');

    await dragOn(g, b, [200, 150], [600, 370]);
    const ray = await lastPiece(g);
    const z = ray.pts[ray.pts.length - 1];
    const off = Math.abs((z[0] - 200) * 274 - (z[1] - 150) * 558) / Math.hypot(558, 274);
    t.ok(near(ray.pts[0], [200, 150]) && off < 2 && bow(ray.pts) < 2, 'towards the middle: straight, on its way: ' + z.map(Math.round));

    await dragOn(g, b, [200, 700], [700, 718], true);
    const free = await lastPiece(g);
    t.eq(free.tool, 'lin', 'Shift: Gartic\'s own line');
    t.ok(Math.abs(free.pts[free.pts.length - 1][1] - 718) < 3, 'where the pen went');
  },

  'tiled floor: rows of squares closer and closer to the horizon; its second point sets how deep they go': async (t) => {
    const g = t.page(await open({ storage: settings({ perspKind: 'floor' }) }));
    await g.page.click('nav.tools button[aria-label^="Perspective"]');
    await g.page.waitForTimeout(300);
    const p = await g.ps(() => PsOnGartic.perspective.points());
    t.ok(p.length === 2 && p[0][1] === p[1][1], 'the point and the one setting the depth, level: ' + JSON.stringify(p));
    t.ok((await inked(g)) > 1000, 'the floor drawn');
    const rows = await g.ps(() => PsOnGartic.perspective.floorRows());
    const gaps = rows.slice(1).map((y, i) => rows[i] - y);
    t.ok(rows.length > 6 && Math.abs(rows[0] - 848) < 0.01, 'rows from the bottom of the paper: ' + rows.length);
    t.ok(gaps.every((d, i) => d > 0 && (!i || d < gaps[i - 1])) && rows.every((y) => y > p[0][1]), 'each nearer the horizon than the last, and closer together');
    const b = await box(g);
    await g.page.mouse.click(b.l + 1300 * b.u, b.t + 500 * b.u);
    await g.page.waitForTimeout(200);
    const q = await g.ps(() => PsOnGartic.perspective.points());
    t.ok(near(q[1], [1300, 500]) && Math.abs(q[0][1] - 500) < 0.01, 'the nearest moved, the other level with it: ' + JSON.stringify(q));
    const lower = await g.ps(() => PsOnGartic.perspective.floorRows());
    await g.ps(() => PsOnGartic.perspective.reset());
    await g.page.mouse.click(b.l + 1150 * b.u, b.t + 330 * b.u);
    await g.page.waitForTimeout(200);
    const deep = await g.ps(() => PsOnGartic.perspective.floorRows());
    t.ok(deep[0] - deep[1] > gaps[0], 'the depth point nearer: deeper squares, the first row higher: ' + (deep[0] - deep[1]).toFixed(1) + ' > ' + gaps[0].toFixed(1));
    t.ok(lower.length > 3 && lower.every((y) => y > 500), 'with a lower horizon still a floor, under it');
    t.eq(await g.ps(() => __g.data.length), 0, 'nothing on Gartic\'s paper');
  },

  'tiled floor: the Line tool runs to its point, level or upright': async (t) => {
    const g = t.page(await open({ storage: settings({ perspKind: 'floor' }) }));
    await addLine(g);
    await g.ps(() => { PsOnGartic.perspective.show(true); PsOnGartic.controls.tool('lin'); });
    await g.page.waitForTimeout(400);
    const b = await box(g);
    // the point at 758, 330
    await dragOn(g, b, [300, 700], [520, 480]);
    const a = await lastPiece(g);
    const z = a.pts[a.pts.length - 1];
    const off = Math.abs((z[0] - 300) * -370 - (z[1] - 700) * 458) / Math.hypot(458, 370);
    t.eq(a.tool, 'lin', 'Gartic\'s own line');
    t.ok(off < 2, 'towards the point: ' + z.map(Math.round));
    await dragOn(g, b, [200, 780], [700, 790]);
    t.ok(Math.abs((await lastPiece(g)).pts.slice(-1)[0][1] - 780) < 2, 'level');
  },

  'with the guides on, the pen runs along them too, straight or round the fish-eye, a textured brush as well; Shift draws free': async (t) => {
    // a wobbly drag on the paper, in paper units: along from-to, off it by up to w
    const wobble = async (g, b, from, to, w, shift = false) => {
      const l = Math.hypot(to[0] - from[0], to[1] - from[1]), n = [-(to[1] - from[1]) / l, (to[0] - from[0]) / l];
      if (shift) await g.page.keyboard.down('Shift');
      await g.page.mouse.move(b.l + from[0] * b.u, b.t + from[1] * b.u);
      await g.page.mouse.down();
      for (let i = 1; i <= 16; i++) {
        const k = i / 16, o = w * Math.sin(i * 0.5);
        await g.page.mouse.move(b.l + (from[0] + (to[0] - from[0]) * k + n[0] * o) * b.u, b.t + (from[1] + (to[1] - from[1]) * k + n[1] * o) * b.u);
      }
      await g.page.mouse.up();
      if (shift) await g.page.keyboard.up('Shift');
      await g.page.waitForTimeout(1200);
    };
    const offLine = (pts, a, z) => Math.max(...pts.map((v) => Math.abs((v[0] - a[0]) * (z[1] - a[1]) - (v[1] - a[1]) * (z[0] - a[0])) / Math.hypot(z[0] - a[0], z[1] - a[1])));

    const g = t.page(await open({ storage: settings() }));
    await g.ps(() => { PsOnGartic.perspective.show(true); PsOnGartic.controls.tool('pen'); });
    await g.page.waitForTimeout(400);
    const b = await box(g);
    // towards the point at 758, 360
    await wobble(g, b, [200, 100], [500, 240], 15);
    const ray = await lastPiece(g);
    t.eq(ray.tool, 'pen', 'a pen line');
    t.ok(near(ray.pts[0], [200, 100]) && offLine(ray.pts, [200, 100], [758, 360]) < 2, 'on the guide to the point, all the way: off by ' + offLine(ray.pts, [200, 100], [758, 360]).toFixed(2));
    t.ok(Math.hypot(ray.pts.slice(-1)[0][0] - 200, ray.pts.slice(-1)[0][1] - 100) > 250, 'as far as the pen went');
    await wobble(g, b, [200, 700], [700, 700], 15, true);
    const free = await lastPiece(g);
    t.ok(offLine(free.pts, [200, 700], [700, 700]) > 8, 'Shift: where the pen went');

    // a textured brush: its fill pieces along the level guide
    await g.ps((s) => new Function('return ' + s)()(), fakeReact.toString());
    await g.ps(() => { PsOnGartic.controls.setSize(12); PsOnGartic.settings.set('brush', 'cross'); });
    await wobble(g, b, [200, 600], [800, 600], 20);
    const fill = await g.ps(() => {
      const d = __props.data.filter((p) => p[0] === 8).pop(), r = d.slice(3);
      let lo = Infinity, hi = -Infinity;
      for (let i = 0; i < r.length; i += 5) { lo = Math.min(lo, r[i + 1]); hi = Math.max(hi, r[i + 1] + r[i + 3]); }
      return [lo, hi];
    });
    t.ok(fill[1] - fill[0] < 45 && fill[0] > 570 && fill[1] < 630, 'cross-hatching kept level: ' + fill.map(Math.round));

    // the fish-eye: round the two points on the horizon
    const f = t.page(await open({ storage: settings({ perspKind: 'fish' }) }));
    await f.ps(() => { PsOnGartic.perspective.show(true); PsOnGartic.controls.tool('pen'); });
    await f.page.waitForTimeout(400);
    const fb = await box(f);
    // the circle through 300, 200 and the two points on the horizon, 58, 424 and 1458, 424: a hand
    // going round it, off by up to 10
    const o = [758, 424 + (458 * 458 + 224 * 224 - 700 * 700) / -448], r = Math.hypot(300 - o[0], 200 - o[1]);
    const from = Math.atan2(200 - o[1], 300 - o[0]), turn = 2 * (-Math.PI / 2 - from);
    await f.page.mouse.move(fb.l + 300 * fb.u, fb.t + 200 * fb.u);
    await f.page.mouse.down();
    for (let i = 1; i <= 20; i++) {
      const ang = from + (turn * i) / 20, rr = r + 10 * Math.sin(i * 0.7);
      await f.page.mouse.move(fb.l + (o[0] + rr * Math.cos(ang)) * fb.u, fb.t + (o[1] + rr * Math.sin(ang)) * fb.u);
    }
    await f.page.mouse.up();
    await f.page.waitForTimeout(1200);
    const arc = await lastPiece(f);
    const worst = Math.max(...arc.pts.map((v) => Math.abs(Math.hypot(v[0] - o[0], v[1] - o[1]) - r)));
    t.ok(arc.pts.length > 8 && near(arc.pts[0], [300, 200]) && worst < 2.5, 'round the level guide: off by ' + worst.toFixed(2));
    t.ok(arc.pts.slice(-1)[0][0] > 1100, 'as far as the pen went: ' + arc.pts.slice(-1)[0].map(Math.round));
  },

  'with the guides on, Gartic\'s Line tool runs along them; Shift draws it free': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    // the test page has no Line tool: one that picks like the others
    await g.ps(() => {
      const b = document.createElement('button');
      b.className = 'jsx-t1 tool lin pick';
      b.dataset.t = 'lin';
      b.addEventListener('click', () => { __g.tool = 'lin'; document.querySelectorAll('.thickness')[1].click(); });
      document.querySelector('.tools .tool.dropper').before(b);
    });
    await g.ps(() => { PsOnGartic.perspective.show(true); PsOnGartic.controls.tool('lin'); });
    await g.page.waitForTimeout(400);
    t.eq(await g.ps(() => PsOnGartic.gartic.selectedTool()), 'lin', 'Line picked');
    const b = await box(g);
    const draw = async (from, to, shift) => {
      if (shift) await g.page.keyboard.down('Shift');
      await g.page.mouse.move(b.l + from[0] * b.u, b.t + from[1] * b.u);
      await g.page.mouse.down();
      for (let i = 1; i <= 8; i++) await g.page.mouse.move(b.l + (from[0] + (to[0] - from[0]) * i / 8) * b.u, b.t + (from[1] + (to[1] - from[1]) * i / 8) * b.u);
      await g.page.mouse.up();
      if (shift) await g.page.keyboard.up('Shift');
      await g.page.waitForTimeout(900);
    };
    const last = () => g.ps(() => {
      const c = PsOnGartic.gartic.canvas().getBoundingClientRect(), u = c.height / 848;
      const d = __g.data[__g.data.length - 1];
      const pts = d.slice(2).map(([x, y]) => [(x - c.left) / u, (y - c.top) / u]);
      return { tool: d[0], first: pts[0], end: pts[pts.length - 1] };
    });
    // towards the point at 758, 360: off by a few degrees, put on it
    await draw([200, 100], [500, 262]);
    const a = await last();
    const off = (p) => Math.abs((p[0] - 200) * 260 - (p[1] - 100) * 558) / Math.hypot(558, 260);
    t.eq(a.tool, 'lin', 'a line of Gartic\'s');
    t.ok(near(a.first, [200, 100]) && off(a.end) < 2, 'its end on the guide: ' + a.end.map(Math.round));
    // nearly level: level
    await draw([200, 600], [700, 618]);
    const c = await last();
    t.ok(Math.abs(c.end[1] - 600) < 2, 'level: ' + c.end.map(Math.round));
    await draw([200, 700], [700, 718], true);
    const d = await last();
    t.ok(Math.abs(d.end[1] - 718) < 3, 'Shift: where the pen went: ' + d.end.map(Math.round));
  },
};
