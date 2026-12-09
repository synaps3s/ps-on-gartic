// Settings › Tools and keys: order, hidden tools, two columns, a key for each tool

const { open } = require('../lib');

const tool = (g) => g.ps(() => __g.tool);
const mode = (g) => g.ps(() => PsOnGartic.pen.mode());
const panelOrder = (g) => g.page.locator('nav.tools button.tool').evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-label')));

module.exports = {
  'keys: each tool has one, ours come before Gartic\'s': async (t) => {
    // the fake Gartic only has the filled rectangle
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ filledShapes: true }) } }));
    await g.page.keyboard.press('r');
    await g.page.waitForTimeout(300);
    t.eq(await tool(g), 'rec', 'R: rectangle');
    t.eq(await g.page.locator('nav.tools button[aria-label="Rectangle"]').getAttribute('aria-pressed'), 'true', 'shown as on');
    await g.page.keyboard.press('p');
    await g.page.waitForTimeout(300);
    t.eq(await mode(g), 'curve', 'P: curve');
    await g.page.keyboard.press('m');
    t.eq(await mode(g), 'copy', 'M: copy and paste');
    await g.page.keyboard.press('b');
    await g.page.waitForTimeout(300);
    t.eq([await mode(g), await tool(g)], ['draw', 'pen'], 'B: back to the pen');
    await g.page.keyboard.press('s');
    t.eq(await g.ps(() => PsOnGartic.pen.settings.sym), true, 'S: symmetry on');
    await g.page.keyboard.press('s');
    t.eq(await g.ps(() => PsOnGartic.pen.settings.sym), false, 'S again: off');
    t.eq(await g.page.locator('nav.tools button[aria-label="Pen"]').getAttribute('title'), 'Pen (B)', 'the key is in the tip');
  },

  'keys: changed, taken from another tool, and not while typing': async (t) => {
    const g = t.page(await open());
    await g.ps(() => PsOnGartic.keys.set('pen', 'E'));
    t.eq(await g.ps(() => [PsOnGartic.keys.of('pen'), PsOnGartic.keys.of('ers')]), ['E', ''], 'E moves from the eraser to the pen');
    await g.page.click('nav.tools button[aria-label="Line"]');
    await g.page.waitForTimeout(200);
    await g.page.keyboard.press('e');
    await g.page.waitForTimeout(300);
    t.eq(await tool(g), 'pen', 'E is the pen now, Gartic\'s eraser key doesn\'t get it');
    await g.page.keyboard.press('b');
    await g.page.waitForTimeout(300);
    t.eq(await tool(g), 'pen', 'B, now free, goes to Gartic as before');
    await g.ps(() => PsOnGartic.settingsWindow.open('translation'));
    await g.page.waitForTimeout(200);
    await g.page.locator('.settings-body input[type=text]').first().focus();
    await g.page.keyboard.press('l');
    await g.page.waitForTimeout(200);
    t.eq(await tool(g), 'pen', 'typing an L in a field is just a letter');
  },

  'panel: order, hidden tools and two columns from the settings': async (t) => {
    // tall enough for one column: a shorter window gets two by itself (next test)
    const g = t.page(await open({ height: 1200 }));
    const narrow = await g.ps(() => PsOnGartic.toolsPanel.width());
    await g.ps(() => {
      const o = PsOnGartic.toolsPanel.order();
      o.splice(o.indexOf('fil'), 1);
      o.unshift('fil');
      PsOnGartic.settings.set('toolsOrder', o);
      PsOnGartic.settings.set('toolsHidden', ['ghost', 'curve']);
      PsOnGartic.settings.set('toolsColumns', 2);
    });
    await g.page.waitForTimeout(300);
    const labels = await panelOrder(g);
    t.eq(labels.slice(0, 3), ['Fill', 'Pen', 'Eraser'], 'fill first');
    t.ok(!labels.includes('Ghosts') && !labels.includes('Curve'), 'hidden tools are gone');
    await g.page.keyboard.press('p');
    t.eq(await mode(g), 'curve', 'a hidden tool\'s key still works');
    const wide = await g.ps(() => PsOnGartic.toolsPanel.width());
    t.ok(wide > narrow * 1.5, 'two columns: wider (' + narrow + ' -> ' + wide + ')');
    const first = await g.page.locator('nav.tools .tgroup').first().locator('button').evaluateAll((bs) => bs.map((b) => Math.round(b.getBoundingClientRect().top)));
    t.eq(first[0], first[1], 'side by side');
    t.ok(await g.ps(() => { const p = PsOnGartic.fit.paperRect(); const n = document.querySelector('ps-on-gartic').shadowRoot.querySelector('nav.tools').getBoundingClientRect(); return p.left >= n.right - 1; }), 'the paper starts after the wider panel');
  },

  'panel: a short window gets tighter buttons, then two columns, every tool in sight': async (t) => {
    const inSight = (g) => g.ps(() => {
      const nav = document.querySelector('ps-on-gartic').shadowRoot.querySelector('nav.tools');
      const r = nav.getBoundingClientRect();
      const out = [...nav.querySelectorAll('button.tool')].filter((b) => !b.closest('.hidden') && b.getBoundingClientRect().bottom > r.bottom + 1).length;
      return { cls: nav.className, scrolls: nav.scrollHeight > nav.clientHeight + 1, out };
    });
    const tall = t.page(await open({ height: 1200 }));
    const one = await inSight(tall);
    t.ok(!/\b(two|tight)\b/.test(one.cls) && !one.scrolls, 'a tall window: one column as it comes (' + one.cls + ')');
    const mid = t.page(await open({ width: 1920, height: 955 }));
    const tight = await inSight(mid);
    t.ok(/\btight\b/.test(tight.cls) && !/\btwo\b/.test(tight.cls) && !tight.scrolls, '1920x955: one column of tighter buttons (' + tight.cls + ')');
    const short = t.page(await open({ width: 1366, height: 650 }));
    const two = await inSight(short);
    t.ok(/\btwo\b/.test(two.cls) && !two.scrolls && two.out === 0, '1366x650: two columns, none out of sight (' + two.cls + ')');
    await short.page.setViewportSize({ width: 1600, height: 1200 });
    await short.page.waitForTimeout(700);
    const back = await inSight(short);
    t.ok(!/\b(two|tight)\b/.test(back.cls), 'the window made taller: one column again (' + back.cls + ')');
  },

  'bars: in a narrow window the options and the paper\'s bar keep everything in sight': async (t) => {
    for (const lang of ['it', 'pt']) {
      const g = t.page(await open({ width: 1280, height: 600, storage: { 'ps-on-gartic:settings': JSON.stringify({ language: lang }) } }));
      await g.page.waitForTimeout(500);
      const r = await g.ps(() => {
        const sr = document.querySelector('ps-on-gartic').shadowRoot;
        return ['.opts', '.paperbar'].map((sel) => { const b = sr.querySelector(sel); return sel + (b.scrollWidth > b.clientWidth + 1 ? ' cut by ' + (b.scrollWidth - b.clientWidth) + 'px' : ' fits') + (b.classList.contains('narrow') ? ' (narrow)' : ''); });
      });
      t.ok(r.every((x) => / fits/.test(x)), lang + ': ' + r.join(', '));
    }
    const wide = t.page(await open({ width: 1920, height: 955 }));
    t.ok(await wide.ps(() => !document.querySelector('ps-on-gartic').shadowRoot.querySelector('.opts').classList.contains('narrow')), 'a wide window: the options bar as it comes');
  },

  'settings: a new key from the keyboard, order with Alt + arrows, back to how it came': async (t) => {
    const g = t.page(await open());
    await g.ps(() => PsOnGartic.settingsWindow.open('tools'));
    await g.page.waitForTimeout(200);
    await g.page.click('.settings-body button.keycap[aria-label="Change the key: Pen"]');
    t.eq(await g.page.locator('.settings-body button.keycap.wait').innerText(), 'Press a letter', 'waiting for a letter');
    await g.page.keyboard.press('z');
    t.eq(await g.ps(() => PsOnGartic.keys.of('pen')), 'B', 'Z is undo, not taken');
    await g.page.keyboard.press('k');
    await g.page.waitForTimeout(100);
    t.eq(await g.ps(() => PsOnGartic.keys.of('pen')), 'K', 'K for the pen');
    await g.page.click('.settings-body button.keycap[aria-label="Change the key: Eraser"]');
    await g.page.keyboard.press('Escape');
    await g.page.waitForTimeout(100);
    t.ok(await g.ps(() => PsOnGartic.settingsWindow.isOpen()), 'Esc stops waiting, the window stays');
    t.eq(await g.ps(() => PsOnGartic.keys.of('ers')), 'E', 'eraser as it was');
    await g.page.click('.settings-body button.keycap[aria-label="Change the key: Eraser"]');
    await g.page.keyboard.press('Backspace');
    await g.page.waitForTimeout(100);
    t.eq(await g.ps(() => PsOnGartic.keys.of('ers')), '', 'Backspace: no key');

    await g.page.locator('.settings-body .trow').first().focus();
    await g.page.keyboard.press('Alt+ArrowDown');
    await g.page.waitForTimeout(200);
    t.eq((await g.ps(() => PsOnGartic.toolsPanel.order())).slice(0, 2), ['ers', 'pen'], 'Alt + down moves the pen after the eraser');
    t.eq((await panelOrder(g)).slice(0, 2), ['Eraser', 'Pen'], 'the panel follows');

    await g.page.click('.settings-body button.eye[aria-label="Show or hide in the panel: Ghosts"]');
    t.eq(await g.ps(() => PsOnGartic.settings.get('toolsHidden')), ['ghost'], 'the eye hides it');
    await g.page.click('.settings-body .tool-actions button:has-text("Back to how it came")');
    await g.page.waitForTimeout(200);
    t.eq(await g.ps(() => [PsOnGartic.settings.get('toolsOrder'), PsOnGartic.settings.get('toolsHidden'), PsOnGartic.settings.get('keys')]), [null, [], {}], 'all back');
  },

  'order: tools of a newer version find their place in an old saved order': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ toolsOrder: ['ers', 'pen', '|', 'fil', 'nope', '~', 'filled'] }) } }));
    const o = await g.ps(() => PsOnGartic.toolsPanel.order());
    t.eq(o.slice(0, 2), ['ers', 'pen'], 'saved order kept');
    t.eq(o[2], 'lin', 'a missing tool goes after the ones before it by default');
    t.ok(!o.includes('nope'), 'unknown ids dropped');
    t.eq(o.filter((x) => x === '~').length, 1, 'one bottom');
    t.ok(['lin', 'curve', 'rect', 'ellipse', 'dropper', 'shift', 'select', 'ghost', 'symmetry', 'snap'].every((x) => o.includes(x)), 'every tool is there');
    t.ok(o.indexOf('symmetry') > o.indexOf('~'), 'bottom tools at the bottom');
  },

  'Escape closes our window, list or popover first, with the hand or a tool on': async (t) => {
    const g = t.page(await open());
    const state = () => g.ps(() => ({ window: PsOnGartic.settingsWindow.isOpen(), list: !!document.querySelector('ps-on-gartic').shadowRoot.querySelector('.pick-list'), hand: PsOnGartic.zoom.hand(), mode: PsOnGartic.pen.mode() }));
    const esc = async () => { await g.page.keyboard.press('Escape'); await g.page.waitForTimeout(150); return state(); };
    await g.ps(() => { PsOnGartic.zoom.zoomIn(); PsOnGartic.zoom.setHand(true); PsOnGartic.settingsWindow.open(); });
    await g.page.waitForTimeout(200);
    t.eq(await esc(), { window: false, list: false, hand: true, mode: 'draw' }, 'the hand on: one Escape closes the window');
    t.eq((await esc()).hand, false, 'the next one puts the hand down');
    await g.ps(() => {
      PsOnGartic.zoom.setHand(true);
      const b = document.querySelector('ps-on-gartic').shadowRoot.querySelector('nav.tools .tool');
      PsOnGartic.ui.showList(b, { label: 'x', choices: [[1, 'one']], get: () => 1, set() {} });
    });
    t.eq(await esc(), { window: false, list: false, hand: true, mode: 'draw' }, 'a list: closed first');
    await g.ps(() => { PsOnGartic.zoom.setHand(false); PsOnGartic.pen.setMode('move'); PsOnGartic.settingsWindow.open(); });
    await g.page.waitForTimeout(200);
    t.eq(await esc(), { window: false, list: false, hand: false, mode: 'move' }, 'Select and move on: the window closes, the tool stays');
    t.eq((await esc()).mode, 'draw', 'the next one leaves the tool');
  },
};
