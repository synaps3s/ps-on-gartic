// Where things are on Gartic's page. When Gartic changes its site and
// something stops working, this is the first file to look at.

(() => {
  const ps = window.PsOnGartic;
  const $ = (s) => document.querySelector(s);

  ps.gartic = {
    // Gartic's paper is 1516 x 848 of its own units, whatever its size on screen.
    PAPER: { w: 1516, h: 848 },
    // Its tools: class of the button, and the number used in its messages
    TOOLS: { pen: 1, ers: 2, lin: 3, reb: 4, ellb: 5, rec: 6, ell: 7, fil: 8 },
    SIZES: [4, 12, 20, 28, 36],

    // Which screen we're on: the drawing screen if its notebook is there,
    // otherwise from the address (/write, /book, /lobby...)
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
    canvas: () => $('.draw .core .drawingContainer canvas') || $('.draw .core canvas'),
    toolButton: (cls) => $('.draw .tools .tool.' + cls),
    selectedTool() {
      const b = $('.draw .tools .tool.sel');
      return b ? Object.keys(ps.gartic.TOOLS).find((c) => b.classList.contains(c)) || null : null;
    },
    sizeButtons: () => [...document.querySelectorAll('.draw .options .thickness')],
    swatches: () => [...document.querySelectorAll('.draw .colors .color')],
    colourInput: () => $('.draw .colors input[type=color]'),
    opacityInput: () => $('.draw .bxopacity input[type=range]') || $('.draw .options input[type=range]'),
    doneButton: () => $('.draw .bottom .content-button button') || $('.content-button button'),
    stepText: () => (($('.draw .step > p') || {}).textContent || '').trim(),
    timeText: () => (($('.draw .time p') || {}).textContent || '').trim(),
    headerText() {
      const h = $('.draw .header h3') || $('.draw .header h4');
      return h ? h.textContent.trim() : '';
    },
  };
})();
