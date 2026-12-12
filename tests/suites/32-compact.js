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

  'Compact: a big palette fits the column, swatches close together, the panel\'s button still in sight': async (t) => {
    for (const [width, height] of [[1600, 900], [1280, 720]]) {
      const g = t.page(await open({ width, height, storage: settings({ compact: true, panelsOpen: false }) }));
      for (const c of ['#112233', '#445566', '#778899', '#AA0000']) { await g.ps((x) => PsOnGartic.controls.setColour(x), c); await g.page.waitForTimeout(80); }
      await g.ps(() => PsOnGartic.palettes.create(null, { c: Array.from({ length: PsOnGartic.palettes.MAX }, (_, i) => '#' + (0x101010 + i * 0x030507).toString(16).slice(-6)) }));
      await g.page.waitForTimeout(600);
      const r = await g.ps(() => {
        const col = document.querySelector('ps-on-gartic').shadowRoot.querySelector('aside.colours');
        const box = col.querySelector('.cc-swatches:not(.recent)'), more = col.querySelector('.cc-more').getBoundingClientRect();
        const sw = [...col.querySelectorAll('.swatch')].map((x) => x.getBoundingClientRect());
        return { n: box.children.length, scroll: box.scrollHeight - box.clientHeight, low: Math.round(Math.max(...sw.map((x) => x.bottom))), more: Math.round(more.top), moreEnd: Math.round(more.bottom), H: innerHeight,
          gap: Math.round(sw[1].left - sw[0].right) };
      });
      t.ok(r.n === 64 && r.scroll <= 1, width + 'x' + height + ': all ' + r.n + ' without scrolling (' + r.scroll + ')');
      t.ok(r.low < r.more && r.moreEnd <= r.H, 'every swatch over the panel\'s button, the button on screen ' + JSON.stringify(r));
      t.ok(r.gap <= 3, 'close together: ' + r.gap + 'px apart');
    }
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
