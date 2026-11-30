// The top bar is looked at every 300 ms (interface/top-bar.js): its buttons and tips stay the same
// elements while nothing changes, as a button swapped between press and release loses the click

const { open } = require('../lib');

// pressed longer than a tick
const slowClick = async (g, sel) => {
  const b = await g.page.locator(sel).boundingBox();
  await g.page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await g.page.mouse.down();
  await g.page.waitForTimeout(400);
  await g.page.mouse.up();
  await g.page.waitForTimeout(50);
};

module.exports = {
  'the prompt\'s Try again gets every click, slow ones too': async (t) => {
    const g = t.page(await open());
    await g.ps(() => {
      PsOnGartic.settings.set('mode', 'ps');
      PsOnGartic.translate.current = () => ({ original: 'UN GATTO', translated: '', from: 'it', status: 'failed', progress: 0, error: 'download' });
      window.__retries = 0;
      PsOnGartic.translate.retry = () => { window.__retries++; };
    });
    await g.page.waitForTimeout(600);
    for (let i = 0; i < 5; i++) await slowClick(g, 'header.bar .prompt button');
    t.eq(await g.ps(() => __retries), 5, 'five slow clicks, five tries');
    for (let i = 0; i < 6; i++) {
      await g.page.click('header.bar .prompt button', { delay: 120 });
      await g.page.waitForTimeout(137 * (i % 3));
    }
    t.eq(await g.ps(() => __retries), 11, 'and six ordinary ones');
  },

  'the prompt and the clock stay the same elements while the time runs: their tips can show': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ language: 'en' }) } }));
    await g.ps(() => {
      let clock = document.querySelector('.draw .time');
      if (!clock) { clock = document.createElement('div'); clock.className = 'time'; document.querySelector('.draw').append(clock); }
      clock.__reactFiber$test = { memoizedProps: { className: 'time' }, return: { memoizedProps: { timeStarted: false, value: 0, elapsedTime: 0, elapsedBase: performance.now() - 65 * 1000 }, return: null } };
    });
    await g.page.waitForTimeout(600);
    const seen = await g.ps(() => new Promise((done) => {
      const sr = document.querySelector('ps-on-gartic').shadowRoot;
      const prompts = new Set(), times = new Set(), texts = new Set();
      let n = 0;
      const t = setInterval(() => {
        const m = sr.querySelector('header.bar .prompt-main');
        const b = sr.querySelector('header.bar .clock .gone + b');
        prompts.add(m);
        times.add(b);
        texts.add(b && b.textContent);
        if (++n === 25) { clearInterval(t); done({ prompts: prompts.size, times: times.size, ticking: texts.size > 1, tip: b && b.title }); }
      }, 100);
    }));
    t.eq(seen, { prompts: 1, times: 1, ticking: true, tip: 'No time limit: how long this round has been going' }, 'one prompt, one clock, its text counting up');
  },

  'Done while the layers and the signature go out: says so, and a second press goes nowhere': async (t) => {
    const g = t.page(await open());
    await g.ps(() => {
      window.__done = 0;
      window.__pending = true;
      PsOnGartic.controls.done = () => { window.__done++; };
      // features/confirm-done.js: true from the press until Gartic has it
      PsOnGartic.doneGuard = { ...(PsOnGartic.doneGuard || {}), pending: () => window.__pending };
    });
    await g.page.waitForTimeout(400);
    const btn = g.page.locator('header.bar .btn.main');
    t.ok((await btn.innerText()).includes('Sending'), 'Sending…');
    t.eq([await btn.getAttribute('aria-disabled'), await btn.evaluate((b) => b.classList.contains('sending'))], ['true', true], 'not looking ready');
    t.ok((await btn.getAttribute('title')).includes('signature'), 'its tip says why');
    await btn.click({ force: true });
    t.eq(await g.ps(() => __done), 0, 'pressed again: nothing');
    await g.ps(() => { window.__pending = false; });
    await g.page.waitForTimeout(400);
    t.ok((await btn.innerText()).includes('Done'), 'then Done again');
    t.eq(await btn.getAttribute('aria-disabled'), 'false', 'ready');
    await btn.click();
    t.eq(await g.ps(() => __done), 1, 'and it presses');
  },
};
