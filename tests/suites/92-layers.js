// Waiting layers: kept on your screen, sent on top at Done, by hand or before the time runs out

const { open } = require('../lib');

const settings = (more) => ({ 'ps-on-gartic:settings': JSON.stringify({ ends: 'off', smoothing: 'low', ...more }) });
const paper = (g) => g.ps(() => { const r = document.querySelector('.draw .core').getBoundingClientRect(); return { x: r.left, y: r.top }; });
const drawMessages = (g) => g.ps(() => __sent.filter(([, d]) => d.startsWith('42[2,7,')).length);
const inked = (g, id) => g.ps((cid) => {
  const c = document.getElementById(cid);
  if (!c) return 0;
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++;
  return n;
}, 'ps-layer-' + id);

async function line(g, from, to, steps = 14) {
  const p = await paper(g);
  await g.page.mouse.move(p.x + from[0], p.y + from[1]);
  await g.page.mouse.down();
  for (let i = 1; i <= steps; i++) await g.page.mouse.move(p.x + from[0] + (to[0] - from[0]) * i / steps, p.y + from[1] + (to[1] - from[1]) * i / steps);
  await g.page.mouse.up();
  await g.page.waitForTimeout(900);
}

async function newLayer(g) {
  await g.page.click('.layers-section h2 .btn');
  await g.page.waitForTimeout(200);
  return g.ps(() => PsOnGartic.settings.get('layer'));
}

// the mock has no Done button: add one that records when it's pressed
const doneButton = (g) => g.ps(() => {
  const b = document.createElement('div');
  b.className = 'bottom';
  b.innerHTML = '<div class="content-button"><button>Done</button></div>';
  b.querySelector('button').addEventListener('click', () => { window.__doneAt = __sent.length; });
  document.querySelector('.draw').append(b);
});

// the mock isn't React: fake the canvas props Gartic's has (data, setData, emit), for fill pieces
const fakeReact = () => {
  const props = {
    data: [],
    setData(fn) { props.data = fn(props.data); },
    emit(d, v) { const ws = new EventTarget(); Object.setPrototypeOf(ws, WebSocket.prototype); Object.defineProperty(ws, 'readyState', { value: 1 }); ws.send('42[2,7,' + JSON.stringify({ t: 0, d, v }) + ']'); },
  };
  document.querySelector('.drawingContainer canvas').__reactFiber$test = { memoizedProps: props, return: null };
  window.__props = props;
};

// the same with one socket; upload: bytes a second the line takes, seen in bufferedAmount (0: no limit)
const fakeCanvas = (upload) => {
  const ws = new EventTarget();
  Object.setPrototypeOf(ws, WebSocket.prototype);
  Object.defineProperty(ws, 'readyState', { value: 1 });
  if (upload) {
    let backlog = 0, at = performance.now();
    const drain = () => { const now = performance.now(); backlog = Math.max(0, backlog - ((now - at) / 1000) * upload); at = now; };
    Object.defineProperty(ws, 'bufferedAmount', { get: () => { drain(); return backlog; } });
    const push = __sent.push;
    __sent.push = function (x) { drain(); backlog += x[1].length; return push.apply(this, arguments); };
  }
  const props = { data: [], setData(fn) { props.data = fn(props.data); }, emit(d, v) { ws.send('42[2,7,' + JSON.stringify({ t: 0, d, v }) + ']'); } };
  document.querySelector('.drawingContainer canvas').__reactFiber$test = { memoizedProps: props, return: null };
  window.__ws = ws;
  ws.send('40');
};

// n fills of about kb KB kept on the waiting layer picked, as the brushes keep theirs
const keepFills = (g, n, kb) => g.ps(([count, size]) => {
  const fill = (k) => { const v = [8, 0, ['#ff0000', 10]]; for (let i = 0; i < size * 70; i++) v.push(20 + k * 8, 100 + (i % 600), 6, 1, 0); return v; };
  return new Promise((res) => PsOnGartic.pen.action(async () => { const n = PsOnGartic.pen.keep(Array.from({ length: count }, (_, k) => fill(k))); res(n); return n; }));
}, [n, kb]);

// Gartic's clock props (chunk 69); speed 4 starts the clock only when someone finishes, then a quarter of the time
const clock = (g, props) => g.ps((p) => {
  document.querySelector('.draw .time').__reactFiber$test = { memoizedProps: { className: 'time' }, return: { memoizedProps: { speed: 2, screen: 5, turnNum: 1, turnMax: 4, reduced: false, ...p, elapsedTime: performance.now() - (p.elapsed || 0) }, return: null } };
}, props);
const fillsSent = (g) => g.ps(() => __sent.filter(([, d]) => d.startsWith('42[2,7,{"t":0,"d":1,"v":[8,')).map(([at]) => at));
// when the fills leave a line that uploads this many bytes a second, one message after the other
const fillsGone = (g, upload) => g.ps((upload) => {
  let free = 0;
  const out = [];
  for (const [at, d] of __sent) {
    free = Math.max(free, at) + (d.length / upload) * 1000;
    if (d.startsWith('42[2,7,{"t":0,"d":1,"v":[8,')) out.push(free);
  }
  return out;
}, upload);

module.exports = {
  'switching to Classic sends what is waiting, and Gartic draws on Drawing again': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    const id = await newLayer(g);
    await line(g, [120, 120], [520, 160]);
    t.eq(await g.ps(() => __g.data.length), 0, 'waiting, nothing on Gartic\'s paper');
    await g.ps(() => PsOnGartic.settings.set('mode', 'classic'));
    await g.page.waitForTimeout(1500);
    t.eq(await g.ps(() => __g.data.length), 1, 'the waiting line went out');
    t.eq(await g.ps(() => PsOnGartic.settings.get('layer')), 'drawing', 'Drawing picked');
    t.eq(await inked(g, id), 0, 'the layer is empty');
    await line(g, [120, 300], [520, 340]);
    t.eq(await g.ps(() => __g.data.length), 2, 'a Classic line goes straight to Gartic');
  },

  'a waiting layer keeps what you draw on your screen, and Done sends it on top': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await doneButton(g);
    const id = await newLayer(g);
    t.eq(await g.ps(() => PsOnGartic.layers.list().map((l) => l.name)), ['Layer 1'], 'a new layer, picked');
    const before = await drawMessages(g);
    await line(g, [120, 120], [520, 160]);
    t.eq(await drawMessages(g), before, 'nothing sent');
    t.eq(await g.ps(() => __g.data.length), 0, 'nothing on Gartic\'s paper');
    t.ok((await inked(g, id)) > 100, 'on your screen');
    t.ok((await g.page.locator('aside.side .layer.waiting').innerText()).includes('waiting'), 'the row says it waits');
    await g.page.click('aside.side .layer:has-text("Drawing")');
    await line(g, [120, 300], [520, 340]);
    const live = await g.ps(() => __g.data.length);
    t.ok(live >= 1, 'Drawing goes out as you draw');
    await g.page.click('header.bar button:has-text("Done")');
    await g.page.waitForTimeout(3000);
    const ys = await g.ps(() => __g.data.map((d) => d[2][1] - document.querySelector('.draw .core').getBoundingClientRect().top));
    t.ok(ys.length > live, 'the waiting line went out');
    t.ok(ys[0] > 250 && ys[ys.length - 1] < 200, 'on top of the drawing (first ' + Math.round(ys[0]) + ', last ' + Math.round(ys[ys.length - 1]) + ')');
    t.eq(await g.ps(() => window.__doneAt), await g.ps(() => __sent.length), 'Done pressed after it');
    t.eq(await inked(g, id), 0, 'nothing left waiting');
  },

  'undo takes back the newest step, on whichever layer it is': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    const id = await newLayer(g);
    await line(g, [120, 120], [520, 160]);
    await g.page.click('aside.side .layer:has-text("Drawing")');
    await line(g, [120, 300], [520, 340]);
    const live = await g.ps(() => __g.data.length);
    const kept = await g.ps((l) => PsOnGartic.layers.pieces(l), id);
    t.ok(live >= 1 && kept >= 1, 'one line on each');
    await g.page.click('.paperbar button[aria-label="Undo"]');
    await g.page.waitForTimeout(1200);
    t.eq([await g.ps(() => __g.data.length), await g.ps((l) => PsOnGartic.layers.pieces(l), id)], [0, kept], 'first the newest, on Drawing');
    await g.page.click('.paperbar button[aria-label="Undo"]');
    await g.page.waitForTimeout(800);
    t.eq(await g.ps((l) => PsOnGartic.layers.pieces(l), id), 0, 'then the one waiting');
    await g.page.click('.paperbar button[aria-label="Redo"]');
    await g.page.waitForTimeout(800);
    t.eq(await g.ps((l) => PsOnGartic.layers.pieces(l), id), kept, 'redo brings back the last one undone');
    await g.page.click('.paperbar button[aria-label="Redo"]');
    await g.page.waitForTimeout(1500);
    t.eq(await g.ps(() => __g.data.length), live, 'and then the other');
  },

  'layers: dragged into a new order, renamed, hidden; the eraser goes back to Drawing': async (t) => {
    const g = t.page(await open({ storage: settings(), height: 1100 }));
    await newLayer(g);
    await newLayer(g);
    t.eq(await g.ps(() => PsOnGartic.layers.list().map((l) => l.name)), ['Layer 1', 'Layer 2'], 'bottom to top');
    const grip = await g.page.locator('aside.side .layer.waiting:has-text("Layer 1") .grip').boundingBox();
    await g.page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
    await g.page.mouse.down();
    for (let i = 1; i <= 8; i++) await g.page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2 - i * 9);
    await g.page.mouse.up();
    await g.page.waitForTimeout(300);
    t.eq(await g.ps(() => PsOnGartic.layers.list().map((l) => l.name)), ['Layer 2', 'Layer 1'], 'Layer 1 dragged on top');
    await g.page.dblclick('aside.side .layer.waiting:has-text("Layer 1") .name b');
    await g.page.keyboard.type('Lines');
    await g.page.keyboard.press('Enter');
    await g.page.waitForTimeout(200);
    t.eq(await g.ps(() => PsOnGartic.layers.list().map((l) => l.name)), ['Layer 2', 'Lines'], 'renamed, typing didn\'t change the tool');
    t.eq(await g.ps(() => __g.tool), 'pen', 'still the pen');
    await g.page.click('aside.side .layer.waiting:has-text("Lines") .eye');
    t.eq(await g.ps(() => PsOnGartic.layers.list()[1].shown), false, 'hidden');
    await g.page.click('aside.side .layer.waiting:has-text("Lines")');
    await g.page.keyboard.press('e');
    await g.page.waitForTimeout(700);
    t.eq(await g.ps(() => PsOnGartic.settings.get('layer')), 'drawing', 'the eraser works on Drawing');
  },

  'many layers: the list scrolls, the panel stays put': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    for (let i = 0; i < 7; i++) await newLayer(g);
    const sizes = await g.ps(() => {
      const sr = [...document.querySelectorAll('*')].map((e) => e.shadowRoot).find(Boolean);
      const side = sr.querySelector('aside.side'), list = sr.querySelector('aside.side .layers'), on = list.querySelector('.layer.on');
      const l = list.getBoundingClientRect(), r = on.getBoundingClientRect();
      return { panel: side.scrollHeight - side.clientHeight, list: list.scrollHeight - list.clientHeight, inView: r.top >= l.top - 1 && r.bottom <= l.bottom + 1 };
    });
    t.ok(sizes.panel <= 1, 'the panel doesn\'t scroll (' + sizes.panel + ')');
    t.ok(sizes.list > 0, 'the list of layers does');
    t.ok(sizes.inView, 'the new layer in view');
  },

  'before the time runs out, the waiting layers go by themselves': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    const id = await newLayer(g);
    await line(g, [120, 120], [520, 160]);
    t.eq(await g.ps(() => __g.data.length), 0, 'waiting');
    // Gartic's clock: its <p> is the time since the round began, not a countdown
    await g.ps(() => { document.querySelector('.draw .time').innerHTML = '<p>00:03</p>'; });
    await g.page.waitForTimeout(1800);
    t.eq(await g.ps(() => __g.data.length), 0, 'still waiting with the clock at 00:03 and no countdown');
    // the countdown is in the clock's props: 4 s left of 60
    await g.ps(() => {
      const clock = document.querySelector('.draw .time');
      clock.__reactFiber$test = { memoizedProps: { className: 'time' }, return: { memoizedProps: { timeStarted: true, value: 60000, speed: 2, screen: 5, turnNum: 1, turnMax: 4, reduced: false, elapsedTime: performance.now() - 56000 }, return: null } };
    });
    await g.page.waitForTimeout(2500);
    t.ok((await g.ps(() => __g.data.length)) >= 1, 'sent with 4 seconds left');
    t.eq(await g.ps((l) => PsOnGartic.layers.pieces(l), id), 0, 'nothing left waiting');
  },

  'a big waiting layer starts early enough to be out before the time runs out': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await g.ps((s) => new Function('return ' + s)()(128 * 1024), fakeCanvas.toString());
    const id = await newLayer(g);
    // 2.4 MB on a 1 Mbit/s upload: about 19 s, more than the pieces alone would take
    t.eq(await keepFills(g, 40, 60), 40, '40 fills of 60 KB waiting');
    t.eq((await fillsSent(g)).length, 0, 'nothing sent yet');
    const end = await g.ps(() => performance.now() + 32000);
    await clock(g, { timeStarted: true, value: 60000, elapsed: 28000 });
    let sent = [];
    for (let i = 0; i < 36 && sent.length < 40; i++) { await g.page.waitForTimeout(1000); sent = await fillsSent(g); }
    t.eq(sent.length, 40, 'all of them out');
    const gone = await fillsGone(g, 128 * 1024);
    t.ok(end - gone[gone.length - 1] > 3000, 'the last off the line with time to spare (' + Math.round((end - gone[gone.length - 1]) / 1000) + ' s)');
    t.eq(await g.ps((l) => PsOnGartic.layers.pieces(l), id), 0, 'nothing left waiting');
  },

  'speeds whose clock starts late: the waiting layers go when someone else finishes': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await g.ps((s) => new Function('return ' + s)()(0), fakeCanvas.toString());
    await newLayer(g);
    await keepFills(g, 20, 1);
    await clock(g, { speed: 4, reduced: true, timeStarted: false, value: 60000 });
    await g.page.waitForTimeout(2500);
    t.eq((await fillsSent(g)).length, 0, 'no clock yet, nothing sent');
    await g.ps(() => __ws.dispatchEvent(new MessageEvent('message', { data: '42[2,15,{"user":9,"ready":true}]' })));
    await g.page.waitForTimeout(400);
    t.ok((await fillsSent(g)).length >= 1, 'sent as soon as another player is done');
  },

  // Masterpiece: only the host's Done starts the clock (Gartic's event 25), anyone else's nothing
  'Masterpiece: another player done sends nothing, the host\'s Done (event 25) does': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await g.ps((s) => new Function('return ' + s)()(0), fakeCanvas.toString());
    await newLayer(g);
    await keepFills(g, 20, 1);
    await clock(g, { speed: 7, reduced: true, timeStarted: false, value: 150000 });
    await g.ps(() => __ws.dispatchEvent(new MessageEvent('message', { data: '42[2,15,{"user":9,"ready":true}]' })));
    await g.page.waitForTimeout(1500);
    t.eq((await fillsSent(g)).length, 0, 'someone else done: still waiting');
    await clock(g, { speed: 7, reduced: true, timeStarted: true, value: 150000 });
    await g.ps(() => __ws.dispatchEvent(new MessageEvent('message', { data: '42[2,25]' })));
    await g.page.waitForTimeout(400);
    t.ok((await fillsSent(g)).length >= 1, 'the host done: sent at once');
  },

  'speeds whose clock starts late: as soon as it starts, with a warning when a quarter of the time is too short': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await g.ps((s) => new Function('return ' + s)()(0), fakeCanvas.toString());
    await newLayer(g);
    await keepFills(g, 20, 1);
    await clock(g, { speed: 4, reduced: true, timeStarted: false, value: 60000 });
    await g.page.waitForTimeout(1500);
    t.eq((await fillsSent(g)).length, 0, 'nothing before the clock');
    // Gartic's event 25: the clock starts with 60 s / 4 (3 s left here)
    await clock(g, { speed: 4, reduced: true, timeStarted: true, value: 60000, elapsed: 12000 });
    await g.ps(() => __ws.dispatchEvent(new MessageEvent('message', { data: '42[2,25]' })));
    await g.page.waitForTimeout(400);
    t.ok((await fillsSent(g)).length >= 1, 'sent at once');
    t.ok(await g.ps(() => PsOnGartic.log.entries().some((e) => e.area === 'layers' && e.level === 'warn' && e.message.includes('may not make it'))), 'warned: 20 pieces need longer than the 3 s left');
  },

  // a Masterpiece's waiting layers all went at the host's Done, with 37.5 s for them: the top ones never arrived
  'Masterpiece: before the host\'s Done, what waits keeps within the 37 s it will leave; the Light still waits': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await g.ps((s) => new Function('return ' + s)()(0), fakeCanvas.toString());
    const id = await newLayer(g);
    await clock(g, { speed: 7, reduced: true, timeStarted: false, value: 150000 });
    t.eq(await g.ps(() => [PsOnGartic.gartic.time(), PsOnGartic.gartic.lateTime(), PsOnGartic.layers.left()]), [null, 37500, 37.5], 'no countdown yet, 37.5 s once it starts');
    // 100 pieces: about 22 s to send, 33 with the margins
    await keepFills(g, 100, 1);
    await g.ps(() => { PsOnGartic.layers.addLight(); PsOnGartic.layers.setPieces('light', [[8, 0, ['#2E2A6B', 4], 10, 10, 20, 1, 0]]); });
    await g.page.waitForTimeout(2500);
    t.eq((await fillsSent(g)).length, 0, 'they fit: still waiting');
    t.ok(await g.page.locator('.layers-ask').isVisible(), 'the card asks');
    t.ok((await g.page.locator('.layers-ask').innerText()).includes('37 s'), 'saying what the clock will leave');
    await g.ps((l) => PsOnGartic.settings.set('layer', l), id);
    await keepFills(g, 30, 1);
    let sent = [];
    for (let i = 0; i < 5 && sent.length < 2; i++) { await g.page.waitForTimeout(1000); sent = await fillsSent(g); }
    t.ok(sent.length >= 2, 'too much for 37 s: they started going (' + sent.length + ')');
    t.eq(await g.ps((l) => PsOnGartic.layers.pieces(l), id), 0, 'nothing left on the layer');
    // it works itself out again from what's under it: what matters is it's still there, not sent
    t.eq(await g.ps(() => [!!PsOnGartic.layers.light(), PsOnGartic.layers.lightGone()]), [true, false], 'the Light waits for the clock');
    t.ok(await g.ps(() => __sent.filter(([, d]) => d.startsWith('42[2,7,{"t":0,"d":1,"v":[8,')).every(([, d]) => d.includes('#ff0000'))), 'only the layer\'s fills went');
    t.ok(await g.ps(() => PsOnGartic.log.entries().some((e) => e.area === 'layers' && e.message.includes('too much for the late clock'))), 'logged why');
  },

  'select and move: a line on a waiting layer is moved, undone, and goes out where it ends up': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    const id = await newLayer(g);
    await line(g, [120, 120], [320, 140]);
    const first = () => g.ps((l) => { const pc = PsOnGartic.layers.piecesOf(l)[0]; return [pc[3], pc[4]]; }, id);
    const [x0, y0] = await first();
    await g.page.keyboard.press('v');
    t.eq(await g.ps(() => PsOnGartic.pen.mode()), 'move', 'V picks Select and move');
    t.ok((await g.page.locator('.opts[role="toolbar"]').innerText()).includes('drag'), 'the options bar says how it works');
    const p = await paper(g);
    const unit = await g.ps(() => PsOnGartic.pen.paper().unit);
    await g.page.mouse.move(p.x + 220, p.y + 130);
    await g.page.mouse.down();
    for (let i = 1; i <= 10; i++) await g.page.mouse.move(p.x + 220 + i * 20, p.y + 130 + i * 10);
    await g.page.mouse.up();
    await g.page.waitForTimeout(300);
    const [x1, y1] = await first();
    t.ok(Math.abs(x1 - x0 - 200 / unit) <= 2 && Math.abs(y1 - y0 - 100 / unit) <= 2, 'moved with the mouse (' + (x1 - x0) + ', ' + (y1 - y0) + ')');
    await g.page.keyboard.press('ArrowRight');
    t.eq((await first())[0], x1 + 1, 'an arrow nudges it');
    await g.page.click('.paperbar button[aria-label="Undo"]');
    await g.page.waitForTimeout(500);
    await g.page.click('.paperbar button[aria-label="Undo"]');
    await g.page.waitForTimeout(500);
    t.eq(await first(), [x0, y0], 'undo puts it back');
    t.eq(await g.ps(() => __g.data.length), 0, 'nothing sent while moving');
    await g.page.click('.paperbar button[aria-label="Redo"]');
    await g.page.waitForTimeout(500);
    await g.ps((l) => PsOnGartic.layers.send(l), id);
    await g.page.waitForTimeout(1500);
    const sentX = await g.ps(() => { const r = document.querySelector('.draw .core').getBoundingClientRect(); return (__g.data[0][2][0] - r.left) / PsOnGartic.pen.paper().unit; });
    t.ok(Math.abs(sentX - x1) <= 2, 'sent where it was moved (' + Math.round(sentX) + ')');
  },

  'select and move: a box picks what it touches, Delete removes it': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    const id = await newLayer(g);
    await line(g, [120, 120], [320, 140]);
    await line(g, [120, 300], [320, 320]);
    await g.page.click('nav.tools button[aria-label^="Select and move"]');
    const p = await paper(g);
    await g.page.mouse.move(p.x + 60, p.y + 260);
    await g.page.mouse.down();
    await g.page.mouse.move(p.x + 400, p.y + 360, { steps: 6 });
    await g.page.mouse.up();
    await g.page.keyboard.press('Delete');
    await g.page.waitForTimeout(200);
    const ys = await g.ps((l) => PsOnGartic.layers.piecesOf(l).map((pc) => pc[4]), id);
    const unit = await g.ps(() => PsOnGartic.pen.paper().unit);
    t.ok(ys.length >= 1 && ys.every((y) => y < 200 / unit), 'the line in the box is gone, the other stays');
  },

  'select and move: the handles resize and turn what is picked, Flip mirrors it, one Ctrl+Z each': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    const id = await newLayer(g);
    await line(g, [120, 120], [320, 160]);
    await g.page.keyboard.press('v');
    const p = await paper(g);
    const unit = await g.ps(() => PsOnGartic.pen.paper().unit);
    await g.page.mouse.click(p.x + 220, p.y + 140);
    await g.page.waitForTimeout(150);
    const box = () => g.ps(() => PsOnGartic.layers.selection());
    const piece = () => g.ps((l) => PsOnGartic.layers.piecesOf(l)[0], id);
    const b0 = await box(), pc0 = await piece();
    t.ok(b0, 'picked');
    // the corner handles sit 3 px out of the box
    const corner = [p.x + b0[2] * unit + 3, p.y + b0[3] * unit + 3];
    await g.page.mouse.move(...corner);
    t.eq(await g.ps(() => document.documentElement.dataset.psHandle), 'nwse', 'the cursor shows the corner');
    await g.page.mouse.down();
    await g.page.mouse.move(corner[0] + 100, corner[1] + 50, { steps: 8 });
    await g.page.mouse.up();
    await g.page.waitForTimeout(200);
    const b1 = await box(), pc1 = await piece();
    // the box takes in half the line's width, which grows by the area: a few units either way
    t.ok(Math.abs((b1[2] - b1[0]) - (b0[2] - b0[0]) - 100 / unit) <= 6 && Math.abs((b1[3] - b1[1]) - (b0[3] - b0[1]) - 50 / unit) <= 6, 'bigger with the mouse: ' + b0.map(Math.round) + ' -> ' + b1.map(Math.round));
    t.ok(Math.abs(b1[0] - b0[0]) <= 3 && Math.abs(b1[1] - b0[1]) <= 3, 'the corner across stays put');
    t.ok(pc1[0] === 1 && pc1[2][1] > pc0[2][1], 'still a line, thicker: ' + pc0[2][1] + ' -> ' + pc1[2][1]);
    t.ok(pc1.slice(3).every(Number.isInteger), 'whole numbers');
    // the round handle above the box, turned a quarter with Shift
    const c = [p.x + (b1[0] + b1[2]) / 2 * unit, p.y + (b1[1] + b1[3]) / 2 * unit];
    const top = [c[0], p.y + b1[1] * unit - 3 - 22];
    await g.page.mouse.move(...top);
    t.eq(await g.ps(() => document.documentElement.dataset.psHandle), 'turn', 'the cursor shows the turn');
    await g.page.mouse.down();
    await g.page.keyboard.down('Shift');
    const r = c[1] - top[1];
    for (let i = 1; i <= 8; i++) { const a = -Math.PI / 2 + (Math.PI / 2) * i / 8; await g.page.mouse.move(c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)); }
    await g.page.mouse.up();
    await g.page.keyboard.up('Shift');
    await g.page.waitForTimeout(200);
    const b2 = await box();
    t.ok(Math.abs((b2[3] - b2[1]) - (b1[2] - b1[0])) <= 2 && Math.abs((b2[2] - b2[0]) - (b1[3] - b1[1])) <= 2, 'a quarter turn: ' + b1.map(Math.round) + ' -> ' + b2.map(Math.round));
    const pc2 = await piece();
    await g.page.click('.opts .btn:has-text("Horizontal")');
    await g.page.waitForTimeout(150);
    const pc3 = await piece(), b3 = await box();
    t.ok(Math.abs(pc3[3] - (b2[0] + b2[2] - pc2[3])) <= 1 && pc3[4] === pc2[4], 'Flip › Horizontal mirrors it in its box');
    t.ok(Math.abs(b3[0] - b2[0]) <= 1 && Math.abs(b3[2] - b2[2]) <= 1, 'in the same place');
    for (let i = 0; i < 3; i++) { await g.page.keyboard.press('Control+z'); await g.page.waitForTimeout(150); }
    t.eq(await piece(), pc0, 'three Ctrl+Z: as it was');
    t.eq(await g.ps(() => __g.data.length), 0, 'nothing sent');
  },

  'select and move: a brush stroke turned at an angle stays fill pieces Gartic takes': async (t) => {
    const g = t.page(await open({ storage: settings({ brush: 'soft' }) }));
    await g.ps((s) => new Function('return ' + s)()(), fakeReact.toString());
    const id = await newLayer(g);
    await line(g, [120, 160], [420, 200]);
    const before = await g.ps((l) => PsOnGartic.layers.piecesOf(l), id);
    await g.page.keyboard.press('v');
    await g.page.keyboard.press('Control+a');
    const p = await paper(g);
    const unit = await g.ps(() => PsOnGartic.pen.paper().unit);
    const b = await g.ps(() => PsOnGartic.layers.selection());
    const c = [p.x + (b[0] + b[2]) / 2 * unit, p.y + (b[1] + b[3]) / 2 * unit];
    const top = [c[0], p.y + b[1] * unit - 3 - 22];
    await g.page.mouse.move(...top);
    await g.page.mouse.down();
    const r = c[1] - top[1];
    for (let i = 1; i <= 6; i++) { const a = -Math.PI / 2 + (Math.PI / 6) * i / 6; await g.page.mouse.move(c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)); }
    await g.page.mouse.up();
    await g.page.waitForTimeout(300);
    const after = await g.ps((l) => PsOnGartic.layers.piecesOf(l), id);
    t.ok(after.length >= before.length && after.every((v) => v[0] === 8), before.length + ' fill pieces -> ' + after.length);
    t.eq([...new Set(after.map((v) => v[2][1]))].sort(), [...new Set(before.map((v) => v[2][1]))].sort(), 'the same opacities');
    const valid = (v) => {
      if (v[7] !== 0) return false;
      const r = [];
      for (let i = 3; i < v.length; i += 5) r.push(v.slice(i, i + 5));
      return r.every(([x, y, w, h, from], i) => {
        const q = r[from / 5];
        if (![x, y, w, h, from].every(Number.isInteger) || !q || (i && from / 5 === i)) return false;
        if (i === 0) return true;
        const touchY = y + h === q[1] || q[1] + q[3] === y, overlapX = x < q[0] + q[2] && q[0] < x + w;
        return touchY && overlapX;
      });
    };
    t.ok(after.every(valid), 'every piece as the server wants it');
    const tilt = await g.ps(() => PsOnGartic.layers.selection());
    t.ok(tilt[3] - tilt[1] > b[3] - b[1] + 40, 'taller, as turned: ' + Math.round(b[3] - b[1]) + ' -> ' + Math.round(tilt[3] - tilt[1]));
    await g.ps((l) => PsOnGartic.layers.send(l), id);
    await g.page.waitForTimeout(2500);
    t.eq(await g.ps(() => __props.data.length), after.length, 'all in Gartic\'s drawing');
  },

  'the Sketch stretches too, from a side handle': async (t) => {
    const g = t.page(await open({ storage: settings({ layer: 'sketch', sketchShown: true }) }));
    await line(g, [120, 120], [320, 160]);
    await g.page.click('nav.tools button[aria-label^="Select and move"]');
    const p = await paper(g);
    const unit = await g.ps(() => PsOnGartic.pen.paper().unit);
    await g.page.mouse.click(p.x + 220, p.y + 140);
    const b = await g.ps(() => PsOnGartic.layers.selection());
    const side = [p.x + b[2] * unit + 3, p.y + (b[1] + b[3]) / 2 * unit];
    await g.page.mouse.move(...side);
    await g.page.mouse.down();
    await g.page.mouse.move(side[0] + 120, side[1] + 40, { steps: 6 });
    await g.page.mouse.up();
    await g.page.waitForTimeout(200);
    const l = await g.ps(() => PsOnGartic.brushes.sketchLines()[0]);
    const xs = l.map((q) => q[0]), ys = l.map((q) => q[1]);
    // the box is the line and 3 units round it: the points stretch with it from its left side
    const W = b[2] - b[0], k = (W + 120 / unit) / W;
    t.ok(Math.abs((Math.max(...xs) - Math.min(...xs)) - (W - 6) * k) <= 2, 'wider by the drag: ' + Math.round(W - 6) + ' -> ' + Math.round(Math.max(...xs) - Math.min(...xs)));
    t.ok(Math.abs((Math.max(...ys) - Math.min(...ys)) - (b[3] - b[1] - 6)) <= 1, 'as tall as before');
    t.ok(Math.abs(Math.min(...xs) - (b[0] + 3 + 3 * (k - 1))) <= 2, 'from the left side');
  },

  'brush strokes wait too, and go out as fill pieces': async (t) => {
    const g = t.page(await open({ storage: settings({ brush: 'marker' }) }));
    await g.ps((s) => new Function('return ' + s)()(), fakeReact.toString());
    const id = await newLayer(g);
    const before = await drawMessages(g);
    await line(g, [120, 120], [520, 160]);
    t.eq(await drawMessages(g), before, 'nothing sent');
    t.ok((await inked(g, id)) > 100, 'on your screen');
    await g.ps((l) => PsOnGartic.layers.send(l), id);
    await g.page.waitForTimeout(1500);
    const fills = await g.ps(() => __sent.map(([, d]) => d).filter((d) => d.startsWith('42[2,7,')).map((d) => JSON.parse(d.slice(2))[2].v).filter((v) => v[0] === 8));
    t.ok(fills.length >= 1, fills.length + ' fill pieces, sent by hand');
    t.eq(await g.ps(() => __props.data.length), fills.length, 'in Gartic\'s drawing');
  },

  'the Sketch moves too: a line picked and dragged, the arrows, Ctrl+Z puts it back': async (t) => {
    const g = t.page(await open({ storage: settings({ layer: 'sketch', sketchShown: true }) }));
    await line(g, [120, 120], [320, 140]);
    await line(g, [120, 300], [320, 320]);
    const firstX = () => g.ps(() => PsOnGartic.brushes.sketchLines().map((l) => Math.round(l[0][0])));
    const before = await firstX();
    t.eq(before.length, 2, 'two sketch lines');
    await g.page.click('nav.tools button[aria-label^="Select and move"]');
    const p = await paper(g);
    const unit = await g.ps(() => PsOnGartic.pen.paper().unit);
    await g.page.mouse.move(p.x + 220, p.y + 130);
    await g.page.mouse.down();
    await g.page.mouse.move(p.x + 320, p.y + 130, { steps: 6 });
    await g.page.mouse.up();
    await g.page.waitForTimeout(300);
    const moved = await firstX();
    t.ok(Math.abs(moved[0] - before[0] - Math.round(100 / unit)) <= 2 && moved[1] === before[1], 'the first line moved, the other stayed: ' + before + ' -> ' + moved);
    await g.page.keyboard.press('ArrowRight');
    await g.page.waitForTimeout(150);
    t.eq((await firstX())[0], moved[0] + 1, 'the arrow nudges it');
    await g.page.keyboard.press('Control+z');
    await g.page.keyboard.press('Control+z');
    await g.page.waitForTimeout(300);
    t.eq(await firstX(), before, 'Ctrl+Z puts it back');
    t.eq(await g.ps(() => PsOnGartic.settings.get('layer')), 'sketch', 'still on the Sketch');
  },

  'the Sketch: a line past the paper\'s edge does not jump when picked up': async (t) => {
    const g = t.page(await open({ storage: settings({ layer: 'sketch', sketchShown: true }) }));
    const unit = await g.ps(() => PsOnGartic.pen.paper().unit);
    await line(g, [160, 140], [-40 * unit, 160]);
    const left = () => g.ps(() => Math.round(Math.min(...PsOnGartic.brushes.sketchLines()[0].map((q) => q[0]))));
    const before = await left();
    t.ok(before < 0, 'drawn past the left edge: ' + before);
    await g.page.click('nav.tools button[aria-label^="Select and move"]');
    const p = await paper(g);
    await g.page.mouse.move(p.x + 100, p.y + 145);
    await g.page.mouse.down();
    await g.page.mouse.move(p.x + 110, p.y + 145, { steps: 3 });
    await g.page.mouse.up();
    await g.page.waitForTimeout(300);
    const after = await left();
    t.ok(Math.abs(after - before - 10 / unit) <= 2, 'moved by the drag only: ' + before + ' -> ' + after);
    await g.page.mouse.move(p.x + 110, p.y + 145);
    await g.page.mouse.down();
    await g.page.mouse.move(p.x + 60, p.y + 145, { steps: 3 });
    await g.page.mouse.up();
    await g.page.waitForTimeout(300);
    t.ok(Math.abs((await left()) - after) <= 1, 'dragged further out: it stays where it was: ' + (await left()));
  },

  'the Sketch: lines drawn after a move are not lost to Ctrl+Z': async (t) => {
    const g = t.page(await open({ storage: settings({ layer: 'sketch', sketchShown: true }) }));
    await line(g, [120, 120], [320, 140]);
    await g.page.click('nav.tools button[aria-label^="Select and move"]');
    const p = await paper(g);
    await g.page.mouse.move(p.x + 220, p.y + 130);
    await g.page.mouse.down();
    await g.page.mouse.move(p.x + 320, p.y + 130, { steps: 6 });
    await g.page.mouse.up();
    await g.page.click('nav.tools button[aria-label^="Pen"]');
    await line(g, [120, 400], [320, 420]);
    t.eq(await g.ps(() => PsOnGartic.brushes.sketchLines().length), 2, 'two lines');
    await g.page.keyboard.press('Control+z');
    await g.page.waitForTimeout(300);
    t.eq(await g.ps(() => PsOnGartic.brushes.sketchLines().length), 1, 'Ctrl+Z takes back the newest line');
    await g.page.keyboard.press('Control+z');
    await g.page.waitForTimeout(300);
    t.eq(await g.ps(() => PsOnGartic.brushes.sketchLines().map((l) => Math.round(l[0][0]))), [Math.round(120 / (await g.ps(() => PsOnGartic.pen.paper().unit)))], 'then the move: the first line back where it was, not lost');
  },

  'near the end a card asks first, and nothing goes out in the middle of a line': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    const id = await newLayer(g);
    await line(g, [120, 120], [520, 160]);
    // 18 s left: more than they need, less than that and 15 s
    await clock(g, { timeStarted: true, value: 60000, elapsed: 42000 });
    await g.page.waitForTimeout(1600);
    t.ok(await g.page.locator('.layers-ask').isVisible(), 'the card asks');
    t.ok((await g.page.locator('.layers-ask').innerText()).includes('Layer'), 'naming the layer');
    t.eq(await g.ps(() => __g.data.length), 0, 'nothing sent yet');
    // drawing when the time is up
    const p = await paper(g);
    await g.page.mouse.move(p.x + 200, p.y + 300);
    await g.page.mouse.down();
    await g.page.mouse.move(p.x + 260, p.y + 330, { steps: 5 });
    await clock(g, { timeStarted: true, value: 60000, elapsed: 57000 });
    await g.page.waitForTimeout(2300);
    t.eq(await g.ps(() => __g.data.length), 0, 'not while the pen is down');
    await g.page.mouse.move(p.x + 320, p.y + 340, { steps: 5 });
    await g.page.mouse.up();
    await g.page.waitForTimeout(2300);
    t.ok((await g.ps(() => __g.data.length)) >= 2, 'out as soon as the line ended, that line too');
    t.eq(await g.ps((l) => PsOnGartic.layers.pieces(l), id), 0, 'nothing left waiting');
    t.ok((await g.page.locator('.layers-ask').innerText()).includes(await g.ps(() => PsOnGartic.t('layer.auto.sentTitle'))), 'the card says they went');
  },

  '"Not yet" on the card: no more asking, and they still go at the last moment': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    const id = await newLayer(g);
    await line(g, [120, 120], [520, 160]);
    await clock(g, { timeStarted: true, value: 60000, elapsed: 42000 });
    await g.page.waitForTimeout(1600);
    await g.page.click('.layers-ask button:has-text("Not yet")');
    await g.page.waitForTimeout(1200);
    t.ok(!(await g.page.locator('.layers-ask').isVisible()), 'the card gone, not back');
    t.eq(await g.ps(() => __g.data.length), 0, 'still waiting');
    await clock(g, { timeStarted: true, value: 60000, elapsed: 56000 });
    await g.page.waitForTimeout(2300);
    t.ok((await g.ps(() => __g.data.length)) >= 1, 'gone at the last moment');
    t.eq(await g.ps((l) => PsOnGartic.layers.pieces(l), id), 0, 'nothing left waiting');
  },

  'the arrow asks first: Cancel keeps them, Send sends them, "don\'t ask again" turns the question off': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    const id = await newLayer(g);
    await line(g, [120, 120], [520, 160]);
    await doneButton(g);
    const label = await g.ps(() => PsOnGartic.t('layer.send'));
    const arrow = (l) => 'aside.side .layer[data-layer="' + l + '"] button[aria-label="' + label + '"]';
    await g.page.click(arrow(id));
    await g.page.waitForTimeout(250);
    t.ok(await g.page.locator('.window:has-text("Send the waiting layers?")').isVisible(), 'asked');
    await g.page.click('.window button:has-text("Cancel")');
    await g.page.waitForTimeout(600);
    t.eq(await g.ps(() => __g.data.length), 0, 'Cancel: still waiting');
    t.ok((await g.ps((l) => PsOnGartic.layers.pieces(l), id)) > 0, 'its pieces kept');
    await g.page.click(arrow(id));
    await g.page.waitForTimeout(250);
    await g.page.click('.window button.main:has-text("Send")');
    await g.page.waitForTimeout(1500);
    t.ok((await g.ps(() => __g.data.length)) >= 1, 'Send: out');
    const id2 = await newLayer(g);
    await line(g, [120, 400], [520, 420]);
    await g.page.click(arrow(id2));
    await g.page.waitForTimeout(250);
    await g.page.click('.window button:has-text("don\'t ask again")');
    await g.page.waitForTimeout(1500);
    t.eq(await g.ps((l) => PsOnGartic.layers.pieces(l), id2), 0, 'sent');
    t.eq(await g.ps(() => PsOnGartic.settings.get('confirmLayers')), false, 'no more asking');
  },
};
