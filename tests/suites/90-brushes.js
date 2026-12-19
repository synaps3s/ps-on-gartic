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

// as the server checks it (ps-on-gartic-lab/docs/gartic-fills.md): whole numbers, the first rect
// pointing at itself, every other at another one it shares an edge with
function rooted(v) {
  if (v[7] !== 0) return false;
  for (let i = 3; i < v.length; i += 5) if (!v.slice(i, i + 5).every(Number.isInteger) || (i > 3 && v[i + 4] === i - 3)) return false;
  return valid(v);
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

  'a patch too big for one message is cut into connected pieces, each one valid': async (t) => {
    const g = t.page(await open());
    const r = await g.ps(() => {
      // a lattice over the whole paper, like the crosshatch over half of it
      const W = 1516, H = 848, C = 14, L = 3;
      const alpha = new Float32Array(W * H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) alpha[y * W + x] = (((x - y) % C + C) % C < L || (x + y) % C < L) ? 1 : 0;
      const t0 = performance.now();
      const groups = PsOnGartic.brushes.patches(alpha, W, H, 0, 0, 12, (a) => a >= 0.5);
      const pieces = groups.flatMap((gr) => PsOnGartic.brushes.patchRects(gr.runs));
      const ms = performance.now() - t0;
      const cover = new Uint8Array(W * H);
      for (const p of pieces) for (let i = 0; i < p.length; i += 5) for (let x = p[i]; x < p[i] + p[i + 2]; x++) cover[p[i + 1] * W + x]++;
      let same = true;
      for (let i = 0; i < W * H && same; i++) if (cover[i] !== alpha[i]) same = false;
      return { ms, same, lengths: pieces.map((p) => p.length), pieces: pieces.map((p) => [8, 1, ['#000000', 10], ...p]) };
    });
    t.ok(r.lengths.length >= 2 && r.lengths.every((n) => n <= 200000), 'cut up: ' + r.lengths.join(', ') + ' numbers');
    t.ok(r.pieces.every(rooted), 'every piece as the server wants it');
    t.ok(r.same, 'together they cover the patch once');
    t.ok(r.ms < 600, 'in ' + Math.round(r.ms) + ' ms');
  },

  'a big textured stroke: never one huge message': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ brush: 'cross' }) } }));
    await g.ps((s) => new Function('return ' + s)()(), fakeReact.toString());
    await g.ps(() => PsOnGartic.controls.setSize(36));
    const p = await g.ps(() => { const r = document.querySelector('.draw .core').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
    await g.page.mouse.move(p.x + 10, p.y + 10);
    await g.page.mouse.down();
    for (let row = 0; row < 14; row++) {
      const y = p.y + 10 + row * (p.h - 20) / 13;
      const [a, b] = row % 2 ? [p.w - 10, 10] : [10, p.w - 10];
      for (let i = 0; i <= 12; i++) await g.page.mouse.move(p.x + a + (b - a) * i / 12, y);
    }
    await g.page.mouse.up();
    await g.page.waitForTimeout(2500);
    const fills = await g.ps(() => __sent.map(([, d]) => d).filter((d) => d.startsWith('42[2,7,')).map((d) => JSON.parse(d.slice(2))[2].v).filter((v) => v[0] === 8));
    t.ok(fills.reduce((n, v) => n + v.length, 0) > 200003, 'more than one message\'s worth');
    t.ok(fills.every((v) => v.length <= 200003), 'none over 200k numbers: ' + fills.map((v) => v.length).join(', '));
    t.ok(fills.every(rooted), 'all valid');
  },

  'airbrush and glow go to Gartic as strong as they show, gone over again too': async (t) => {
    for (const brush of ['air', 'glow']) {
      const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ brush }) } }));
      await g.ps((s) => new Function('return ' + s)()(), fakeReact.toString());
      const p = await g.ps(() => { const r = document.querySelector('.draw .core').getBoundingClientRect(); return { x: r.left, y: r.top }; });
      await g.page.mouse.move(p.x + 150, p.y + 150);
      await g.page.mouse.down();
      for (let k = 0; k < 4; k++) for (let i = 1; i <= 12; i++) { const j = k % 2 ? 12 - i : i; await g.page.mouse.move(p.x + 150 + j * 25, p.y + 150 + j * 6); }
      // the preview's alpha per paper pixel, just before the pen lifts
      const seen = await g.ps(() => {
        const c = document.getElementById('ps-pen-paint'), r = c.getBoundingClientRect(), P = PsOnGartic.pen.paper();
        const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        const out = new Float32Array(1516 * 848);
        for (let y = 0; y < 848; y++) for (let x = 0; x < 1516; x++) {
          const sx = Math.floor((P.rect.left + (x + 0.5) * P.unit - r.left) * c.width / r.width), sy = Math.floor((P.rect.top + (y + 0.5) * P.unit - r.top) * c.height / r.height);
          if (sx >= 0 && sy >= 0 && sx < c.width && sy < c.height) out[y * 1516 + x] = d[(sy * c.width + sx) * 4 + 3] / 255;
        }
        return Array.from(out);
      });
      await g.page.mouse.up();
      await g.page.waitForTimeout(2500);
      const fills = await g.ps(() => __sent.map(([, d]) => d).filter((d) => d.startsWith('42[2,7,')).map((d) => JSON.parse(d.slice(2))[2].v).filter((v) => v[0] === 8));
      const sent = new Float32Array(1516 * 848);
      for (const v of fills) for (let i = 3; i < v.length; i += 5) for (let y = v[i + 1]; y < v[i + 1] + v[i + 3]; y++) for (let x = v[i]; x < v[i] + v[i + 2]; x++) sent[y * 1516 + x] = 1 - (1 - sent[y * 1516 + x]) * (1 - v[2][1] / 10);
      let n = 0, err = 0, top = [0, 0];
      for (let i = 0; i < sent.length; i++) {
        if (!seen[i] && !sent[i]) continue;
        n++;
        err += Math.abs(seen[i] - sent[i]);
        top = [Math.max(top[0], seen[i]), Math.max(top[1], sent[i])];
      }
      t.ok(top[1] >= top[0] - 0.12, brush + ': strongest ' + top[1].toFixed(2) + ' sent, ' + top[0].toFixed(2) + ' shown');
      t.ok(err / n < 0.06, brush + ': ' + (err / n).toFixed(3) + ' off on average, ' + fills.length + ' pieces');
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

  'a see-through pen line goes out as one even fill: no darker spots where its size changes': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ ends: 'short' }) } }));
    await g.ps((s) => new Function('return ' + s)()(), fakeReact.toString());
    await g.ps(() => PsOnGartic.controls.setOpacity(5));
    await g.page.waitForTimeout(300);
    await stroke(g);
    const fills = await g.ps(() => __sent.map(([, d]) => d).filter((d) => d.startsWith('42[2,7,')).map((d) => JSON.parse(d.slice(2))[2].v).filter((v) => v[0] === 8));
    t.ok(fills.length >= 1, fills.length + ' fill piece(s)');
    t.ok(fills.every(rooted), 'every one as the server wants it');
    t.ok(fills.every((v) => v[2][1] === 5), 'at the opacity picked, 50%');
    t.eq(await g.ps(() => __g.data.length), 0, 'none of Gartic\'s line pieces, which overlap where they join');
    const cover = new Map();
    for (const v of fills) for (let i = 3; i < v.length; i += 5) for (let x = v[i]; x < v[i] + v[i + 2]; x++) { const k = x + ',' + v[i + 1]; cover.set(k, (cover.get(k) || 0) + 1); }
    t.ok([...cover.values()].every((n) => n === 1), 'no point painted twice (' + cover.size + ' points)');
    // tapered: thin where it starts, full in the middle
    const thick = (x) => [...cover.keys()].filter((k) => +k.split(',')[0] === x).length;
    const xs = [...cover.keys()].map((k) => +k.split(',')[0]);
    const a = Math.min(...xs), b = Math.max(...xs);
    t.ok(thick(Math.round(a + 4)) < thick(Math.round((a + b) / 2)), 'thinner at its end: ' + thick(Math.round(a + 4)) + ' against ' + thick(Math.round((a + b) / 2)));
    t.eq(await g.ps(() => __props.data.length), fills.length, 'Gartic has them in its own drawing');
    // the test page's undo button doesn't reach pieces put in Gartic's drawing: ours knows them as one line
    t.ok(await g.ps(() => PsOnGartic.pen.canUndo()), 'one undo for the line');
    await g.ps(() => PsOnGartic.controls.setOpacity(10));
    await g.page.waitForTimeout(300);
    await stroke(g);
    t.ok((await g.ps(() => __g.data.length)) >= 2, 'at 100%: Gartic\'s own line, drawn as it goes');
  },

  'a thin see-through line, its tips down to 1, is still one piece to send': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ ends: 'long' }) } }));
    await g.ps((s) => new Function('return ' + s)()(), fakeReact.toString());
    await g.ps(() => { PsOnGartic.controls.setOpacity(3); PsOnGartic.controls.setSize(4); });
    await g.page.waitForTimeout(300);
    await stroke(g);
    const fills = await g.ps(() => __sent.map(([, d]) => d).filter((d) => d.startsWith('42[2,7,')).map((d) => JSON.parse(d.slice(2))[2].v).filter((v) => v[0] === 8));
    t.eq(fills.length, 1, 'one fill piece');
    t.ok(fills.every(rooted), 'as the server wants it');
  },

  'the sketch: Ctrl+Z takes back its last line, and the wipe too': async (t) => {
    const g = t.page(await open());
    await g.page.click('aside.side .layer:has-text("Sketch")');
    await stroke(g);
    await stroke(g);
    const n = () => g.ps(() => PsOnGartic.brushes.sketchLines().length);
    t.eq(await n(), 2, 'two lines');
    await g.page.keyboard.press('Control+z');
    await g.page.waitForTimeout(400);
    t.eq(await n(), 1, 'Ctrl+Z: one');
    await g.ps(() => PsOnGartic.brushes.clearSketch());
    t.eq(await n(), 0, 'wiped');
    await g.page.keyboard.press('Control+z');
    await g.page.waitForTimeout(400);
    t.eq(await n(), 1, 'the wipe taken back');
    await g.page.click('.paperbar button[aria-label="Redo"]');
    await g.page.waitForTimeout(400);
    t.eq(await n(), 0, 'and done again');
    t.eq(await g.ps(() => __g.data.length), 0, 'Gartic\'s paper never touched');
  },

  'the sketch goes under the drawing and back, from its row': async (t) => {
    const g = t.page(await open());
    await g.page.click('aside.side .layer:has-text("Sketch")');
    await stroke(g);
    const where = () => g.ps(() => {
      const c = document.getElementById('ps-pen-sketch'), core = document.querySelector('.draw .core');
      const kids = [...core.children];
      return { under: kids.indexOf(c) < kids.indexOf(core.querySelector('.drawing')), z: c.style.zIndex };
    });
    t.eq((await where()).under, false, 'over the drawing at first');
    await g.page.click('aside.side .layer:has-text("Sketch") button[aria-label="Put the sketch under the drawing"]');
    await g.page.waitForTimeout(300);
    t.eq(await g.ps(() => PsOnGartic.settings.get('sketchUnder')), true, 'the setting');
    t.eq((await where()).under, true, 'under Gartic\'s paper');
    t.ok(await g.page.locator('aside.side .layers > .layer:last-child:has-text("Sketch")').isVisible(), 'its row at the bottom of the list');
    await stroke(g);
    t.eq(await g.ps(() => PsOnGartic.brushes.sketchLines().length), 2, 'still drawn on from underneath');
    await g.page.click('aside.side .layer:has-text("Sketch") button[aria-label="Put the sketch over the drawing"]');
    await g.page.waitForTimeout(300);
    t.eq((await where()).under, false, 'over again');
  },

  'a special brush: Gartic\'s ring follows the pen while it draws': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ brush: 'soft' }) } }));
    await g.ps((s) => new Function('return ' + s)()(), fakeReact.toString());
    const p = await g.ps(() => { const r = document.querySelector('.draw .core').getBoundingClientRect(); return { x: r.left, y: r.top }; });
    await g.page.mouse.move(p.x + 150, p.y + 150);
    await g.page.mouse.down();
    for (let i = 1; i <= 10; i++) await g.page.mouse.move(p.x + 150 + i * 30, p.y + 150 + i * 8);
    const during = await g.ps(() => __g.hover);
    await g.page.mouse.up();
    await g.page.waitForTimeout(800);
    t.ok(during && Math.abs(during[0] - (p.x + 450)) < 2 && Math.abs(during[1] - (p.y + 230)) < 2, 'the ring is where the brush is: ' + JSON.stringify(during));
    const over = await g.ps(() => {
      const ring = document.querySelector('.draw .core > canvas.jsx-ring'), ours = document.querySelector('.draw .core > .ps-pen-layer');
      return [+getComputedStyle(ring).zIndex || 0, +getComputedStyle(ours).zIndex || 0];
    });
    t.ok(over[0] > over[1], 'and shows over the stroke being painted: ' + JSON.stringify(over));
  },

  'drawing on the Sketch: Gartic\'s ring follows the pen': async (t) => {
    const g = t.page(await open());
    await g.page.click('aside.side .layer:has-text("Sketch")');
    const p = await g.ps(() => { const r = document.querySelector('.draw .core').getBoundingClientRect(); return { x: r.left, y: r.top }; });
    await g.page.mouse.move(p.x + 150, p.y + 150);
    await g.page.mouse.down();
    for (let i = 1; i <= 10; i++) await g.page.mouse.move(p.x + 150 + i * 30, p.y + 150 + i * 8);
    const during = await g.ps(() => __g.hover);
    await g.page.mouse.up();
    t.eq(await g.ps(() => PsOnGartic.brushes.sketchLines().length), 1, 'a Sketch line');
    t.ok(during && Math.abs(during[0] - (p.x + 450)) < 2 && Math.abs(during[1] - (p.y + 230)) < 2, 'the ring is where the pen is: ' + JSON.stringify(during));
  },

  '8-bit: its grid on your screen while it\'s picked, as big as the size, where its pixels go': async (t) => {
    const g = t.page(await open());
    // the overlay's lines along the paper's middle row: their x, and the cell they should be
    const grid = () => g.ps(() => {
      const c = document.getElementById('ps-pen-cells'), paper = PsOnGartic.pen.paper();
      if (!c || !paper) return { xs: [], cell: 0 };
      const core = c.getBoundingClientRect(), dpr = c.width / core.width;
      const y = Math.round((paper.rect.top + paper.rect.height / 2 - core.top) * dpr) + 3;
      const row = c.getContext('2d').getImageData(0, y, c.width, 1).data;
      const xs = [];
      for (let x = 0; x < c.width; x++) if (row[x * 4 + 3] > 0 && !(xs.length && x - xs[xs.length - 1] * dpr < 2)) xs.push(x / dpr);
      return { xs: xs.map((x) => x + core.left - paper.rect.left), cell: Math.max(12, PsOnGartic.controls.size()) * paper.unit };
    });
    const gaps = (xs) => xs.slice(1).map((x, i) => x - xs[i]);
    t.eq((await grid()).xs.length, 0, 'the pen: no grid');
    await g.ps(() => PsOnGartic.settings.set('brush', 'pixel'));
    await g.page.waitForTimeout(400);
    let r = await grid();
    t.ok(r.xs.length > 20 && gaps(r.xs).every((d) => Math.abs(d - r.cell) < 1.2), '8-bit at 12: lines every ' + r.cell.toFixed(1) + ' px (' + r.xs.length + ' of them)');
    t.ok(Math.abs(r.xs[0]) < 1.2, 'from the paper\'s edge, as its pixels: ' + r.xs[0]);
    await g.ps(() => PsOnGartic.controls.setSize(36));
    await g.page.waitForTimeout(500);
    r = await grid();
    t.ok(r.xs.length > 5 && gaps(r.xs).every((d) => Math.abs(d - r.cell) < 1.2), 'at 36: every ' + r.cell.toFixed(1) + ' px');
    await g.ps(() => PsOnGartic.controls.tool('ers'));
    await g.page.waitForTimeout(400);
    t.eq((await grid()).xs.length, 0, 'not with the eraser');
    await g.ps(() => { PsOnGartic.controls.tool('pen'); PsOnGartic.settings.set('brush', 'marker'); });
    await g.page.waitForTimeout(400);
    t.eq((await grid()).xs.length, 0, 'gone with another brush');
  },
};
