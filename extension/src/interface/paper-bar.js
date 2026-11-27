// The strip under the paper: undo and redo, grid, reference, and how
// many pieces are still on their way to Gartic.

(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;
  const GRID_NAMES = ['8 × 4.5', '16 × 9', '32 × 18'];

  let bar = null, sending = null;

  function build() {
    sending = el('div', { class: 'sending' });
    bar = el('div', { class: 'paperbar' });
    update();
    return bar;
  }

  function update() {
    if (!bar) return;
    const s = ps.settings;
    const ref = s.get('reference');
    bar.replaceChildren(
      el('button', { class: 'btn', 'aria-label': ps.t('paper.undo'), title: ps.t('paper.undo'), onclick: () => ps.controls.undo() }, icon('undo')),
      el('button', { class: 'btn', 'aria-label': ps.t('paper.redo'), title: ps.t('paper.redo'), onclick: () => ps.controls.redo() }, icon('redo')),
      el('div', { class: 'sep' }),
      el('button', { class: 'btn' + (s.get('grid') ? ' on' : ''), 'aria-pressed': String(!!s.get('grid')), onclick: () => s.set('grid', !s.get('grid')) }, icon('grid'), ps.t('paper.grid')),
      el('button', { class: 'btn small', title: ps.t('paper.gridSize'), onclick: () => { s.set('gridStep', (s.get('gridStep') + 1) % 3); s.set('grid', true); } }, GRID_NAMES[s.get('gridStep')]),
      el('button', { class: 'btn' + (ref.open ? ' on' : ''), 'aria-pressed': String(!!ref.open), onclick: () => s.set('reference', { ...ref, open: !ref.open }) }, icon('picture'), ps.t('paper.reference')),
      sending);
    showSending(ps.socket.waiting());
  }

  function showSending(n) {
    if (!sending) return;
    if (!n) { sending.replaceChildren(ps.t('paper.allSent')); return; }
    const pct = Math.max(5, 100 - Math.min(95, n * 5));
    sending.replaceChildren(ps.t('paper.sending', { n }), el('div', { class: 'meter' }, el('i', { style: { width: pct + '%' } })));
  }

  ps.on('sending', showSending);
  ps.on('settings', (k) => { if (['grid', 'gridStep', 'reference', '*'].includes(k)) update(); });

  ps.paperBar = { build, update };
})();
