// The Light: a sun you put on the paper, and the Light layer on top (features/layers.js) worked out
// from the drawing by features/light-math.js. It follows the drawing, the sun and the options until
// it goes, last of all. The sun is on your screen only; the light is pieces like any others.

(() => {
  const ps = window.PsOnGartic;
  const s = ps.settings;
  const L = ps.lightMath;
  const { W, H } = L;
  const LIGHT = ps.layers.LIGHT;
  const WAIT_MS = 300; // after the last change
  const DRAG_MS = 100; // at most this often while the sun is dragged
  const SUN_R = 11;    // px on screen

  let scene = null, sceneKey = ''; // the drawing's zones and objects, and what they were read from
  let shownKey = '';               // what the Light shows now was worked out from this
  let lastIn = '';
  let timer = 0, busy = false, runs = 0, lastWork = 0;
  let drag = null, hot = false, drawnKey = '';

  const editing = () => ps.pen.mode() === 'light';
  const sun = () => (drag ? drag.at : s.get('lightSun')).slice();
  const opts = () => ({ sun: sun(), hour: s.get('lightHour'), soft: !!s.get('lightSoft'), cast: !!s.get('lightCast') });
  // what the others will see under the Light: Gartic's drawing and the waiting layers shown
  const under = () => [ps.inject.stamp(), ...ps.layers.stack().filter((l) => l.id !== LIGHT && l.shown).map((l) => l.id + ':' + ps.layers.version(l.id))].join('|');
  const inputKey = () => under() + '|' + JSON.stringify(opts());
  const wanted = () => { const l = ps.layers.light(); return !!l && l.shown && !ps.layers.lightGone() && !ps.layers.sending(LIGHT); };

  // ----- working it out -----

  function later(ms) {
    clearTimeout(timer);
    timer = setTimeout(work, ms);
  }

  // waits WAIT_MS after the last change; while the sun is dragged, every DRAG_MS
  function check() {
    if (!wanted()) return;
    const k = inputKey();
    if (k === shownKey) { lastIn = k; return; }
    if (k !== lastIn) { lastIn = k; later(drag ? Math.max(0, lastWork + DRAG_MS - performance.now()) : WAIT_MS); }
    else if (!timer && !busy) later(WAIT_MS);
  }

  // in slices: the page keeps breathing while the turn's clock runs
  async function work() {
    timer = 0;
    if (!wanted() || busy) return;
    busy = true;
    lastWork = performance.now();
    const run = ++runs, k = inputKey(), u = under(), o = opts();
    try {
      let sc = scene;
      if (!sc || sceneKey !== u) {
        const px = ps.fill.paper();
        if (!px) return;
        sc = await L.runSliced(L.sceneSteps(px));
        if (run !== runs) return;
        scene = sc;
        sceneKey = u;
      }
      const parts = await L.runSliced(L.shadeSteps(sc, o));
      if (run !== runs) return;
      const pieces = await L.runSliced(L.piecesSteps(parts));
      if (run !== runs || !wanted()) return;
      ps.layers.setPieces(LIGHT, pieces);
      shownKey = k;
      ps.emit('light');
    } catch (e) {
      ps.log.warn('light', 'Could not work out the light', e);
    } finally {
      busy = false;
      if (wanted() && inputKey() !== shownKey && !timer) later(drag ? 0 : WAIT_MS);
    }
  }

  // at once, before it goes (Done, its arrow, the clock)
  function flush() {
    if (!wanted() || inputKey() === shownKey) return;
    clearTimeout(timer);
    timer = 0;
    runs++;
    const k = inputKey(), u = under(), o = opts();
    try {
      if (!scene || sceneKey !== u) {
        const px = ps.fill.paper();
        if (!px) return;
        scene = L.run(L.sceneSteps(px));
        sceneKey = u;
      }
      ps.layers.setPieces(LIGHT, L.pieces(L.shade(scene, o)));
      shownKey = k;
      ps.emit('light');
    } catch (e) {
      ps.log.warn('light', 'Could not work out the light', e);
    }
  }

  function forget() {
    clearTimeout(timer);
    timer = 0;
    runs++;
    scene = null;
    sceneKey = shownKey = lastIn = '';
  }

  // ----- the sun on the paper -----

  function render(force) {
    const p = ps.pen.paper();
    const on = editing() && !!p && !!ps.layers.light() && !!ps.gartic.book();
    const key = on ? [p.rect.left, p.rect.top, p.unit, sun().join(), hot, !!drag].join('|') : '';
    if (!force && key === drawnKey) return;
    drawnKey = key;
    const ctx = ps.pen.overlay('ps-light');
    if (!ctx) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
    if (!on) return;
    ctx.canvas.style.zIndex = '3';
    const [x, y] = sun();
    const sx = p.rect.left + x * p.unit, sy = p.rect.top + y * p.unit;
    const cx = p.rect.left + (W / 2) * p.unit, cy = p.rect.top + (H / 2) * p.unit;
    ctx.save();
    ctx.lineCap = 'round';
    // the way the light comes, from the middle of the paper
    ctx.setLineDash([6, 5]);
    for (const [colour, width] of [['rgba(0, 0, 0, .55)', 3], ['rgba(255, 255, 255, .95)', 1.5]]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(sx, sy);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    const r = SUN_R + (hot || drag ? 2 : 0);
    ctx.strokeStyle = '#1d1d1d';
    ctx.lineWidth = 2;
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(sx + Math.cos(a) * (r + 4), sy + Math.sin(a) * (r + 4));
      ctx.lineTo(sx + Math.cos(a) * (r + 9), sy + Math.sin(a) * (r + 9));
      ctx.stroke();
    }
    ctx.fillStyle = '#FFD23F';
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  const paperAt = (e) => { const p = ps.pen.paper(); return p ? [(e.clientX - p.rect.left) / p.unit, (e.clientY - p.rect.top) / p.unit] : null; };
  const onPaper = (e) => ps.gartic.onPaper(e.target);
  const clamp = ([x, y]) => [Math.round(Math.max(0, Math.min(W, x))), Math.round(Math.max(0, Math.min(H, y)))];
  function nearSun(at) {
    const p = ps.pen.paper();
    if (!p || !at) return false;
    const [x, y] = sun();
    return Math.hypot(at[0] - x, at[1] - y) * p.unit <= SUN_R + 10;
  }

  function cursor() {
    const html = document.documentElement;
    const v = drag ? 'grabbing' : hot ? 'grab' : '';
    if (v) html.dataset.psLight = v; else delete html.dataset.psLight;
  }

  const routes = {
    pointerdown(e) {
      if (e.button !== 0 || !onPaper(e) || ps.pen.panning()) return;
      // the paper is the sun's while the tool is on: nothing reaches Gartic's pen, Light or not
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!ps.layers.light()) return;
      const at = paperAt(e);
      if (!at) return;
      try { e.target.setPointerCapture(e.pointerId); } catch (_) { /* not capturable */ }
      drag = { pointer: e.pointerId, at: clamp(at) };
      cursor();
      render();
      check();
    },
    pointermove(e) {
      const at = paperAt(e);
      if (!drag) {
        const h = !!at && onPaper(e) && nearSun(at);
        if (h !== hot) { hot = h; cursor(); render(); }
        return;
      }
      if (e.pointerId !== drag.pointer) return;
      e.stopImmediatePropagation();
      if (!at) return;
      drag.at = clamp(at);
      render();
      check();
    },
    pointerup(e) {
      if (!drag || (e.pointerId !== undefined && e.pointerId !== drag.pointer)) return;
      const at = drag.at;
      drag = null;
      s.set('lightSun', at);
      ps.log.info('light', 'Sun at ' + at.join(','));
      cursor();
      render();
      check();
    },
  };
  routes.pointercancel = routes.lostpointercapture = routes.pointerup;
  const quit = () => { drag = null; hot = false; cursor(); render(true); ps.emit('light'); };
  function enter() {
    if (ps.layers.addLight()) { later(0); ps.log.info('light', 'The Light on top'); }
    quit();
  }
  // made of buckets: not in Animation games, which have none; nor over a flip note's frames
  const can = () => !(ps.gartic.book() && ps.gartic.toolButton('note') && !ps.gartic.toolButton('fil')) && !(ps.flipnote && ps.flipnote.on());
  ps.pen.addMode('light', { cls: 'ps-light-on', can, enter, leave: quit }, routes);

  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !editing() || ps.elsewhere(e) || ps.ui.opened()) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (drag) { drag = null; cursor(); render(); } else ps.pen.setMode('draw');
  }, true);

  ps.on('settings', (k) => {
    if (['lightHour', 'lightSoft', 'lightCast', 'lightSun', '*'].includes(k)) { render(); check(); }
  });
  ps.on('layers', () => { check(); ps.emit('light'); });
  ps.on('turn', () => {
    forget();
    drag = null;
    if (editing()) ps.pen.setMode('draw');
    render(true);
  });

  ps.light = {
    sun,
    moveSun(at) { s.set('lightSun', clamp(at)); },
    flush,
    cost: () => ({ n: ps.layers.pieces(LIGHT), s: ps.layers.seconds(LIGHT) }),
    remove() {
      ps.layers.remove(LIGHT);
      forget();
      if (editing()) ps.pen.setMode('draw');
      ps.emit('light');
    },
    // 'on' with a Light; 'gone' once it went this turn; 'classic' where it can't be; 'off'
    state: () => (ps.classic() ? 'classic' : ps.layers.light() ? 'on' : ps.layers.lightGone() ? 'gone' : 'off'),
    // polled by the layout
    tick() { check(); render(false); },
  };
})();
