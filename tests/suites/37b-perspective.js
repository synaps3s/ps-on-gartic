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
    t.eq(got, [['one', 1], ['two', 2], ['threeUp', 3], ['threeDown', 3], ['iso', 1]], 'points per kind');
    await g.ps(() => PsOnGartic.settings.set('perspKind', 'threeUp'));
    const p = await g.ps(() => PsOnGartic.perspective.points());
    t.ok(p[2][1] > 700 && p[0][1] === p[1][1], 'from above: the third point low, the other two level');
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
