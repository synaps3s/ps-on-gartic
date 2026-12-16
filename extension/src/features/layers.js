// Waiting layers. Gartic draws pieces in the order they arrive, so nothing can go under what's
// already sent: what you draw on a waiting layer stays on your screen and goes out on top of
// everything, at Done, when you send it, or by itself before the time runs out.
// Drawing can sit among them. While a layer under it waits, what you draw on Drawing waits too
// (Drawing's part, kept like a layer's), and the stack goes out bottom first. What's already
// sent stays under everything.
// Before they go they ask (Settings › Gartic): the arrow asks in a window; when the time runs short
// a card asks a little before they'd have to go, and they go by themselves only at the last moment
// they still make it, never in the middle of a stroke.

(() => {
  const ps = window.PsOnGartic;
  const s = ps.settings;
  const PIECE_MS = 2600 / 12; // gartic/socket.js pace
  const MARGIN_S = 6;
  const SLACK = 1.25;
  const PER_LINE = 9;        // pieces of a tapered line still in the pen's queue, at most
  const UPLOAD = 128 * 1024; // bytes a second: big fills wait for a slow upload (gartic/socket.js)
  const KEPT = ['pen', 'lin', 'reb', 'ellb', 'rec', 'ell'];
  const DRAWING = 'drawing';
  // the Light (features/light.js): worked out from what's under it, always on top, gone next turn
  const LIGHT = 'light';
  // the frame on screen of a flip note (features/flipnote.js): on top, picked while it's there
  const FLIP = 'flip';
  const TOP = [LIGHT, FLIP];
  const NOTICE_MS = 5000;

  // this turn's pieces by layer id, Drawing's part too; outgoing: sent but not yet drawn by Gartic
  const content = new Map();
  // undo steps of all layers, oldest first: added pieces { id, n, first, mark } or an edit { id, kind, before, mark }
  let steps = [];
  let redo = [];  // { id, pieces } or { id, kind, after }
  let stroke = null; // { id, piece } being drawn
  const going = new Set(); // sends on their way
  let noticeUntil = 0;
  let lightGone = false; // this turn's Light has been sent
  let flipGone = false;  // and the flip note

  const list = () => s.get('layers');
  // Drawing among the waiting layers, bottom to top, the Light and the flip note over all of them
  const tops = (from) => TOP.map((id) => from.find((l) => l.id === id)).filter(Boolean);
  function stack() {
    const all = list().filter((l) => !TOP.includes(l.id));
    all.splice(Math.max(0, Math.min(all.length, Math.floor(s.get('drawingAt')))), 0, { id: DRAWING, name: ps.t('layer.drawing'), shown: true });
    return [...all, ...tops(list())];
  }
  function setStack(all) {
    const rest = all.filter((l) => !TOP.includes(l.id));
    s.set('drawingAt', Math.max(0, rest.findIndex((l) => l.id === DRAWING)));
    s.set('layers', [...rest.filter((l) => l.id !== DRAWING), ...tops(all)]);
  }
  const byId = (id) => stack().find((l) => l.id === id) || null;
  const below = () => { const all = stack(); return all.slice(0, all.findIndex((l) => l.id === DRAWING)); };
  // version: bumped when the pieces change, for the cached picture
  const data = (id) => {
    if (!content.has(id)) content.set(id, { pieces: [], outgoing: [], version: 0, cache: null, cacheKey: '' });
    return content.get(id);
  };
  const changed = (id) => { data(id).version++; };
  // the waiting layer picked; never the Light, nobody draws on it
  const active = () => list().find((l) => l.id === s.get('layer') && l.id !== LIGHT) || null;
  // a flip note waits as its frames, and goes as the whole sequence they make
  const flipping = (id) => id === FLIP && !!ps.flipnote && ps.flipnote.on();
  const count = (l) => (!l.shown ? 0 : flipping(l.id) ? ps.flipnote.cost().pieces : data(l.id).pieces.length);
  const waitingPieces = () => stack().reduce((n, l) => n + count(l), 0);
  // pieces kept, or on their way to it in the pen's queue
  const waits = (l) => data(l.id).pieces.length > 0 || ps.pen.queued(l.id) > 0;
  // what you draw on Drawing waits while something shown under it does (it would land under that),
  // and after it until what Drawing holds is out
  const holds = () => !ps.classic() && (waits({ id: DRAWING }) || below().some((l) => l.shown && waits(l)));
  // where pieces stay: the waiting layer picked, or Drawing while it holds
  const picked = () => { const l = active(); return l ? l.id : s.get('layer') === DRAWING && holds() ? DRAWING : null; };
  const bytesOf = (d) => {
    if (d.bytesAt !== d.version) {
      d.bytes = 0;
      for (const x of d.pieces) d.bytes += JSON.stringify(x.piece).length;
      d.bytesAt = d.version;
    }
    return d.bytes;
  };
  // seconds to send these layers, after what the socket and the pen still have
  function seconds(ids, queued = true) {
    let n = queued ? ps.socket.piecesWaiting() + ps.pen.linesWaiting() * PER_LINE : 0, bytes = 0;
    for (const id of ids) {
      if (flipping(id)) { const c = ps.flipnote.cost(); n += c.pieces; bytes += c.bytes; continue; }
      const d = data(id); n += d.pieces.length; bytes += bytesOf(d);
    }
    return Math.max((n * PIECE_MS) / 1000, bytes / UPLOAD);
  }

  // ----- on screen -----

  const canvasId = (id) => 'ps-layer-' + id;
  let paperKey = '';

  // m: drawn through it, while the selection's handles are dragged; clear: the eraser cuts through
  // (a flip note's frame, over the frame before)
  function paint(ctx, p, pieces, m = null, clear = false) {
    if (!pieces.length) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(p.rect.left, p.rect.top, 1516 * p.unit, 848 * p.unit);
    ctx.clip();
    ctx.translate(p.rect.left, p.rect.top);
    ctx.scale(p.unit, p.unit);
    if (m) ctx.transform(...m);
    ps.render.draw(ctx, pieces, 1, { clear });
    ctx.restore();
  }

  // the kept pieces are drawn once into a cache; the line being drawn goes on top every move
  function render(id) {
    if (id === SK) { renderSketch(); return; }
    const d = data(id);
    const fresh = !document.getElementById(canvasId(id));
    // Drawing gets a canvas once it holds something
    if (id === DRAWING && fresh && !d.pieces.length && !d.outgoing.length && !(stroke && stroke.id === id)) return;
    const ctx = ps.pen.overlay(canvasId(id));
    if (!ctx) return;
    if (fresh) order();
    ctx.canvas.style.zIndex = '2';
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
    const l = byId(id), p = ps.pen.paper();
    if (!l || !l.shown || !p) return;
    paint(ctx, p, d.outgoing);
    if (d.pieces.length) {
      const key = [ctx.canvas.width, ctx.canvas.height, p.rect.left, p.rect.top, p.unit, d.version].join('|');
      if (key !== d.cacheKey) {
        d.cache = d.cache || document.createElement('canvas');
        d.cache.width = ctx.canvas.width;
        d.cache.height = ctx.canvas.height;
        const c = d.cache.getContext('2d');
        c.setTransform(ctx.getTransform());
        paint(c, p, d.pieces.filter((x, i) => !(d.hide && d.hide.has(i))).map((x) => x.piece), null, id === FLIP);
        d.cacheKey = key;
      }
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(d.cache, 0, 0);
      ctx.restore();
    }
    if (stroke && stroke.id === id) paint(ctx, p, [stroke.piece], null, id === FLIP);
    if (grab && grab.kind === 'move' && grab.id === id) paint(ctx, p, grab.pieces.map((pc) => shift(pc, grab.dx, grab.dy)));
    if (grab && grab.m && grab.id === id) paint(ctx, p, grab.pieces, grab.m);
  }

  // canvases in stack order
  function order() {
    const core = ps.gartic.core();
    if (!core) return;
    for (const l of stack()) {
      const c = document.getElementById(canvasId(l.id));
      if (c) core.appendChild(c);
    }
  }

  // removed ones dropped
  function renderAll() {
    const core = ps.gartic.core();
    const all = stack();
    if (core) {
      const ids = new Set(all.map((l) => canvasId(l.id)));
      for (const c of [...core.querySelectorAll('canvas[id^="ps-layer-"]')]) if (!ids.has(c.id)) c.remove();
    }
    for (const l of all) render(l.id);
    order();
  }

  // ----- what the pen engine calls -----

  // the newest undo step or redo, of the frame's while a flip note is on
  const newest = (list) => {
    if (!byId(FLIP)) return list.length - 1;
    for (let i = list.length - 1; i >= 0; i--) if (list[i].id === FLIP) return i;
    return -1;
  };
  const capture = {
    target() {
      const id = picked();
      return id && ps.gartic.book() ? id : null;
    },
    piece(id, piece, seq) {
      const l = byId(id);
      if (!l) return;
      if (!l.shown) setLayer(id, { shown: true });
      data(id).pieces.push({ piece, seq });
      changed(id);
      steps.push({ id, n: 1, first: seq, mark: ps.pen.sentSeq() });
      render(id);
      ps.emit('layers');
    },
    preview(id, piece) {
      const was = stroke && stroke.id;
      stroke = piece ? { id, piece } : null;
      render(id);
      if (was && was !== id) render(was);
    },
    // the last pieces of this layer, kept since fromSeq, undo as one
    group(id, fromSeq, mark) {
      let n = 0, first = Infinity;
      while (steps.length) {
        const st = steps[steps.length - 1];
        if (st.kind || st.id !== id || st.first <= fromSeq) break;
        steps.pop();
        n += st.n;
        first = Math.min(first, st.first);
      }
      if (n) steps.push({ id, n, first, mark });
      if (id === DRAWING) settle();
    },
    drop(id, n) {
      const d = data(id);
      d.pieces.splice(Math.max(0, d.pieces.length - n), n);
      changed(id);
      while (n > 0 && steps.length && steps[steps.length - 1].id === id && !steps[steps.length - 1].kind) {
        const st = steps[steps.length - 1];
        const k = Math.min(n, st.n);
        st.n -= k;
        n -= k;
        if (!st.n) steps.pop();
      }
      render(id);
    },
    // with a flip note on, undo and redo stay on the frame: never Gartic's paper, nor a hidden layer
    sealed: () => !!byId(FLIP),
    last: () => (byId(FLIP) ? steps[newest(steps)] || { mark: Infinity } : steps[steps.length - 1] || null),
    undo() {
      const i = newest(steps);
      if (i < 0) return;
      const st = steps.splice(i, 1)[0];
      const d = data(st.id);
      deselect();
      if (st.kind === 'edit') {
        redo.push({ id: st.id, kind: 'edit', after: d.pieces });
        d.pieces = st.before;
        changed(st.id);
        render(st.id);
        ps.emit('layers');
        return;
      }
      redo.push({ id: st.id, pieces: d.pieces.splice(Math.max(0, d.pieces.length - st.n), st.n) });
      changed(st.id);
      render(st.id);
      ps.emit('layers');
    },
    redo(mark) {
      const i = newest(redo);
      if (i < 0) return;
      const r = redo.splice(i, 1)[0];
      if (r.id !== SK && !byId(r.id)) return;
      deselect();
      if (r.kind === 'edit') {
        const d = data(r.id);
        steps.push({ id: r.id, kind: 'edit', before: d.pieces, mark });
        d.pieces = r.after;
        changed(r.id);
        render(r.id);
        ps.emit('layers');
        return;
      }
      data(r.id).pieces.push(...r.pieces);
      changed(r.id);
      steps.push({ id: r.id, n: r.pieces.length, first: 0, mark });
      render(r.id);
      ps.emit('layers');
    },
    forgetRedo() { redo = []; },
    keepsEraser: (id) => id === FLIP,
    // they'd miss what waits: it goes first, Drawing's part with what's under it
    toLive() {
      if (byId(FLIP)) return;
      if (active()) toDrawing();
      if (!holds()) return;
      ps.log.info('layers', 'The eraser and Gartic\'s bucket work on Gartic\'s paper: what waits under Drawing goes first, and what Drawing holds');
      noticeUntil = performance.now() + NOTICE_MS;
      setTimeout(() => ps.emit('layers'), NOTICE_MS + 50);
      send(DRAWING, 'eraser or bucket');
    },
  };
  ps.pen.setCapture(capture);

  // ----- select and move, on the waiting layer picked or Drawing's part -----
  // Click a piece or drag a box around some, then drag them; the box's handles resize and turn
  // them; arrows nudge, Delete removes.

  let sel = null;  // { id, idx: Set of piece indexes }
  // { id, pointer, kind: 'move' | 'box' | 'scale' | 'turn', from, to, dx, dy, m, handle, box, pieces, add }
  let grab = null;

  // pieces in paper units: pen and eraser (a Flip note frame keeps it) = first point then steps,
  // shapes = corners, fill = [x, y, w, h, ref] rects
  const lined = (tool) => tool === 1 || tool === 2;
  const widthOf = (pc) => (pc[0] === 2 ? pc[2] : pc[2][1]);
  function pointsOf(pc) {
    const [tool, , , ...v] = pc;
    const pts = [];
    if (tool === 8) for (let i = 0; i + 3 < v.length; i += 5) pts.push([v[i], v[i + 1]], [v[i] + v[i + 2], v[i + 1] + v[i + 3]]);
    else if (lined(tool)) { let x = v[0], y = v[1]; pts.push([x, y]); for (let i = 2; i + 1 < v.length; i += 2) pts.push([x += v[i], y += v[i + 1]]); }
    else for (let i = 0; i + 1 < v.length; i += 2) pts.push([v[i], v[i + 1]]);
    return pts;
  }
  function boxOf(pc) {
    const pts = pointsOf(pc);
    const pad = pc[0] === 8 || pc[0] === 6 || pc[0] === 7 ? 0 : widthOf(pc) / 2;
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    return [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad];
  }
  function hits(pc, [x, y]) {
    if (pc[0] === 8) {
      for (let i = 3; i + 3 < pc.length; i += 5) if (x >= pc[i] && x <= pc[i] + pc[i + 2] && y >= pc[i + 1] - 1 && y <= pc[i + 1] + pc[i + 3] + 1) return true;
      return false;
    }
    if (lined(pc[0])) {
      const pts = pointsOf(pc), r = widthOf(pc) / 2 + 4;
      if (pts.length === 1) return Math.hypot(x - pts[0][0], y - pts[0][1]) <= r;
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
        const L = (bx - ax) ** 2 + (by - ay) ** 2;
        const t = L ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L)) : 0;
        if (Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)) <= r) return true;
      }
      return false;
    }
    const b = boxOf(pc);
    return x >= b[0] - 4 && x <= b[2] + 4 && y >= b[1] - 4 && y <= b[3] + 4;
  }
  function shift(pc, dx, dy) {
    const out = pc.slice();
    if (out[0] === 8) for (let i = 3; i + 1 < out.length; i += 5) { out[i] += dx; out[i + 1] += dy; }
    else if (lined(out[0])) { out[3] += dx; out[4] += dy; }
    else for (let i = 3; i + 1 < out.length; i += 2) { out[i] += dx; out[i + 1] += dy; }
    return out;
  }

  // m: [a, b, c, d, e, f] as in canvas transform()
  const ID = [1, 0, 0, 1, 0, 0];
  const through = (m, [x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const about = ([a, b, c, d], [ox, oy]) => [a, b, c, d, ox - a * ox - c * oy, oy - b * ox - d * oy];
  // sides stay square to the paper's: flips, stretches, quarter turns
  const square = (m) => (Math.abs(m[1]) < 1e-9 && Math.abs(m[2]) < 1e-9) || (Math.abs(m[0]) < 1e-9 && Math.abs(m[3]) < 1e-9);

  // A piece through m, as pieces Gartic takes: lines stay lines, widths scaled with the area;
  // rects and ellipses stay while square. Fills, and shapes turned at an angle, are drawn and cut
  // into fill pieces again, whole pixels. loose: the Sketch's lines, not rounded
  function transform(pc, m, loose = false) {
    const [tool, id, look] = pc;
    const k = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));
    const width = (w) => (loose ? w : Math.max(1, Math.round(w * k)));
    if (lined(tool)) {
      const pts = pointsOf(pc).map((p) => through(m, p).map((v) => (loose ? v : Math.round(v))));
      const v = [pts[0][0], pts[0][1]];
      for (let i = 1; i < pts.length; i++) v.push(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      return [[tool, id, tool === 2 ? width(look) : [look[0], width(look[1]), look[2]], ...v]];
    }
    if (tool === 3 || (tool >= 4 && tool <= 7 && square(m))) {
      const [p, q] = pointsOf(pc).map((pt) => through(m, pt).map(Math.round));
      const ends = tool === 3 ? [...p, ...q] : [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])];
      return [[tool, id, [look[0], width(look[1]), look[2]], ...ends]];
    }
    return refill(pc, m);
  }

  function refill(pc, m) {
    const fill = pc[0] === 8;
    const b = boxOf(pc);
    const ends = [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]].map((p) => through(m, p));
    const xs = ends.map((p) => p[0]), ys = ends.map((p) => p[1]);
    const x0 = Math.max(0, Math.floor(Math.min(...xs)) - 1), y0 = Math.max(0, Math.floor(Math.min(...ys)) - 1);
    const x1 = Math.min(1516, Math.ceil(Math.max(...xs)) + 1), y1 = Math.min(848, Math.ceil(Math.max(...ys)) + 1);
    if (x1 <= x0 || y1 <= y0) return [];
    const c = document.createElement('canvas');
    c.width = x1 - x0; c.height = y1 - y0;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.setTransform(1, 0, 0, 1, -x0, -y0);
    g.transform(...m);
    if (fill) {
      // one path: no seams between the rects
      g.fillStyle = '#000';
      g.beginPath();
      for (let i = 3; i + 3 < pc.length; i += 5) g.rect(pc[i], pc[i + 1], pc[i + 2], pc[i + 3]);
      g.fill();
    } else ps.render.draw(g, [[pc[0], pc[1], ['#000000', pc[2][1], 10], ...pc.slice(3)]]);
    const data = g.getImageData(0, 0, c.width, c.height).data;
    const alpha = new Float32Array(c.width * c.height);
    for (let i = 0; i < alpha.length; i++) alpha[i] = data[i * 4 + 3] / 255;
    const look = fill ? pc[2] : [pc[2][0], pc[2][2]];
    return ps.brushes.patches(alpha, c.width, c.height, x0, y0, 1, (a) => a >= 0.5)
      .flatMap((gr) => ps.brushes.patchRects(gr.runs)).map((rects) => [8, pc[1], look, ...rects]);
  }
  // the Sketch (pen/brushes.js keeps its lines): Select and move handles them as pen pieces here
  const SK = 'sketch';
  const movable = () => (s.get('layer') === SK ? SK : picked());
  const toPiece = (line) => {
    const v = [line[0][0], line[0][1]];
    for (let i = 1; i < line.length; i++) v.push(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
    return [1, 0, ['#000000', 6, 10], ...v];
  };
  // its lines as pieces again when brushes.js changed them (a new line, the next turn)
  function syncSketch() {
    const d = data(SK), lines = ps.brushes.sketchLines();
    if (d.lines === lines && d.n === lines.length) return;
    d.pieces = lines.map((l) => ({ piece: toPiece(l) }));
    d.lines = lines;
    d.n = lines.length;
    changed(SK);
  }
  // a line drawn on it, or it was wiped (pen/brushes.js gives the lines before): one undo step, as
  // what Select and move does to it. With no lines before (a new turn) there's nothing to go back to
  ps.on('sketch', (change) => {
    redo = redo.filter((r) => r.id !== SK);
    if (sel && sel.id === SK) { sel = null; showSelection(); }
    if (!change || !change.before) { steps = steps.filter((st) => st.id !== SK); return; }
    syncSketch();
    ps.pen.newAction();
    steps.push({ id: SK, kind: 'edit', before: change.before.map((l) => ({ piece: toPiece(l) })), mark: ps.pen.sentSeq() });
    ps.emit('layers');
  });

  function renderSketch() {
    const d = data(SK);
    const moving = !grab || grab.id !== SK ? [] : grab.m ? grab.pieces.map((pc) => transform(pc, grab.m, true)[0])
      : grab.kind === 'move' ? grab.pieces.map((pc) => shift(pc, grab.dx, grab.dy)) : [];
    if (d.hide || moving.length) {
      ps.brushes.drawSketch([...d.pieces.filter((x, i) => !(d.hide && d.hide.has(i))).map((x) => x.piece), ...moving].map(pointsOf));
      return;
    }
    const lines = d.pieces.map((x) => pointsOf(x.piece));
    d.lines = lines;
    d.n = lines.length;
    ps.brushes.setSketch(lines);
  }

  // the box's handles, paper units: corners and sides 3 px out, the turning one above it (below
  // when the box is at the paper's top)
  const HANDLES = { nw: [0, 0], ne: [1, 0], se: [1, 1], sw: [0, 1], n: [0.5, 0], e: [1, 0.5], s: [0.5, 1], w: [0, 0.5] };
  const TURN_PX = 22, NEAR_PX = 7;
  const CURSOR = { nw: 'nwse', se: 'nwse', ne: 'nesw', sw: 'nesw', n: 'ns', s: 'ns', e: 'ew', w: 'ew', turn: 'turn' };
  function handles(box, unit) {
    const o = 3 / unit, [x0, y0, x1, y1] = [box[0] - o, box[1] - o, box[2] + o, box[3] + o];
    const out = {};
    for (const [k, [u, v]] of Object.entries(HANDLES)) out[k] = [x0 + (x1 - x0) * u, y0 + (y1 - y0) * v];
    const up = y0 - TURN_PX / unit;
    out.turn = [(x0 + x1) / 2, up >= 0 ? up : y1 + TURN_PX / unit];
    return out;
  }
  // on a small box, inside it is for moving: only the turning handle counts there
  function handleAt(box, [x, y], unit) {
    const near = NEAR_PX / unit;
    const small = Math.min(box[2] - box[0], box[3] - box[1]) * unit < NEAR_PX * 4;
    const inside = x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3];
    for (const [k, h] of Object.entries(handles(box, unit))) {
      if (small && inside && k !== 'turn') continue;
      if (Math.abs(x - h[0]) <= near && Math.abs(y - h[1]) <= near) return k;
    }
    return null;
  }

  const union = (boxes) => boxes.reduce((u, b) => [Math.min(u[0], b[0]), Math.min(u[1], b[1]), Math.max(u[2], b[2]), Math.max(u[3], b[3])], [Infinity, Infinity, -Infinity, -Infinity]);
  const selBox = () => (sel && sel.idx.size ? union([...sel.idx].map((i) => boxOf(data(sel.id).pieces[i].piece))) : null);

  let hadSel = false;
  function showSelection() {
    if (!!sel !== hadSel) { hadSel = !!sel; ps.emit('selection'); }
    const ctx = ps.pen.overlay('ps-layer-select');
    if (!ctx) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
    const p = ps.pen.paper();
    if (!p) return;
    const box = grab && grab.kind === 'box' && grab.to
      ? [Math.min(grab.from[0], grab.to[0]), Math.min(grab.from[1], grab.to[1]), Math.max(grab.from[0], grab.to[0]), Math.max(grab.from[1], grab.to[1])]
      : selBox();
    if (!box) return;
    const screen = ([x, y]) => [p.rect.left + x * p.unit, p.rect.top + y * p.unit];
    ctx.save();
    ctx.lineWidth = 1;
    if (grab && grab.m) {
      // the box as it turns or stretches
      const o = 3 / p.unit, b = grab.box;
      const ends = [[b[0] - o, b[1] - o], [b[2] + o, b[1] - o], [b[2] + o, b[3] + o], [b[0] - o, b[3] + o]].map((q) => screen(through(grab.m, q)));
      for (const [colour, offset] of [['#fff', 0], ['#000', 5]]) {
        ctx.strokeStyle = colour;
        ctx.setLineDash([5, 5]);
        ctx.lineDashOffset = offset;
        ctx.beginPath();
        ends.forEach((q, i) => ctx[i ? 'lineTo' : 'moveTo'](q[0], q[1]));
        ctx.closePath();
        ctx.stroke();
      }
      ctx.restore();
      return;
    }
    const [dx, dy] = grab && grab.kind === 'move' ? [grab.dx, grab.dy] : [0, 0];
    const x = p.rect.left + (box[0] + dx) * p.unit - 3, y = p.rect.top + (box[1] + dy) * p.unit - 3;
    const w = (box[2] - box[0]) * p.unit + 6, h = (box[3] - box[1]) * p.unit + 6;
    for (const [colour, offset] of [['#fff', 0], ['#000', 5]]) {
      ctx.strokeStyle = colour;
      ctx.setLineDash([5, 5]);
      ctx.lineDashOffset = offset;
      ctx.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, Math.round(w), Math.round(h));
    }
    if (!grab && sel) {
      const at = handles(box, p.unit);
      const px = (q) => screen(q).map((v) => Math.round(v) + 0.5);
      const [tx, ty] = px(at.turn), [nx, ny] = px(at.turn[1] < box[1] ? at.n : at.s);
      ctx.setLineDash([]);
      ctx.strokeStyle = '#000';
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(nx, ny);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(tx, ty, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (const k of Object.keys(HANDLES)) {
        const [hx, hy] = px(at[k]);
        ctx.fillRect(hx - 3.5, hy - 3.5, 7, 7);
        ctx.strokeRect(hx - 3.5, hy - 3.5, 7, 7);
      }
    }
    ctx.restore();
  }

  function deselect() {
    cursor(null);
    if (!sel && !grab) return;
    sel = null;
    if (grab) { data(grab.id).hide = null; changed(grab.id); grab = null; }
    showSelection();
  }

  // one undo step: the layer as it was
  function edit(id, change) {
    const d = data(id);
    const before = d.pieces;
    d.pieces = d.pieces.map((x) => ({ ...x }));
    change(d);
    changed(id);
    ps.pen.newAction();
    steps.push({ id, kind: 'edit', before, mark: ps.pen.sentSeq() });
    render(id);
    showSelection();
    ps.emit('layers');
  }

  function nudge(dx, dy) {
    if (!sel) return;
    edit(sel.id, (d) => { for (const i of sel.idx) d.pieces[i].piece = shift(d.pieces[i].piece, dx, dy); });
  }

  // the selection through m, as one undo step; what it became stays picked
  function reshape(m) {
    if (!sel) return;
    const { id, idx } = sel;
    edit(id, (d) => {
      const out = [], now = new Set();
      d.pieces.forEach((x, i) => {
        if (!idx.has(i)) { out.push(x); return; }
        for (const piece of transform(x.piece, m, id === SK)) { now.add(out.length); out.push({ ...x, piece }); }
      });
      d.pieces = out;
      sel = now.size ? { id, idx: now } : null;
    });
  }

  // nothing picked: the whole layer (or the Sketch), which stays picked
  function flip(across) {
    if (!sel) {
      const id = movable();
      if (id === SK) syncSketch();
      if (!id || !data(id).pieces.length) return;
      sel = { id, idx: new Set(data(id).pieces.map((_, i) => i)) };
    }
    const b = selBox();
    if (b) reshape(about(across === 'x' ? [-1, 0, 0, 1] : [1, 0, 0, -1], [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]));
  }
  const canFlip = () => {
    if (sel) return true;
    const id = movable();
    if (id === SK) return ps.brushes.sketchLines().length > 0;
    return !!id && data(id).pieces.length > 0;
  };

  // styles.js shows it
  function cursor(kind) {
    const html = document.documentElement;
    if (kind) html.dataset.psHandle = kind; else delete html.dataset.psHandle;
  }

  function removeSelected() {
    if (!sel) return;
    const { id, idx } = sel;
    sel = null;
    edit(id, (d) => { d.pieces = d.pieces.filter((x, i) => !idx.has(i)); });
  }

  const paperAt = (e) => { const p = ps.pen.paper(); return p ? [(e.clientX - p.rect.left) / p.unit, (e.clientY - p.rect.top) / p.unit] : null; };
  const onPaper = (e) => ps.gartic.onPaper(e.target);

  const routes = {
    pointerdown(e) {
      if (e.button !== 0 || !onPaper(e) || ps.pen.panning()) return;
      // nothing gets drawn with this tool
      e.preventDefault();
      e.stopImmediatePropagation();
      const id = movable(), at = paperAt(e);
      if (id === SK) { syncSketch(); if (!s.get('sketchShown')) s.set('sketchShown', true); }
      const l = id === SK ? { id: SK, shown: true } : byId(id);
      if (!l || !at) { ps.log.info('layers', 'Select and move works on a waiting layer or the Sketch'); return; }
      try { e.target.setPointerCapture(e.pointerId); } catch (_) {}
      const d = data(l.id);
      if (!l.shown) setLayer(l.id, { shown: true });
      grab = { id: l.id, pointer: e.pointerId, from: at, to: null, dx: 0, dy: 0, pieces: [] };
      const box = sel && sel.id === l.id ? selBox() : null;
      const handle = box && handleAt(box, at, ps.pen.paper().unit);
      let hit = -1;
      for (let i = d.pieces.length - 1; i >= 0 && hit < 0; i--) if (hits(d.pieces[i].piece, at)) hit = i;
      if (handle) { grab.kind = handle === 'turn' ? 'turn' : 'scale'; grab.handle = handle; grab.m = ID; }
      else if (box && at[0] >= box[0] - 4 && at[0] <= box[2] + 4 && at[1] >= box[1] - 4 && at[1] <= box[3] + 4) grab.kind = 'move';
      else if (hit >= 0) { sel = { id: l.id, idx: new Set([hit]) }; grab.kind = 'move'; }
      else { grab.kind = 'box'; grab.add = e.shiftKey; if (!e.shiftKey) sel = null; }
      if (grab.kind !== 'box') {
        d.hide = sel.idx;
        changed(l.id);
        grab.pieces = [...sel.idx].sort((a, b) => a - b).map((i) => d.pieces[i].piece);
        grab.box = selBox();
        grab.centre = [(grab.box[0] + grab.box[2]) / 2, (grab.box[1] + grab.box[3]) / 2];
      }
      render(l.id);
      showSelection();
    },
    pointermove(e) {
      if (!grab) {
        const box = sel && selBox(), at = box && paperAt(e);
        const h = at && handleAt(box, at, ps.pen.paper().unit);
        cursor(h ? CURSOR[h] : null);
        return;
      }
      if (e.pointerId !== grab.pointer) return;
      e.stopImmediatePropagation();
      const at = paperAt(e);
      if (!at) return;
      if (grab.kind === 'box') { grab.to = at; showSelection(); return; }
      if (grab.kind === 'scale') {
        // the side or corner across stays put; Shift on a corner keeps the shape
        const b = grab.box, [u, v] = HANDLES[grab.handle];
        const across = [b[0] + (b[2] - b[0]) * (1 - u), b[1] + (b[3] - b[1]) * (1 - v)];
        const was = [b[0] + (b[2] - b[0]) * u, b[1] + (b[3] - b[1]) * v];
        const ratio = (i) => {
          const span = was[i] - across[i];
          if (!span) return 1;
          const r = (was[i] + at[i] - grab.from[i] - across[i]) / span;
          return Math.abs(r * span) < 1 ? Math.sign(r || 1) / Math.abs(span) : r;
        };
        let sx = u === 0.5 ? 1 : ratio(0), sy = v === 0.5 ? 1 : ratio(1);
        if (e.shiftKey && u !== 0.5 && v !== 0.5) { const k = Math.max(Math.abs(sx), Math.abs(sy)); sx = Math.sign(sx) * k; sy = Math.sign(sy) * k; }
        grab.m = about([sx, 0, 0, sy], across);
      } else if (grab.kind === 'turn') {
        // Shift: steps of 15°
        const c = grab.centre;
        let a = Math.atan2(at[1] - c[1], at[0] - c[0]) - Math.atan2(grab.from[1] - c[1], grab.from[0] - c[0]);
        if (e.shiftKey) a = Math.round(a / (Math.PI / 12)) * (Math.PI / 12);
        grab.m = about([Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a)], c);
      }
      if (grab.m) { render(grab.id); showSelection(); return; }
      // the whole selection stays on the paper; one already past an edge goes no further out, without a jump
      const b = grab.box;
      const keep = (d, lo, hi) => Math.round(Math.max(Math.min(0, lo), Math.min(Math.max(0, hi), d)));
      grab.dx = keep(at[0] - grab.from[0], -b[0], 1516 - b[2]);
      grab.dy = keep(at[1] - grab.from[1], -b[1], 848 - b[3]);
      render(grab.id);
      showSelection();
    },
    pointerup(e) {
      if (!grab || (e.pointerId !== undefined && e.pointerId !== grab.pointer)) return;
      const g = grab;
      grab = null;
      const d = data(g.id);
      d.hide = null;
      changed(g.id);
      if (g.kind === 'move' && (g.dx || g.dy)) {
        const idx = sel.idx;
        edit(g.id, (dd) => { for (const i of idx) dd.pieces[i].piece = shift(dd.pieces[i].piece, g.dx, g.dy); });
        return;
      }
      if (g.m && g.m.some((v, i) => Math.abs(v - ID[i]) > 1e-9)) { reshape(g.m); return; }
      if (g.kind === 'box' && g.to) {
        const box = [Math.min(g.from[0], g.to[0]), Math.min(g.from[1], g.to[1]), Math.max(g.from[0], g.to[0]), Math.max(g.from[1], g.to[1])];
        const idx = new Set(g.add && sel && sel.id === g.id ? sel.idx : []);
        if (box[2] - box[0] > 2 || box[3] - box[1] > 2) {
          d.pieces.forEach((x, i) => {
            const b = boxOf(x.piece);
            if (b[0] <= box[2] && box[0] <= b[2] && b[1] <= box[3] && box[1] <= b[3]) idx.add(i);
          });
        }
        sel = idx.size ? { id: g.id, idx } : null;
      }
      render(g.id);
      showSelection();
    },
  };
  routes.pointercancel = routes.lostpointercapture = routes.pointerup;
  ps.pen.addMode('move', { cls: 'ps-layer-move-on', enter: deselect, leave: deselect }, routes);

  window.addEventListener('keydown', (e) => {
    const t = e.composedPath ? e.composedPath()[0] : e.target;
    if (!e.isTrusted || !ps.gartic.book() || ps.elsewhere(e) || (t && (t.isContentEditable || t.tagName === 'TEXTAREA' || t.tagName === 'INPUT'))) return;
    const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (ps.classic()) return;
    // V and the other tool keys: core/keys.js
    if (ps.pen.mode() !== 'move') return;
    if (e.key === 'Escape') { if (ps.ui.opened()) return; stop(); if (sel) deselect(); else ps.pen.setMode('draw'); return; }
    if (e.code === 'KeyA' && (e.ctrlKey || e.metaKey)) {
      stop();
      const id = movable();
      if (id === SK) syncSketch();
      if (id && data(id).pieces.length) { sel = { id, idx: new Set(data(id).pieces.map((_, i) => i)) }; showSelection(); }
      return;
    }
    if (!sel) return;
    const step = e.shiftKey ? 10 : 1;
    const arrows = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (arrows[e.key]) { stop(); nudge(...arrows[e.key]); } else if (e.key === 'Delete' || e.key === 'Backspace') { stop(); removeSelected(); }
  }, true);

  // ----- layers -----

  function setLayer(id, change) {
    s.set('layers', list().map((l) => (l.id === id ? { ...l, ...change } : l)));
  }

  function add() {
    if (byId(FLIP)) return null;
    const used = new Set(list().map((l) => l.name));
    let n = list().filter((l) => !TOP.includes(l.id)).length + 1;
    while (used.has(ps.t('layer.name', { n }))) n++;
    const l = { id: 'w' + Date.now().toString(36), name: ps.t('layer.name', { n }), shown: true };
    // above the waiting layer picked, or on top
    const all = stack();
    const at = all.findIndex((x) => x.id === s.get('layer') && x.id !== DRAWING);
    all.splice(at >= 0 ? at + 1 : all.length, 0, l);
    setStack(all);
    s.set('layer', l.id);
    if (!KEPT.includes(ps.gartic.selectedTool())) ps.controls.tool('pen');
    return l.id;
  }

  function remove(id) {
    if (id === DRAWING) return;
    if (sel && sel.id === id) deselect();
    setStack(stack().filter((l) => l.id !== id));
    content.delete(id);
    steps = steps.filter((st) => st.id !== id);
    redo = redo.filter((r) => r.id !== id);
    if (s.get('layer') === id) s.set('layer', DRAWING);
    renderAll();
    settle();
  }

  // index: bottom to top, Drawing included; nothing goes over the Light or the flip note
  function move(id, index) {
    if (TOP.includes(id)) return;
    const all = stack();
    const from = all.findIndex((l) => l.id === id);
    if (from < 0) return;
    const [l] = all.splice(from, 1);
    all.splice(Math.max(0, Math.min(all.length, index)), 0, l);
    setStack(all);
    settle();
  }

  // Nothing waits under Drawing any more, hidden layers included: what it holds goes, and it's live
  // again. Not when a layer is only hidden or undone, which can be taken back
  function settle() {
    if (data(DRAWING).pieces.length && !below().some(waits)) send(DRAWING, 'nothing waits under Drawing');
  }

  // shown layers up to upTo (all if none), bottom first; Drawing's part goes along when this leaves
  // nothing waiting under it
  function outgoing(upTo) {
    const all = stack();
    const stop = upTo ? all.findIndex((l) => l.id === upTo) : all.length - 1;
    const go = all.slice(0, stop + 1).filter((l) => count(l));
    const di = all.findIndex((l) => l.id === DRAWING);
    if (go.length && stop < di && count(all[di]) && !all.slice(0, di).some((l) => !go.includes(l) && waits(l))) go.push(all[di]);
    return go;
  }

  // what's pending worked out before it goes
  const lightNow = () => { if (byId(LIGHT) && !lightGone && ps.light) ps.light.flush(); };
  // the pen's lines still on their way: the Light and the flip note wait for them, or they miss them
  const topWaits = () => ps.pen.busy() && ((!!byId(LIGHT) && !lightGone) || (!!byId(FLIP) && !flipGone));

  // as one action
  // now: already behind the pen's lines
  function send(upTo = null, why = 'asked', now = false) {
    if (!now && (!upTo || TOP.includes(upTo)) && topWaits()) return new Promise((res) => ps.pen.run(() => res(send(upTo, why, true))));
    if (!upTo || upTo === LIGHT) lightNow();
    const go = outgoing(upTo);
    if (!go.length || !ps.gartic.book()) return Promise.resolve(0);
    const flipNow = go.some((l) => l.id === FLIP);
    if (flipNow) ps.flipnote.flush();
    const left = secondsLeft();
    const takes = seconds(go.map((l) => l.id));
    if (left !== null && takes > left) ps.log.warn('layers', 'The waiting layers need about ' + Math.ceil(takes) + ' s to go out and ' + Math.floor(left) + ' s are left: the last pieces may not make it');
    const pieces = [];
    const owner = [];
    for (const l of go) {
      const d = data(l.id);
      const mine = d.pieces.map((x) => x.piece);
      d.outgoing.push(...mine);
      d.pieces = [];
      changed(l.id);
      pieces.push(...mine);
      owner.push(...mine.map(() => l.id));
    }
    const ids = new Set(go.map((l) => l.id));
    if (ids.has(LIGHT)) lightGone = true;
    // what's drawn while it goes is live, over it
    if (flipNow) { flipGone = true; s.set('layer', DRAWING); }
    if (sel && ids.has(sel.id)) deselect();
    steps = steps.filter((st) => !ids.has(st.id));
    redo = redo.filter((r) => !ids.has(r.id));
    ps.log.info('layers', 'Sending ' + pieces.length + ' pieces from ' + go.map((l) => '"' + l.name + '"').join(', ') + ' (' + why + ')');
    const me = {};
    going.add(me);
    ps.emit('layers');
    let i = 0;
    // a flip note's frames and card each an undo of their own: one Z doesn't take the whole film
    const cuts = flipNow ? owner.flatMap((id, k) => (id === FLIP && ps.flipnoteMath.isSheet(pieces[k]) ? [k] : [])) : [];
    return ps.pen.sendPieces(pieces, () => {
      const id = owner[i++];
      data(id).outgoing.shift();
      render(id);
    }, cuts).then((n) => {
      for (const id of ids) { data(id).outgoing = []; render(id); }
      if (ids.has(LIGHT) && byId(LIGHT)) remove(LIGHT);
      if (flipNow) removeFlip();
      going.delete(me);
      ps.emit('layers');
      return n;
    });
  }

  function secondsLeft() {
    const t = ps.gartic.time();
    return t ? t.left / 1000 : null;
  }
  // before that clock starts: what it will leave, any moment from now
  const lateLeft = () => { const ms = ps.gartic.lateTime(); return ms ? ms / 1000 : null; };

  // Speeds 4, 6 and 7 have no clock till Gartic's event 25 (_app: timeStarted false at the turn's
  // start; page.js time() gives a quarter of the time then), and little time after: no time to
  // ask, they go at once. Before it, what waits keeps within that quarter, or the top layers
  // wouldn't make it (a Masterpiece's waiting layers lost all but the bottom one). With 7
  // (Masterpiece) event 25 is the host's Done, anyone else's starts nothing; with 4 and 6, by
  // Gartic's words, most or all of them done
  const clockProps = () => {
    const clock = document.querySelector('.draw .time');
    return clock && ps.lobby ? ps.lobby.propsOf(clock, (x) => 'reduced' in x && 'timeStarted' in x, 6) : null;
  };
  const lateClock = () => { const p = clockProps(); return !!(p && p.reduced); };
  const canSend = () => !going.size && ps.gartic.screen() === 'draw' && !!ps.gartic.book() && waitingPieces() > 0;
  // seconds before the end they have to start, with room for what's already queued
  const due = () => seconds(stack().filter((l) => count(l)).map((l) => l.id)) * SLACK + MARGIN_S;
  const asking = () => !!s.get('confirmLayers');

  // ----- going by themselves -----

  const ASK_S = 15;   // the card comes this long before they'd have to go
  const SENT_MS = 6000;
  let told = null;    // the card: { kind: 'ask', in } or { kind: 'sent', why, until }
  let notYet = false; // answered "not yet" this turn: no more asking, they still go at the last moment
  let turnNo = 0;

  // not in the middle of a stroke: the next check, a second later
  function goNow(why, upTo = null) {
    if (ps.pen.pressed()) return false;
    send(upTo, why);
    if (asking()) tell({ kind: 'sent', why, until: performance.now() + SENT_MS });
    return true;
  }
  const TOO_MUCH = 'too much for the late clock';
  // the top layer under the Light and the flip note: they wait for the clock, the rest can go before
  const underTop = () => stack().filter((l) => !TOP.includes(l.id)).pop().id;

  function check() {
    if (told && told.kind === 'sent' && performance.now() > told.until) tell(null);
    if (!canSend()) { if (told && told.kind === 'ask') tell(null); return; }
    const timed = secondsLeft();
    if (timed !== null && lateClock() && !flipWaits()) { goNow('the clock started'); return; }
    const late = timed === null ? lateLeft() : null;
    const left = timed !== null ? timed : late;
    if (left === null) return;
    const upTo = late === null ? null : underTop();
    if (upTo && !outgoing(upTo).length) { if (told && told.kind === 'ask') tell(null); return; }
    const need = due();
    if (left <= need) { goNow(late === null ? Math.round(left) + ' s left' : TOO_MUCH, upTo); return; }
    if (asking() && !notYet && left <= need + ASK_S) tell({ kind: 'ask', in: Math.max(1, Math.ceil(left - need)), late, upTo });
    else if (told && told.kind === 'ask') tell(null);
  }

  // a flip note in Masterpiece: the host's Done leaves 37.5 s, and it waits for the last moment it makes it
  const flipWaits = () => { const l = byId(FLIP); return !!l && count(l) > 0; };
  const hurry = (why) => { if (canSend() && lateClock() && !flipWaits()) goNow(why); };
  ps.on('clock', () => hurry('the clock started'));
  // 4 and 6: another one done, a head start; 7: the host's Done comes as event 25 too
  ps.on('ready', (n) => { const p = clockProps(); if (n > 0 && !(p && +p.speed === 7)) hurry('someone finished'); });
  setInterval(ps.safe('layers', check), 1000);

  // the card, bottom right: built once, its words changed in place (a button rebuilt under the
  // pointer would lose the click)
  const card = {};
  function tell(what) {
    told = what;
    if (!card.box && !what) return;
    const { el, icon } = ps.ui;
    if (!card.box) {
      card.icon = el('span', { class: 'ask-icon' });
      card.title = el('b');
      card.text = el('p');
      card.notYet = el('button', { class: 'btn line small', onclick: () => { notYet = true; ps.log.info('layers', 'Not yet: they go by themselves at the last moment'); tell(null); } }, ps.t('layer.auto.notYet'));
      card.now = el('button', { class: 'btn main small', onclick: () => { const upTo = told && told.upTo; tell(null); send(upTo || null, 'asked, the time running short'); } }, icon('merge'), el('span', null, ps.t('layer.auto.now')));
      card.actions = el('div', { class: 'health-actions' }, card.notYet, card.now);
      card.box = el('div', { class: 'health layers-ask hidden', role: 'alert' },
        el('div', { class: 'health-head' }, card.icon, card.title,
          el('button', { class: 'btn square small', title: ps.t('common.close'), 'aria-label': ps.t('common.close'), onclick: () => { if (told && told.kind === 'ask') notYet = true; tell(null); } }, icon('close'))),
        card.text, card.actions);
      ps.ui.frame().append(card.box);
    }
    card.box.classList.toggle('hidden', !what);
    if (!what) return;
    const sent = what.kind === 'sent';
    if (card.box.dataset.kind !== what.kind) {
      card.box.dataset.kind = what.kind;
      card.icon.replaceChildren(icon(sent ? 'merge' : 'wait'));
    }
    const put = (n, t) => { if (n.textContent !== t) n.textContent = t; };
    put(card.title, ps.t(sent ? 'layer.auto.sentTitle' : 'layer.auto.title'));
    card.actions.classList.toggle('hidden', sent);
    if (sent) { put(card.text, ps.t({ 'the clock started': 'layer.auto.sentLate', 'someone finished': 'layer.auto.sentDone', [TOO_MUCH]: 'layer.auto.sentEarly' }[what.why] || 'layer.auto.sent')); return; }
    const go = what.upTo ? outgoing(what.upTo) : stack().filter((l) => count(l));
    const names = go.map((l) => l.name).join(', '), secs = Math.ceil(seconds(go.map((l) => l.id)));
    put(card.text, what.upTo ? ps.t('layer.auto.early', { names, s: secs, t: Math.floor(what.late) }) : ps.t('layer.auto.note', { names, s: secs, n: what.in }));
  }

  // ----- by hand -----

  // the arrow on a row, or on Drawing: what goes, asked first
  function sendAsked(upTo = null) {
    const go = outgoing(upTo);
    if (!go.length || !ps.gartic.book()) return;
    if (!asking()) { send(upTo, 'asked'); return; }
    const { el, icon } = ps.ui;
    const n = go.reduce((k, l) => k + count(l), 0);
    const at = turnNo;
    const go2 = () => { ps.windows.close(); if (at === turnNo) send(upTo, 'asked'); };
    ps.windows.show({
      title: ps.t('layer.ask.title'), iconName: 'merge',
      body: () => [
        el('p', { class: 'explain' }, ps.t(n === 1 ? 'layer.ask.one' : 'layer.ask.note', { names: go.map((l) => l.name).join(', '), n, s: Math.ceil(seconds(go.map((l) => l.id))) })),
        el('div', { class: 'inline done-actions' },
          el('button', { class: 'btn line', title: ps.t('layer.ask.always.note'), onclick: () => { s.set('confirmLayers', false); go2(); } }, ps.t('layer.ask.always')),
          el('button', { class: 'btn line', onclick: () => ps.windows.close() }, ps.t('layer.ask.no')),
          el('button', { class: 'btn main', onclick: go2 }, icon('merge'), ps.t('layer.ask.yes'))),
      ],
    });
  }

  const done = ps.controls.done;
  // Gartic's own button too (Classic): features/confirm-done.js
  ps.controls.done = () => {
    const go = (now) => { lightNow(); if (waitingPieces()) send(null, 'Done', now); tell(null); done(); };
    if (topWaits()) ps.pen.run(() => go(true)); else go(false);
  };

  // the eraser works on Drawing, and Gartic's own bucket (ours, features/fill.js, fills waiting layers too)
  function toDrawing() {
    ps.log.info('layers', 'Eraser and bucket work on Drawing: switched to it');
    s.set('layer', DRAWING);
  }
  ps.on('gartic-changed', () => {
    const tool = ps.gartic.selectedTool();
    if (active() && active().id !== FLIP && (tool === 'ers' || (tool === 'fil' && s.get('fillGaps') === 'off'))) toDrawing();
  });

  // neither outlives the turn, nor a reload
  const dropTops = () => {
    if (list().some((l) => TOP.includes(l.id))) s.set('layers', list().filter((l) => !TOP.includes(l.id)));
    if (TOP.includes(s.get('layer'))) s.set('layer', DRAWING);
  };
  dropTops();

  ps.on('turn', () => {
    turnNo++;
    notYet = false;
    lightGone = flipGone = false;
    dropTops();
    tell(null);
    sel = grab = null;
    showSelection();
    content.clear();
    steps = [];
    redo = [];
    stroke = null;
    going.clear();
    noticeUntil = 0;
    renderAll();
    ps.emit('layers');
  });
  ps.on('settings', (k) => {
    // what's waiting is part of the drawing: it goes now, and Gartic's lines land on Drawing
    if (k === 'mode' && ps.classic()) {
      if (waitingPieces() && ps.gartic.screen() === 'draw') send(null, 'Classic');
      if (s.get('layer') !== DRAWING) s.set('layer', DRAWING);
    }
    if (k === 'layer' && s.get('layer') === LIGHT) s.set('layer', DRAWING);
    if (k === 'layer' && byId(FLIP) && !flipGone && !ps.classic() && s.get('layer') !== FLIP) s.set('layer', FLIP);
    if (k === 'layer' && sel && sel.id !== s.get('layer')) deselect();
    if (k === 'layers' || k === 'drawingAt' || k === '*') { renderAll(); ps.emit('layers'); }
    if (k === '*') settle();
  });

  function addLight() {
    if (byId(LIGHT)) return LIGHT;
    // made of buckets: not in Animation games, which have none
    if (lightGone || byId(FLIP) || ps.classic() || !ps.gartic.book() || !buckets()) return null;
    setStack([...stack(), { id: LIGHT, name: ps.t('light.layer'), shown: true, light: true }]);
    return LIGHT;
  }
  const buckets = () => !(ps.gartic.toolButton('note') && !ps.gartic.toolButton('fil'));

  // made of buckets too; the Light goes
  const flipOk = () => !flipGone && !ps.classic() && !!ps.gartic.book() && buckets();
  function addFlip() {
    if (byId(FLIP)) return FLIP;
    if (!flipOk()) return null;
    if (byId(LIGHT)) remove(LIGHT);
    setStack([...stack(), { id: FLIP, name: ps.t('tool.flipnote'), shown: true, flip: true }]);
    s.set('layer', FLIP);
    return FLIP;
  }
  const removeFlip = () => { if (byId(FLIP)) remove(FLIP); };

  // all that waits, shown layers and Drawing's part, bottom first, the Light left out; they're emptied
  function takeAll() {
    const out = [], ids = new Set();
    for (const l of stack()) {
      const d = data(l.id);
      if (TOP.includes(l.id) || !l.shown || !d.pieces.length) continue;
      out.push(...d.pieces.map((x) => x.piece));
      d.pieces = [];
      changed(l.id);
      ids.add(l.id);
    }
    if (sel && ids.has(sel.id)) deselect();
    steps = steps.filter((st) => !ids.has(st.id));
    redo = redo.filter((r) => !ids.has(r.id));
    renderAll();
    ps.emit('layers');
    return out;
  }

  // a layer's pieces and its undo and redo, put in place of the ones it has, which come back
  function swap(id, pieces, history = null) {
    const d = data(id);
    if (sel && sel.id === id) deselect();
    const old = { pieces: d.pieces.map((x) => x.piece), history: { steps: steps.filter((st) => st.id === id), redo: redo.filter((r) => r.id === id) } };
    steps = steps.filter((st) => st.id !== id).concat(history ? history.steps : []);
    redo = redo.filter((r) => r.id !== id).concat(history ? history.redo : []);
    d.pieces = pieces.map((piece) => ({ piece }));
    changed(id);
    render(id);
    ps.emit('layers');
    return old;
  }

  // what waits on a layer, replaced as a whole: no undo step. Not while it goes
  function setPieces(id, pieces) {
    if (!byId(id) || id === DRAWING || (id === LIGHT && lightGone) || data(id).outgoing.length) return;
    data(id).pieces = pieces.map((piece) => ({ piece }));
    changed(id);
    render(id);
    ps.emit('layers');
  }

  ps.layers = {
    list, stack, add, remove, move, send, sendAsked, holds, flip, canFlip, addLight, setPieces,
    addFlip, removeFlip, flipOk, takeAll, swap,
    LIGHT, FLIP,
    flipGone: () => flipGone,
    light: () => list().find((l) => l.id === LIGHT) || null,
    lightGone: () => lightGone,
    version: (id) => data(id).version,
    // seconds they have to go out in: the clock's, or what a late one will leave
    left: () => { const t = secondsLeft(); return t !== null ? t : lateLeft(); },
    // the picked pieces' box, paper units, or null
    selection: () => (sel ? selBox() : null),
    rename: (id, name) => { const v = String(name || '').trim().slice(0, 40); if (v) setLayer(id, { name: v }); },
    toggle: (id) => { const l = byId(id); if (l) setLayer(id, { shown: !l.shown }); },
    pieces: (id) => data(id).pieces.length,
    piecesOf: (id) => data(id).pieces.map((x) => x.piece),
    // all that waits on your screen, bottom first; the Light only with all: the bucket and the
    // light itself go by the drawing
    held: (all = false) => stack().filter((l) => l.shown && (all || l.id !== LIGHT)).flatMap((l) => data(l.id).pieces.map((x) => x.piece)),
    seconds: (id) => Math.ceil(seconds([id], false)),
    sending: (id) => (id ? data(id).outgoing.length > 0 : going.size > 0),
    waitingPicked: () => !!picked(),
    // a layer under Drawing waits, so what's already on Gartic's paper is under it
    sentUnder: () => below().some((l) => count(l) > 0) && ps.inject.count() !== 0,
    // the eraser or the bucket just sent what waited
    sentFirst: () => performance.now() < noticeUntil,
    waiting: waitingPieces,
    // polled by the layout; redraws when the paper moved
    tick() {
      const p = ps.pen.paper();
      const key = p ? [p.rect.left, p.rect.top, p.unit].join('|') : '';
      if (key !== paperKey) { paperKey = key; renderAll(); showSelection(); }
    },
  };
})();
