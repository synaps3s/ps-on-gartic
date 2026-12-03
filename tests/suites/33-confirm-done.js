// Done asks first when you're the host (Settings › Gartic), and gets to Gartic once

const { open } = require('../lib');

const settings = (more) => ({ 'ps-on-gartic:settings': JSON.stringify({ ...more }) });
const asHost = () => sessionStorage.setItem('ps-on-gartic:host', '1');
const SIG = [[[10, 10], [40, 40], [80, 10], [120, 40], [160, 10]]];

// Gartic's Done as it is (chunk 69, module 4560, on pages/draw):
//   - .draw .bottom .content-button > span > button > strong
//   - off while the paper is empty (disabled: !s.length), on once Gartic has rendered a piece
//   - a switch whose state changes when React renders (k(e => !e)): each press emits 15 with the
//     new state, and two presses before a render hand in and take back
//   - .drawingContainer.ready while handed in
//   - in an event (its prop event) it opens Gartic's "send?" popup instead; the popup's yes
//     sends 15 true and leaves the button loading (off), with no way back
//   - React props as Gartic's: onClick on the button, { emit, setPopup, onChange, event } above
// __ready: what it emitted; __doneReset(): a new drawing (Gartic mounts a new one)
const garticDone = (g, o = {}) => g.ps((o) => {
  const ready = window.__ready = [];
  const box = document.createElement('div');
  box.className = 'content-button';
  box.innerHTML = '<span><button class="small" style="width:190px;height:45px"><strong>DONE</strong></button></span>';
  document.querySelector('.draw .bottom .donebtn').replaceWith(box);
  const b = box.querySelector('button');
  const container = document.querySelector('.drawingContainer');
  let on = false, next = null, loading = false, popup = null;
  const later = (fn) => setTimeout(fn, 30);
  const emit = (ev, v) => { if (ev === 15) ready.push(v); };
  const setPopup = (p) => { popup = p; later(render); };
  function drawPopup() {
    const old = document.querySelector('#__next > .popup-wrapper');
    if (old && old.__popup === popup) return;
    if (old) old.remove();
    if (!popup) return;
    const w = document.createElement('div');
    w.className = 'popup-wrapper';
    w.__popup = popup;
    w.innerHTML = '<div class="content"><div class="content-inner"><div class="title-popup"><h2></h2></div><div class="middle-popup"><p>ONCE SENT, NO WAY BACK</p></div><div class="action-popup"></div></div></div>';
    w.querySelector('h2').textContent = popup.title;
    for (const it of popup.buttons) {
      const e = document.createElement('button');
      e.textContent = it.value;
      e.onclick = () => (it.onClick ? it.onClick() : setPopup(null));
      // as _app gives it to the popup's parts: { data: { type, title, text, buttons } }
      e.__reactFiber$x = { memoizedProps: { children: it.value }, return: { memoizedProps: { data: popup }, return: null } };
      w.querySelector('.action-popup').append(e);
    }
    document.getElementById('__next').append(w);
  }
  function render() {
    if (next !== null) { on = next; next = null; }
    b.disabled = loading || (!__g.data.length && !on);
    b.querySelector('strong').textContent = on ? 'EDIT' : o.event ? 'SEND' : 'DONE';
    container.classList.toggle('ready', on || loading);
    drawPopup();
  }
  const onClick = () => {
    window.__atPress = __g.data.length;
    if (o.event) {
      setPopup({ type: 5, title: 'SEND?', buttons: [{ value: 'CLOSE', onClick: () => setPopup(null) }, { value: 'SEND', onClick: () => { setPopup(null); loading = true; emit(15, true); later(render); } }] });
      return;
    }
    const t = !(next !== null ? next : on);
    next = t;
    emit(15, t);
    later(render);
  };
  b.addEventListener('click', onClick);
  b.__reactFiber$x = { memoizedProps: { className: 'small', onClick }, return: { memoizedProps: { type: 'small', onClick }, return: { memoizedProps: { emit, setPopup, onChange() {}, event: !!o.event, disabled: false }, return: null } } };
  // the fake Gartic renders its drawing in a microtask: Done along with it. o.slow: as on the
  // real site, where Gartic takes a while to render each line, so ours take a while to go
  const q = window.queueMicrotask.bind(window);
  window.queueMicrotask = (f) => (o.slow ? setTimeout(() => { f(); render(); }, o.slow) : q(() => { f(); render(); }));
  window.__doneReset = () => { on = false; next = null; loading = false; popup = null; render(); };
  render();
}, o);
// a line of Gartic's on the paper, so its Done is on
const line = (g) => g.ps(() => __addPiece('pen', 12, '#000000', 10, [[100, 100], [400, 300]]));
const ready = (g) => g.ps(() => window.__ready);
const handedIn = (g) => g.ps(() => document.querySelector('.drawingContainer').classList.contains('ready'));
const pressDone = async (g) => { await g.page.click('header.bar .btn.main'); await g.page.waitForTimeout(400); };
// till fn() is true in the page (no fixed waits for things that take a while)
const until = async (g, fn, arg, ms = 8000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { if (await g.ps(fn, arg)) return true; await g.page.waitForTimeout(100); }
  return false;
};
const log = (g) => g.ps(() => PsOnGartic.log.entries().filter((e) => e.area === 'done').map((e) => e.level + ': ' + e.message));

module.exports = {
  'the host is asked; Not yet keeps drawing, Done goes, Edit takes it back without asking': async (t) => {
    const g = t.page(await open({ storage: settings(), before: asHost }));
    await garticDone(g);
    await line(g);
    await pressDone(g);
    t.ok(await g.page.locator('.window:has-text("You\'re the host")').isVisible(), 'asked, saying why');
    await g.page.click('.window .btn:has-text("Not yet")');
    await g.page.waitForTimeout(300);
    t.eq(await ready(g), [], 'not done');
    t.eq(await g.page.locator('.window').count(), 0, 'closed');
    await pressDone(g);
    await g.page.click('.window .done-actions .btn.main');
    t.ok(await until(g, () => document.querySelector('.drawingContainer').classList.contains('ready')), 'handed in');
    t.eq(await ready(g), [true], 'done, once');
    // a press right after it is a double click, left out; once the bar says Edit, it takes it back
    await g.ps(() => PsOnGartic.controls.done());
    t.ok(await until(g, () => !PsOnGartic.doneGuard.pending()), 'settled');
    t.eq(await ready(g), [true], 'the double click left out');
    await pressDone(g);
    t.eq(await g.page.locator('.window').count(), 0, 'taking it back asks nothing');
    t.ok(await until(g, () => !document.querySelector('.drawingContainer').classList.contains('ready')), 'taken back');
    t.eq(await ready(g), [true, false], 'pressed again');
  },

  'not the host: no question, unless set to Always; Never never asks': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await garticDone(g);
    await line(g);
    await pressDone(g);
    t.eq(await g.page.locator('.window').count(), 0, 'no question');
    t.ok(await until(g, () => __ready.length === 1), 'done');
    // a new turn: Gartic's Done again, not handed in
    await g.ps(() => { __doneReset(); PsOnGartic.emit('turn'); });
    await g.ps(() => PsOnGartic.settings.set('confirmDone', 'always'));
    await pressDone(g);
    t.ok(await g.page.locator('.window:has-text("Finished?")').isVisible(), 'Always asks');
    await g.page.keyboard.press('Escape');
    await g.page.waitForTimeout(300);
    t.eq(await ready(g), [true], 'Esc: not done');

    const h = t.page(await open({ storage: settings({ confirmDone: 'never' }), before: asHost }));
    await garticDone(h);
    await line(h);
    await pressDone(h);
    t.eq(await h.page.locator('.window').count(), 0, 'Never: the host isn\'t asked');
    t.ok(await until(h, () => __ready.length === 1), 'done');
  },
};

// after Done the paper is handed in (Gartic marks it 'ready'): pressing again takes it back.
// On an empty paper Gartic's Done is off: the signature turns it on, then it's pressed
module.exports['handed in: the button says Edit, no question, no second signature, the locked paper leaves the pen alone'] = async (t) => {
  const g = t.page(await open({ storage: settings({ signature: [[[10, 10], [40, 40], [80, 10]]], signEvery: true, ends: 'off' }), before: asHost }));
  await garticDone(g);
  t.eq(await g.ps(() => PsOnGartic.gartic.doneButton().disabled), true, 'Gartic\'s Done is off on the empty paper');
  await pressDone(g);
  await g.page.click('.window .done-actions .btn.main');
  t.ok(await until(g, () => document.querySelector('.drawingContainer').classList.contains('ready')), 'handed in');
  const signed = await g.ps(() => __g.data.length);
  t.eq(signed, await g.ps(() => PsOnGartic.signature.linesToSend()), 'signed once: ' + signed + ' lines');
  t.eq(await ready(g), [true], 'pressed once, after the signature turned it on');
  // the signature's lines can still be going out for a moment, paced: Sending… until they're gone
  const label = async () => (await g.page.locator('header.bar .btn.main').innerText()).trim();
  for (let i = 0; i < 40 && (await label()) !== 'Edit'; i++) await g.page.waitForTimeout(100);
  t.eq(await label(), 'Edit', 'the button says Edit');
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
  t.ok(await until(g, () => !document.querySelector('.drawingContainer').classList.contains('ready')), 'editable again');
  await g.page.waitForTimeout(500);
  t.eq(await g.ps(() => __g.data.length), before, 'and signs nothing again');
  t.eq((await g.page.locator('header.bar .btn.main').innerText()).trim(), 'Done', 'the button says Done again');
};

module.exports['an empty paper: Gartic\'s Done is off, ours presses nothing and asks nothing'] = async (t) => {
  const g = t.page(await open({ storage: settings(), before: asHost }));
  await garticDone(g);
  await pressDone(g);
  t.eq(await g.page.locator('.window').count(), 0, 'no question');
  t.eq(await ready(g), [], 'nothing pressed');
  t.ok((await log(g)).some((l) => l.includes('nothing to hand in')), 'the log says why');
};

// Gartic's Done is a switch: a second press before the first gets there would take it back
module.exports['Done twice while the signature goes out: the second press is left out, the drawing handed in'] = async (t) => {
  // a signature of a few lines: a moment to send
  const lines = [0, 1, 2, 3, 4, 5].map((k) => SIG[0].map(([x, y]) => [x + k * 170, y]));
  const g = t.page(await open({ storage: settings({ signature: lines, signEvery: true, confirmDone: 'never' }) }));
  await garticDone(g, { slow: 60 });
  await line(g);
  await g.page.click('header.bar .btn.main');
  await g.page.waitForTimeout(100);
  t.eq(await g.ps(() => PsOnGartic.doneGuard.pending()), true, 'on its way while the signature goes');
  await g.ps(() => PsOnGartic.controls.done());
  t.ok(await until(g, () => !PsOnGartic.doneGuard.pending() && __ready.length > 0), 'got to Gartic');
  await g.page.waitForTimeout(400);
  t.eq(await ready(g), [true], 'one press only');
  t.eq(await handedIn(g), true, 'handed in');
  t.ok((await log(g)).some((l) => l.includes('left out')), 'the second press left out, in the log');
};

module.exports['Classic: Gartic\'s own Done pressed twice while our lines still go out: one press, after them'] = async (t) => {
  const g = t.page(await open({ storage: settings({ mode: 'classic', confirmDone: 'never' }) }));
  await garticDone(g, { slow: 40 });
  await line(g);
  await g.page.waitForTimeout(100);
  // our lines going out (a waiting layer at Done, a brush)
  await g.ps(() => { const pcs = []; for (let i = 0; i < 12; i++) pcs.push([1, 0, ['#000000', 4, 10], 100 + i * 20, 100, 0, 40, 5, 40]); PsOnGartic.pen.sendPieces(pcs); });
  await g.page.waitForTimeout(100);
  t.eq(await g.ps(() => PsOnGartic.pen.busy()), true, 'busy');
  await g.page.click('.draw .bottom .content-button button');
  t.eq(await ready(g), [], 'held back while they go');
  await g.page.click('.draw .bottom .content-button button');
  t.ok(await until(g, () => __ready.length > 0, null, 15000), 'then pressed');
  await g.page.waitForTimeout(400);
  t.eq(await ready(g), [true], 'once');
  t.eq(await g.ps(() => [__atPress, __g.data.length]), await g.ps(() => [__g.data.length, __g.data.length]), 'with all our lines on the paper first');
  t.ok(await g.ps(() => __g.data.length) >= 13, 'all there');
};

// Another extension that asks before Done, the way they do: on document, Gartic's button by its
// text, a window of its own, and its yes presses the button again
const otherAsks = (g) => g.ps(() => {
  let allow = false;
  window.__otherAsked = 0;
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('button');
    if (!b || allow || e.defaultPrevented || b.textContent.trim().toLowerCase() !== 'done') return;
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
  const g = t.page(await open({ storage: settings({ signature: [[[10, 10], [40, 40], [80, 10]]], signEvery: true, ends: 'off' }), before: asHost }));
  await garticDone(g);
  await line(g);
  await otherAsks(g);
  await pressDone(g);
  t.eq([await otherBox(g), await g.page.locator('.window').count()], [1, 0], 'its question, not ours');
  t.eq([await ready(g), await g.ps(() => __g.data.length)], [[], 1], 'nothing gone yet, not even the signature');
  await g.page.click('#other-ask .no');
  await g.page.waitForTimeout(1200);
  t.eq([await ready(g), await g.ps(() => __g.data.length)], [[], 1], 'its no: still drawing, unsigned');
  await pressDone(g);
  await g.page.click('#other-ask .yes');
  t.ok(await until(g, () => __ready.length > 0), 'its yes: done');
  t.eq(await g.ps(() => __g.data.length), 2, 'signed, after the yes');
  t.eq([await g.ps(() => window.__otherAsked), await g.page.locator('.window').count(), await otherBox(g), await ready(g)], [2, 0, 0, [true]], 'asked once each time, ours never, one press');
};

module.exports['Gartic\'s own Done (Classic): the other extension has it first, ours asks only when it doesn\'t'] = async (t) => {
  const g = t.page(await open({ storage: settings({ mode: 'classic', confirmDone: 'always' }) }));
  await garticDone(g);
  await line(g);
  await otherAsks(g);
  await g.page.click('.draw .bottom .content-button button');
  await g.page.waitForTimeout(300);
  t.eq([await otherBox(g), await g.page.locator('.window').count()], [1, 0], 'its question, not ours');
  await g.page.click('#other-ask .yes');
  t.ok(await until(g, () => __ready.length > 0), 'done after its yes');

  const h = t.page(await open({ storage: settings({ mode: 'classic', confirmDone: 'always' }) }));
  await garticDone(h);
  await line(h);
  await h.page.click('.draw .bottom .content-button button');
  await h.page.waitForTimeout(300);
  t.ok(await h.page.locator('.window:has-text("Finished?")').isVisible(), 'alone: ours asks');
  t.eq(await ready(h), [], 'and Gartic hasn\'t had the click');
  await h.page.click('.window .done-actions .btn.main');
  t.ok(await until(h, () => __ready.length > 0), 'done');
  t.eq(await ready(h), [true], 'once');
};

// an extension that stops every click a script makes on the page (an "anti auto-click"),
// asking nothing: our check press and our last press both stop there
module.exports['an extension that stops Done and asks nothing: Done goes on after a moment, through Gartic\'s own handler'] = async (t) => {
  const g = t.page(await open({ storage: settings({ confirmDone: 'never' }) }));
  await garticDone(g);
  await line(g);
  await g.ps(() => window.addEventListener('click', (e) => { if (!e.isTrusted && e.target.closest('.draw')) e.stopImmediatePropagation(); }, true));
  await g.page.click('header.bar .btn.main');
  t.eq(await ready(g), [], 'not at once: it may be asking');
  t.ok(await until(g, () => __ready.length > 0, null, 4000), 'then Done gets to Gartic');
  t.eq(await ready(g), [true], 'once');
  const l = await log(g);
  t.ok(l.some((x) => x.startsWith('warn') && x.includes('asked nothing')), 'a warning in the log: ' + l.join(' | '));
  // the next press: no waiting this time
  await g.ps(() => { __doneReset(); PsOnGartic.emit('turn'); });
  await g.page.click('header.bar .btn.main');
  t.ok(await until(g, () => __ready.length > 1, null, 2500), 'the next one too');
};

// One of Gartic's events: its Done asks "send?" in a popup of its own, and can't be taken back
module.exports['Gartic\'s event: we ask before the signature goes, and answer Gartic\'s own "send?" after our press'] = async (t) => {
  const g = t.page(await open({ storage: settings({ signature: SIG, signEvery: true, ends: 'off', confirmDone: 'never' }) }));
  await garticDone(g, { event: true });
  await line(g);
  t.eq(await g.ps(() => PsOnGartic.gartic.eventMode()), true, 'the event is seen');
  await pressDone(g);
  t.ok((await g.page.locator('.window').innerText()).includes('can\'t be taken back'), 'ours asks, even set to Never');
  await g.page.click('.window .btn:has-text("Not yet")');
  await g.page.waitForTimeout(1500);
  t.eq([await ready(g), await g.ps(() => __g.data.length), await g.ps(() => !!document.querySelector('.popup-wrapper'))], [[], 1, false], 'its no: nothing sent, no signature, no popup of Gartic\'s');
  await pressDone(g);
  await g.page.click('.window .done-actions .btn.main');
  t.ok(await until(g, () => __ready.length > 0), 'sent');
  await g.page.waitForTimeout(300);
  t.eq([await ready(g), await handedIn(g), await g.ps(() => !!document.querySelector('.popup-wrapper'))], [[true], true, false], 'once, handed in, Gartic\'s popup answered');
  t.eq(await g.ps(() => __g.data.length), 2, 'signed before');

  // Gartic's own Done with nothing of ours to send: Gartic asks, its question is left to you
  const h = t.page(await open({ storage: settings({ mode: 'classic', confirmDone: 'never' }) }));
  await garticDone(h, { event: true });
  await line(h);
  await h.page.click('.draw .bottom .content-button button');
  await h.page.waitForTimeout(800);
  t.eq([await ready(h), await h.ps(() => !!document.querySelector('.popup-wrapper'))], [[], true], 'Gartic\'s popup, waiting for you');
};

// Gartic's .content-button is every button of its (Start, Invite, Ready...): only the drawing's is Done
const button = (text) => '<div class="content-button"><span><button class="small"><strong>' + text + '</strong></button></span></div>';
const screen = (g, html) => g.ps((html) => {
  document.querySelector('#content .screen').innerHTML = html;
  window.__got = [];
  for (const b of document.querySelectorAll('#content .screen button')) b.addEventListener('click', (e) => { e.preventDefault(); __got.push(b.textContent.trim() + (e.isTrusted ? '' : ' (script)')); });
}, html);
module.exports['away from the drawing, even as the host: Start, Invite and Ready are Gartic\'s, and a question left open goes'] = async (t) => {
  const g = t.page(await open({ storage: settings({ studioLobby: false, studioTurns: false, signature: SIG }), before: asHost }));
  await screen(g, '<div class="start"><div class="center"><div class="data-actions">' + button('START') + '</div></div></div>');
  await g.page.waitForTimeout(500);
  t.eq(await g.ps(() => PsOnGartic.gartic.doneButton()), null, 'no Done on the home page');
  await g.page.click('.start .content-button button');
  await g.page.waitForTimeout(400);
  t.eq([await g.ps(() => __got), await g.page.locator('.window').count()], [['START'], 0], 'home: Start goes to Gartic, no question');

  await screen(g, '<div class="lobby"><div class="right"><div class="settings"><div class="tabs"><div class="options-tab-item active"></div></div></div><span class="actions"><section>' + button('INVITE') + '</section>' + button('START') + '</span></div></div>');
  await g.page.waitForTimeout(500);
  await g.page.click('.lobby .actions section button');
  await g.ps(() => PsOnGartic.lobby.start());
  await g.page.waitForTimeout(400);
  t.eq([await g.ps(() => __got), await g.page.locator('.window').count()], [['INVITE', 'START (script)'], 0], 'lobby: Invite and our Start go to Gartic');

  await screen(g, '<div class="write"><form class="bottom"><input type="text" value="a cat">' + button('READY') + '</form></div>');
  await g.page.waitForTimeout(500);
  await g.page.click('.write .content-button button');
  await g.page.waitForTimeout(400);
  t.eq([await g.ps(() => __got), await g.page.locator('.window').count()], [['READY'], 0], 'writing: Ready goes to Gartic');
  t.ok(!(await log(g)).length && !(await g.ps(() => PsOnGartic.log.entries().some((e) => e.area === 'controls' && /Done/.test(e.message)))), 'and nothing of Done in the log');

  // a question on the drawing, and the turn moves on to writing: it goes
  const h = t.page(await open({ storage: settings({ confirmDone: 'always' }) }));
  await garticDone(h);
  await line(h);
  await pressDone(h);
  t.eq(await h.page.locator('.window').count(), 1, 'asked on the drawing');
  await screen(h, '<div class="write"><form class="bottom"><input type="text" value="half a sen">' + button('READY') + '</form></div>');
  await h.page.waitForTimeout(600);
  t.eq([await h.page.locator('.window').count(), await h.ps(() => __got)], [0, []], 'gone with the drawing, Ready not pressed');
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
