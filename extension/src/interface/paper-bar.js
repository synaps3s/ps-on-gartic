// MARKS: Gartic's server takes about 12 pieces every 2.6 s; the rest wait.

(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;
  const MARKS = 12;

  let bar = null, sending = null, label = null, meter = null, kept = null, zoomOut = null, zoomLevel = null, zoomIn = null, move = null, turnLevel = null, mirror = null;

  function build() {
    label = el('span');
    meter = el('div', { class: 'meter', 'aria-hidden': 'true' }, Array.from({ length: MARKS }, () => el('i')));
    sending = el('div', { class: 'sending', title: ps.t('paper.sending.note') }, label, meter);
    bar = el('div', { class: 'paperbar' });
    update();
    return bar;
  }

  function update() {
    if (!bar) return;
    const s = ps.settings;
    const ref = s.get('reference');
    bar.replaceChildren(
      el('button', { class: 'btn square', 'aria-label': ps.t('paper.undo'), title: ps.t('paper.undo'), onclick: () => ps.controls.undo() }, icon('undo')),
      el('button', { class: 'btn square', 'aria-label': ps.t('paper.redo'), title: ps.t('paper.redo'), onclick: () => ps.controls.redo() }, icon('redo')),
      el('div', { class: 'sep' }),
      el('button', { class: 'btn' + (s.get('grid') ? ' on' : ''), 'aria-pressed': String(!!s.get('grid')), title: ps.t('paper.grid'), onclick: () => s.set('grid', !s.get('grid')) }, icon('grid'), el('span', { class: 'lbl' }, ps.t('paper.grid'))),
      el('button', { class: 'btn small', title: ps.t('paper.gridSize'), onclick: () => { s.set('gridStep', (s.get('gridStep') + 1) % ps.grid.NAMES.length); s.set('grid', true); } }, ps.grid.NAMES[s.get('gridStep')] || ps.grid.NAMES[1]),
      el('button', { class: 'btn' + (ref.open ? ' on' : ''), 'aria-pressed': String(!!ref.open), title: ps.t('paper.reference'), onclick: () => s.set('reference', { ...ref, open: !ref.open }) }, icon('picture'), el('span', { class: 'lbl' }, ps.t('paper.reference'))),
      el('div', { class: 'sep' }),
      zoomOut = el('button', { class: 'btn square', title: ps.t('zoom.out'), 'aria-label': ps.t('zoom.out'), onclick: () => ps.zoom.zoomOut() }, icon('zoomOut')),
      zoomLevel = el('button', { class: 'btn small zoom-level', title: ps.t('zoom.whole'), onclick: () => ps.zoom.whole() }),
      zoomIn = el('button', { class: 'btn square', title: ps.t('zoom.in'), 'aria-label': ps.t('zoom.in'), onclick: () => ps.zoom.zoomIn() }, icon('zoomIn')),
      move = el('button', { class: 'btn square', title: ps.t('zoom.move'), 'aria-label': ps.t('zoom.move'), onclick: () => ps.zoom.setHand(!ps.zoom.hand()) }, icon('move')),
      el('div', { class: 'sep' }),
      // turning the paper's view (gartic/rotate.js)
      el('button', { class: 'btn square', title: ps.t('turn.left'), 'aria-label': ps.t('turn.left'), onclick: () => ps.rotate.by(-15) }, icon('turnLeft')),
      turnLevel = el('button', { class: 'btn small zoom-level', title: ps.t('turn.straight'), onclick: () => ps.rotate.reset() }),
      el('button', { class: 'btn square', title: ps.t('turn.right'), 'aria-label': ps.t('turn.right'), onclick: () => ps.rotate.by(15) }, icon('turnRight')),
      mirror = el('button', { class: 'btn square', title: ps.t('turn.mirror'), 'aria-label': ps.t('turn.mirror'), onclick: () => ps.rotate.mirror() }, icon('mirror')),
      el('div', { class: 'sep' }),
      el('button', { class: 'btn', title: ps.t('corner.classic.note'), onclick: () => s.set('mode', 'classic') }, icon('classic'), el('span', { class: 'lbl' }, ps.t('corner.classic'))),
      kept = el('button', { class: 'btn', title: ps.t('keep.note'), onclick: () => ps.gallery.open() }, icon('album'), el('span', { class: 'lbl' }, ps.t('keep.button', { n: ps.keep.all().length }))),
      sending);
    showZoom();
    showTurn();
    tick();
  }

  function showTurn() {
    if (!turnLevel) return;
    turnLevel.textContent = ps.rotate.angle() + '°';
    turnLevel.classList.toggle('on', !!ps.rotate.angle());
    mirror.classList.toggle('on', ps.rotate.mirrored());
    mirror.setAttribute('aria-pressed', String(ps.rotate.mirrored()));
  }

  function showZoom() {
    if (!zoomLevel) return;
    const z = ps.zoom.level();
    zoomLevel.textContent = Math.round(z * 100) + '%';
    zoomOut.disabled = z <= 1;
    zoomIn.disabled = z >= 3;
    move.disabled = z <= 1;
    move.classList.toggle('on', ps.zoom.hand());
    move.setAttribute('aria-pressed', String(ps.zoom.hand()));
  }

  function tick() {
    if (!sending) return;
    const lines = ps.pen ? ps.pen.linesWaiting() : 0;
    const waiting = ps.socket.waiting();
    if (lines) label.textContent = lines === 1 ? ps.t('paper.drawing.one') : ps.t('paper.drawing', { n: lines });
    else label.textContent = !waiting ? ps.t('paper.allSent') : waiting === 1 ? ps.t('paper.sending.one') : ps.t('paper.sending', { n: waiting });
    const used = Math.min(MARKS, ps.socket.recent());
    [...meter.children].forEach((m, i) => m.classList.toggle('used', i < used));
  }

  ps.on('sending', tick);
  ps.on('zoom', showZoom);
  ps.on('kept', () => { if (kept) kept.lastChild.textContent = ps.t('keep.button', { n: ps.keep.all().length }); });
  ps.on('settings', (k) => { if (['grid', 'gridStep', 'reference', '*'].includes(k)) update(); });

  ps.on('rotate', showTurn);
  ps.paperBar = { build, update, tick, sending: () => sending };
})();
