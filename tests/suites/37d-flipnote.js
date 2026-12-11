// Flip note: frames to buckets, holds, the card, the whole sequence and its timing

const { open } = require('../lib');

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

const pen = (pts, colour = '#000000', size = 12) => {
  const p = [1, 0, [colour, size, 10], ...pts[0]];
  for (let i = 1; i < pts.length; i++) p.push(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return p;
};
const FIGURE = [
  pen([[700, 300], [701, 302]], '#000000', 36),
  pen([[700, 310], [700, 470]]),
  pen([[700, 380], [640, 430]]), pen([[700, 380], [770, 350]]),
  pen([[700, 470], [650, 560]]), pen([[700, 470], [760, 560]]),
];
const disc = (x, y, r, colour = '#ff0000') => [7, 0, [colour, 4, 10], x - r, y - r, x + r, y + r];

module.exports['a frame becomes buckets: one per patch of colour, no dust, the same picture on white'] = async (t) => {
  const g = t.page(await open());
  const r = await g.ps((list) => {
    const M = PsOnGartic.flipnoteMath;
    const f = M.frame(list);
    window.__pieces = f.buckets;
    const on = (bg) => {
      const c = document.createElement('canvas'); c.width = 1516; c.height = 848;
      const x = c.getContext('2d');
      if (bg) { x.fillStyle = '#fff'; x.fillRect(0, 0, 1516, 848); }
      PsOnGartic.render.draw(x, list);
      return x.getImageData(0, 0, 1516, 848).data;
    };
    const white = on(true), alpha = on(false);
    const wrong = [];
    let seed = 7;
    const rnd = (n) => { seed = (seed * 16807) % 2147483647; return seed % n; };
    const is = (i, rgb) => f.px[i] === rgb[0] && f.px[i + 1] === rgb[1] && f.px[i + 2] === rgb[2];
    for (let k = 0; k < 2000; k++) {
      const i = rnd(1516 * 848) * 4, a = alpha[i + 3];
      const ok = a === 255 ? is(i, [white[i], white[i + 1], white[i + 2]])
        : a === 0 ? is(i, [255, 255, 255])
        : is(i, [0, 0, 0]) || is(i, [255, 0, 0]) || is(i, [255, 255, 255]);
      if (!ok) wrong.push([i / 4 % 1516, Math.floor(i / 4 / 1516), a, ...f.px.slice(i, i + 3)]);
    }
    return { buckets: f.buckets.length, colours: f.buckets.map((b) => b[2][0]).sort(), wrong: wrong.slice(0, 3) };
  }, [...FIGURE, disc(1100, 300, 70)]);
  t.eq(r.buckets, 2, 'the figure and the disc');
  t.eq(r.colours, ['#000000', '#ff0000'], 'in their colours');
  t.eq(await badPieces(g), [], 'buckets Gartic takes');
  t.eq(r.wrong, [], 'the same picture: exact where the drawing is solid, white where it is not, its colours on the edges');
};

module.exports['the holds take the units asked, are invisible, and stay within 1000 points'] = async (t) => {
  const g = t.page(await open());
  const r = await g.ps((list) => {
    const M = PsOnGartic.flipnoteMath;
    const f = M.frame(list);
    const holds = M.holds(f.px, 2700);
    const c = document.createElement('canvas'); c.width = 1516; c.height = 848;
    const x = c.getContext('2d');
    x.putImageData(new ImageData(new Uint8ClampedArray(f.px), 1516, 848), 0, 0);
    PsOnGartic.render.draw(x, holds);
    const after = x.getImageData(0, 0, 1516, 848).data;
    let changed = 0;
    for (let i = 0; i < after.length; i++) if (after[i] !== f.px[i]) changed++;
    return {
      units: holds.reduce((n, p) => n + PsOnGartic.render.units(p), 0),
      shapes: holds.filter((p) => !(p[0] === 1 && p[2][1] === 4 && p[2][2] === 10 && (p.length - 3) / 2 <= 1000 && (p.length - 3) % 2 === 0)).length,
      changed,
    };
  }, FIGURE);
  t.eq(r.units, 2700, 'the units asked');
  t.eq(r.shapes, 0, 'pen lines, size 4, opacity 10, at most 1000 points');
  t.eq(r.changed, 0, 'not a pixel changed');
};

module.exports['the card: the white sheet, the words, at most 5 pieces'] = async (t) => {
  const g = t.page(await open());
  const r = await g.ps(() => {
    const M = PsOnGartic.flipnoteMath;
    const card = M.card();
    window.__pieces = card.slice(1);
    return { first: card[0], page: M.page(), n: card.length, colours: [...new Set(card.slice(1).map((p) => p[2][0]))], text: M.CARD_TEXT };
  });
  t.eq(r.first, r.page, 'the white sheet first');
  t.eq(r.page, [6, 0, ['#ffffff', 4, 10], -4, -4, 1520, 852], 'the sheet over the whole paper');
  t.ok(r.n >= 2 && r.n <= 5, 'at most 5 pieces, got ' + r.n);
  t.eq(r.colours, ['#000000'], 'black words');
  t.eq(r.text, 'Play it at 0.1 speed', 'the words');
  t.eq(await badPieces(g), [], 'buckets Gartic takes');
};

module.exports['build: every frame the same length, the sheet and buckets a tenth of it at most, timing worked out'] = async (t) => {
  const g = t.page(await open());
  const r = await g.ps(([d1, d2, d3, d4]) => {
    const M = PsOnGartic.flipnoteMath, units = PsOnGartic.render.units;
    const frames = [M.frame([]), M.frame([d1]), M.frame([d2, d3, d4])];
    const b = M.build(frames);
    const sheet = JSON.stringify(M.page());
    const lengths = [];
    b.pieces.forEach((p) => { if (JSON.stringify(p) === sheet) lengths.push(0); lengths[lengths.length - 1] += units(p); });
    const card = M.card().reduce((n, p) => n + units(p), 0);
    const later = M.build(frames, { before: 2000 });
    const none = M.build([M.frame([]), M.frame([]), M.frame([])]);
    return { buckets: frames.map((f) => f.buckets.length), lengths, card, frameUnits: b.frameUnits, total: b.total, frameS: b.frameS, empty: b.empty,
      laterS: later.frameS, laterTotal: later.total, none: [none.empty, none.pieces.length] };
  }, [disc(300, 300, 60, '#000000'), disc(300, 300, 60, '#000000'), disc(700, 300, 60, '#0050cd'), disc(1100, 600, 60, '#ffc126')]);
  t.eq(r.buckets, [0, 1, 3], 'frames of 0, 1 and 3 buckets');
  t.eq(r.lengths.slice(0, 3), [r.frameUnits, r.frameUnits, r.frameUnits], 'every frame the same length');
  t.eq(r.lengths[3], r.card, 'then the card');
  t.ok(100 * (1 + 3) <= 0.1 * r.frameUnits, 'sheet and buckets a tenth at most: ' + r.frameUnits);
  t.eq(r.total, 3 * r.frameUnits + r.card, 'total');
  t.ok(Math.abs(r.frameS - 12 * r.frameUnits / r.total) < 0.01, 'each frame at 0.1: ' + r.frameS);
  t.eq(r.empty, false, 'not empty');
  t.eq(r.laterTotal, r.total + 2000, 'what comes before counts');
  t.ok(r.laterS < r.frameS, 'and makes each frame shorter');
  t.eq(r.none, [true, 0], 'all empty: nothing to send');
};

module.exports['too much to send in time: shorter frames, a busy one drawn in, never past the room'] = async (t) => {
  const g = t.page(await open());
  const r = await g.ps(() => {
    const M = PsOnGartic.flipnoteMath, units = PsOnGartic.render.units;
    const spot = { x0: 0, y0: 0, c: 0xffffff };
    const fake = (n) => ({ buckets: Array.from({ length: n }, (_, i) => [8, 0, ['#000000', 10], i, 0, 1, 1, 0]), spot });
    const lengths = (b) => {
      const sheet = JSON.stringify(M.page()), out = [];
      b.pieces.forEach((p) => { if (JSON.stringify(p) === sheet) out.push(0); out[out.length - 1] += units(p); });
      return out.slice(0, -1);
    };
    const easy = M.build(Array.from({ length: 8 }, () => fake(2)));
    const busy = M.build([...Array.from({ length: 7 }, () => fake(2)), fake(61)]);
    const tight = M.build([fake(2), fake(2)], { room: 8 });
    return { easy: [easy.pieces.length, easy.frameUnits], busy: { pieces: busy.pieces.length, buckets: busy.pieces.filter((p) => p[0] === 8).length, F: busy.frameUnits, lengths: lengths(busy) },
      tight: [tight.pieces.length, tight.pieces.filter((p) => p[0] === 1).length], room: M.SEND_MOST };
  });
  t.eq(r.easy, [51, 3000], 'within the room: as before, 51 pieces, a tenth each');
  t.ok(r.busy.pieces <= r.room, 'a busy frame among them: ' + r.busy.pieces + ' pieces, room ' + r.room);
  t.eq(r.busy.buckets - 2, 7 * 2 + 61, 'every bucket still there (the card\'s 2 aside)');
  t.ok(r.busy.lengths.slice(0, 7).every((n) => n === r.busy.F) && r.busy.F < 62000, 'the easy frames all ' + r.busy.F + ' units, shorter than 62000');
  t.eq(r.busy.lengths[7], 100 * 62, 'the busy one as long as its buckets take: they come one by one');
  t.eq(r.tight, [9, 0], 'no room even for one hold: sheets, buckets and the card only');
};

module.exports['a flip note is told from a drawing with the intro\'s single white page'] = async (t) => {
  const g = t.page(await open());
  const r = await g.ps((d) => {
    const M = PsOnGartic.flipnoteMath;
    const b = M.build([M.frame([d]), M.frame([d])]);
    const intro = [[6, 0, ['#000000', 4, 10], -4, -4, 1520, 852], [1, 0, ['#ffffff', 12, 10], 100, 100, 20, 0], [6, 0, ['#ffffff', 4, 10], -4, -4, 1520, 852]];
    const sheet = M.page(), red = [8, 0, ['#ff0000', 10], 10, 10, 50, 50, 0];
    const tight = M.build([M.frame([d]), M.frame([d])], { room: 4 });
    return [M.isFlipnote(b.pieces), M.isFlipnote(intro), M.isFlipnote([...intro, [1, 0, ['#000000', 12, 10], 5, 5, 2, 2]]),
      M.isFlipnote([sheet, red, [1, 0, ['#000000', 12, 10], 5, 5, 2, 2], sheet, red, [1, 0, ['#0000ff', 20, 10], 400, 400, 30, 10]]),
      [tight.pieces.filter((p) => p[0] === 1).length, M.isFlipnote(tight.pieces), M.isFlipnote([...tight.pieces, ...intro, [1, 0, ['#000000', 12, 10], 5, 5, 2, 2]])]];
  }, disc(300, 300, 60, '#000000'));
  t.eq(r.slice(0, 3), [true, false, false], 'a flip note yes, the intro no');
  t.eq(r[3], false, 'two white sheets in a drawing of lines and colour: no');
  t.eq(r[4], [0, true, true], 'a flip note with no room for its holds: yes, by its card, the signature after it or not');
};

// ----- the mode and its frames -----

const settings = (more) => ({ 'ps-on-gartic:settings': JSON.stringify({ ends: 'off', smoothing: 'off', penPressure: false, ...more }) });
const fakeReact = () => {
  const props = {
    data: [],
    setData(fn) { props.data = fn(props.data); },
    emit(d, v) { const ws = new EventTarget(); Object.setPrototypeOf(ws, WebSocket.prototype); Object.defineProperty(ws, 'readyState', { value: 1 }); ws.send('42[2,7,' + JSON.stringify({ t: 0, d, v }) + ']'); },
  };
  document.querySelector('.drawingContainer canvas').__reactFiber$test = { memoizedProps: props, return: null };
  window.__props = props;
};
const newLayer = async (g) => {
  await g.page.click('.layers-section h2 .btn');
  await g.page.waitForTimeout(200);
  return g.ps(() => PsOnGartic.settings.get('layer'));
};
const keep = (g, pieces) => g.ps((list) => new Promise((res) => PsOnGartic.pen.action(async () => { const n = PsOnGartic.pen.keep(JSON.parse(JSON.stringify(list))); res(n); return n; })), pieces);
const box = (g) => g.ps(() => { const b = PsOnGartic.gartic.canvas().getBoundingClientRect(); return { l: b.left, t: b.top, u: b.height / 848 }; });
// from and to in paper units
async function line(g, from, to, { steps = 14, wait = 900 } = {}) {
  const b = await box(g);
  const at = ([x, y]) => [b.l + x * b.u, b.t + y * b.u];
  await g.page.mouse.move(...at(from));
  await g.page.mouse.down();
  for (let i = 1; i <= steps; i++) await g.page.mouse.move(...at([from[0] + (to[0] - from[0]) * i / steps, from[1] + (to[1] - from[1]) * i / steps]));
  await g.page.mouse.up();
  if (wait) await g.page.waitForTimeout(wait);
}
const drawMessages = (g) => g.ps(() => __sent.filter(([, d]) => d.startsWith('42[2,7,')).length);
const animation = () => {
  const box = document.querySelector('.draw .tools > div');
  for (const c of ['rec', 'ell', 'fil']) { const b = box.querySelector('.tool.' + c); if (b) b.remove(); }
  const note = document.createElement('button');
  note.className = 'jsx-t1 tool note';
  box.querySelector('.tool.undo').before(note);
};
// the mock has no bucket: Gartic's, picked
const pickBucket = (g) => g.ps(() => {
  const tools = document.querySelector('.draw .tools');
  for (const b of tools.querySelectorAll('.tool.sel')) b.classList.remove('sel');
  const b = document.createElement('div');
  b.className = 'tool fil pick sel';
  tools.append(b);
  PsOnGartic.emit('gartic-changed');
});
const F = (g, fn, arg) => g.ps(new Function('a', 'const f = PsOnGartic.flipnote; return (' + fn + ')(f, a)'), arg);

module.exports['flip note on: what waited becomes frame 1, the Light goes, Drawing is not picked'] = async (t) => {
  const g = t.page(await open({ storage: settings() }));
  await newLayer(g);
  await keep(g, [pen([[200, 200], [400, 220]])]);
  await g.ps(() => { PsOnGartic.layers.addLight(); PsOnGartic.layers.setPieces('light', [[8, 0, ['#2E2A6B', 4], 10, 10, 20, 1, 0]]); });
  t.eq(await F(g, 'f => f.start()'), true, 'on');
  const r = await g.ps(() => ({
    frame: PsOnGartic.flipnote.framePieces(0).length, light: PsOnGartic.layers.light(), layer: PsOnGartic.settings.get('layer'),
    top: PsOnGartic.layers.stack().map((l) => l.id).pop(), waiting: PsOnGartic.layers.held().length, count: PsOnGartic.flipnote.count(),
  }));
  t.eq(r, { frame: 1, light: null, layer: 'flip', top: 'flip', waiting: 1, count: 1 }, 'the line is frame 1, the Light gone, flip picked and on top');
  await g.ps(() => PsOnGartic.settings.set('layer', 'drawing'));
  t.eq(await g.ps(() => PsOnGartic.settings.get('layer')), 'flip', 'Drawing is not picked while it is on');
};

module.exports['frames: new, copy, remove, go; each keeps its own lines and its own undo'] = async (t) => {
  const g = t.page(await open({ storage: settings() }));
  await F(g, 'f => f.start()');
  await line(g, [200, 200], [500, 220]);
  await F(g, 'f => f.add()');
  t.eq(await F(g, 'f => [f.count(), f.at(), f.framePieces(1).length]'), [2, 1, 0], 'a new empty frame, picked');
  await line(g, [200, 400], [500, 420]);
  await F(g, 'f => f.go(0)');
  await g.page.waitForTimeout(200);
  t.eq(await F(g, 'f => [f.at(), f.framePieces(0).length, f.framePieces(1).length]'), [0, 1, 1], 'one line each');
  await g.ps(() => PsOnGartic.controls.undo());
  await g.page.waitForTimeout(400);
  t.eq(await F(g, 'f => [f.framePieces(0).length, f.framePieces(1).length]'), [0, 1], 'undo takes frame 1\'s line only');
  await F(g, 'f => f.go(1)');
  await g.page.waitForTimeout(200);
  await g.ps(() => PsOnGartic.controls.undo());
  await g.page.waitForTimeout(400);
  t.eq(await F(g, 'f => [f.framePieces(0).length, f.framePieces(1).length]'), [0, 0], 'frame 2 kept its own undo');
  await g.ps(() => PsOnGartic.controls.redo());
  await g.page.waitForTimeout(400);
  await F(g, 'f => f.copy()');
  t.eq(await F(g, 'f => [f.count(), f.at(), JSON.stringify(f.framePieces(2)) === JSON.stringify(f.framePieces(1)), f.framePieces(2).length]'), [3, 2, true, 1], 'a copy of frame 2 after it');
  await F(g, 'f => f.remove()');
  t.eq(await F(g, 'f => [f.count(), f.at()]'), [2, 1], 'removed, back on frame 2');
  await F(g, 'f => { f.go(0); f.remove(); f.remove(); }');
  t.eq(await F(g, 'f => [f.count(), f.framePieces(0).length]'), [1, 0], 'the last frame is emptied, not removed');
};

module.exports['undo and redo stay on the frames: not a hidden layer, not Gartic\'s paper'] = async (t) => {
  const g = t.page(await open({ storage: settings() }));
  const id = await newLayer(g);
  await keep(g, [pen([[200, 600], [400, 620]])]);
  await g.ps((l) => { const s = PsOnGartic.settings; s.set('layers', s.get('layers').map((x) => (x.id === l ? { ...x, shown: false } : x))); s.set('layer', 'drawing'); }, id);
  await line(g, [200, 200], [500, 220]);
  t.eq(await g.ps(() => __g.data.length), 1, 'a line on Gartic\'s paper');
  await g.ps(() => PsOnGartic.controls.undo());
  await g.page.waitForTimeout(600);
  t.eq(await g.ps(() => __g.data.length), 0, 'undone there, so Gartic could redo it');
  await F(g, 'f => f.start()');
  await g.page.waitForTimeout(300);
  await g.ps(() => PsOnGartic.controls.redo());
  await g.page.waitForTimeout(600);
  t.eq(await g.ps(() => __g.data.length), 0, 'redo: nothing comes back on Gartic\'s paper');
  await g.ps(() => PsOnGartic.controls.undo());
  await g.page.waitForTimeout(500);
  t.eq(await g.ps((l) => PsOnGartic.layers.piecesOf(l).length, id), 1, 'undo in an empty frame: the hidden layer keeps its line');
};

module.exports['a line still in the pen\'s queue stays on the frame it was drawn on'] = async (t) => {
  const g = t.page(await open({ storage: settings() }));
  await F(g, 'f => { f.start(); f.add(); f.go(0); }');
  // the pen busy for a while, so the line waits behind it
  await g.ps(() => PsOnGartic.pen.action(() => new Promise((res) => setTimeout(() => res(0), 700))));
  await line(g, [200, 200], [500, 220], { wait: 0 });
  t.ok(await g.ps(() => PsOnGartic.pen.busy()), 'the line still in the queue');
  await F(g, 'f => f.next()');
  await g.page.waitForTimeout(1500);
  t.eq(await F(g, 'f => [f.at(), f.framePieces(0).length, f.framePieces(1).length]'), [1, 1, 0], 'on frame 1, where it was drawn');
};

module.exports['on and off again while the pen is busy: the waiting layers keep their lines'] = async (t) => {
  const g = t.page(await open({ storage: settings() }));
  const id = await newLayer(g);
  await keep(g, [pen([[200, 200], [400, 220]])]);
  await g.ps(() => PsOnGartic.pen.action(() => new Promise((res) => setTimeout(() => res(0), 700))));
  await F(g, 'f => { f.start(); f.stop({ ask: false }); }');
  await g.page.waitForTimeout(1200);
  t.eq(await g.ps((l) => [PsOnGartic.flipnote.on(), PsOnGartic.layers.piecesOf(l).length], id), [false, 1], 'off, the line still on its layer');
};

module.exports['the frame is worked out once the pen has been still a moment, not between quick lines'] = async (t) => {
  const g = t.page(await open({ storage: settings() }));
  await F(g, 'f => f.start()');
  await g.page.waitForTimeout(600);
  await g.ps(() => { const M = PsOnGartic.flipnoteMath, frame = M.frame; window.__frames = 0; M.frame = (...a) => { window.__frames++; return frame(...a); }; });
  for (let i = 0; i < 6; i++) await line(g, [200, 200 + i * 20], [400, 200 + i * 20], { steps: 3, wait: 150 });
  t.eq(await g.ps(() => __frames), 0, 'not while the lines come');
  await g.page.waitForTimeout(900);
  t.eq(await g.ps(() => __frames), 1, 'once, after');
  t.eq(await F(g, 'f => f.timing().pieces > 0'), true, 'and the timing has it');
};

module.exports['the eraser and the bucket work on the frame, nothing goes to Gartic'] = async (t) => {
  const g = t.page(await open({ storage: settings({ fillGaps: 'off' }) }));
  await g.ps(fakeReact);
  await F(g, 'f => f.start()');
  await line(g, [200, 200], [500, 200]);
  await keep(g, [[5, 0, ['#000000', 12, 10], 600, 300, 900, 600]]);
  await g.ps(() => PsOnGartic.controls.tool('ers'));
  await g.page.waitForTimeout(300);
  await line(g, [300, 150], [300, 250]);
  await pickBucket(g);
  await g.page.waitForTimeout(300);
  const b = await box(g);
  await g.page.mouse.click(b.l + 750 * b.u, b.t + 450 * b.u);
  await g.page.waitForTimeout(900);
  const r = await F(g, 'f => [f.framePieces(0).map((p) => p[0]), PsOnGartic.settings.get("layer")]');
  t.ok(r[0].includes(2), 'the eraser kept: ' + r[0]);
  t.ok(r[0].includes(8), 'the bucket kept: ' + r[0]);
  t.eq(r[1], 'flip', 'still on the frame');
  t.eq(await drawMessages(g), 0, 'nothing went to Gartic');
};

module.exports['Select and move on a frame: an eraser stroke moves and flips with the lines'] = async (t) => {
  const g = t.page(await open({ storage: settings() }));
  await F(g, 'f => f.start()');
  await keep(g, [pen([[200, 200], [400, 200]], '#000000', 20), [2, 0, 40, 250, 190, 50, 0, 50, 0]]);
  await g.ps(() => PsOnGartic.pen.setMode('move'));
  await g.page.waitForTimeout(200);
  await g.page.keyboard.press('Control+a');
  await g.page.waitForTimeout(100);
  t.eq(await g.ps(() => PsOnGartic.layers.selection()), [190, 170, 410, 210], 'the box round both, the eraser\'s width in it');
  await g.page.keyboard.press('Shift+ArrowRight');
  await g.page.waitForTimeout(200);
  t.eq(await g.ps(() => PsOnGartic.layers.piecesOf('flip').map((p) => p.slice(3))), [[210, 200, 200, 0], [260, 190, 50, 0, 50, 0]], 'both 10 to the right, the eraser\'s steps as they were');
  await g.ps(() => PsOnGartic.layers.flip('x'));
  await g.page.waitForTimeout(200);
  const r = await g.ps(() => PsOnGartic.layers.piecesOf('flip'));
  t.eq(r.map((p) => p[0]), [1, 2], 'flipped: still a line and an eraser stroke');
  t.eq(r[1].slice(2), [40, 360, 190, -50, 0, -50, 0], 'the eraser mirrored with them');
};

module.exports['turning it off with frames asks; a new turn or a reload leaves no flip layer'] = async (t) => {
  const g = t.page(await open({ storage: settings() }));
  await F(g, 'f => f.start()');
  await keep(g, [pen([[200, 200], [400, 220]])]);
  await F(g, 'f => f.stop()');
  await g.page.waitForTimeout(200);
  t.ok(await g.page.locator('.window[role="dialog"]').isVisible(), 'it asks');
  await g.page.click('.window button:has-text("Keep drawing")');
  t.eq(await F(g, 'f => [f.on(), f.count(), f.framePieces(0).length]'), [true, 1, 1], '"Keep drawing" leaves it all');
  await g.ps(() => { __newTurn(); PsOnGartic.emit('turn', { turnNum: 1, screen: 5 }); });
  t.eq(await g.ps(() => [PsOnGartic.flipnote.on(), PsOnGartic.layers.list().some((l) => l.id === 'flip'), PsOnGartic.settings.get('layer')]), [false, false, 'drawing'], 'a new turn: off, no flip layer');
  await g.close();
  const h = t.page(await open({ storage: settings({ layers: [{ id: 'w1', name: 'Layer 1', shown: true }, { id: 'flip', name: 'Flip note', shown: true, flip: true }], layer: 'flip' }) }));
  t.eq(await h.ps(() => [PsOnGartic.layers.list().map((l) => l.id), PsOnGartic.settings.get('layer')]), [['w1'], 'drawing'], 'a reload: no flip layer');
  t.ok(await h.ps(() => !!PsOnGartic.layers.add()), 'and layers work');
};

module.exports['no flip note in an Animation game or in Classic'] = async (t) => {
  const g = t.page(await open({ storage: settings() }));
  await g.ps(animation);
  await g.page.waitForTimeout(300);
  t.eq(await F(g, 'f => [f.can(), f.start(), f.on()]'), [false, false, false], 'Animation: no');
  await g.close();
  const h = t.page(await open({ storage: settings({ mode: 'classic' }) }));
  t.eq(await F(h, 'f => [f.can(), f.start(), f.on()]'), [false, false, false], 'Classic: no');
};

// ----- sending -----

// as in 92-layers.js: one socket for what goes out
const fakeCanvas = (upload) => {
  const ws = new EventTarget();
  Object.setPrototypeOf(ws, WebSocket.prototype);
  Object.defineProperty(ws, 'readyState', { value: 1 });
  if (upload) {
    let backlog = 0, at = performance.now();
    const drain = () => { const now = performance.now(); backlog = Math.max(0, backlog - ((now - at) / 1000) * upload); at = now; };
    Object.defineProperty(ws, 'bufferedAmount', { get: () => { drain(); return backlog; } });
    const push = __sent.push;
    __sent.push = function (x) { drain(); backlog += x[1].length; return push.apply(this, arguments); };
  }
  const props = { data: [], setData(fn) { props.data = fn(props.data); }, emit(d, v) { ws.send('42[2,7,' + JSON.stringify({ t: 0, d, v }) + ']'); } };
  document.querySelector('.drawingContainer canvas').__reactFiber$test = { memoizedProps: props, return: null };
  window.__ws = ws;
  ws.send('40');
};
const clock = (g, props) => g.ps((p) => {
  document.querySelector('.draw .time').__reactFiber$test = { memoizedProps: { className: 'time' }, return: { memoizedProps: { speed: 2, screen: 5, turnNum: 1, turnMax: 4, reduced: false, ...p, elapsedTime: performance.now() - (p.elapsed || 0) }, return: null } };
}, props);
const doneButton = (g) => g.ps(() => {
  const b = document.createElement('div');
  b.className = 'bottom';
  b.innerHTML = '<div class="content-button"><button>Done</button></div>';
  b.querySelector('button').addEventListener('click', () => { window.__doneAt = __sent.length; });
  document.querySelector('.draw').append(b);
});
// Gartic sends a line as 1 (its first point) then 3 (all of it), the mock only 3
const sentPieces = (g) => g.ps(() => {
  const out = [];
  for (const [, d] of __sent) {
    if (!d.startsWith('42[2,7,')) continue;
    const m = JSON.parse(d.slice(2))[2];
    if (m.d !== 1 && m.d !== 3) continue;
    const last = out[out.length - 1];
    if (m.d === 3 && last && last.d === 1 && last.v[1] === m.v[1] && last.v[0] === m.v[0]) out.pop();
    out.push(m);
  }
  return out.map((m) => m.v);
});
const fillsSent = (g) => g.ps(() => __sent.filter(([, d]) => d.startsWith('42[2,7,{"t":0,"d":1,"v":[8,')).length);
const sent = (g) => g.page.waitForFunction(() => !PsOnGartic.layers.sending(), null, { timeout: 20000 }).catch(() => {});
// two frames, a disc each
async function twoFrames(g) {
  await F(g, 'f => f.start()');
  await keep(g, [disc(300, 300, 60, '#000000')]);
  await F(g, 'f => f.add()');
  await keep(g, [disc(500, 300, 60, '#000000')]);
}

module.exports['Done: frame by frame a white sheet, its buckets, its holds; then the card; nothing of the frames\' raw lines'] = async (t) => {
  const g = t.page(await open({ storage: settings() }));
  await g.ps((s) => new Function('return ' + s)()(0), fakeCanvas.toString());
  await doneButton(g);
  await twoFrames(g);
  await g.ps(() => PsOnGartic.controls.done());
  await g.page.waitForTimeout(500);
  await sent(g);
  const list = await sentPieces(g);
  const kinds = list.map((p) => (p[0] === 6 && p[2][0] === '#ffffff' ? 'page' : p[0] === 8 ? 'b' : p[0] === 1 ? 'h' : String(p[0])));
  const shape = kinds.join(' ').replace(/(b )+/g, 'b ').replace(/(h )+/g, 'h ').trim().replace(/( b)+$/, ' b');
  t.eq(shape, 'page b h page b h page b', 'sheet, buckets, holds; sheet, buckets, holds; the card');
  t.eq(list.filter((p) => p[0] === 1 && p[2][1] > 4).length, 0, 'no pen line wider than 4: the holds only');
  t.ok(await g.ps((l) => PsOnGartic.flipnoteMath.isFlipnote(l), list), 'a flip note');
};

module.exports['all frames empty: Done sends nothing, no card'] = async (t) => {
  const g = t.page(await open({ storage: settings() }));
  await g.ps((s) => new Function('return ' + s)()(0), fakeCanvas.toString());
  await doneButton(g);
  await F(g, 'f => { f.start(); f.add(); }');
  await g.ps(() => PsOnGartic.controls.done());
  await g.page.waitForTimeout(1500);
  t.eq((await sentPieces(g)).length, 0, 'nothing went');
};

module.exports['Done straight after the first line: the film goes all the same'] = async (t) => {
  const g = t.page(await open({ storage: settings() }));
  await g.ps((s) => new Function('return ' + s)()(0), fakeCanvas.toString());
  await doneButton(g);
  await F(g, 'f => f.start()');
  await g.page.waitForTimeout(600);
  await line(g, [200, 200], [500, 220], { wait: 100 });
  await g.ps(() => PsOnGartic.controls.done());
  await g.page.waitForTimeout(500);
  await sent(g);
  const list = await sentPieces(g);
  t.ok(list.some((p) => p[0] === 8) && await g.ps((l) => PsOnGartic.flipnoteMath.isFlipnote(l), list), 'the line\'s frame and the card went: ' + list.length + ' pieces');
};

module.exports['Done with a line still in the pen\'s queue: the line is in the film'] = async (t) => {
  const g = t.page(await open({ storage: settings() }));
  await g.ps((s) => new Function('return ' + s)()(0), fakeCanvas.toString());
  await doneButton(g);
  await F(g, 'f => f.start()');
  await g.page.waitForTimeout(400);
  await g.ps(() => PsOnGartic.pen.action(() => new Promise((res) => setTimeout(() => res(0), 700))));
  await line(g, [200, 200], [500, 220], { wait: 0 });
  t.ok(await g.ps(() => PsOnGartic.pen.busy()), 'the line still in the queue');
  await g.ps(() => PsOnGartic.controls.done());
  await g.page.waitForTimeout(1200);
  await sent(g);
  const list = await sentPieces(g);
  const colour = await g.ps(() => PsOnGartic.controls.colour().toLowerCase());
  t.ok(list.some((p) => p[0] === 8 && p[2][0].toLowerCase() === colour) && await g.ps((l) => PsOnGartic.flipnoteMath.isFlipnote(l), list), 'its frame went, with it: ' + list.length + ' pieces');
};

module.exports['the timing line: frames and sending in seconds, changed by a new frame'] = async (t) => {
  const g = t.page(await open({ storage: settings() }));
  await twoFrames(g);
  const two = await F(g, 'f => f.timing()');
  await F(g, 'f => { f.copy(); f.copy(); }');
  const four = await F(g, 'f => f.timing()');
  t.ok(two.frameS / four.frameS > 1.8 && two.frameS / four.frameS < 2.2, 'twice the frames, about half each: ' + two.frameS.toFixed(2) + ' s and ' + four.frameS.toFixed(2) + ' s');
  t.ok(two.sendS > 0 && four.sendS >= two.sendS, 'sending: ' + two.sendS + ' s, then ' + four.sendS + ' s');
  t.ok(four.pieces > two.pieces, 'more pieces');
};

module.exports['Masterpiece\'s late clock: the flip note waits for the last moment it makes it, not for the first player done'] = async (t) => {
  const g = t.page(await open({ storage: settings() }));
  await g.ps((s) => new Function('return ' + s)()(0), fakeCanvas.toString());
  await twoFrames(g);
  await clock(g, { speed: 7, reduced: true, timeStarted: false, value: 150000 });
  await g.ps(() => __ws.dispatchEvent(new MessageEvent('message', { data: '42[2,15,{"user":9,"ready":true}]' })));
  await g.page.waitForTimeout(1200);
  t.eq(await fillsSent(g), 0, 'someone finished: nothing yet');
  await clock(g, { speed: 7, reduced: true, timeStarted: true, value: 150000, elapsed: 0 });
  await g.ps(() => __ws.dispatchEvent(new MessageEvent('message', { data: '42[2,25]' })));
  await g.page.waitForTimeout(1500);
  t.eq(await fillsSent(g), 0, 'the clock started, 37.5 s left: still nothing');
  await clock(g, { speed: 7, reduced: true, timeStarted: true, value: 150000, elapsed: 34500 });
  await g.page.waitForTimeout(1500);
  t.ok((await fillsSent(g)) > 0, '3 s left: it goes');
};

module.exports['after it went: the mode is off for this turn and can\'t come back'] = async (t) => {
  const g = t.page(await open({ storage: settings() }));
  await g.ps((s) => new Function('return ' + s)()(0), fakeCanvas.toString());
  await doneButton(g);
  await twoFrames(g);
  await g.ps(() => PsOnGartic.controls.done());
  await g.page.waitForTimeout(500);
  await sent(g);
  t.eq(await F(g, 'f => [f.on(), f.start(), f.on(), PsOnGartic.layers.flipGone(), PsOnGartic.layers.list().some((l) => l.id === "flip")]'), [false, false, false, true, false], 'off, not again, no layer');
};

module.exports['the Light is off while Flip note is on, and Flip note once it went: both say why'] = async (t) => {
  const g = t.page(await open({ storage: settings() }));
  await g.ps((s) => new Function('return ' + s)()(0), fakeCanvas.toString());
  await doneButton(g);
  const light = g.page.locator('nav.tools button[aria-label="Light"]'), flip = g.page.locator('nav.tools button[aria-label="Flip note"]');
  await F(g, 'f => f.start()');
  await g.page.waitForTimeout(300);
  t.eq(await light.isDisabled(), true, 'the Light off');
  t.ok((await light.getAttribute('title')).includes('not while Flip note is on'), 'and why: ' + await light.getAttribute('title'));
  await g.ps(() => PsOnGartic.pen.setMode('light'));
  t.eq(await g.ps(() => PsOnGartic.pen.mode()), 'draw', 'its mode doesn\'t come either');
  await F(g, 'f => f.stop({ ask: false })');
  await g.page.waitForTimeout(300);
  t.eq(await light.isDisabled(), false, 'Flip note off: the Light back');
  await twoFrames(g);
  await g.ps(() => PsOnGartic.controls.done());
  await g.page.waitForTimeout(500);
  await sent(g);
  t.eq(await flip.isDisabled(), true, 'it went: Flip note off');
  t.ok((await flip.getAttribute('title')).includes('already went'), 'and why: ' + await flip.getAttribute('title'));
};

module.exports['Gartic look: under the +, the Light off while Flip note is on, and the + shows Flip note'] = async (t) => {
  const g = t.page(await open({ storage: settings({ look: 'gartic' }) }));
  await F(g, 'f => f.start()');
  await g.page.waitForTimeout(300);
  await g.ps(() => PsOnGartic.pen.setMode('light'));
  await g.page.waitForTimeout(200);
  const more = g.page.locator('.gk-view .gk-tool[aria-label="More tools"]');
  t.eq(await more.getAttribute('data-icon'), 'flipnote', 'the + shows Flip note');
  await more.click();
  await g.page.waitForTimeout(200);
  const light = g.page.locator('.gk-pop button[aria-label="Light"]');
  t.eq(await light.isDisabled(), true, 'the Light off');
  t.ok((await light.getAttribute('title')).includes('not while Flip note is on'), 'and why: ' + await light.getAttribute('title'));
};

module.exports['after it went, one Z takes back the card, not the whole film'] = async (t) => {
  const g = t.page(await open({ storage: settings() }));
  await g.ps((s) => new Function('return ' + s)()(0), fakeCanvas.toString());
  await doneButton(g);
  await twoFrames(g);
  await g.ps(() => PsOnGartic.controls.done());
  await g.page.waitForTimeout(500);
  await sent(g);
  await g.page.waitForTimeout(500);
  const before = await g.ps(() => __g.data.length), card = await g.ps(() => PsOnGartic.flipnoteMath.card().length);
  await g.ps(() => PsOnGartic.controls.undo());
  await g.page.waitForTimeout(1500);
  t.eq(before - await g.ps(() => __g.data.length), card, 'the card\'s ' + card + ' pieces of ' + before);
};

module.exports['a finger\'s tap with the bucket fills the frame, not Gartic\'s paper'] = async (t) => {
  const g = t.page(await open({ storage: settings({ fillGaps: 'off' }) }));
  await g.ps(fakeReact);
  await g.ps(() => PsOnGartic.flipnote.start());
  await g.page.waitForTimeout(300);
  await keep(g, [[5, 0, ['#000000', 12, 10], 600, 300, 900, 600]]);
  await pickBucket(g);
  await g.page.waitForTimeout(300);
  const b = await box(g);
  const cdp = await g.page.context().newCDPSession(g.page);
  const at = { x: b.l + 750 * b.u, y: b.t + 450 * b.u, radiusX: 0.5, radiusY: 0.5, id: 1 };
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await g.page.waitForTimeout(900);
  t.ok((await F(g, 'f => f.framePieces(0).map((p) => p[0])')).includes(8), 'the bucket on the frame');
  t.eq(await drawMessages(g), 0, 'nothing went to Gartic');
};

// ----- on screen -----

module.exports['Studio: the Flip note tool, K, and its section in place of the layers'] = async (t) => {
  const g = t.page(await open({ storage: settings() }));
  const tool = g.page.locator('nav.tools button[aria-label="Flip note"]');
  t.ok(await tool.isVisible(), 'the tool, after the Light');
  t.ok(!(await g.page.locator('.flip-section').isVisible()), 'no section while it is off');
  await g.page.keyboard.press('k');
  await g.page.waitForTimeout(300);
  t.eq(await F(g, 'f => f.on()'), true, 'K turns it on');
  t.ok(await g.page.locator('.flip-section').isVisible(), 'its section');
  t.ok(!(await g.page.locator('.layers-section').isVisible()), 'in place of the layers');
  t.eq(await tool.getAttribute('aria-pressed'), 'true', 'the tool lit');
  t.eq(await g.page.locator('.flip-section .flip-count').innerText(), '1 / 1', 'frame 1 of 1');
  await g.page.click('.flip-section button[aria-label="New frame"]');
  await g.page.waitForTimeout(200);
  t.eq(await g.page.locator('.flip-section .flip-count').innerText(), '2 / 2', 'a new frame from its button');
  await g.page.keyboard.press(',');
  await g.page.waitForTimeout(200);
  t.eq(await F(g, 'f => f.at()'), 0, ', goes back');
  await g.page.keyboard.press('.');
  await g.page.waitForTimeout(200);
  t.eq(await F(g, 'f => f.at()'), 1, '. goes on');
  // AZERTY: , where QWERTY has M, and . with Shift where QWERTY has ,
  const cdp = await g.page.context().newCDPSession(g.page);
  const key = async ({ key, code, vk, shiftKey }) => {
    const o = { key, code, text: key, unmodifiedText: key, windowsVirtualKeyCode: vk, modifiers: shiftKey ? 8 : 0 };
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', ...o });
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', ...o });
  };
  await key({ key: ',', code: 'KeyM', vk: 188 });
  await g.page.waitForTimeout(200);
  t.eq([await F(g, 'f => f.at()'), await g.ps(() => PsOnGartic.pen.mode())], [0, 'draw'], 'AZERTY ,: back, not Select and move');
  await key({ key: '.', code: 'Comma', vk: 190, shiftKey: true });
  await g.page.waitForTimeout(200);
  t.eq(await F(g, 'f => f.at()'), 1, 'AZERTY .: on');
  await g.page.click('.flip-section .seg button:has-text("50%")');
  t.eq(await g.ps(() => PsOnGartic.settings.get('onion')), 0.5, 'the frame before at 50%');
  await g.page.keyboard.press('k');
  await g.page.waitForTimeout(300);
  t.eq(await F(g, 'f => f.on()'), false, 'K again: off, nothing drawn so nothing asked');
  t.ok(await g.page.locator('.layers-section').isVisible(), 'the layers back');
};

module.exports['Delete frame asks when the frame has something drawn'] = async (t) => {
  const g = t.page(await open({ storage: settings() }));
  await F(g, 'f => f.start()');
  await keep(g, [pen([[200, 200], [400, 220]])]);
  await g.page.waitForTimeout(300);
  await g.page.click('.flip-section button[aria-label="Delete frame"]');
  await g.page.waitForTimeout(200);
  t.ok(await g.page.locator('.window[role="dialog"]').isVisible(), 'it asks');
  await g.page.click('.window button:has-text("Keep it")');
  await g.page.waitForTimeout(200);
  t.eq(await F(g, 'f => [f.count(), f.framePieces(0).length]'), [1, 1], '"Keep it": the drawing stays');
  await g.page.click('.flip-section button[aria-label="Delete frame"]');
  await g.page.waitForTimeout(200);
  await g.page.click('.window button:has-text("Delete")');
  await g.page.waitForTimeout(300);
  t.eq(await F(g, 'f => [f.count(), f.framePieces(0).length]'), [1, 0], '"Delete": gone');
  await F(g, 'f => f.add()');
  await g.page.waitForTimeout(200);
  await g.page.click('.flip-section button[aria-label="Delete frame"]');
  await g.page.waitForTimeout(300);
  t.ok(!(await g.page.locator('.window[role="dialog"]').isVisible()), 'an empty frame: no question');
  t.eq(await F(g, 'f => f.count()'), 1, 'and it goes');
};

module.exports['the frames box keeps still: frame 1 of 1 to 10 of 12, then drawn on with its timing, every language, both sizes'] = async (t) => {
  const wrong = [];
  for (const [width, height] of [[1920, 955], [1440, 800]]) {
    for (const language of ['en', 'it', 'es', 'pt', 'fr']) {
      const g = t.page(await open({ width, height, storage: settings({ language }) }));
      const where = () => g.ps(() => {
        const sr = [...document.querySelectorAll('*')].map((e) => e.shadowRoot).find(Boolean);
        const sec = sr.querySelector('.flip-section'), box = sec.getBoundingClientRect();
        const out = [...sec.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.left < box.left - 0.5 || r.right > box.right + 0.5 || r.bottom > box.bottom + 0.5 || e.scrollWidth > e.clientWidth + 1); });
        return { at: [...sec.querySelectorAll('button, .flip-count')].map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round).join(','); }), out: out.map((e) => e.className || e.tagName),
          each: sec.querySelector('.flip-each').textContent, sending: sec.querySelector('.flip-sending').textContent };
      });
      await F(g, 'f => f.start()');
      await g.page.waitForTimeout(400);
      const one = await where();
      await F(g, 'f => { for (let i = 0; i < 11; i++) f.add(); f.go(9); }');
      await g.page.waitForTimeout(600);
      const ten = await where();
      const count = await g.page.locator('.flip-section .flip-count').innerText();
      if (count !== '10 / 12') wrong.push(width + ' ' + language + ': ' + count);
      if (JSON.stringify(one.at) !== JSON.stringify(ten.at)) wrong.push(width + ' ' + language + ': moved');
      if (one.out.length || ten.out.length) wrong.push(width + ' ' + language + ': out ' + one.out.concat(ten.out).join(' '));
      await keep(g, [disc(300, 300, 60, '#0050cd'), disc(900, 500, 80, '#ffc126')]);
      await g.page.waitForTimeout(1200);
      const drawn = await where();
      if (!/\d/.test(drawn.each) || !/\d/.test(drawn.sending)) wrong.push(width + ' ' + language + ': no timing "' + drawn.each + '" "' + drawn.sending + '"');
      if (JSON.stringify(one.at) !== JSON.stringify(drawn.at)) wrong.push(width + ' ' + language + ': moved with the timing');
      if (drawn.out.length) wrong.push(width + ' ' + language + ': out with the timing ' + drawn.out.join(' '));
      await g.close();
    }
  }
  t.eq(wrong, [], 'the same places at 1 / 1 and at 10 / 12, all inside');
};

module.exports['Play runs the frames at 0.1x and stops at a click on the paper'] = async (t) => {
  const g = t.page(await open({ storage: settings() }));
  await twoFrames(g);
  await F(g, 'f => f.play()');
  await g.page.waitForTimeout(300);
  t.eq(await F(g, 'f => f.playing()'), true, 'playing');
  t.ok(await g.page.locator('canvas.flip-play').isVisible(), 'over the paper');
  const b = await box(g);
  await g.page.mouse.click(b.l + 700 * b.u, b.t + 600 * b.u);
  await g.page.waitForTimeout(300);
  t.eq(await F(g, 'f => [f.playing(), f.framePieces(1).length]'), [false, 1], 'a click on the paper stops it and draws nothing');
  t.ok(!(await g.page.locator('canvas.flip-play').isVisible()), 'gone');
  await F(g, 'f => f.play()');
  await g.page.waitForTimeout(300);
  await g.page.keyboard.press('Escape');
  await g.page.waitForTimeout(200);
  t.eq(await F(g, 'f => f.playing()'), false, 'Esc stops it too');
};

module.exports['the frame before shows faint under the one you\'re on, as the setting says'] = async (t) => {
  const g = t.page(await open({ storage: settings({ onion: 0.25 }) }));
  await twoFrames(g);
  // frame 2 of several pieces, a line last
  await keep(g, [disc(800, 300, 60, '#000000'), pen([[200, 600], [400, 600]], '#000000', 20)]);
  await F(g, 'f => f.add()');
  await g.page.waitForTimeout(300);
  const at = (x, y) => g.ps(([x, y]) => {
    const b = PsOnGartic.gartic.canvas().getBoundingClientRect(), u = b.height / 848;
    const c = document.getElementById('ps-flip-onion'), r = c.getBoundingClientRect(), k = c.width / r.width;
    return c.getContext('2d').getImageData(Math.round((b.left + x * u - r.left) * k), Math.round((b.top + y * u - r.top) * k), 1, 1).data[0];
  }, [x, y]);
  const near = (v, want) => Math.abs(v - want) <= 3;
  t.ok(near(await at(500, 300), 191), 'frame 2\'s disc at 25% on white: ' + await at(500, 300));
  t.ok(near(await at(800, 300), 191), 'its other disc too: ' + await at(800, 300));
  t.ok(near(await at(300, 600), 191), 'and its line: ' + await at(300, 600));
  t.ok(near(await at(300, 300), 255), 'frame 1\'s disc not shown: ' + await at(300, 300));
  await g.ps(() => PsOnGartic.settings.set('onion', 0.5));
  t.ok(near(await at(500, 300), 128), 'at 50%: ' + await at(500, 300));
};

module.exports['the eraser on a frame leaves the frame before showing; Sketch under stays over the white'] = async (t) => {
  const g = t.page(await open({ storage: settings({ onion: 0.25, sketchUnder: true, sketchShown: true }) }));
  await twoFrames(g);
  await keep(g, [[2, 0, 80, 260, 300, 80, 0]]);
  await g.page.waitForTimeout(300);
  const r = await g.ps(() => {
    const b = PsOnGartic.gartic.canvas().getBoundingClientRect(), u = b.height / 848;
    const c = document.getElementById('ps-layer-flip'), rc = c.getBoundingClientRect(), k = c.width / rc.width;
    const alpha = c.getContext('2d').getImageData(Math.round((b.left + 300 * u - rc.left) * k), Math.round((b.top + 300 * u - rc.top) * k), 1, 1).data[3];
    const kids = [...document.querySelector('.draw .core').children];
    const at = (id) => kids.findIndex((e) => e.id === id);
    const sk = document.getElementById('ps-pen-sketch');
    return { alpha, order: at('ps-flip-onion') < at('ps-pen-sketch') && at('ps-pen-sketch') < at('ps-layer-flip'), z: sk.style.zIndex };
  });
  t.eq(r.alpha, 0, 'erased: clear on the frame, the faint disc under it shows');
  t.eq([r.order, r.z], [true, '2'], 'Sketch under: over the white, under the frame');
  await F(g, 'f => f.stop({ ask: false })');
  await g.page.waitForTimeout(300);
  t.eq(await g.ps(() => { const sk = document.getElementById('ps-pen-sketch'); return [sk.parentNode.firstChild === sk, sk.style.zIndex]; }), [true, '0'], 'off: back under Gartic\'s drawing');
};

// ----- the Gartic look -----

module.exports['the left +: mirror, Perspective, Light, the picture and Flip note inside; the grid outside'] = async (t) => {
  const g = t.page(await open({ storage: settings({ look: 'gartic' }) }));
  const labels = (sel) => g.page.locator(sel).evaluateAll((l) => l.map((b) => b.getAttribute('aria-label').split(':')[0]));
  const inView = await labels('.gk-view .gk-tool');
  t.ok(inView.includes('Grid') && inView.includes('More tools'), 'the grid and the + in the view box: ' + inView.join(', '));
  t.ok(!inView.some((x) => ['Perspective', 'Reference', 'Light', 'Mirror the view', 'Flip note'].includes(x)), 'the rest not there');
  const plus = g.page.locator('.gk-view .gk-tool[aria-label="More tools"]');
  const lit = () => plus.evaluate((b) => b.classList.contains('on'));
  t.ok(!(await lit()), 'nothing on: the + not lit');
  await plus.click();
  await g.page.waitForTimeout(200);
  t.eq(await labels('.gk-pop .gk-tool'), ['Mirror the view', 'Perspective', 'Light', 'Reference', 'Flip note'], 'the five in its window');
  await g.page.click('.gk-pop .gk-tool[aria-label^="Mirror the view"]');
  await g.page.waitForTimeout(300);
  t.ok(await g.ps(() => PsOnGartic.rotate.mirrored()), 'mirrored');
  t.ok(await g.page.locator('.gk-pop .gk-tool.on[aria-label^="Mirror the view"]').isVisible(), 'the mirror lit');
  t.ok(await lit(), 'and the +');
  await g.page.click('.gk-pop .gk-tool[aria-label^="Mirror the view"]');
  await g.page.waitForTimeout(300);
  t.ok(!(await lit()), 'mirror off: the + too');
  await g.page.click('.gk-pop .gk-tool[aria-label="Perspective"]');
  await g.page.waitForTimeout(400);
  t.eq(await g.ps(() => PsOnGartic.pen.mode()), 'persp', 'Perspective picked');
  t.ok(await g.page.locator('.gk-pop:has-text("Kind")').isVisible(), 'its options in the same window');
  t.eq(await plus.getAttribute('data-icon'), 'perspective', 'the + shows it');
  t.ok(await lit(), 'lit');
  await g.page.click('.gk-pop .gk-tool[aria-label="Perspective"]');
  await g.page.waitForTimeout(400);
  t.eq(await g.ps(() => PsOnGartic.pen.mode()), 'draw', 'again: drawing');
  t.ok(!(await g.page.locator('.gk-pop:has-text("Kind")').isVisible()), 'its options gone');
  t.eq(await plus.getAttribute('data-icon'), 'plus', 'the + back to +');
  await g.page.click('.gk-pop .gk-tool[aria-label="Flip note"]');
  await g.page.waitForTimeout(400);
  t.eq(await F(g, 'f => f.on()'), true, 'Flip note on from there');
  t.eq(await plus.getAttribute('data-icon'), 'flipnote', 'the + shows it');
};

const gkFlipFits = async (g) => g.ps(() => {
  const sr = document.querySelector('ps-on-gartic').shadowRoot;
  const box = sr.querySelector('.gk-flip').getBoundingClientRect(), col = sr.querySelector('.gk-flip').closest('.gk-col').getBoundingClientRect();
  const parts = [...sr.querySelectorAll('.gk-flip *')].filter((e) => e.getBoundingClientRect().width && !(e instanceof SVGElement));
  const out = parts.filter((e) => { const r = e.getBoundingClientRect(); return r.left < box.left - 0.5 || r.right > box.right + 0.5 || r.top < box.top - 0.5 || r.bottom > box.bottom + 0.5; });
  const cut = parts.filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow === 'visible');
  return { out: out.concat(cut).map((e) => (e.className || e.tagName) + ' ' + e.textContent.trim().slice(0, 12)), box: box.left >= col.left - 0.5 && box.right <= col.right + 0.5 && box.bottom <= col.bottom + 0.5 };
});

module.exports['Gartic look: Flip note\'s frames box fits, every language, both sizes'] = async (t) => {
  const wrong = [];
  for (const [width, height] of [[1920, 955], [1440, 800]]) {
    for (const language of ['en', 'it', 'es', 'pt', 'fr']) {
      const g = t.page(await open({ width, height, storage: settings({ look: 'gartic', language }) }));
      await F(g, 'f => { f.start(); for (let i = 0; i < 11; i++) f.add(); f.go(9); }');
      await keep(g, [disc(300, 300, 60, '#000000')]);
      await g.page.waitForTimeout(700);
      const r = await gkFlipFits(g);
      if (r.out.length || !r.box) wrong.push(width + ' ' + language + ': ' + JSON.stringify(r));
      await g.close();
    }
  }
  t.eq(wrong, [], 'inside its box, the box inside the column and the window');
};

module.exports['Gartic look: Flip note\'s box in the right column, in place of Layers'] = async (t) => {
  const g = t.page(await open({ width: 1440, height: 800, storage: settings({ look: 'gartic', language: 'fr' }) }));
  t.ok(await g.page.locator('.gk-extras').isVisible(), 'off: Layers and the rest');
  t.ok(!(await g.page.locator('.gk-flip').isVisible()), 'no box');
  await F(g, 'f => f.start()');
  await g.page.waitForTimeout(400);
  t.ok(await g.page.locator('.gk-flip').isVisible(), 'on: the box');
  t.ok(!(await g.page.locator('.gk-extras').isVisible()), 'in place of Layers');
  await F(g, 'f => { for (let i = 0; i < 11; i++) f.add(); f.go(9); }');
  await g.page.waitForTimeout(600);
  t.eq(await g.page.locator('.gk-flip .flip-count').innerText(), '10 / 12', 'frame 10 of 12');
  const where = await g.ps(() => {
    const sr = document.querySelector('ps-on-gartic').shadowRoot;
    const box = sr.querySelector('.gk-flip').getBoundingClientRect(), col = sr.querySelector('.gk-flip').closest('.gk-col').getBoundingClientRect();
    const out = [...sr.querySelectorAll('.gk-flip *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.left < box.left - 0.5 || r.right > box.right + 0.5 || r.top < box.top - 0.5 || r.bottom > box.bottom + 0.5); });
    return { out: out.map((e) => e.className || e.tagName), box: box.left >= col.left - 0.5 && box.right <= col.right + 0.5 && box.bottom <= innerHeight };
  });
  t.eq(where, { out: [], box: true }, 'in fr at 1440 x 800 nothing comes out');
  await g.page.click('.gk-flip button[aria-label="Nouvelle image"]');
  await g.page.waitForTimeout(300);
  t.eq(await g.page.locator('.gk-flip .flip-count').innerText(), '11 / 13', 'its buttons work');
  await F(g, 'f => f.stop({ ask: false })');
  await g.page.waitForTimeout(400);
  t.ok(await g.page.locator('.gk-extras').isVisible(), 'off: Layers back');
  t.ok(!(await g.page.locator('.gk-flip').isVisible()), 'the box gone');
};
