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
    const mid = kinds.slice(1, -1);
    const white = mid.filter((k) => k === '1:#ffffff').length;
    t.eq(white, 2, 'the signature in white in between (' + kinds.join(' ') + ')');
    t.ok(mid.slice(0, white).every((k) => k === '1:#ffffff') && mid.slice(white).every((k) => k === '1:#000000'), 'then black on black, holding it there');
    // Gartic's replay: a step per pen point, 100 for anything else, the whole drawing in 1.2 s
    const steps = v.slice(1, -1).reduce((n, p) => n + (p.length - 3) / 2, 0);
    t.ok(steps > 1700 && steps <= 2100, 'about 2000 steps of the replay: ' + steps);
    const sig = v.slice(1, 1 + white);
    t.ok(sig.reduce((n, p) => n + (p.length - 3) / 2, 0) > 500, 'the signature written with many points (a short one: a point every 2 units, the hold does the rest): ' + sig.map((p) => (p.length - 3) / 2).join(', '));
    const ys = v.slice(1 + white, -1).flatMap((p) => { let y = p[4]; const all = [y]; for (let i = 6; i < p.length; i += 2) all.push(y += p[i]); return all; });
    t.ok(Math.max(...ys) < 100, 'the hold along the top, away from the signature (y up to ' + Math.max(...ys) + ')');
    t.eq(await g.ps(() => [__g.tool, __g.color.toLowerCase()]), ['pen', '#cc0044'], 'your tool and colour back');
  },

  'the settings: each line is kept as soon as it is drawn, undo too': async (t) => {
    const g = t.page(await open());
    await g.page.click('header.bar button[aria-label="Settings"]');
    await g.page.click('.nav-item:has-text("Signature")');
    const sign = async (y) => {
      const box = await g.page.locator('.sign-pad').boundingBox();
      await g.page.mouse.move(box.x + 40, box.y + y);
      await g.page.mouse.down();
      for (let i = 1; i <= 10; i++) await g.page.mouse.move(box.x + 40 + i * 30, box.y + y + (i % 2) * 40);
      await g.page.mouse.up();
    };
    await sign(100);
    let saved = await g.ps(() => PsOnGartic.settings.get('signature'));
    t.eq(saved.length, 1, 'one line saved, no button to press');
    t.ok(saved[0].length >= 8, 'with its points');
    await sign(160);
    t.eq((await g.ps(() => PsOnGartic.settings.get('signature'))).length, 2, 'the second one too');
    await g.page.click('.window button:has-text("Undo last line")');
    t.eq((await g.ps(() => PsOnGartic.settings.get('signature'))).length, 1, 'undo is kept as well');
    t.eq(await g.page.locator('.window button:has-text("Save signature")').count(), 0, 'no Save button');
  },

  'pen styles: each one draws the same signature its own way': async (t) => {
    const g = t.page(await open({ storage: settings({ signature: [[[10, 10], [60, 60], [120, 10], [180, 60], [240, 10]]] }) }));
    const looks = await g.ps(() => {
      const S = PsOnGartic.signature;
      const out = {};
      for (const st of S.STYLES) {
        const { lines } = S.place('bl', 'M');
        out[st] = S.styled(lines, 6, '#1a1a1a', 8, st).map((it) => it.color + ' ' + it.size + ' ' + it.op);
      }
      return out;
    });
    t.eq(looks.pen, ['#1a1a1a 6 8'], 'pen: the line as it is');
    t.eq(looks.marker, ['#1a1a1a 13 8'], 'marker: wider');
    t.eq(looks.brush.map((l) => +l.split(' ')[1]), [2, 5, 9, 5, 2], 'brush: thin, growing, full, shrinking, thin');
    t.ok(looks.nib.length >= 2 && new Set(looks.nib.map((l) => l.split(' ')[1])).size >= 2, 'nib: wider or thinner with the direction (' + looks.nib.join(', ') + ')');
    t.eq(looks.outline, ['#ffffff 14 10', '#1a1a1a 7 8'], 'outline: a light edge under the dark line');
    t.eq(looks.shadow.length, 2, 'shadow: under, then the line');
    t.eq(looks.neon, ['#1a1a1a 19 3', '#1a1a1a 6 8'], 'glow: a faint wide halo under the line');

    await g.ps(() => PsOnGartic.settings.set('signStyle', 'outline'));
    await g.ps(() => PsOnGartic.signature.sign());
    await g.page.waitForTimeout(1500);
    const sent = await g.ps(() => __sent.map(([, d]) => d).filter((d) => d.startsWith('42[2,7,')).map((d) => JSON.parse(d.slice(2))[2].v).filter((v) => v[0] === 1).map((v) => v[2]));
    t.eq(sent.length, 2, 'signed with two lines: ' + JSON.stringify(sent));
    t.ok(sent[0][1] > sent[1][1], 'the edge wider than the line');
  },
};

// the turn's start is heard even before we send anything (the intro of a first turn was missed)
module.exports['the intro says who drew it in writing: "Drawn by" and your name, then the signature, then a white page over it all'] = async (t) => {
  const { open } = require('../lib');
  const run = async (sig) => {
    const g = t.page(await open({ storage: settings({ introMine: true, signEvery: false, ...(sig ? {} : { signature: [] }) }), before: () => sessionStorage.setItem('ps-on-gartic:me', 'Kura') }));
    await g.ps(() => {
      // Gartic's drawing, for the fill (as in 34-fill)
      const props = { data: [], setData(fn) { props.data = fn(props.data); }, emit(d, v) { const w = new EventTarget(); Object.setPrototypeOf(w, WebSocket.prototype); Object.defineProperty(w, 'readyState', { value: 1 }); w.send('42[2,7,' + JSON.stringify({ t: 0, d, v }) + ']'); } };
      document.querySelector('.drawingContainer canvas').__reactFiber$test = { memoizedProps: props, return: null };
      const ws = new EventTarget();
      Object.setPrototypeOf(ws, WebSocket.prototype);
      Object.defineProperty(ws, 'readyState', { value: 1 });
      ws.send('42[2,5]');
      ws.dispatchEvent(new MessageEvent('message', { data: '42[2,11,' + JSON.stringify({ turnNum: 2, screen: 5, previous: null }) + ']' }));
    });
    await g.page.waitForTimeout(4000);
    const v = await g.ps(() => __sent.map(([, d]) => d).filter((d) => d.startsWith('42[2,7,')).map((d) => JSON.parse(d.slice(2))[2].v));
    return { g, v, kinds: v.map((p) => p[0] + ':' + (Array.isArray(p[2]) ? p[2][0] : '')) };
  };
  let { g, v, kinds } = await run(true);
  t.eq(kinds[0], '6:#000000', 'a black page');
  t.eq(kinds[1], '8:#ffffff', 'then the words, one white fill');
  t.eq(kinds[kinds.length - 1], '6:#ffffff', 'a white page over it all last');
  t.ok(kinds.slice(2, -1).every((k) => k.startsWith('1:')), 'the signature and the hold in between');
  const ys = []; for (let i = 3; i < v[1].length; i += 5) ys.push(v[1][i + 1]);
  t.ok(Math.min(...ys) > 100 && Math.max(...ys) < 240, 'the words above the signature (rows ' + Math.min(...ys) + ' to ' + Math.max(...ys) + ')');
  const drawn = await g.ps(() => { const c = document.createElement('canvas'); c.width = 1516; c.height = 848; const ctx = c.getContext('2d'); PsOnGartic.render.draw(ctx, [__sent.map(([, d]) => d).filter((d) => d.startsWith('42[2,7,')).map((d) => JSON.parse(d.slice(2))[2].v)[1]]); let n = 0; const px = ctx.getImageData(0, 0, 1516, 848).data; for (let i = 3; i < px.length; i += 4) if (px[i]) n++; return n; });
  t.ok(drawn > 3000, 'the words are there when Gartic draws them: ' + drawn + ' pixels');
  ({ kinds } = await run(false));
  t.eq(kinds, ['6:#000000', '8:#ffffff', ...kinds.slice(2, -1), '6:#ffffff'], 'no signature: the name alone (' + kinds.length + ' pieces)');
  t.ok(kinds.slice(2, -1).every((k) => k === '1:#000000'), 'and the hold');
};

module.exports['the intro: short and long take less or more of the replay'] = async (t) => {
  const { open } = require('../lib');
  const g = t.page(await open({ storage: settings({ introMine: true, signEvery: false }) }));
  const steps = (len) => g.ps((len) => {
    PsOnGartic.settings.set('introLength', len);
    return PsOnGartic.signature.introItems().reduce((n, it) => n + it.pts.length - 1, 0);
  }, len);
  const [a, b, c] = [await steps('short'), await steps('medium'), await steps('long')];
  t.ok(a < b && b < c, a + ' < ' + b + ' < ' + c);
  t.ok(Math.abs(c - 4000) < 60, 'long: about 4000 (' + c + ')');
};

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

// by hand from the bar under the paper, when the automatic ones are off
module.exports['by hand: the intro only on an empty paper and once, the signature once, each saying why when it can\'t'] = async (t) => {
  const { open } = require('../lib');
  const g = t.page(await open({ storage: settings({ introMine: false, signEvery: false }) }));
  await g.ps(() => {
    const props = { data: [], setData(fn) { props.data = fn(props.data); }, emit(d, v) { const w = new EventTarget(); Object.setPrototypeOf(w, WebSocket.prototype); Object.defineProperty(w, 'readyState', { value: 1 }); w.send('42[2,7,' + JSON.stringify({ t: 0, d, v }) + ']'); } };
    document.querySelector('.drawingContainer canvas').__reactFiber$test = { memoizedProps: props, return: null };
    window.__props = props;
  });
  await g.page.waitForTimeout(400);
  const intro = g.page.locator('header.bar button[aria-label="Intro"]');
  const sign = g.page.locator('header.bar button[aria-label="Signature"]');
  t.eq([await intro.isEnabled(), await sign.isEnabled()], [true, true], 'both ready on a new paper');
  // something on the paper: no intro over it
  await g.ps(() => { __props.data = [[1, 1, ['#000', 4, 10], 10, 10, 5, 5]]; });
  await g.page.waitForTimeout(400);
  t.eq(await intro.isEnabled(), false, 'not on a drawn paper');
  t.ok((await intro.getAttribute('title')).includes('only on an empty paper'), 'and says why');
  await g.ps(() => { __props.data = []; });
  await g.page.waitForTimeout(400);
  await intro.click();
  await g.page.waitForTimeout(3500);
  const kinds = await g.ps(() => __sent.map(([, d]) => d).filter((d) => d.startsWith('42[2,7,')).map((d) => JSON.parse(d.slice(2))[2].v[0]));
  t.eq([kinds[0], kinds[kinds.length - 1]], [6, 6], 'the intro went: black page to white page');
  const before = kinds.length;
  await sign.click();
  await g.page.waitForTimeout(1500);
  const after = await g.ps(() => __sent.filter(([, d]) => d.startsWith('42[2,7,')).length);
  t.ok(after > before, 'the signature went');
  await g.page.waitForTimeout(300);
  t.eq(await sign.isEnabled(), false, 'once per drawing');
  t.ok((await sign.getAttribute('title')).includes('already in this drawing'), 'says so');
};
