// Painting brushes (bucket-fill pieces) and the sketch layer

const { open } = require('../lib');

// the mock isn't React: fake the canvas props Gartic's has (data, setData, emit)
const fakeReact = () => {
  const ws = new EventTarget();
  Object.setPrototypeOf(ws, WebSocket.prototype);
  Object.defineProperty(ws, 'readyState', { value: 1 });
  const props = {
    data: [],
    setData(fn) { props.data = fn(props.data); },
    emit(d, v) { ws.send('42[2,7,' + JSON.stringify({ t: 0, d, v }) + ']'); },
  };
  document.querySelector('.drawingContainer canvas').__reactFiber$test = { memoizedProps: props, return: null };
  window.__props = props;
};

// each rect shares an edge with the one its 5th value points to
function valid(v) {
  const r = [];
  for (let i = 3; i < v.length; i += 5) r.push(v.slice(i, i + 5));
  return r.every(([x, y, w, h, from], i) => {
    const p = r[from / 5];
    if (!p || !Number.isInteger(x + y + w + h)) return false;
    if (i === 0) return true;
    const touchY = y + h === p[1] || p[1] + p[3] === y, overlapX = x < p[0] + p[2] && p[0] < x + w;
    const touchX = x + w === p[0] || p[0] + p[2] === x, overlapY = y < p[1] + p[3] && p[1] < y + h;
    return (touchY && overlapX) || (touchX && overlapY);
  });
}

async function stroke(g) {
  const p = await g.ps(() => { const r = document.querySelector('.draw .core').getBoundingClientRect(); return { x: r.left, y: r.top }; });
  await g.page.mouse.move(p.x + 150, p.y + 150);
  await g.page.mouse.down();
  for (let i = 1; i <= 12; i++) await g.page.mouse.move(p.x + 150 + i * 25, p.y + 150 + i * 6);
  await g.page.mouse.up();
  await g.page.waitForTimeout(1500);
}

module.exports = {
  'a soft stroke goes to Gartic as a few fill pieces, faint to strong': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ brush: 'soft' }) } }));
    await g.ps((s) => new Function('return ' + s)()(), fakeReact.toString());
    await stroke(g);
    const fills = await g.ps(() => __sent.map(([, d]) => d).filter((d) => d.startsWith('42[2,7,')).map((d) => JSON.parse(d.slice(2))[2].v).filter((v) => v[0] === 8));
    t.ok(fills.length >= 3, fills.length + ' fill pieces');
    t.ok(fills.every(valid), 'every patch follows Gartic\'s rule');
    t.eq(fills.map((v) => v[2][1]), fills.map((v) => v[2][1]).slice().sort((a, b) => a - b), 'faint ones first');
    t.eq(await g.ps(() => __props.data.length), fills.length, 'Gartic has them in its own drawing');
    t.ok(fills.every((v, i) => !i || v[1] > fills[i - 1][1]), 'new ids, one after the other');
  },

  'every brush: patches Gartic accepts, a few pieces a stroke': async (t) => {
    const g = t.page(await open());
    await g.ps((s) => new Function('return ' + s)()(), fakeReact.toString());
    const ids = await g.ps(() => PsOnGartic.brushes.list.filter((id) => !PsOnGartic.brushes.isLine(id)));
    t.ok(ids.length >= 12, ids.length + ' brushes');
    const fillsNow = () => g.ps(() => __sent.map(([, d]) => d).filter((d) => d.startsWith('42[2,7,')).map((d) => JSON.parse(d.slice(2))[2].v).filter((v) => v[0] === 8));
    const counts = [];
    for (const id of ids) {
      await g.ps((b) => PsOnGartic.settings.set('brush', b), id);
      const before = (await fillsNow()).length;
      await stroke(g);
      const fills = (await fillsNow()).slice(before);
      counts.push(id + ' ' + fills.length);
      t.ok(fills.length >= 1 && fills.length <= 12 && fills.every(valid), id + ': ' + fills.length + ' pieces, all valid');
    }
  },

  'brushes follow the symmetry': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ brush: 'marker' }) } }));
    await g.ps((s) => new Function('return ' + s)()(), fakeReact.toString());
    await g.page.click('nav.tools button[aria-label="Symmetry"]');
    await g.page.click('.pick-list button:has-text("Left and right")');
    await stroke(g);
    const fills = await g.ps(() => __sent.map(([, d]) => d).filter((d) => d.startsWith('42[2,7,')).map((d) => JSON.parse(d.slice(2))[2].v).filter((v) => v[0] === 8));
    const xs = fills.map((v) => v[3]);
    t.eq(fills.length, 2, 'the stroke and its mirror');
    t.ok(xs.some((x) => x < 758) && xs.some((x) => x > 758), 'one on each side (' + xs.join(', ') + ')');
  },

  'the special brushes are Big Canvas\'s pen effects, in step with the options bar': async (t) => {
    const g = t.page(await open());
    const special = await g.page.locator('aside.side .brush-group:has(h3:has-text("Special")) .brush').evaluateAll((b) => b.map((x) => x.dataset.brush));
    t.ok(['glass', 'neon', 'outline', 'shadow', 'rainbow', 'pixel'].every((id) => special.includes(id)), 'all six there: ' + special.join(', '));
    await g.page.click('aside.side .brush[data-brush="neon"]');
    t.eq(await g.ps(() => PsOnGartic.pen.settings.effect), 'neon', 'picking Neon puts the neon effect on the pen');
    t.ok((await g.page.locator('.opts[role="toolbar"]').innerText()).includes('Neon'), 'the options bar says so');
    await g.page.click('aside.side .brush[data-brush="soft"]');
    t.eq(await g.ps(() => PsOnGartic.pen.settings.effect), 'off', 'a painting brush, no effect');
    await g.ps(() => PsOnGartic.pen.setEffect('outline'));
    t.eq(await g.ps(() => PsOnGartic.settings.get('brush')), 'outline', 'an effect picked in the options bar picks its brush');
    t.ok(await g.page.locator('aside.side .brush.on[data-brush="outline"]').isVisible(), 'lit in the list');
    await g.ps(() => PsOnGartic.pen.setEffect('off'));
    t.eq(await g.ps(() => PsOnGartic.settings.get('brush')), 'pen', 'effect off: back to the pen');
  },

  'the brushes panel picks the brush, and says how it replays': async (t) => {
    const g = t.page(await open());
    await g.page.click('aside.side .brush[data-brush="water"]');
    t.eq(await g.ps(() => PsOnGartic.settings.get('brush')), 'water', 'watercolour');
    t.eq(await g.page.locator('aside.side .replay').innerText(), 'Each stroke shows up whole in the replay', 'replay note');
  },

  'the sketch: only on your screen, nothing sent': async (t) => {
    const g = t.page(await open());
    await g.page.click('aside.side .layer:has-text("Sketch")');
    const before = await g.ps(() => __sent.length);
    await stroke(g);
    t.eq(await g.ps(() => __sent.length), before, 'nothing sent');
    t.eq(await g.ps(() => __g.data.length), 0, 'nothing on Gartic\'s paper');
    const inked = await g.ps(() => {
      const c = document.getElementById('ps-pen-sketch');
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++;
      return n;
    });
    t.ok(inked > 100, 'drawn on the sketch (' + inked + ' pixels)');
  },
};
