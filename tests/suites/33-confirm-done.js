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

// Another extension that asks before Done, the way they do: on document, Gartic's button by its
// text, a window of its own, and its yes presses the button again
const otherAsks = (g) => g.ps(() => {
  let allow = false;
  window.__otherAsked = 0;
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('button');
    if (!b || allow || e.defaultPrevented || b.textContent.trim() !== 'Done') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    window.__otherAsked++;
    const box = document.createElement('div');
    box.id = 'other-ask';
    box.style.cssText = 'position: fixed; inset: 0; z-index: 2147483647; display: flex; align-items: center; justify-content: center; gap: 10px; background: rgba(0,0,0,.6)';
    box.innerHTML = '<button class="no">Cancel</button><button class="yes">Confirm</button>';
    box.querySelector('.no').onclick = () => box.remove();
    box.querySelector('.yes').onclick = () => { box.remove(); allow = true; b.click(); setTimeout(() => { allow = false; }, 0); };
    document.body.append(box);
  }, true);
});
const otherBox = (g) => g.page.locator('#other-ask').count();

module.exports['another extension that asks before Done asks first: ours doesn\'t ask again, and its no leaves the drawing as it was'] = async (t) => {
  const g = t.page(await open({ storage: settings({ signature: [[[10, 10], [40, 40], [80, 10]]], signEvery: true }), before: asHost }));
  await doneButton(g);
  await otherAsks(g);
  await pressDone(g);
  t.eq([await otherBox(g), await g.page.locator('.window').count()], [1, 0], 'its question, not ours');
  t.eq([await pressed(g), await g.ps(() => __g.data.length)], [0, 0], 'nothing gone yet, not even the signature');
  await g.page.click('#other-ask .no');
  await g.page.waitForTimeout(600);
  t.eq([await pressed(g), await g.ps(() => __g.data.length)], [0, 0], 'its no: still drawing, unsigned');
  await pressDone(g);
  await g.page.click('#other-ask .yes');
  await g.page.waitForTimeout(2500);
  t.eq(await pressed(g), 1, 'its yes: done');
  t.ok(await g.ps(() => __g.data.length) >= 1, 'signed, after the yes');
  t.eq([await g.ps(() => window.__otherAsked), await g.page.locator('.window').count(), await otherBox(g)], [2, 0, 0], 'asked once each time, ours never');
};

module.exports['Gartic\'s own Done (Classic): the other extension has it first, ours asks only when it doesn\'t'] = async (t) => {
  const g = t.page(await open({ storage: settings({ mode: 'classic', confirmDone: 'always' }) }));
  await doneButton(g);
  await otherAsks(g);
  await g.page.click('.draw .bottom .content-button button');
  await g.page.waitForTimeout(300);
  t.eq([await otherBox(g), await g.page.locator('.window').count()], [1, 0], 'its question, not ours');
  await g.page.click('#other-ask .yes');
  await g.page.waitForTimeout(600);
  t.eq(await pressed(g), 1, 'done after its yes');

  const h = t.page(await open({ storage: settings({ mode: 'classic', confirmDone: 'always' }) }));
  await doneButton(h);
  await h.page.click('.draw .bottom .content-button button');
  await h.page.waitForTimeout(300);
  t.ok(await h.page.locator('.window:has-text("Finished?")').isVisible(), 'alone: ours asks');
  t.eq(await pressed(h), 0, 'and Gartic hasn\'t had the click');
  await h.page.click('.window .done-actions .btn.main');
  await h.page.waitForTimeout(600);
  t.eq(await pressed(h), 1, 'done');
};

module.exports['Esc in another extension\'s window stays there'] = async (t) => {
  const g = t.page(await open({ storage: settings() }));
  await g.ps(() => {
    PsOnGartic.pen.setMode('lasso');
    const box = document.createElement('div');
    box.innerHTML = '<button id="other-cancel">Cancel</button>';
    box.addEventListener('keydown', (e) => { if (e.key === 'Escape') window.__otherEsc = true; });
    document.body.append(box);
    box.querySelector('button').focus();
  });
  await g.page.keyboard.press('Escape');
  t.eq(await g.ps(() => [window.__otherEsc === true, PsOnGartic.pen.mode()]), [true, 'lasso'], 'its window got it, the lasso stays');
  await g.ps(() => document.activeElement.blur());
  await g.page.keyboard.press('Escape');
  t.eq(await g.ps(() => PsOnGartic.pen.mode()), 'draw', 'Esc anywhere else: the lasso goes, as before');
};

module.exports['Done is found by Gartic\'s own data when its class is gone'] = async (t) => {
  const g = t.page(await open({ storage: settings() }));
  const same = await g.ps(() => {
    const b = document.createElement('button');
    b.textContent = 'Done';
    // Gartic's Done (chunk 69, module 4560): emit and setPopup from its store, onChange, event
    b.__reactFiber$x = { memoizedProps: { children: 'Done' }, return: { memoizedProps: { type: 'small' }, return: { memoizedProps: { emit() {}, setPopup() {}, onChange() {}, event: undefined, disabled: false }, return: null } } };
    document.querySelector('.draw').append(b);
    return PsOnGartic.gartic.doneButton() === b;
  });
  t.ok(same, 'the same button, without its class');
};

// another extension's window in a closed shadow root: from outside, only its host can be seen
module.exports['typing in another extension\'s window (closed shadow root) doesn\'t switch tools'] = async (t) => {
  const g = t.page(await open({ storage: settings() }));
  await g.ps(() => {
    const host = document.createElement('other-editor');
    const root = host.attachShadow({ mode: 'closed' });
    root.innerHTML = '<input id="name">';
    // as Garticverse's panels: their keys stop at the host, Gartic's own shortcuts never see them
    host.addEventListener('keydown', (e) => e.stopPropagation());
    document.documentElement.append(host);
    window.__otherInput = root.querySelector('input');
    window.__otherInput.focus();
  });
  const before = await g.ps(() => PsOnGartic.gartic.selectedTool());
  await g.page.keyboard.type('elbe');
  t.eq(await g.ps(() => [window.__otherInput.value, PsOnGartic.gartic.selectedTool()]), ['elbe', before], 'the letters in its field, our tool as it was');
};

// Garticverse's gear (top right, over everything) and a column of another extension (its Twitch chat)
module.exports['another extension\'s gear and a column of its own: the gear at the end of our second bar, the column with its own side'] = async (t) => {
  const g = t.page(await open({ storage: settings() }));
  await g.ps(() => {
    const gear = document.createElement('button');
    gear.className = 'gp-gartic gp-icon-btn';
    Object.assign(gear.style, { position: 'fixed', top: '12px', right: '12px', zIndex: '2147483647', width: '42px', height: '42px' });
    document.body.append(gear);
    const chat = document.createElement('iframe');
    chat.id = 'gp-chat';
    chat.style.cssText = 'position:fixed;top:0;right:0;width:320px;height:100vh;border:0;z-index:2147483000;';
    document.body.append(chat);
  });
  await g.page.waitForTimeout(900);
  const r = await g.ps(() => {
    const sr = document.querySelector('ps-on-gartic').shadowRoot;
    const box = (el) => { const b = el.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; };
    const gear = box(document.querySelector('.gp-icon-btn')), done = box(sr.querySelector('header.bar .btn.main')), opts = box(sr.querySelector('.opts'));
    const side = box(sr.querySelector('.side')), paper = PsOnGartic.fit.paperRect();
    const W = document.documentElement.clientWidth;
    return {
      gearInBar: gear.t >= opts.t && gear.b <= opts.b && gear.r <= opts.r,
      gearOffDone: gear.b <= done.t || gear.t >= done.b || gear.r <= done.l || gear.l >= done.r,
      sideBeforeChat: Math.round(side.r) <= W - 320,
      paperBeforeChat: paper.right <= W - 320,
      barBeforeChat: Math.round(opts.r) <= W - 320,
    };
  });
  t.eq(r, { gearInBar: true, gearOffDone: true, sideBeforeChat: true, paperBeforeChat: true, barBeforeChat: true }, 'everything in its place');
};

// any extension's column, like a side panel that slides in and out on the left
module.exports['another extension\'s side panel, open: ours makes room; slid away: the room comes back'] = async (t) => {
  const g = t.page(await open({ storage: settings() }));
  await g.ps(() => {
    const panel = document.createElement('div');
    panel.id = 'other-panel';
    panel.style.cssText = 'position:fixed;top:0;left:0;width:440px;height:100vh;background:#111;z-index:2147483647;';
    document.body.append(panel);
  });
  await g.page.waitForTimeout(900);
  const at = () => g.ps(() => {
    const sr = document.querySelector('ps-on-gartic').shadowRoot;
    return [Math.round(sr.querySelector('.tools').getBoundingClientRect().left), Math.round(sr.querySelector('header.bar').getBoundingClientRect().left), Math.round(PsOnGartic.fit.paperRect().left) >= 440];
  });
  t.eq(await at(), [440, 440, true], 'tools, bar and paper start after it');
  await g.ps(() => { document.getElementById('other-panel').style.transform = 'translateX(-100%)'; });
  await g.page.waitForTimeout(900);
  t.eq((await at()).slice(0, 2), [0, 0], 'gone: everything back to the edge');
};
