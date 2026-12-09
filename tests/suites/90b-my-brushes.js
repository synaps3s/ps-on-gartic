// pen/my-brushes.js and interface/brush-window.js: your brushes, their tile, the pad, the code

const { open } = require('../lib');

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

async function stroke(g) {
  const p = await g.ps(() => { const r = document.querySelector('.draw .core').getBoundingClientRect(); return { x: r.left, y: r.top }; });
  await g.page.mouse.move(p.x + 150, p.y + 150);
  await g.page.mouse.down();
  for (let i = 1; i <= 12; i++) await g.page.mouse.move(p.x + 150 + i * 25, p.y + 150 + i * 6);
  await g.page.mouse.up();
  await g.page.waitForTimeout(1500);
}
const fills = (g) => g.ps(() => __sent.map(([, d]) => d).filter((d) => d.startsWith('42[2,7,')).map((d) => JSON.parse(d.slice(2))[2].v).filter((v) => v[0] === 8));
// 2 x 2 squares, apart from each other
const DOTS = (() => { let h = ''; for (let y = 0; y < 16; y++) { let row = 0; for (let x = 0; x < 16; x++) row = (row << 1) | (x % 8 < 2 && y % 8 < 2 ? 1 : 0); h += row.toString(16).padStart(4, '0'); } return h; })();

module.exports = {
  'yours: up to 5, kept in the settings, shared as a code': async (t) => {
    const g = t.page(await open());
    const r = await g.ps((dots) => {
      const M = PsOnGartic.myBrushes;
      const made = [1, 2, 3, 4, 5].map((i) => M.save({ ...M.fresh('soft'), name: 'B' + i }));
      const sixth = M.save(M.fresh());
      const back = M.fromCode(M.code({ ...made[1], texture: 'own', tile: dots, cell: 3 }));
      PsOnGartic.settings.set('brush', made[0].id);
      const used = PsOnGartic.brushes.nameOf(PsOnGartic.settings.get('brush'));
      M.remove(made[0].id);
      const odd = M.clean({ size: 99, strength: -3, tip: 'star', texture: 'gold', tile: 'zz' });
      return {
        n: M.own().length, sixth, used, after: PsOnGartic.settings.get('brush'),
        back: [back.name, back.texture, back.tile === dots, back.cell, back.id !== made[1].id],
        bad: M.fromCode('PSOG-BRUSH:nonsense'), odd: [odd.size, odd.strength, odd.tip, odd.texture, odd.tile === M.TILES.grid],
      };
    }, DOTS);
    t.eq(r.n, 4, 'five kept, one deleted');
    t.eq(r.sixth, null, 'no sixth');
    t.eq(r.used, 'B1', 'the one picked, by its name');
    t.eq(r.after, 'pen', 'deleted while picked: back to the pen');
    t.eq(r.back, ['B2', 'own', true, 3, true], 'the same from its code, as a new one');
    t.eq(r.bad, null, 'not a code');
    t.eq(r.odd, [4, 1, 'round', 'none', true], 'odd values brought in range');
  },

  'your tile: joined, in stripes, or shapes apart': async (t) => {
    const g = t.page(await open());
    const r = await g.ps((dots) => {
      const M = PsOnGartic.myBrushes;
      const tile = (f) => { const b = new Uint8Array(256); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) b[y * 16 + x] = f(x, y) ? 1 : 0; return M.hexOf(b); };
      const stripes = tile((x, y) => y % 4 < 2), corners = tile((x, y) => (x + y) % 2 === 0);
      const kind = (h, o) => M.analyse(h, o).kind;
      return {
        grid: kind(M.TILES.grid), holes: kind(M.TILES.holes), dots: kind(dots), apart: M.analyse(dots).apart.length,
        stripes: kind(stripes), held: kind(stripes, true), corners: kind(corners), empty: kind('0'.repeat(64)), full: kind('f'.repeat(64)),
        // a lattice keeps its crumbs out, as the ready-made ones do; shapes apart are all sent
        most: [M.build(M.clean({ texture: 'own', tile: M.TILES.grid })).coats[0].most, M.build(M.clean({ texture: 'own', tile: dots })).coats[0].most],
      };
    }, DOTS);
    t.eq(r, { grid: 'joined', holes: 'joined', dots: 'apart', apart: 16, stripes: 'stripes', held: 'joined', corners: 'apart', empty: 'empty', full: 'full', most: [2, undefined] }, 'what each tile does');
  },

  'a stroke of yours goes to Gartic as fill pieces: one for a lattice, many for shapes apart': async (t) => {
    const g = t.page(await open());
    await g.ps((s) => new Function('return ' + s)()(), fakeReact.toString());
    await g.ps(() => PsOnGartic.controls.setSize(36));
    const ids = await g.ps((dots) => {
      const M = PsOnGartic.myBrushes;
      return [M.save({ ...M.fresh(), name: 'Grid', texture: 'own', tile: M.TILES.grid, cell: 1 }).id, M.save({ ...M.fresh(), name: 'Dots', texture: 'own', tile: dots, cell: 1 }).id];
    }, DOTS);
    // Gartic has every piece at once; they reach the others a few at a time
    const had = () => g.ps(() => __props.data.filter((p) => p[0] === 8));
    await g.ps((id) => PsOnGartic.settings.set('brush', id), ids[0]);
    await stroke(g);
    const lattice = await had();
    t.ok(lattice.length >= 1 && lattice.length <= 2, 'the lattice: ' + lattice.length + ' piece(s)');
    t.ok(lattice[0] && lattice[0].length > 50, 'with its holes, many rects');
    await g.ps((id) => PsOnGartic.settings.set('brush', id), ids[1]);
    await stroke(g);
    const dots = (await had()).slice(lattice.length);
    t.ok(dots.length > 12, 'the shapes apart: ' + dots.length + ' pieces');
    await g.page.waitForTimeout(3000);
    t.ok((await fills(g)).length > 12, 'sent under the server\'s limit, all of them in the end');
  },

  'the window: a new brush, tried on the pad, its tile drawn, then saved into the list': async (t) => {
    const g = t.page(await open());
    await g.ps(() => PsOnGartic.brushWindow.open(null));
    await g.page.waitForTimeout(400);
    t.ok((await g.page.locator('.bw-item').first().innerText()).includes('new, not saved'), 'a new one, not saved yet');
    t.ok((await g.page.locator('.bw-side .note').first().innerText()).includes('A typical stroke: 1 piece'), 'what a stroke costs');
    const pad = await g.page.locator('.bw-pad').boundingBox();
    await g.page.mouse.move(pad.x + 30, pad.y + pad.height / 2);
    await g.page.mouse.down();
    for (let i = 1; i <= 10; i++) await g.page.mouse.move(pad.x + 30 + i * 25, pad.y + pad.height / 2 + (i % 2 ? 10 : -10));
    await g.page.mouse.up();
    await g.page.waitForTimeout(300);
    t.ok((await g.page.locator('.bw-side .note').first().innerText()).includes('Your try: 1 piece'), 'the try, counted');
    const inked = await g.page.locator('.bw-pad').evaluate((c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 1] < 200) n++; return n; });
    t.ok(inked > 500, 'painted on the pad: ' + inked + ' px');
    t.eq(await g.ps(() => __sent.filter(([, d]) => d.startsWith('42[2,7,')).length), 0, 'nothing sent');
    // two squares apart on the tile
    await g.page.click('.bw-tools button:has-text("Clear")');
    const tile = await g.page.locator('.bw-tile').boundingBox();
    const cell = tile.width / 16;
    for (const [x, y] of [[2, 2], [3, 2], [2, 3], [3, 3], [10, 10], [11, 10], [10, 11], [11, 11]]) await g.page.mouse.click(tile.x + (x + 0.5) * cell, tile.y + (y + 0.5) * cell);
    await g.page.waitForTimeout(400);
    const notes = await g.page.locator('.bw-side .note.warn').allInnerTexts();
    t.ok(notes.some((n) => n.includes('Shapes apart')), 'the shapes apart, told');
    t.ok(notes.some((n) => n.includes('Heavy')), 'and what they cost: ' + notes.join(' / '));
    await g.page.click('.bw-tools button:has-text("Invert")');
    await g.page.waitForTimeout(400);
    t.ok((await g.page.locator('.bw-side .note').last().innerText()).includes('All joined up'), 'inverted: holes in one piece');
    await g.page.locator('.bw-name').fill('Swiss');
    await g.page.locator('.bw-name').press('Tab');
    await g.page.click('.bw-foot button:has-text("Save")');
    await g.page.waitForTimeout(300);
    const r = await g.ps(() => ({ own: PsOnGartic.myBrushes.own().map((b) => [b.name, b.texture]), picked: PsOnGartic.settings.get('brush') === PsOnGartic.myBrushes.own()[0].id }));
    t.eq(r, { own: [['Swiss', 'own']], picked: true }, 'saved and picked');
    await g.ps(() => PsOnGartic.windows.close());
    await g.page.waitForTimeout(300);
    t.ok(await g.page.locator('aside.side .brush-group.mine .brush.on:has-text("Swiss")').count() === 1, 'in the brush list, lit');
    await g.page.click('aside.side .brush-group.mine .brush-edit');
    await g.page.waitForTimeout(300);
    t.eq(await g.page.locator('.bw-name').inputValue(), 'Swiss', 'its button opens it again');
  },

  'changes wait for Save: closing keeps them, Cancel drops them': async (t) => {
    const g = t.page(await open());
    const id = await g.ps(() => PsOnGartic.myBrushes.save({ ...PsOnGartic.myBrushes.fresh(), name: 'Plain' }).id);
    await g.ps((i) => PsOnGartic.brushWindow.open(i), id);
    await g.page.waitForTimeout(300);
    await g.page.click('.choices button:has-text("Mesh")');
    await g.page.waitForTimeout(200);
    t.eq(await g.ps(() => PsOnGartic.myBrushes.own()[0].texture), 'none', 'not saved yet');
    await g.ps(() => PsOnGartic.windows.close());
    await g.ps((i) => PsOnGartic.brushWindow.open(i), id);
    await g.page.waitForTimeout(300);
    t.ok(await g.page.locator('.choices button.on:has-text("Mesh")').count() === 1, 'kept through closing');
    t.ok((await g.page.locator('.bw-item.on').innerText()).includes('not saved'), 'and marked');
    await g.page.click('.bw-foot button:has-text("Cancel")');
    await g.ps((i) => PsOnGartic.brushWindow.open(i), id);
    await g.page.waitForTimeout(300);
    t.ok(await g.page.locator('.choices button.on:has-text("None")').count() === 1, 'dropped by Cancel');
  },

  'a code pasted when you have 5: you pick the one it replaces': async (t) => {
    const g = t.page(await open());
    const code = await g.ps(() => {
      const M = PsOnGartic.myBrushes;
      for (let i = 1; i <= 5; i++) M.save({ ...M.fresh(), name: 'B' + i });
      return M.code({ ...M.fresh('mesh'), name: 'Pasted' });
    });
    await g.ps(() => PsOnGartic.brushWindow.open(PsOnGartic.myBrushes.own()[0].id));
    await g.page.waitForTimeout(300);
    t.eq(await g.page.locator('.pal-list .pal-item.new').count(), 0, 'no New when full');
    await g.page.locator('.pal-code input').fill('hello');
    await g.page.click('.pal-code button');
    await g.page.waitForTimeout(200);
    t.ok((await g.page.locator('.bw-said').innerText()).includes('isn'), 'not a code, told');
    await g.page.locator('.pal-code input').fill(code);
    await g.page.click('.pal-code button');
    await g.page.waitForTimeout(300);
    t.ok((await g.page.locator('.bw-full').innerText()).includes('Pasted'), 'asks which one');
    await g.page.click('.bw-item:has-text("B2") button:has-text("Replace")');
    await g.page.waitForTimeout(300);
    t.eq(await g.ps(() => PsOnGartic.myBrushes.own().map((b) => b.name)), ['B1', 'Pasted', 'B3', 'B4', 'B5'], 'in the place of the one picked');
    t.eq(await g.page.locator('.bw-name').inputValue(), 'Pasted', 'and shown');
  },
};
