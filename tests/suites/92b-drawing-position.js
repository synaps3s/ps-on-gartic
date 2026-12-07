// Drawing among the waiting layers: while a layer under it waits, what you draw on Drawing waits
// too, and everything goes out bottom first

const { open } = require('../lib');

const KEY = 'ps-on-gartic:settings';
const settings = (more) => ({ [KEY]: JSON.stringify({ ends: 'off', smoothing: 'low', ...more }) });
const paper = (g) => g.ps(() => { const r = document.querySelector('.draw .core').getBoundingClientRect(); return { x: r.left, y: r.top }; });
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

const pick = async (g, id) => { await g.page.click('aside.side .layer[data-layer="' + id + '"] .name'); await g.page.waitForTimeout(150); };
const pieces = (g, id) => g.ps((l) => PsOnGartic.layers.pieces(l), id);
const sent = (g) => g.ps(() => __g.data.length);
// the panel's rows, top first
const rows = (g) => g.page.locator('aside.side .layers .layer b').allInnerTexts();
// which line each piece on Gartic's paper belongs to, by its height: in the order they arrived
const order = (g) => g.ps(() => {
  const top = document.querySelector('.draw .core').getBoundingClientRect().top;
  const out = [];
  for (const d of __g.data) {
    const y = d[2][1] - top;
    const k = d[0] === 'ers' ? 'eraser' : y < 200 ? 'under' : y < 400 ? 'drawing' : 'over';
    if (out[out.length - 1] !== k) out.push(k);
  }
  return out;
});
const canvases = (g) => g.ps(() => [...document.querySelectorAll('.draw .core canvas[id^="ps-layer-"]')].map((c) => c.id.slice(9)).filter((id) => id !== 'select'));

// the mock has no Done button: add one that records when it's pressed
const doneButton = (g) => g.ps(() => {
  const b = document.createElement('div');
  b.className = 'bottom';
  b.innerHTML = '<div class="content-button"><button>Done</button></div>';
  b.querySelector('button').addEventListener('click', () => { window.__doneAt = __sent.length; });
  document.querySelector('.draw').append(b);
});

// Drawing's row dragged by its grip onto the row of that layer, just over its middle
async function dragDrawingOnto(g, id) {
  const grip = await g.page.locator('aside.side .layer[data-layer="drawing"] .grip').boundingBox();
  const row = await g.page.locator('aside.side .layer[data-layer="' + id + '"]').boundingBox();
  const x = grip.x + grip.width / 2, y0 = grip.y + grip.height / 2, y1 = row.y + row.height / 2 - 4;
  await g.page.mouse.move(x, y0);
  await g.page.mouse.down();
  for (let i = 1; i <= 8; i++) await g.page.mouse.move(x, y0 + (y1 - y0) * i / 8);
  await g.page.mouse.up();
  await g.page.waitForTimeout(300);
}

// a line on a new layer, then Drawing moved over it with the keyboard and picked
async function layerUnderDrawing(g) {
  const under = await newLayer(g);
  await line(g, [120, 120], [520, 160]);
  await pick(g, 'drawing');
  await g.page.keyboard.press('Alt+ArrowUp');
  await g.page.waitForTimeout(200);
  return under;
}

module.exports = {
  'Drawing dragged over a layer: what you draw on it waits, and Done sends under, Drawing, over': async (t) => {
    const g = t.page(await open({ storage: settings(), height: 1100 }));
    await doneButton(g);
    const under = await newLayer(g);
    await line(g, [120, 120], [520, 160]);
    const over = await newLayer(g);
    await line(g, [120, 480], [520, 520]);
    t.eq(await rows(g), ['Sketch', 'Layer 2', 'Layer 1', 'Drawing'], 'Drawing at the bottom, as before');
    t.ok(!(await g.page.locator('aside.side .layer.sent-under').count()), 'nothing to say about what is sent');
    await dragDrawingOnto(g, under);
    t.eq(await rows(g), ['Sketch', 'Layer 2', 'Drawing', 'Layer 1'], 'Drawing dragged between the two');
    t.eq(await g.ps(() => PsOnGartic.settings.get('drawingAt')), 1, 'its place saved');
    t.eq(await g.ps(() => JSON.parse(localStorage.getItem('ps-on-gartic:settings')).drawingAt), 1, 'in the saved settings too');
    t.ok((await g.page.locator('aside.side .layer.sent-under').innerText()).includes('stays under every layer'), 'the panel says what is sent stays under the layers');
    await pick(g, 'drawing');
    t.ok((await g.page.locator('aside.side .layer[data-layer="drawing"] small').innerText()).includes('waits for the layers under it'), 'Drawing says it waits');
    await line(g, [120, 300], [520, 340]);
    t.eq(await sent(g), 0, 'nothing on Gartic\'s paper');
    t.ok((await pieces(g, 'drawing')) >= 1, 'Drawing holds the line');
    t.ok((await inked(g, 'drawing')) > 100, 'on your screen');
    t.eq(await canvases(g), [under, 'drawing', over], 'between the two layers on the screen too');
    t.ok((await g.page.locator('aside.side .layer[data-layer="drawing"] small').innerText()).match(/piece(s)? waiting/), 'Drawing counts what it holds');
    await g.page.click('header.bar button:has-text("Done")');
    await g.page.waitForTimeout(3500);
    t.eq(await order(g), ['under', 'drawing', 'over'], 'Done: the layer under it, then Drawing, then the one over it');
    t.eq(await g.ps(() => window.__doneAt), await g.ps(() => __sent.length), 'Done pressed after them');
    t.eq([await pieces(g, under), await pieces(g, 'drawing'), await pieces(g, over)], [0, 0, 0], 'nothing left waiting');
  },

  'sending a layer takes what waits under it, Drawing\'s part too': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await layerUnderDrawing(g);
    await line(g, [120, 300], [520, 340]);
    const over = await newLayer(g);
    await line(g, [120, 480], [520, 520]);
    t.eq(await g.ps(() => PsOnGartic.layers.stack().map((l) => l.name)), ['Layer 1', 'Drawing', 'Layer 2'], 'Drawing between the two');
    t.eq(await sent(g), 0, 'all three waiting');
    await g.page.click('aside.side .layer[data-layer="' + over + '"] button[aria-label^="Send"]');
    await g.page.click('.window button.main:has-text("Send")');
    await g.page.waitForTimeout(3000);
    t.eq(await order(g), ['under', 'drawing', 'over'], 'the top layer\'s arrow sent the whole stack, bottom first');
    t.ok(await g.ps(() => PsOnGartic.log.entries().some((e) => e.area === 'layers' && e.message.includes('"Layer 1", "Drawing", "Layer 2"'))), 'one send, in that order');
  },

  'Drawing is live again once nothing under it waits': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    // Gartic's Done there: no card about it over the panel
    await doneButton(g);
    const under = await layerUnderDrawing(g);
    t.eq(await g.ps(() => PsOnGartic.settings.get('drawingAt')), 1, 'Alt + up arrow moved Drawing over the layer');
    t.ok(await g.page.locator('aside.side .layer[data-layer="drawing"]').evaluate((r) => r === r.getRootNode().activeElement), 'its row still has the focus');
    await line(g, [120, 300], [520, 340]);
    t.eq(await sent(g), 0, 'held while the layer under it waits');
    // only the layer under it is sent; with nothing left waiting under it, Drawing's part follows
    await g.page.click('aside.side .layer[data-layer="' + under + '"] button[aria-label^="Send"]');
    await g.page.click('.window button.main:has-text("Send")');
    await g.page.waitForTimeout(2500);
    t.eq(await order(g), ['under', 'drawing'], 'the layer, then what Drawing held');
    t.eq(await pieces(g, 'drawing'), 0, 'Drawing holds nothing');
    t.ok((await g.page.locator('aside.side .layer[data-layer="drawing"] small').innerText()).includes('sent as you draw'), 'Drawing says it goes out as you draw');
    const before = await sent(g);
    await line(g, [120, 380], [520, 390]);
    t.ok((await sent(g)) > before, 'a new line on Drawing goes straight out');
    t.eq(await pieces(g, 'drawing'), 0, 'not held');
    // a new line on the layer under it: Drawing waits again
    await pick(g, under);
    await line(g, [120, 140], [520, 150]);
    await pick(g, 'drawing');
    const now = await sent(g);
    await line(g, [120, 320], [520, 330]);
    t.eq(await sent(g), now, 'held again');
    // Drawing moved back to the bottom: what it held goes out now, and it's live
    await g.page.keyboard.press('Alt+ArrowDown');
    await g.page.waitForTimeout(2000);
    t.eq(await g.ps(() => PsOnGartic.settings.get('drawingAt')), 0, 'Drawing at the bottom again');
    t.eq([await pieces(g, 'drawing'), (await sent(g)) > now], [0, true], 'what it held went out, under the layer that waits');
    t.ok((await pieces(g, under)) >= 1, 'the layer still waits, on top');
  },

  'hiding the layer under Drawing sends nothing: what Drawing holds keeps waiting till Done': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await doneButton(g);
    const under = await layerUnderDrawing(g);
    await line(g, [120, 300], [520, 340]);
    await g.page.click('aside.side .layer[data-layer="' + under + '"] .eye');
    await g.page.waitForTimeout(1500);
    t.eq(await sent(g), 0, 'nothing sent');
    t.ok((await pieces(g, 'drawing')) >= 1, 'Drawing still holds its line');
    await pick(g, 'drawing');
    await line(g, [120, 380], [520, 390]);
    t.eq(await sent(g), 0, 'a new line on it waits too');
    await g.page.click('aside.side .layer[data-layer="' + under + '"] .eye');
    t.eq(await canvases(g), [under, 'drawing'], 'shown again, under Drawing as before');
    await g.page.click('header.bar button:has-text("Done")');
    await g.page.waitForTimeout(3000);
    t.eq(await order(g), ['under', 'drawing'], 'Done: the layer, then Drawing');
  },

  'the eraser: what waits under Drawing goes out first, then the eraser works on the paper': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    const under = await layerUnderDrawing(g);
    await line(g, [120, 300], [520, 340]);
    await g.page.keyboard.press('e');
    await g.page.waitForTimeout(600);
    t.eq(await sent(g), 0, 'picking the eraser sends nothing yet');
    await line(g, [100, 130], [560, 330]);
    await g.page.waitForTimeout(1500);
    t.eq(await order(g), ['under', 'drawing', 'eraser'], 'the layer, Drawing\'s part, then the eraser');
    t.eq([await pieces(g, under), await pieces(g, 'drawing')], [0, 0], 'nothing left waiting');
    t.ok(await g.ps(() => PsOnGartic.log.entries().some((e) => e.area === 'layers' && e.message.includes('eraser'))), 'the log says why');
    t.ok((await g.page.locator('aside.side .layer[data-layer="drawing"] small').innerText()).includes('went first'), 'and the panel, for a moment');
  },

  'undo and redo take Drawing\'s part back like a layer\'s, and the line sent before it after': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await line(g, [120, 480], [520, 520]);
    t.eq(await sent(g), 1, 'a line on Drawing at the bottom goes straight out');
    const under = await layerUnderDrawing(g);
    await line(g, [120, 300], [520, 340]);
    const held = await pieces(g, 'drawing');
    t.ok(held >= 1 && (await pieces(g, under)) >= 1 && (await sent(g)) === 1, 'one line out, one waiting under Drawing, one held by Drawing');
    const undo = () => g.page.click('.paperbar button[aria-label="Undo"]').then(() => g.page.waitForTimeout(900));
    const redo = () => g.page.click('.paperbar button[aria-label="Redo"]').then(() => g.page.waitForTimeout(1200));
    await undo();
    t.eq([await pieces(g, 'drawing'), await pieces(g, under), await sent(g)], [0, 1, 1], 'first what Drawing held');
    await undo();
    t.eq([await pieces(g, under), await sent(g)], [0, 1], 'then the layer\'s line');
    await undo();
    t.eq(await sent(g), 0, 'then the line already sent');
    await redo();
    await redo();
    await redo();
    t.eq([await sent(g), await pieces(g, under), await pieces(g, 'drawing')], [1, 1, held], 'redo brings them back where they were');
    t.ok((await inked(g, 'drawing')) > 100, 'Drawing\'s part on your screen again');
  },

  'saved settings: none from before means Drawing at the bottom; a wrong one too; a good one is used': async (t) => {
    const layers = [{ id: 'wold', name: 'Old', shown: true }];
    const g = t.page(await open({ storage: settings({ layers }) }));
    t.eq(await g.ps(() => PsOnGartic.settings.get('drawingAt')), 0, 'no position saved: at the bottom');
    t.eq(await rows(g), ['Sketch', 'Old', 'Drawing'], 'the panel as before');
    await pick(g, 'drawing');
    await line(g, [120, 300], [520, 340]);
    t.eq(await sent(g), 1, 'Drawing goes straight out');
    const h = t.page(await open({ storage: settings({ layers, drawingAt: 'top' }) }));
    t.eq(await h.ps(() => PsOnGartic.settings.get('drawingAt')), 0, 'a position of the wrong kind: at the bottom');
    t.ok(await h.ps(() => PsOnGartic.log.entries().some((e) => e.area === 'settings' && e.level === 'warn' && e.message.includes('drawingAt'))), 'the log says so');
    const k = t.page(await open({ storage: settings({ layers, drawingAt: 1 }) }));
    t.eq(await rows(k), ['Sketch', 'Drawing', 'Old'], 'a saved position is used');
    const m = t.page(await open({ storage: settings({ layers, drawingAt: 7 }) }));
    t.eq(await m.ps(() => PsOnGartic.layers.stack().map((l) => l.id)), ['wold', 'drawing'], 'past the top: on top');
  },

  'a new turn: nothing is held any more, Drawing stays where it was': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    const under = await layerUnderDrawing(g);
    await line(g, [120, 300], [520, 340]);
    t.ok((await pieces(g, 'drawing')) >= 1, 'held');
    await g.ps(() => PsOnGartic.emit('turn'));
    await g.page.waitForTimeout(300);
    t.eq([await pieces(g, under), await pieces(g, 'drawing'), await inked(g, 'drawing')], [0, 0, 0], 'the last turn\'s pieces are gone');
    t.eq(await rows(g), ['Sketch', 'Drawing', 'Layer 1'], 'the layers and Drawing in the same order');
    await line(g, [120, 380], [520, 390]);
    t.ok((await sent(g)) >= 1, 'nothing waits under Drawing: it goes straight out');
  },
};
