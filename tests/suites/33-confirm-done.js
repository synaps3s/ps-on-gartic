// Done asks first when you're the host (Settings › Gartic)

const { open } = require('../lib');

const settings = (more) => ({ 'ps-on-gartic:settings': JSON.stringify({ ...more }) });
const asHost = () => sessionStorage.setItem('ps-on-gartic:host', '1');

// the mock has no Done button: add one that records when it's pressed
const doneButton = (g) => g.ps(() => {
  const b = document.createElement('div');
  b.className = 'bottom';
  b.innerHTML = '<div class="content-button"><button>Done</button></div>';
  b.querySelector('button').addEventListener('click', () => { window.__done = (window.__done || 0) + 1; });
  document.querySelector('.draw').append(b);
});
const pressed = (g) => g.ps(() => window.__done || 0);
const pressDone = async (g) => { await g.page.click('header.bar .btn.main'); await g.page.waitForTimeout(400); };

module.exports = {
  'the host is asked; Not yet keeps drawing, Done goes': async (t) => {
    const g = t.page(await open({ storage: settings(), before: asHost }));
    await doneButton(g);
    await pressDone(g);
    t.ok(await g.page.locator('.window:has-text("You\'re the host")').isVisible(), 'asked, saying why');
    await g.page.click('.window .btn:has-text("Not yet")');
    await g.page.waitForTimeout(300);
    t.eq(await pressed(g), 0, 'not done');
    t.eq(await g.page.locator('.window').count(), 0, 'closed');
    await pressDone(g);
    await g.page.click('.window .done-actions .btn.main');
    await g.page.waitForTimeout(400);
    t.eq(await pressed(g), 1, 'done');
    await pressDone(g);
    t.eq(await g.page.locator('.window').count(), 0, 'taking it back asks nothing');
    t.eq(await pressed(g), 2, 'pressed again');
  },

  'not the host: no question, unless set to Always; Never never asks': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await doneButton(g);
    await pressDone(g);
    t.eq(await g.page.locator('.window').count(), 0, 'no question');
    t.eq(await pressed(g), 1, 'done');
    await g.ps(() => PsOnGartic.emit('turn'));
    await g.ps(() => PsOnGartic.settings.set('confirmDone', 'always'));
    await pressDone(g);
    t.ok(await g.page.locator('.window:has-text("Finished?")').isVisible(), 'Always asks');
    await g.page.keyboard.press('Escape');
    t.eq(await pressed(g), 1, 'Esc: not done');

    const h = t.page(await open({ storage: settings({ confirmDone: 'never' }), before: asHost }));
    await doneButton(h);
    await pressDone(h);
    t.eq(await h.page.locator('.window').count(), 0, 'Never: the host isn\'t asked');
    t.eq(await pressed(h), 1, 'done');
  },
};
