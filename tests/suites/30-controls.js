// Tools, colours, sizes, opacity, undo

const { open } = require('../lib');

const garticState = (g) => g.ps(() => ({ tool: __g.tool, colour: __g.color.toUpperCase(), size: __g.size, op: __g.op }));

module.exports = {
  'tools: ours press Gartic\'s, and show which one is on': async (t) => {
    const g = t.page(await open());
    await g.page.click('nav.tools button[aria-label="Eraser"]');
    await g.page.waitForTimeout(150);
    t.eq((await garticState(g)).tool, 'ers', 'Gartic has the eraser');
    t.eq(await g.page.locator('nav.tools button[aria-label="Eraser"]').getAttribute('aria-pressed'), 'true', 'shown as on');
    await g.page.click('nav.tools button[aria-label="Filled shapes"]');
    await g.page.click('nav.tools button[aria-label="Rectangle"]');
    await g.page.waitForTimeout(150);
    t.eq((await garticState(g)).tool, 'rec', 'filled rectangle');
    t.eq(await g.page.locator('nav.tools button[aria-label="Rectangle"]').getAttribute('aria-pressed'), 'true', 'rectangle shown as on');
    await g.page.keyboard.press('b');
    await g.page.waitForTimeout(500);
    t.eq(await g.page.locator('nav.tools button[aria-label="Pen"]').getAttribute('aria-pressed'), 'true', 'follows Gartic\'s keyboard shortcut');
  },

  'colours: the shade square and the hue strip': async (t) => {
    const g = t.page(await open());
    // top-left of the square is near white
    await g.page.locator('aside.side .sv').click({ position: { x: 4, y: 4 } });
    await g.page.waitForTimeout(150);
    t.ok(/^#F[0-9A-F]F[0-9A-F]F[0-9A-F]$/.test((await garticState(g)).colour), 'picked from the shade square');
    // full saturation, hue at 1/3: green
    const sv = await g.page.locator('aside.side .sv').boundingBox();
    await g.page.locator('aside.side .sv').click({ position: { x: sv.width - 2, y: 2 } });
    await g.page.locator('aside.side .hue').click({ position: { x: (await g.page.locator('aside.side .hue').boundingBox()).width / 3, y: 6 } });
    await g.page.waitForTimeout(150);
    const c = (await garticState(g)).colour;
    t.ok(parseInt(c.slice(3, 5), 16) > 200 && parseInt(c.slice(1, 3), 16) < 40, 'picked from the hue strip (' + c + ')');
  },

  'colours: palette, any colour, recent ones': async (t) => {
    const g = t.page(await open());
    await g.page.click('aside.side .swatches button[aria-label="#0050CD"]');
    await g.page.waitForTimeout(150);
    t.eq((await garticState(g)).colour, '#0050CD', 'palette colour');
    await g.page.locator('aside.side input[type=color]').evaluate((i) => { i.value = '#12ab34'; i.dispatchEvent(new Event('change', { bubbles: true })); });
    await g.page.waitForTimeout(150);
    t.eq((await garticState(g)).colour, '#12AB34', 'any colour');
    t.eq(await g.ps(() => PsOnGartic.settings.get('recentColours')), ['#12AB34', '#0050CD'], 'recent colours');
    t.eq(await g.page.locator('aside.side .recent .swatch').count(), 2, 'shown as recent');
    t.eq(await g.page.locator('aside.side .hex').innerText(), '#12AB34', 'shown as current');
  },

  'sizes: Gartic\'s five on the keys, the slider, or type a number': async (t) => {
    const g = t.page(await open());
    await g.page.keyboard.press('5');
    await g.page.waitForTimeout(400);
    t.eq((await garticState(g)).size, 36, 'key 5');
    t.eq(await g.page.locator('.opts input[type=number]').inputValue(), '36', 'number shows it');
    await g.page.locator('.opts input[type=range]').first().evaluate((i) => { i.value = '70'; i.dispatchEvent(new Event('change', { bubbles: true })); });
    await g.page.waitForTimeout(150);
    t.eq((await garticState(g)).size, 70, 'slider');
    const number = g.page.locator('.opts input[type=number]');
    await number.fill('55');
    await number.press('Enter');
    await g.page.waitForTimeout(150);
    t.eq((await garticState(g)).size, 55, 'typed');
    t.eq(await g.page.locator('.opts input[type=range]').first().inputValue(), '55', 'slider follows');
    await number.fill('0');
    await number.press('Enter');
    await g.page.waitForTimeout(150);
    t.eq([(await garticState(g)).size, await number.inputValue()], [55, '55'], 'nonsense ignored');
    await number.fill('500');
    await number.press('Enter');
    await g.page.waitForTimeout(150);
    t.eq((await garticState(g)).size, 100, 'too big becomes 100');
  },

  'dragging a slider is never interrupted': async (t) => {
    const g = t.page(await open());
    const range = g.page.locator('.opts input[type=range]').nth(1);
    const before = await range.elementHandle();
    const b = await range.boundingBox();
    await g.page.mouse.move(b.x + b.width - 4, b.y + b.height / 2);
    await g.page.mouse.down();
    for (let i = 1; i <= 6; i++) await g.page.mouse.move(b.x + b.width - 4 - i * 25, b.y + b.height / 2);
    await g.page.waitForTimeout(400);
    await g.page.mouse.up();
    t.ok(await before.evaluate((e) => e.isConnected), 'the same slider all along');
    t.ok((await garticState(g)).op < 10, 'opacity changed (' + (await garticState(g)).op + ')');
  },

  'opacity slider': async (t) => {
    const g = t.page(await open());
    await g.page.locator('.opts input[type=range]').nth(1).evaluate((i) => { i.value = '4'; i.dispatchEvent(new Event('input', { bubbles: true })); });
    await g.page.waitForTimeout(150);
    t.eq((await garticState(g)).op, 4, 'Gartic opacity');
  },

  // React keeps two copies of each fiber; the one on the button can be the older, whose
  // onChangeThickness is closed over an older state (right after Edit: handed in, it does nothing)
  'a size without a button goes through Gartic\'s current props, not the old copy': async (t) => {
    const g = t.page(await open());
    await g.ps(() => {
      const real = document.querySelector('.thickness').__reactFiber$mock.return.memoizedProps.onChangeThickness;
      for (const el of document.querySelectorAll('.thickness')) {
        delete el.__reactFiber$mock;
        const make = () => [{ tag: 5, memoizedProps: { className: 'thickness' } }, { tag: 0, memoizedProps: null }];
        const A = make(), B = make();
        const root = {};
        const rootA = { tag: 3, stateNode: root, child: A[1], return: null, alternate: null };
        const rootB = { tag: 3, stateNode: root, child: B[1], return: null, alternate: rootA };
        rootA.alternate = rootB;
        root.current = rootB;
        for (const [S, other, r] of [[A, B, rootA], [B, A, rootB]]) S.forEach((f, i) => { f.return = S[i + 1] || r; f.child = S[i - 1] || null; f.alternate = other[i]; });
        A[1].memoizedProps = { onChangeThickness: () => {} };
        B[1].memoizedProps = { onChangeThickness: real };
        el.__reactFiber$x = A[0];
      }
    });
    await g.ps(() => PsOnGartic.controls.setSize(7));
    await g.page.waitForTimeout(150);
    t.eq((await garticState(g)).size, 7, 'Gartic has 7');
    t.eq(await g.ps(() => PsOnGartic.controls.size()), 7, 'and so does our bar');
  },

  'undo and redo': async (t) => {
    const g = t.page(await open());
    await g.ps(() => __addPiece('pen', 12, '#000000', 10, [[100, 100], [300, 200]]));
    await g.page.waitForTimeout(100);
    await g.page.click('.paperbar button[aria-label="Undo"]');
    await g.page.waitForTimeout(100);
    t.eq(await g.ps(() => __g.data.length), 0, 'undone');
    await g.page.click('.paperbar button[aria-label="Redo"]');
    await g.page.waitForTimeout(200);
    t.eq(await g.ps(() => __g.data.length), 1, 'redone');
  },
};
