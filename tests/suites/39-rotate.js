// gartic/rotate.js: the paper's view turned; what's drawn lands on the paper where the pen was

const { open } = require('../lib');

const settings = (more) => ({ 'ps-on-gartic:settings': JSON.stringify({ ends: 'off', smoothing: 'off', penPressure: false, ...more }) });
const fakeReact = () => {
  const props = {
    data: [],
    setData(fn) { props.data = fn(props.data); },
    emit(d, v) { const ws = new EventTarget(); Object.setPrototypeOf(ws, WebSocket.prototype); Object.defineProperty(ws, 'readyState', { value: 1 }); ws.send('42[2,7,' + JSON.stringify({ t: 0, d, v }) + ']'); },
  };
  document.querySelector('.drawingContainer canvas').__reactFiber$test = { memoizedProps: props, return: null };
  window.__props = props;
};
// paper points to where they are on screen with the paper turned
const onScreen = (g, pts) => g.ps((list) => {
  const r = PsOnGartic.rotate.layoutRect(PsOnGartic.gartic.canvas()), u = r.height / 848;
  return list.map(([x, y]) => PsOnGartic.rotate.toClient(r.left + x * u, r.top + y * u));
}, pts);
async function drag(g, pts, steps = 6) {
  const s = await onScreen(g, pts);
  await g.page.mouse.move(...s[0]);
  await g.page.mouse.down();
  for (const p of s.slice(1)) await g.page.mouse.move(...p, { steps });
  await g.page.mouse.up();
  await g.page.waitForTimeout(1200);
}

module.exports = {
  'turned 30°: a line drawn along the paper reaches Gartic straight on the paper': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await g.ps(() => PsOnGartic.rotate.set(30));
    await g.page.waitForTimeout(400);
    t.ok((await g.ps(() => PsOnGartic.gartic.core().style.transform)).startsWith('rotate(30deg)'), 'the paper turned (and made smaller to fit)');
    t.ok((await g.page.locator('.paperbar .zoom-level').nth(1).innerText()).includes('30°'), 'the bar says how much');
    await drag(g, [[300, 300], [750, 300], [1200, 300]]);
    // the fake Gartic keeps the points it was given, measured as Gartic does from the canvas's box
    const got = await g.ps(() => {
      const box = PsOnGartic.gartic.canvas().getBoundingClientRect(), u = PsOnGartic.rotate.layoutRect(PsOnGartic.gartic.canvas()).height / 848;
      const line = __g.data[0];
      const pts = line.slice(2).map(([x, y]) => [Math.round((x - box.left) / u), Math.round((y - box.top) / u)]);
      return { n: __g.data.length, first: pts[0], last: pts[pts.length - 1], ys: Math.max(...pts.map((p) => Math.abs(p[1] - 300))) };
    });
    t.eq(got.n, 1, 'one line');
    t.ok(Math.abs(got.first[0] - 300) <= 3 && Math.abs(got.first[1] - 300) <= 3, 'starts where the pen started on the paper: ' + got.first);
    t.ok(Math.abs(got.last[0] - 1200) <= 3 && Math.abs(got.last[1] - 300) <= 3, 'ends where it stopped: ' + got.last);
    t.ok(got.ys <= 3, 'straight along the paper');
  },

  'turned: the lasso and the bucket land where the pen was': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await g.ps((s) => new Function('return ' + s)()(), fakeReact.toString());
    await g.ps(() => PsOnGartic.rotate.set(-45));
    await g.page.waitForTimeout(400);
    await g.page.keyboard.press('a');
    await drag(g, [[400, 200], [800, 200], [800, 500], [400, 500], [400, 210]], 4);
    const box = await g.ps(() => {
      const f = __props.data.filter((p) => p[0] === 8)[0];
      const xs = [], ys = [];
      for (let i = 3; i < f.length; i += 5) { xs.push(f[i], f[i] + f[i + 2]); ys.push(f[i + 1]); }
      return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    });
    t.ok(Math.abs(box[0] - 400) <= 4 && Math.abs(box[1] - 200) <= 4 && Math.abs(box[2] - 800) <= 4 && Math.abs(box[3] - 500) <= 4, 'the lasso\'s box on the paper: ' + box);
  },

  'keys turn it, the desk hides Gartic\'s notebook round it, Classic puts it straight': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await g.page.keyboard.press('Shift+BracketRight');
    await g.page.keyboard.press('Shift+BracketRight');
    t.eq(await g.ps(() => PsOnGartic.rotate.angle()), 30, 'Shift + ] twice: 30°');
    await g.page.waitForTimeout(500);
    const desk = await g.ps(() => { const d = document.querySelector('ps-on-gartic').shadowRoot.querySelector('.turn-desk'); return { shown: !d.classList.contains('hidden'), clip: getComputedStyle(d).clipPath.startsWith('polygon(evenodd'), t1: d.style.getPropertyValue('--t1x') !== '' }; });
    t.eq(desk, { shown: true, clip: true, t1: true }, 'the desk round the turned paper');
    await g.page.keyboard.press('Shift+BracketLeft');
    t.eq(await g.ps(() => PsOnGartic.rotate.angle()), 15, 'Shift + [: back 15°');
    await g.page.keyboard.press('Shift+Digit0');
    t.eq(await g.ps(() => PsOnGartic.rotate.angle()), 0, 'Shift + 0: straight');
    t.eq(await g.ps(() => PsOnGartic.gartic.core().style.transform), '', 'nothing left on the paper');
    await g.ps(() => PsOnGartic.rotate.set(90));
    await g.ps(() => PsOnGartic.settings.set('mode', 'classic'));
    await g.page.waitForTimeout(700);
    t.eq(await g.ps(() => PsOnGartic.rotate.angle()), 0, 'Classic: straight again');
  },

  'mirrored: the view flips on screen only, a line lands where the pen was on the paper, the ring too': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await g.page.click('.paperbar button[aria-label^="Mirror the view"]');
    await g.page.waitForTimeout(400);
    t.ok((await g.ps(() => PsOnGartic.gartic.core().style.transform)).includes('scaleX(-1)'), 'the paper mirrored');
    t.ok(await g.page.locator('.paperbar button.on[aria-label^="Mirror the view"]').isVisible(), 'its button lit');
    const box = await g.ps(() => { const b = PsOnGartic.gartic.canvas().getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, u: b.height / 848 }; });
    // on screen, paper x seen from the right
    const at = (x, y) => [box.r - x * box.u, box.t + y * box.u];
    await g.page.mouse.move(...at(200, 200));
    await g.page.waitForTimeout(100);
    const ring = await g.ps(() => __g.hover);
    t.ok(ring && Math.abs(ring[0] - (box.l + 200 * box.u)) < 2 && Math.abs(ring[1] - (box.t + 200 * box.u)) < 2, 'Gartic\'s ring under the pen: ' + JSON.stringify(ring));
    await g.page.mouse.move(...at(300, 300));
    await g.page.mouse.down();
    for (let i = 1; i <= 6; i++) await g.page.mouse.move(...at(300 + i * 150, 300));
    await g.page.mouse.up();
    await g.page.waitForTimeout(1200);
    const got = await g.ps(() => {
      const b = PsOnGartic.gartic.canvas().getBoundingClientRect(), u = b.height / 848;
      const pts = __g.data[0].slice(2).map(([x, y]) => [Math.round((x - b.left) / u), Math.round((y - b.top) / u)]);
      return { first: pts[0], last: pts[pts.length - 1] };
    });
    t.ok(Math.abs(got.first[0] - 300) <= 3 && Math.abs(got.first[1] - 300) <= 3, 'starts where the pen started on the paper: ' + got.first);
    t.ok(Math.abs(got.last[0] - 1200) <= 3 && Math.abs(got.last[1] - 300) <= 3, 'ends where it stopped: ' + got.last);
    await g.page.keyboard.press('Shift+M');
    await g.page.waitForTimeout(300);
    t.ok(!(await g.ps(() => PsOnGartic.rotate.mirrored())), 'Shift + M: back');
    t.ok(!(await g.ps(() => PsOnGartic.gartic.core().style.transform)).includes('scaleX'), 'nothing left on the paper');
    await g.page.keyboard.press('Shift+M');
    await g.ps(() => PsOnGartic.settings.set('mode', 'classic'));
    await g.page.waitForTimeout(700);
    t.ok(!(await g.ps(() => PsOnGartic.rotate.mirrored())), 'Classic: as it is');
  },
};
