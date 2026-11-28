// Settings › Layout › Compact: tools close together on one side, the colours on the other, as in Gartic

const { open } = require('../lib');

const settings = (more) => ({ 'ps-on-gartic:settings': JSON.stringify({ ...more }) });
const look = (g) => g.ps(() => {
  const sr = document.querySelector('ps-on-gartic').shadowRoot;
  const vis = (sel) => { const e = sr.querySelector(sel); return !!e && !e.classList.contains('hidden') && e.offsetWidth > 0; };
  const side = (sel) => { const e = sr.querySelector(sel); return e.classList.contains('at-left') ? 'left' : e.classList.contains('at-right') ? 'right' : '?'; };
  return {
    tools: side('.ps > nav.tools'), colours: vis('.ps > aside.colours') ? side('.ps > aside.colours') : null,
    panel: vis('.ps > aside.side'), compact: sr.querySelector('nav.tools').classList.contains('compact'),
    paper: Math.round(document.querySelector('.draw .core').getBoundingClientRect().width),
  };
});

module.exports = {
  'Compact: tools on the right, colours on the left, a bigger paper; the full panel opens from the colours': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    const normal = await look(g);
    t.eq([normal.tools, normal.colours, normal.panel, normal.compact], ['left', null, true, false], 'Normal as before');
    await g.ps(() => { PsOnGartic.settings.set('compact', true); PsOnGartic.settings.set('panelsOpen', false); });
    await g.page.waitForTimeout(800);
    const c = await look(g);
    t.eq([c.tools, c.colours, c.panel, c.compact], ['right', 'left', false, true], 'tools right, colours left, panel closed');
    t.ok(c.paper > normal.paper, 'a bigger paper: ' + normal.paper + ' -> ' + c.paper);

    await g.page.click('aside.colours .swatch[data-colour="#0050CD"]');
    await g.page.waitForTimeout(300);
    t.eq((await g.ps(() => PsOnGartic.controls.colour())).toLowerCase(), '#0050cd', 'a colour picked from the column');
    t.ok(await g.page.locator('aside.colours .swatch.on').count() >= 1, 'shown as picked');

    await g.page.click('aside.colours .cc-more');
    await g.page.waitForTimeout(500);
    const open1 = await look(g);
    t.eq([open1.colours, open1.panel], [null, true], 'the full panel in place of the colours');
    await g.ps(() => PsOnGartic.settings.set('panelsOpen', false));
    await g.page.waitForTimeout(400);
    t.eq((await look(g)).colours, 'left', 'closed: the colours again');

    await g.ps(() => PsOnGartic.settings.set('layout', 'left'));
    await g.page.waitForTimeout(500);
    const l = await look(g);
    t.eq([l.tools, l.colours], ['left', 'right'], 'the other way round');
  },

  'Settings › Layout: Normal and Compact cards': async (t) => {
    const g = t.page(await open({ storage: settings({ language: 'en' }) }));
    await g.ps(() => PsOnGartic.settingsWindow.open('layout'));
    await g.page.waitForTimeout(400);
    await g.page.click('.window .theme-card:has-text("Compact")');
    await g.page.waitForTimeout(500);
    t.eq(await g.ps(() => [PsOnGartic.settings.get('compact'), PsOnGartic.settings.get('panelsOpen')]), [true, false], 'Compact, panel closed');
    t.ok(await g.page.locator('.window .theme-card.on:has-text("Colours left, tools right")').isVisible(), 'the side card says where things are');
    await g.page.click('.window .theme-card:has-text("Normal")');
    await g.page.waitForTimeout(300);
    t.eq(await g.ps(() => [PsOnGartic.settings.get('compact'), PsOnGartic.settings.get('panelsOpen')]), [false, true], 'back to Normal, panel open');
  },
};
