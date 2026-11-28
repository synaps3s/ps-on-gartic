// Signature on Done, intro at turn start

const { open } = require('../lib');

// zigzag in the 760x300 pad
const SIGN = [[[40, 200], [120, 60], [200, 220], [280, 70], [360, 210]], [[420, 120], [700, 130]]];
const settings = (more) => ({ 'ps-on-gartic:settings': JSON.stringify({ signature: SIGN, ends: 'off', ...more }) });

module.exports = {
  'Done signs the drawing first, small, in the corner, then presses Done': async (t) => {
    const g = t.page(await open({ storage: settings({ signCorner: 'br', signSize: 'S', signOpacity: 6 }) }));
    // the mock has no Done button: add one that records clicks
    await g.ps(() => {
      const b = document.createElement('div');
      b.className = 'bottom';
      b.innerHTML = '<div class="content-button"><button>Done</button></div>';
      b.querySelector('button').addEventListener('click', () => { window.__doneAt = __sent.length; });
      document.querySelector('.draw').append(b);
    });
    await g.page.click('header.bar button:has-text("Done")');
    await g.page.waitForTimeout(2500);
    const out = await g.ps(() => __sent.map(([, d]) => d));
    const pieces = out.filter((d) => d.startsWith('42[2,7,')).map((d) => JSON.parse(d.slice(2))[2].v).filter((v) => v[0] === 1);
    t.eq(pieces.length, 2, 'two pen lines');
    const xs = pieces.flatMap((v) => { let x = v[3]; const all = [x]; for (let i = 5; i < v.length; i += 2) all.push(x += v[i]); return all; });
    t.ok(Math.min(...xs) > 1516 * 0.8 && Math.max(...xs) < 1516 * 0.98, 'in the bottom right corner (' + Math.min(...xs) + ' to ' + Math.max(...xs) + ')');
    t.eq(pieces[0][2][2], 6, 'see-through, as set');
    t.eq(await g.ps(() => window.__doneAt), out.length, 'Done pressed after the signature went out');
    t.eq(await g.ps(() => __g.op), 10, 'your opacity back');
  },

  'the intro: black page, signature in white, white page, at the start of the turn': async (t) => {
    const g = t.page(await open({ storage: settings({ introMine: true, signEvery: false }) }));
    await g.ps(() => {
      const ws = new EventTarget();
      Object.setPrototypeOf(ws, WebSocket.prototype);
      Object.defineProperty(ws, 'readyState', { value: 1 });
      ws.send('42[2,5]');
      ws.dispatchEvent(new MessageEvent('message', { data: '42[2,11,' + JSON.stringify({ turnNum: 3, screen: 5, previous: null }) + ']' }));
    });
    await g.page.waitForTimeout(3500);
    const v = await g.ps(() => __sent.map(([, d]) => d).filter((d) => d.startsWith('42[2,7,')).map((d) => JSON.parse(d.slice(2))[2].v));
    const kinds = v.map((p) => p[0] + ':' + (p[0] === 6 ? p[2][0] : p[2][0]));
    t.eq(kinds[0], '6:#000000', 'a black page first');
    t.eq(kinds[kinds.length - 1], '6:#ffffff', 'a white page last');
    t.ok(kinds.slice(1, -1).every((k) => k === '1:#ffffff') && kinds.length === 4, 'the signature in white in between (' + kinds.join(' ') + ')');
    t.eq(await g.ps(() => [__g.tool, __g.color.toLowerCase()]), ['pen', '#cc0044'], 'your tool and colour back');
  },

  'the settings: sign in the box and save': async (t) => {
    const g = t.page(await open());
    await g.page.click('header.bar button[aria-label="Settings"]');
    await g.page.click('.nav-item:has-text("Signature")');
    const box = await g.page.locator('.sign-pad').boundingBox();
    await g.page.mouse.move(box.x + 40, box.y + 100);
    await g.page.mouse.down();
    for (let i = 1; i <= 10; i++) await g.page.mouse.move(box.x + 40 + i * 30, box.y + 100 + (i % 2) * 40);
    await g.page.mouse.up();
    t.eq(await g.page.locator('.sign-actions .muted').innerText(), 'Not saved yet', 'not saved yet');
    await g.page.click('.window button:has-text("Save signature")');
    const saved = await g.ps(() => PsOnGartic.settings.get('signature'));
    t.eq(saved.length, 1, 'one line saved');
    t.ok(saved[0].length >= 8, 'with its points');
  },
};

// the turn's start is heard even before we send anything (the intro of a first turn was missed)
module.exports['the intro comes on a first turn too: Gartic\'s connection is heard from the start'] = async (t) => {
  const { open } = require('../lib');
  const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ introMine: true, signEvery: false, signature: [[[10, 10], [40, 40], [80, 10]]] }) } }));
  await g.ps(() => {
    // as Gartic opens it; nothing sent on it yet
    const ws = new WebSocket('ws://127.0.0.1:9/garticphone.com/socket.io/?EIO=4');
    window.__early = ws;
    ws.dispatchEvent(new MessageEvent('message', { data: '42[2,11,' + JSON.stringify({ turnNum: 0, screen: 5, previous: null }) + ']' }));
  });
  t.eq(await g.ps(() => PsOnGartic.socket.turn() && PsOnGartic.socket.turn().turnNum), 0, 'the turn is known');
  t.ok(await g.ps(() => window.__early instanceof WebSocket), 'still a real WebSocket for Gartic');
  await g.page.waitForTimeout(3500);
  const v = await g.ps(() => __sent.map(([, d]) => d).filter((d) => d.startsWith('42[2,7,')).map((d) => JSON.parse(d.slice(2))[2].v));
  t.ok(v.length >= 3 && v[0][0] === 6 && v[0][2][0] === '#000000', 'the intro drawn: ' + v.length + ' pieces');
};
