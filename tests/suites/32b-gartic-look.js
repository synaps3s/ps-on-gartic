// The Gartic look (interface/gartic-look.js): Gartic's boxes round a big paper, our parts lent to them

const { open } = require('../lib');

const GARTIC = { storage: { 'ps-on-gartic:settings': JSON.stringify({ look: 'gartic' }) } };
const box = (g, sel) => g.page.locator(sel).first().boundingBox();
const paper = (g) => g.ps(() => { const r = document.querySelector('.draw .core').getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width }; });
const inPs = (g, fn, arg) => g.ps(fn, arg);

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
};
