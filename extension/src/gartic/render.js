// Renders pieces exactly as Gartic does (ported from its code, build 7ZN9U_-DiX_eLmlWfyVr6).
// A piece is [tool, id, ...], as in a turn's "previous", the album, and what we send.

(() => {
  const ps = window.PsOnGartic;
  const PEN = 1, ERASER = 2, LINE = 3, RECT = 4, ELLIPSE = 5, RECT_FILLED = 6, ELLIPSE_FILLED = 7, FILL = 8, NOTE = 10, DOT_LESS = 11, CLEAR = 12;

  // pen/eraser data: x, y, then relative steps
  function trace(ctx, d) {
    let at = [d[1], d[2]];
    ctx.beginPath();
    ctx.moveTo(...at);
    for (let i = 3; i < d.length; i += 2) {
      const from = at;
      at = [from[0] + d[i], from[1] + d[i + 1]];
      ctx.quadraticCurveTo(from[0], from[1], from[0] + (at[0] - from[0]) / 2, from[1] + (at[1] - from[1]) / 2);
    }
    ctx.lineTo(at[0], at[1]);
  }

  function ellipse(ctx, d) {
    const rx = (d[3] - d[1]) / 2, ry = (d[4] - d[2]) / 2;
    const cx = Math.round(d[1] + rx), cy = Math.round(d[2] + ry), k = (Math.sqrt(2) - 1) / 3 * 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy - ry);
    ctx.bezierCurveTo(cx + k * rx, cy - ry, cx + rx, cy - k * ry, cx + rx, cy);
    ctx.bezierCurveTo(cx + rx, cy + k * ry, cx + k * rx, cy + ry, cx, cy + ry);
    ctx.bezierCurveTo(cx - k * rx, cy + ry, cx - rx, cy + k * ry, cx - rx, cy);
    ctx.bezierCurveTo(cx - rx, cy - k * ry, cx - k * rx, cy - ry, cx, cy - ry);
  }

  // scale: px per paper unit; clear: eraser cuts holes instead of painting white; notes: draw red notes
  function draw(ctx, pieces, scale = 1, { clear = false, notes = false, width = 1516 } = {}) {
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.save();
    const later = [];
    for (const [tool, , ...raw] of pieces || []) {
      if (tool === NOTE) { if (notes) later.push(raw.slice()); continue; }
      const d = raw.slice();
      ctx.save();
      if (tool === CLEAR) {
        if (clear) ctx.clearRect(0, 64 * scale, width * scale, 848 * scale);
        else { ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.rect(0, 64 * scale, width * scale, 848 * scale); ctx.fill(); }
      } else if (tool === FILL && Array.isArray(d[0])) {
        ctx.fillStyle = d[0][0];
        ctx.globalAlpha = d[0][1] / 10;
        ctx.beginPath();
        for (let i = 1; i < d.length; i += 5) ctx.rect(d[i] * scale, d[i + 1] * scale, d[i + 2] * scale, d[i + 3] * scale);
        ctx.fill();
      } else if (tool !== FILL && (tool === ERASER ? typeof d[0] === 'number' : Array.isArray(d[0]))) {
        // a piece with no style (seen in albums: just [tool, id]) draws nothing and stops nothing
        for (let i = 1; i < d.length; i++) d[i] *= scale;
        if (d.length > 3) {
          if (tool === ERASER) {
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = d[0] * scale;
            if (clear) ctx.globalCompositeOperation = 'destination-out';
            trace(ctx, d);
            ctx.stroke();
          } else {
            const [colour, size, opacity] = d[0];
            ctx.strokeStyle = ctx.fillStyle = colour;
            ctx.lineWidth = size * scale;
            ctx.globalAlpha = opacity / 10;
            const x = Math.min(d[1], d[3]), y = Math.min(d[2], d[4]), w = Math.abs(d[3] - d[1]), h = Math.abs(d[4] - d[2]);
            if (tool === PEN) { trace(ctx, d); ctx.stroke(); }
            else if (tool === LINE) { ctx.beginPath(); ctx.moveTo(d[1], d[2]); ctx.lineTo(d[3], d[4]); ctx.stroke(); }
            else if (tool === RECT) { ctx.beginPath(); ctx.rect(x, y, w, h); ctx.stroke(); }
            else if (tool === RECT_FILLED) { ctx.beginPath(); ctx.rect(x, y, w, h); ctx.fill(); }
            else if (tool === ELLIPSE) { ellipse(ctx, d); ctx.stroke(); }
            else if (tool === ELLIPSE_FILLED) { ellipse(ctx, d); ctx.fill(); }
          }
        } else if (![RECT_FILLED, ELLIPSE_FILLED, DOT_LESS].includes(tool)) {
          // single click: dot
          if (tool === ERASER) { ctx.fillStyle = '#FFFFFF'; ctx.lineWidth = d[0] * scale; if (clear) ctx.globalCompositeOperation = 'destination-out'; }
          else { ctx.fillStyle = d[0][0]; ctx.lineWidth = d[0][1] * scale; ctx.globalAlpha = d[0][2] / 10; }
          ctx.beginPath();
          ctx.arc(d[1], d[2], ctx.lineWidth / 2, 0, 2 * Math.PI);
          ctx.fill();
        }
      }
      ctx.restore();
    }
    for (const d of later) {
      for (let i = 1; i < d.length; i++) d[i] *= scale;
      ctx.strokeStyle = '#CC0053';
      ctx.lineWidth = 4 * scale;
      ctx.globalAlpha = 1;
      trace(ctx, d);
      ctx.stroke();
    }
    ctx.restore();
  }

  // under: a background, as on Gartic's paper: the eraser and a 12 on the drawing let it show
  function picture(pieces, { width = 1516, height = 848, scale = 1, under = null } = {}) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (!under) { draw(ctx, pieces, scale, { width }); return canvas; }
    draw(ctx, under, scale, { width });
    const top = document.createElement('canvas');
    top.width = canvas.width; top.height = canvas.height;
    draw(top.getContext('2d'), pieces, scale, { width, clear: true });
    ctx.drawImage(top, 0, 0);
    return canvas;
  }

  // Exquisite corpse's joined drawings (pages/book, its PNG): each drawing under the one before,
  // over its last 64 units; a page is clear where nothing's drawn, so the strip above shows through
  function joined(drawings, { width = 1516, scale = 1 } = {}) {
    const step = 848 - 64;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round((64 + Math.max(1, drawings.length) * step) * scale);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawings.forEach((pieces, i) => {
      const page = document.createElement('canvas');
      page.width = canvas.width;
      page.height = Math.round(848 * scale);
      draw(page.getContext('2d'), pieces, scale, { width });
      ctx.drawImage(page, 0, Math.round(i * step * scale));
    });
    return canvas;
  }

  // a turn's "previous" can also be text
  const isDrawing = (data) => Array.isArray(data) && data.length > 0 && data.every((p) => Array.isArray(p) && typeof p[0] === 'number');

  // a drawing, replayed as in Gartic (component 6465): 1200 ms / speed for what comes after the
  // last 11 (what's before is there from the start), shared out in units: a pen, eraser or note line
  // one a point, any other piece 100. A line shows point by point and takes a step more than its
  // points; any other piece shows whole as soon as the one before is done (the first one, when its
  // own time is up). Notes are red, over everything; on a background the eraser and a 12 uncover it.
  const units = (pc) => ([PEN, ERASER, NOTE].includes(pc[0]) ? Math.max(1, (pc.length - 3) / 2) : 100);
  const lineLike = (pc) => [PEN, ERASER, NOTE].includes(pc[0]);
  const steps = (pc) => (lineLike(pc) ? units(pc) + 1 : 100);

  // paint(t) draws on canvas what the replay shows at t, 0 to 1 of its whole length; length: how
  // much longer than 1200 ms / speed it really lasts
  function replayer(canvas, data, { width = 1516, background = null } = {}) {
    const pieces = (data || []).filter((pc) => Array.isArray(pc));
    let from = 0;
    for (let i = pieces.length - 1; i >= 0; i--) if (pieces[i][0] === DOT_LESS) { from = i + 1; break; }
    const nominal = pieces.slice(from).reduce((n, pc) => n + units(pc), 0) || 1;
    const real = pieces.slice(from).reduce((n, pc) => n + steps(pc), 0) || 1;
    const ctx = canvas.getContext('2d');
    const scale = canvas.width / width;
    const layer = () => { const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height; return c; };
    const own = (list) => list.filter((pc) => pc[0] !== NOTE);
    // the drawing on its own layer, clear where nothing's drawn, as Gartic's canvas
    const done = layer(), dctx = done.getContext('2d');
    let under = null, scratch = null, drawn = -1;
    if (background) { under = layer(); draw(under.getContext('2d'), background, scale, { width }); }

    function reset() {
      dctx.clearRect(0, 0, done.width, done.height);
      draw(dctx, own(pieces.slice(0, from)), scale, { width, clear: true });
      drawn = from;
    }

    function paint(t) {
      if (drawn < 0) reset();
      let left = Math.max(0, Math.min(1, t)) * real, j = from, partial = null;
      for (; j < pieces.length; j++) {
        const pc = pieces[j], s = steps(pc);
        if (left >= s) { left -= s; continue; }
        if (lineLike(pc)) { if (j > from || left >= 1) partial = pc.slice(0, 3 + (Math.floor(left) + 1) * 2); }
        else if (j > from) j++;
        break;
      }
      if (j < drawn) reset();
      if (j > drawn) { draw(dctx, own(pieces.slice(drawn, j)), scale, { width, clear: true }); drawn = j; }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      if (under) ctx.drawImage(under, 0, 0);
      let top = done;
      if (partial && partial[0] === ERASER) {
        scratch = scratch || layer();
        const sx = scratch.getContext('2d');
        sx.clearRect(0, 0, scratch.width, scratch.height);
        sx.drawImage(done, 0, 0);
        draw(sx, [partial], scale, { width, clear: true });
        top = scratch;
      }
      ctx.drawImage(top, 0, 0);
      if (partial && partial[0] === PEN) draw(ctx, [partial], scale, { width });
      const notes = pieces.slice(0, j).filter((pc) => pc[0] === NOTE);
      if (partial && partial[0] === NOTE) notes.push(partial);
      if (notes.length) draw(ctx, notes, scale, { width, notes: true });
    }

    return { paint, length: real / nominal };
  }

  function player(canvas, data, { width = 1516, background = null, speed = () => 1, onFrame = () => {}, onEnd = () => {} } = {}) {
    const r = replayer(canvas, data, { width, background });
    let t = 0, playing = false, at = 0, raf = 0;
    const reset = () => {};
    const paint = () => r.paint(t);

    function frame(now) {
      if (!playing) return;
      t = Math.min(1, t + (now - at) / (1200 / speed() * r.length));
      at = now;
      paint();
      onFrame(t);
      if (t >= 1) { playing = false; onEnd(); return; }
      raf = requestAnimationFrame(frame);
    }

    const api = {
      play() { if (t >= 1) { t = 0; reset(); } playing = true; at = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); },
      pause() { playing = false; cancelAnimationFrame(raf); },
      restart() { t = 0; reset(); paint(); api.play(); },
      end() { playing = false; cancelAnimationFrame(raf); t = 1; paint(); },
      toggle() { if (playing) api.pause(); else api.play(); },
      playing: () => playing,
      finished: () => t >= 1,
      progress: () => t,
      stop() { playing = false; cancelAnimationFrame(raf); },
    };
    reset();
    paint();
    return api;
  }


  ps.render = { draw, picture, joined, isDrawing, player, replayer, units };
})();
