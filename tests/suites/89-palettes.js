// features/palettes.js, the Colour panel's palette list and the Palettes window

const { open } = require('../lib');

module.exports = {
  'the Colour panel: Gartic\'s palette, a ready-made one from the list, its credit, a swatch picked': async (t) => {
    const g = t.page(await open());
    t.ok((await g.page.locator('.side .pal-pick').innerText()).includes("Gartic's"), "Gartic's to begin with");
    await g.page.click('.side .pal-pick');
    t.ok(await g.page.locator('.pick-list .pal-strip').count() > 10, 'every palette with its strip of colours');
    await g.page.click('.pick-list .pick-item:has-text("PICO-8")');
    await g.page.waitForTimeout(300);
    t.eq(await g.page.locator('.side .swatches').first().locator('.swatch').count(), 16, 'its 16 colours');
    t.ok((await g.page.locator('.side .pal-credit').innerText()).includes('Lexaloffle'), 'and who made it');
    await g.page.click('.side .swatch[data-colour="#FF004D"]');
    await g.page.waitForTimeout(400);
    t.eq((await g.ps(() => PsOnGartic.controls.colour())).toUpperCase(), '#FF004D', 'the colour you draw with');
  },

  'yours: up to 64 colours, pasted from a list, shared as a code': async (t) => {
    const g = t.page(await open());
    const res = await g.ps(() => {
      const P = PsOnGartic.palettes;
      const p = P.create(null, { name: 'Comic', c: ['#1b1b1b'] });
      const many = Array.from({ length: 80 }, (_, i) => '#' + (0x100000 + i * 1234).toString(16).slice(0, 6));
      const big = P.save({ ...p, c: [...p.c, ...P.parse('#ff004d, 29adff ffec27 and nothing else'), ...many] });
      const back = P.fromCode(P.code(big));
      return { inUse: PsOnGartic.settings.get('palette') === back.id, first: big.c.slice(0, 4), n: big.c.length, same: back.c.join() === big.c.join(), name: back.name, bad: P.fromCode('hello') };
    });
    t.eq(res, { inUse: true, first: ['#1B1B1B', '#FF004D', '#29ADFF', '#FFEC27'], n: 64, same: true, name: 'Comic', bad: null }, 'pasted, kept to 64, the same from its code');
  },

  'the Palettes window: ready-made ones can only be copied, yours can be changed': async (t) => {
    const g = t.page(await open());
    await g.ps(() => PsOnGartic.paletteWindow.open('nord'));
    await g.page.waitForTimeout(300);
    t.ok((await g.page.locator('.pal-body').innerText()).includes('Arctic Ice Studio'), 'Nord, by its author');
    await g.page.click('.pal-body button:has-text("Make it yours")');
    await g.page.waitForTimeout(300);
    t.eq(await g.page.locator('.pal-body .pal-cell:not(.add)').count(), 16, 'a copy of yours, its colours');
    await g.page.locator('.pal-body textarea').fill('#ff004d #29adff');
    await g.page.click('.pal-body button:has-text("Add them")');
    await g.page.waitForTimeout(300);
    t.eq(await g.page.locator('.pal-body .pal-cell:not(.add)').count(), 18, 'two pasted');
    t.ok((await g.page.locator('.side .pal-pick').innerText()).includes('Nord (mine)'), 'and it is the one in use');
  },
};
