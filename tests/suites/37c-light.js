// features/light-math.js and features/light.js: shade, highlights and shadows on the ground worked out
// from the drawing, kept on the Light layer on top until it goes

const { open } = require('../lib');

const settings = (more) => ({ 'ps-on-gartic:settings': JSON.stringify({ ends: 'off', smoothing: 'off', penPressure: false, ...more }) });

// a house on the grass under the sky, as Gartic pieces
const HOUSE = [
  [8, 0, ['#8FD3FF', 10], 0, 0, 1516, 600, 0],
  [8, 0, ['#5DBB63', 10], 0, 600, 1516, 248, 0],
  [8, 0, ['#E8553A', 10], 600, 350, 300, 250, 0],
  [8, 0, ['#FFD23F', 10], 690, 420, 60, 60, 0],
  [4, 0, ['#000000', 6, 10], 600, 350, 900, 600],
  [4, 0, ['#000000', 4, 10], 690, 420, 750, 480],
];

// a red house on white, no outline, its bottom not level (as drawn by hand): 600, 595, 590
const STEPPED = [
  [8, 0, ['#E8102A', 10], 500, 300, 100, 300, 0],
  [8, 0, ['#E8102A', 10], 600, 300, 100, 295, 0],
  [8, 0, ['#E8102A', 10], 700, 300, 100, 290, 0],
  [8, 0, ['#E8102A', 10], 560, 220, 180, 80, 0],
];

// the pieces drawn as Gartic draws them on white paper, read by light-math: window.__px, window.__scene
const sceneOf = (g, pieces) => g.ps((list) => {
  const c = document.createElement('canvas');
  c.width = 1516; c.height = 848;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#fff';
  x.fillRect(0, 0, 1516, 848);
  PsOnGartic.render.draw(x, list);
  window.__px = x.getImageData(0, 0, 1516, 848).data;
  const L = PsOnGartic.lightMath;
  window.__scene = L.run(L.sceneSteps(window.__px));
  return { zones: window.__scene.zones.length, objects: window.__scene.objects.length };
}, pieces);
const zoneAt = (g, x, y) => g.ps(([px, py]) => { const s = window.__scene, z = s.zone[py * 1516 + px]; return z < 0 ? null : s.zones[z]; }, [x, y]);
const objAt = (g, x, y) => g.ps(([px, py]) => window.__scene.obj[py * 1516 + px], [x, y]);

// the light on window.__scene: its parts summed up (pixels, mean x), its pieces in window.__pieces
const lightOf = (g, o) => g.ps((opts) => {
  const L = PsOnGartic.lightMath;
  const parts = L.shade(window.__scene, { sun: [100, 150], hour: 'day', soft: false, cast: true, ...opts });
  window.__parts = parts;
  window.__pieces = L.pieces(parts);
  return {
    pieces: window.__pieces.length,
    parts: parts.map((p) => {
      let n = 0, sx = 0, left = 0, right = 0;
      if (p.mask) {
        for (let i = 0; i < p.mask.length; i++) {
          if (!p.mask[i]) continue;
          const x = i % 1516, y = (i - x) / 1516;
          n++; sx += x;
          if (y >= 350 && y <= 600 && x >= 600 && x <= 900) { if (x < 750) left++; else if (x > 750) right++; }
        }
      } else n = p.rect[2] * p.rect[3];
      return { kind: p.kind, look: p.look, n, x: n && p.mask ? Math.round(sx / n) : null, left, right };
    }),
  };
}, o);
const sum = (l, kind, f = 'n') => l.parts.filter((p) => p.kind === kind).reduce((a, p) => a + p[f], 0);
// Gartic's bucket: a colour, a whole opacity, rects on the paper each touching the one its fifth number points at
const badPieces = (g) => g.ps(() => {
  const touch = (a, b) => (a[1] + a[3] === b[1] || b[1] + b[3] === a[1]) ? a[0] < b[0] + b[2] && b[0] < a[0] + a[2]
    : (a[0] + a[2] === b[0] || b[0] + b[2] === a[0]) ? a[1] < b[1] + b[3] && b[1] < a[1] + a[3] : false;
  const bad = [];
  for (const p of window.__pieces) {
    const ok = p[0] === 8 && /^#[0-9a-f]{6}$/i.test(p[2][0]) && Number.isInteger(p[2][1]) && p[2][1] >= 1 && p[2][1] <= 10 && p.length > 3 && (p.length - 3) % 5 === 0;
    if (!ok) { bad.push(JSON.stringify(p.slice(0, 8))); continue; }
    const rects = [];
    for (let i = 3; i < p.length; i += 5) rects.push(p.slice(i, i + 5));
    rects.forEach((r, i) => {
      const [x, y, w, h, ref] = r;
      if (![x, y, w, h, ref].every(Number.isInteger) || x < 0 || y < 0 || w < 1 || h < 1 || x + w > 1516 || y + h > 848 || ref % 5 || ref / 5 > i
        || (i > 0 && !touch(rects[ref / 5], r))) bad.push(p[2][0] + ' rect ' + i + ': ' + r.join(','));
    });
  }
  return bad.slice(0, 3);
});

// the mock isn't React: Gartic's canvas props (data, setData, emit), so pieces go out on the socket
const fakeReact = () => {
  const props = {
    data: [],
    setData(fn) { props.data = fn(props.data); },
    emit(d, v) { const ws = new EventTarget(); Object.setPrototypeOf(ws, WebSocket.prototype); Object.defineProperty(ws, 'readyState', { value: 1 }); ws.send('42[2,7,' + JSON.stringify({ t: 0, d, v }) + ']'); },
  };
  document.querySelector('.drawingContainer canvas').__reactFiber$test = { memoizedProps: props, return: null };
  window.__props = props;
};
// the mock has no Done button: one
const doneButton = (g) => g.ps(() => {
  const b = document.createElement('div');
  b.className = 'bottom';
  b.innerHTML = '<div class="content-button"><button>Done</button></div>';
  document.querySelector('.draw').append(b);
});
const newLayer = async (g) => {
  await g.page.click('.layers-section h2 .btn');
  await g.page.waitForTimeout(200);
  return g.ps(() => PsOnGartic.settings.get('layer'));
};
// pieces kept on the waiting layer picked, as the brushes keep theirs
const keep = (g, pieces) => g.ps((list) => new Promise((res) => PsOnGartic.pen.action(async () => { const n = PsOnGartic.pen.keep(JSON.parse(JSON.stringify(list))); res(n); return n; })), pieces);
const sentFills = (g) => g.ps(() => __sent.filter(([, d]) => d.startsWith('42[2,7,{"t":0,"d":1,"v":[8,')).map(([, d]) => JSON.parse(d.slice(2))[2].v));
const paperBox = (g) => g.ps(() => { const r = document.querySelector('.draw .core').getBoundingClientRect(); return { x: r.left, y: r.top }; });
async function line(g, from, to, steps = 14) {
  const p = await paperBox(g);
  await g.page.mouse.move(p.x + from[0], p.y + from[1]);
  await g.page.mouse.down();
  for (let i = 1; i <= steps; i++) await g.page.mouse.move(p.x + from[0] + (to[0] - from[0]) * i / steps, p.y + from[1] + (to[1] - from[1]) * i / steps);
  await g.page.mouse.up();
  await g.page.waitForTimeout(900);
}
const stackIds = (g) => g.ps(() => PsOnGartic.layers.stack().map((l) => l.id));
const inked = (g, id) => g.ps((cid) => {
  const c = document.getElementById(cid);
  if (!c) return 0;
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++;
  return n;
}, id);
const box = (g) => g.ps(() => { const b = PsOnGartic.gartic.canvas().getBoundingClientRect(); return { l: b.left, t: b.top, u: b.height / 848 }; });
const near = (a, b, d = 3) => !!a && Math.abs(a[0] - b[0]) <= d && Math.abs(a[1] - b[1]) <= d;
// the house's shadow on the grass (the day's shadow colour at op 3) left and right of the wall's middle, in px
const castSide = (g) => g.ps(() => {
  let left = 0, right = 0;
  for (const p of PsOnGartic.layers.piecesOf('light')) {
    if (p[2][0] !== '#2E2A6B' || p[2][1] !== 3) continue;
    for (let i = 3; i < p.length; i += 5) {
      const [x, y, w, h] = p.slice(i, i + 4);
      if (y < 600) continue;
      for (let k = x; k < x + w; k++) { if (k < 750) left += h; else if (k > 750) right += h; }
    }
  }
  return { left, right };
});
const lit = (g) => g.page.waitForFunction(() => PsOnGartic.layers.pieces('light') > 0, null, { timeout: 4000 }).catch(() => {});
// a house on a waiting layer, and the Light picked
// Gartic's tools box in its Animation games, as in 32b-gartic-look.js: no bucket, notes instead
const animation = () => {
  const box = document.querySelector('.draw .tools > div');
  for (const c of ['rec', 'ell', 'fil']) { const b = box.querySelector('.tool.' + c); if (b) b.remove(); }
  const note = document.createElement('button');
  note.className = 'jsx-t1 tool note';
  box.querySelector('.tool.undo').before(note);
};
const optRects = (g) => g.page.locator('.opts[role="toolbar"] > *').evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().width > 0)
  .map((e) => { const r = e.getBoundingClientRect(); return [e.className, Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; }));
async function houseLit(g) {
  await newLayer(g);
  await keep(g, HOUSE);
  await g.ps(() => PsOnGartic.pen.setMode('light'));
  await lit(g);
}

module.exports = {
  'light: sky and grass are background, the house one object with its lines': async (t) => {
    const g = t.page(await open());
    const n = await sceneOf(g, HOUSE);
    t.eq(n.objects, 1, 'one object');
    const sky = await zoneAt(g, 100, 100), grass = await zoneAt(g, 100, 800);
    t.eq(sky && [sky.bg, sky.sky, sky.ground], [true, true, false], 'the sky');
    t.eq(grass && [grass.bg, grass.ground], [true, true], 'the grass');
    const wall = await objAt(g, 750, 450);
    t.ok(wall >= 0, 'the wall is an object');
    t.eq([await objAt(g, 600, 450), await objAt(g, 720, 450), await objAt(g, 690, 450)], [wall, wall, wall], 'its outline, its window and the window\'s outline with it');
    t.eq(await objAt(g, 100, 100), -1, 'not the sky');
    const base = await g.ps(() => window.__scene.objects[0].base);
    t.ok(base >= 600 && base <= 606, 'standing on the grass: ' + base);
  },

  'light: a subject cut by the bottom edge is an object, the white round a line drawing is background': async (t) => {
    const g = t.page(await open());
    await sceneOf(g, [
      [5, 0, ['#000000', 6, 10], 300, 224, 700, 624],
      [7, 0, ['#F4A261', 10], 1000, 600, 1400, 1100],
    ]);
    const white = await zoneAt(g, 20, 20);
    t.ok(white && white.bg, 'the paper round them');
    t.ok((await objAt(g, 500, 424)) >= 0, 'inside the circle');
    t.ok((await objAt(g, 1200, 800)) >= 0, 'the bust cut by the bottom');
    t.ok((await objAt(g, 500, 424)) !== (await objAt(g, 1200, 800)), 'two of them');
    t.eq(await objAt(g, 20, 20), -1, 'the paper is none');
  },

  'light: an empty paper is one background zone and no objects': async (t) => {
    const g = t.page(await open());
    t.eq(await sceneOf(g, []), { zones: 1, objects: 0 }, 'one zone, nothing on it');
    t.ok((await zoneAt(g, 758, 424)).bg, 'background');
  },

  'light: valid buckets at every hour, sharp and soft': async (t) => {
    const g = t.page(await open());
    await sceneOf(g, HOUSE);
    for (const hour of ['day', 'sunset', 'night', 'fog']) {
      for (const soft of [false, true]) {
        const l = await lightOf(g, { hour, soft });
        t.ok(l.pieces > 0, hour + (soft ? ' soft' : '') + ': some pieces');
        t.eq(await badPieces(g), [], hour + (soft ? ' soft' : '') + ': as Gartic wants them');
      }
    }
  },

  'light: a flat figure stays flat: nothing painted inside it, whatever the sun': async (t) => {
    const g = t.page(await open());
    await sceneOf(g, STEPPED);
    for (const sun of [[100, 150], [1300, 150], [758, 120]]) {
      await lightOf(g, { sun });
      const r = await g.ps(() => {
        const kinds = window.__parts.map((p) => p.kind);
        let inside = 0;
        for (const p of window.__parts) if (p.mask) for (let i = 0; i < p.mask.length; i++) if (p.mask[i] && window.__scene.obj[i] >= 0) inside++;
        return { kinds, inside };
      });
      t.eq(r, { kinds: ['cast'], inside: 0 }, 'sun at ' + sun + ': only its shadow on the ground');
    }
  },

  'light: the shadow on the ground starts right under each column\'s foot': async (t) => {
    const g = t.page(await open());
    await sceneOf(g, STEPPED);
    for (const [sun, from, to] of [[[1300, 150], 505, 770], [[200, 150], 530, 795]]) {
      await lightOf(g, { sun });
      const gaps = await g.ps(([a, b]) => {
        const { obj } = window.__scene, cast = window.__parts.find((p) => p.kind === 'cast').mask, out = [];
        for (let x = a; x <= b; x++) {
          let foot = -1;
          for (let y = 0; y < 848; y++) if (obj[y * 1516 + x] >= 0) foot = y;
          if (!cast[(foot + 1) * 1516 + x]) out.push(x + ',' + (foot + 1));
        }
        return out;
      }, [from, to]);
      t.eq(gaps.slice(0, 6), [], 'sun at ' + sun + ': no white between foot and shadow (' + gaps.length + ' columns)');
    }
  },

  'light: sun on the left, the shadow on the right, and the other way': async (t) => {
    const g = t.page(await open());
    await sceneOf(g, HOUSE);
    const a = await lightOf(g, { sun: [100, 150] });
    const ca = a.parts.find((p) => p.kind === 'cast');
    t.ok(ca && ca.n > 0 && ca.x > 750, 'its shadow on the grass to the right: ' + JSON.stringify(ca));
    const b = await lightOf(g, { sun: [1416, 150] });
    const cb = b.parts.find((p) => p.kind === 'cast');
    t.ok(cb && cb.n > 0 && cb.x < 750, 'its shadow to the left: ' + JSON.stringify(cb));
  },

  'light: sun overhead, a short shadow; low by the edge, a long one': async (t) => {
    const g = t.page(await open());
    await sceneOf(g, HOUSE);
    const high = sum(await lightOf(g, { sun: [758, 300] }), 'cast');
    const low = sum(await lightOf(g, { sun: [60, 300] }), 'cast');
    t.ok(high * 2 < low, 'overhead ' + high + ' px, by the edge ' + low + ' px');
  },

  'light: a figure cut by the bottom edge stands below the paper, and so does its shadow': async (t) => {
    const g = t.page(await open());
    // a body as an ellipse, its lower half under the edge
    await sceneOf(g, [[8, 0, ['#5DBB63', 10], 0, 0, 1516, 848, 0], [7, 0, ['#3A6EE8', 6, 10], 230, 640, 370, 880]]);
    for (const sun of [[200, 150], [1300, 300]]) t.eq(sum(await lightOf(g, { sun }), 'cast'), 0, 'sun at ' + sun + ': no shadow on the paper');
  },

  'light: no shadow on the ground with the sun below the base': async (t) => {
    const g = t.page(await open());
    await sceneOf(g, HOUSE);
    t.eq(sum(await lightOf(g, { sun: [100, 800] }), 'cast'), 0, 'none');
    t.eq(sum(await lightOf(g, { sun: [100, 150], cast: false }), 'cast'), 0, 'nor with the option off');
  },

  'light: the hours': async (t) => {
    const g = t.page(await open());
    await sceneOf(g, HOUSE);
    const looks = (l, kind) => l.parts.filter((p) => p.kind === kind && p.n > 0).map((p) => p.look);
    const day = await lightOf(g, { hour: 'day' });
    t.eq(looks(day, 'veil'), [], 'day: no veil');
    t.eq(looks(day, 'cast'), [['#2E2A6B', 3]], 'day: its shadow');
    const sunset = await lightOf(g, { hour: 'sunset' });
    t.eq([looks(sunset, 'veil'), looks(sunset, 'sky')], [[['#FF6A3D', 3]], [['#FF8A3D', 4]]], 'sunset: the orange veil and the sky');
    const night = await lightOf(g, { hour: 'night' });
    t.eq([looks(night, 'veil'), looks(night, 'lamp'), looks(night, 'halo')], [[['#0C1445', 6]], [['#FFD23F', 10]], [['#FFD75E', 2], ['#FFD75E', 2]]], 'night: dark veil, the window lit, two halos');
    const fog = await lightOf(g, { hour: 'fog' });
    t.eq(looks(fog, 'veil'), [['#EEF1F5', 3], ['#EEF1F5', 3]], 'fog: two veils');
    const soft = await lightOf(g, { hour: 'day', soft: true });
    t.eq(looks(soft, 'cast'), [['#2E2A6B', 1], ['#2E2A6B', 2], ['#2E2A6B', 1]], 'soft: a light rim, the shadow, a darker heart');
    t.ok(soft.pieces > day.pieces, 'soft costs more: ' + soft.pieces + ' > ' + day.pieces);
    // the order, from the bottom
    const order = night.parts.map((p) => p.kind).filter((k, i, a) => a.indexOf(k) === i);
    t.eq(order, ['cast', 'veil', 'halo', 'lamp'], 'night, bottom first');
  },

  'light: a line drawing on white casts its shadow, an empty paper nothing': async (t) => {
    const g = t.page(await open());
    await sceneOf(g, [[5, 0, ['#000000', 6, 10], 300, 224, 700, 624]]);
    t.ok(sum(await lightOf(g, {}), 'cast') > 500, 'the circle\'s shadow');
    await sceneOf(g, []);
    t.eq((await lightOf(g, {})).pieces, 0, 'nothing on the paper, nothing to send');
  },

  'light: a busy drawing does not hold the page': async (t) => {
    const g = t.page(await open());
    const r = await g.ps(async () => {
      let seed = 3;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const hex = () => '#' + Math.floor(rnd() * 0xffffff).toString(16).padStart(6, '0');
      const list = [];
      for (let i = 0; i < 3000; i++) { const w = 6 + Math.floor(rnd() * 14); list.push([8, 0, [hex(), 10], Math.floor(rnd() * 1490), Math.floor(rnd() * 820), w, w, 0]); }
      for (let i = 0; i < 200; i++) { const x = Math.floor(rnd() * 1400), y = Math.floor(rnd() * 800); list.push([1, 0, ['#000000', 4, 10], x, y, 20, 10, 30, -5, 25, 15]); }
      const c = document.createElement('canvas');
      c.width = 1516; c.height = 848;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.fillStyle = '#fff';
      x.fillRect(0, 0, 1516, 848);
      PsOnGartic.render.draw(x, list);
      const px = x.getImageData(0, 0, 1516, 848).data;
      const L = PsOnGartic.lightMath;
      let last = performance.now(), worst = 0, running = true;
      const probe = () => { const now = performance.now(); worst = Math.max(worst, now - last); last = now; if (running) setTimeout(probe, 0); };
      setTimeout(probe, 0);
      const t0 = performance.now();
      const scene = await L.runSliced(L.sceneSteps(px));
      await new Promise((res) => setTimeout(res, 0));
      const parts = await L.runSliced(L.shadeSteps(scene, { sun: [100, 150], hour: 'night', soft: true, cast: true }));
      const pieces = await L.runSliced(L.piecesSteps(parts));
      await new Promise((res) => setTimeout(res, 0));
      running = false;
      return { worst: Math.round(worst), total: Math.round(performance.now() - t0), pieces: pieces.length };
    });
    t.ok(r.worst < 150, 'longest pause ' + r.worst + ' ms');
    t.ok(r.total < 3000, 'all in ' + r.total + ' ms, ' + r.pieces + ' pieces');
  },

  'the Light layer: on top whatever you add or move, never drawn on': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    t.eq(await g.ps(() => PsOnGartic.layers.addLight()), 'light', 'made');
    t.eq((await stackIds(g)).pop(), 'light', 'on top');
    t.ok(await g.page.locator('aside.side .layer[data-layer="light"]').isVisible(), 'its row in the list');
    t.eq(await g.page.locator('aside.side .layer[data-layer="light"] .grip').count(), 0, 'no grip to drag it');
    const id = await newLayer(g);
    t.eq((await stackIds(g)).pop(), 'light', 'a new layer goes under it');
    await g.ps((i) => PsOnGartic.layers.move(i, 99), id);
    t.eq((await stackIds(g)).pop(), 'light', 'one moved to the top stays under it');
    await g.ps(() => PsOnGartic.layers.move('light', 0));
    t.eq((await stackIds(g)).pop(), 'light', 'and it does not move');
    t.eq(await g.ps(() => { PsOnGartic.layers.setPieces('light', [[8, 0, ['#2E2A6B', 4], 10, 10, 20, 1, 0]]); return PsOnGartic.layers.pieces('light'); }), 1, 'its pieces set');
    await g.ps(() => PsOnGartic.settings.set('layer', 'light'));
    await line(g, [120, 120], [520, 160]);
    t.ok((await g.ps(() => PsOnGartic.layers.piecesOf('light'))).every((p) => p[0] === 8), 'nothing drawn on it');
    t.ok((await g.ps(() => __g.data.length)) >= 1, 'the line went on Drawing');
  },

  'a light saved before a reload is not there': async (t) => {
    const g = t.page(await open({ storage: settings({ layers: [{ id: 'light', name: 'Light', shown: true, light: true }, { id: 'w1', name: 'Layer 1', shown: true }] }) }));
    t.eq(await g.ps(() => [PsOnGartic.layers.light(), PsOnGartic.layers.list().map((l) => l.id)]), [null, ['w1']], 'only the layer of yours');
    t.eq(await g.page.locator('aside.side .layer[data-layer="light"]').count(), 0, 'no row');
  },

  'held leaves the Light out, held(true) has it': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await newLayer(g);
    await keep(g, [[8, 0, ['#E8553A', 10], 600, 350, 300, 250, 0]]);
    await g.ps(() => { PsOnGartic.layers.addLight(); PsOnGartic.layers.setPieces('light', [[8, 0, ['#2E2A6B', 4], 10, 10, 20, 1, 0]]); });
    t.eq(await g.ps(() => [PsOnGartic.layers.held().length, PsOnGartic.layers.held(true).length]), [1, 2], 'the bucket and the light itself see the drawing only');
  },

  'the Light goes last at Done, then it is gone for the turn': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await g.ps(fakeReact);
    await doneButton(g);
    await newLayer(g);
    await keep(g, HOUSE);
    await g.ps(() => { PsOnGartic.layers.addLight(); PsOnGartic.layers.setPieces('light', [[8, 0, ['#2E2A6B', 4], 620, 370, 40, 40, 0]]); });
    await g.page.waitForTimeout(1500);
    const light = await g.ps(() => PsOnGartic.layers.piecesOf('light'));
    t.ok(light.length > 0, 'the Light holds something');
    await g.page.click('header.bar button:has-text("Done")');
    await g.page.waitForFunction(() => !PsOnGartic.layers.sending(), null, { timeout: 15000 }).catch(() => {});
    await g.page.waitForTimeout(500);
    const fills = await sentFills(g);
    const look = (p) => [p[2][0], p.slice(3, 7)];
    t.eq(fills.slice(-light.length).map(look), light.map(look), 'the Light last, as it was');
    t.eq(await g.ps(() => [PsOnGartic.layers.light(), PsOnGartic.layers.lightGone(), PsOnGartic.layers.addLight()]), [null, true, null], 'gone, and not again this turn');
    await g.ps(() => PsOnGartic.emit('turn'));
    t.eq(await g.ps(() => PsOnGartic.layers.addLight()), 'light', 'the next turn, yes');
  },

  'the Light tool: picking it puts the Light on top and shades what is under it': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await houseLit(g);
    t.eq(await g.ps(() => PsOnGartic.pen.mode()), 'light', 'the tool on');
    t.eq((await stackIds(g)).pop(), 'light', 'the Light on top');
    t.ok((await g.ps(() => PsOnGartic.layers.pieces('light'))) > 0, 'worked out from the house');
    t.ok((await inked(g, 'ps-light')) > 100, 'the sun on the paper');
    t.ok((await inked(g, 'ps-layer-light')) > 1000, 'the light on your screen');
  },

  'a click and a drag on the paper move the sun; the shadow changes side': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await houseLit(g);
    const b = await box(g);
    await g.page.mouse.click(b.l + 100 * b.u, b.t + 150 * b.u);
    await g.page.waitForTimeout(1500);
    t.ok(near(await g.ps(() => PsOnGartic.light.sun()), [100, 150]), 'the sun where the click was');
    let w = await castSide(g);
    t.ok(w.right > w.left, 'sun on the left, the shadow on the right: ' + JSON.stringify(w));
    await g.page.mouse.move(b.l + 100 * b.u, b.t + 150 * b.u);
    await g.page.mouse.down();
    await g.page.mouse.move(b.l + 1416 * b.u, b.t + 150 * b.u, { steps: 12 });
    await g.page.mouse.up();
    await g.page.waitForTimeout(1500);
    t.ok(near(await g.ps(() => PsOnGartic.light.sun()), [1416, 150]), 'dragged');
    w = await castSide(g);
    t.ok(w.left > w.right, 'and the shadow on the left: ' + JSON.stringify(w));
    t.eq(await g.ps(() => PsOnGartic.settings.get('lightSun')), [1416, 150], 'remembered');
  },

  'the light follows the drawing until it goes': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await houseLit(g);
    const before = JSON.stringify(await g.ps(() => PsOnGartic.layers.piecesOf('light')));
    await keep(g, [[8, 0, ['#3A6EE8', 10], 200, 640, 100, 100, 0], [4, 0, ['#000000', 6, 10], 200, 640, 300, 740]]);
    await g.page.waitForFunction((b) => JSON.stringify(PsOnGartic.layers.piecesOf('light')) !== b, before, { timeout: 3000 }).catch(() => {});
    t.ok(JSON.stringify(await g.ps(() => PsOnGartic.layers.piecesOf('light'))) !== before, 'worked out again');
  },

  'Done right after a stroke sends the light of that stroke': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await g.ps(fakeReact);
    await doneButton(g);
    await houseLit(g);
    await keep(g, [[8, 0, ['#3A6EE8', 10], 200, 640, 100, 100, 0], [4, 0, ['#000000', 6, 10], 200, 640, 300, 740]]);
    await g.page.click('header.bar button:has-text("Done")');
    await g.page.waitForFunction(() => !PsOnGartic.layers.sending(), null, { timeout: 15000 }).catch(() => {});
    await g.page.waitForTimeout(500);
    const fills = await sentFills(g);
    const from = fills.findIndex((p) => p[2][0] === '#3A6EE8');
    const shade = fills.slice(from + 1).some((p) => p[2][0] === '#2E2A6B' && p[2][1] === 3 && p.slice(3).some((v, i, a) => i % 5 === 0 && v >= 200 && v < 560 && a[i + 1] >= 740));
    t.ok(from >= 0 && shade, 'the new square\'s shadow in what went');
  },

  'next turn: no Light, but hour, shadows, ground and sun kept': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await houseLit(g);
    await g.ps(() => { const s = PsOnGartic.settings; s.set('lightHour', 'night'); s.set('lightSoft', true); s.set('lightCast', false); PsOnGartic.light.moveSun([900, 100]); });
    await g.ps(() => PsOnGartic.emit('turn'));
    await g.page.waitForTimeout(300);
    const kept = () => g.ps(() => ['lightHour', 'lightSoft', 'lightCast', 'lightSun'].map((k) => PsOnGartic.settings.get(k)));
    t.eq(await g.ps(() => [PsOnGartic.layers.light(), PsOnGartic.pen.mode()]), [null, 'draw'], 'no Light, back to drawing');
    t.eq(await kept(), ['night', true, false, [900, 100]], 'its options kept');
    await g.ps(() => PsOnGartic.pen.setMode('light'));
    t.ok(!!(await g.ps(() => PsOnGartic.layers.light())), 'picked again: the Light back');
  },

  'a hidden Light is not worked out and does not go': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await g.ps(fakeReact);
    await doneButton(g);
    await houseLit(g);
    await g.ps(() => PsOnGartic.layers.toggle('light'));
    const before = JSON.stringify(await g.ps(() => PsOnGartic.layers.piecesOf('light')));
    await keep(g, [[8, 0, ['#3A6EE8', 10], 200, 300, 100, 100, 0]]);
    await g.page.waitForTimeout(1500);
    t.eq(JSON.stringify(await g.ps(() => PsOnGartic.layers.piecesOf('light'))), before, 'not worked out while hidden');
    await g.page.click('header.bar button:has-text("Done")');
    await g.page.waitForFunction(() => !PsOnGartic.layers.sending(), null, { timeout: 15000 }).catch(() => {});
    await g.page.waitForTimeout(500);
    t.ok(!(await sentFills(g)).some((p) => ['#2E2A6B', '#FFF4C8'].includes(p[2][0])), 'none of it sent');
  },

  'Escape: back to drawing, the sun out of sight, the light stays': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await houseLit(g);
    await g.page.keyboard.press('Escape');
    await g.page.waitForTimeout(300);
    t.eq(await g.ps(() => PsOnGartic.pen.mode()), 'draw', 'drawing');
    t.eq(await inked(g, 'ps-light'), 0, 'no sun');
    t.ok((await g.ps(() => PsOnGartic.layers.pieces('light'))) > 0, 'the light still there');
  },

  'a saved sun that is not a point goes back to the default': async (t) => {
    const a = t.page(await open({ storage: settings({ lightSun: 'x' }) }));
    t.eq(await a.ps(() => PsOnGartic.light.sun()), [380, 170], 'not a list');
    const b = t.page(await open({ storage: settings({ lightSun: [1, 'a'] }) }));
    t.eq(await b.ps(() => PsOnGartic.light.sun()), [380, 170], 'not a point');
  },

  'Light in both looks, with its options': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    t.eq(await g.page.locator('nav.tools button[aria-label="Light"]').getAttribute('title'), 'Light (G)', 'in the column, with its key');
    await g.page.mouse.click(5, 5);
    await g.page.keyboard.press('g');
    await g.page.waitForTimeout(300);
    t.eq(await g.ps(() => PsOnGartic.pen.mode()), 'light', 'G picks it');
    const bar = await g.page.locator('.opts[role="toolbar"]').innerText();
    t.ok(['Time', 'Shadows', 'On the ground'].every((w) => bar.includes(w)) && /\d+ pieces/.test(bar), 'its options: ' + bar.replace(/\s+/g, ' '));
    await g.page.click('.opts[role="toolbar"] button:has-text("Remove")');
    await g.page.waitForTimeout(200);
    t.eq(await g.ps(() => [PsOnGartic.layers.light(), PsOnGartic.pen.mode()]), [null, 'draw'], 'Remove: no Light, back to drawing');

    const k = t.page(await open({ storage: settings({ look: 'gartic' }) }));
    await k.page.click('.gk-view .gk-tool[aria-label="More tools"]');
    await k.page.click('.gk-pop .gk-tool[aria-label="Light"]');
    await k.page.waitForTimeout(400);
    t.ok(await k.page.locator('.gk-pop').isVisible(), 'Gartic look: in the window of the view box\'s +');
    const pop = await k.page.locator('.gk-pop').innerText();
    t.ok(['Time', 'Shadows', 'On the ground'].every((w) => pop.includes(w)), 'the same options: ' + pop.replace(/\s+/g, ' '));
    t.ok(await k.page.locator('.gk-pop .gk-tool.on[aria-label="Light"]').count() === 1, 'lit');
    t.eq(await k.page.locator('.gk-view .gk-tool[aria-label="More tools"]').getAttribute('data-icon'), 'light', 'the + shows it');
  },

  'the options bar keeps still while the light changes': async (t) => {
    for (const [width, height] of [[1920, 955], [1440, 800]]) {
      const g = t.page(await open({ storage: settings(), width, height }));
      await houseLit(g);
      await g.page.waitForTimeout(500);
      const before = await optRects(g);
      const cost = await g.page.locator('.opts .light-cost').innerText();
      await g.ps(() => PsOnGartic.settings.set('lightHour', 'night'));
      await g.page.waitForTimeout(1200);
      await g.ps(() => PsOnGartic.settings.set('lightSoft', true));
      await g.page.waitForTimeout(1200);
      t.ok((await g.page.locator('.opts .light-cost').innerText()) !== cost, width + ': the cost changed');
      t.eq(await optRects(g), before, width + ' x ' + height + ': nothing moved');
    }
  },

  'an Animation game has no Light; in Classic it does nothing and says why': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await g.page.evaluate((f) => new Function('return (' + f + ')()')(), animation.toString());
    await g.page.waitForTimeout(600);
    t.eq(await g.page.locator('nav.tools button[aria-label="Light"]').isVisible(), false, 'Studio: out of sight');
    const k = t.page(await open({ storage: settings({ look: 'gartic' }) }));
    await k.page.evaluate((f) => new Function('return (' + f + ')()')(), animation.toString());
    await k.page.waitForTimeout(600);
    await k.page.click('.gk-view .gk-tool[aria-label="More tools"]');
    t.eq(await k.page.locator('.gk-pop .gk-tool[aria-label="Light"]').isDisabled(), true, 'Gartic look: off');

    const c = t.page(await open({ storage: settings({ mode: 'classic' }) }));
    await c.ps(() => PsOnGartic.pen.setMode('light'));
    await c.page.waitForTimeout(300);
    t.eq(await c.ps(() => [PsOnGartic.layers.light(), PsOnGartic.light.state()]), [null, 'classic'], 'Classic: no Light');
    if (await c.page.locator('.opts .opt-hint').isVisible()) t.eq(await c.page.locator('.opts .opt-hint').innerText(), await c.ps(() => PsOnGartic.t('light.classic')), 'and the bar says why');
  },

  'the Light\'s window in the Gartic look and its row in the layers: nothing on top of anything': async (t) => {
    const k = t.page(await open({ width: 1440, height: 800, storage: settings({ look: 'gartic', language: 'pt' }) }));
    await k.page.click('.gk-view .gk-tool[aria-label="Mais ferramentas"]');
    await k.page.click('.gk-pop .gk-tool[aria-label="Luz"]');
    await k.page.waitForTimeout(500);
    const pop = await k.ps(() => {
      const sr = document.querySelector('ps-on-gartic').shadowRoot;
      const box = sr.querySelector('.gk-pop').getBoundingClientRect();
      const parts = [...sr.querySelectorAll('.gk-pop .opts .opt-group:not(.hidden) .opt > *, .gk-pop .opts .opt-hint')].filter((e) => e.getBoundingClientRect().width && getComputedStyle(e).display !== 'none');
      const hits = [];
      for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
        const a = parts[i].getBoundingClientRect(), b = parts[j].getBoundingClientRect();
        if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) hits.push(parts[i].textContent.trim().slice(0, 20) + ' / ' + parts[j].textContent.trim().slice(0, 20));
      }
      const out = parts.filter((e) => { const r = e.getBoundingClientRect(); return r.right > box.right + 1 || r.left < box.left - 1; }).map((e) => e.textContent.trim().slice(0, 20));
      return { hits, out };
    });
    t.eq(pop, { hits: [], out: [] }, 'the window: nothing covers anything, nothing sticks out');

    const g = t.page(await open({ storage: settings() }));
    await houseLit(g);
    const dy = await g.ps(() => {
      const b = document.querySelector('ps-on-gartic').shadowRoot.querySelector('.layer.light-layer .name b');
      const r = document.createRange();
      r.selectNodeContents(b.lastChild);
      return Math.abs(b.querySelector('svg').getBoundingClientRect().top - r.getBoundingClientRect().top);
    });
    t.ok(dy < 8, 'the layer row: the sun on the line of its name (' + Math.round(dy) + 'px apart)');
  },

  'with the Light gone or taken away, the paper in Light mode takes no lines': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await g.ps(fakeReact);
    await doneButton(g);
    await houseLit(g);
    await g.ps(() => PsOnGartic.layers.send('light'));
    await g.page.waitForFunction(() => !PsOnGartic.layers.sending(), null, { timeout: 15000 }).catch(() => {});
    t.eq(await g.ps(() => [PsOnGartic.pen.mode(), PsOnGartic.light.state()]), ['light', 'gone'], 'sent by its arrow, the tool still on');
    const before = await g.ps(() => __g.data.length);
    const b = await box(g);
    await g.page.mouse.move(b.l + 200 * b.u, b.t + 200 * b.u);
    await g.page.mouse.down();
    await g.page.mouse.move(b.l + 500 * b.u, b.t + 260 * b.u, { steps: 10 });
    await g.page.mouse.up();
    await g.page.waitForTimeout(800);
    t.eq(await g.ps(() => __g.data.length), before, 'a drag drew nothing in Gartic');

    const h = t.page(await open({ storage: settings() }));
    await houseLit(h);
    await h.page.click('.layer.light-layer button[aria-label="Delete the layer"]');
    await h.page.waitForTimeout(300);
    t.eq(await h.ps(() => [PsOnGartic.layers.light(), PsOnGartic.pen.mode()]), [null, 'draw'], 'its row\'s bin: no Light, back to drawing');
  },

  'an Animation game: G does not pick the Light': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await g.page.evaluate((f) => new Function('return (' + f + ')()')(), animation.toString());
    await g.page.waitForTimeout(600);
    await g.page.mouse.click(5, 5);
    await g.page.keyboard.press('g');
    await g.page.waitForTimeout(300);
    t.eq(await g.ps(() => PsOnGartic.pen.mode()), 'draw', 'still drawing');
  },

  'Done while the pen\'s lines are still going: the light is worked out after them': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await g.ps(fakeReact);
    await doneButton(g);
    await newLayer(g);
    await g.ps(() => PsOnGartic.pen.setMode('light'));
    await g.page.waitForTimeout(400);
    await g.page.keyboard.press('Escape');
    // a line still on its way: it lands on Gartic's paper 700 ms after Done is pressed
    await g.ps(() => PsOnGartic.pen.action(async () => {
      await new Promise((r) => setTimeout(r, 700));
      const c = PsOnGartic.gartic.canvas(), x = c.getContext('2d'), k = c.width / 1516;
      x.fillStyle = '#3A6EE8';
      x.fillRect(500 * k, 300 * k, 400 * k, 300 * k);
      window.__props.data.push([8, 99, ['#3A6EE8', 10], 500, 300, 400, 300, 0]);
      return 0;
    }));
    t.ok(await g.ps(() => PsOnGartic.pen.busy()), 'the pen busy');
    await g.page.click('header.bar button:has-text("Done")');
    await g.page.waitForFunction(() => PsOnGartic.layers.lightGone() && !PsOnGartic.layers.sending() && !PsOnGartic.pen.busy(), null, { timeout: 20000 }).catch(() => {});
    await g.page.waitForTimeout(500);
    const fills = await sentFills(g);
    // worked out before the square landed, the paper was empty: no shadow at all
    t.ok(fills.some((p) => p[2][0] === '#2E2A6B'), 'the square\'s shadow in what went (' + fills.length + ' fills)');
  },

  'the layers list is not built again on every change in the page': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await houseLit(g);
    await g.page.keyboard.press('Escape');
    await g.page.waitForTimeout(400);
    await g.ps(() => { document.querySelector('ps-on-gartic').shadowRoot.querySelector('.layer.light-layer').__mark = 1; });
    await g.ps(() => { for (let i = 0; i < 5; i++) document.body.append(document.createElement('div')); });
    await g.page.waitForTimeout(600);
    t.ok(await g.ps(() => document.querySelector('ps-on-gartic').shadowRoot.querySelector('.layer.light-layer').__mark === 1), 'the same row');
  },

  'at night a lit window glows; faces, sand and wheat do not': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    const SKIN = ['#FFDBAC', '#F1C27D', '#E0AC69', '#FFCBA4', '#FFE0BD', '#F5DEB3', '#F4A261', '#EDC9AF'];
    await sceneOf(g, [
      ...SKIN.map((c, i) => [8, 0, [c, 10], 60 + i * 150, 100, 110, 110, 0]),
      ...SKIN.map((c, i) => [4, 0, ['#000000', 4, 10], 60 + i * 150, 100, 170 + i * 150, 210]),
      [8, 0, ['#E8553A', 10], 600, 400, 300, 250, 0],
      [8, 0, ['#FFD23F', 10], 690, 470, 60, 60, 0],
      [4, 0, ['#000000', 6, 10], 600, 400, 900, 650],
      [4, 0, ['#000000', 4, 10], 690, 470, 750, 530],
    ]);
    const lamps = await g.ps(() => {
      const L = PsOnGartic.lightMath;
      return L.shade(window.__scene, { sun: [380, 170], hour: 'night' }).filter((p) => p.kind === 'lamp').map((p) => p.look[0]);
    });
    t.eq(lamps, ['#FFD23F'], 'only the window');
  },
};
