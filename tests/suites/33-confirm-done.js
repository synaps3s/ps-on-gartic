// Done asks first when you're the host (Settings › Gartic)

const { open } = require('../lib');

const settings = (more) => ({ 'ps-on-gartic:settings': JSON.stringify({ ...more }) });
const asHost = () => sessionStorage.setItem('ps-on-gartic:host', '1');

// the mock has no Done button: add one that records when it's pressed
const doneButton = (g) => g.ps(() => {
  const b = document.createElement('div');
  b.className = 'bottom';
  b.innerHTML = '<div class="content-button"><button>Done</button></div>';
  // as Gartic: Done hands the paper in ('ready'), pressed again takes it back
  b.querySelector('button').addEventListener('click', () => { window.__done = (window.__done || 0) + 1; document.querySelector('.drawingContainer').classList.toggle('ready'); });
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
    // a new turn: a fresh paper, not handed in
    await g.ps(() => { document.querySelector('.drawingContainer').classList.remove('ready'); PsOnGartic.emit('turn'); });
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

// after Done the paper is handed in (Gartic marks it 'ready'): pressing again takes it back
module.exports['handed in: the button says Edit, no question, no second signature, the locked paper leaves the pen alone'] = async (t) => {
  const g = t.page(await open({ storage: settings({ signature: [[[10, 10], [40, 40], [80, 10]]], signEvery: true }), before: asHost }));
  await g.ps(() => {
    const b = document.createElement('div');
    b.className = 'bottom';
    b.innerHTML = '<div class="content-button"><button>Done</button></div>';
    // as Gartic: Done hands the paper in, pressed again takes it back
    b.querySelector('button').addEventListener('click', () => { window.__done = (window.__done || 0) + 1; document.querySelector('.drawingContainer').classList.toggle('ready'); });
    document.querySelector('.draw').append(b);
  });
  await pressDone(g);
  await g.page.click('.window .done-actions .btn.main');
  await g.page.waitForTimeout(2500);
  const signed = await g.ps(() => __g.data.length);
  t.ok(signed >= 1, 'signed once: ' + signed + ' lines');
  t.eq(await g.ps(() => document.querySelector('.drawingContainer').classList.contains('ready')), true, 'handed in');
  await g.page.waitForTimeout(500);
  t.eq((await g.page.locator('header.bar .btn.main').innerText()).trim(), 'Edit', 'the button says Edit');
  // drawing on the locked paper: nothing, and the pen stays on
  const p = await g.ps(() => { const r = document.querySelector('.draw .core').getBoundingClientRect(); return { x: r.left, y: r.top }; });
  for (let k = 0; k < 4; k++) {
    await g.page.mouse.move(p.x + 100, p.y + 100 + k * 30); await g.page.mouse.down();
    await g.page.mouse.move(p.x + 400, p.y + 120 + k * 30, { steps: 5 }); await g.page.mouse.up();
  }
  await g.page.waitForTimeout(800);
  t.eq(await g.ps(() => PsOnGartic.pen.broken()), false, 'the pen is still on');
  // (the fake Gartic, unlike the real one, draws on a locked paper: count from here)
  const before = await g.ps(() => __g.data.length);
  await pressDone(g);
  t.eq(await g.page.locator('.window').count(), 0, 'taking it back asks nothing');
  await g.page.waitForTimeout(1500);
  t.eq(await g.ps(() => __g.data.length), before, 'and signs nothing again');
  t.eq(await g.ps(() => document.querySelector('.drawingContainer').classList.contains('ready')), false, 'editable again');
  t.eq((await g.page.locator('header.bar .btn.main').innerText()).trim(), 'Done', 'the button says Done again');
};

module.exports['handed in, Gartic paints its swatches pink: the palette keeps its colours'] = async (t) => {
  const g = t.page(await open({ storage: settings() }));
  const before = await g.ps(() => PsOnGartic.controls.palette());
  await g.ps(() => {
    document.querySelector('.drawingContainer').classList.add('ready');
    for (const s of PsOnGartic.gartic.swatches()) s.style.background = 'rgba(255, 142, 175, 0.1)';
  });
  t.ok(before.length > 5, before.length + ' colours before');
  t.eq(await g.ps(() => PsOnGartic.controls.palette()), before, 'the same colours while handed in');
};

module.exports['the bar says how many have pressed Done, out of the players'] = async (t) => {
  const g = t.page(await open({ storage: settings(), before: () => sessionStorage.setItem('ps-on-gartic:players', '4') }));
  const hear = (m) => g.ps((m) => {
    if (!window.__ws2) window.__ws2 = new WebSocket('ws://127.0.0.1:9/garticphone.com/socket.io/?EIO=4');
    window.__ws2.dispatchEvent(new MessageEvent('message', { data: m }));
  }, m);
  const shown = async () => { await g.page.waitForTimeout(300); const c = g.page.locator('header.bar .ready-count'); return (await c.count()) ? (await c.innerText()).trim() : null; };
  await hear('42[2,11,' + JSON.stringify({ turnNum: 0, screen: 5, previous: null }) + ']');
  t.eq(await shown(), '0/4', 'nobody yet');
  await hear('42[2,15,{"user":3,"ready":true}]');
  await hear('42[2,15,{"user":1,"ready":true}]');
  t.eq(await shown(), '2/4', 'two done');
  await hear('42[2,15,{"user":3,"ready":false}]');
  t.eq(await shown(), '1/4', 'one took it back');
  await hear('42[2,11,' + JSON.stringify({ turnNum: 1, screen: 5, previous: null }) + ']');
  t.eq(await shown(), '0/4', 'a new turn starts from nobody');
};
