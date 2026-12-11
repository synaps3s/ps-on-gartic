// Signature: real pen strokes added on Done. Intro: black page + big white signature +
// white page, drawn at turn start, so the album replay opens on it; costs a few seconds of sending.
// Gartic's album replays a whole drawing in 1.2 s (book page player: 1200 / speed, speed 1), each pen
// point one step and any other piece 100: the intro lasts its share of the steps. So the
// signature is written with many points, and a black line on the black page holds it there.

(() => {
  const ps = window.PsOnGartic;
  const s = ps.settings;
  const PAD = { w: 760, h: 300 };
  const WIDTH = { XS: 0.10, S: 0.14, M: 0.20, L: 0.28 };  // fraction of paper width
  const LINE = { XS: 3, S: 4, M: 6, L: 8 };               // Gartic size units
  const MARGIN = 0.03;
  // the pen the signature is drawn with: each turns a line into a few Gartic pen lines
  const STYLES = ['pen', 'marker', 'brush', 'nib', 'outline', 'shadow', 'neon'];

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

  const dark = (hex) => {
    const n = parseInt(String(hex).replace('#', '').padEnd(6, '0').slice(0, 6), 16);
    return (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255 < 0.5;
  };

  // a line cut where its length reaches each fraction, the cuts sharing a point so it stays joined
  function cut(st, at) {
    const len = [0];
    for (let i = 1; i < st.length; i++) len.push(len[i - 1] + Math.hypot(st[i][0] - st[i - 1][0], st[i][1] - st[i - 1][1]));
    const total = len[len.length - 1] || 1;
    const parts = [];
    let part = [st[0]], j = 0;
    for (let i = 1; i < st.length; i++) {
      while (j < at.length && len[i] >= total * at[j]) {
        const u = (total * at[j] - len[i - 1]) / ((len[i] - len[i - 1]) || 1);
        const p = [st[i - 1][0] + (st[i][0] - st[i - 1][0]) * u, st[i - 1][1] + (st[i][1] - st[i - 1][1]) * u];
        part.push(p);
        parts.push(part);
        part = [p];
        j++;
      }
      part.push(st[i]);
    }
    parts.push(part);
    return parts.filter((p) => p.length > 1);
  }

  // lines in paper units -> [{ color, op, size, pts }], drawn in order
  function styled(lines, size, ink, op, style = s.get('signStyle')) {
    const out = [];
    const put = (pts, k, color = ink, o = op) => out.push({ color, op: Math.max(1, Math.min(10, Math.round(o))), size: Math.max(2, Math.round(size * k)), pts });
    for (const st of lines) {
      if (style === 'marker') put(st, 2.2);
      else if (style === 'brush') {
        // thin, growing, full, shrinking, thin
        const parts = cut(st, [0.1, 0.28, 0.72, 0.9]);
        const k = parts.length === 5 ? [0.4, 0.9, 1.5, 0.9, 0.4] : parts.map(() => 1);
        parts.forEach((part, i) => put(part, k[i]));
      }
      else if (style === 'nib') {
        // a flat nib held at 45 degrees: thin going one way, wide across
        const w = (a, b) => { const ang = Math.atan2(b[1] - a[1], b[0] - a[0]); const v = Math.abs(Math.sin(ang - Math.PI / 4)); return v < 0.4 ? 0.5 : v < 0.8 ? 1.2 : 2; };
        let run = [st[0], st[1]], k = w(st[0], st[1]);
        for (let i = 2; i < st.length; i++) {
          const k2 = w(st[i - 1], st[i]);
          if (k2 !== k && run.length > 2) { put(run, k); run = [st[i - 1]]; k = k2; }
          run.push(st[i]);
        }
        put(run, k);
      } else if (style === 'outline') put(st, 2.4, dark(ink) ? '#ffffff' : '#1a1a1a', 10);
      else if (style === 'shadow') { const d = Math.max(2, size * 0.7); put(st.map(([x, y]) => [x + d, y + d]), 1, dark(ink) ? '#9a9a9a' : '#1a1a1a', op * 0.6); }
      else if (style === 'neon') put(st, 3.2, ink, 3);
    }
    // the outline, the shadow and the glow go under: the line itself on top of all of them
    if (style === 'outline' || style === 'shadow' || style === 'neon') for (const st of lines) put(st, style === 'outline' ? 1.1 : 1);
    if (!out.length) for (const st of lines) put(st, 1);
    return out;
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
    const items = styled(lines, LINE[s.get('signSize')], colour(box), s.get('signOpacity'));
    const screen = toScreen(items.map((it) => it.pts));
    return ps.pen.drawAction(items.map((it, i) => ({ tool: 'pen', color: it.color, op: it.op, size: it.size, pts: screen[i] })));
  }

  // steps the intro takes in the replay, its pages included; a drawing takes from a few hundred
  // to many thousands. A pen line is a step a point, any other piece STEP
  const INTRO_STEPS = { short: 800, medium: 2000, long: 4000 };
  const STEP = 100;
  const steps = (items) => items.reduce((n, it) => n + it.pts.length - 1, 0);

  // a line again, a point every `step` along it
  function resample(st, step) {
    const out = [st[0]];
    let left = step;
    for (let i = 1; i < st.length; i++) {
      let [ax, ay] = st[i - 1];
      const [bx, by] = st[i];
      let d = Math.hypot(bx - ax, by - ay);
      while (d >= left) {
        const u = left / d;
        ax += (bx - ax) * u; ay += (by - ay) * u;
        out.push([ax, ay]);
        d -= left;
        left = step;
      }
      left -= d;
    }
    const end = st[st.length - 1], last = out[out.length - 1];
    if (Math.hypot(end[0] - last[0], end[1] - last[1]) > 0.5) out.push(end);
    return out;
  }

  // "Drawn by <you>" in the intro, so the album says who made it to everyone, in a word
  const W = 1516, H = 848;
  const nameText = () => { const n = s.get('introName') && ps.lobby && ps.lobby.myNick ? ps.lobby.myNick() : ''; return n ? ps.t('intro.by', { name: n }) : ''; };
  const canIntro = () => has() || !!nameText();

  // the words as Gartic fill pieces, white: one for each part of the letters that holds together,
  // each with its first rect as the root, as Gartic's own bucket sends them (ps-on-gartic-lab,
  // docs/gartic-fills.md); each comes all at once in the replay, a step of 100
  function textPieces(words, cy, most) {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    const font = (px) => '700 ' + px + 'px system-ui, -apple-system, "Segoe UI", Arial, sans-serif';
    let px = most;
    ctx.font = font(px);
    while (px > 28 && ctx.measureText(words).width > W * 0.84) { px -= 4; ctx.font = font(px); }
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(words, W / 2, cy);
    const px4 = ctx.getImageData(0, 0, W, H).data;
    const mask = new Uint8Array(W * H);
    let any = false;
    for (let i = 0; i < mask.length; i++) if (px4[i * 4 + 3] >= 128) { mask[i] = 1; any = true; }
    return any ? ps.fill.pieces(mask, ['#ffffff', 10]) : null;
  }
  // where the words go: above the signature, or alone in the middle
  const nameAt = () => (has() ? [H * 0.2, 84] : [H * 0.5, 120]);
  const namePieces = () => { const words = nameText(); return words ? textPieces(words, ...nameAt()) : null; };

  // Paper units: the signature big and white, written slowly, then the hold. With your name
  // above it, the signature goes lower; with no signature, the name alone in the middle.
  // The two pages and each piece of the name take STEP; the signature about two thirds of what's
  // left of the intro's steps, the hold the rest
  function introItems(names = (namePieces() || []).length) {
    const named = names > 0;
    const want = INTRO_STEPS[s.get('introLength')] || INTRO_STEPS.medium;
    const room = Math.max(0, want - (2 + names) * STEP);
    let items = [];
    if (has()) {
      const list = strokes(), b = bounds(list);
      const top = named ? H * 0.36 : 0, area = named ? H * 0.54 : H;
      const k = Math.min(W * 0.6 / b.w, (named ? area * 0.9 : H * 0.5) / b.h);
      const ox = (W - b.w * k) / 2, oy = top + (area - b.h * k) / 2;
      const big = list.map((st) => st.map(([x, y]) => [ox + (x - b.x0) * k, oy + (y - b.y0) * k]));
      // never closer than 2 units, or Gartic drops the point
      const length = big.reduce((n, st) => n + st.slice(1).reduce((m, q, i) => m + Math.hypot(q[0] - st[i][0], q[1] - st[i][1]), 0), 0);
      const per = Math.max(1, styled([[[0, 0], [1, 1]]], 12, '#ffffff', 10).length);
      const step = Math.max(2, (length * per) / Math.max(1, room * 0.65));
      items = styled(big.map((st) => resample(st, step)), 12, '#ffffff', 10);
    }
    // the hold: a black line on the black page, back and forth along the top, away from the rest
    let left = room - steps(items);
    const holds = [];
    for (let row = 0; left > 0; row++) {
      const pts = [];
      const y = 18 + (row % 4) * 12;
      for (let x = 30; x <= 1486 && pts.length < 400 && left > 0; x += 12) { pts.push([row % 2 ? W - x : x, y + ((pts.length % 2) * 6)]); left--; }
      if (pts.length > 1) holds.push({ color: '#000000', op: 10, size: 6, pts });
      else break;
    }
    return [...items, ...holds];
  }

  // a pen line in Gartic's form: first point, then steps, whole units, no empty steps
  function penPiece(it) {
    const r = it.pts.map(([x, y]) => [Math.round(x), Math.round(y)]);
    const out = [1, 0, [it.color, it.size, it.op], r[0][0], r[0][1]];
    for (let i = 1; i < r.length; i++) { const dx = r[i][0] - r[i - 1][0], dy = r[i][1] - r[i - 1][1]; if (dx || dy) out.push(dx, dy); }
    if (out.length === 5) out.push(0, 0);
    return out;
  }

  // black page, your name, your signature, the hold, white page: one undo
  function intro() {
    if (!canIntro() || !ps.pen || !ps.pen.paper()) return;
    const turn = ps.socket.turn();
    introTurn = turn ? turn.turnNum : null;
    const name = namePieces() || [];
    const items = introItems(name.length);
    const page = (colour) => [6, 0, [colour, 4, 10], -4, -4, W + 4, H + 4];
    ps.log.info('signature', 'Drawing the intro (' + (steps(items) + (name.length + 2) * STEP) + ' steps of the replay' + (name.length ? ', with your name in ' + name.length + ' pieces' : '') + ')');
    ps.pen.sendPieces([page('#000000'), ...name, ...items.map(penPiece), page('#ffffff')]);
  }

  // the intro's black and white pages are Gartic's filled rectangle, which Animation games don't have
  const pages = () => !ps.gartic.book() || !!ps.gartic.toolButton('rec');

  // Under the drawing Gartic can show the frame before (Animation, at .25) and a background (the
  // games with one): pages/draw, the paper's props lastDraw and background. The intro's white
  // page would cover them for the whole turn
  function underneath() {
    const c = ps.gartic.canvas();
    const p = c && ps.lobby && ps.lobby.propsOf(c, (x) => 'lastDraw' in x && 'background' in x, 12);
    if (p) return !!(p.lastDraw || p.background);
    // no props: their canvases, under the drawing's and the line being drawn's
    return document.querySelectorAll('.draw .drawingContainer canvas').length > 2;
  }

  // once per drawing: the turn, or (when it isn't known) each time the draw screen comes up;
  // never when Done is pressed to take the drawing back (it's handed in: the paper is locked)
  let screenCount = 0;
  ps.on('screen', (screen) => { if (screen === 'draw') screenCount++; });
  const drawingKey = () => { const turn = ps.socket.turn(); return turn ? 'turn-' + turn.turnNum : 'screen-' + screenCount; };
  const wanted = () => s.get('signEvery') && has() && !ps.classic() && !ps.gartic.handedIn() && signedTurn !== drawingKey();
  const done = ps.controls.done;
  // Gartic's own button too (Classic): features/confirm-done.js
  ps.controls.done = () => { if (wanted()) sign(); done(); };

  // Gartic can keep the draw screen across turns, so a new turn triggers it too
  function maybeIntro() {
    if (!s.get('introMine') || !canIntro() || ps.classic()) return;
    setTimeout(() => {
      const turn = ps.socket.turn();
      // only once the turn is known: the screen can show up before it, and then it would come twice
      if (!(ps.gartic.screen() === 'draw' && ps.gartic.book() && turn && introTurn !== turn.turnNum)) return;
      if (underneath()) { ps.log.info('signature', 'No intro: its white page would cover the frame before or the background'); return; }
      if (!pages()) { ps.log.info('signature', 'No intro: this game has no filled rectangle for its pages'); return; }
      intro();
    }, 600);
  }
  ps.on('screen', (screen) => { if (screen === 'draw') maybeIntro(); });
  ps.on('turn', maybeIntro);
  // each game counts its turns from 0 again
  ps.on('game', () => { signedTurn = null; introTurn = null; });

  // ----- by hand, from the bar under the paper -----

  // the intro covers the paper in white: only before anything is drawn
  const blank = () => ps.inject.count() === 0 && !(ps.layers && ps.layers.waiting()) && !(ps.pen && ps.pen.linesWaiting());
  function introNow() {
    const turn = ps.socket.turn();
    if (!canIntro()) return { ok: false, why: 'sign.now.introNothing' };
    if (turn && introTurn === turn.turnNum) return { ok: false, why: 'sign.now.introDone' };
    if (ps.gartic.handedIn()) return { ok: false, why: 'sign.now.handedIn' };
    if (!pages()) return { ok: false, why: 'sign.now.introNoPages' };
    if (!blank()) return { ok: false, why: 'sign.now.introNotBlank' };
    return { ok: true, why: 'sign.now.intro.note' };
  }
  function signNow() {
    if (!has()) return { ok: false, why: 'sign.now.signNothing' };
    if (signedTurn === drawingKey()) return { ok: false, why: 'sign.now.signDone' };
    if (ps.gartic.handedIn()) return { ok: false, why: 'sign.now.handedIn' };
    return { ok: true, why: s.get('signEvery') ? 'sign.now.sign.auto' : 'sign.now.sign.note' };
  }

  ps.signature = {
    introNow, signNow, due: wanted,
    introByHand() { if (introNow().ok) intro(); },
    signByHand() { if (signNow().ok) sign(); },
    PAD, WIDTH, LINE, STYLES, INTRO_STEPS, has, strokes, place, styled, sign, intro, introItems, textPieces, namePieces, nameText, underneath,
    linesToSend: () => styled(strokes(), LINE[s.get('signSize')], '#1a1a1a', 10).length,
    // units of the replay the signature takes when it goes at Done: a point each
    steps: () => (wanted() ? styled(place(s.get('signCorner'), s.get('signSize')).lines, LINE[s.get('signSize')], '#1a1a1a', 10).reduce((n, it) => n + it.pts.length, 0) : 0),
  };
})();
