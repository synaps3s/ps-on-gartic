// Pen engine: pressure, smoothing, tapered ends, symmetry, shapes, curves, effects,
// copy/paste, ghosts, grouped undo. Ported from Gartic Big Canvas 2.20.2.

(() => {
  'use strict';
  const ps = window.PsOnGartic;

  // ----- settings -----

  const S = { sym: false, effect: 'off' }; // not persisted: easy to forget they're on
  const SETTING = {
    pressure: 'penPressure', feel: 'pressureFeel', pmin: 'pressureMin', pmax: 'pressureMax', stab: 'smoothing', axis: 'symmetryAxis', snap: 'perfectShapes',
    taper: 'ends', fine: 'fineTip', ghost: 'ghostColour', ghostDetail: 'ghostDetail', gaps: 'penGaps',
  };
  for (const [k, key] of Object.entries(SETTING)) {
    Object.defineProperty(S, k, { enumerable: true, get: () => ps.settings.get(key), set: (v) => ps.settings.set(key, v) });
  }
  const saveAll = () => {};

  const log = (message, e) => (e ? ps.log.warn('pen', message, e) : ps.log.info('pen', message));

  // the extension's UI lives in one host element
  const isOurs = (el) => !!el && el === ps.ui.host();

  // ----- Gartic: DOM and protocol -----

  const G = {
    // keys 1-5 = the 5 size buttons, 6-9 = hidden bigger sizes
    SIZES: [4, 12, 20, 28, 36, 44, 52, 60, 68],
    // paper: 1516x848 units, shown at half; sizes use these units; all paper shapes are 848 tall
    PAPER_H: 848,
    // button class -> message id, keyCode
    TOOLS: {
      pen: { id: 1, key: 66 }, ers: { id: 2, key: 69 }, lin: { id: 3, key: 76 }, reb: { id: 4, key: 82 },
      ellb: { id: 5, key: 79 }, rec: { id: 6, key: 85 }, ell: { id: 7, key: 67 }, fil: { id: 8, key: 70 },
      dropper: { id: 9, key: 73 }, note: { id: 10, key: 78 },
    },
    // keyCodes Gartic uses: tools, grid (G H), opacity (, .) and `
    KEYS: [66, 69, 70, 76, 82, 85, 79, 67, 73, 78, 71, 72, 188, 190, 192],
    sizeKey: (i) => 49 + i,
    // Buttons stop at 4, but onChangeThickness (React props) takes any size and the
    // game sends and replays it fine (tested 1-3). False if the prop is gone.
    setThickness: (n) => ps.controls.setThickness(n),
    // in its Animation games Gartic shows the dropper and notes instead of the filled shapes and
    // the bucket, and ignores the hidden ones' keys
    SOMETIMES: ['rec', 'ell', 'fil', 'dropper', 'note'],

    book: () => document.querySelector('.draw .book'),      // only there on the drawing screen
    core: () => document.querySelector('.draw .core'),      // the white paper area
    drawing: () => document.querySelector('.draw .core .drawing'),
    canvas: () => document.querySelector('.draw .core .drawingContainer canvas') || document.querySelector('.draw .core canvas'),
    // its ring under the pen: a canvas of its own over the paper
    ring: () => [...(document.querySelector('.draw .core') || { children: [] }).children].find((c) => c.tagName === 'CANVAS' && !c.classList.contains('ps-pen-layer')) || null,
    toolPanel: () => document.querySelector('.draw .tools > div'),
    tool: (cls) => document.querySelector('.draw .tools .tool.' + cls), // also 'undo', 'redo'
    selectedTool: () => document.querySelector('.draw .tools .tool.sel:not(.ps-pen-tool)'),
    sizeButtons: () => [...document.querySelectorAll('.draw .options .thickness')],
    colorInput: () => document.querySelector('.draw .colors input[type=color]'),
    opacityInput: () => document.querySelector('.draw .bxopacity input[type=range]') || document.querySelector('.draw .options input[type=range]'),
    colorsBox: () => document.querySelector('.draw .colors .content'),
    bottomBar: () => document.querySelector('.draw .bottom'),
    // "2/6" drawing counter; not the whole .step, which also holds the players-done badge
    stepCounter: () => document.querySelector('.draw .step > p'),
    prompt: (book) => ['.header h4', '.header h3'].map((s) => { const el = book.querySelector(s); return el ? el.textContent : ''; }),

    isPaper: (el) => ps.gartic.onPaper(el),
    isDrawingArea: (el) => !!(el && el.closest && el.closest('.draw .core .drawing')),
    isDrawScreen: (el) => !!(el && el.closest && el.closest('.draw')),
    isHookTarget: (el) => !!el.closest('.drawing'), // where Gartic adds its mousedown
    sizeButtonOf: (el) => el.closest('.draw .options .thickness'),
    toolButtonOf: (el) => el.closest('.draw .tools .tool'),
    swatchOf: (el) => el.closest('.draw .colors .color'),
    toolClass: (btn) => btn && Object.keys(G.TOOLS).find((c) => btn.classList.contains(c)),
    // styled-jsx classes of a Gartic tool button, reused on ours
    styleClasses: (panel) => {
      const any = panel.querySelector('.tool:not(.ps-pen-tool)');
      return any ? ['tool', ...[...any.classList].filter((c) => c.startsWith('jsx-'))] : null;
    },

    // socket.io: 42[2,7,{t: turn, d, v}] is drawing; d 1 = piece (or redo), 3 = finished
    // piece, 2 = undo (v = piece id). 42[2,15,...] is Done; '2' and '3' are pings.
    isDrawMsg: (d) => typeof d === 'string' && d.startsWith('42[2,7,'),
    isPing: (d) => d === '2' || d === '3',
    readDrawMsg: (d) => JSON.parse(d.slice(2))[2],

    // pen/eraser: first point, then deltas; shapes: two corners
    decodePiece(v) {
      const tool = v[0];
      if (tool === 1 || tool === 2) {
        const [color, size, op] = tool === 1 ? v[2] : ['#ffffff', v[2] / 2, 10];
        const pts = [[v[3], v[4]]];
        for (let i = 5; i + 1 < v.length; i += 2) {
          const [x, y] = pts[pts.length - 1];
          pts.push([x + v[i], y + v[i + 1]]);
        }
        return { tool, color, size, op, pts };
      }
      if (tool >= 3 && tool <= 7 && v.length >= 7) {
        return { tool, color: v[2][0], size: v[2][1], op: v[2][2], pts: [[v[3], v[4]], [v[5], v[6]]] };
      }
      return null;
    },
    toolOfId: (id) => Object.keys(G.TOOLS).find((k) => G.TOOLS[k].id === id),
  };

  // ----- Gartic's mouse handlers -----
  // Gartic ignores untrusted mouse events, so its own handlers are captured and called directly

  // hover: Gartic's mousemove on the paper, the point its zoom goes round
  // rings: the pointermoves on the page, Gartic's drawing its ring under the pen
  const hooks = { down: null, downTarget: null, move: null, hover: null, rings: new Set() };
  // waitFor checks, woken when Gartic re-registers its handlers
  const waiters = new Set();
  let wakeQueued = false;
  function wakeWaiters() {
    if (wakeQueued || !waiters.size) return;
    wakeQueued = true;
    // microtask: Gartic registers several handlers in one go
    Promise.resolve().then(() => {
      wakeQueued = false;
      for (const w of [...waiters]) w();
    });
  }
  let grabMove = false;
  let regCount = 0; // bumped on every mousedown re-registration
  const origAdd = EventTarget.prototype.addEventListener;
  const origRemove = EventTarget.prototype.removeEventListener;
  const pans = new WeakMap(); // Gartic's pan -> what it's given instead, turned back on a turned paper
  const hovers = new WeakMap(); // Gartic's zoom point -> the same, with the point on the straight paper
  const rings = new WeakMap();  // Gartic's ring -> the same, with the point on its straight canvas
  EventTarget.prototype.addEventListener = function (type, fn, opts) {
    try {
      if (type === 'mousedown' && this instanceof Element && G.isHookTarget(this)) {
        hooks.down = fn;
        hooks.downTarget = this;
        regCount++;
        wakeWaiters();
      } else if (grabMove && type === 'mousemove' && this === document) {
        hooks.move = fn;
      } else if (type === 'mousemove' && this instanceof Element && G.isHookTarget(this)) {
        hooks.hover = fn;
        // on a turned or mirrored paper it's given the straight paper's point
        if (typeof fn === 'function') {
          const own = fn;
          if (!hovers.has(own)) hovers.set(own, function (e) { return own.call(this, ps.rotate.hover(e)); });
          fn = hovers.get(own);
        }
      } else if (type === 'pointermove' && this === document && typeof fn === 'function') {
        const own = fn;
        if (!rings.has(own)) rings.set(own, function (e) { return own.call(this, ps.rotate.hover(e, G.ring())); });
        fn = rings.get(own);
        hooks.rings.add(fn);
      } else if (type === 'mousemove' && this === document && typeof fn === 'function' && panMode()) {
        const own = fn;
        if (!pans.has(own)) pans.set(own, function (e) { return own.call(this, ps.rotate.movement(e)); });
        fn = pans.get(own);
      }
    } catch (_) {}
    return origAdd.call(this, type, fn, opts);
  };
  EventTarget.prototype.removeEventListener = function (type, fn, opts) {
    if (type === 'mousedown' && fn === hooks.down) hooks.down = null;
    if (type === 'mousemove' && fn === hooks.hover) hooks.hover = null;
    const pan = type === 'mousemove' && fn && pans.get(fn);
    if (pan) origRemove.call(this, type, pan, opts);
    const hover = type === 'mousemove' && fn && hovers.get(fn);
    if (hover) origRemove.call(this, type, hover, opts);
    const ring = type === 'pointermove' && fn && rings.get(fn);
    if (ring) {
      origRemove.call(this, type, ring, opts);
      hooks.rings.delete(ring);
    }
    return origRemove.call(this, type, fn, opts);
  };

  // ----- sent pieces -----
  // Outgoing pieces this turn (id -> piece), for copy/paste and ghosts. Map order
  // mirrors Gartic's undo stack, newest last. Pacing is done in socket.js.

  const isDraw = G.isDrawMsg;
  const drawn = new Map();
  const drawnAt = new Map(); // id -> seq when it (re)appeared
  let drawnSeq = 0;
  let drawnTurn = null;
  function forgetDrawn() {
    drawn.clear();
    drawnAt.clear();
  }
  function noteSent(d) {
    if (!isDraw(d)) return;
    try {
      const m = G.readDrawMsg(d);
      if (m.t !== drawnTurn) { forgetDrawn(); drawnTurn = m.t; }
      if (m.d === 2) drawn.delete(m.v);
      else if ((m.d === 1 || m.d === 3) && Array.isArray(m.v)) {
        if (!drawn.has(m.v[1])) drawnAt.set(m.v[1], ++drawnSeq);
        drawn.set(m.v[1], m.v);
      }
    } catch (_) {}
  }
  // negative while a waiting layer keeps the pieces
  const sentMark = () => (into ? -1 - heldSeq : drawnSeq);
  // sent since mark and not undone
  const sentSince = (mark) => [...drawn.keys()].filter((id) => drawnAt.get(id) > mark);
  // what Gartic's undo would remove next
  const topPiece = () => { let last = null; for (const id of drawn.keys()) last = id; return last; };
  // already socket.js's paced send
  const pacedSend = WebSocket.prototype.send;
  WebSocket.prototype.send = function (d) {
    if (!G.isPing(d)) noteSent(d);
    return pacedSend.call(this, d);
  };

  // ----- drawing pieces -----
  // A piece is one Gartic line, with one size fixed at pen down. Gartic re-registers
  // its handlers after every line and size change.

  // G.SIZES, with SIZES[0] replaced by the fine tip when it's on
  const SIZES = G.SIZES.slice();

  let curSize = null;   // Gartic's current size
  let userSize = null;  // picked size (max size with pressure)
  let lineSize = null;  // size of a line without pressure

  const buttonIndex = () => G.sizeButtons().findIndex((b) => b.classList.contains('sel'));
  // picked size, fine tip included
  function sizeFromButtons() {
    const i = buttonIndex();
    return i >= 0 ? SIZES[i] : null;
  }
  // Gartic's size per its buttons; none is lit while on the fine tip
  function garticSize() {
    const i = buttonIndex();
    return i >= 0 ? G.SIZES[i] : null;
  }
  // the size the player picked, whatever a tapered line left Gartic at
  const picked = () => userSize || lineSize || sizeFromButtons() || curSize || 12;
  // without onChangeThickness only Gartic's own sizes work (6-9 through its number keys)
  const nearest = (n) => G.SIZES.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a));

  let fineFailed = false; // Gartic refused a custom size: fine tip off till reload
  const fineOn = () => SIZES[0] !== G.SIZES[0];
  const markFine = () => document.documentElement.classList.toggle('ps-pen-fine-now', fineOn() && curSize === SIZES[0]);

  function applyFine() {
    const old = SIZES[0];
    SIZES[0] = !fineFailed && S.fine !== 'off' && !ps.classic() && ps.controls.anySize() ? +S.fine : G.SIZES[0];
    if (SIZES[0] !== old) {
      if (userSize === old) userSize = SIZES[0];
      if (lineSize === old) lineSize = SIZES[0];
      // switch now, so lines Gartic draws on its own match
      if (curSize === old && G.book() && !busy()) setSize(SIZES[0]);
    }
    markFine();
  }

  // Gartic reads keyCode, which a synthetic KeyboardEvent can't set
  function keyEvent(type, code) {
    const ev = new KeyboardEvent(type, { bubbles: true, cancelable: true, altKey: code === 18 && type === 'keydown' });
    Object.defineProperty(ev, 'keyCode', { get: () => code });
    Object.defineProperty(ev, 'which', { get: () => code });
    document.dispatchEvent(ev);
  }
  const pressKey = (code) => { keyEvent('keydown', code); keyEvent('keyup', code); };

  // regCount before an action that makes Gartic re-register; ready() waits past it
  let staleAt = null;

  // bumped every turn; work queued in an older turn is dropped
  let epoch = 0, taskEpoch = 0;
  const live = () => taskEpoch === epoch;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // Space-drag panning in Gartic's zoom sets a 'grab' cursor. Gartic's mouseup can leave it on after
  // Space is let go (pages/draw), so it counts only while something holds Space
  const panMode = () => !!(hooks.downTarget && /grab/.test(hooks.downTarget.style.cursor || ''))
    && (spaceDown || heldWaiting[32] > 0 || !!(ps.zoom && (ps.zoom.hand() || ps.zoom.middle())));
  const zoomed = () => !!(ps.zoom && ps.zoom.level() > 1);
  // held right now (real input), whatever Gartic has been told
  let spaceDown = false, buttonsHeld = 0;
  let tried = false; // a line was tried on the paper: by now Gartic's mousedown should be caught

  // Gartic stopped accepting pieces: stop intercepting so plain drawing still works
  let broken = false, fails = 0;
  function giveUp() {
    broken = true;
    ps.log.error('pen', 'Gartic did not accept our lines: pressure, smoothing and the other pen extras are off until you reload');
    ps.emit('pen-broken');
  }
  const markStale = () => { if (staleAt === null) staleAt = regCount; };

  // A piece added straight to Gartic's data (inject.js). Gartic numbers its own pieces with a
  // counter it raises past the last id only after rendering that data (draw page: useEffect on
  // l.data, before the one adding its mousedown): our next line waits for that re-registration,
  // or it could take an id we've used.
  function injectPiece(pc) {
    const id = ps.inject.piece(pc);
    if (id !== null) staleAt = regCount;
    return id;
  }

  // Woken on Gartic's re-registration instead of polling (saves time per piece);
  // the 25 ms poll covers conditions that don't depend on it.
  async function waitFor(cond, ms) {
    await Promise.resolve();
    if (cond()) return true;
    return new Promise((resolve) => {
      const t0 = performance.now();
      let timer = null;
      const done = (ok) => { waiters.delete(check); clearTimeout(timer); resolve(ok); };
      const check = () => {
        if (cond()) done(true);
        else if (performance.now() - t0 > ms) done(false);
      };
      const tick = () => { check(); if (waiters.has(check)) timer = setTimeout(tick, 25); };
      waiters.add(check);
      timer = setTimeout(tick, 25);
    });
  }

  async function ready() {
    if (staleAt !== null) {
      const at = staleAt;
      await waitFor(() => hooks.down && regCount > at, 1000);
      staleAt = null;
    }
    return !!hooks.down;
  }

  function setSize(size) {
    if (!G.SIZES.includes(size) && !ps.controls.anySize()) size = nearest(size);
    if (size === curSize) return;
    // before the click (Gartic may re-register at once); an older mark would have the old size
    staleAt = regCount;
    const btns = G.sizeButtons();
    // custom size (fine tip, pasted fine line): set directly, else the nearest of Gartic's
    if (!G.SIZES.includes(size)) {
      if (G.setThickness(size)) { curSize = size; markFine(); return; }
      fineFailed = true;
      ps.log.warn('pen', `Gartic did not take line size ${size}, fine tip off until reload`);
      size = nearest(size);
      if (size === curSize) { staleAt = null; applyFine(); return; }
    }
    const i = G.SIZES.indexOf(size);
    // sizes 6-9 have no button, only a number key
    if (i < 5 && btns[i]) btns[i].click();
    else pressKey(G.sizeKey(i));
    curSize = size;
    if (fineFailed) applyFine();
    markFine();
  }

  // Points are kept as they were on screen when taken (ref: canvasInfo() then). Gartic's zoom may
  // move the paper before they're sent: they go to the same spot of the paper, where it is now.
  const sameFrame = (a, b) => a === b || (a.unit === b.unit && a.rect.left === b.rect.left && a.rect.top === b.rect.top);
  function toNow(ref, p) {
    const now = ref && canvasInfo();
    if (!now || sameFrame(ref, now)) return p;
    const k = now.unit / ref.unit;
    return [now.rect.left + (p[0] - ref.rect.left) * k, now.rect.top + (p[1] - ref.rect.top) * k];
  }
  function toRef(ref, p) {
    const now = ref && canvasInfo();
    if (!now || sameFrame(ref, now)) return p;
    const k = ref.unit / now.unit;
    return [ref.rect.left + (p[0] - now.rect.left) * k, ref.rect.top + (p[1] - now.rect.top) * k];
  }

  // x, y on the straight paper (gartic/rotate.js gives Gartic its own idea of them when turned)
  const fakeEvent = (x0, y0, mods, ref = null) => {
    const [x, y] = ps.rotate.forGartic(...toNow(ref, [x0, y0]));
    return fakeEventAt(x, y, mods);
  };
  const fakeEventAt = (x, y, mods) => ({
    clientX: x, clientY: y, button: 0, buttons: 1,
    shiftKey: false, ctrlKey: false, metaKey: false, altKey: false, ...mods,
    preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {},
  });

  let pieceOpen = false;
  let pieceMods = null; // modifier keys; Gartic uses Shift for straight shapes
  let pieceRef = null;  // the open piece's frame, for toNow()
  let downCalled = false;

  // Waiting layers (features/layers.js): while one is picked, or Drawing waits for the layers under it,
  // pieces stay there instead of going to Gartic. toLive(): the eraser or Gartic's bucket is about to work
  // on Gartic's paper.
  // capture: { target(), piece(layer, p, seq), preview(layer, p), group(layer, fromSeq, mark), drop(layer, n),
  //            last(), undo(), redo(mark), forgetRedo(), keepsEraser(layer), toLive(), sealed() }
  let capture = null;
  let into = null;      // waiting layer of the task running now
  let held = null;      // piece being kept: { tool, info, mods, look, pts }
  let heldSeq = 0;      // pieces kept so far, for marks
  let usingTool = null; // borrowing()'s tool, ahead of Gartic's buttons
  const KEEPS = ['pen', 'lin', 'reb', 'ellb', 'rec', 'ell'];
  const wanted = () => (capture ? capture.target() : null);
  // a flip note's frame keeps the eraser too
  const keeps = (tool, layer) => KEEPS.includes(tool) || (tool === 'ers' && !!layer && capture.keepsEraser(layer));

  // Gartic's rounding and Shift (pages/_app module 953: G1, Q5)
  const onPaper = (info, [x, y]) => [Math.round((x - info.rect.left) / info.unit), Math.round((y - info.rect.top) / info.unit)];
  function straight(tool, [x, y], [ox, oy]) {
    const dx = x - ox, dy = y - oy;
    if (tool === 'lin') {
      const a = Math.PI / 4 * Math.round(Math.atan2(dy, dx) / (Math.PI / 4)), r = Math.hypot(dx, dy);
      return [Math.round(ox + Math.cos(a) * r), Math.round(oy + Math.sin(a) * r)];
    }
    const n = Math.max(Math.abs(dx), Math.abs(dy));
    return [ox + Math.sign(dx) * n, oy + Math.sign(dy) * n];
  }
  function holdPiece(size, x, y, mods, ref) {
    const info = ref || canvasInfo();
    const tool = usingTool || G.toolClass(G.selectedTool()) || 'pen';
    if (!info) return false;
    const ci = colorInput(), oi = opacityInput();
    held = { tool, info, mods, look: [ci ? ci.value : '#000000', size, oi ? +oi.value : 10], pts: [onPaper(info, [x, y])] };
    pieceOpen = downCalled = true;
    capture.preview(into, heldPiece(held));
    return true;
  }
  function moveHeld(x, y) {
    let at = onPaper(held.info, [x, y]);
    if (held.tool === 'pen' || held.tool === 'ers') held.pts.push(at);
    else held.pts[1] = held.mods && held.mods.shiftKey ? straight(held.tool, at, held.pts[0]) : at;
    capture.preview(into, heldPiece(held));
  }
  // in Gartic's format: pen and eraser = first point then steps, shapes = two corners; the
  // eraser's look is its width
  function heldPiece(h) {
    const id = G.TOOLS[h.tool].id;
    const line = h.tool === 'pen' || h.tool === 'ers';
    if (!line) return [id, 0, h.look, ...h.pts[0], ...(h.pts[1] || [])];
    const piece = [id, 0, h.tool === 'ers' ? h.look[1] * 2 : h.look, ...h.pts[0]];
    for (let i = 1; i < h.pts.length; i++) piece.push(h.pts[i][0] - h.pts[i - 1][0], h.pts[i][1] - h.pts[i - 1][1]);
    return piece;
  }
  function keepHeld() {
    const h = held;
    held = null;
    pieceOpen = false;
    capture.preview(into, null);
    // Gartic drops filled shapes that weren't dragged
    if (h.pts.length < 2 && (h.tool === 'rec' || h.tool === 'ell')) return;
    capture.piece(into, heldPiece(h), ++heldSeq);
  }

  // apply() runs a moment after the turn changes; catch up now
  function catchUpTurn() {
    if (lastTurn !== null && turnKey(G.book()) !== lastTurn) apply();
  }

  // Gartic pans while Space is held (also for the middle button and the hand): its mousedown would
  // start a pan, which our events (no movementX) leave stuck. Wait for the pan to end; the hand
  // left on with nothing held is put down. Right before the press: a pan can start while we wait.
  async function afterPan() {
    while (hooks.down && panMode() && live()) {
      if (!spaceDown && !buttonsHeld && ps.zoom && ps.zoom.hand()) ps.zoom.setHand(false);
      await waitFor(() => !panMode() || !live(), 250);
    }
    return !!hooks.down && live();
  }

  // x, y in the frame of ref (null: the screen now)
  async function openPiece(size, x, y, mods = null, ref = null) {
    downCalled = false;
    tried = true;
    catchUpTurn();
    if (!live()) return false;
    if (into && keeps(usingTool || G.toolClass(G.selectedTool()) || 'pen', into)) return holdPiece(size, x, y, mods, ref);
    // trust the buttons over curSize
    const shown = garticSize();
    if (shown !== null) curSize = shown;
    // no wait between the last piece and the size change: one ready() covers both
    setSize(size);
    if (!(await ready()) || !(await afterPan())) return false;
    catchUpTurn();
    if (!live()) return false;
    pieceMods = mods;
    pieceRef = ref;
    const press = () => {
      hooks.move = null;
      grabMove = true; // Gartic adds its mousemove inside mousedown
      downCalled = true;
      try { hooks.down.call(hooks.downTarget, fakeEvent(x, y, mods, ref)); }
      finally { grabMove = false; }
      return !!hooks.move;
    };
    pieceOpen = press();
    const tool = selectedTool();
    // Gartic ignores pen down while it thinks a line is open: mouseup and retry once
    if (!pieceOpen && (tool === 'pen' || tool === 'ers') && !panMode()) {
      markStale();
      document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
      if ((await ready()) && (await afterPan()) && live()) pieceOpen = press();
    }
    if (pieceOpen) fails = 0;
    else if ((tool === 'pen' || tool === 'ers') && !panMode() && ++fails >= 3) giveUp();
    return pieceOpen;
  }

  function movePiece(x, y) {
    if (held) { moveHeld(x, y); return; }
    if (pieceOpen && hooks.move) hooks.move(fakeEvent(x, y, pieceMods, pieceRef));
  }

  function closePiece() {
    if (held) { keepHeld(); return; }
    if (!pieceOpen) return;
    pieceOpen = false;
    markStale(); // before the event, as in setSize
    // Gartic's mouseup handler accepts untrusted events
    document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
  }

  async function drawPath(size, pts, ref = null) {
    if (!pts.length || !(await openPiece(size, pts[0][0], pts[0][1], null, ref))) return 0;
    for (let i = 1; i < pts.length; i++) movePiece(pts[i][0], pts[i][1]);
    closePiece();
    return 1;
  }

  function canvasInfo() {
    const c = G.canvas();
    if (!c) return null;
    // the paper as if it weren't turned: all our maths are on the straight paper
    const rect = ps.rotate.layoutRect(c);
    // unit: screen px per paper unit (a size-36 line is 18 px at default zoom)
    return { rect, unit: rect.height / G.PAPER_H };
  }

  // ----- pen effects -----
  // Effects are extra plain lines drawn after pen up (one undo). Rainbow works while
  // drawing; 8-bit is sent as filled rectangles. The rest ignore pressure and tapers:
  // an outline around several pieces comes out lumpy.

  // Gartic's opacity slider goes from 1 to 10
  const GLASS = { body: 3, rim: 8, shine: 7 };
  let glassUserOpacity = null; // opacity before glass changed the slider

  const colorInput = G.colorInput;
  const opacityInput = G.opacityInput;
  const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;

  // native setter + input/change events, so React picks up the value
  function setInput(el, v) {
    if (!el || el.value.toLowerCase() === String(v).toLowerCase()) return;
    staleAt = regCount; // Gartic re-registers its handlers after this
    setValue.call(el, String(v));
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function fxBegin(kind) {
    const ci = colorInput(), oi = opacityInput();
    if (kind === 'glass' && oi && +oi.value !== GLASS.body) { glassUserOpacity = +oi.value; setInput(oi, GLASS.body); }
    return { kind, color: ci ? ci.value : '#000000', opacity: oi ? +oi.value : 10 };
  }

  function glassEnd() {
    if (S.effect === 'glass' || glassUserOpacity === null) return;
    const o = glassUserOpacity;
    glassUserOpacity = null;
    later(() => setInput(opacityInput(), o));
  }

  // #rrggbb, k from -1 (black) to 1 (white)
  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    const ch = (v) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k);
    const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(ch);
    return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
  }

  // even spacing, lightly smoothed
  function resample(pts, step) {
    const out = [pts[0]];
    let carry = 0;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
      const seg = Math.hypot(bx - ax, by - ay);
      let d = step - carry;
      while (d <= seg) { out.push([ax + (bx - ax) * d / seg, ay + (by - ay) * d / seg]); d += step; }
      carry = seg - (d - step);
    }
    const last = pts[pts.length - 1];
    if (Math.hypot(last[0] - out[out.length - 1][0], last[1] - out[out.length - 1][1]) > step / 3) out.push(last);
    return out.map((p, i) => {
      if (i === 0 || i === out.length - 1) return p;
      const a = out[i - 1], b = out[i + 1];
      return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4];
    });
  }

  // tangent and normal per point
  function frames(pts) {
    return pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const t = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
      return { t, n: [-t[1], t[0]] };
    });
  }

  const lineLength = (pts) => pts.reduce((L, p, i) => i ? L + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0, 0);

  function distToSegment([px, py], [ax, ay], [bx, by]) {
    const vx = bx - ax, vy = by - ay, l = vx * vx + vy * vy;
    const t = l ? Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / l)) : 0;
    return Math.hypot(px - ax - t * vx, py - ay - t * vy);
  }

  // Marching squares: closed loops where at(i, j) crosses 0 (negative = inside).
  // Grid point i, j is at x0 + i * h, y0 + j * h; the border must be outside.
  function traceLoops(at, nx, ny, x0, y0, h) {
    // side keys: 'h,i,j' runs right from (i, j), 'v,i,j' runs down
    const cross = (key) => {
      const [k, i, j] = key.split(',');
      const [i2, j2] = k === 'h' ? [+i + 1, +j] : [+i, +j + 1];
      const a = at(+i, +j), b = at(i2, j2), t = a / (a - b);
      return [x0 + (+i + (i2 - i) * t) * h, y0 + (+j + (j2 - j) * t) * h];
    };
    const links = new Map();
    const link = (p, q) => {
      for (const [s, e] of [[p, q], [q, p]]) { if (!links.has(s)) links.set(s, []); links.get(s).push(e); }
    };
    for (let j = 0; j < ny - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        const tl = at(i, j), tr = at(i + 1, j), br = at(i + 1, j + 1), bl = at(i, j + 1);
        const c = (tl < 0 ? 8 : 0) | (tr < 0 ? 4 : 0) | (br < 0 ? 2 : 0) | (bl < 0 ? 1 : 0);
        if (c === 0 || c === 15) continue;
        const T = `h,${i},${j}`, B = `h,${i},${j + 1}`, L = `v,${i},${j}`, R = `v,${i + 1},${j}`;
        const mid = (tl + tr + br + bl) / 4 < 0; // saddle cases 5 and 10
        const cases = {
          1: [[L, B]], 2: [[B, R]], 3: [[L, R]], 4: [[T, R]], 6: [[T, B]], 7: [[T, L]],
          8: [[L, T]], 9: [[T, B]], 11: [[T, R]], 12: [[L, R]], 13: [[B, R]], 14: [[L, B]],
          5: mid ? [[L, T], [B, R]] : [[T, R], [L, B]],
          10: mid ? [[T, R], [L, B]] : [[L, T], [B, R]],
        };
        for (const [p, q] of cases[c]) link(p, q);
      }
    }
    const loops = [];
    const seen = new Set();
    for (const first of links.keys()) {
      if (seen.has(first)) continue;
      const loop = [];
      let prev = null, cur = first;
      while (cur && !seen.has(cur)) {
        seen.add(cur);
        loop.push(cross(cur));
        const next = links.get(cur).find((k) => k !== prev && !seen.has(k));
        prev = cur;
        cur = next;
      }
      if (loop.length >= 3) loops.push(loop);
    }
    return loops;
  }

  // Edge of the lines' shape at distance r, as closed loops (outer + holes). Traced on a
  // distance field: offsetting the polyline folds over in tight bends and crossings.
  function outlines(lines, r) {
    const segs = [];
    for (const l of lines) {
      if (l.length === 1) segs.push([l[0], l[0]]);
      for (let i = 1; i < l.length; i++) segs.push([l[i - 1], l[i]]);
    }
    if (!segs.length || r <= 0) return [];
    // grid capped at ~300k points
    const all = lines.flat();
    let h = Math.max(0.5, r / 6);
    const pad = r + 3 * h;
    const x0 = Math.min(...all.map((p) => p[0])) - pad, y0 = Math.min(...all.map((p) => p[1])) - pad;
    const spanX = Math.max(...all.map((p) => p[0])) + pad - x0, spanY = Math.max(...all.map((p) => p[1])) + pad - y0;
    while ((spanX / h + 3) * (spanY / h + 3) > 300000) h *= 1.25;
    const nx = Math.ceil((spanX + 3 * h) / h) + 1, ny = Math.ceil((spanY + 3 * h) / h) + 1;
    // distance - r per grid point
    const far = 4 * h;
    const v = new Float32Array(nx * ny).fill(far);
    for (const [a, b] of segs) {
      const i0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - r - far - x0) / h));
      const i1 = Math.min(nx - 1, Math.ceil((Math.max(a[0], b[0]) + r + far - x0) / h));
      const j0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - r - far - y0) / h));
      const j1 = Math.min(ny - 1, Math.ceil((Math.max(a[1], b[1]) + r + far - y0) / h));
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) {
          const d = distToSegment([x0 + i * h, y0 + j * h], a, b) - r;
          if (d < v[j * nx + i]) v[j * nx + i] = d;
        }
      }
    }
    const loops = traceLoops((i, j) => v[j * nx + i], nx, ny, x0, y0, h);
    // biggest first; drop specks where two parts of the line touch
    const area = (l) => Math.abs(l.reduce((s, p, k) => { const q = l[(k + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
    return loops
      .map((l) => ({ l, a: area(l) }))
      .filter((o) => o.a > r * r * 0.5)
      .sort((p, q) => q.a - p.a)
      .map(({ l }) => { const pts = resample([...l, l[0]], Math.max(2, Math.min(4, r / 2))); pts[pts.length - 1] = pts[0]; return pts; });
  }

  // glass shine: streak on the side facing top-left
  function shine(line, off) {
    if (line.length < 2 || lineLength(line) < off) {
      return [[line[0][0] - off * 0.7, line[0][1] - off * 0.7]];
    }
    const pts = resample(line, 4);
    const fr = frames(pts);
    const N = pts.length;
    const lit = (f) => (-f.n[0] - f.n[1]) * Math.SQRT1_2; // how much a side faces top-left
    // total turning angle (a closed shape is a full turn)
    let turn = 0;
    for (let i = 1; i < N; i++) {
      const a = fr[i - 1].t, b = fr[i].t;
      turn += Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]);
    }
    let side, idx;
    if (Math.abs(turn) > 1.5 * Math.PI) {
      // ring: outside only, on the longest stretch facing top-left
      const c = [pts.reduce((s, p) => s + p[0], 0) / N, pts.reduce((s, p) => s + p[1], 0) / N];
      side = pts.reduce((s, p, i) => s + (p[0] - c[0]) * fr[i].n[0] + (p[1] - c[1]) * fr[i].n[1], 0) >= 0 ? 1 : -1;
      // closed (ends meet): the stretch may go past the start
      const closed = Math.hypot(pts[0][0] - pts[N - 1][0], pts[0][1] - pts[N - 1][1]) < off * 4;
      let best = [], run = [];
      for (let k = 0; k < (closed ? 2 * N : N); k++) {
        const i = k % N;
        if (lit(fr[i]) * side > 0.35 && run.length < N) run.push(i); else run = [];
        if (run.length > best.length) best = run.slice();
      }
      idx = best.length >= 2 ? best : [0, 1];
    } else {
      // one side for the whole line, so the shine doesn't jump across
      side = fr.reduce((a, f) => a + lit(f), 0) >= 0 ? 1 : -1;
      const from = Math.floor(N * 0.15), to = Math.max(from + 2, Math.ceil(N * 0.85));
      idx = Array.from({ length: to - from }, (_, k) => from + k);
    }
    const streak = idx.map((i) => [pts[i][0] + fr[i].n[0] * off * side, pts[i][1] + fr[i].n[1] * off * side]);
    // drop points folded over the line in tight bends; keep the longest clean run
    const segs = pts.slice(1).map((q, i) => [pts[i], q]);
    const clean = (p) => segs.every(([a, b]) => distToSegment(p, a, b) > off * 0.75);
    let best = [], run = [];
    for (const p of streak) {
      if (clean(p)) run.push(p); else run = [];
      if (run.length > best.length) best = run;
    }
    return best.length >= 2 ? best : streak.slice(0, 1);
  }

  // rainbow colours, constant lightness
  function hueOf(hex) {
    const n = parseInt(hex.slice(1), 16);
    const r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    if (d < 0.15) return 0; // greyish: start from red
    const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return (h * 60 + 360) % 360;
  }
  function hueHex(h) {
    const f = (n) => {
      const k = (n + h / 30) % 12;
      const v = 0.5 - 0.45 * Math.max(-1, Math.min(k - 3, 9 - k, 1));
      return Math.round(v * 255).toString(16).padStart(2, '0');
    };
    return '#' + f(0) + f(8) + f(4);
  }
  const RAINBOW_HUE = 40;    // degrees per colour step
  const RAINBOW_STEP = 0.06; // fraction of paper width per colour step

  function paint(color, opacity) {
    setInput(colorInput(), color);
    setInput(opacityInput(), opacity);
  }

  // Gartic has this tool here (see G.SOMETIMES)
  const canUse = (cls) => !G.SOMETIMES.includes(cls) || !!G.tool(cls);

  // Borrow Gartic's tool, colour, opacity and size for fn(use), restoring them even on
  // error or turn end. color/op: values to restore; size:false: leave the size alone.
  // use(tool) is false if Gartic doesn't have that tool here: leave that piece out.
  let borrowedTool = false; // lines started meanwhile are pen lines
  async function borrowing(fn, { color, op, size = true } = {}) {
    const ci = colorInput(), oi = opacityInput();
    const back = {
      tool: G.toolClass(G.selectedTool()),
      color: color ?? (ci && ci.value),
      op: op ?? (oi && oi.value),
      size: lineSize || curSize,
    };
    let tool = back.tool, missing = null;
    const use = (cls) => {
      if (!cls || cls === tool) return true;
      if (!canUse(cls)) { missing = cls; return false; }
      tool = usingTool = cls;
      staleAt = regCount; // Gartic re-registers its handlers after this
      pressKey(G.TOOLS[cls].key);
      return true;
    };
    const was = borrowedTool, wasUsing = usingTool;
    borrowedTool = true;
    usingTool = tool;
    try {
      return await fn(use);
    } finally {
      const switched = tool !== back.tool;
      use(back.tool);
      usingTool = wasUsing;
      if (back.color) paint(back.color, back.op);
      if (size && back.size) setSize(back.size);
      // Gartic shows the restored tool late; until then a quick tap would go out as a plain pen dot
      if (switched && back.tool) await waitFor(() => G.toolClass(G.selectedTool()) === back.tool, 500);
      borrowedTool = was;
      if (missing) log('Gartic has no ' + missing + ' tool in this game: those pieces were left out');
    }
  }

  // 8-bit: cells the line passes through (4-connected), merged into rectangles
  function pixelRects(pts, cell, ox, oy) {
    const cells = [];
    const add = (i, j) => {
      const last = cells[cells.length - 1];
      if (last && last[0] === i && last[1] === j) return;
      if (last && last[0] !== i && last[1] !== j) cells.push([i, last[1]]);
      cells.push([i, j]);
    };
    const at = ([x, y]) => add(Math.floor((x - ox) / cell), Math.floor((y - oy) / cell));
    at(pts[0]);
    for (let k = 1; k < pts.length; k++) {
      const [ax, ay] = pts[k - 1], [bx, by] = pts[k];
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (cell / 4)));
      for (let m = 1; m <= n; m++) at([ax + (bx - ax) * m / n, ay + (by - ay) * m / n]);
    }
    // runs along each row...
    const rows = new Map();
    cells.forEach(([i, j], n) => { if (!rows.has(j)) rows.set(j, new Map()); if (!rows.get(j).has(i)) rows.get(j).set(i, n); });
    const runs = [];
    for (const [j, row] of rows) {
      const is = [...row.keys()].sort((a, b) => a - b);
      let start = 0;
      for (let k = 1; k <= is.length; k++) {
        if (k < is.length && is[k] === is[k - 1] + 1) continue;
        const order = Math.min(...is.slice(start, k).map((i) => row.get(i)));
        runs.push({ i0: is[start], i1: is[k - 1], j0: j, j1: j, order });
        start = k;
      }
    }
    // ...then merge runs stacked exactly on top of each other: the server rate-limits pieces
    runs.sort((a, b) => a.i0 - b.i0 || a.i1 - b.i1 || a.j0 - b.j0);
    const merged = [];
    for (const r of runs) {
      const last = merged[merged.length - 1];
      if (last && last.i0 === r.i0 && last.i1 === r.i1 && last.j1 + 1 === r.j0) { last.j1 = r.j1; last.order = Math.min(last.order, r.order); }
      else merged.push({ ...r });
    }
    // in drawing order
    merged.sort((a, b) => a.order - b.order);
    return merged.map((r) => [ox + r.i0 * cell, oy + r.j0 * cell, ox + (r.i1 + 1) * cell, oy + (r.j1 + 1) * cell]);
  }

  const PIXEL_MIN = 12; // smallest 8-bit pixel, in Gartic size units

  // grid anchored at the paper's corner, so all lines share it
  function pixelGrid(s) {
    const info = s.ref || canvasInfo();
    if (!info) return null;
    // small cells cost many more pieces
    return { info, cell: Math.max(PIXEL_MIN, s.psize) * info.unit, ox: info.rect.left, oy: info.rect.top };
  }

  function drawPixelPreview(s) {
    clearPending();
    const g = pixelGrid(s);
    const ctx = g && overlay('ps-pen-pending', s.ref);
    if (!ctx) return;
    ctx.save();
    ctx.fillStyle = previewColor();
    const lines = [s.pixel, ...(S.sym ? mirrorFns(g.info).map((f) => s.pixel.map(f)) : [])];
    lines.forEach((l, k) => {
      ctx.globalAlpha = k ? 0.5 : 1;
      for (const [x0, y0, x1, y1] of pixelRects(l, g.cell, g.ox, g.oy)) ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    });
    ctx.restore();
  }

  // its grid on your screen while it's picked, as big as the size: where its pixels go
  let cellsKey = '';
  function showCells() {
    const info = canvasInfo(), ov = layers['ps-pen-cells'];
    const on = S.effect === 'pixel' && mode === 'draw' && !!info && G.toolClass(G.selectedTool()) === 'pen';
    const size = lineSize !== null ? lineSize : curSize || 12;
    const r = info && info.rect;
    // a new turn's paper: drawn again
    const key = on ? [r.left, r.top, r.width, r.height, size, window.devicePixelRatio, !!ov && ov.parentNode === G.core()].join('|') : '';
    if (key === cellsKey) return;
    cellsKey = key;
    const ctx = (on || ov) && overlay('ps-pen-cells');
    if (!ctx) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
    if (!on) return;
    const g = pixelGrid({ psize: size });
    const right = r.left + r.width, bottom = r.top + r.height;
    ctx.save();
    ctx.beginPath();
    for (let x = g.ox; x <= right + 0.5; x += g.cell) { ctx.moveTo(x, r.top); ctx.lineTo(x, bottom); }
    for (let y = g.oy; y <= bottom + 0.5; y += g.cell) { ctx.moveTo(r.left, y); ctx.lineTo(right, y); }
    // grey: seen on white and on dark
    ctx.strokeStyle = 'rgba(128, 128, 128, .38)';
    ctx.lineWidth = 1 / (window.devicePixelRatio || 1);
    ctx.stroke();
    ctx.restore();
  }

  async function drawPixels(s) {
    const g = pixelGrid(s);
    if (!g || !s.pixel.length) return 0;
    const fns = [(p) => p, ...(S.sym ? mirrorFns(g.info) : [])];
    if (!canUse('rec')) {
      // no filled rectangle in Gartic's Animation: plain lines, not nothing
      log('8-bit needs Gartic\'s filled rectangle, which this game has not: drawn as a plain line');
      let n = 0;
      for (const f of fns) if (live()) n += await drawPath(s.psize, s.pixel.map(f), g.info);
      clearPending();
      return n;
    }
    const rects = fns.flatMap((f, k) => {
      if (!k) return pixelRects(s.pixel, g.cell, g.ox, g.oy);
      if (f.odd) return pixelRects(s.pixel.map(f), g.cell, g.ox, g.oy);
      // mirror the rectangles so the cells stay square
      return pixelRects(s.pixel, g.cell, g.ox, g.oy).map(([x0, y0, x1, y1]) => {
        const [a, b] = [f([x0, y0]), f([x1, y1])];
        return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])];
      });
    });
    let n = 0;
    try {
      await borrowing(async (use) => {
        if (!use('rec')) return; // Gartic's filled rectangle
        // grown by 0.3 so neighbours leave no gap
        for (const [x0, y0, x1, y1] of rects) {
          if (!live()) break;
          n += await drawPath(curSize || 12, [[x0 - 0.3, y0 - 0.3], [x1 + 0.3, y1 + 0.3]], g.info);
        }
      }, { size: false });
    } finally {
      clearPending();
    }
    return n;
  }

  // ASCII (pen/ascii.js): points [x, y, weight], the weight is how hard the pen presses or, with
  // a mouse, how slowly it goes (paper units a ms: ASCII_SLOW and under is full, ASCII_FAST light)
  const ASCII_SLOW = 0.15, ASCII_FAST = 2.5;
  function asciiAdd(s, x, y, p) {
    const a = s.ascii, now = performance.now();
    if (S.pressure && realPressure(s.type, p)) a.w = Math.pow(Math.min(1, Math.max(0, p)), (FEEL_CURVE[S.feel] || 2) / 2);
    else {
      const last = a.pts[a.pts.length - 1], info = s.ref || canvasInfo();
      if (last && info) a.run += Math.hypot(x - last[0], y - last[1]) / info.unit;
      // the events of one frame come together: the speed over a few of them
      const dt = now - a.t;
      if (dt >= 12) {
        const w = 1 - Math.min(1, Math.max(0, (a.run / dt - ASCII_SLOW) / (ASCII_FAST - ASCII_SLOW)));
        a.w += (w - a.w) * 0.35;
        a.run = 0;
        a.t = now;
      }
    }
    a.pts.push([x, y, a.w]);
  }
  const asciiGrid = (s, info) => ps.ascii.grid(s.psize, info.unit, info.rect.left, info.rect.top);
  const asciiCopies = (pts, info) => [pts, ...(S.sym ? mirrorFns(info).map((f) => pts.map((q) => [...f(q), q[2]])) : [])];
  // a perfect shape: its points, as heavy as the line was on average
  const asciiShape = (s, pts) => { const a = s.ascii.pts, w = a.reduce((t, q) => t + q[2], 0) / (a.length || 1); return pts.map(([x, y]) => [x, y, w]); };

  function drawAsciiPreview(s, pts = s.ascii.pts) {
    clearPending();
    const info = s.ref || canvasInfo();
    const ctx = info && overlay('ps-pen-pending', s.ref);
    if (!ctx || !pts.length) return;
    const g = asciiGrid(s, info);
    ctx.save();
    ctx.strokeStyle = previewColor();
    asciiCopies(pts, info).forEach((l, k) => {
      ctx.globalAlpha = (k ? 0.5 : 1) * (s.fx.opacity / 10);
      ps.ascii.draw(ctx, ps.ascii.lines(l, g), g.pen * info.unit);
    });
    ctx.restore();
  }

  async function drawAscii(s) {
    const info = s.ref || canvasInfo();
    if (!info || !s.ascii.pts.length) return 0;
    const g = asciiGrid(s, info);
    const list = asciiCopies(s.ascii.pts, info).flatMap((l) => ps.ascii.lines(l, g));
    let n = 0;
    try {
      // the characters' own width, then the picked size back
      await borrowing(async () => {
        for (const l of list) {
          if (!live()) break;
          n += await drawPath(g.pen, l, info);
        }
      });
    } finally {
      clearPending();
    }
    log('ASCII: ' + n + ' pieces');
    return n;
  }

  async function drawEffect(s) {
    const info = s.ref || canvasInfo();
    const fx = s.fx;
    if (fx.kind === 'pixel') return drawPixels(s);
    if (fx.kind === 'ascii') return drawAscii(s);
    if (!info || !s.pieces.length) return 0;
    const size = s.pieces[0].size;
    const line = s.pieces.flatMap((pc, i) => (i ? pc.pts.slice(1) : pc.pts));
    const lines = [line, ...(S.sym ? mirrorFns(info).map((f) => line.map(f)) : [])];
    const W = size * info.unit; // line width, screen px
    let n = 0;
    const each = async (sz, fn) => { for (const l of lines) { if (!live()) return; n += await drawPath(sz, fn(l), info); } };
    // one outline for all lines incl. mirrors, so no edge crosses another line
    const edge = async (sz, r) => { for (const l of outlines(lines, r)) { if (!live()) return; n += await drawPath(sz, l, info); } };

    // every part in proportion to the size, at any size (they went by Gartic's sizes, and glass
    // and outline did nothing on thin lines)
    if (fx.kind === 'glass') {
      const rim = Math.max(1, Math.round(size / 5));
      paint(shade(fx.color, -0.45), GLASS.rim);
      await edge(rim, Math.max(rim * info.unit / 2, W / 2 - rim * info.unit / 2));
      paint('#ffffff', GLASS.shine);
      await each(Math.max(1, Math.round(size / 4)), (l) => shine(l, W * 0.24));
    } else if (fx.kind === 'neon') {
      paint(fx.color, 2);
      await each(Math.min(100, Math.round(size * 2)), (l) => l);
      paint(shade(fx.color, 0.75), 10);
      await each(Math.max(1, Math.round(size * 0.4)), (l) => l);
    } else if (fx.kind === 'outline') {
      const o = Math.max(1, Math.round(size / 3));
      paint(shade(fx.color, -0.8), 10);
      await edge(o, W / 2);
    } else if (fx.kind === 'shadow') {
      // the shadow lands on top of the line, so the line is redrawn over it
      const d = Math.max(3, W * 0.3);
      paint('#000000', 3);
      await each(size, (l) => l.map(([x, y]) => [x + d, y + d]));
      paint(fx.color, fx.opacity);
      await each(size, (l) => l);
    }
    return n; // colour is restored in strokeEnd
  }

  // ----- symmetry -----
  // mirrored copies are drawn after pen up (Gartic draws one line at a time)

  function mirrorFns(info = canvasInfo()) {
    if (!info) return [];
    const r = info.rect;
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const mx = ([x, y]) => [2 * cx - x, y];
    const my = ([x, y]) => [x, 2 * cy - y];
    const mxy = ([x, y]) => [2 * cx - x, 2 * cy - y];
    if (S.axis === 'k6' || S.axis === 'k8') {
      // kaleidoscope: k6 = 3 rotations of 120 deg, k8 = 4 of 90, each also mirrored
      const n = S.axis === 'k6' ? 3 : 4;
      const out = [];
      for (let k = 0; k < n; k++) {
        const a = (2 * Math.PI * k) / n, c = Math.cos(a), s = Math.sin(a);
        const turn = (x, y) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
        // non-right-angle copies can't keep 8-bit cells on the grid: re-pixelated
        const odd = n === 3 && k > 0;
        if (k) out.push(Object.assign(([x, y]) => turn(x, y), { odd }));
        out.push(Object.assign(([x, y]) => turn(2 * cx - x, y), { odd }));
      }
      return out;
    }
    if (S.axis === 'h') return [my];
    if (S.axis === 'both') return [mx, my, mxy];
    return [mx];
  }

  async function drawMirrors(pieces, ref = null) {
    if (!S.sym) return 0;
    let n = 0;
    for (const f of mirrorFns(ref || canvasInfo())) {
      for (const pc of pieces) {
        if (pc.color) setInput(colorInput(), pc.color); // rainbow
        n += await drawPath(pc.size, pc.pts.map(f), ref);
      }
    }
    return n;
  }

  // ----- preview layers (local only) -----

  // canvases by id; 'ps-pen-pending' holds the unsent taper tail
  const layers = {};

  // ref: drawn in that frame (see toNow)
  function overlay(id = 'ps-pen-overlay', ref = null) {
    const core = G.core();
    if (!core) return null;
    let ov = layers[id];
    if (!ov || ov.parentNode !== core) {
      ov = layers[id] = ov || document.createElement('canvas');
      ov.id = id;
      ov.className = 'ps-pen-layer';
      core.appendChild(ov);
    }
    // client coordinates at any zoom
    // inside the paper's frame, which turns with it: drawn as on the straight paper
    const r = ps.rotate.layoutRect(core);
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, Math.round(r.width * dpr));
    const h = Math.max(1, Math.round(r.height * dpr));
    if (ov.width !== w || ov.height !== h) { ov.width = w; ov.height = h; }
    const ctx = ov.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, -r.left * dpr, -r.top * dpr);
    const now = ref && canvasInfo();
    if (now && !sameFrame(ref, now)) {
      const k = now.unit / ref.unit;
      ctx.transform(k, 0, 0, k, now.rect.left - ref.rect.left * k, now.rect.top - ref.rect.top * k);
    }
    return ctx;
  }

  function previewColor() {
    const sel = G.selectedTool();
    if (sel && sel.classList.contains('ers')) return 'rgba(255,255,255,.8)';
    const inp = G.colorInput();
    return inp ? inp.value : '#000';
  }

  // also redraws the symmetry guides
  function clearPreview() {
    clearSolid();
    const ctx = overlay();
    if (!ctx) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
    const info = canvasInfo();
    if (!S.sym || !info) return;
    const r = info.rect;
    ctx.save();
    ctx.strokeStyle = 'rgba(110, 70, 213, .55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    if (S.axis === 'k6' || S.axis === 'k8') {
      ctx.rect(r.left, r.top, r.width, r.height);
      ctx.clip();
      const n = S.axis === 'k6' ? 3 : 4, R = Math.hypot(r.width, r.height) / 2;
      for (let k = 0; k < n; k++) {
        const a = Math.PI / 2 + (Math.PI * k) / n;
        ctx.moveTo(cx - Math.cos(a) * R, cy - Math.sin(a) * R);
        ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
      }
      ctx.moveTo(cx + r.height / 2, cy);
      ctx.arc(cx, cy, r.height / 2, 0, 2 * Math.PI);
    } else {
      if (S.axis !== 'h') { ctx.moveTo(cx, r.top); ctx.lineTo(cx, r.bottom); }
      if (S.axis !== 'v') { ctx.moveTo(r.left, cy); ctx.lineTo(r.right, cy); }
    }
    ctx.stroke();
    ctx.restore();
  }

  function clearPending() {
    const ctx = layers['ps-pen-pending'] && overlay('ps-pen-pending');
    if (!ctx) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
  }

  function previewLine(pts, size, alpha, ctx = null, ref = null) {
    ctx = ctx || overlay('ps-pen-overlay', ref);
    const info = ref || canvasInfo();
    if (!ctx || !info || pts.length < 1) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = previewColor();
    // Gartic draws the eraser twice as wide as its size
    const ers = G.toolClass(G.selectedTool()) === 'ers';
    ctx.lineWidth = Math.max(1, size * info.unit * (ers ? 2 : 1));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    if (pts.length === 1) ctx.lineTo(pts[0][0] + 0.1, pts[0][1]);
    ctx.stroke();
    ctx.restore();
  }

  // ----- strokes: pressure, stabilizer, symmetry -----
  // A pressure size change ends the piece and starts a new one at the same point;
  // Gartic's round caps hide the joins.

  // pressure exponent; 1 (linear) was too twitchy
  const FEEL_CURVE = { low: 3.0, medium: 2.0, high: 1.2 };

  // share of the way to the pen per step; smaller = smoother, more lag
  const STAB_PULL = { off: 1, low: 0.45, medium: 0.25, high: 0.12 };

  // the sizes a stroke goes through, from thin to thick: any size, not only Gartic's buttons
  // (Gartic takes any width), at most `most` steps; every step is a new piece, so not too many
  function steps(lo, hi, most) {
    lo = Math.max(1, Math.round(lo));
    hi = Math.max(lo, Math.round(hi));
    const n = Math.min(most, hi - lo + 1);
    if (n <= 1) return [ps.controls.anySize() ? hi : nearest(hi)];
    const list = Array.from({ length: n }, (_, i) => Math.round(lo + ((hi - lo) * i) / (n - 1)));
    return [...new Set(ps.controls.anySize() ? list : list.map(nearest))];
  }

  // pressure goes from pressureMin to pressureMax per cent of the picked size (Settings › Pen)
  function sizeRange(top = picked()) {
    const min = Math.max(1, Math.min(100, +S.pmin || 20)), max = Math.max(min, Math.min(100, +S.pmax || 100));
    return steps((top * min) / 100, (top * max) / 100, 8);
  }

  // pressure 0..1 -> size, sticky around current to avoid flicker
  function sizeFor(p, current, top) {
    const range = sizeRange(top);
    const f = Math.pow(Math.min(1, Math.max(0, p)), FEEL_CURVE[S.feel]) * (range.length - 1);
    const ci = range.indexOf(current);
    if (ci >= 0 && Math.abs(f - ci) < 0.75) return current;
    return range[Math.round(f)];
  }

  let stroke = null;
  // one entry per action (line + mirrors + effects, curve, paste): its piece ids, for undo
  let groups = [];
  let redoGroups = [];
  let redoOrder = []; // 'live' or 'wait', newest last
  function newAction() {
    redoGroups = [];
    redoOrder = [];
    if (capture) capture.forgetRedo();
  }

  // Chrome on Mac can report a tablet pen as "mouse"; a real mouse always reports
  // exactly 0.5 while pressed, so anything else is a pen (or a Force Touch trackpad)
  const realPressure = (type, p) => type === 'pen' || (type === 'mouse' && p > 0 && p !== 0.5);

  let lastInput = null; // last line's pointer input, for the menu

  // Tapered ends: the last taper length is held back (preview only) until the pen moves
  // on, or tapered down on pen up. One piece per size step, at most 5.
  // [share of canvas width, line widths], whichever is longer
  const TAPER_LEN = { off: [0, 0], short: [0.03, 4], long: [0.06, 8] };

  // from a quarter of the size up to it, any size (it went only by Gartic's buttons before)
  function taperLevels(full) {
    if (!full || full <= 2) return [full];
    return steps(Math.max(1, full / 4), full, 5);
  }

  // size cap at distance d along a line of length L
  function endCap(t, d, L) {
    if (L < t.D / 3) return Infinity; // dot or tiny flick: full size
    const len = Math.min(t.D, L / 2);
    return taperCap(t, Math.min(d, L - d) / len);
  }

  // f: 0 at the tip, 1 a full taper length in
  function taperCap(t, f) {
    if (f >= 1) return Infinity;
    return t.levels[Math.min(t.levels.length - 1, Math.floor(Math.max(0, f) * t.levels.length))];
  }

  // ref: canvasInfo() when the pen went down; the stroke's points are in its frame
  async function strokeStart(x, y, p, type, tool, rush, plain = null, ref = null, rule = null) {
    if (curSize === null) curSize = sizeFromButtons() || 12;
    if (!ref) ref = canvasInfo();
    newAction();
    // plain: an ordinary Gartic line (other tool, Alt, right button) queued behind ours; drawn as is,
    // in the picked size (Gartic may still be on a tapered end's)
    if (plain) {
      stroke = { plain, ref, mark: sentMark(), usePressure: false, psize: picked(), size: null, lastCap: Infinity,
        x, y, sx: x, sy: y, raw: [x, y], p, points: 0, pieces: [], opened: false, dead: false,
        type, pMin: p, pMax: p, taper: null };
      await send(x, y, p, Infinity);
      return;
    }
    const fx = S.effect !== 'off' && tool === 'pen' ? fxBegin(S.effect) : null;
    const even = !!fx && fx.kind !== 'rainbow';
    const usePressure = !even && S.pressure && realPressure(type, p);
    const info = ref;
    if (lineSize === null) lineSize = curSize;
    const top = picked(); // pressure goes up to the picked size
    const full = usePressure ? top : lineSize;
    const [share, widths] = TAPER_LEN[S.taper];
    const D = tool === 'pen' && !even && !rush && info && share ? Math.max(share * info.rect.width, widths * full * info.unit) : 0;
    const op = ps.controls.opacity();
    const solid = !fx && tool === 'pen' && op < 10 && !!ps.brushes && (D > 0 || usePressure || (S.pressure && type === 'mouse'))
      ? { op, colour: ps.controls.colour().toLowerCase() } : null;
    stroke = {
      ref,
      mark: sentMark(),     // pieces sent after this are this line's
      fx, even,
      rainbow: fx && fx.kind === 'rainbow' && info ? { hue: hueOf(fx.color), dist: 0, step: RAINBOW_STEP * info.rect.width } : null,
      pixel: fx && fx.kind === 'pixel' ? [[x, y]] : null, // 8-bit points, drawn on pen up
      ascii: fx && fx.kind === 'ascii' ? { pts: [], w: 0.5, t: performance.now(), run: 0 } : null, // the same, with how heavy
      usePressure, top,
      psize: usePressure ? sizeFor(p, null, top) : lineSize, // size from pressure alone
      size: null,           // current piece's size
      lastCap: Infinity,
      x, y,                 // last point sent to Gartic
      sx: x, sy: y,         // stabilizer position
      raw: [x, y], p,       // actual pen position
      points: 0,
      pieces: [],
      opened: false,
      dead: false,
      plain: null,
      solid,                // see-through, its size changing: sent at pen up as one fill (solidPieces)
      tool,
      trail: [[x, y]],      // raw path, for shape snapping
      snap: null,           // snapped shape, if any
      rule,                 // along a perspective guide: paper point -> the point on it
      type, pMin: p, pMax: p,
      taper: D > 0 ? {
        D, levels: taperLevels(full),
        buf: [[x, y, p, 0]],  // held-back points: x, y, pressure, distance
        dist: 0, last: [x, y],
      } : null,
    };
    if (stroke.pixel) drawPixelPreview(stroke);
    else if (stroke.ascii) { asciiAdd(stroke, x, y, p); drawAsciiPreview(stroke); }
    else if (!stroke.taper) await send(x, y, p, Infinity);
    if (solid && stroke) drawSolid(stroke);
  }

  // cap: max size at this point (taper)
  async function send(x, y, p, cap) {
    const s = stroke;
    if (!s || s.dead) return;
    if (s.usePressure) s.psize = sizeFor(p, s.psize, s.top);
    const want = Math.min(s.psize, cap);
    if (!s.opened) {
      s.opened = true;
      if (s.solid) {
        s.size = want;
        s.lastCap = cap;
        s.x = x;
        s.y = y;
        s.pieces.push({ size: want, pts: [[x, y]] });
        return;
      }
      if (!(await openPiece(want, x, y, s.plain, s.ref))) {
        // no-drag tools (bucket) act on mousedown
        if (s.plain && downCalled && selectedTool() === 'other') s.pieces.push({ size: want, pts: [[x, y]] });
        s.dead = true;
        return;
      }
      s.size = want;
      s.lastCap = cap;
      s.x = x;
      s.y = y;
      s.pieces.push({ size: want, pts: [[x, y]], color: s.rainbow ? s.fx.color : null });
      if (S.sym && !s.plain) for (const f of mirrorFns(s.ref)) previewLine([f([x, y])], want, 0.5, null, s.ref);
      return;
    }
    const rb = s.rainbow;
    let recolor = null;
    if (rb) {
      rb.dist += Math.hypot(x - s.x, y - s.y);
      if (rb.dist >= rb.step && s.points >= 1) { rb.dist = 0; rb.hue = (rb.hue + RAINBOW_HUE) % 360; recolor = hueHex(rb.hue); }
    }
    // pressure changes wait for 2 points (avoids piles of tiny pieces); taper steps don't
    if (recolor || (want !== s.size && (s.points >= 2 || cap !== s.lastCap))) {
      if (!s.solid) {
        closePiece();
        if (recolor) setInput(colorInput(), recolor);
        if (!(await openPiece(want, s.x, s.y, null, s.ref))) { s.dead = true; return; }
      }
      s.size = want;
      s.points = 0;
      s.pieces.push({ size: want, pts: [[s.x, s.y]], color: rb ? colorInput().value : null });
    }
    s.lastCap = cap;
    if (!s.solid) {
      movePiece(x, y);
      if (S.sym && !s.plain) for (const f of mirrorFns(s.ref)) previewLine([f([s.x, s.y]), f([x, y])], s.size, 0.5, null, s.ref);
    }
    s.x = x;
    s.y = y;
    s.points++;
    s.pieces[s.pieces.length - 1].pts.push([x, y]);
  }

  // point after the stabilizer
  async function feed(x, y, p) {
    const s = stroke;
    if (!s || s.dead) return;
    const t = s.taper;
    if (!t) { await send(x, y, p, Infinity); return; }
    const [lx, ly] = t.last;
    const seg = Math.hypot(x - lx, y - ly);
    if (seg < 0.5) return;
    // subdivide long jumps so taper steps land in place
    const n = Math.ceil(seg / (t.D / 4));
    for (let i = 1; i <= n; i++) {
      t.dist += seg / n;
      t.buf.push([lx + (x - lx) * i / n, ly + (y - ly) * i / n, p, t.dist]);
    }
    t.last = [x, y];
    // points a taper length behind the pen are final (after 2 lengths: short lines taper shorter)
    if (t.dist >= 2 * t.D) {
      while (t.buf.length && t.dist - t.buf[0][3] >= t.D) {
        const [bx, by, bp, d] = t.buf.shift();
        await send(bx, by, bp, taperCap(t, d / t.D));
      }
    }
    drawPending();
  }

  // preview of the held-back tail, tapered as if the pen lifted now
  function drawPending() {
    const s = stroke;
    clearPending();
    if (!s || s.solid || !s.taper || !s.taper.buf.length) return;
    const ctx = overlay('ps-pen-pending', s.ref);
    if (!ctx) return;
    const t = s.taper;
    const fns = S.sym ? mirrorFns(s.ref) : [];
    let prev = s.opened ? [s.x, s.y] : null;
    for (const [x, y, p, d] of t.buf) {
      const size = Math.min(s.usePressure ? sizeFor(p, s.psize, s.top) : s.psize, endCap(t, d, t.dist));
      const pts = prev ? [prev, [x, y]] : [[x, y]];
      previewLine(pts, size, 1, ctx, s.ref);
      for (const f of fns) previewLine(pts.map(f), size, 0.5, ctx, s.ref);
      prev = [x, y];
    }
  }

  // samples: coalesced [x, y, pressure] since the last event
  async function strokeMove(samples) {
    const s = stroke;
    if (!s) return;
    // plain lines: one point per event, like Gartic's own
    if (s.plain) samples = samples.slice(-1);
    // STAB_PULL is per event; spread it over the coalesced points
    const pull = 1 - Math.pow(1 - STAB_PULL[S.stab], 1 / samples.length);
    for (const [rx, ry, p] of samples) {
      await strokeStep(rx, ry, p, pull);
      if (stroke !== s) return;
    }
    if (s.solid && !s.snap) drawSolid(s);
  }

  async function strokeStep(rx, ry, p, pull) {
    const s = stroke;
    if (!s) return;
    // on the guide, nothing to steady
    if (s.rule) { [rx, ry] = toScreen(s.ref, s.rule(toPaper(s.ref, [rx, ry]))); pull = 1; }
    s.raw = [rx, ry];
    s.p = p;
    s.pMin = Math.min(s.pMin, p);
    s.pMax = Math.max(s.pMax, p);
    if (s.plain) { const [gx, gy] = guided(s, rx, ry); await send(gx, gy, p, Infinity); return; }
    if (s.snap) { snapFollow(s, rx, ry); return; }
    s.trail.push([rx, ry]);
    // real pressure appeared mid-line (pen reported as mouse)
    if (!s.usePressure && !s.even && S.pressure && realPressure(s.type, p)) s.usePressure = true;
    s.sx += (rx - s.sx) * pull;
    s.sy += (ry - s.sy) * pull;
    if (s.pixel) { s.pixel.push([s.sx, s.sy]); drawPixelPreview(s); return; }
    if (s.ascii) { asciiAdd(s, s.sx, s.sy, p); drawAsciiPreview(s); return; }
    await feed(s.sx, s.sy, p);
  }

  // the Line tool along the perspective guides (features/perspective.js); with Shift, Gartic's own steps
  const guiding = () => !!ps.perspective && ps.perspective.snaps() && (usingTool || G.toolClass(G.selectedTool())) === 'lin';
  const ruling = () => !!ps.perspective && ps.perspective.snaps();
  function guided(s, x, y) {
    if (!guiding() || !s.pieces.length || (s.plain && s.plain.shiftKey)) return [x, y];
    const a = toPaper(s.ref, s.pieces[0].pts[0]);
    return toScreen(s.ref, ps.perspective.guide(a, toPaper(s.ref, [x, y])));
  }

  async function strokeEnd() {
    const s = stroke;
    if (!s) return;
    // stabilizer: catch up to where the pen stopped
    const fed = s.taper ? s.taper.last : [s.x, s.y];
    if (!s.plain && !s.snap && S.stab !== 'off' && Math.hypot(s.raw[0] - fed[0], s.raw[1] - fed[1]) > 1) {
      if (s.pixel) s.pixel.push([...s.raw]);
      else if (s.ascii) asciiAdd(s, s.raw[0], s.raw[1], s.p);
      else await feed(s.raw[0], s.raw[1], s.p);
    }
    // flush the held-back tail, tapering (not for snapped shapes: the line gets replaced)
    const t = s.taper;
    if (t && s.snap) t.buf = [];
    else if (t) {
      for (const [x, y, p, d] of t.buf) await send(x, y, p, endCap(t, d, t.dist));
      t.buf = [];
      clearPending();
    }
    closePiece();
    stroke = null;
    if (s.plain) { await recordGroup(s.mark, s.pieces.length); return; }
    lastInput = { type: s.type, used: s.usePressure, min: s.pMin, max: s.pMax };
    updateUI();
    const finish = async () => {
      if (s.snap) {
        await applySnap(s);
        clearPending();
        if (!live()) return 0;
      }
      if (s.solid) return sendSolid(s);
      let k = s.pieces.length;
      k += await drawMirrors(s.pieces, s.ref);
      if (s.fx && live()) k += await drawEffect(s);
      return k;
    };
    // restore colour (and glass body opacity) after effects; rainbow changed it while drawing
    const fx = s.fx;
    const n = fx
      ? await borrowing(finish, { color: fx.color, op: fx.kind === 'glass' ? GLASS.body : fx.opacity, size: false })
      : await finish();
    if (!live()) return;
    await recordGroup(s.mark, n);
    // back to the picked size after tapers/pressure; skipped while lines are queued
    // (every size change means waiting for Gartic)
    const back = s.usePressure ? s.top : s.psize;
    lineSize = back;
    if (!s.solidSent && s.size !== null && s.size !== back && linesWaiting <= 1 && takeover === null) setSize(back);
    clearPreview();
  }

  // ----- see-through lines, even all over -----
  // Under 100% opacity each of Gartic's pieces is see-through on its own: where pressure or a
  // tapered end starts a new piece their round ends overlap, darker. Such a line goes out at pen up
  // as fill pieces (Gartic's bucket) cut from its whole shape, mirrors included: one colour all
  // over, as Gartic's own line. On screen till then, drawn whole and made see-through as a whole

  const same = (pt) => pt;

  function clearSolid() {
    const ctx = layers['ps-pen-solid'] && overlay('ps-pen-solid');
    if (!ctx) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
  }

  // [size, points] of the line so far, the held-back tail as if the pen lifted now
  function solidLines(s) {
    const lines = s.pieces.map((pc) => [pc.size, pc.pts]);
    const t = s.taper;
    if (t && t.buf.length) {
      let prev = s.opened ? [s.x, s.y] : null;
      for (const [x, y, p, d] of t.buf) {
        const size = Math.min(s.usePressure ? sizeFor(p, s.psize, s.top) : s.psize, endCap(t, d, t.dist));
        lines.push([size, prev ? [prev, [x, y]] : [[x, y]]]);
        prev = [x, y];
      }
    }
    return lines;
  }

  function strokeLines(ctx, lines, fns, width) {
    for (const f of fns) for (const [size, pts] of lines) {
      ctx.lineWidth = width(size);
      ctx.beginPath();
      const at = pts.map(f);
      ctx.moveTo(at[0][0], at[0][1]);
      for (let i = 1; i < at.length; i++) ctx.lineTo(at[i][0], at[i][1]);
      if (at.length === 1) ctx.lineTo(at[0][0] + 0.1, at[0][1]);
      ctx.stroke();
    }
  }

  function drawSolid(s) {
    const info = s.ref || canvasInfo();
    const ctx = info && overlay('ps-pen-solid', s.ref);
    if (!ctx) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
    ctx.canvas.style.opacity = String(s.solid.op / 10);
    ctx.save();
    ctx.strokeStyle = s.solid.colour;
    ctx.lineCap = ctx.lineJoin = 'round';
    strokeLines(ctx, solidLines(s), [same, ...(S.sym ? mirrorFns(info) : [])], (size) => Math.max(1, size * info.unit));
    ctx.restore();
  }

  // Gartic fill pieces for the line's shape, in paper units
  function solidPieces(s) {
    const info = s.ref || canvasInfo();
    if (!info || !s.pieces.length) return [];
    const pw = Math.round(info.rect.width / info.unit), ph = G.PAPER_H;
    const fns = [same, ...(S.sym ? mirrorFns(info) : [])];
    const lines = [];
    for (const f of fns) for (const pc of s.pieces) lines.push([pc.size, pc.pts.map((pt) => toPaper(info, f(pt)))]);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [size, pts] of lines) for (const [x, y] of pts) {
      const r = size / 2 + 2;
      x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r); x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r);
    }
    x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0));
    x1 = Math.min(pw, Math.ceil(x1)); y1 = Math.min(ph, Math.ceil(y1));
    const bw = x1 - x0, bh = y1 - y0;
    if (bw < 1 || bh < 1) return [];
    const c = document.createElement('canvas');
    c.width = bw;
    c.height = bh;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.translate(-x0, -y0);
    ctx.strokeStyle = '#000000';
    ctx.lineCap = ctx.lineJoin = 'round';
    // a hair thicker than 1 and a low cut: the thinnest tapered tips stay one piece
    strokeLines(ctx, lines, [same], (size) => Math.max(1.5, size));
    const data = ctx.getImageData(0, 0, bw, bh).data;
    const m = new Uint8Array(bw * bh);
    for (let i = 0; i < m.length; i++) m[i] = data[i * 4 + 3] >= 90 ? 1 : 0;
    // corners that only touch, joined: Gartic's fill grows through sides only
    for (let y = 0; y < bh - 1; y++) for (let x = 0; x < bw - 1; x++) {
      const i = y * bw + x;
      if (m[i] && m[i + bw + 1] && !m[i + 1] && !m[i + bw]) m[i + 1] = 1;
      else if (m[i + 1] && m[i + bw] && !m[i] && !m[i + bw + 1]) m[i] = 1;
    }
    const look = [s.solid.colour, s.solid.op];
    const out = [];
    for (const g of ps.brushes.patches(m, bw, bh, x0, y0, 1, (a) => a > 0)) {
      for (const rects of ps.brushes.patchRects(g.runs)) out.push([G.TOOLS.fil.id, 0, look, ...rects]);
    }
    return out;
  }

  // the preview stays till Gartic has the pieces (or the waiting layer keeps them). Broken into
  // more pieces than that (bits of it off the paper, say): Gartic's own pieces, as before
  const SOLID_MOST = 24;
  async function sendSolid(s) {
    const list = live() ? solidPieces(s) : [];
    if (list.length > SOLID_MOST) {
      ps.log.warn('pen', 'See-through line in ' + list.length + ' bits: sent as Gartic\'s own pieces');
      s.solid = null;
      clearSolid();
      let k = 0;
      for (const pc of s.pieces) k += await drawPath(pc.size, pc.pts, s.ref);
      return k + (await drawMirrors(s.pieces, s.ref));
    }
    let n = 0;
    if (into) {
      for (const pc of list) capture.piece(into, pc, ++heldSeq);
      n = list.length;
    } else for (const pc of list) if (injectPiece(pc) !== null) n++;
    s.solidSent = true;
    clearSolid();
    ps.log.info('pen', 'See-through line: ' + n + ' fill piece' + (n === 1 ? '' : 's'));
    return n;
  }

  // ----- modes -----

  let mode = 'draw';
  const MODES = {}; // name -> { cls: class on <html>, can(), enter(), leave() }

  function setMode(m) {
    const spec = MODES[m];
    if (spec && spec.can && !spec.can()) m = 'draw';
    if (m === mode) return;
    const old = MODES[mode];
    mode = m;
    if (old && old.leave) old.leave();
    if (MODES[m] && MODES[m].enter) MODES[m].enter();
    for (const [k, v] of Object.entries(MODES)) document.documentElement.classList.toggle(v.cls, k === mode);
    updateUI();
  }

  // ----- curve tool -----

  const curve = { phase: 'idle', p0: null, p1: null, c: null };

  function curvePoints() {
    const { p0, p1 } = curve;
    const c = curve.c || [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2];
    const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) + Math.hypot(c[0] - p0[0], c[1] - p0[1]);
    const n = Math.max(12, Math.min(80, Math.round(len / 6)));
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t;
      pts.push([u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0],
                u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1]]);
    }
    return pts;
  }

  function drawCurvePreview() {
    clearPreview();
    if (curve.phase === 'idle') return;
    if (curSize === null) curSize = sizeFromButtons() || 12;
    const pts = curvePoints();
    previewLine(pts, curSize, 0.7);
    if (S.sym) for (const f of mirrorFns()) previewLine(pts.map(f), curSize, 0.4);
  }

  // control point that puts the curve's midpoint (t = 0.5) under the pen
  function bendTo(x, y) {
    const { p0, p1 } = curve;
    curve.c = [2 * x - (p0[0] + p1[0]) / 2, 2 * y - (p0[1] + p1[1]) / 2];
  }

  function curveCommit() {
    if (curve.phase === 'idle') return;
    const pts = curvePoints();
    const ref = canvasInfo();
    curve.phase = 'idle';
    curve.c = null;
    queueLine(async () => {
      if (curSize === null) curSize = sizeFromButtons() || 12;
      const size = lineSize || curSize;
      newAction();
      const mark = sentMark();
      let n = await drawPath(size, pts, ref);
      n += await drawMirrors([{ size, pts }], ref);
      await recordGroup(mark, n);
      clearPreview();
    });
  }

  function curveCancel() {
    curve.phase = 'idle';
    curve.c = null;
    clearPreview();
  }

  // ----- the Line tool on bent guides (fish-eye) -----
  // Gartic's Line is only straight: along a bent guide the line goes out as a pen line instead

  let bent = null; // { a, b, ref, into }: where the drag began and is now, on screen in ref's frame
  const bending = () => guiding() && ps.perspective.curved();

  function bentPoints(b) {
    const way = ps.perspective.path(toPaper(b.ref, b.a), toPaper(b.ref, b.b));
    return way ? way.map((p) => toScreen(b.ref, p)) : null;
  }

  function drawBentPreview() {
    clearPreview();
    const pts = bent && bentPoints(bent);
    if (!pts) return;
    if (curSize === null) curSize = sizeFromButtons() || 12;
    const size = lineSize || curSize;
    previewLine(pts, size, 0.7, null, bent.ref);
    if (S.sym) for (const f of mirrorFns(bent.ref)) previewLine(pts.map(f), size, 0.4, null, bent.ref);
  }

  function bentCommit(b) {
    const pts = bentPoints(b);
    if (!pts) { clearPreview(); return; }
    queueLine(async () => {
      if (curSize === null) curSize = sizeFromButtons() || 12;
      const size = lineSize || curSize;
      newAction();
      const mark = sentMark();
      let n = 0;
      await borrowing(async (use) => {
        if (!use('pen')) return;
        n += await drawPath(size, pts, b.ref);
        n += await drawMirrors([{ size, pts }], b.ref);
      });
      await recordGroup(mark, n);
      clearPreview();
    }, b.into);
  }

  MODES.curve = {
    cls: 'ps-pen-curve-on',
    enter() {
      curveCancel();
      // curves are pen lines
      const pen = G.tool('pen');
      if (pen && !pen.classList.contains('sel')) pen.click();
    },
    leave: () => curveCancel(),
  };

  // ----- perfect shapes -----
  // holding still at the end of a line snaps it to a clean shape

  const HOLD_MS = 600;
  const HOLD_TOL = 8;   // screen px the pen can wobble while held

  const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

  function segDist(p, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const L2 = dx * dx + dy * dy;
    const t = L2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)) : 0;
    return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
  }

  // snap to a multiple of 45 deg if within 4 deg
  function snapAngle(a, b) {
    const L = dist(a, b);
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const step = Math.PI / 4;
    const near = Math.round(ang / step) * step;
    if (Math.abs(ang - near) > (4 * Math.PI) / 180) return b;
    return [a[0] + Math.cos(near) * L, a[1] + Math.sin(near) * L];
  }

  // k corners: the two furthest points, then repeatedly the point furthest from the polygon
  function corners(pts, k) {
    const c = pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0]);
    let a = 0;
    pts.forEach((p, i) => { if (dist(p, c) > dist(pts[a], c)) a = i; });
    let b = 0;
    pts.forEach((p, i) => { if (dist(p, pts[a]) > dist(pts[b], pts[a])) b = i; });
    const idx = [a, b].sort((x, y) => x - y);
    while (idx.length < k) {
      let best = -1, bestD = -1;
      for (let j = 0; j < idx.length; j++) {
        const i0 = idx[j], i1 = idx[(j + 1) % idx.length];
        const n = (i1 - i0 + pts.length) % pts.length;
        for (let m = 1; m < n; m++) {
          const i = (i0 + m) % pts.length;
          const d = segDist(pts[i], pts[i0], pts[i1]);
          if (d > bestD) { bestD = d; best = i; }
        }
      }
      if (best < 0) break;
      idx.push(best);
      idx.sort((x, y) => x - y);
    }
    return idx.map((i) => pts[i]);
  }

  // mean distance to a closed polygon, max in .max
  function polyErr(pts, poly) {
    let sum = 0, max = 0;
    for (const p of pts) {
      let d = Infinity;
      for (let j = 0; j < poly.length; j++) d = Math.min(d, segDist(p, poly[j], poly[(j + 1) % poly.length]));
      sum += d;
      max = Math.max(max, d);
    }
    return Object.assign(new Number(sum / pts.length), { max });
  }

  // ellipse fit: centre, radii and tilt from the covariance
  function fitEllipse(pts) {
    const n = pts.length;
    const m = pts.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0]);
    let sxx = 0, syy = 0, sxy = 0;
    for (const [x, y] of pts) { sxx += (x - m[0]) ** 2 / n; syy += (y - m[1]) ** 2 / n; sxy += (x - m[0]) * (y - m[1]) / n; }
    const ang = 0.5 * Math.atan2(2 * sxy, sxx - syy);
    const tr = (sxx + syy) / 2, det = Math.sqrt(((sxx - syy) / 2) ** 2 + sxy * sxy);
    // points spread evenly around an oval have a variance of radius^2 / 2
    let rx = Math.sqrt(2 * (tr + det)), ry = Math.sqrt(2 * Math.max(0, tr - det));
    const cos = Math.cos(ang), sin = Math.sin(ang);
    // exact only for a circle; least-squares refine on u^2 A + v^2 B = 1 (A = 1/rx^2, B = 1/ry^2)
    let suu = 0, svv = 0, suv = 0, su = 0, sv = 0;
    for (const p of pts) {
      const dx = p[0] - m[0], dy = p[1] - m[1];
      const u2 = (dx * cos + dy * sin) ** 2, v2 = (-dx * sin + dy * cos) ** 2;
      suu += u2 * u2; svv += v2 * v2; suv += u2 * v2; su += u2; sv += v2;
    }
    const den = suu * svv - suv * suv;
    if (Math.abs(den) > 1e-9) {
      const A = (su * svv - sv * suv) / den, B = (sv * suu - su * suv) / den;
      if (A > 0 && B > 0) { rx = 1 / Math.sqrt(A); ry = 1 / Math.sqrt(B); }
    }
    let sum = 0;
    for (const p of pts) {
      const dx = p[0] - m[0], dy = p[1] - m[1];
      const u = dx * cos + dy * sin, v = -dx * sin + dy * cos;
      const rho = Math.hypot(u / rx, v / (ry || 1e-6));
      sum += rho ? Math.abs(1 - 1 / rho) * Math.hypot(dx, dy) : rx;
    }
    return { c: m, rx, ry, ang, err: sum / n };
  }

  // snap to a multiple of period if within 8 deg
  function levelAngle(ang, period) {
    const near = Math.round(ang / period) * period;
    return Math.abs(ang - near) < (8 * Math.PI) / 180 ? near : ang;
  }

  // null if no shape fits
  function recognize(trail) {
    // trim the jitter at both ends (pen down, hold)
    const end = trail[trail.length - 1];
    let j = trail.length - 1;
    while (j > 1 && dist(trail[j - 1], end) < HOLD_TOL) j--;
    let i0 = 0;
    while (i0 < j - 1 && dist(trail[i0 + 1], trail[0]) < HOLD_TOL / 2) i0++;
    trail = [...trail.slice(i0, j), end];
    const L = lineLength(trail);
    if (trail.length < 2 || L < 30) return null;
    const pts = resample(trail, Math.max(2, L / 96));
    const a = pts[0], b = pts[pts.length - 1];
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
    const D = Math.hypot(w, h);
    const chord = dist(a, b);

    // closed if the ends meet or it turns about a full circle (on a coarse copy, ignoring wobbles)
    const coarse = resample(trail, Math.max(4, L / 40));
    let turn = 0;
    for (let i = 2; i < coarse.length; i++) {
      const t0 = Math.atan2(coarse[i - 1][1] - coarse[i - 2][1], coarse[i - 1][0] - coarse[i - 2][0]);
      const t1 = Math.atan2(coarse[i][1] - coarse[i - 1][1], coarse[i][0] - coarse[i - 1][0]);
      turn += ((t1 - t0 + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
    }
    const closed = chord < 0.25 * D || Math.abs(turn) > 1.6 * Math.PI;

    // straight line
    if (chord > 0.75 * L && Math.abs(turn) < Math.PI) {
      const dev = Math.max(...pts.map((p) => segDist(p, a, b)));
      if (dev < Math.max(5, 0.06 * chord)) return { kind: 'line', a, b: snapAngle(a, b) };
    }


    // open: arc through both ends and the middle
    if (!closed) {
      const m = pts[Math.floor(pts.length / 2)];
      const d = 2 * (a[0] * (m[1] - b[1]) + m[0] * (b[1] - a[1]) + b[0] * (a[1] - m[1]));
      if (Math.abs(d) < 1e-6) return null;
      const sq = (p) => p[0] * p[0] + p[1] * p[1];
      const c = [(sq(a) * (m[1] - b[1]) + sq(m) * (b[1] - a[1]) + sq(b) * (a[1] - m[1])) / d,
                 (sq(a) * (b[0] - m[0]) + sq(m) * (a[0] - b[0]) + sq(b) * (m[0] - a[0])) / d];
      const r = dist(c, a);
      if (r > 4 * D) return null; // too flat to be an arc, too bendy to be a line
      const err = pts.reduce((s, p) => s + Math.abs(dist(p, c) - r), 0) / pts.length;
      if (err > 0.035 * D) return null;
      const a0 = Math.atan2(a[1] - c[1], a[0] - c[0]);
      const am = Math.atan2(m[1] - c[1], m[0] - c[0]);
      let a1 = Math.atan2(b[1] - c[1], b[0] - c[0]);
      // sweep through the middle point
      const ccw = ((am - a0 + 4 * Math.PI) % (2 * Math.PI)) < ((a1 - a0 + 4 * Math.PI) % (2 * Math.PI));
      let sweep = (a1 - a0 + 4 * Math.PI) % (2 * Math.PI);
      if (!ccw) sweep -= 2 * Math.PI;
      return { kind: 'arc', c, r, a0, sweep };
    }

    // closed: best of ellipse, triangle and quad; only the first loop counts
    if (Math.abs(turn) > 2 * Math.PI) {
      let cum = 0;
      for (let i = 2; i < pts.length; i++) {
        const t0 = Math.atan2(pts[i - 1][1] - pts[i - 2][1], pts[i - 1][0] - pts[i - 2][0]);
        const t1 = Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]);
        cum += ((t1 - t0 + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
        if (Math.abs(cum) >= 2 * Math.PI) { pts.length = i + 1; break; }
      }
    }
    const el = fitEllipse(pts);
    const tri = corners(pts, 3), quad = corners(pts, 4);
    const eE = el.err / D, p3 = polyErr(pts, tri), p4 = polyErr(pts, quad);
    const e3 = p3 / D, e4 = p4 / D;
    if (e3 < 0.03 && p3.max < 0.07 * D && e3 < 0.7 * eE && e3 < 1.5 * e4) return { kind: 'poly', pts: tri };
    if (e4 < 0.03 && p4.max < 0.08 * D && e4 < 0.9 * eE) {
      // all corners near 90 deg: rectangle
      const angs = quad.map((p, i) => {
        const q = quad[(i + 3) % 4], r = quad[(i + 1) % 4];
        const v1 = [q[0] - p[0], q[1] - p[1]], v2 = [r[0] - p[0], r[1] - p[1]];
        return Math.acos(Math.max(-1, Math.min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(...v1) * Math.hypot(...v2)))));
      });
      if (angs.every((x) => Math.abs(x - Math.PI / 2) < (20 * Math.PI) / 180)) {
        // tilt: mean side direction, angles x4 so perpendicular sides agree
        let sx = 0, sy = 0;
        quad.forEach((p, i) => {
          const q = quad[(i + 1) % 4], len = dist(p, q), t = Math.atan2(q[1] - p[1], q[0] - p[0]);
          sx += Math.cos(4 * t) * len; sy += Math.sin(4 * t) * len;
        });
        const ang = levelAngle(Math.atan2(sy, sx) / 4, Math.PI / 2);
        const cos = Math.cos(ang), sin = Math.sin(ang);
        const us = quad.map((p) => p[0] * cos + p[1] * sin).sort((x, y) => x - y);
        const vs = quad.map((p) => -p[0] * sin + p[1] * cos).sort((x, y) => x - y);
        let u0 = (us[0] + us[1]) / 2, u1 = (us[2] + us[3]) / 2, v0 = (vs[0] + vs[1]) / 2, v1 = (vs[2] + vs[3]) / 2;
        // nearly square: make it square
        if (Math.abs((u1 - u0) - (v1 - v0)) < 0.1 * Math.max(u1 - u0, v1 - v0)) {
          const s = ((u1 - u0) + (v1 - v0)) / 4, cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
          [u0, u1, v0, v1] = [cu - s, cu + s, cv - s, cv + s];
        }
        const back = (u, v) => [u * cos - v * sin, u * sin + v * cos];
        return { kind: 'poly', pts: [back(u0, v0), back(u1, v0), back(u1, v1), back(u0, v1)] };
      }
      // other quads only if very clean
      if (e4 < 0.018) return { kind: 'poly', pts: quad };
    }
    if (eE < 0.035) {
      let { rx, ry, ang } = el;
      if (Math.abs(rx - ry) < 0.12 * Math.max(rx, ry)) { rx = ry = (rx + ry) / 2; ang = 0; }
      else ang = levelAngle(ang, Math.PI / 2);
      return { kind: 'ellipse', c: el.c, rx, ry, ang };
    }
    return null;
  }

  // shape as pen points, scaled around its centre
  function shapePoints(sh, scale = 1) {
    if (sh.kind === 'line') return [sh.a, sh.b];
    const out = [];
    if (sh.kind === 'arc') {
      const n = Math.max(8, Math.min(72, Math.round(Math.abs(sh.sweep) * sh.r / 8)));
      for (let i = 0; i <= n; i++) {
        const t = sh.a0 + sh.sweep * i / n;
        out.push([sh.c[0] + Math.cos(t) * sh.r, sh.c[1] + Math.sin(t) * sh.r]);
      }
    } else if (sh.kind === 'ellipse') {
      const n = Math.max(32, Math.min(96, Math.round(Math.PI * (sh.rx + sh.ry) / 8)));
      const cos = Math.cos(sh.ang), sin = Math.sin(sh.ang);
      // one step past the start to hide the join
      for (let i = 0; i <= n + 1; i++) {
        const t = (2 * Math.PI * i) / n;
        const u = Math.cos(t) * sh.rx * scale, v = Math.sin(t) * sh.ry * scale;
        out.push([sh.c[0] + u * cos - v * sin, sh.c[1] + u * sin + v * cos]);
      }
      return out;
    } else {
      // Gartic smooths every point; extra points just before and after a corner keep it sharp
      const c = sh.pts.reduce((s, p) => [s[0] + p[0] / sh.pts.length, s[1] + p[1] / sh.pts.length], [0, 0]);
      const ps = sh.pts.map((p) => [c[0] + (p[0] - c[0]) * scale, c[1] + (p[1] - c[1]) * scale]);
      const k = ps.length;
      const near = (p, q) => { const L = dist(p, q) || 1, e = Math.min(1.5, L / 4) / L; return [p[0] + (q[0] - p[0]) * e, p[1] + (q[1] - p[1]) * e]; };
      for (let i = 0; i <= k; i++) {
        const p = ps[i % k];
        if (i) out.push(near(p, ps[i - 1]));
        out.push(p);
        if (i < k) out.push(near(p, ps[(i + 1) % k]));
      }
      // overshoot the first corner so it closes without a gap
      const p = ps[0], q = ps[1], e = Math.min(6, dist(p, q) / 3) / (dist(p, q) || 1);
      out.push([p[0] + (q[0] - p[0]) * e, p[1] + (q[1] - p[1]) * e]);
      return out;
    }
    if (scale === 1) return out;
    const c = snapCenter(sh);
    return out.map((p) => [c[0] + (p[0] - c[0]) * scale, c[1] + (p[1] - c[1]) * scale]);
  }

  // resize origin
  function snapCenter(sh) {
    if (sh.kind === 'line') return sh.a;
    if (sh.kind === 'ellipse') return sh.c;
    if (sh.kind === 'poly') return sh.pts.reduce((s, p) => [s[0] + p[0] / sh.pts.length, s[1] + p[1] / sh.pts.length], [0, 0]);
    // arc: centroid of its ends and middle
    const at = (t) => [sh.c[0] + Math.cos(t) * sh.r, sh.c[1] + Math.sin(t) * sh.r];
    const ps = [at(sh.a0), at(sh.a0 + sh.sweep / 2), at(sh.a0 + sh.sweep)];
    return [(ps[0][0] + ps[1][0] + ps[2][0]) / 3, (ps[0][1] + ps[1][1] + ps[2][1]) / 3];
  }

  // the size most of the line was drawn with
  function snapSize(s) {
    if (s.pixel || s.ascii || !s.pieces.length) return s.psize;
    const len = new Map();
    for (const pc of s.pieces) len.set(pc.size, (len.get(pc.size) || 0) + lineLength(pc.pts) + 0.01);
    return [...len].sort((a, b) => b[1] - a[1])[0][0];
  }

  function snapNow() {
    const s = stroke;
    if (!s || s.plain || s.snap || s.rule || s.dead || s.tool !== 'pen' || !S.snap) return;
    const sh = recognize(s.trail);
    if (!sh) return;
    s.snap = sh;
    s.snapAt = [...s.raw];
    s.snapScale = 1;
    clearPreview(); // drops the hand-drawn line's mirror preview, and its see-through one
    drawSnapPreview(s);
  }

  // after snapping, moving resizes (a line moves its end)
  function snapFollow(s, x, y) {
    const sh = s.snap;
    if (sh.kind === 'line') sh.b = snapAngle(sh.a, [x, y]);
    else {
      const c = snapCenter(sh), d0 = dist(s.snapAt, c);
      if (d0 > 20) s.snapScale = Math.max(0.1, dist([x, y], c) / d0);
    }
    drawSnapPreview(s);
  }

  function drawSnapPreview(s) {
    const pts = shapePoints(s.snap, s.snapScale);
    if (s.pixel) { drawPixelPreview({ psize: s.psize, pixel: pts, ref: s.ref }); return; }
    if (s.ascii) { drawAsciiPreview(s, asciiShape(s, pts)); return; }
    clearPending();
    const ctx = overlay('ps-pen-pending', s.ref);
    const info = s.ref || canvasInfo();
    if (!ctx || !info) return;
    // mask the hand-drawn line
    ctx.save();
    ctx.strokeStyle = '#fff';
    ctx.globalAlpha = 0.9;
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const pc of s.pieces) {
      ctx.lineWidth = pc.size * info.unit + 3;
      ctx.beginPath();
      pc.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      if (pc.pts.length === 1) ctx.lineTo(pc.pts[0][0] + 0.1, pc.pts[0][1]);
      ctx.stroke();
    }
    ctx.restore();
    const size = snapSize(s);
    previewLine(pts, size, 1, ctx, s.ref);
    if (S.sym) for (const f of mirrorFns(info)) previewLine(pts.map(f), size, 0.5, ctx, s.ref);
  }

  // pen up: undo the hand-drawn pieces, draw the shape
  async function applySnap(s) {
    const pts = shapePoints(s.snap, s.snapScale);
    if (s.pixel) { s.pixel = pts; return; } // 8-bit: nothing was drawn yet
    if (s.ascii) { s.ascii.pts = asciiShape(s, pts); return; }
    const size = snapSize(s);
    // a see-through hand-drawn line was never sent; the shape is one line, even all over
    const hand = s.solid ? 0 : s.pieces.length;
    s.solid = null;
    s.pieces = [];
    if (into) { if (hand) capture.drop(into, hand); } else if (hand && (await ready())) for (let i = 0; i < hand && live(); i++) if (!(await clickOnce('undo'))) break;
    if (!live()) return;
    if (s.rainbow) setInput(colorInput(), s.fx.color);
    if (await drawPath(size, pts, s.ref)) s.pieces = [{ size, pts }];
    s.size = size;
  }

  // ----- copy and paste -----
  // pieces are redrawn with Gartic's tools; bucket fills can't be (sent as many tiny rects)

  const copy = { phase: 'select', start: null, box: null, sel: null, drag: null, hover: null };

  function resetCopy() {
    copy.phase = 'select';
    copy.sel = copy.box = copy.drag = copy.hover = null;
    clearPending();
  }
  MODES.copy = { cls: 'ps-pen-copy-on', enter: resetCopy, leave: resetCopy };

  const toPaper = (info, [x, y]) => [(x - info.rect.left) / info.unit, (y - info.rect.top) / info.unit];
  const toScreen = (info, [x, y]) => [info.rect.left + x * info.unit, info.rect.top + y * info.unit];

  // pieces at least half inside the box (paper units)
  function pickPieces([x0, y0, x1, y1]) {
    const inBox = ([x, y]) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
    const out = [];
    for (const v of drawn.values()) {
      const pc = G.decodePiece(v);
      if (pc && pc.pts.filter(inBox).length * 2 >= pc.pts.length) out.push(pc);
    }
    return out;
  }

  // dx, dy in paper units; color/op override the pieces' own
  function previewPieces(ctx, info, pieces, dx, dy, { color = null, op = null, alpha = 1 } = {}) {
    ctx.save();
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const pc of pieces) {
      const ers = pc.tool === G.TOOLS.ers.id;
      const pts = pc.pts.map(([x, y]) => toScreen(info, [x + dx, y + dy]));
      ctx.globalAlpha = alpha * (ers ? 1 : (op ?? pc.op) / 10);
      ctx.strokeStyle = ctx.fillStyle = ers ? '#fff' : color || pc.color;
      ctx.lineWidth = Math.max(1, pc.size * info.unit * (ers ? 2 : 1));
      ctx.beginPath();
      if (pc.tool >= 4) {
        const [[ax, ay], [bx, by]] = pts;
        if (pc.tool === 4 || pc.tool === 6) ctx.rect(Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay));
        else ctx.ellipse((ax + bx) / 2, (ay + by) / 2, Math.abs(bx - ax) / 2, Math.abs(by - ay) / 2, 0, 0, 2 * Math.PI);
        if (pc.tool >= 6) ctx.fill(); else ctx.stroke();
      } else {
        ctx.moveTo(...pts[0]);
        for (const p of pts.slice(1)) ctx.lineTo(...p);
        if (pts.length === 1) ctx.lineTo(pts[0][0] + 0.1, pts[0][1]);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function selectPieces(box) {
    const pieces = box ? pickPieces(box) : [];
    if (!pieces.length) return null;
    const all = pieces.flatMap((pc) => pc.pts);
    const xs = all.map((q) => q[0]), ys = all.map((q) => q[1]);
    const bounds = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    return { pieces, bounds, center: [(bounds[0] + bounds[2]) / 2, (bounds[1] + bounds[3]) / 2] };
  }

  // box in paper units
  function previewBox(ctx, info, [x0, y0, x1, y1], pad = 0) {
    const [a, b] = [toScreen(info, [x0, y0]), toScreen(info, [x1, y1])];
    ctx.save();
    ctx.strokeStyle = '#CD4E75';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.strokeRect(a[0] - pad, a[1] - pad, b[0] - a[0] + 2 * pad, b[1] - a[1] + 2 * pad);
    ctx.restore();
  }

  function drawCopyPreview() {
    clearPending();
    const info = canvasInfo();
    const ctx = info && overlay('ps-pen-pending');
    if (!ctx) return;
    if (copy.phase === 'select' && copy.box) previewBox(ctx, info, copy.box);
    else if (copy.phase === 'place' && copy.sel && copy.hover) {
      const [dx, dy] = copy.hover;
      const [x0, y0, x1, y1] = copy.sel.bounds;
      previewPieces(ctx, info, copy.sel.pieces, dx, dy, { alpha: 0.6 });
      previewBox(ctx, info, [x0 + dx, y0 + dy, x1 + dx, y1 + dy], 4);
    }
  }

  // dx, dy in paper units
  async function pasteCopy(sel, dx, dy) {
    const info = canvasInfo();
    if (!info) return;
    const mark = sentMark();
    let n = 0;
    try {
      await borrowing(async (use) => {
        for (const pc of sel.pieces) {
          if (!live()) return;
          if (!use(G.toolOfId(pc.tool))) continue;
          if (pc.tool !== G.TOOLS.ers.id) paint(pc.color, pc.op);
          n += await drawPath(pc.size, pc.pts.map(([x, y]) => toScreen(info, [x + dx, y + dy])), info);
        }
      });
    } finally {
      await recordGroup(mark, n); // one undo for the whole copy
    }
  }

  // routed here by routeOf
  function copyDown(e) {
    if (e.button !== 0 || !G.isPaper(e.target)) return;
    if (isOurs(e.target)) return;
    const info = canvasInfo();
    if (!info) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const p = toPaper(info, [e.clientX, e.clientY]);
    if (copy.phase === 'select') {
      copy.drag = e.pointerId;
      copy.start = p;
      copy.box = [...p, ...p];
      try { e.target.setPointerCapture(e.pointerId); } catch (_) {}
    } else if (copy.sel) {
      const [cx, cy] = copy.sel.center;
      const sel = copy.sel;
      queueLine(() => pasteCopy(sel, p[0] - cx, p[1] - cy));
    }
  }
  function copyMove(e) {
    const info = canvasInfo();
    if (!info) return;
    const p = toPaper(info, [e.clientX, e.clientY]);
    if (copy.phase === 'select' && copy.drag === e.pointerId) {
      e.stopImmediatePropagation();
      const [sx, sy] = copy.start;
      copy.box = [Math.min(sx, p[0]), Math.min(sy, p[1]), Math.max(sx, p[0]), Math.max(sy, p[1])];
      drawCopyPreview();
    } else if (copy.phase === 'place' && copy.sel) {
      copy.hover = [p[0] - copy.sel.center[0], p[1] - copy.sel.center[1]];
      drawCopyPreview();
    }
  }
  function copyUp(e) {
    if (copy.drag !== e.pointerId) return;
    e.stopImmediatePropagation();
    copy.drag = null;
    const sel = selectPieces(copy.box);
    if (!sel) { copy.box = null; clearPending(); return; }
    copy.sel = sel;
    copy.phase = 'place';
    copy.box = null;
    copy.hover = [0, 0];
    drawCopyPreview();
    updateUI();
  }

  // ----- ghost -----
  // Fading copies of a selection, then the original redrawn on top where they overlap.
  // Costly in pieces: small bits and pieces hidden in thicker ones are left out.

  const GHOST = {
    ops: [5, 3, 2],   // Gartic opacity of each copy, nearest first
    blue: '#8fc1ff',
    minExtent: 30,    // "Big only": smaller pieces (paper units) are left out
  };

  const ghost = { phase: 'select', start: null, box: null, sel: null, drag: null, aim: null };

  function resetGhost() {
    ghost.phase = 'select';
    ghost.sel = ghost.box = ghost.drag = ghost.aim = null;
    clearPending();
  }
  MODES.ghost = { cls: 'ps-pen-ghost-on', enter: resetGhost, leave: resetGhost };

  const pieceBox = (pc, dx = 0, dy = 0) => {
    const xs = pc.pts.map((q) => q[0] + dx), ys = pc.pts.map((q) => q[1] + dy), r = pc.size / 2;
    return [Math.min(...xs) - r, Math.min(...ys) - r, Math.max(...xs) + r, Math.max(...ys) + r];
  };
  const boxesTouch = (a, b) => a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3];

  // pen piece a hidden inside b (same path, b at least as thick), e.g. fill inside an outline
  function insideOf(a, b) {
    if (a.tool !== 1 || b.tool !== 1 || b.size < a.size) return false;
    const room = (b.size - a.size) / 2 + 2;
    const segs = b.pts.length > 1 ? b.pts.slice(1).map((q, i) => [b.pts[i], q]) : [[b.pts[0], b.pts[0]]];
    return a.pts.every((p) => segs.some(([u, v]) => distToSegment(p, u, v) <= room));
  }

  // no eraser, no hidden pieces, and with "Big only" no small bits unless that's all there is
  function ghostPieces(pieces) {
    const ers = G.TOOLS.ers.id;
    const extent = (pc) => {
      const [x0, y0, x1, y1] = pieceBox(pc);
      return Math.hypot(x1 - x0 - pc.size, y1 - y0 - pc.size) + pc.size;
    };
    const drawn = pieces.filter((pc) => pc.tool !== ers);
    if (S.ghostDetail === 'all') return dropHidden(drawn);
    const big = drawn.filter((pc) => extent(pc) >= GHOST.minExtent);
    return dropHidden(big.length ? big : drawn);
  }
  const dropHidden = (use) => use.filter((a, i) => !use.some((b, j) => j !== i && insideOf(a, b) && (b.size > a.size || j < i)));

  // pieces a ghost lands on, plus later pieces touching those (keeps the stacking order)
  function piecesToRedraw(sel, dx, dy) {
    const ghostBoxes = [];
    for (const [k] of ghostSteps()) for (const pc of sel.ghosts) ghostBoxes.push(pieceBox(pc, dx * k, dy * k));
    const again = [];
    for (const pc of sel.pieces) {
      const box = pieceBox(pc);
      if (ghostBoxes.some((g) => boxesTouch(box, g)) || again.some((q) => boxesTouch(box, q.box))) again.push({ pc, box });
    }
    return again.map((q) => q.pc);
  }

  const ghostColor = () => (S.ghost === 'pen' ? (colorInput() && colorInput().value) || GHOST.blue : GHOST.blue);

  // [share of the distance (1 = click), opacity], furthest first = drawing order
  const ghostSteps = () => GHOST.ops.map((op, i) => [(i + 1) / GHOST.ops.length, op]).reverse();

  function drawGhostPreview() {
    clearPending();
    const info = canvasInfo();
    const ctx = info && overlay('ps-pen-pending');
    if (!ctx) return;
    if (ghost.phase === 'select' && ghost.box) previewBox(ctx, info, ghost.box);
    else if (ghost.phase === 'aim' && ghost.sel && ghost.aim) {
      const [dx, dy] = ghost.aim;
      const color = ghostColor();
      for (const [k, op] of ghostSteps()) previewPieces(ctx, info, ghost.sel.ghosts, dx * k, dy * k, { color, op });
      previewPieces(ctx, info, piecesToRedraw(ghost.sel, dx, dy), 0, 0);
      previewBox(ctx, info, ghost.sel.bounds, 4);
    }
  }

  // dx, dy in paper units
  async function drawGhosts(sel, dx, dy) {
    const info = canvasInfo();
    if (!info) return;
    const color = ghostColor();
    const mark = sentMark();
    let n = 0;
    try {
      await borrowing(async (use) => {
        for (const [k, op] of ghostSteps()) {
          for (const pc of sel.ghosts) {
            if (!live()) return;
            if (!use(G.toolOfId(pc.tool))) continue;
            paint(color, op);
            n += await drawPath(pc.size, pc.pts.map(([x, y]) => toScreen(info, [x + dx * k, y + dy * k])), info);
          }
        }
        for (const pc of piecesToRedraw(sel, dx, dy)) {
          if (!live()) return;
          if (!use(G.toolOfId(pc.tool))) continue;
          if (pc.tool !== G.TOOLS.ers.id) paint(pc.color, pc.op);
          n += await drawPath(pc.size, pc.pts.map((p) => toScreen(info, p)), info);
        }
      });
    } finally {
      await recordGroup(mark, n); // one undo for all of it
    }
  }

  // routed here by routeOf
  function ghostDown(e) {
    if (e.button !== 0 || !G.isPaper(e.target)) return;
    if (isOurs(e.target)) return;
    const info = canvasInfo();
    if (!info) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const p = toPaper(info, [e.clientX, e.clientY]);
    if (ghost.phase === 'select') {
      ghost.drag = e.pointerId;
      ghost.start = p;
      ghost.box = [...p, ...p];
      try { e.target.setPointerCapture(e.pointerId); } catch (_) {}
    } else if (ghost.sel) {
      const [cx, cy] = ghost.sel.center;
      const [dx, dy] = [p[0] - cx, p[1] - cy];
      if (Math.hypot(dx, dy) < 10) return; // too close: no direction
      const sel = ghost.sel;
      queueLine(() => drawGhosts(sel, dx, dy));
      setMode('draw');
    }
  }
  function ghostMove(e) {
    const info = canvasInfo();
    if (!info) return;
    const p = toPaper(info, [e.clientX, e.clientY]);
    if (ghost.phase === 'select' && ghost.drag === e.pointerId) {
      e.stopImmediatePropagation();
      const [sx, sy] = ghost.start;
      ghost.box = [Math.min(sx, p[0]), Math.min(sy, p[1]), Math.max(sx, p[0]), Math.max(sy, p[1])];
      drawGhostPreview();
    } else if (ghost.phase === 'aim' && ghost.sel) {
      ghost.aim = [p[0] - ghost.sel.center[0], p[1] - ghost.sel.center[1]];
      drawGhostPreview();
    }
  }
  function ghostUp(e) {
    if (ghost.drag !== e.pointerId) return;
    e.stopImmediatePropagation();
    ghost.drag = null;
    const sel = selectPieces(ghost.box);
    ghost.box = null;
    if (!sel) { clearPending(); return; }
    ghost.sel = { ...sel, ghosts: ghostPieces(sel.pieces) };
    ghost.phase = 'aim';
    ghost.aim = [0, 0];
    drawGhostPreview();
    updateUI();
  }

  // ----- queue -----

  // dropped(): called instead of fn when the turn moved on before it ran
  let chain = Promise.resolve();
  // tasks per waiting layer not done yet: a layer under Drawing about to get pieces holds Drawing too
  const queuedFor = new Map();
  const enqueue = (fn, to = wanted(), dropped = null) => {
    const ep = epoch;
    if (to) queuedFor.set(to, (queuedFor.get(to) || 0) + 1);
    chain = chain.then(async () => {
      taskEpoch = ep;
      into = to;
      try {
        if (ep === epoch) return await fn();
        if (dropped) dropped();
      } finally { if (to) queuedFor.set(to, queuedFor.get(to) - 1); }
    }).catch((e) => ps.log.error('pen', 'Drawing error', e));
  };

  // finished lines not yet sent; anything left when the turn timer ends is lost
  let linesWaiting = 0;
  let busyTimer = null;
  function lineQueued() {
    linesWaiting++;
    if (!busyTimer) busyTimer = setTimeout(() => { busyTimer = null; showBusy(); }, 400);
  }
  function lineSent() {
    linesWaiting = Math.max(0, linesWaiting - 1);
    showBusy();
  }
  function queueLine(fn, to = wanted(), dropped = null) {
    lineQueued();
    const ep = epoch;
    enqueue(async () => { try { await fn(); } finally { if (ep === epoch) lineSent(); } }, to, dropped);
  }

  // queued work that isn't a line (undo, redo, deferred clicks and keys): busy till it's done,
  // or a Done pressed right after Z would go before the undo
  let tasksWaiting = 0;
  function queueTask(fn, to = wanted()) {
    tasksWaiting++;
    const ep = epoch;
    enqueue(async () => { try { await fn(); } finally { if (ep === epoch) tasksWaiting--; } }, to);
  }
  // made with the pen down: they wait for the end of the stroke
  let afterStroke = [];
  const busy = () => linesWaiting > 0 || tasksWaiting > 0 || afterStroke.length > 0 || takeover !== null;

  // run after the queued lines, then wait for Gartic to re-register
  function later(action) {
    const run = async () => {
      const before = regCount;
      action();
      await waitFor(() => regCount > before, 150);
    };
    if (takeover !== null) afterStroke.push(run);
    else queueTask(run);
  }

  // Alt (Gartic's dropper while it's held) and Space (its pan) are held, not pressed: the press
  // and the release both wait for the lines, in order
  const heldWaiting = { 18: 0, 32: 0 };
  function holdKey(type, k) {
    heldWaiting[k]++;
    later(() => { heldWaiting[k] = Math.max(0, heldWaiting[k] - 1); keyEvent(type, k); });
  }

  function showBusy() {
    if (!linesWaiting && busyTimer) { clearTimeout(busyTimer); busyTimer = null; }
    ps.emit('sending');
  }

  // ----- pen input -----

  let takeover = null; // pointerId of the stroke being driven
  let takeRef = null;  // its frame (canvasInfo() at pen down)
  let takeInto = null; // its waiting layer: Drawing may stop holding halfway, the stroke stays put

  // perfect shapes: hold detection
  let hold = null;
  function holdFrom(e) {
    if (hold) clearTimeout(hold.timer);
    hold = null;
    if (!S.snap) return;
    const id = e.pointerId;
    hold = { at: [e.clientX, e.clientY], timer: setTimeout(() => { if (takeover === id) enqueue(snapNow, takeInto); }, HOLD_MS) };
  }
  function holdStop() {
    if (hold) clearTimeout(hold.timer);
    hold = null;
  }

  const selectedTool = () => {
    const c = G.toolClass(G.selectedTool());
    if (!G.selectedTool()) return null;
    return c === 'pen' || c === 'ers' ? c : 'other';
  };

  function drawDown(e) {
    if (e.pointerType === 'touch' || broken) return;
    if (!G.isPaper(e.target)) return;
    tried = true;
    // middle button on a zoomed paper: Gartic's pan (interface/zoom.js holds Space for it)
    if (e.button === 1 && !ps.classic() && zoomed()) return;
    // missed pointerup (e.g. lifted outside the window): end the old stroke
    if (takeover !== null) pointerEnd({ pointerId: takeover });
    lastSample = null;
    // Space held for a pan that waits for the lines: no line either
    if (spaceDown && heldWaiting[32]) { e.preventDefault(); return; }
    if (!hooks.down || panMode()) return;
    const tool = borrowedTool ? 'pen' : selectedTool();
    const { clientX: x, clientY: y, pressure: p } = e;
    const ref = canvasInfo();
    // eraser and bucket only work on Drawing, live
    const real = G.toolClass(G.selectedTool());
    if (wanted() && !borrowedTool && (real === 'ers' || real === 'fil')) capture.toLive();
    const to = wanted();
    const keeping = !!to && (borrowedTool || keeps(real, to));

    // plain lines (other tool, Alt, right button) queue behind ours while busy, and go to a waiting layer
    const plainLine = () => {
      // idle: Gartic handles it (not when turned: it would miss; nor a line along the perspective guides)
      if (!busy() && !keeping && !ps.rotate.on() && !(real === 'lin' && guiding())) return;
      e.preventDefault();
      takeover = e.pointerId;
      takeRef = ref;
      takeInto = to;
      grab(e);
      const mods = { shiftKey: e.shiftKey, ctrlKey: e.ctrlKey, metaKey: e.metaKey, altKey: e.altKey };
      enqueue(() => strokeStart(x, y, p, e.pointerType, tool, true, mods, ref), to);
    };
    // Classic: Gartic's own line, only kept in order behind what's still being sent
    if (ps.classic() || e.button !== 0 || e.altKey) { plainLine(); return; }

    if (real === 'lin' && !e.shiftKey && bending()) {
      e.preventDefault();
      takeover = e.pointerId;
      grab(e);
      bent = { a: [x, y], b: [x, y], ref, into: to };
      return;
    }

    if (mode === 'curve') {
      if (tool !== 'pen') { setMode('draw'); plainLine(); return; } // tool changed in Gartic
      e.preventDefault();
      takeover = e.pointerId;
      grab(e);
      if (curve.phase === 'idle') { curve.phase = 'line'; curve.p0 = [x, y]; curve.p1 = [x, y]; }
      else if (curve.phase === 'wait') { curve.phase = 'bend'; bendTo(x, y); }
      drawCurvePreview();
      return;
    }

    if (tool !== 'pen' && tool !== 'ers') { plainLine(); return; }
    const type = e.pointerType;
    // take over only when a feature needs it
    const taper = S.taper !== 'off' && tool === 'pen';
    const fxOn = S.effect !== 'off' && tool === 'pen';
    const ruled = tool === 'pen' && !e.shiftKey && ruling();
    const snapOn = S.snap && tool === 'pen' && !ruled;
    if (!((S.pressure && realPressure(type, p)) || S.stab !== 'off' || S.sym || taper || fxOn || snapOn || ruled)) { plainLine(); return; }

    // preventDefault on pointerdown suppresses the compat mouse events
    e.preventDefault();
    takeover = e.pointerId;
    takeRef = ref;
    takeInto = to;
    grab(e);
    if (snapOn) holdFrom(e);
    // 2+ lines queued: skip the taper (the costliest part) to catch up
    const rush = linesWaiting >= 2;
    const rule = ruled && ref ? ps.perspective.ruler(toPaper(ref, [x, y])) : null;
    enqueue(() => strokeStart(x, y, p, type, tool, rush, null, ref, rule), to);
  }

  function grab(e) {
    try { e.target.setPointerCapture(e.pointerId); } catch (_) {}
  }

  function drawMove(e) {
    if (e.pointerId !== takeover) return;
    // missed pointerup
    if (e.buttons === 0) { pointerEnd(e); return; }
    const { clientX: x, clientY: y, pressure: p } = e;
    if (bent) {
      bent.b = toRef(bent.ref, [x, y]);
      drawBentPreview();
      return;
    }
    if (mode === 'curve' && curve.phase !== 'idle') {
      if (curve.phase === 'line') curve.p1 = [x, y];
      else if (curve.phase === 'bend') bendTo(x, y);
      drawCurvePreview();
      return;
    }
    if (hold && Math.hypot(x - hold.at[0], y - hold.at[1]) > HOLD_TOL) holdFrom(e);
    // taken now, in the stroke's frame: the paper may move before they're sent
    const ref = takeRef;
    const samples = penSamples(e).map(([sx, sy, sp]) => [...toRef(ref, [sx, sy]), sp]);
    enqueue(() => strokeMove(samples), takeInto);
  }

  // coalesced points keep fast curves round; ones closer than SAMPLE_STEP are dropped (each is sent)
  const SAMPLE_STEP = 6; // screen px
  let lastSample = null;
  function penSamples(e) {
    const last = [e.clientX, e.clientY, e.pressure];
    let list = [];
    try { if (e.getCoalescedEvents) list = e.getCoalescedEvents(); } catch (_) {}
    const out = [];
    let prev = lastSample && lastSample.id === e.pointerId ? lastSample.pt : null;
    for (let i = 0; i < list.length - 1; i++) {
      const c = list[i];
      if (prev && Math.hypot(c.clientX - prev[0], c.clientY - prev[1]) < SAMPLE_STEP) continue;
      prev = [c.clientX, c.clientY, c.pressure];
      out.push(prev);
    }
    out.push(last);
    lastSample = { id: e.pointerId, pt: last };
    return out;
  }

  function pointerEnd(e) {
    if (e.pointerId !== takeover) return;
    takeover = null;
    holdStop();
    if (bent) {
      const b = bent;
      bent = null;
      if (Math.hypot(b.b[0] - b.a[0], b.b[1] - b.a[1]) < 4) clearPreview();
      else bentCommit(b);
    } else if (mode === 'curve' && curve.phase !== 'idle') {
      if (curve.phase === 'line') {
        const [a, b] = [curve.p0, curve.p1];
        if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 4) curveCancel();
        else { curve.phase = 'wait'; drawCurvePreview(); }
      } else if (curve.phase === 'bend') {
        curveCommit();
      }
    } else queueLine(strokeEnd, takeInto);
    for (const run of afterStroke.splice(0)) queueTask(run);
  }

  // a drag ends in the route it started in, even if the mode changes; curves use 'draw'
  const ROUTES = {
    copy: { pointerdown: copyDown, pointermove: copyMove, pointerup: copyUp, pointercancel: copyUp, lostpointercapture: copyUp },
    ghost: { pointerdown: ghostDown, pointermove: ghostMove, pointerup: ghostUp, pointercancel: ghostUp, lostpointercapture: ghostUp },
    draw: { pointerdown: drawDown, pointermove: drawMove, pointerup: pointerEnd, pointercancel: pointerEnd, lostpointercapture: pointerEnd },
  };
  // set by brushes.js; claims pointers via owns()
  let painter = null;
  ROUTES.paint = {
    pointerdown: (e) => painter.down(e), pointermove: (e) => painter.move(e),
    pointerup: (e) => painter.up(e), pointercancel: (e) => painter.up(e), lostpointercapture: (e) => painter.up(e),
  };
  function routeOf(e) {
    if (painter && takeover === null && !ps.classic() && painter.owns(e)) return 'paint';
    if (copy.drag !== null && e.pointerId === copy.drag) return 'copy';
    if (ghost.drag !== null && e.pointerId === ghost.drag) return 'ghost';
    if (takeover !== null && e.pointerId === takeover) return 'draw';
    return ROUTES[mode] ? mode : 'draw';
  }
  // Cheap tablets lose the tip for an instant mid-line (pen up, and down again ms later where it
  // was going), and some send moves with no button between down and up. Gartic draws through both;
  // our tapers, smoothing and effects would start over at every gap. So on a pen drag of ours (its
  // down was taken) the up waits JOIN_MS for the tip to come back on the line's way, and moves with
  // no button are skipped, unless it stays away LOST_MS (the up went missing). A touch anywhere else,
  // a quick next stroke back the other way or beside, is a line of its own. Off (Settings › Pen, the
  // first setting): every up and every move with no button ends the line at once, as before.
  const JOIN_MS = 50, JOIN_PX = 64, LOST_MS = 250;
  const JOIN_SLACK = 10; // px off where the pen was heading (plus half the way it went meanwhile)
  const ownPens = new Map(); // pointerId, as the routes know it -> when its button went missing (0: it's there)
  const heading = new Map(); // pointerId -> { x, y, t, vx, vy }: where and how fast the pen went last (px/ms)
  let parked = null;         // the up that waits: { e, id, x, y, t, vx, vy, timer }
  let alias = null;          // [new pointerId, the one the routes know], when the tip came back with another
  // for the debug report: what the pen sent since the page loaded
  const input = { kinds: {}, joined: 0, gaps: [], buttonless: 0, lost: 0, cancelled: 0 };

  function follow(id, e0) {
    const h = heading.get(id), t = e0.timeStamp;
    if (!h) { heading.set(id, { x: e0.clientX, y: e0.clientY, t, vx: 0, vy: 0 }); return; }
    const dt = t - h.t;
    if (dt < 4) return;
    const k = h.vx || h.vy ? 0.5 : 1;
    heading.set(id, { x: e0.clientX, y: e0.clientY, t,
      vx: h.vx + ((e0.clientX - h.x) / dt - h.vx) * k, vy: h.vy + ((e0.clientY - h.y) / dt - h.vy) * k });
  }
  // the tip back where the line was heading (not a new stroke): [ms, px off] or null
  function backOnTheWay(e0) {
    const dt = Math.max(0, e0.timeStamp - parked.t);
    if (dt > JOIN_MS || Math.hypot(e0.clientX - parked.x, e0.clientY - parked.y) > JOIN_PX) return null;
    const off = Math.hypot(e0.clientX - (parked.x + parked.vx * dt), e0.clientY - (parked.y + parked.vy * dt));
    return off <= JOIN_SLACK + Math.hypot(parked.vx, parked.vy) * dt / 2 ? [Math.round(dt), Math.round(off)] : null;
  }

  const withId = (e, id) => new Proxy(e, {
    get(t, k) {
      if (k === 'pointerId') return id;
      const v = t[k];
      return typeof v === 'function' ? v.bind(t) : v;
    },
  });
  const deliver = (type, e) => ROUTES[routeOf(e)][type](e);
  function penDone(id) {
    ownPens.delete(id);
    heading.delete(id);
    if (alias && alias[1] === id) alias = null;
  }
  function unpark() {
    if (!parked) return;
    const { e, id, timer } = parked;
    clearTimeout(timer);
    parked = null;
    penDone(id);
    deliver('pointerup', e);
  }

  // pointer -> its last move, while a drag of ours goes on: one that went quiet for long (its up
  // lost) no longer counts as pressed
  const dragging = new Map();
  const PRESSED_MS = 4000;

  function route(type, e0) {
    const pen = e0.pointerType === 'pen' && S.gaps;
    let e = ps.rotate.event(e0);
    if (type === 'pointermove' && dragging.has(e0.pointerId)) dragging.set(e0.pointerId, performance.now());
    else if (type !== 'pointerdown' && type !== 'pointermove') dragging.delete(e0.pointerId);
    if (pen && alias && e0.pointerId === alias[0]) e = withId(e, alias[1]);
    const back = parked && pen && type === 'pointerdown' && e0.button === 0 ? backOnTheWay(e0) : null;
    if (parked) {
      if (back) {
        // the tip is back: the same drag goes on from here
        const { id, timer, vx, vy } = parked;
        clearTimeout(timer);
        parked = null;
        e0.preventDefault();
        try { e0.target.setPointerCapture(e0.pointerId); } catch (_) {}
        if (e0.pointerId !== id) alias = [e0.pointerId, id];
        ownPens.set(id, 0);
        heading.set(id, { x: e0.clientX, y: e0.clientY, t: e0.timeStamp, vx, vy });
        input.joined++;
        input.gaps = [...input.gaps.slice(-4), back];
        deliver('pointermove', withId(e, id));
        dragging.set(e0.pointerId, performance.now());
        return;
      }
      // hovering, or the capture let go, while it waits
      if (pen && e.pointerId === parked.id && type !== 'pointerdown') return;
      unpark();
    }
    // the report counts these with the switch off too
    if (!pen && e0.pointerType === 'pen' && e.pointerId === takeover) {
      if (type === 'pointermove' && e0.buttons === 0) input.buttonless++;
      else if (type === 'pointercancel') input.cancelled++;
    }
    if (pen && ownPens.has(e.pointerId)) {
      const id = e.pointerId;
      if (type === 'pointerup') {
        const h = heading.get(id) || { vx: 0, vy: 0 };
        parked = { e, id, x: e0.clientX, y: e0.clientY, t: e0.timeStamp, vx: h.vx, vy: h.vy, timer: setTimeout(unpark, JOIN_MS) };
        return;
      }
      if (type === 'pointermove' && e0.buttons === 0) {
        const since = ownPens.get(id) || performance.now();
        ownPens.set(id, since);
        input.buttonless++;
        if (performance.now() - since < LOST_MS) return;
        input.lost++;
        penDone(id);
        deliver('pointerup', e);
        return;
      }
      // Chrome lets the capture go when the button goes missing: the drag isn't over for that
      if (type === 'lostpointercapture') return;
      if (type === 'pointermove') {
        if (ownPens.get(id)) try { e0.target.setPointerCapture(e0.pointerId); } catch (_) {}
        ownPens.set(id, 0);
        follow(id, e0);
      } else if (type !== 'pointerdown') {
        if (type === 'pointercancel') input.cancelled++;
        penDone(id);
      }
    }
    // a handed-in paper is locked: Gartic refuses lines, and three refusals would turn our pen off
    if (type === 'pointerdown' && takeover === null && ps.gartic.handedIn() && G.isPaper(e0.target)) return;
    if (type === 'pointerdown' && G.isPaper(e0.target)) input.kinds[e0.pointerType] = (input.kinds[e0.pointerType] || 0) + 1;
    deliver(type, e);
    if (type === 'pointerdown' && e0.defaultPrevented && G.isPaper(e0.target)) dragging.set(e0.pointerId, performance.now());
    // a move a drag of ours kept for itself never reaches Gartic's ring: it would stay where the pen went down
    if (type === 'pointermove' && e0.cancelBubble) for (const ring of hooks.rings) try { ring.call(document, e0); } catch (_) {}
    if (pen && type === 'pointerdown' && e0.defaultPrevented) { ownPens.set(e.pointerId, 0); heading.delete(e.pointerId); follow(e.pointerId, e0); }
  }
  for (const type of Object.keys(ROUTES.draw)) window.addEventListener(type, (e0) => route(type, e0), true);
  // turned off midway: nothing waits, nothing is held
  ps.on('settings', (k) => {
    if (k !== 'penGaps' || S.gaps) return;
    unpark();
    ownPens.clear();
    heading.clear();
    alias = null;
  });
  window.addEventListener('blur', () => {
    unpark();
    if (takeover !== null) pointerEnd({ pointerId: takeover });
    // a key held back and let go outside the window: Gartic still gets it let go
    spaceDown = false;
    for (const k of [18, 32]) if (heldWaiting[k]) holdKey('keyup', k);
  });
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) {
    window.addEventListener(type, (e) => { if (e.isTrusted) buttonsHeld = e.buttons; }, true);
  }
  for (const type of ['keydown', 'keyup']) {
    window.addEventListener(type, (e) => { if (e.isTrusted && e.keyCode === 32) spaceDown = type === 'keydown'; }, true);
  }

  // Chrome already suppresses these after preventDefault; just in case
  for (const type of ['mousedown', 'mousemove', 'mouseup']) {
    window.addEventListener(type, (e) => {
      if (e.isTrusted && takeover !== null) e.stopImmediatePropagation();
    }, true);
  }

  // a plain Gartic line clears redo, as in Gartic (it draws with any button)
  window.addEventListener('mousedown', (e) => {
    if (!e.isTrusted || (e.button === 1 && zoomed())) return;
    if (G.isDrawingArea(e.target) && hooks.down && !panMode() && !wanted()) newAction();
  }, true);

  // ----- undo -----
  // Gartic's undo removes its newest piece; Z clicks it while the top piece belongs to
  // the newest action. Falls back to counting pieces if messages can't be read.
  async function recordGroup(mark, n) {
    if (!n || !live()) return;
    if (mark < 0) { capture.group(into, -1 - mark, drawnSeq); return; }
    // the last piece's message may still be in flight
    await waitFor(() => sentSince(mark).length >= n, 300);
    groups.push({ ids: sentSince(mark), n });
  }

  // false if Gartic didn't react
  let lastRedo = 0;
  async function clickOnce(which) {
    const btn = G.tool(which);
    if (!btn || !live()) return false;
    // Gartic ignores redos that come less than 150ms apart
    if (which === 'redo') {
      const wait = lastRedo + 170 - performance.now();
      if (wait > 0) await sleep(wait);
      lastRedo = performance.now();
    }
    const before = regCount;
    btn.click();
    return waitFor(() => regCount > before, 400);
  }

  function onUndo() {
    queueTask(async () => {
      const top = topPiece();
      const w = capture && capture.last();
      if (w && (top === null || w.mark >= (drawnAt.get(top) || 0))) { capture.undo(); redoOrder.push('wait'); return; }
      let i = -1;
      if (top !== null) {
        for (let k = groups.length - 1; k >= 0 && i < 0; k--) if (groups[k].ids.includes(top)) i = k;
      } else if (groups.length && !groups[groups.length - 1].ids.length) {
        i = groups.length - 1; // can't read Gartic's messages: go by count
      }
      const g = i >= 0 ? groups.splice(i, 1)[0] : null;
      const undone = [];
      const max = g ? (g.ids.length || g.n) : 1;
      for (let k = 0; k < max; k++) {
        const id = topPiece();
        if (g && g.ids.length && !g.ids.includes(id)) break;
        if (!(await clickOnce('undo'))) break;
        undone.push(id);
      }
      if (undone.length) { redoGroups.push(undone); redoOrder.push('live'); }
    }, null);
  }

  function onRedo() {
    queueTask(async () => {
      if (capture && capture.sealed && capture.sealed()) { capture.redo(drawnSeq); return; }
      if (redoOrder.pop() === 'wait') { capture.redo(drawnSeq); return; }
      // redo brings back the last undone piece first
      const want = redoGroups.length ? redoGroups.pop().reverse() : [null];
      const mark = sentMark();
      let n = 0;
      for (const id of want) {
        if (!(await clickOnce('redo'))) break;
        n++;
        if (id !== null && topPiece() !== null && topPiece() !== id) break; // something else came back
      }
      await recordGroup(mark, n);
    }, null);
  }

  // not after Done
  const canUndo = () => !!hooks.down && !!G.book();

  // ----- clicks and keys -----

  // Gartic sets its own size first; the fine tip replaces size 0 right after (now: Gartic already has it)
  function pickedSize(i, now = false) {
    userSize = lineSize = SIZES[i];
    curSize = G.SIZES[i];
    if (i === 0 && fineOn()) {
      if (now) setSize(SIZES[0]);
      else setTimeout(() => { if (!busy()) setSize(SIZES[0]); }, 0);
    }
    markFine();
  }

  // trusted clicks only; ours are synthetic
  document.addEventListener('click', (e) => {
    if (!e.isTrusted || !e.target.closest) return;
    const sizeBtn = G.sizeButtonOf(e.target);
    if (sizeBtn) {
      const i = G.sizeButtons().indexOf(sizeBtn);
      // while lines are going out: after them, or their rest would change size
      if (busy()) {
        e.preventDefault();
        e.stopImmediatePropagation();
        later(() => { if (sizeBtn.isConnected) sizeBtn.click(); if (i >= 0) pickedSize(i, true); });
      } else if (i >= 0) pickedSize(i);
      if (curve.phase !== 'idle') drawCurvePreview();
      return;
    }
    if (ps.classic() && !busy()) return;
    const tool = G.toolButtonOf(e.target);
    const isUndo = tool && tool.classList.contains('undo'), isRedo = tool && tool.classList.contains('redo');
    if ((isUndo || isRedo) && canUndo()) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (isUndo) onUndo(); else onRedo();
      return;
    }
    // tool/colour change while busy: defer, or the queued lines would come out in it
    const swatch = G.swatchOf(e.target);
    if ((tool || swatch) && !isUndo && !isRedo && busy()) {
      e.preventDefault();
      e.stopImmediatePropagation();
      const el = tool || swatch;
      later(() => { if (el.isConnected) el.click(); });
    }
    if (tool && !isUndo && !isRedo) {
      setMode('draw');
    }
  }, true);

  // text fields only: colour pickers and sliders keep focus after drawing
  // our fields are in a shadow root: the event's target there is its host
  const typing = (t) => !!t && (t.isContentEditable || t.tagName === 'TEXTAREA' ||
    (t.tagName === 'INPUT' && !/^(color|range|checkbox|radio|button|file|submit|reset)$/i.test(t.type)));
  const origin = (e) => (e.composedPath ? e.composedPath()[0] : e.target);

  window.addEventListener('keydown', (e) => {
    if (!e.isTrusted) return;
    if (typing(origin(e)) || ps.elsewhere(e)) return;

    const k = e.keyCode;
    // held keys wait for the lines too (Space only matters to Gartic when zoomed)
    if ((k === 18 || k === 32) && G.book()) {
      if (heldWaiting[k] || (busy() && (k === 18 || zoomed()))) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) holdKey('keydown', k);
      }
      return;
    }

    const classic = ps.classic();
    if (e.altKey && e.code === 'KeyP' && !classic) { e.preventDefault(); e.stopImmediatePropagation(); S.pressure = !S.pressure; saveAll(); apply(); return; }
    if (e.altKey) return;
    if (!G.book()) return;

    if (curve.phase !== 'idle') {
      if (e.key === 'Escape' && !ps.ui.opened()) { e.preventDefault(); e.stopImmediatePropagation(); curveCancel(); return; }
      if (e.key === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); curveCommit(); return; }
    }
    if (e.key === 'Escape' && (mode === 'copy' || mode === 'ghost') && !ps.ui.opened()) { e.preventDefault(); e.stopImmediatePropagation(); setMode('draw'); return; }

    if (k >= 49 && k <= 57 && !e.ctrlKey && !e.metaKey) {
      if (busy()) {
        // after the lines, like the tool keys
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) later(() => { pressKey(k); pickedSize(k - 49, true); });
      } else pickedSize(k - 49);
      if (curve.phase !== 'idle') setTimeout(drawCurvePreview, 0);
    }
    else if ((k === 90 || k === 88) && canUndo() && !classic) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (k === 88 || ((e.ctrlKey || e.metaKey) && e.shiftKey)) onRedo(); else onUndo();
    }
    else if (G.KEYS.includes(k) && busy()) {
      // defer tool keys while busy
      e.preventDefault();
      e.stopImmediatePropagation();
      later(() => pressKey(k));
    }
  }, true);

  window.addEventListener('keyup', (e) => {
    if (!e.isTrusted || !heldWaiting[e.keyCode]) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    holdKey('keyup', e.keyCode);
  }, true);

  // ----- styles -----

  const css = `
  .ps-pen-layer { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 3; }
  .draw .core > canvas:not(.ps-pen-layer) { z-index: 4; }
  html.ps-pen-copy-on .draw .core, html.ps-pen-copy-on .draw .core :not(#drawingCensorOverlay),
  html.ps-pen-ghost-on .draw .core, html.ps-pen-ghost-on .draw .core :not(#drawingCensorOverlay) { cursor: crosshair !important; }
  `;
  function injectCss() {
    if (document.getElementById('ps-pen-css')) return;
    const style = document.createElement('style');
    style.id = 'ps-pen-css';
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
  }

  const updateUI = () => ps.emit('pen');

  // ----- main loop -----

  let lastBook = null, lastTurn = null;
  let sizeDue = false; // a new turn: Gartic starts again at its own size, the one picked goes on

  // "2/6" counter + prompt: Gartic may keep the same screen across turns. The players-done
  // badge must stay out of it, or queued lines get dropped on every Done.
  function turnKey(book) {
    if (!book) return null;
    const step = G.stepCounter();
    return [step ? step.textContent : '', ...G.prompt(book)].join('|');
  }

  function apply() {
    injectCss();
    glassEnd();
    const book = G.book();

    // stale undo groups would make the first undo of a turn remove too much
    const turn = turnKey(book);
    if (book !== lastBook || turn !== lastTurn) {
      if (turn !== lastTurn) {
        epoch++;
        linesWaiting = tasksWaiting = heldWaiting[18] = heldWaiting[32] = 0;
        afterStroke = [];
        sizeDue = true;
      }
      lastBook = book;
      lastTurn = turn;
      showBusy();
      clearPending();
      groups = [];
      redoGroups = [];
      redoOrder = [];
      stroke = null;
      pieceOpen = false;
      staleAt = null;
      curSize = null;
      setMode('draw');
      curve.phase = 'idle';
      bent = null;
      if (turn !== lastTurn) forgetDrawn();
    }
    applyFine();
    if (sizeDue && book && hooks.down && !busy() && !ps.classic()) {
      sizeDue = false;
      if (userSize) {
        curSize = garticSize();
        setSize(userSize);
      }
    }

    updateUI();
    if (book && !stroke && !bent && curve.phase === 'idle') clearPreview();
  }

  let pending = false;
  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; apply(); });
  }

  // Gartic is an SPA: screens change without reloads
  function start() {
    injectCss();
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    schedule();
  }

  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start, { once: true });

  // ----- API for the panels -----
  // synthetic clicks skip the watchers above, so these do the same work

  ps.pen = {
    settings: S,
    mode: () => mode,
    // polled by the layout: the 8-bit grid follows the paper, the size and the tool
    tick: () => showCells(),
    setMode,
    busy,
    linesWaiting: () => linesWaiting,
    broken: () => broken,
    run(fn) { if (busy()) later(fn); else fn(); },
    canUndo,
    undo: onUndo,
    redo: onRedo,
    // from our options bar, once Gartic has it (a custom size lights no button)
    pickedSize(n) {
      userSize = lineSize = n;
      curSize = n;
      if (curve.phase !== 'idle') setTimeout(drawCurvePreview, 0);
    },
    // the size picked (null: none yet, Gartic's is the one)
    size: () => userSize || lineSize || null,
    // what isn't working on Gartic's side, for features/health.js: 'hook' (its mousedown on the
    // paper was never caught, so pressure, tapered ends and the rest are off) and 'thickness'
    // (no onChangeThickness: only Gartic's own sizes)
    problems() {
      const out = [];
      if (tried && regCount === 0 && G.book()) out.push('hook');
      if (!ps.controls.anySize()) out.push('thickness');
      return out;
    },
    setSymmetry(on) { S.sym = !!on; clearPreview(); updateUI(); },
    setEffect(kind) { S.effect = kind; glassEnd(); clearPreview(); updateUI(); },
    lastInput: () => lastInput,
    input: () => ({ ...input, kinds: { ...input.kinds }, gaps: input.gaps.slice() }),
    // the sizes pressure goes through now, thin to thick (Settings › Pen shows them)
    pressureSizes: () => sizeRange(),
    refresh: () => { applyFine(); clearPreview(); },
    // canvas rect + screen px per paper unit
    paper() { const i = canvasInfo(); return i ? { rect: i.rect, unit: i.unit } : null; },
    // symmetry copies in paper units, for the brushes
    mirrorsOnPaper() {
      const info = canvasInfo();
      if (!S.sym || !info) return [];
      return mirrorFns(info).map((f) => (p) => toPaper(info, f(toScreen(info, p))));
    },
    setPainter(p) { painter = p; },
    setCapture(c) { capture = c; },
    // a mode from elsewhere (layers.js): spec as in MODES, routes as in ROUTES
    addMode(name, spec, routes) { MODES[name] = spec; ROUTES[name] = routes; },
    newAction,
    // a drag of ours on the paper going on now (a line, a brush stroke, a shape...)
    pressed: () => [...dragging.values()].some((t) => performance.now() - t < PRESSED_MS),
    // the waiting layer the running task draws on, and pieces made elsewhere (brushes) kept there
    into: () => into,
    queued: (layer) => queuedFor.get(layer) || 0,
    sentSeq: () => drawnSeq,
    keep(pieces) { for (const p of pieces) capture.piece(into, p, ++heldSeq); return pieces.length; },
    // a whole piece into Gartic's data (see injectPiece); its id or null
    inject: injectPiece,
    // Gartic's pan, or Space held for one that waits for the lines
    panning: () => panMode() || (spaceDown && heldWaiting[32] > 0),
    pressKey,
    overlay,
    // queued, one undo; fn returns the number of pieces sent
    action(fn) {
      queueLine(async () => {
        newAction();
        const mark = sentMark();
        const n = await fn();
        if (live()) await recordGroup(mark, n);
      });
    },
    // [{ tool: 'pen' | 'rec', color, op, size, pts }] in screen px now, one undo; resolves to
    // piece count (0 if the turn moved on first)
    drawAction(items) {
      const ref = canvasInfo();
      return new Promise((resolve) => queueLine(async () => {
        let n = 0;
        try {
          if (curSize === null) curSize = sizeFromButtons() || 12;
          newAction();
          const mark = sentMark();
          await borrowing(async (use) => {
            for (const it of items) {
              if (!live()) break;
              if (!use(it.tool || 'pen')) continue;
              paint(it.color, it.op);
              n += await drawPath(it.size, it.pts, ref);
            }
          });
          await recordGroup(mark, n);
        } finally { resolve(n); }
      }, null, () => resolve(0)));
    },
    // Gartic pieces [tool, id, look, ...] in paper units, sent in order as one undo, or a new one from
    // each index in cuts; each() after every piece; resolves to the count sent (0 if the turn moved on first)
    sendPieces(pieces, each = () => {}, cuts = []) {
      return new Promise((resolve) => queueLine(async () => {
        let n = 0, mark = 0, from = 0;
        try {
          if (curSize === null) curSize = sizeFromButtons() || 12;
          newAction();
          mark = sentMark();
          await borrowing(async (use) => {
            for (const [i, pc] of pieces.entries()) {
              const info = canvasInfo();
              if (!live() || !info) break;
              if (cuts.includes(i) && n > from) { await recordGroup(mark, n - from); mark = sentMark(); from = n; }
              if (pc[0] === G.TOOLS.fil.id) {
                if (injectPiece(pc) !== null) n++;
              } else {
                // a shape clicked without dragging is a dot
                const d = G.decodePiece(pc) || (pc.length === 5 ? { tool: pc[0], color: pc[2][0], size: pc[2][1], op: pc[2][2], pts: [[pc[3], pc[4]]] } : null);
                if (!d || !use(G.toolOfId(d.tool))) continue;
                paint(d.color, d.op);
                n += await drawPath(d.size, d.pts.map((p) => toScreen(info, p)), info);
              }
              each();
            }
          });
          await recordGroup(mark, n - from);
        } finally { resolve(n); }
      }, null, () => resolve(0)));
    },
  };

  ps.on('settings', (k) => {
    if (k === 'mode' && ps.classic()) { setMode('draw'); curveCancel(); holdStop(); glassEnd(); }
    if (k === 'fineTip' || k === 'mode' || k === '*') applyFine();
    if (k === 'symmetryAxis' || k === 'perfectShapes' || k === '*') clearPreview();
    updateUI();
  });
})();
