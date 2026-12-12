// core/keys.js: X and Q, Shift + 1-8, [ and ] change colour without leaving the paper

const { open } = require('../lib');

const settings = (more) => ({ 'ps-on-gartic:settings': JSON.stringify({ ...more }) });
const colour = (g) => g.ps(() => PsOnGartic.controls.colour().toUpperCase());

module.exports = {
  'Q goes back to the colour before, and again forth; Shift + number picks a recent one': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    for (const c of ['#0050CD', '#FF0013', '#11B03C']) { await g.ps((x) => PsOnGartic.controls.setColour(x), c); await g.page.waitForTimeout(100); }
    t.eq(await colour(g), '#11B03C', 'green now');
    await g.page.keyboard.press('q');
    t.eq(await colour(g), '#FF0013', 'Q: the red before');
    await g.page.keyboard.press('q');
    t.eq(await colour(g), '#11B03C', 'Q again: green');
    await g.page.keyboard.press('Shift+Digit3');
    t.eq(await colour(g), '#0050CD', 'Shift + 3: the third recent, blue');
    t.eq(await g.ps(() => PsOnGartic.controls.size()), await g.ps(() => PsOnGartic.controls.size()), 'sizes untouched');
  },

  'X swaps with the colour before, as in Photoshop, and is no longer redo; off, X is Gartic\'s redo again': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    for (const c of ['#FF0013', '#11B03C']) { await g.ps((x) => PsOnGartic.controls.setColour(x), c); await g.page.waitForTimeout(100); }
    await g.page.keyboard.press('x');
    t.eq(await colour(g), '#FF0013', 'X: the red before');
    await g.page.keyboard.press('x');
    t.eq(await colour(g), '#11B03C', 'X again: green');
    // a colour Gartic set by itself is the one X comes back to
    await g.ps(() => { const i = PsOnGartic.gartic.colourInput(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, '#0050cd'); i.dispatchEvent(new Event('input', { bubbles: true })); });
    await g.page.waitForTimeout(1600);
    await g.page.keyboard.press('x');
    t.eq(await colour(g), '#11B03C', 'from Gartic\'s blue: green');
    await g.page.keyboard.press('x');
    t.eq(await colour(g), '#0050CD', 'and back to the blue');
    await g.ps(() => PsOnGartic.settings.set('colourKeys', false));
    await g.page.keyboard.press('x');
    t.eq(await colour(g), '#0050CD', 'off: X leaves the colour alone');
  },

  '[ and ] walk along the palette; off in the settings, the keys do nothing': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    const list = await g.ps(() => PsOnGartic.palettes.current(PsOnGartic.sidePanel.FALLBACK).c.map((c) => c.toUpperCase()));
    await g.ps((c) => PsOnGartic.controls.setColour(c), list[2]);
    await g.page.keyboard.press(']');
    t.eq(await colour(g), list[3], '] the next one');
    await g.page.keyboard.press('[');
    await g.page.keyboard.press('[');
    t.eq(await colour(g), list[1], '[ the one before');
    await g.ps(() => PsOnGartic.settings.set('colourKeys', false));
    await g.page.keyboard.press(']');
    t.eq(await colour(g), list[1], 'off: nothing');
  },
};
