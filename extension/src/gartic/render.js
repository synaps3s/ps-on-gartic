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

  function picture(pieces, { width = 1516, height = 848, scale = 1 } = {}) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    draw(ctx, pieces, scale, { width });
    return canvas;
  }

  // a turn's "previous" can also be text
  const isDrawing = (data) => Array.isArray(data) && data.length > 0 && data.every((p) => Array.isArray(p) && typeof p[0] === 'number');

  // a drawing, replayed as in Gartic (component 6465): 1200 ms / speed for the whole
  // drawing; a pen, eraser or note line goes point by point, one unit each, any other piece
  // appears at once and counts 100. Pieces before the last 11 (where the new part of a drawing
  // starts) are there from the start; a 12 is a white page like any other piece.
  const units = (pc) => ([PEN, ERASER, NOTE].includes(pc[0]) ? Math.max(1, (pc.length - 3) / 2) : 100);

  function player(canvas, data, { width = 1516, background = null, speed = () => 1, onFrame = () => {}, onEnd = () => {} } = {}) {
    const pieces = (data || []).filter((pc) => pc[0] !== NOTE);
    let from = 0;
    for (let i = pieces.length - 1; i >= 0; i--) if (pieces[i][0] === DOT_LESS) { from = i + 1; break; }
    const total = pieces.slice(from).reduce((n, pc) => n + units(pc), 0) || 1;
    const ctx = canvas.getContext('2d');
    const scale = canvas.width / width;
    const done = document.createElement('canvas');
    done.width = canvas.width;
    done.height = canvas.height;
    const dctx = done.getContext('2d');
    let t = 0, playing = false, at = 0, raf = 0, drawn = 0;

    function reset() {
      dctx.fillStyle = '#fff';
      dctx.fillRect(0, 0, done.width, done.height);
      if (background) draw(dctx, background, scale, { width });
      draw(dctx, pieces.slice(0, from), scale, { width });
      drawn = from;
    }

    function paint() {
      let left = t * total, j = from, partial = null;
      for (; j < pieces.length; j++) {
        const u = units(pieces[j]);
        if (left < u) {
          if ([1, 2, 10].includes(pieces[j][0])) partial = pieces[j].slice(0, 3 + (Math.floor(left) + 1) * 2);
          break;
        }
        left -= u;
      }
      if (j < drawn) reset();
      if (j > drawn) { draw(dctx, pieces.slice(drawn, j), scale, { width }); drawn = j; }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(done, 0, 0);
      if (partial) draw(ctx, [partial], scale, { width });
    }

    function frame(now) {
      if (!playing) return;
      t = Math.min(1, t + (now - at) / (1200 / speed()));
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


  ps.render = { draw, picture, isDrawing, player, units };
})();
