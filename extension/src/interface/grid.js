// Guide lines over the paper, on screen only: never drawn.

(() => {
  const ps = window.PsOnGartic;
  const { el } = ps.ui;
  // columns and rows; the last one is the thirds
  const STEPS = [[8, 4.5], [16, 9], [32, 18], [3, 3]];
  const NAMES = ['8 × 4.5', '16 × 9', '32 × 18', '3 × 3'];

  let lines = null;

  function build() {
    lines = el('div', { class: 'gridlines hidden', 'aria-hidden': 'true' });
    return lines;
  }

  // turn: the paper's CSS turn round its middle, when it's turned (gartic/rotate.js)
  function place(rect, turn = '') {
    if (!lines) return;
    const on = ps.settings.get('grid') && rect;
    lines.classList.toggle('hidden', !on);
    if (!on) return;
    const [cols, rows] = STEPS[ps.settings.get('gridStep')] || STEPS[1];
    const colour = 'rgba(0, 0, 0, .22)';
    Object.assign(lines.style, {
      left: rect.left + 'px', top: rect.top + 'px', width: rect.width + 'px', height: rect.height + 'px',
      backgroundImage: 'linear-gradient(to right, ' + colour + ' 1px, transparent 1px), linear-gradient(to bottom, ' + colour + ' 1px, transparent 1px)',
      backgroundSize: (100 / cols) + '% ' + (100 / rows) + '%',
      transform: turn,
    });
  }

  ps.grid = { build, place, NAMES,
    // Gartic look and Studio: off, or one of the sizes
    choices: () => [['off', ps.t('paper.grid.off')], ...NAMES.map((n, i) => [String(i), i === 3 ? n + ' · ' + ps.t('paper.grid.thirds') : n])],
    get: () => (ps.settings.get('grid') ? String(ps.settings.get('gridStep')) : 'off'),
    set: (v) => { if (v === 'off') ps.settings.set('grid', false); else { ps.settings.set('gridStep', +v); ps.settings.set('grid', true); } },
  };
})();
