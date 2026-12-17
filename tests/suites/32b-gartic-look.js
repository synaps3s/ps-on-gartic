// The Gartic look (interface/gartic-look.js): Gartic's boxes round a big paper, our parts lent to them

const { open } = require('../lib');

const GARTIC = { storage: { 'ps-on-gartic:settings': JSON.stringify({ look: 'gartic' }) } };
const box = (g, sel) => g.page.locator(sel).first().boundingBox();
const paper = (g) => g.ps(() => { const r = document.querySelector('.draw .core').getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width }; });
const inPs = (g, fn, arg) => g.ps(fn, arg);

// Gartic's tools box in its Animation games (pages/draw, fillBlock): no filled shapes and no
// bucket, its dropper, notes and the frame before's eye instead. The test page's buttons pick by
// themselves only at load: these two get their own clicks
const animation = () => {
  const box = document.querySelector('.draw .tools > div');
  for (const c of ['rec', 'ell', 'fil']) { const b = box.querySelector('.tool.' + c); if (b) b.remove(); }
  const note = document.createElement('button');
  note.className = 'jsx-t1 tool note';
  note.addEventListener('click', () => { box.querySelectorAll('.tool.sel').forEach((x) => x.classList.remove('sel')); note.classList.add('sel'); });
  const hide = document.createElement('button');
  hide.className = 'jsx-t1 tool hide';
  hide.addEventListener('click', () => hide.classList.toggle('hideon'));
  box.querySelector('.tool.undo').before(note, hide);
};
// the drawing's colours over Gartic's palette (pages/draw: section.marks)
const marks = () => {
  const sec = document.createElement('section');
  sec.className = 'marks';
  for (const c of ['#ff0013', '#0050cd']) { const d = document.createElement('div'); d.className = 'color'; d.style.backgroundColor = c; sec.append(d); }
  document.querySelector('.draw .colors .content').prepend(sec);
};
const run = (g, fn) => g.page.evaluate((f) => new Function('return (' + f + ')()')(), fn.toString());
const shadowList = (g, sel, attr) => g.page.evaluate(([q, a]) => [...document.querySelector('ps-on-gartic').shadowRoot.querySelectorAll(q)].filter((x) => x.getBoundingClientRect().width > 0).map((x) => x.getAttribute(a)), [sel, attr]);

module.exports = {
  'Gartic\'s boxes round a big paper, the Studio panels out of sight': async (t) => {
    const g = t.page(await open(GARTIC));
    await g.page.waitForTimeout(500);
    t.eq(await g.page.locator('header.bar').isVisible(), false, 'no Studio top bar');
    t.eq(await g.page.locator('nav.tools').isVisible(), false, 'no Studio tools');
    t.eq(await g.page.locator('aside.side').isVisible(), false, 'no Studio side panel');
    const colours = await box(g, '.gk-colours'), tools = await box(g, '.gk-tools'), head = await box(g, '.gk-head'), bottom = await box(g, '.gk-bottom');
    const p = await paper(g);
    t.ok(p.l >= colours.x + colours.width && p.r <= tools.x, 'paper between the palette and the tools');
    t.ok(p.t >= head.y + head.height - 1 && p.b <= bottom.y, 'paper under the notebook\'s header, over the bottom row');
    t.ok(p.w > 900, 'a big paper (' + Math.round(p.w) + ')');
    t.ok(await g.page.locator('.gk-prompt .prompt-main').isVisible(), 'our prompt in the notebook\'s header');
    t.ok(await g.page.locator('.gk-done .btn.main').isVisible(), 'our Done under the notebook');
    const n = await inPs(g, () => PsOnGartic.palettes.current(PsOnGartic.sidePanel.FALLBACK).c.length);
    t.eq(await g.page.locator('.gk-swatch').count(), n, 'the palette\'s colours, all ' + n);
  },

  // the waiting layers' card and the health ones used to sit on Done, bottom right
  'a card comes up above Done, at the notebook\'s right, not over it': async (t) => {
    const g = t.page(await open(GARTIC));
    await g.page.waitForTimeout(500);
    await g.ps(() => {
      const c = document.createElement('div');
      c.className = 'health test-card';
      c.style.height = '170px';
      document.querySelector('ps-on-gartic').shadowRoot.querySelector('.ps').append(c);
    });
    const card = await box(g, '.test-card'), done = await box(g, '.gk-done'), bottom = await box(g, '.gk-bottom'), tools = await box(g, '.gk-tools');
    t.ok(card.y + card.height <= done.y && card.y + card.height <= bottom.y, 'above Done and the bottom row');
    t.ok(Math.abs(card.x + card.width - (bottom.x + bottom.width)) <= 2, 'its right side on the notebook\'s');
    t.ok(card.x + card.width <= tools.x, 'clear of the tools');
  },

  'a tool\'s button picks it and opens its options next to it; the paper closes them': async (t) => {
    const g = t.page(await open(GARTIC));
    await g.page.click('.gk-tool[data-tool="ers"]');
    await g.page.waitForTimeout(250);
    t.eq(await inPs(g, () => PsOnGartic.gartic.selectedTool()), 'ers', 'Gartic\'s eraser picked');
    t.ok(await g.page.locator('.gk-pop .opts').isVisible(), 'its options in the window');
    const pop = await box(g, '.gk-pop'), tools = await box(g, '.gk-tools');
    t.ok(pop.x + pop.width <= tools.x, 'the window on the paper\'s side of the tools');
    const p = await paper(g);
    await g.page.mouse.move(p.l + 40, p.b - 40);
    await g.page.mouse.down();
    await g.page.mouse.up();
    await g.page.waitForTimeout(200);
    t.eq(await g.page.locator('.gk-pop').isVisible(), false, 'closed by the paper');
    t.ok(await inPs(g, () => !!document.querySelector('ps-on-gartic').shadowRoot.querySelector('header.bar .opts, .ps > .opts')), 'the options back where they were');
  },

  'the filled rectangle is Gartic\'s own, and turns Filled on': async (t) => {
    const g = t.page(await open(GARTIC));
    await g.page.click('.gk-tool[data-tool="rec"]');
    await g.page.waitForTimeout(250);
    t.eq(await inPs(g, () => [PsOnGartic.gartic.selectedTool(), PsOnGartic.settings.get('filledShapes')]), ['rec', true], 'rec, filled');
    // the outline ones are Gartic's too (reb, ellb): the test page has only the filled ones
    await inPs(g, () => PsOnGartic.settings.set('filledShapes', false));
    await g.page.click('.gk-tool[data-tool="ell"]');
    await g.page.waitForTimeout(250);
    t.eq(await inPs(g, () => [PsOnGartic.gartic.selectedTool(), PsOnGartic.settings.get('filledShapes')]), ['ell', true], 'ell, filled');
  },

  '+ opens our tools; one picked shows on +': async (t) => {
    const g = t.page(await open(GARTIC));
    await g.page.click('.gk-tools .gk-tool[aria-label="' + (await inPs(g, () => PsOnGartic.t('gk.more'))) + '"]');
    await g.page.waitForTimeout(200);
    t.ok(await g.page.locator('.gk-more .gk-tool[data-id="lasso"]').isVisible(), 'the lasso among them');
    await g.page.click('.gk-more .gk-tool[data-id="lasso"]');
    await g.page.waitForTimeout(250);
    t.eq(await inPs(g, () => PsOnGartic.pen.mode()), 'lasso', 'the pen in lasso mode');
    t.ok(await inPs(g, () => [...document.querySelector('ps-on-gartic').shadowRoot.querySelectorAll('.gk-tools .gk-tool.on')].length === 1), 'one tool lit: +');
  },

  'Symmetry under + offers its kinds, as in Studio: left and right, top and bottom, four ways, the kaleidoscopes': async (t) => {
    const g = t.page(await open(GARTIC));
    await g.page.click('.gk-tools .gk-tool[aria-label="' + (await inPs(g, () => PsOnGartic.t('gk.more'))) + '"]');
    await g.page.waitForTimeout(200);
    await g.page.click('.gk-more .gk-tool[data-id="symmetry"]');
    await g.page.waitForTimeout(200);
    const items = g.page.locator('.pick-list .pick-item');
    t.eq(await items.count(), 6, 'six choices, off included');
    const k6 = await inPs(g, () => PsOnGartic.t('pen.axis.k6'));
    await g.page.click('.pick-list .pick-item:has-text("' + k6 + '")');
    await g.page.waitForTimeout(250);
    t.eq(await inPs(g, () => [PsOnGartic.settings.get('symmetryAxis'), !!PsOnGartic.pen.settings.sym]), ['k6', true], 'kaleidoscope of 6, on');
    t.ok(await g.page.locator('.gk-pop').isVisible(), 'the + window still open');
    t.ok(await g.page.locator('.gk-more .gk-tool[data-id="symmetry"].on').isVisible(), 'Symmetry lit');
    await g.page.click('.gk-more .gk-tool[data-id="symmetry"]');
    await g.page.waitForTimeout(200);
    const off = await inPs(g, () => PsOnGartic.t('pen.axis.off'));
    await g.page.click('.pick-list .pick-item:has-text("' + off + '")');
    await g.page.waitForTimeout(250);
    t.eq(await inPs(g, () => [PsOnGartic.settings.get('symmetryAxis'), !!PsOnGartic.pen.settings.sym]), ['k6', false], 'off, the kind kept for next time');
  },

  'the colour bar opens the colour section, and it goes back when it closes': async (t) => {
    const g = t.page(await open(GARTIC));
    await g.page.click('.gk-now');
    await g.page.waitForTimeout(200);
    t.ok(await g.page.locator('.gk-pop .sv').isVisible(), 'the shade square in the window');
    await g.page.keyboard.press('Escape');
    await g.page.waitForTimeout(150);
    t.eq(await g.page.locator('.gk-pop').isVisible(), false, 'Esc closes it');
    t.ok(await inPs(g, () => !!document.querySelector('ps-on-gartic').shadowRoot.querySelector('aside.side .sv')), 'the section back in the side panel');
  },

  'a short window: the window by a button stays as wide as the options in it, nothing cut': async (t) => {
    const g = t.page(await open({ width: 1366, height: 650, storage: { 'ps-on-gartic:settings': JSON.stringify({ look: 'gartic', language: 'it' }) } }));
    await g.page.click('.gk-tool[data-tool="pen"]');
    await g.page.waitForTimeout(300);
    const r = await inPs(g, () => {
      const pop = document.querySelector('ps-on-gartic').shadowRoot.querySelector('.gk-pop');
      const box = pop.getBoundingClientRect(), right = box.right - parseFloat(getComputedStyle(pop).paddingRight);
      const past = [...pop.querySelectorAll('.opts .opt > *, .opts .opt')].filter((e) => e.getBoundingClientRect().right > right + 1).map((e) => e.textContent.trim().slice(0, 20));
      const k = +getComputedStyle(pop).getPropertyValue('--k');
      return { width: box.width, k, past, title: parseFloat(getComputedStyle(pop.querySelector('h2')).fontSize) };
    });
    t.ok(r.k < 0.8, 'a short window shrinks Gartic\'s boxes (k ' + r.k.toFixed(2) + ')');
    t.ok(r.width >= 299, 'the window as wide as its options need: ' + Math.round(r.width) + 'px');
    t.eq(r.past, [], 'no option past its edge');
    t.ok(r.title >= 14.5, 'its title as big as on a big screen: ' + r.title + 'px');
  },

  'back to Studio: every part where it was': async (t) => {
    const g = t.page(await open(GARTIC));
    await g.page.click('.gk-wide:has-text("' + (await inPs(g, () => PsOnGartic.t('layer.title'))) + '")');
    await g.page.waitForTimeout(200);
    t.ok(await g.page.locator('.gk-pop .layers').isVisible(), 'the layers in the window');
    await inPs(g, () => PsOnGartic.settings.set('look', 'studio'));
    await g.page.waitForTimeout(400);
    t.eq(await g.page.locator('.gk').isVisible(), false, 'Gartic\'s dress gone');
    const order = await inPs(g, () => {
      const r = document.querySelector('ps-on-gartic').shadowRoot;
      return { bar: !!r.querySelector('header.bar .prompt') && !!r.querySelector('header.bar .btn.main'), side: [...r.querySelector('aside.side').children].map((c) => c.className || c.tagName) };
    });
    t.ok(order.bar, 'prompt and Done back in the top bar');
    t.ok(order.side.join() .indexOf('brushes-section') < order.side.join().indexOf('layers-section'), 'side panel in its order: ' + order.side.join(' | '));
    t.ok(await g.page.locator('header.bar').isVisible(), 'the Studio top bar again');
  },

  'the first visit\'s question: Gartic picked, our lobby, album and the rest are Gartic\'s own': async (t) => {
    const g = t.page(await open());
    t.eq(await inPs(g, () => PsOnGartic.settings.get('lookChosen')), false, 'not asked yet');
    await inPs(g, () => PsOnGartic.lookChoice.show());
    await g.page.waitForTimeout(150);
    // the logo comes from Gartic's site, which the test page isn't
    t.ok(await g.page.locator('.lc-pick[data-look="gartic"]').isVisible() && await g.page.locator('.lc-pick[data-look="gartic"] img[src="/images/phone.svg"]').count() === 1, 'Gartic\'s side with its logo');
    t.ok(await g.page.locator('.lc-pick[data-look="studio"]').isVisible(), 'ours beside it');
    await g.page.click('.lc-pick[data-look="gartic"]');
    await g.page.waitForTimeout(250);
    t.eq(await inPs(g, () => [PsOnGartic.settings.get('look'), PsOnGartic.settings.get('lookChosen'), PsOnGartic.lookChoice.open()]), ['gartic', true, false], 'Gartic look, asked, closed');
    t.eq(await inPs(g, () => ['studioLobby', 'studioAlbum', 'studioTurns', 'studioPopups', 'studioMod'].map((k) => PsOnGartic.studio(k))), [false, false, false, false, false], 'our other screens off');
    await inPs(g, () => PsOnGartic.lookChoice.tick());
    t.eq(await inPs(g, () => PsOnGartic.lookChoice.open()), false, 'not asked again');
  },

  'Animation games: notes and the frame before\'s eye instead of the filled shapes and the bucket': async (t) => {
    const g = t.page(await open(GARTIC));
    t.eq(await shadowList(g, '.gk-tools > .gk-tool[data-tool]', 'data-tool'), ['pen', 'ers', 'reb', 'ellb', 'rec', 'ell', 'lin', 'fil'], 'a drawing game: Gartic\'s eight');
    await run(g, animation);
    await g.page.waitForTimeout(500);
    t.eq(await shadowList(g, '.gk-tools > .gk-tool[data-tool]', 'data-tool'), ['pen', 'ers', 'reb', 'ellb', 'lin', 'note', 'hide'], 'Animation: as Gartic has them');
    await g.page.click('.gk-tool[data-tool="note"]');
    await g.page.waitForTimeout(250);
    t.eq(await inPs(g, () => PsOnGartic.gartic.selectedTool()), 'note', 'Gartic\'s notes picked');
    t.ok(await g.page.locator('.gk-tool[data-tool="note"].on').count() === 1, 'and lit');
    t.eq(await g.page.locator('.gk-pop').isVisible(), false, 'nothing to set: no window');
    await g.page.click('.gk-tool[data-tool="hide"]');
    await g.page.waitForTimeout(250);
    t.eq(await inPs(g, () => PsOnGartic.gartic.lastHidden()), true, 'the frame before hidden by Gartic\'s own eye');
    t.eq(await g.page.locator('.gk-tool[data-tool="hide"]').getAttribute('aria-pressed'), 'true', 'ours says so');
    // Studio: the same two, after our tools
    await inPs(g, () => PsOnGartic.settings.set('look', 'studio'));
    await g.page.waitForTimeout(500);
    t.eq(await shadowList(g, 'nav.tools [data-gartic]', 'data-gartic'), ['note', 'hide'], 'Studio: notes and the eye');
    const labels = await inPs(g, () => ['tool.fil', 'tool.filled'].map((k) => PsOnGartic.t(k)));
    t.eq(await shadowList(g, 'nav.tools .tool[aria-label="' + labels[0] + '"], nav.tools .tool[aria-label="' + labels[1] + '"]', 'aria-label'), [], 'the bucket and Filled out of sight');
  },

  'the drawing\'s colours over the palette, kept out of Gartic\'s own': async (t) => {
    const g = t.page(await open(GARTIC));
    await run(g, marks);
    await g.page.waitForTimeout(500);
    t.eq(await inPs(g, () => PsOnGartic.gartic.marks()), ['#FF0013', '#0050CD'], 'read from Gartic');
    t.eq(await shadowList(g, '.gk-marks .gk-swatch', 'data-colour'), ['#FF0013', '#0050CD'], 'over our palette');
    t.eq(await inPs(g, () => PsOnGartic.controls.palette().length), 18, 'Gartic\'s palette still its 18');
    await inPs(g, () => PsOnGartic.settings.set('look', 'studio'));
    await g.page.waitForTimeout(500);
    t.eq(await shadowList(g, 'aside.side .swatches.marks .swatch', 'data-colour'), ['#FF0013', '#0050CD'], 'Studio: in the colour section');
  },

  'the biggest palette in its box at once, no scrolling, small swatches close together': async (t) => {
    for (const [width, height] of [[1600, 900], [1280, 720]]) {
      const g = t.page(await open({ ...GARTIC, width, height }));
      // one of yours, as big as they go
      await inPs(g, () => PsOnGartic.palettes.create(null, { c: Array.from({ length: PsOnGartic.palettes.MAX }, (_, i) => '#' + (0x101010 + i * 0x030507).toString(16).slice(-6)) }));
      await g.page.waitForTimeout(500);
      const r = await g.page.evaluate(() => {
        const sr = document.querySelector('ps-on-gartic').shadowRoot;
        const box = sr.querySelector('.gk-swatches'), view = sr.querySelector('.gk-view').getBoundingClientRect();
        const sw = [...box.children].map((x) => x.getBoundingClientRect());
        return { n: sw.length, scroll: box.scrollHeight - box.clientHeight, size: Math.round(sw[0].width), last: Math.round(sw[sw.length - 1].bottom), view: Math.round(view.top), H: innerHeight };
      });
      t.ok(r.scroll <= 1, width + 'x' + height + ': all ' + r.n + ' without scrolling (' + r.scroll + ')');
      t.ok(r.last < r.view && r.view < r.H, 'the view box still under it');
      t.ok(r.size >= 8 && r.size <= 24, 'swatches of ' + r.size + 'px');
    }
  },

  'the colours bigger with + over Palettes, smaller again with -, kept; the buttons stay put': async (t) => {
    const g = t.page(await open(GARTIC));
    await g.page.waitForTimeout(500);
    const look = () => g.page.evaluate(() => {
      const sr = document.querySelector('ps-on-gartic').shadowRoot;
      const r = (q) => { const b = sr.querySelector(q).getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width)]; };
      const sw = [...sr.querySelectorAll('.gk-swatches .gk-swatch')].map((x) => x.getBoundingClientRect());
      const box = sr.querySelector('.gk-swatches');
      return { size: Math.round(sw[0].width), cols: sw.filter((x) => Math.round(x.top) === Math.round(sw[0].top)).length,
        less: r('.gk-sw-less'), more: r('.gk-sw-more'), palettes: r('.gk-palettes'), lessOff: sr.querySelector('.gk-sw-less').disabled,
        moreOff: sr.querySelector('.gk-sw-more').disabled, scroll: box.scrollHeight - box.clientHeight, step: PsOnGartic.settings.get('gkSwatches') };
    });
    const a = await look();
    t.eq([a.cols, a.lessOff, a.moreOff, a.step], [5, true, false, 0], 'Gartic\'s 18 in 5 columns, - off');
    t.ok(a.less[1] + 10 < a.palettes[1] && a.more[1] === a.less[1], 'the two over Palettes, side by side');
    await g.page.click('.gk-sw-more');
    await g.page.waitForTimeout(200);
    const b = await look();
    t.ok(b.size > a.size && b.cols === 4, 'bigger, in 4 columns: ' + a.size + ' > ' + b.size + 'px');
    t.eq([b.less, b.more, b.palettes], [a.less, a.more, a.palettes], 'nothing over them moved');
    await g.page.click('.gk-sw-more');
    await g.page.waitForTimeout(200);
    const c = await look();
    t.ok(c.size > b.size && c.cols === 3, 'bigger again, in Gartic\'s 3 columns: ' + c.size + 'px');
    t.eq([c.moreOff, c.lessOff, c.scroll <= 1], [true, false, true], 'as big as they go, all 18 still in sight');
    t.eq(await g.page.evaluate(() => JSON.parse(localStorage.getItem('ps-on-gartic:settings')).gkSwatches), 2, 'kept');
    await g.page.click('.gk-sw-less');
    await g.page.click('.gk-sw-less');
    await g.page.waitForTimeout(200);
    const d = await look();
    t.eq([d.size, d.cols, d.lessOff, d.step], [a.size, 5, true, 0], 'back to the size that fits them all');
    // a big palette of yours: + still makes them bigger, the rest scrolls
    await inPs(g, () => PsOnGartic.palettes.create(null, { c: Array.from({ length: PsOnGartic.palettes.MAX }, (_, i) => '#' + (0x101010 + i * 0x030507).toString(16).slice(-6)) }));
    await g.page.waitForTimeout(400);
    const e = await look();
    await g.page.click('.gk-sw-more');
    await g.page.waitForTimeout(200);
    const f = await look();
    t.ok(f.size > e.size && f.cols === e.cols - 1, '64 colours: ' + e.cols + ' columns, then ' + f.cols + ' of ' + f.size + 'px');
  },

  'Settings\' own button wherever nothing of ours has one: Classic': async (t) => {
    const g = t.page(await open(GARTIC));
    await g.page.waitForTimeout(400);
    t.eq(await g.page.locator('.gear-dock').isVisible(), false, 'not with the notebook\'s own');
    await inPs(g, () => PsOnGartic.settings.set('mode', 'classic'));
    await g.page.waitForTimeout(700);
    t.ok(await g.page.locator('.gear-dock').isVisible(), 'in Classic');
    await g.page.click('.gear-dock');
    await g.page.waitForTimeout(300);
    t.ok(await g.page.locator('.settings').isVisible(), 'it opens Settings');
  },

  'Settings › Gartic: the logo card turns the look on and off; Layout says it\'s Gartic\'s': async (t) => {
    const g = t.page(await open());
    await inPs(g, () => PsOnGartic.settingsWindow.open('gartic'));
    await g.page.waitForTimeout(200);
    t.ok(await g.page.locator('.gk-card img[src="/images/phone.svg"]').count() === 1, 'Gartic Phone\'s logo, from its own site');
    await g.page.click('.gk-card');
    await g.page.waitForTimeout(300);
    t.eq(await inPs(g, () => PsOnGartic.settings.get('look')), 'gartic', 'look on');
    await inPs(g, () => PsOnGartic.settingsWindow.open('layout'));
    await g.page.waitForTimeout(200);
    t.ok(await g.page.locator('.gk-lock').isVisible(), 'Layout: the note');
    t.ok(await g.page.locator('.gk-locked').count() >= 3, 'Layout: its choices locked');
  },

  'Settings in the Gartic look: Gartic\'s dress (its titles, two-way switches, menus), working as before': async (t) => {
    const g = t.page(await open(GARTIC));
    await inPs(g, () => PsOnGartic.settingsWindow.open('gartic'));
    await g.page.waitForTimeout(300);
    t.ok(await inPs(g, () => document.querySelector('ps-on-gartic').shadowRoot.querySelector('.ps').classList.contains('gk-look')), 'the frame says it');
    const font = (sel) => g.page.locator(sel).first().evaluate((e) => getComputedStyle(e).fontFamily);
    t.ok((await font('.window-head h1')).includes('Black'), 'the title in Gartic\'s Black');
    const sw = g.page.locator('.window .switch').first();
    t.eq(await sw.evaluate((e) => [e.getAttribute('data-off'), e.getAttribute('data-on'), getComputedStyle(e).width]), ['Off', 'On', '150px'], 'switches with Gartic\'s two words');
    const key = await sw.getAttribute('aria-label');
    const before = await inPs(g, () => PsOnGartic.settings.get('hideLogo'));
    await sw.click();
    t.eq(await inPs(g, () => PsOnGartic.settings.get('hideLogo')), !before, 'a switch still switches (' + key + ')');
    await inPs(g, () => PsOnGartic.settings.set('look', 'studio'));
    await g.page.waitForTimeout(300);
    t.eq(await inPs(g, () => document.querySelector('ps-on-gartic').shadowRoot.querySelector('.ps').classList.contains('gk-look')), false, 'Studio: its own dress again');
  },

  'Settings › Words in the Gartic look: its switches have Gartic\'s two words too': async (t) => {
    const g = t.page(await open(GARTIC));
    await inPs(g, () => PsOnGartic.settingsWindow.open('words'));
    await g.page.waitForTimeout(300);
    const bare = await g.page.evaluate(() => [...document.querySelector('ps-on-gartic').shadowRoot.querySelectorAll('.window .switch')].filter((x) => !x.getAttribute('data-off') || !x.getAttribute('data-on')).length);
    t.eq(bare, 0, 'no switch without its words');
  },

  'Settings: every group\'s title has room above it, Words too': async (t) => {
    const g = t.page(await open(GARTIC));
    await inPs(g, () => PsOnGartic.settingsWindow.open('words'));
    await g.page.waitForTimeout(300);
    const gaps = await g.page.evaluate(() => [...document.querySelector('ps-on-gartic').shadowRoot.querySelectorAll('.settings-body .group-title')].map((title) => {
      const prev = title.closest('.group-box').previousElementSibling;
      return prev ? Math.round(title.getBoundingClientRect().top - prev.getBoundingClientRect().bottom) : null;
    }).filter((x) => x !== null));
    t.ok(gaps.length >= 2 && gaps.every((x) => x >= 16), 'space above each title: ' + gaps.join(', '));
  },

  'the view box: the grid offers its sizes; behind its +, the mirror flips the view, Perspective opens its options': async (t) => {
    const g = t.page(await open(GARTIC));
    await g.page.click('.gk-view .gk-tool[aria-label="Grid"]');
    await g.page.waitForTimeout(200);
    const items = await g.page.locator('.pick-list .pick-item').allInnerTexts();
    t.eq(items.length, 5, 'off and four sizes: ' + items.join(' | '));
    await g.page.click('.pick-list .pick-item:has-text("3 × 3")');
    await g.page.waitForTimeout(200);
    t.eq(await g.ps(() => [PsOnGartic.settings.get('grid'), PsOnGartic.settings.get('gridStep')]), [true, 3], 'thirds on');
    t.ok(await g.page.locator('.gk-view .gk-tool.on[aria-label="Grid"]').isVisible(), 'lit');
    await g.page.click('.gk-view .gk-tool[aria-label="Grid"]');
    await g.page.click('.pick-list .pick-item:has-text("Off")');
    t.eq(await g.ps(() => PsOnGartic.settings.get('grid')), false, 'and off');

    // the mirror and Perspective are behind the view box's + (interface/gartic-look.js)
    await g.page.click('.gk-view .gk-tool[aria-label="More tools"]');
    await g.page.click('.gk-pop .gk-tool[aria-label^="Mirror the view"]');
    await g.page.waitForTimeout(300);
    t.ok(await g.ps(() => PsOnGartic.rotate.mirrored()), 'mirrored');
    t.ok(await g.page.locator('.gk-pop .gk-tool.on[aria-label^="Mirror the view"]').isVisible(), 'lit');
    await g.page.click('.gk-view .gk-levels');
    await g.page.waitForTimeout(300);
    t.ok(!(await g.ps(() => PsOnGartic.rotate.mirrored())), 'the view back as it was');

    await g.page.click('.gk-view .gk-tool[aria-label="More tools"]');
    await g.page.click('.gk-pop .gk-tool[aria-label="Perspective"]');
    await g.page.waitForTimeout(400);
    t.eq(await g.ps(() => PsOnGartic.pen.mode()), 'persp', 'its points to move');
    t.ok(await g.page.locator('.gk-pop:has-text("Kind")').isVisible(), 'its options next to it');
    t.eq(await g.page.locator('.gk-tools .gk-tool.on').count(), 0, 'no tool of Gartic\'s lit');
    const p = await paper(g);
    await g.page.mouse.click(p.l + 200, p.t + 150);
    await g.page.waitForTimeout(250);
    t.ok(await g.page.locator('.gk-pop:has-text("Kind")').isVisible(), 'the window stays while the points move');
    t.eq(await g.ps(() => __g.data.length), 0, 'nothing drawn');
    await g.page.keyboard.press('Escape');
    await g.page.waitForTimeout(250);
    t.ok(!(await g.page.locator('.gk-pop').isVisible()), 'Esc: the window closes first');
    await g.page.keyboard.press('Escape');
    await g.page.waitForTimeout(250);
    t.eq(await g.ps(() => PsOnGartic.pen.mode()), 'draw', 'again: drawing again');
    t.ok(await g.ps(() => PsOnGartic.perspective.shown()), 'the guides stay');
  },

  'the boxes breathe: Gartic\'s tools a little apart, across and down': async (t) => {
    const g = t.page(await open(GARTIC));
    const b = await g.page.evaluate(() => [...document.querySelector('ps-on-gartic').shadowRoot.querySelectorAll('.gk-tools > .gk-tool')].slice(0, 3).map((x) => x.getBoundingClientRect()).map((r) => ({ l: r.left, r: r.right, t: r.top, b: r.bottom })));
    const across = b[1].l - b[0].r, down = b[2].t - b[0].b;
    t.ok(across >= 14 && down >= 14, 'apart: ' + Math.round(across) + ' across, ' + Math.round(down) + ' down');
  },
};

