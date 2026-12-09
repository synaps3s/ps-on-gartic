// interface/animation-panel.js: your animation so far, in Solo games

const { open } = require('../lib');

const shadow = (g, fn) => g.ps((f) => { const sr = [...document.querySelectorAll('*')].map((e) => e.shadowRoot).find(Boolean); return new Function('sr', 'return (' + f + ')(sr)')(sr); }, fn.toString());

// Gartic's store over .draw (pages/draw reads configs, turnNum, turnMax from it), the frame
// before at opacity .25 as Gartic draws it, and two frames already sent
const soloGame = (opts) => {
  const data = window.__data = { turnNum: 2, turnMax: 5, configs: { first: 9, animate: 1, shape: 1, ...opts } };
  document.querySelector('.draw').__reactFiber$test = { memoizedProps: { className: 'draw' }, return: { memoizedProps: { value: { data } }, return: null } };
  const style = document.createElement('style');
  style.textContent = '.onion-test { opacity: .25 }';
  document.head.append(style);
  const onion = document.createElement('canvas');
  onion.className = 'onion-test';
  document.querySelector('.draw .drawingContainer').prepend(onion);
  const ws = new EventTarget();
  Object.setPrototypeOf(ws, WebSocket.prototype);
  Object.defineProperty(ws, 'readyState', { value: 1 });
  ws.send('42[2,5]');
  const piece = (t, id, x) => ws.send('42[2,7,' + JSON.stringify({ t, d: 1, v: [1, id, ['#ff0000', 40, 10], x, 400, x + 120, 420] }) + ']');
  piece(0, 1, 200); piece(1, 2, 600); piece(2, 3, 1000);
};
const solo = async (g, opts = {}) => { await g.ps((a) => new Function('return ' + a[0])()(a[1]), [soloGame.toString(), opts]); await g.page.waitForTimeout(900); };
const inked = (sr) => [...sr.querySelectorAll('.anim-strip button.frame canvas')].map((c) => {
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 1] < 100) n++;
  return n > 0;
});

module.exports = {
  'Solo: the frames so far play on the right, the one being drawn included': async (t) => {
    const g = t.page(await open());
    await solo(g);
    t.ok(await g.page.locator('.anim-section').isVisible(), 'the section is there');
    t.eq(await g.page.locator('.anim-section h2').innerText(), 'Your animation\n3 of 5 frames', 'its title and count');
    t.eq(await g.page.locator('.anim-strip .frame').count(), 5, 'one tile per frame of the game');
    t.eq(await g.page.locator('.anim-strip .frame.later').count(), 2, 'the two to come, empty');
    t.eq(await shadow(g, inked), [true, true, true], 'frames 1 and 2, and the one on the paper now');
    const seen = new Set();
    for (let i = 0; i < 12; i++) { seen.add(await g.page.locator('.anim-badge').innerText()); await g.page.waitForTimeout(60); }
    t.ok(seen.size >= 2, 'it plays: ' + [...seen].join(', '));
    await g.page.click('.anim-strip button.frame >> nth=0');
    await g.page.waitForTimeout(400);
    t.eq(await g.page.locator('.anim-badge').innerText(), 'Frame 1', 'a tile stops it on that frame');
    // the one being drawn: in the pen's colour, its words readable on it, black and white too
    await g.page.click('.anim-strip button.frame.now');
    await g.page.waitForTimeout(300);
    for (const c of ['#000000', '#FFFFFF', '#FFD400']) {
      await g.ps((x) => PsOnGartic.ui.ink(x), c);
      const [bg, fg] = await g.page.locator('.anim-badge.now').evaluate((b) => [getComputedStyle(b).backgroundColor, getComputedStyle(b).color]);
      t.ok(bg !== fg && !(bg === 'rgb(0, 0, 0)' && fg === 'rgb(22, 22, 22)'), c + ': ' + fg + ' on ' + bg);
    }
  },

  'the frame before on the paper: off, as Gartic shows it, or stronger; Classic puts it back': async (t) => {
    const g = t.page(await open());
    await solo(g);
    const opacity = () => g.ps(() => document.querySelector('.onion-test').style.opacity);
    await g.page.click('.anim-section .anim-row .seg button:has-text("50%")');
    await g.page.waitForTimeout(400);
    t.eq(await opacity(), '0.5', 'stronger');
    await g.page.click('.anim-section .anim-row .seg button:has-text("Off")');
    await g.page.waitForTimeout(400);
    t.eq(await opacity(), '0', 'off');
    await g.ps(() => PsOnGartic.settings.set('mode', 'classic'));
    await g.page.waitForTimeout(500);
    t.eq(await opacity(), '', 'Classic: as Gartic draws it');
    t.eq(await g.ps(() => !!PsOnGartic.animationPanel.game()), true, 'still a Solo game');
    // another extension (Artist Tools) shows the frame before itself, in Classic: it stays
    await g.ps(() => { document.querySelector('.onion-test').style.opacity = '1'; });
    await g.page.waitForTimeout(700);
    t.eq(await opacity(), '1', 'another extension\'s opacity left alone');
  },

  'after Artist Tools showed the frame before and put Gartic\'s .25 back, ours works again': async (t) => {
    const g = t.page(await open());
    await solo(g);
    const opacity = () => g.ps(() => document.querySelector('.onion-test').style.opacity);
    // its preview toggle (silly/artist-tools pages/draw.js): 1 while on, then '0.25' written back
    await g.ps(() => { document.querySelector('.onion-test').style.opacity = '1'; });
    await g.page.click('.anim-section .anim-row .seg button:has-text("50%")');
    await g.page.waitForTimeout(400);
    t.eq(await opacity(), '1', 'its preview on: left alone');
    await g.ps(() => { document.querySelector('.onion-test').style.opacity = '0.25'; });
    await g.page.waitForTimeout(700);
    t.eq(await opacity(), '0.5', 'its preview off: ours again');
    await g.page.click('.anim-section .anim-row .seg button:has-text("Off")');
    await g.page.waitForTimeout(400);
    t.eq(await opacity(), '0', 'and Off still works');
  },

  'not in games where the other frames are someone else\'s': async (t) => {
    const g = t.page(await open());
    await solo(g, { first: 3 });
    t.eq(await g.page.locator('.anim-section').isVisible(), false, 'Animation with others: no section');
    await g.ps(() => Object.assign(__data.configs, { first: 9, animate: 2 }));
    await g.page.waitForTimeout(500);
    t.eq(await g.page.locator('.anim-section').isVisible(), false, 'Masterpiece (solo, no animation): no section');
  },
};
