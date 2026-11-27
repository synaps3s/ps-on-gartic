// Built once, then only values update, so a slider being dragged is never replaced.

(() => {
  const ps = window.PsOnGartic;
  const { el, icon, picker } = ps.ui;
  const s = ps.settings;
  const MAX_SIZE = 100;

  let bar = null;
  const p = {};
  const pickers = [];
  let shownTool = '';

  function sizeFrom(input) {
    const n = Math.round(+input.value);
    if (!n || n < 1) return null;
    return Math.min(MAX_SIZE, n);
  }

  // --v: filled part of the track
  const paint = (range) => range.style.setProperty('--v', (range.value - range.min) / (range.max - range.min));

  const opt = (label, ...controls) => el('div', { class: 'opt' }, el('span', { class: 'opt-label' }, label), ...controls);
  const pick = (spec) => { const b = picker(spec); pickers.push(b); return b; };

  function build() {
    pickers.length = 0;
    shownTool = '';
    p.cur = el('div', { class: 'cur dipped' });
    p.sizeRange = el('input', { type: 'range', min: '1', max: String(MAX_SIZE), 'aria-label': ps.t('size.title'),
      oninput: (e) => { p.sizeNumber.value = e.target.value; paint(e.target); },
      onchange: (e) => ps.controls.setSize(+e.target.value) });
    p.sizeNumber = el('input', { type: 'number', class: 'number', min: '1', max: String(MAX_SIZE), 'aria-label': ps.t('size.type'),
      onchange: (e) => { const n = sizeFrom(e.target); if (n) ps.controls.setSize(n); else update(); },
      onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); e.stopPropagation(); } });
    p.opRange = el('input', { type: 'range', min: '1', max: '10', 'aria-label': ps.t('opacity.title'), style: { width: 'calc(var(--s) * 90px)' },
      oninput: (e) => { p.opValue.textContent = e.target.value * 10 + '%'; paint(e.target); ps.controls.setOpacity(+e.target.value); } });
    p.opValue = el('span', { class: 'value' });

    const levels = (key) => ['off', 'low', 'medium', 'high'].map((v) => [v, ps.t(key + '.' + v)]);
    p.pressure = opt(ps.t('pen.pressure'), pick({
      label: ps.t('pen.pressure'), title: ps.t('pen.pressure.note'),
      choices: levels('pen.pressure'),
      get: () => (s.get('penPressure') ? s.get('pressureFeel') : 'off'),
      set: (v) => { if (v === 'off') s.set('penPressure', false); else { s.set('penPressure', true); s.set('pressureFeel', v); } },
    }));
    p.smooth = opt(ps.t('pen.smoothing'), pick({
      label: ps.t('pen.smoothing'), title: ps.t('pen.smoothing.note'),
      choices: levels('pen.smoothing'), get: () => s.get('smoothing'), set: (v) => s.set('smoothing', v),
    }));
    p.ends = opt(ps.t('pen.ends'), pick({
      label: ps.t('pen.ends'), title: ps.t('pen.ends.note'),
      choices: ['off', 'short', 'long'].map((v) => [v, ps.t('pen.ends.' + v)]), get: () => s.get('ends'), set: (v) => s.set('ends', v),
    }));
    p.effect = opt(ps.t('pen.effect'), pick({
      label: ps.t('pen.effect'), title: ps.t('pen.effect.note'),
      choices: ['off', 'glass', 'neon', 'outline', 'shadow', 'rainbow', 'pixel'].map((v) => [v, ps.t('pen.effect.' + v), v === 'off' ? null : ps.t('pen.effect.' + v + '.note')]),
      get: () => ps.pen.settings.effect, set: (v) => ps.pen.setEffect(v),
    }));

    bar = el('div', { class: 'opts', role: 'toolbar', 'aria-label': ps.t('options.title') },
      p.cur,
      p.size = opt(ps.t('size.title'), p.sizeRange, p.sizeNumber),
      p.op = opt(ps.t('opacity.title'), p.opRange, p.opValue),
      p.pressure, p.smooth, p.ends, p.effect,
      p.hint = el('span', { class: 'opt-hint hidden' }));
    update();
    return bar;
  }

  function update() {
    if (!bar) return;
    const tool = ps.toolsPanel.current();
    if (tool !== shownTool) {
      shownTool = tool;
      p.cur.replaceChildren(icon(tool));
      p.cur.title = ps.t('tool.' + tool);
    }
    const garticTool = ps.gartic.selectedTool() || 'pen';
    const pen = garticTool === 'pen', line = pen || garticTool === 'ers';
    p.op.classList.toggle('off', garticTool === 'ers');
    p.size.classList.toggle('off', garticTool === 'fil');
    for (const [part, on] of [[p.pressure, line], [p.smooth, line], [p.ends, pen], [p.effect, pen]]) part.classList.toggle('off', !on);
    // Select and move: what it does, in place of the pen's options
    const moving = ps.pen.mode() === 'move';
    for (const part of [p.size, p.op, p.pressure, p.smooth, p.ends, p.effect]) part.classList.toggle('hidden', moving);
    p.hint.classList.toggle('hidden', !moving);
    if (moving) p.hint.textContent = ps.layers.waitingPicked() ? ps.t('move.hint') : ps.t('move.notHere');
    for (const b of pickers) b.refresh();

    const size = ps.controls.size();
    const root = ps.ui.host() && ps.ui.host().shadowRoot;
    const focused = root && root.activeElement;
    if (focused !== p.sizeRange) { p.sizeRange.value = String(Math.min(size, MAX_SIZE)); paint(p.sizeRange); }
    if (focused !== p.sizeNumber) p.sizeNumber.value = String(size);

    const op = ps.controls.opacity();
    if (focused !== p.opRange) { p.opRange.value = String(op); paint(p.opRange); }
    p.opValue.textContent = op * 10 + '%';
  }

  ps.on('gartic-changed', update);
  ps.on('pen', update);

  ps.optionsBar = { build, update, height: () => (bar ? bar.offsetHeight : 0) };
})();
