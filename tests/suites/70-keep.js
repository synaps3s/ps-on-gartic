// features/keep-drawings.js

const { open } = require('../lib');

// fake two-way Gartic socket
const connect = () => {
  const ws = new EventTarget();
  Object.setPrototypeOf(ws, WebSocket.prototype);
  Object.defineProperty(ws, 'readyState', { value: 1 });
  window.__ws = ws;
  ws.send('42[2,5]');
};

module.exports = {
  'your drawing is kept when the turn ends, theirs as soon as you see it': async (t) => {
    const g = t.page(await open());
    const kept = await g.ps(async (setup) => {
      new Function('return ' + setup)()();
      const ws = window.__ws;
      const hear = (m) => ws.dispatchEvent(new MessageEvent('message', { data: m }));
      // turn 0: own drawing
      hear('42[2,11,' + JSON.stringify({ turnNum: 0, screen: 5, previous: null }) + ']');
      ws.send('42[2,7,' + JSON.stringify({ t: 0, d: 3, v: [1, 1, ['#ff0000', 20, 10], 100, 100, 300, 0, 0, 200] }) + ']');
      ws.send('42[2,7,' + JSON.stringify({ t: 0, d: 1, v: [6, 2, ['#0050cd', 4, 10], 600, 300, 900, 600] }) + ']');
      await new Promise((r) => setTimeout(r, 300));
      // turn 1: describe someone else's drawing
      const theirs = [[1, 7, ['#000000', 12, 10], 50, 50, 400, 400], [8, 8, ['#11b03c', 10], 0, 700, 1516, 148, 0]];
      hear('42[2,11,' + JSON.stringify({ turnNum: 1, screen: 3, previous: { user: { nick: 'Ann' }, data: theirs } }) + ']');
      // the album repeats both
      hear('42[2,9,' + JSON.stringify({ id: 0, user: { nick: 'Ann' }, data: theirs }) + ']');
      return PsOnGartic.keep.all().map((k) => { const c = PsOnGartic.keep.picture(k); return { key: k.key, by: k.by, w: c.width, h: c.height }; });
    }, '(' + connect.toString() + ')');
    t.eq(kept.map((k) => k.key), ['mine-0', 'theirs-1'], 'mine and theirs, no doubles from the album');
    t.eq([kept[0].w, kept[0].h], [1516, 848], 'full size');
    t.eq(kept[1].by, 'Ann', 'the album says who drew it');
    const px = await g.ps(() => {
      const c = PsOnGartic.keep.picture(PsOnGartic.keep.all()[0]).getContext('2d');
      const at = (x, y) => Array.from(c.getImageData(x, y, 1, 1).data.slice(0, 3));
      return { line: at(250, 100), box: at(750, 450), white: at(1400, 50) };
    });
    t.eq(px, { line: [255, 0, 0], box: [0, 80, 205], white: [255, 255, 255] }, 'drawn like Gartic draws it');
  },

  '"This game" shows them, to save or copy': async (t) => {
    const g = t.page(await open());
    await g.ps(async (setup) => {
      new Function('return ' + setup)()();
      const hear = (m) => window.__ws.dispatchEvent(new MessageEvent('message', { data: m }));
      hear('42[2,11,' + JSON.stringify({ turnNum: 2, screen: 3, previous: { data: [[1, 3, ['#000000', 12, 10], 50, 50, 300, 300]] } }) + ']');
    }, '(' + connect.toString() + ')');
    await g.page.waitForTimeout(400);
    t.eq(await g.page.locator('.paperbar button:has-text("This game")').innerText(), 'This game (1)', 'counted under the paper');
    await g.page.click('.paperbar button:has-text("This game")');
    t.eq(await g.page.locator('.window .kept').count(), 1, 'one drawing in the window');
    t.ok((await g.page.locator('.window .kept').innerText()).includes('From another player, turn 3'), 'says where it comes from');
    const [download] = await Promise.all([g.page.waitForEvent('download'), g.page.click('.window .kept button:has-text("Save")')]);
    t.ok(/^gartic-\d+-theirs-turn-3-0\.png$/.test(download.suggestedFilename()), 'saved as ' + download.suggestedFilename());
  },
};

module.exports['a click on a drawing shows it big; the arrows go through the others'] = async (t) => {
  const g = t.page(await open());
  await g.ps(async (setup) => {
    new Function('return ' + setup)()();
    const hear = (m) => window.__ws.dispatchEvent(new MessageEvent('message', { data: m }));
    const colours = ['#e5484d', '#0050cd', '#11b03c'];
    colours.forEach((c, i) => hear('42[2,11,' + JSON.stringify({ turnNum: i + 1, screen: 3, previous: { data: [[8, 1, [c, 10], 0, 0, 1516, 848, 0]] } }) + ']'));
  }, '(' + connect.toString() + ')');
  await g.page.waitForTimeout(400);
  await g.page.click('.paperbar button:has-text("This game")');
  t.eq(await g.page.locator('.window .kept').count(), 3, 'three drawings');
  // newest first in the list: the second card is turn 3
  await g.page.click('.window .kept >> nth=1 >> .kept-open');
  const big = async () => g.page.locator('.window .viewer img').evaluate((img) => ({ w: img.getBoundingClientRect().width, alt: img.alt }));
  const at = () => g.page.locator('.window .viewer-at').innerText();
  let b = await big();
  t.ok(b.w > 600, 'big: ' + Math.round(b.w) + ' px wide');
  t.eq(await at(), '2 / 3', 'the one clicked, out of three');
  t.ok(b.alt.includes('turn 3'), b.alt);
  await g.page.keyboard.press('ArrowRight');
  t.eq(await at(), '3 / 3', 'the arrow key: the next one');
  await g.page.keyboard.press('ArrowRight');
  t.eq(await at(), '1 / 3', 'and round again');
  await g.page.click('.window .viewer-go >> nth=0');
  t.eq(await at(), '3 / 3', 'the arrow button: the one before');
  await g.page.keyboard.press('Escape');
  t.eq(await g.page.locator('.window').count(), 0, 'Esc closes it');
};

// two drawings told apart by their colour, filling the paper
const DRAWING = (colour) => [[8, 1, [colour, 10], 0, 0, 1516, 848, 0], [1, 2, [colour, 12, 10], 200, 200, 300, 300]];
const at = (k, x = 700, y = 400) => { const d = PsOnGartic.keep.picture(k).getContext('2d').getImageData(x, y, 1, 1).data; return [d[0], d[1], d[2]]; };

module.exports['only the pieces are kept: no picture is made until one is looked at, saved or copied'] = async (t) => {
  const g = t.page(await open());
  const r = await g.ps(async (d) => {
    const drawing = new Function('return ' + d)();
    let canvases = 0;
    const make = document.createElement.bind(document);
    document.createElement = (tag, ...a) => { if (String(tag).toLowerCase() === 'canvas') canvases++; return make(tag, ...a); };
    for (let i = 0; i < 40; i++) PsOnGartic.emit('album-page', { id: i % 8, user: { nick: 'p' + i }, type: 1, data: drawing('#' + (0x100000 + i * 997).toString(16)) });
    await new Promise((done) => setTimeout(done, 300));
    const all = PsOnGartic.keep.all();
    return { n: all.length, canvases, pieces: Array.isArray(all[0].pieces), noCanvas: !('canvas' in all[0]) };
  }, DRAWING.toString());
  t.eq(r.n, 40, 'forty album drawings kept');
  t.eq(r.canvases, 0, 'and not one canvas made for them');
  t.ok(r.pieces && r.noCanvas, 'each holds its pieces, no picture');
  await g.ps(() => PsOnGartic.gallery.open());
  // the pictures are made a few at a time: wait for the last one, not a fixed time
  await g.page.waitForFunction(() => {
    const imgs = [...document.querySelector('ps-on-gartic').shadowRoot.querySelectorAll('.window .kept img')];
    return imgs.length === 40 && imgs.every((i) => i.complete && i.naturalWidth > 0);
  }, null, { timeout: 5000 }).catch(() => {});
  const thumbs = await g.page.locator('.window .kept img').evaluateAll((all) => all.map((i) => [i.naturalWidth, i.src.slice(0, 5)]));
  t.eq(thumbs.length, 40, 'every one in the window');
  t.ok(thumbs.every(([w, src]) => w > 0 && w <= 500 && src === 'blob:'), 'as small pictures in blobs: ' + JSON.stringify(thumbs[0]));
};

module.exports['a long game: at most so many drawings, the oldest go first, yours stay'] = async (t) => {
  const g = t.page(await open());
  const r = await g.ps(async (a) => {
    new Function('return ' + a[0])()();
    const drawing = new Function('return ' + a[1])();
    const ws = window.__ws;
    const hear = (m) => ws.dispatchEvent(new MessageEvent('message', { data: m }));
    hear('42[2,11,' + JSON.stringify({ turnNum: 0, screen: 5, previous: null }) + ']');
    ws.send('42[2,7,' + JSON.stringify({ t: 0, d: 1, v: [1, 1, ['#ff0000', 20, 10], 100, 100, 300, 0] }) + ']');
    hear('42[2,11,' + JSON.stringify({ turnNum: 1, screen: 3, previous: null }) + ']');
    const most = PsOnGartic.keep.MOST;
    for (let i = 0; i < most + 50; i++) PsOnGartic.emit('album-page', { id: i % 10, user: { nick: 'p' + i }, type: 1, data: drawing('#' + (0x100000 + i * 4099).toString(16)).concat([[1, 9, ['#000000', 4, 10], i, i, 1, 1]]) });
    const all = PsOnGartic.keep.all();
    return { most, n: all.length, mine: all.filter((k) => k.kind === 'mine').length, first: all.find((k) => k.kind === 'album').by };
  }, [connect.toString(), DRAWING.toString()]);
  t.eq(r.n, r.most, 'no more than ' + r.most);
  t.eq(r.mine, 1, 'your drawing still there');
  t.eq(r.first, 'p51', 'the oldest album drawings went');
};

module.exports['a new game: This game starts empty, and the drawing to describe is the new one'] = async (t) => {
  const g = t.page(await open());
  const r = await g.ps(async (a) => {
    new Function('return ' + a[0])()();
    const drawing = new Function('return ' + a[1])();
    const at = new Function('return ' + a[2])();
    const hear = (m) => window.__ws.dispatchEvent(new MessageEvent('message', { data: m }));
    const turn = (n, colour) => hear('42[2,11,' + JSON.stringify({ turnNum: n, screen: 3, previous: colour ? { type: 1, data: drawing(colour) } : null }) + ']');
    turn(1, '#ff0000');
    const first = at(PsOnGartic.keep.now());
    // a new game (socket.js says so), its turn 1 the same number
    PsOnGartic.emit('game');
    const emptied = PsOnGartic.keep.all().length;
    turn(0, null);
    turn(1, '#0000ff');
    const second = at(PsOnGartic.keep.now());
    const kept = PsOnGartic.keep.all().map((k) => k.key + ' ' + at(k));
    // its start missed: same turn number, another drawing
    turn(1, '#00ff00');
    const missed = at(PsOnGartic.keep.now());
    // turns going down: the next game too
    turn(0, '#ffff00');
    const down = PsOnGartic.keep.all().map((k) => at(k).join(','));
    return { first, emptied, second, kept, missed, down };
  }, [connect.toString(), DRAWING.toString(), at.toString()]);
  t.eq(r.first, [255, 0, 0], 'game one: the red one');
  t.eq(r.emptied, 0, 'emptied as the next game starts');
  t.eq(r.second, [0, 0, 255], 'game two: the blue one to describe, not game one\'s');
  t.eq(r.kept, ['theirs-1 0,0,255'], 'and only game two\'s in This game');
  t.eq(r.missed, [0, 255, 0], 'a game whose start was missed: still the one on screen');
  t.eq(r.down, ['255,255,0'], 'a lower turn number: a new game, the old drawings go');
};

// Gartic's own album (the Gartic look, or ours off): Save the album and This game, no stray "null"
module.exports['Gartic\'s own album: the bar has Save the album and This game, nothing else written'] = async (t) => {
  const g = t.page(await open());
  await g.ps(async (setup) => {
    new Function('return ' + setup)()();
    const hear = (m) => window.__ws.dispatchEvent(new MessageEvent('message', { data: m }));
    hear('42[2,11,' + JSON.stringify({ turnNum: 1, screen: 3, previous: { data: [[1, 3, ['#000000', 12, 10], 50, 50, 300, 300]] } }) + ']');
  }, '(' + connect.toString() + ')');
  await g.page.waitForTimeout(400);
  const text = await g.ps(() => {
    PsOnGartic.gartic.screen = () => 'book';
    PsOnGartic.albumScreen.on = () => false;
    PsOnGartic.gallery.update();
    return document.querySelector('ps-on-gartic').shadowRoot.querySelector('.keeper').innerText;
  });
  t.eq(text.replace(/\s+/g, ' ').trim(), 'Save the album This game (1)', 'the two buttons');
};

// Co-op, Missing piece, Exquisite corpse: the turn starts with the drawing so far (42[2,11] draw,
// _app event 11), and what you add goes on it
module.exports['a drawing that goes on from the one before is kept whole, with what it got'] = async (t) => {
  const g = t.page(await open());
  const r = await g.ps(async (a) => {
    new Function('return ' + a[0])()();
    const at = new Function('return ' + a[1])();
    const ws = window.__ws;
    const hear = (m) => ws.dispatchEvent(new MessageEvent('message', { data: m }));
    const before = [[8, 1, ['#0050cd', 10], 0, 0, 758, 848, 0], [11, 2]];
    const mine = [1, 3, ['#ff0000', 20, 10], 1000, 400, 200, 0];
    hear('42[2,11,' + JSON.stringify({ turnNum: 1, screen: 5, previous: { type: 2, data: 'a cat' }, draw: before }) + ']');
    ws.send('42[2,7,' + JSON.stringify({ t: 1, d: 1, v: mine }) + ']');
    hear('42[2,11,' + JSON.stringify({ turnNum: 2, screen: 4, previous: null }) + ']');
    const k = PsOnGartic.keep.all().find((x) => x.key === 'mine-1');
    const out = { got: at(k, 300, 400), drew: at(k, 1100, 400) };
    // the album shows the same drawing: no second copy
    PsOnGartic.emit('album-page', { id: 1, user: { nick: 'me' }, type: 1, data: [...before, mine] });
    out.keys = PsOnGartic.keep.all().map((x) => x.key);
    return out;
  }, [connect.toString(), at.toString()]);
  t.eq(r.got, [0, 80, 205], 'the part from before is in the picture');
  t.eq(r.drew, [255, 0, 0], 'and your line on it');
  t.eq(r.keys, ['mine-1'], 'the album\'s copy is the same drawing');
};

// Background and Combinations: the turn's background (42[2,11] background) under your drawing
module.exports['on a background game, your drawing is kept on its background'] = async (t) => {
  const g = t.page(await open());
  const r = await g.ps(async (a) => {
    new Function('return ' + a[0])()();
    const at = new Function('return ' + a[1])();
    const ws = window.__ws;
    const hear = (m) => ws.dispatchEvent(new MessageEvent('message', { data: m }));
    hear('42[2,11,' + JSON.stringify({ turnNum: 1, screen: 5, previous: null, background: [[8, 1, ['#11b03c', 10], 0, 0, 1516, 848, 0]] }) + ']');
    ws.send('42[2,7,' + JSON.stringify({ t: 1, d: 1, v: [1, 3, ['#ff0000', 20, 10], 1000, 400, 200, 0] }) + ']');
    hear('42[2,11,' + JSON.stringify({ turnNum: 2, screen: 5, previous: null }) + ']');
    const k = PsOnGartic.keep.all().find((x) => x.key === 'mine-1');
    return { under: at(k, 300, 400), drew: at(k, 1100, 400) };
  }, [connect.toString(), at.toString()]);
  t.eq(r.under, [17, 176, 60], 'the background under it');
  t.eq(r.drew, [255, 0, 0], 'your line on top');
};

// the background can come on its own too (_app event 23), and stays for the turns after
module.exports['a background that comes on its own stays under the next drawings, till the next game'] = async (t) => {
  const g = t.page(await open());
  const r = await g.ps(async (a) => {
    new Function('return ' + a[0])()();
    const at = new Function('return ' + a[1])();
    const ws = window.__ws;
    const hear = (m) => ws.dispatchEvent(new MessageEvent('message', { data: m }));
    const line = (t) => ws.send('42[2,7,' + JSON.stringify({ t, d: 1, v: [1, 3, ['#ff0000', 20, 10], 1000, 400 + t * 20, 200, 0] }) + ']');
    hear('42[2,11,' + JSON.stringify({ turnNum: 1, screen: 5, previous: null }) + ']');
    hear('42[2,23,' + JSON.stringify({ background: [[8, 1, ['#11b03c', 10], 0, 0, 1516, 848, 0]] }) + ']');
    line(1);
    hear('42[2,11,' + JSON.stringify({ turnNum: 2, screen: 5, previous: null }) + ']');
    line(2);
    hear('42[2,11,' + JSON.stringify({ turnNum: 3, screen: 5, previous: null }) + ']');
    const one = at(PsOnGartic.keep.all().find((x) => x.key === 'mine-1'), 300, 400);
    const two = at(PsOnGartic.keep.all().find((x) => x.key === 'mine-2'), 300, 400);
    // the album's settings (also 23) take it away, as in Gartic's store
    hear('42[2,23,' + JSON.stringify({ bookAutomatic: true }) + ']');
    line(3);
    hear('42[2,11,' + JSON.stringify({ turnNum: 4, screen: 5, previous: null }) + ']');
    const three = at(PsOnGartic.keep.all().find((x) => x.key === 'mine-3'), 300, 400);
    return { one, two, three };
  }, [connect.toString(), at.toString()]);
  t.eq(r.one, [17, 176, 60], 'under the turn it came in');
  t.eq(r.two, [17, 176, 60], 'and the next one');
  t.eq(r.three, [255, 255, 255], 'gone when Gartic takes it away');
};
