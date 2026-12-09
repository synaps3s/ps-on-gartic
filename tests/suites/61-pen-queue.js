// pen/engine.js while lines are still going out: what waits for them, and what Gartic does meanwhile.
// The fake Gartic is given, test by test, what the real one does (pages/draw-*.js, build
// 7ZN9U_-DiX_eLmlWfyVr6): re-rendering a moment after a change, the dropper while Alt is held,
// panning while Space is held, Animation without filled shapes, React not re-rendering for a
// size it already has, a size prop on two fiber copies.

const lib = require('../lib');
// the paper as wide as these lines' sizes were measured on: one column of tools
const open = (o = {}) => lib.open({ height: 1000, ...o });

// React renders a couple of frames after a change, not in the same task
const slowRender = () => { window.queueMicrotask = (fn) => setTimeout(fn, 30); };

// Alt held: the dropper (draw page: keydown 18 -> dropper, keyup -> the tool from before)
const altDropper = () => {
  window.queueMicrotask = (fn) => setTimeout(fn, 30);
  let was = null;
  window.__alt = [];
  document.addEventListener('keydown', (e) => {
    if (e.keyCode !== 18 || e.repeat || was !== null) return;
    window.__alt.push(['down', __g.data.length]);
    was = __g.tool;
    document.querySelector('.tool.dropper').click();
  });
  document.addEventListener('keyup', (e) => {
    if (e.keyCode !== 18 || !was) return;
    window.__alt.push(['up', __g.data.length]);
    document.querySelector('.tool.' + was).click();
    was = null;
  });
};

// Space held on a zoomed paper: Gartic's mousedown pans instead of drawing, moving the paper by
// movementX/Y (none on a made-up event: the position goes NaN). Its 'grab' cursor shows the mode.
const spaceKeys = () => {
  window.queueMicrotask = (fn) => setTimeout(fn, 30);
  const pan = window.__pan = { h: false, zoom: 1, x: 0, nan: false, spaces: [], moved: 0 };
  const box = () => document.querySelector('.drawingContainer');
  window.addEventListener('keydown', (e) => {
    if (e.keyCode === 187) pan.zoom += 0.4;
    if (e.keyCode === 32 && !__g.cur && pan.zoom !== 1) { pan.spaces.push(__g.data.length); pan.h = true; box().style.cursor = 'grab'; }
  });
  window.addEventListener('keyup', (e) => { if (e.keyCode === 32) { pan.h = false; box().style.cursor = ''; } });
};
// put over pen/engine.js's own catch of the mousedown, so the engine calls this one too. As in
// pages/draw: "grabbing" while it moves, and "grab" put back on mouseup, Space held or not
const panOnMousedown = () => {
  const pan = window.__pan;
  const add = EventTarget.prototype.addEventListener, remove = EventTarget.prototype.removeEventListener;
  const wrapped = new WeakMap();
  EventTarget.prototype.addEventListener = function (type, fn, opts) {
    if (type === 'mousedown' && this instanceof Element && this.classList.contains('drawingContainer')) {
      const own = fn;
      fn = function (t) {
        if (!(pan.h && pan.zoom !== 1)) return own.call(this, t);
        const move = (e) => { pan.x -= e.movementX; pan.moved++; if (Number.isNaN(pan.x)) pan.nan = true; this.style.cursor = 'grabbing'; };
        const up = () => { this.style.cursor = 'grab'; remove.call(document, 'mousemove', move); remove.call(document, 'mouseup', up); };
        document.addEventListener('mousemove', move);
        document.addEventListener('mouseup', up);
      };
      wrapped.set(own, fn);
    }
    return add.call(this, type, fn, opts);
  };
  EventTarget.prototype.removeEventListener = function (type, fn, opts) { return remove.call(this, type, wrapped.get(fn) || fn, opts); };
  document.querySelector('.thickness.sel').click(); // a render: Gartic adds its mousedown again
};
async function openPanning() {
  const g = await open({ before: spaceKeys });
  await g.ps(panOnMousedown);
  await g.page.waitForTimeout(200);
  return g;
}

// Animation games: no filled rectangle, ellipse or bucket, and their keys do nothing
const animation = () => {
  document.addEventListener('keydown', (e) => { if ([85, 67, 70].includes(e.keyCode)) e.stopImmediatePropagation(); }, true);
  document.addEventListener('DOMContentLoaded', () => { for (const s of ['.tool.rec', '.tool.ell']) { const b = document.querySelector(s); if (b) b.remove(); } });
};

const paper = (g) => g.ps(() => { const r = document.querySelector('.draw .core').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
const sizes = (g) => g.ps(() => __g.data.map((d) => d[1]));

async function idle(g) {
  for (let i = 0; i < 80 && (await g.ps(() => PsOnGartic.pen.busy())); i++) await g.page.waitForTimeout(100);
  await g.page.waitForTimeout(300);
}

async function drag(g, from, to, { steps = 16, button = 'left' } = {}) {
  const p = await paper(g);
  await g.page.mouse.move(p.x + from[0], p.y + from[1]);
  await g.page.mouse.down({ button });
  for (let i = 1; i <= steps; i++) await g.page.mouse.move(p.x + from[0] + (to[0] - from[0]) * i / steps, p.y + from[1] + (to[1] - from[1]) * i / steps);
  await g.page.mouse.up({ button });
}

// a tablet pen through Chrome's own input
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
}

const TAPERED = [3, 5, 8, 10, 12, 10, 8, 5, 3];

module.exports = {
  'Z then Done at once: Done waits for the undo': async (t) => {
    const g = t.page(await open({ before: slowRender }));
    await drag(g, [100, 150], [580, 150]);
    await idle(g);
    t.eq((await sizes(g)).length, 9, 'a tapered line');
    const r = await g.ps(async () => {
      PsOnGartic.pen.undo();
      const busy = PsOnGartic.pen.busy();
      const seen = await new Promise((res) => PsOnGartic.pen.run(() => res(__g.data.length)));
      return { busy, seen };
    });
    t.eq(r.busy, true, 'busy while the undo is queued');
    t.eq(r.seen, 0, 'what comes after Z finds the line gone');
  },

  'Alt right after a line: the dropper waits for the rest of it': async (t) => {
    const g = t.page(await open({ before: altDropper, storage: { 'ps-on-gartic:settings': JSON.stringify({ symmetryAxis: 'v' }) } }));
    await g.ps(() => PsOnGartic.pen.setSymmetry(true));
    await drag(g, [80, 120], [360, 232], { steps: 14 });
    await g.page.keyboard.down('Alt');
    await g.page.waitForTimeout(1500);
    await g.page.keyboard.up('Alt');
    await idle(g);
    t.eq(await sizes(g), [...TAPERED, ...TAPERED], 'the line and its mirror, whole');
    t.eq(await g.ps(() => __alt), [['down', 18], ['up', 18]], 'Gartic got Alt after them, then its release');
    t.eq(await g.ps(() => __g.tool), 'pen', 'back on the pen');
  },

  'Space right after a line on a zoomed paper: the pan waits, and no line comes from it': async (t) => {
    const g = t.page(await openPanning());
    await g.ps(() => PsOnGartic.zoom.zoomIn());
    await drag(g, [80, 150], [480, 150]);
    await g.page.keyboard.down('Space');
    // dragging to pan, while the line is still going out
    await drag(g, [300, 300], [420, 340], { steps: 6 });
    await g.page.keyboard.up('Space');
    await idle(g);
    t.eq(await sizes(g), TAPERED, 'the line whole, nothing from the drag');
    t.eq(await g.ps(() => __pan.spaces), [9], 'Gartic got Space once the line was out');
    t.eq(await g.ps(() => __pan.nan), false, 'Gartic\'s pan never got a made-up event');
  },

  'Space held when a line comes from a tool: it waits for the pan to end': async (t) => {
    const g = t.page(await openPanning());
    await g.ps(() => PsOnGartic.zoom.zoomIn());
    await g.page.keyboard.down('Space');
    await g.page.waitForTimeout(100);
    const drawn = g.ps(() => PsOnGartic.pen.drawAction([{ tool: 'pen', color: '#000000', op: 10, size: 12, pts: [[400, 300], [500, 320], [600, 360]] }]));
    await g.page.waitForTimeout(600);
    t.eq(await g.ps(() => __g.data.length), 0, 'nothing while Space is held');
    await g.page.keyboard.up('Space');
    t.eq(await drawn, 1, 'drawn once it is let go');
    t.eq(await g.ps(() => __pan.nan), false, 'Gartic\'s pan never got a made-up event');
  },

  'the hand left on while lines go out: it is put down and the lines are drawn': async (t) => {
    const g = t.page(await openPanning());
    await g.ps(() => { PsOnGartic.zoom.zoomIn(); PsOnGartic.zoom.setHand(true); });
    t.eq(await g.ps(() => PsOnGartic.pen.panning()), true, 'panning');
    const n = await g.ps(() => PsOnGartic.pen.drawAction([{ tool: 'pen', color: '#000000', op: 10, size: 12, pts: [[400, 300], [500, 320], [600, 360]] }]));
    t.eq(n, 1, 'drawn');
    t.eq(await g.ps(() => [PsOnGartic.zoom.hand(), __pan.nan]), [false, false], 'hand off, pan untouched');
  },

  'middle button on a zoomed paper pans, even with a line going out or the paper turned': async (t) => {
    for (const how of ['idle', 'sending', 'turned']) {
      const g = t.page(await openPanning());
      await g.ps(() => PsOnGartic.zoom.zoomIn());
      if (how === 'turned') await g.ps(() => PsOnGartic.rotate.set(15));
      await g.page.waitForTimeout(300);
      if (how === 'sending') await drag(g, [80, 120], [480, 120]);
      const before = how === 'sending' ? 9 : 0;
      await drag(g, [380, 300], [500, 340], { steps: 8, button: 'middle' });
      await idle(g);
      const r = await g.ps(() => ({ spaces: __pan.spaces.length, moved: __pan.moved, nan: __pan.nan, n: __g.data.length }));
      t.eq([r.spaces, r.nan, r.n], [1, false, before], how + ': Gartic panned, no line from the middle button');
      t.ok(r.moved > 0, how + ': the paper moved');
      if (how === 'sending') t.eq(await sizes(g), TAPERED, 'the line went out whole after the pan');
      await g.close();
    }
  },

  'after a pan with the middle button, or with Space let go first, the hand goes and the pen draws with pressure': async (t) => {
    for (const how of ['middle', 'space first']) {
      const g = t.page(await openPanning());
      await g.ps(() => PsOnGartic.zoom.zoomIn());
      await g.page.waitForTimeout(300);
      if (how === 'middle') await drag(g, [380, 300], [500, 340], { steps: 8, button: 'middle' });
      else {
        const p = await paper(g);
        await g.page.keyboard.down('Space');
        await g.page.mouse.move(p.x + 380, p.y + 300);
        await g.page.mouse.down();
        await g.page.mouse.move(p.x + 480, p.y + 330, { steps: 6 });
        await g.page.keyboard.up('Space');
        await g.page.mouse.up();
      }
      await g.page.waitForTimeout(300);
      t.eq(await g.ps(() => [document.querySelector('.drawingContainer').style.cursor, PsOnGartic.pen.panning()]), ['', false], how + ': the hand is gone, no pan left on');
      const p = await paper(g);
      await penStroke(g, [p.x + 100, p.y + 150], [p.x + 600, p.y + 250], [0.3, 0.5, 0.8, 1, 1, 1, 0.8, 0.5, 0.3]);
      await idle(g);
      const pen = await sizes(g);
      t.ok(pen.length >= 3 && new Set(pen).size > 1, how + ': the pen stroke, with pressure: ' + pen.join(' '));
      await g.close();
    }
  },

  'Gartic\'s zoom right after pen up: the rest of the line and its mirror land where they were drawn': async (t) => {
    const runs = [];
    for (const zoom of [false, true]) {
      const g = t.page(await open({ before: slowRender, storage: { 'ps-on-gartic:settings': JSON.stringify({ symmetryAxis: 'v' }) } }));
      await g.ps(() => PsOnGartic.pen.setSymmetry(true));
      await drag(g, [80, 120], [360, 120], { steps: 14 });
      if (zoom) await g.ps(() => { document.querySelector('.draw .core .drawing').style.transform = 'translate(-60px,-40px) scale(1.4)'; });
      await idle(g);
      runs.push(await g.ps(() => __sent.map(([, d]) => d).filter((d) => d.startsWith('42[2,7,')).map((d) => JSON.parse(d.slice(2))[2]).filter((m) => m.d === 3).map((m) => [m.v[3], m.v[4]])));
      await g.close();
    }
    t.eq(runs[1].length, runs[0].length, 'as many pieces (' + runs[0].length + ')');
    t.ok(runs[0].every(([x, y], i) => runs[1][i] && Math.abs(runs[1][i][0] - x) <= 1 && Math.abs(runs[1][i][1] - y) <= 1), 'in the same place on the paper: ' + JSON.stringify(runs[1]));
  },

  'Animation: 8-bit and filled shapes don\'t turn into pen dashes': async (t) => {
    const g = t.page(await open({ before: animation, storage: { 'ps-on-gartic:settings': JSON.stringify({ ends: 'off', smoothing: 'off' }) } }));
    await g.ps(() => PsOnGartic.settings.set('brush', 'pixel'));
    await g.page.waitForTimeout(300);
    await drag(g, [100, 150], [280, 222], { steps: 6 });
    await idle(g);
    const drawn = await g.ps(() => __g.data.map((d) => [d[0], d.length - 2]));
    t.eq(drawn.length, 1, '8-bit is one plain line here: ' + JSON.stringify(drawn));
    t.ok(drawn.every(([tool, n]) => tool === 'pen' && n > 2), 'along the stroke');
    await g.ps(() => PsOnGartic.settings.set('brush', 'pen'));
    const n = await g.ps(() => PsOnGartic.pen.drawAction([
      { tool: 'rec', color: '#000000', op: 10, size: 12, pts: [[400, 300], [460, 340]] },
      { tool: 'pen', color: '#000000', op: 10, size: 12, pts: [[400, 400], [460, 420]] },
    ]));
    t.eq(n, 1, 'a filled rectangle is left out, the pen line drawn');
    t.eq(await g.ps(() => __g.data.slice(1).map((d) => [d[0], d.length - 2])), [['pen', 2]], 'no rectangle as a pen dash');
  },

  'a size key while a line is going out: the line keeps its sizes, the new one comes after': async (t) => {
    for (const delay of [0, 40]) {
      const g = t.page(await open({ before: slowRender }));
      await drag(g, [100, 150], [580, 150]);
      await g.page.waitForTimeout(delay);
      await g.page.keyboard.press('5');
      await idle(g);
      t.eq(await sizes(g), TAPERED, delay + ' ms after pen up: the line as drawn');
      t.eq(await g.ps(() => [__g.size, PsOnGartic.controls.size()]), [36, 36], 'then size 36');
      await g.close();
    }
  },

  'a size from the bar while a line is going out waits for it too': async (t) => {
    const g = t.page(await open({ before: slowRender }));
    await drag(g, [100, 150], [580, 150]);
    await g.ps(() => PsOnGartic.controls.setSize(36));
    t.eq(await g.ps(() => PsOnGartic.controls.size()), 36, 'the bar shows it at once');
    await idle(g);
    t.eq(await sizes(g), TAPERED, 'the line as drawn');
    t.eq(await g.ps(() => __g.size), 36, 'then Gartic has 36');
  },

  'a colour key with the pen down: the whole stroke in the colour it began with': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ colourKeys: true, recentColours: ['#0050CD'] }) } }));
    const p = await paper(g);
    await g.page.mouse.move(p.x + 100, p.y + 200);
    await g.page.mouse.down();
    for (let i = 1; i <= 12; i++) { await g.page.mouse.move(p.x + 100 + i * 25, p.y + 200); await g.page.waitForTimeout(16); }
    await g.page.keyboard.press('Shift+Digit1');
    for (let i = 13; i <= 24; i++) { await g.page.mouse.move(p.x + 100 + i * 25, p.y + 200); await g.page.waitForTimeout(16); }
    await g.page.mouse.up();
    await idle(g);
    const colours = await g.ps(() => [...new Set(__g.data.map((d) => d.color))]);
    t.eq(colours, ['#cc0044'], 'one colour');
    t.eq(await g.ps(() => __g.color), '#0050cd', 'the new one after it');
  },

  'tablet with no size picked: pressure goes up to the size Gartic shows, and stays there': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ ends: 'off', smoothing: 'off' }) } }));
    t.eq(await g.ps(() => Math.max(...PsOnGartic.pen.pressureSizes())), 12, 'up to 12');
    const p = await paper(g);
    await penStroke(g, [p.x + 100, p.y + 150], [p.x + 600, p.y + 250], [0.3, 0.5, 0.8, 1, 1, 1, 0.8, 0.5, 0.3]);
    await idle(g);
    const pen = await sizes(g);
    t.ok(pen.length >= 2 && Math.max(...pen) === 12, 'the pen stroke: ' + pen.join(' '));
    t.eq(await g.ps(() => __g.size), 12, 'Gartic back on 12');
    await drag(g, [100, 400], [400, 400], { steps: 10 });
    await idle(g);
    t.eq((await sizes(g)).slice(pen.length), [12], 'a mouse line after it: 12');
  },

  'a right-button line queued behind tapered ones: in the picked size, and Gartic left on it': async (t) => {
    const g = t.page(await open({ before: slowRender }));
    await drag(g, [100, 100], [580, 100]);
    await drag(g, [100, 200], [580, 200]);
    await drag(g, [100, 300], [580, 300], { button: 'right' });
    await idle(g);
    t.eq((await sizes(g)).slice(18), [12], 'the plain line');
    t.eq(await g.ps(() => __g.size), 12, 'Gartic on 12');
  },

  'a size without a button, then a line at once: no wait for a re-render that won\'t come': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ ends: 'off', smoothing: 'medium' }) } }));
    await g.ps(() => {
      // React keeps the same state without rendering again
      for (const el of document.querySelectorAll('.thickness')) {
        const props = el.__reactFiber$mock.return.memoizedProps, own = props.onChangeThickness;
        props.onChangeThickness = (n) => { if (n !== __g.size) own(n); };
      }
      window.__down = null;
      let cur = null;
      Object.defineProperty(__g, 'cur', { get: () => cur, set: (v) => { cur = v; if (v && !window.__down) window.__down = performance.now(); } });
      addEventListener('pointerdown', () => { window.__pd = performance.now(); }, true);
    });
    await g.ps(() => PsOnGartic.controls.setSize(7));
    await g.page.waitForTimeout(300);
    await drag(g, [100, 100], [340, 100], { steps: 8 });
    await idle(g);
    const wait = await g.ps(() => Math.round(window.__down - window.__pd));
    t.ok(wait < 400, 'Gartic had the pen down ' + wait + ' ms after it touched');
    t.eq(await sizes(g), [7], 'size 7');
  },

  'problems for health: Gartic\'s mousedown never caught on the paper': async (t) => {
    const g = t.page(await open({ before: () => {
      document.addEventListener('readystatechange', () => {
        const d = document.querySelector('.drawing');
        if (d) { d.classList.remove('drawing'); d.classList.add('canvasArea'); d.style.cssText = 'display:flex;flex:1;position:relative'; }
      });
    } }));
    t.eq(await g.ps(() => PsOnGartic.pen.problems()), [], 'nothing before trying');
    await drag(g, [120, 120], [420, 160]);
    await g.page.waitForTimeout(500);
    t.eq(await g.ps(() => PsOnGartic.pen.problems()), ['hook'], 'hook, after a try');
    const ok = t.page(await open());
    await drag(ok, [120, 120], [420, 160]);
    await idle(ok);
    t.eq(await ok.ps(() => PsOnGartic.pen.problems()), [], 'none on a working page');
  },

  'no onChangeThickness: health is told, and tapered ends use Gartic\'s own sizes': async (t) => {
    const g = t.page(await open());
    await g.ps(() => { for (const el of document.querySelectorAll('.thickness')) { const p = el.__reactFiber$mock.return.memoizedProps; p.onSize = p.onChangeThickness; delete p.onChangeThickness; } });
    await drag(g, [100, 150], [580, 150]);
    await idle(g);
    const got = await sizes(g);
    t.ok(got.every((s) => [4, 12, 20, 28, 36, 44, 52, 60, 68].includes(s)), 'only Gartic\'s sizes: ' + got.join(' '));
    t.ok(got.includes(12) && got.length >= 3 && got.length <= 5, 'thin ends and the middle, not a row of 4s');
    t.ok((await g.ps(() => PsOnGartic.pen.problems())).includes('thickness'), 'thickness reported');
    t.eq(await g.ps(() => PsOnGartic.pen.pressureSizes().every((s) => [4, 12].includes(s))), true, 'pressure too');
  },

  // Gartic numbers its own pieces with a counter it raises past the last id in its data only when
  // it renders that data, and adds its mousedown again right after
  'a line right after a bucket fill waits for Gartic to take the fill in': async (t) => {
    const g = t.page(await open());
    await g.ps(() => {
      const ws = new EventTarget();
      Object.setPrototypeOf(ws, WebSocket.prototype);
      Object.defineProperty(ws, 'readyState', { value: 1 });
      window.__rendered = true;
      const props = {
        data: [],
        setData(fn) {
          props.data = fn(props.data);
          window.__rendered = false;
          setTimeout(() => { window.__rendered = true; document.querySelector('.thickness.sel').click(); }, 30);
        },
        emit(d, v) { ws.send('42[2,7,' + JSON.stringify({ t: 0, d, v }) + ']'); },
      };
      document.querySelector('.drawingContainer canvas').__reactFiber$test = { memoizedProps: props, return: null };
      window.__downs = [];
      let cur = null;
      Object.defineProperty(__g, 'cur', { get: () => cur, set: (v) => { cur = v; if (v) window.__downs.push(window.__rendered); } });
    });
    const n = await g.ps(() => PsOnGartic.pen.sendPieces([
      [8, 0, ['#cc0044', 10], 100, 100, 40, 1, 0],
      [1, 0, ['#cc0044', 12, 10], 200, 200, 30, 10],
      [8, 0, ['#cc0044', 10], 300, 100, 40, 1, 0],
      [1, 0, ['#cc0044', 12, 10], 400, 200, 30, 10],
    ]));
    t.eq(n, 4, 'all four');
    t.eq(await g.ps(() => __downs), [true, true], 'each line began after Gartic had rendered the fill');
  },

  'actions queued and dropped by a new turn still answer': async (t) => {
    const g = t.page(await open({ before: slowRender }));
    const r = await g.ps(async () => {
      const out = [];
      const line = (y) => [{ tool: 'pen', color: '#000000', op: 10, size: 12, pts: [[300, y], [500, y], [600, y + 40]] }];
      const all = [
        PsOnGartic.pen.drawAction(line(300)),
        PsOnGartic.pen.sendPieces([[1, 0, ['#000000', 12, 10], 100, 100, 50, 20]]),
        PsOnGartic.pen.drawAction(line(400)),
      ].map((p, i) => p.then((n) => { out[i] = n; }));
      __newTurn();
      await Promise.race([Promise.all(all), new Promise((res) => setTimeout(res, 5000))]);
      return { out, busy: PsOnGartic.pen.busy() };
    });
    t.ok(r.out.length === 3 && r.out.every((n) => typeof n === 'number'), 'all three answered: ' + JSON.stringify(r.out));
    t.eq(r.out.slice(1), [0, 0], 'nothing sent for the ones dropped');
    t.eq(r.busy, false, 'not busy');
  },
};
