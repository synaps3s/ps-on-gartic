// Signature: real pen strokes added on Done. Intro: black page + big white signature +
// white page, drawn at turn start, so the album replay opens on it; costs a few seconds of sending.

(() => {
  const ps = window.PsOnGartic;
  const s = ps.settings;
  const PAD = { w: 760, h: 300 };
  const WIDTH = { XS: 0.10, S: 0.14, M: 0.20, L: 0.28 };  // fraction of paper width
  const LINE = { XS: 3, S: 4, M: 6, L: 8 };               // Gartic size units
  const MARGIN = 0.03;

  let signedTurn = null, introTurn = null;

  const strokes = () => (s.get('signature') || []).filter((st) => st.length > 1);
  const has = () => strokes().length > 0;

  function bounds(list) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const st of list) for (const [x, y] of st) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    return { x0, y0, w: Math.max(1, x1 - x0), h: Math.max(1, y1 - y0) };
  }

  // paper units (Gartic's paper is 1516 x 848)
  function place(corner, size, paperW = 1516, paperH = 848) {
    const list = strokes();
    const b = bounds(list);
    const w = paperW * WIDTH[size];
    const k = w / b.w;
    const h = b.h * k;
    const m = paperW * MARGIN;
    const left = corner.endsWith('l') ? m : paperW - m - w;
    const top = corner.startsWith('t') ? m : paperH - m - h;
    return { box: { left, top, w, h }, lines: list.map((st) => st.map(([x, y]) => [left + (x - b.x0) * k, top + (y - b.y0) * k])) };
  }

  function autoColour(box) {
    const c = ps.gartic.canvas();
    try {
      const k = c.width / 1516;
      const data = c.getContext('2d').getImageData(Math.max(0, box.left * k), Math.max(0, box.top * k), Math.max(1, box.w * k), Math.max(1, box.h * k)).data;
      let light = 0, n = 0;
      for (let i = 0; i < data.length; i += 16) {
        const a = data[i + 3] / 255;
        // transparent pixels count as white paper
        light += a * (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255 + (1 - a);
        n++;
      }
      return n && light / n < 0.45 ? '#ffffff' : '#1a1a1a';
    } catch (_) { return '#1a1a1a'; }
  }

  function colour(box) {
    const pick = s.get('signColour');
    if (pick === 'black') return '#1a1a1a';
    if (pick === 'white') return '#ffffff';
    if (pick === 'pen') return ps.controls.colour().toLowerCase();
    return autoColour(box);
  }

  // paper units -> screen pixels
  function toScreen(lines) {
    const p = ps.pen.paper();
    if (!p) return null;
    return lines.map((st) => st.map(([x, y]) => [p.rect.left + x * p.unit, p.rect.top + y * p.unit]));
  }

  // one action, so one undo removes it
  function sign() {
    if (!has() || !ps.pen) return Promise.resolve(0);
    const { box, lines } = place(s.get('signCorner'), s.get('signSize'));
    const pts = toScreen(lines);
    if (!pts) return Promise.resolve(0);
    signedTurn = drawingKey();
    ps.log.info('signature', 'Signing (' + pts.length + ' lines)');
    const look = { tool: 'pen', color: colour(box), op: s.get('signOpacity'), size: LINE[s.get('signSize')] };
    return ps.pen.drawAction(pts.map((p) => ({ ...look, pts: p })));
  }

  function intro() {
    if (!has() || !ps.pen) return;
    const p = ps.pen.paper();
    if (!p) return;
    const turn = ps.socket.turn();
    introTurn = turn ? turn.turnNum : null;
    const list = strokes(), b = bounds(list);
    const k = Math.min(1516 * 0.6 / b.w, 848 * 0.5 / b.h);
    const ox = (1516 - b.w * k) / 2, oy = (848 - b.h * k) / 2;
    const big = toScreen(list.map((st) => st.map(([x, y]) => [ox + (x - b.x0) * k, oy + (y - b.y0) * k])));
    const r = p.rect, out = 4; // overshoot so no edge line is left
    const page = (color) => ({ tool: 'rec', color, op: 10, size: 4, pts: [[r.left - out, r.top - out], [r.right + out, r.bottom + out]] });
    ps.log.info('signature', 'Drawing the intro');
    ps.pen.drawAction([page('#000000'), ...big.map((pts) => ({ tool: 'pen', color: '#ffffff', op: 10, size: 12, pts })), page('#ffffff')]);
  }

  // once per drawing: the turn, or (when it isn't known) each time the draw screen comes up;
  // never when Done is pressed to take the drawing back (it's handed in: the paper is locked)
  let screenCount = 0;
  ps.on('screen', (screen) => { if (screen === 'draw') screenCount++; });
  const drawingKey = () => { const turn = ps.socket.turn(); return turn ? 'turn-' + turn.turnNum : 'screen-' + screenCount; };
  const wanted = () => s.get('signEvery') && has() && !ps.classic() && !ps.gartic.handedIn() && signedTurn !== drawingKey();
  const done = ps.controls.done;
  ps.controls.done = () => { if (wanted()) sign(); done(); };

  // Gartic's own Done button (Classic mode)
  document.addEventListener('click', (e) => {
    if (!e.isTrusted || !wanted()) return;
    const b = ps.gartic.doneButton();
    if (!b || !(e.target === b || b.contains(e.target))) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    ps.controls.done();
  }, true);

  // Gartic can keep the draw screen across turns, so a new turn triggers it too
  function maybeIntro() {
    if (!s.get('introMine') || !has() || ps.classic()) return;
    setTimeout(() => {
      const turn = ps.socket.turn();
      // only once the turn is known: the screen can show up before it, and then it would come twice
      if (ps.gartic.screen() === 'draw' && ps.gartic.book() && turn && introTurn !== turn.turnNum) intro();
    }, 600);
  }
  ps.on('screen', (screen) => { if (screen === 'draw') maybeIntro(); });
  ps.on('turn', maybeIntro);

  ps.signature = { PAD, WIDTH, has, strokes, place, sign, intro, linesToSend: () => strokes().length };
})();
