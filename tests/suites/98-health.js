// Health: a notice when a part of Gartic we rely on is gone

const { open } = require('../lib');

const run = (g, times = 3) => g.ps((n) => { for (let i = 0; i < n; i++) PsOnGartic.health.run(); }, times);

module.exports = {
  'all fine: no notice, and the checks are listed in Debug': async (t) => {
    const g = t.page(await open());
    await run(g);
    t.eq(await g.page.locator('.health').isVisible(), false, 'no notice');
    await g.ps(() => PsOnGartic.debug.open('health'));
    const text = await g.page.locator('.window').innerText();
    t.ok(text.includes('Gartic\'s tools') && text.includes('Works'), 'the checks, working');
  },

  'a part of Gartic that is gone: a notice, and Gartic\'s own screen as a way out': async (t) => {
    const g = t.page(await open());
    await g.ps(() => document.querySelector('.draw .tools .tool.pen').remove());
    await run(g, 2);
    t.eq(await g.page.locator('.health').isVisible(), false, 'not after one or two looks: it could be loading');
    await run(g, 1);
    t.ok(await g.page.locator('.health').isVisible(), 'then the notice');
    t.ok((await g.page.locator('.health').innerText()).includes('Gartic\'s tools'), 'saying what doesn\'t work');
    await g.page.click('.health button:has-text("Use Gartic\'s drawing screen")');
    t.eq(await g.ps(() => PsOnGartic.settings.get('mode')), 'classic', 'Gartic\'s own drawing screen');
    t.eq(await g.page.locator('.health').isVisible(), false, 'and the notice goes away');
    t.ok((await g.ps(() => PsOnGartic.debug.report())).includes('draw.tools: broken'), 'in the report');
  },

  'errors piling up in one part are told too': async (t) => {
    const g = t.page(await open());
    await g.ps(() => { for (let i = 0; i < 3; i++) PsOnGartic.log.error('lobby', 'Cannot read the rules'); });
    t.ok((await g.page.locator('.health').innerText()).includes('Errors in lobby'), 'errors in the lobby');
  },
};
