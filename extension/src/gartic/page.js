// Gartic's DOM: the first place to check when Gartic updates its site.

(() => {
  const ps = window.PsOnGartic;
  const $ = (s) => document.querySelector(s);

  // Gartic's Done (chunk 69, module 4560) gets emit and setPopup from its store, plus onChange and event.
  // The writing pages use the same button for Ready, and .content-button is every button of Gartic's
  // (Start, Invite, Ready...): Done is looked for on the drawing screen only
  // "rgb(1, 2, 3)" as Gartic's swatches give it back -> "#010203"
  const hexOf = (rgb) => { const m = /(\d+),\s*(\d+),\s*(\d+)/.exec(rgb || ''); return m ? '#' + m.slice(1).map((n) => (+n).toString(16).padStart(2, '0')).join('').toUpperCase() : null; };

  const isDone = (x) => typeof x.emit === 'function' && typeof x.setPopup === 'function' && 'onChange' in x && 'event' in x;
  const doneByProps = () => (ps.lobby ? [...document.querySelectorAll('.draw button')].find((b) => ps.lobby.propsOf(b, isDone, 8)) || null : null);

  // Gartic's clock on the page on show. Between two pages the old one stays 800 ms on its way out
  // (fade-exit), and for a moment the game has moved on while the page hasn't: those clocks have
  // the new turn's start with the old page's time (2:30 of a drawing on the check's 18 s).
  // Each page, its screen (Gartic's _app) and its own class (its chunk)
  const PAGE = { start: [3, 'first'], reply: [9, 'first'], write: [4, 'write'], draw: [5, 'draw'], memory: [5, 'memory'], mod: [11, 'mod'] };
  function clockProps(test) {
    const [screen, page] = PAGE[location.pathname.split('/').filter(Boolean).pop()] || [];
    for (const n of document.querySelectorAll('.time')) {
      if (n.closest('.fade-exit') || (page && !n.closest('.' + page))) continue;
      const e = ps.lobby && ps.lobby.propsOf(n, test, 6);
      if (e && (!screen || +e.screen === screen)) return e;
    }
    return null;
  }

  // speeds 11, 9, 10, 5, 8, 3, 1 and screens 5, 11 as in Gartic's code
  function clockLength(e) {
    let r = +e.value;
    const speed = +e.speed, screen = +e.screen, turn = +e.turnNum, turns = +e.turnMax;
    if (screen !== 11) {
      if (speed === 11) { if (screen === 5) r *= 0.2; } else if (speed === 9) { if (turn === 0) r *= 0.2; } else if (speed === 10) { if (turn === 0) r *= 2; } else if (speed === 5 || speed === 8) {
        const t = 0.2 * r, a = Math.pow((2 * r - t) / 100, 1 / turns);
        r = speed === 5 ? t + 100 * Math.pow(a, turns - turn) : t + 100 * Math.pow(a, turn + 1);
      } else {
        r = speed === 3 ? 0.5 * r : speed === 1 ? 2 * r : r;
        if (e.reduced) r /= 4;
      }
    }
    return r;
  }

  ps.gartic = {
    // Gartic units, whatever the size on screen
    PAPER: { w: 1516, h: 848 },
    // button class -> tool number in Gartic's messages (the dropper and notes: Animation games only)
    TOOLS: { pen: 1, ers: 2, lin: 3, reb: 4, ellb: 5, rec: 6, ell: 7, fil: 8, dropper: 9, note: 10 },
    SIZES: [4, 12, 20, 28, 36],

    screen() {
      if ($('.draw .book')) return 'draw';
      const last = location.pathname.split('/').filter(Boolean).pop() || '';
      if (['draw', 'write', 'book', 'lobby', 'start', 'rank', 'memory'].includes(last)) return last;
      return 'home';
    },

    screenBox: () => $('.screen'),
    draw: () => $('.draw'),
    book: () => $('.draw .book'),
    core: () => $('.draw .core'),
    // the drawing's own canvas: a background (some games) and the frame before (Animation) are
    // canvases under it in the same box (pages/draw), so the first one isn't always it
    canvas() {
      const all = [...document.querySelectorAll('.draw .core .drawingContainer canvas')];
      if (all.length > 1 && ps.lobby) {
        const own = all.find((c) => ps.lobby.propsOf(c, (x) => 'cache' in x && 'eraserAlpha' in x, 3));
        if (own) return own;
      }
      return all[0] || $('.draw .core canvas');
    },
    toolButton: (cls) => $('.draw .tools .tool.' + cls),
    // on the paper, and not on what another extension laid over it (Streamer Tools' Safe Mode cover)
    onPaper: (el) => !!(el && el.closest && el.closest('.draw .core') && !el.closest('#drawingCensorOverlay')),
    selectedTool() {
      const b = $('.draw .tools .tool.sel');
      return b ? Object.keys(ps.gartic.TOOLS).find((c) => b.classList.contains(c)) || null : null;
    },
    sizeButtons: () => [...document.querySelectorAll('.draw .options .thickness')],
    // its palette, without the drawing's colours over it (marks)
    swatches: () => [...document.querySelectorAll('.draw .colors .color')].filter((d) => !d.closest('.marks')),
    // the colours of the drawing you go on from (the frame before, the background...), most used
    // first: Gartic shows six over its palette (pages/draw, drawingTools.colorList)
    marks: () => [...document.querySelectorAll('.draw .colors .marks .color')].map((d) => hexOf(d.style.backgroundColor)).filter(Boolean),
    // Animation games: the frame before shown or hidden (its eye button, key H)
    lastHidden: () => !!$('.draw .tools .tool.hide.hideon'),
    colourInput: () => $('.draw .colors input[type=color]'),
    opacityInput: () => $('.draw .bxopacity input[type=range]') || $('.draw .options input[type=range]'),
    // by its class, else by its React props, so one change on Gartic's side doesn't lose it
    doneButton: () => $('.draw .bottom .content-button button') || $('.draw .content-button button') || doneByProps(),
    doneProps() { const b = ps.gartic.doneButton(); return b && ps.lobby ? ps.lobby.propsOf(b, isDone, 8) : null; },
    // an event of Gartic's: Done asks "send?" in a popup of its own, and can't be taken back
    eventMode() { const p = ps.gartic.doneProps(); return !!(p && p.event); },
    // after Done the paper is handed in: Gartic marks it 'ready' and locks it till you press again
    handedIn: () => !!$('.draw .drawingContainer.ready'),
    doneByProps,
    stepText: () => (($('.draw .step > p') || {}).textContent || '').trim(),
    timeText: () => (($('.draw .time p') || {}).textContent || '').trim(),
    // The turn's countdown, from the props of Gartic's clock (chunk 69). Its <p> is not the time
    // left: speeds 4, 6 and 7 only, hours:minutes since the turn began, still from event 25 on.
    // { left, total } in ms, or null when there's no countdown (or no clock).
    time() {
      const e = clockProps((x) => 'timeStarted' in x && 'elapsedTime' in x);
      if (!e || !e.timeStarted || !(e.value > 0)) return null;
      const r = clockLength(e);
      return { left: Math.max(0, r - (performance.now() - e.elapsedTime)), total: r };
    },
    // speeds 4, 6 and 7 before event 25: no countdown yet, and the ms it will give once it starts
    // (37.5 s on a drawing)
    lateTime() {
      const e = clockProps((x) => 'timeStarted' in x && 'elapsedTime' in x);
      return e && e.reduced && !e.timeStarted && e.value > 0 ? clockLength(e) : null;
    },
    // with no countdown (Masterpiece, no time limit): ms since the turn began, as Gartic counts
    // it (elapsedBase = performance.now() less the server's elapsed time, back to now at event 11)
    elapsed() {
      const e = clockProps((x) => 'elapsedBase' in x && 'timeStarted' in x);
      // below zero when the turn began before this page was opened; 0 is Gartic's 'not yet'
      if (!e || (e.timeStarted && e.value > 0) || !Number.isFinite(e.elapsedBase) || e.elapsedBase === 0) return null;
      return Math.max(0, performance.now() - e.elapsedBase);
    },
    headerText() {
      const h = $('.draw .header h3') || $('.draw .header h4');
      return h ? h.textContent.trim() : '';
    },
  };
})();
