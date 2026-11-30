// The album on screen as a video (MP4, or WebM where Chrome can't make MP4) or a GIF: each page
// on Gartic's violet desk, who made it with their avatar, the sentence in a card or the drawing
// replayed, and Ps On Gartic's mark small in a corner. Gartic's own file (its logo) stays one
// click away in the same window (gartic/book.js download).

(() => {
  const ps = window.PsOnGartic;
  const W = 1280, H = 720;
  const TEXT_S = 2.6, DRAW_S = 2.8, HOLD_S = 1.6;
  const INK = '#201255';

  // ----- the album -----

  function album() {
    const st = ps.book && ps.book.state();
    if (!st) return null;
    const T = ps.book.TYPE;
    const avatar = (u) => (u && u.avatar != null ? location.origin + '/images/avatar/' + u.avatar + '.svg' : null);
    const pages = st.pages
      .filter((x) => x.active !== false && !x.block && ((x.type === T.text && typeof x.data === 'string' && x.data.trim()) || (x.type === T.drawing && ps.render.isDrawing(x.data))))
      .map((x) => ({
        text: x.type === T.text ? ps.words.cover(x.data).text : null,
        pieces: x.type === T.drawing ? x.data : null,
        nick: ps.words.nick((x.user && x.user.nick) || ''),
        avatar: avatar(x.user),
      }));
    // a drawing says what it had to be: the sentence before it
    pages.forEach((p, i) => { if (p.pieces && i > 0 && pages[i - 1].text) p.prompt = pages[i - 1].text; });
    return { pages, width: st.width || 1516, ended: st.ended, book: st.bookNum };
  }

  // seconds each page takes, and where it starts
  function timeline(pages) {
    let at = 0;
    const out = pages.map((p) => { const d = p.pieces ? DRAW_S + HOLD_S : TEXT_S; const x = { page: p, start: at, length: d }; at += d; return x; });
    return { scenes: out, length: at };
  }

  // ----- drawing a page at a moment -----

  const load = (src) => new Promise((done) => {
    if (!src) { done(null); return; }
    const img = new Image();
    img.onload = () => done(img);
    img.onerror = () => done(null);
    img.src = src;
  });

  // a drawing replayed up to t (0-1), as Gartic's album does: pen lines grow, other pieces appear
  function replayer(pieces, width, scale) {
    const list = pieces.filter((pc) => pc[0] !== 10);
    let from = 0;
    for (let i = list.length - 1; i >= 0; i--) if (list[i][0] === 12) { from = i + 1; break; }
    const units = (pc) => ([1, 2].includes(pc[0]) ? Math.max(1, (pc.length - 3) / 2) : 100);
    const total = list.slice(from).reduce((n, pc) => n + units(pc), 0) || 1;
    const done = document.createElement('canvas');
    done.width = Math.round(width * scale);
    done.height = Math.round(848 * scale);
    const dctx = done.getContext('2d');
    let drawn = -1;
    const view = document.createElement('canvas');
    view.width = done.width; view.height = done.height;
    const vctx = view.getContext('2d');
    function reset() {
      dctx.setTransform(1, 0, 0, 1, 0, 0);
      dctx.fillStyle = '#fff';
      dctx.fillRect(0, 0, done.width, done.height);
      ps.render.draw(dctx, list.slice(0, from), scale, { width });
      drawn = from;
    }
    return (t) => {
      if (drawn < 0) reset();
      let left = Math.max(0, Math.min(1, t)) * total, j = from, partial = null;
      for (; j < list.length; j++) {
        const u = units(list[j]);
        if (left < u) { if ([1, 2].includes(list[j][0])) partial = list[j].slice(0, 3 + (Math.floor(left) + 1) * 2); break; }
        left -= u;
      }
      if (j < drawn) reset();
      if (j > drawn) { ps.render.draw(dctx, list.slice(drawn, j), scale, { width }); drawn = j; }
      vctx.setTransform(1, 0, 0, 1, 0, 0);
      vctx.drawImage(done, 0, 0);
      if (partial) ps.render.draw(vctx, [partial], scale, { width });
      return view;
    };
  }

  function rounded(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrap(ctx, text, max) {
    const words = text.split(/\s+/);
    const lines = [];
    let line = '';
    for (const w of words) {
      const next = line ? line + ' ' + w : w;
      if (ctx.measureText(next).width > max && line) { lines.push(line); line = w; } else line = next;
    }
    if (line) lines.push(line);
    return lines;
  }

  // a scene maker for canvas size w x h; draw(scene, t) paints one moment
  async function stage(data, w, h) {
    const k = w / W;
    const avatars = new Map();
    await Promise.all([...new Set(data.pages.map((p) => p.avatar))].map(async (src) => avatars.set(src, await load(src))));
    const logo = await load(ps.logo);
    const players = new Map();
    const font = (px, weight = 700) => weight + ' ' + Math.round(px * k) + 'px "Black", "Ps Atkinson", system-ui, sans-serif';

    // the desk: Gartic's violet to red, with its faint rays
    const desk = document.createElement('canvas');
    desk.width = w; desk.height = h;
    const d = desk.getContext('2d');
    const g = d.createLinearGradient(w * 0.66, 0, w * 0.34, h);
    g.addColorStop(0, '#5c09be');
    g.addColorStop(1, '#cf305d');
    d.fillStyle = g;
    d.fillRect(0, 0, w, h);
    d.fillStyle = 'rgba(255,255,255,.045)';
    const cx = w / 2, cy = h * 1.2, R = Math.hypot(w, h) * 1.5;
    for (let a = 0; a < 360; a += 10) {
      d.beginPath(); d.moveTo(cx, cy);
      d.arc(cx, cy, R, (a - 90) * Math.PI / 180, (a - 85) * Math.PI / 180);
      d.closePath(); d.fill();
    }

    const card = { x: 40 * k, y: 104 * k, w: w - 80 * k, h: h - 104 * k - 64 * k };

    return (scene, t, index, count) => (ctx) => {
      const p = scene.page;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(desk, 0, 0);
      // who, and the page number
      const av = avatars.get(p.avatar);
      const ax = 44 * k, ay = 22 * k, as = 64 * k;
      ctx.save();
      ctx.beginPath(); ctx.arc(ax + as / 2, ay + as / 2, as / 2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fill();
      ctx.clip();
      if (av) ctx.drawImage(av, ax, ay, as, as);
      ctx.restore();
      ctx.fillStyle = '#fff';
      ctx.font = font(30);
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(p.nick || '', ax + as + 16 * k, ay + 30 * k);
      ctx.font = font(18, 600);
      ctx.fillStyle = 'rgba(255,255,255,.78)';
      // "drew: a cat on a motorbike", cut to fit before the page number
      let sub = p.pieces ? (p.prompt ? ps.t('movie.drewThis', { text: p.prompt }) : ps.t('movie.drew')) : ps.t('movie.wrote');
      const room = w - (ax + as + 16 * k) - 160 * k;
      if (ctx.measureText(sub).width > room) { while (sub.length > 4 && ctx.measureText(sub + '...').width > room) sub = sub.slice(0, -1); sub = sub.trimEnd() + '...'; }
      ctx.fillText(sub, ax + as + 16 * k, ay + 56 * k);
      ctx.font = font(22);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#fff';
      ctx.fillText((index + 1) + ' / ' + count, w - 44 * k, ay + 44 * k);
      ctx.textAlign = 'left';
      // the card
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,.35)';
      ctx.shadowBlur = 18 * k;
      ctx.shadowOffsetY = 6 * k;
      rounded(ctx, card.x, card.y, card.w, card.h, 16 * k);
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.restore();
      if (p.pieces) {
        const pad = 14 * k;
        const fit = Math.min((card.w - pad * 2) / data.width, (card.h - pad * 2) / 848);
        // pages come in order: only the one on show keeps its canvases
        if (!players.has(p)) { players.clear(); players.set(p, replayer(p.pieces, data.width, fit)); }
        const view = players.get(p)(t / DRAW_S);
        ctx.drawImage(view, card.x + (card.w - view.width) / 2, card.y + (card.h - view.height) / 2);
      } else {
        let size = 54;
        let lines;
        for (; size > 22; size -= 4) {
          ctx.font = font(size);
          lines = wrap(ctx, p.text, card.w - 120 * k);
          if (lines.length * size * 1.25 * k <= card.h - 80 * k) break;
        }
        ctx.fillStyle = INK;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const lh = size * 1.25 * k;
        lines.forEach((ln, i) => ctx.fillText(ln, w / 2, card.y + card.h / 2 + (i - (lines.length - 1) / 2) * lh));
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
      }
      // Ps On Gartic's mark, small
      const ls = 30 * k;
      ctx.globalAlpha = 0.9;
      if (logo) ctx.drawImage(logo, w - 44 * k - ls - 128 * k, h - 48 * k, ls, ls);
      ctx.font = font(18);
      ctx.fillStyle = '#fff';
      ctx.fillText(ps.name, w - 44 * k - 122 * k, h - 26 * k);
      ctx.globalAlpha = 1;
    };
  }

  // which scene is on at second s
  function at(tl, s) {
    let i = tl.scenes.findIndex((x) => s < x.start + x.length);
    if (i < 0) i = tl.scenes.length - 1;
    return { scene: tl.scenes[i], i, t: Math.min(s - tl.scenes[i].start, tl.scenes[i].length) };
  }

  // ----- video: played once in real time into MediaRecorder -----

  const videoType = () => ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm']
    .find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || null;

  async function video(data, progress = () => {}) {
    const type = videoType();
    if (!type) throw new Error('no video recorder in this browser');
    const tl = timeline(data.pages);
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    const paint = await stage(data, W, H);
    const stream = canvas.captureStream(30);
    const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 4000000 });
    const chunks = [];
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    const stopped = new Promise((r) => { rec.onstop = r; });
    const first = at(tl, 0);
    paint(first.scene, 0, first.i, data.pages.length)(ctx);
    rec.start(500);
    const t0 = performance.now();
    await new Promise((finish) => {
      const step = () => {
        const s = (performance.now() - t0) / 1000;
        const now = at(tl, Math.min(s, tl.length));
        paint(now.scene, now.t, now.i, data.pages.length)(ctx);
        progress(Math.min(1, s / tl.length));
        if (s >= tl.length + 0.3) { finish(); return; }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    rec.stop();
    await stopped;
    for (const tr of stream.getTracks()) tr.stop();
    return new Blob(chunks, { type: type.split(';')[0] });
  }

  // ----- GIF: frames made one by one, a palette of 256, LZW -----
  // Nothing piles up: the palette comes from a first look at some frames, then each frame is
  // drawn, compared with the one before and written, and the file grows in fixed chunks.

  function writer() {
    const parts = [];
    let buf = new Uint8Array(1 << 16), n = 0;
    const byte = (v) => {
      if (n === buf.length) { parts.push(buf); buf = new Uint8Array(1 << 16); n = 0; }
      buf[n++] = v;
    };
    return {
      byte,
      bytes: (list) => { for (const v of list) byte(v); },
      word: (v) => { byte(v & 255); byte((v >> 8) & 255); },
      blob: (type) => new Blob([...parts, buf.subarray(0, n)], { type }),
    };
  }

  // the codes, in sub-blocks of 255
  function lzw(out, indices, minCode) {
    const block = new Uint8Array(255);
    let fill = 0;
    const flush = () => { out.byte(fill); for (let i = 0; i < fill; i++) out.byte(block[i]); fill = 0; };
    const put = (b) => { block[fill++] = b; if (fill === 255) flush(); };
    let cur = 0, bits = 0;
    const clear = 1 << minCode, eoi = clear + 1;
    let size = minCode + 1, next = eoi + 1;
    let dict = new Map();
    const emit = (code) => {
      cur |= code << bits;
      bits += size;
      while (bits >= 8) { put(cur & 255); cur >>>= 8; bits -= 8; }
    };
    out.byte(minCode);
    emit(clear);
    let prefix = indices[0];
    for (let i = 1; i < indices.length; i++) {
      const c = indices[i];
      const key = prefix * 4096 + c;
      const hit = dict.get(key);
      if (hit !== undefined) { prefix = hit; continue; }
      emit(prefix);
      if (next < 4096) {
        dict.set(key, next++);
        if (next > (1 << size) && size < 12) size++;
      } else {
        emit(clear);
        dict = new Map();
        size = minCode + 1;
        next = eoi + 1;
      }
      prefix = c;
    }
    emit(prefix);
    emit(eoi);
    if (bits > 0) put(cur & 255);
    if (fill) flush();
    out.byte(0);
  }

  // the commonest colours of the frames it's shown (4 bits a channel), as one palette
  function colours() {
    const counts = new Map();
    return {
      add(d) {
        for (let i = 0; i < d.length; i += 4 * 7) {
          const key = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4);
          const c = counts.get(key) || [0, 0, 0, 0];
          c[0] += d[i]; c[1] += d[i + 1]; c[2] += d[i + 2]; c[3]++;
          counts.set(key, c);
        }
      },
      palette() {
        const top = [...counts.values()].sort((a, b) => b[3] - a[3]).slice(0, 256);
        const pal = top.map((c) => [Math.round(c[0] / c[3]), Math.round(c[1] / c[3]), Math.round(c[2] / c[3])]);
        while (pal.length < 256) pal.push([0, 0, 0]);
        return pal;
      },
    };
  }

  function indexer(pal) {
    const cache = new Int16Array(32768).fill(-1);
    return (r, g, b) => {
      const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
      let c = cache[key];
      if (c >= 0) return c;
      let best = 0, bd = Infinity;
      for (let i = 0; i < pal.length; i++) {
        const dr = pal[i][0] - r, dg = pal[i][1] - g, db = pal[i][2] - b;
        const dd = dr * dr * 2 + dg * dg * 4 + db * db * 3;
        if (dd < bd) { bd = dd; best = i; }
      }
      cache[key] = best;
      return best;
    };
  }

  async function gif(data, progress = () => {}, { width = 640, fps = 10 } = {}) {
    const w = width, h = Math.round(width * H / W);
    const tl = timeline(data.pages);
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const paint = await stage(data, w, h);
    const n = Math.ceil(tl.length * fps);
    const frame = (f) => {
      const now = at(tl, Math.min(f / fps, tl.length));
      paint(now.scene, now.t, now.i, data.pages.length)(ctx);
      return ctx.getImageData(0, 0, w, h).data;
    };
    const breathe = () => new Promise((r) => setTimeout(r, 0));

    // the palette from one frame in three
    const seen = colours();
    for (let f = 0; f <= n; f += 3) {
      seen.add(frame(f));
      if (f % 30 === 0) { progress(0.25 * f / n); await breathe(); }
    }
    const pal = seen.palette();
    const idx = indexer(pal);

    const out = writer();
    out.bytes('GIF89a'.split('').map((c) => c.charCodeAt(0)));
    out.word(w); out.word(h);
    out.bytes([0xf7, 0, 0]); // global palette of 256
    for (const [r, g, b] of pal) out.bytes([r, g, b]);
    out.bytes([0x21, 0xff, 11, ...'NETSCAPE2.0'.split('').map((c) => c.charCodeAt(0)), 3, 1, 0, 0, 0]); // loop forever

    // only what changed since the frame written before; the same frame again just waits longer
    function write(px, prev, same) {
      let x0 = w, y0 = h, x1 = -1, y1 = -1;
      if (prev) {
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          if (px[i] !== prev[i] || px[i + 1] !== prev[i + 1] || px[i + 2] !== prev[i + 2]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        }
      } else { x0 = 0; y0 = 0; x1 = w - 1; y1 = h - 1; }
      if (x1 < 0) { x0 = 0; y0 = 0; x1 = 0; y1 = 0; }
      const fw = x1 - x0 + 1, fh = y1 - y0 + 1;
      const ind = new Uint8Array(fw * fh);
      for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
        const i = ((y + y0) * w + x + x0) * 4;
        ind[y * fw + x] = idx(px[i], px[i + 1], px[i + 2]);
      }
      const delay = Math.round(100 * same / fps);
      out.bytes([0x21, 0xf9, 4, 0x04, delay & 255, (delay >> 8) & 255, 0, 0]);
      out.byte(0x2c); out.word(x0); out.word(y0); out.word(fw); out.word(fh); out.byte(0);
      lzw(out, ind, 8);
    }

    let written = null, held = null, same = 0;
    for (let f = 0; f <= n; f++) {
      const px = frame(f);
      if (held && sameFrame(px, held)) same++;
      else {
        if (held) { write(held, written, same); written = held; }
        held = px;
        same = 1;
      }
      if (f % 10 === 0) { progress(0.25 + 0.75 * f / n); await breathe(); }
    }
    write(held, written, same);
    out.byte(0x3b);
    return out.blob('image/gif');
  }

  function sameFrame(a, b) {
    for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) return false;
    return true;
  }

  // ----- the window -----

  function download(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    // inside our own frame: listeners on the page (another extension waiting for Gartic's file) don't see it
    (ps.ui.frame() || document.body).append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }

  let busy = false;
  function open() {
    const data = album();
    if (!data || !data.pages.length) return;
    const { el, icon } = ps.ui;
    const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
    const name = 'gartic-album-' + (data.book + 1) + '-' + stamp;
    const tl = timeline(data.pages);
    let state = { text: '', pct: 0 };
    const make = (kind) => async () => {
      if (busy) return;
      busy = true;
      state = { text: ps.t(kind === 'gif' ? 'movie.makingGif' : 'movie.makingVideo', { s: Math.ceil(tl.length) }), pct: 0 };
      ps.windows.refresh();
      try {
        const blob = kind === 'gif'
          ? await gif(data, (p) => { state.pct = p; bar.style.width = (p * 100) + '%'; })
          : await video(data, (p) => { state.pct = p; bar.style.width = (p * 100) + '%'; });
        const ext = kind === 'gif' ? 'gif' : blob.type.includes('mp4') ? 'mp4' : 'webm';
        download(blob, name + '.' + ext);
        state = { text: ps.t('movie.saved', { size: (blob.size / 1048576).toFixed(1) }), pct: 1 };
        ps.log.info('movie', 'Album saved as ' + ext + ', ' + Math.round(blob.size / 1024) + ' KB');
      } catch (e) {
        state = { text: ps.t('movie.failed'), pct: 0 };
        ps.log.error('movie', 'Could not make the album', e);
      }
      busy = false;
      ps.windows.refresh();
    };
    let bar = null;
    ps.windows.show({
      title: ps.t('movie.title'), iconName: 'album', onClose: () => {},
      body: () => {
        bar = el('i', { style: { width: (state.pct * 100) + '%' } });
        return [
          el('p', { class: 'explain' }, ps.t(data.ended ? 'movie.note' : 'movie.notYet', { n: data.pages.length, s: Math.ceil(tl.length) })),
          el('div', { class: 'movie-choices' },
            el('button', { class: 'theme-card movie-choice', disabled: busy, onclick: make('video') }, icon('play'), el('span', null, ps.t('movie.video'), el('small', null, ps.t('movie.video.note')))),
            el('button', { class: 'theme-card movie-choice', disabled: busy, onclick: make('gif') }, icon('picture'), el('span', null, ps.t('movie.gif'), el('small', null, ps.t('movie.gif.note')))),
            el('button', { class: 'theme-card movie-choice', disabled: busy || !data.ended, onclick: () => { ps.windows.close(); ps.book.download(); } }, icon('save'),
              el('span', null, ps.t('movie.gartic'), el('small', null, ps.t(data.ended ? 'movie.gartic.note' : 'movie.gartic.end'))))),
          state.text ? el('div', { class: 'movie-state' }, el('span', { class: 'al-progress' }, bar), el('small', null, state.text)) : null,
        ];
      },
    });
  }

  ps.albumMovie = { open, album, video, gif, timeline, videoType };
})();
