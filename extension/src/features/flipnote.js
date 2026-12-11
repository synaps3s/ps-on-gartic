// Flip note: frames drawn on your screen, the one before faint under the one you're on, sent at
// Done as a drawing that plays like a little film at 0.1 speed (features/flipnote-math.js). The
// frame you're on is the 'flip' waiting layer (features/layers.js), with its undo; the others wait
// here. Changing frame waits for the pen's lines, so each lands where it was drawn.

(() => {
  const ps = window.PsOnGartic;
  const s = ps.settings;
  const L = ps.layers;
  const FLIP = L.FLIP;

  const WAIT_MS = 300; // the frame you're on is worked out again once it's been still this long

  let on = false;
  let frames = []; // { pieces, history }; the one you're on is null, it lives in the layer
  let at = 0;
  let flushed = false; // the layer holds the whole sequence, on its way
  let rev = 0;         // bumped when frames come, go or change place

  const can = () => on || L.flipOk();
  const framePieces = (i) => (i === at ? L.piecesOf(FLIP) : frames[i] ? frames[i].pieces.slice() : []);
  const changed = () => { rev++; onion(true); ps.emit('flipnote'); };

  function start() {
    if (on) return true;
    if (!L.addFlip()) return false;
    if (ps.pen.mode() === 'light') ps.pen.setMode('draw');
    on = true;
    flushed = false;
    frames = [null];
    at = 0;
    // what waited is frame 1, with the lines still on their way to it
    ps.pen.run(() => {
      if (!on) return;
      const before = L.takeAll();
      if (before.length) L.swap(FLIP, before.concat(L.piecesOf(FLIP)));
      changed();
    });
    ps.log.info('flipnote', 'On');
    return true;
  }

  function end() {
    if (!on) return;
    off();
    L.removeFlip();
    changed();
    ps.log.info('flipnote', 'Off');
  }

  // key: flip.off or flip.remove, with .title, .note, .yes and .no
  function askFirst(key, words, go) {
    const { el } = ps.ui;
    ps.windows.show({
      title: ps.t(key + '.title', words), iconName: 'flipnote',
      body: () => [
        el('p', { class: 'explain' }, ps.t(key + '.note', words)),
        el('div', { class: 'inline done-actions' },
          el('button', { class: 'btn line', onclick: () => ps.windows.close() }, ps.t(key + '.no')),
          el('button', { class: 'btn main', onclick: () => { ps.windows.close(); go(); } }, ps.t(key + '.yes'))),
      ],
    });
  }

  // with something drawn it asks first
  function stop({ ask = true } = {}) {
    if (!on) return;
    const drawn = frames.some((f, i) => framePieces(i).length);
    if (!ask || !drawn) { end(); return; }
    askFirst(frames.length === 1 ? 'flip.off.one' : 'flip.off', { n: frames.length }, end);
  }

  // in the pen's turn: what it still draws goes on the frame it was drawn on
  const later = (fn) => ps.pen.run(() => { if (on) fn(); });
  function show(i) {
    if (i === at) return;
    const had = made.get(frames[i]);
    const was = L.swap(FLIP, frames[i].pieces, frames[i].history);
    if (current && current.version === L.version(FLIP) - 1) made.set(was, current.made);
    frames[at] = was;
    current = had ? { version: L.version(FLIP), made: had } : null;
    frames[i] = null;
    at = i;
    changed();
  }
  const go = (i) => later(() => show(Math.max(0, Math.min(frames.length - 1, i))));
  const prev = () => later(() => show(Math.max(0, at - 1)));
  const next = () => later(() => show(Math.min(frames.length - 1, at + 1)));
  const add = () => later(() => { frames.splice(at + 1, 0, { pieces: [], history: null }); show(at + 1); });
  const copy = () => later(() => {
    const f = { pieces: JSON.parse(JSON.stringify(L.piecesOf(FLIP))), history: null };
    if (current && current.version === L.version(FLIP)) made.set(f, current.made);
    frames.splice(at + 1, 0, f);
    show(at + 1);
  });
  // the only frame is emptied; otherwise the one before comes, or the next one. ask: first, when
  // the frame has something drawn (it can't be undone)
  function remove({ ask = false } = {}) {
    if (!on) return;
    if (ask && framePieces(at).length) { askFirst('flip.remove', { n: at + 1 }, () => remove()); return; }
    later(() => {
      if (frames.length === 1) { L.swap(FLIP, []); changed(); return; }
      const to = at > 0 ? at - 1 : 1;
      L.swap(FLIP, frames[to].pieces, frames[to].history);
      frames.splice(at, 1);
      at = to > at ? to - 1 : to;
      frames[at] = null;
      changed();
    });
  }

  // ----- what goes -----

  // each frame as buckets, kept with the spot for its holds (not its pixels: 5 MB a frame)
  const made = new WeakMap();
  let current = null; // { version, made }
  let waiting = null;
  const convert = (pieces) => { const f = ps.flipnoteMath.frame(pieces); return { buckets: f.buckets, spot: ps.flipnoteMath.cell(f.px) }; };
  function frameMade(i, now = false) {
    if (i !== at) { const f = frames[i]; if (!made.has(f)) made.set(f, convert(f.pieces)); return made.get(f); }
    const v = L.version(FLIP);
    if (!current || (current.version !== v && (now || !waiting))) {
      clearTimeout(waiting);
      waiting = null;
      current = { version: v, made: convert(L.piecesOf(FLIP)) };
    }
    return current.made;
  }
  // it takes a few tenths of a second: never while a line is being drawn or quick lines come
  function settle() {
    clearTimeout(waiting);
    waiting = setTimeout(() => {
      if (!on || flushed) { waiting = null; return; }
      if (ps.pen.pressed() || ps.pen.busy()) { settle(); return; }
      waiting = null;
      frameMade(at, true);
      ps.emit('flipnote');
    }, WAIT_MS);
  }
  ps.on('layers', () => { if (on && !flushed && current && current.version !== L.version(FLIP)) settle(); });

  let built = null; // { key, seq, bytes }
  function sequence(now = false) {
    const key = rev + '|' + L.version(FLIP) + '|' + (current ? current.version : -1);
    if (built && ((built.key === key && !now) || flushed)) return built;
    const seq = ps.flipnoteMath.build(frames.map((f, i) => frameMade(i, now)));
    built = { key: rev + '|' + L.version(FLIP) + '|' + current.version, seq, bytes: seq.pieces.reduce((n, p) => n + JSON.stringify(p).length, 0) };
    return built;
  }

  // the whole sequence as it would go now; once it's going, what's left of it
  function cost() {
    if (!on) return { pieces: 0, bytes: 0 };
    if (flushed) { const list = L.piecesOf(FLIP); return { pieces: list.length, bytes: list.reduce((n, p) => n + JSON.stringify(p).length, 0) }; }
    const b = sequence();
    // the frame you're on not worked out yet: something drawn still goes
    const drawn = !b.seq.pieces.length && frames.some((f, i) => framePieces(i).length);
    return { pieces: b.seq.pieces.length || (drawn ? 1 : 0), bytes: b.bytes };
  }

  // seconds each frame shows at 0.1, with what's on the paper this turn before it and the
  // signature after it; seconds to send
  function timing() {
    if (!on) return { frameS: 0, sendS: 0, pieces: 0 };
    const { seq } = sequence();
    if (seq.empty) return { frameS: 0, sendS: 0, pieces: 0 };
    const units = ps.render.units;
    const before = ps.socket.ahead().reduce((n, p) => n + units(p), 0);
    const total = seq.total + before + ps.signature.steps();
    return { frameS: 12 * seq.frameUnits / total, sendS: L.seconds(FLIP), pieces: seq.pieces.length };
  }

  // what Play shows: what's on the paper this turn, then the sequence as it would go now
  const film = () => ps.socket.ahead().concat(sequence(true).seq.pieces);

  // the layer gets the whole sequence: what goes at Done, the frames kept
  function flush() {
    if (!on || flushed) return;
    const { seq } = sequence(true);
    frames[at] = { pieces: L.piecesOf(FLIP), history: null };
    flushed = true;
    L.setPieces(FLIP, seq.pieces);
    onion(true);
    ps.log.info('flipnote', frames.length + ' frames, ' + seq.pieces.length + ' pieces, each frame ' + seq.frameS.toFixed(2) + ' s at 0.1');
  }

  // ----- the frame before, under the one you're on -----

  let onionKey = '';
  function onion(force = false) {
    const p = ps.pen.paper();
    const show = on && !flushed && !!p && !!ps.gartic.book();
    const key = show ? [p.rect.left, p.rect.top, p.unit, s.get('onion')].join('|') : '';
    if (!force && key === onionKey) return;
    onionKey = key;
    const ctx = ps.pen.overlay('ps-flip-onion');
    if (!ctx) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
    if (!show) return;
    // under the layers' canvases (and a Sketch under, pen/brushes.js), over Gartic's paper: what's on
    // it already doesn't show
    const c = ctx.canvas, first = c.parentNode.querySelector('canvas[id^="ps-layer-"]');
    if (first && first.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING) c.parentNode.insertBefore(c, first);
    c.style.zIndex = '2';
    ctx.save();
    ctx.beginPath();
    ctx.rect(p.rect.left, p.rect.top, 1516 * p.unit, 848 * p.unit);
    ctx.clip();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    const before = at > 0 ? frames[at - 1].pieces : [];
    if (before.length && s.get('onion') > 0) {
      // drawn whole, then white over it: the pieces' own opacity sets globalAlpha
      ctx.save();
      ctx.translate(p.rect.left, p.rect.top);
      ctx.scale(p.unit, p.unit);
      ps.render.draw(ctx, before);
      ctx.restore();
      ctx.globalAlpha = 1 - s.get('onion');
      ctx.fillRect(p.rect.left, p.rect.top, 1516 * p.unit, 848 * p.unit);
    }
    ctx.restore();
  }

  // the layer gone some other way (sent, a new turn): off
  const off = () => { on = flushed = false; frames = []; at = 0; current = built = null; };
  ps.on('layers', () => { if (on && !L.list().some((l) => l.id === FLIP)) { off(); changed(); } });
  ps.on('turn', () => { off(); changed(); });
  ps.on('settings', (k) => { if (k === 'onion') onion(true); });

  ps.flipnote = {
    on: () => on, can, start, stop, toggle: () => (on ? stop() : start()),
    count: () => frames.length, at: () => at, go, prev, next, add, copy, remove, framePieces,
    cost, timing, film, flush, gone: () => L.flipGone(), sending: () => flushed,
    tick: () => onion(),
  };
})();
