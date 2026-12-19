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
      choices: ['off', 'glass', 'neon', 'outline', 'shadow', 'rainbow', 'pixel', 'ascii'].map((v) => [v, ps.t('pen.effect.' + v), v === 'off' ? null : ps.t('pen.effect.' + v + '.note')]),
      get: () => ps.pen.settings.effect, set: (v) => ps.pen.setEffect(v),
    }));

    // ASCII (pen/ascii.js): which characters, and yours when they're yours
    p.asciiChars = el('input', { type: 'text', class: 'number ascii-chars', maxlength: String(ps.ascii.MAX_MINE), spellcheck: 'false', autocomplete: 'off',
      'aria-label': ps.t('ascii.chars'), title: ps.t('ascii.chars.note'),
      onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); e.stopPropagation(); },
      onchange: (e) => { const v = ps.ascii.mine(e.target.value); if (v.trim()) s.set('asciiChars', v); update(); } });
    p.asciiMine = opt(ps.t('ascii.chars'), p.asciiChars);
    p.ascii = el('div', { class: 'opt-group' }, opt(ps.t('ascii.style'), pick({
      label: ps.t('ascii.style'), steady: true, choices: ps.ascii.STYLES.map((v) => [v, ps.t('ascii.' + v), ps.t('ascii.' + v + '.note')]),
      get: () => ps.ascii.style(), set: (v) => s.set('asciiStyle', v),
    })), p.asciiMine);

    p.gaps = opt(ps.t('fill.gaps'), pick({
      label: ps.t('fill.gaps'), title: ps.t('fill.gaps.note'),
      choices: ['off', 'small', 'medium', 'large'].map((v) => [v, ps.t('fill.gaps.' + v)]), get: () => s.get('fillGaps'), set: (v) => s.set('fillGaps', v),
    }));

    // the gradient's other end: a colour, or clear
    p.toChip = el('span', { class: 'colour-pick grad-chip' });
    p.toInput = el('input', { type: 'color', 'aria-label': ps.t('gradient.to'),
      oninput: (e) => { p.toChip.style.background = e.target.value; },
      onchange: (e) => { s.set('gradientTo', e.target.value); s.set('gradientFade', false); } });
    p.toChip.append(p.toInput);
    p.fade = el('button', { class: 'btn line small', 'aria-pressed': 'false', onclick: () => s.set('gradientFade', !s.get('gradientFade')) }, ps.t('gradient.fade'));
    p.gradTo = opt(ps.t('gradient.to'), p.toChip, p.fade);
    p.gradSteps = opt(ps.t('gradient.steps'), pick({
      label: ps.t('gradient.steps'), title: ps.t('gradient.steps.note'),
      choices: ['few', 'some', 'many'].map((v) => [v, ps.t('gradient.steps.' + v)]), get: () => s.get('gradientSteps'), set: (v) => s.set('gradientSteps', v),
    }));

    // the Shapes tool: which one, filled or not, the polygon's sides
    p.shapeKind = opt(ps.t('shapes.kind'), pick({
      label: ps.t('shapes.kind'), choices: ps.shapes.KINDS.map((v) => [v, ps.t('shapes.' + v)]), get: () => s.get('shapeKind'), set: (v) => s.set('shapeKind', v),
    }));
    p.filled = el('button', { class: 'btn line small', onclick: () => s.set('filledShapes', !s.get('filledShapes')) }, ps.t('shapes.filled'));
    p.sides = opt(ps.t('shapes.sides'), pick({
      label: ps.t('shapes.sides'), choices: [5, 6, 7, 8, 10, 12].map((v) => [v, String(v)]), get: () => s.get('shapeSides'), set: (v) => s.set('shapeSides', v),
    }));
    p.shapeOpts = el('div', { class: 'opt-group' }, p.shapeKind, opt(ps.t('shapes.fill'), p.filled), p.sides);

    // the perspective guides: their kind, how many lines, the Line tool along them, off
    p.perspKind = opt(ps.t('persp.kind'), pick({
      label: ps.t('persp.kind'), choices: ps.perspective.KINDS.map((v) => [v, ps.t('persp.' + v), ps.t('persp.' + v + '.note')]),
      get: () => s.get('perspKind'), set: (v) => s.set('perspKind', v),
    }));
    p.perspLines = opt(ps.t('persp.lines'), pick({
      label: ps.t('persp.lines'), choices: ['few', 'some', 'many'].map((v) => [v, ps.t('persp.lines.' + v)]),
      get: () => s.get('perspLines'), set: (v) => s.set('perspLines', v),
    }));
    p.perspSnap = el('button', { class: 'btn line small', title: ps.t('persp.snap.note'), onclick: () => s.set('perspSnap', !s.get('perspSnap')) }, ps.t('persp.snap'));
    p.perspShow = el('button', { class: 'btn line small', onclick: () => ps.perspective.toggle() });
    p.perspReset = el('button', { class: 'btn line small', title: ps.t('persp.reset.note'), onclick: () => ps.perspective.reset() }, ps.t('persp.reset'));
    p.persp = el('div', { class: 'opt-group' }, p.perspKind, p.perspLines, opt(ps.t('persp.snap.what'), p.perspSnap), opt(ps.t('persp.guides'), p.perspShow, p.perspReset));

    // the Light: the hour, how soft the shade, the shadow on the ground; what it costs, and out
    p.lightHour = opt(ps.t('light.hour'), pick({
      label: ps.t('light.hour'), steady: true, choices: ['day', 'sunset', 'night', 'fog'].map((v) => [v, ps.t('light.' + v)]),
      get: () => s.get('lightHour'), set: (v) => s.set('lightHour', v),
    }));
    p.lightSoft = opt(ps.t('light.shadows'), pick({
      label: ps.t('light.shadows'), steady: true, choices: [['sharp', ps.t('light.sharp'), ps.t('light.sharp.note')], ['soft', ps.t('light.soft'), ps.t('light.soft.note')]],
      get: () => (s.get('lightSoft') ? 'soft' : 'sharp'), set: (v) => s.set('lightSoft', v === 'soft'),
    }));
    p.lightCast = el('button', { class: 'btn line small', title: ps.t('light.cast.note'), onclick: () => s.set('lightCast', !s.get('lightCast')) }, ps.t('light.castShadow'));
    p.lightCost = el('span', { class: 'value light-cost' });
    p.lightRemove = el('button', { class: 'btn line small', title: ps.t('light.remove.note'), onclick: () => ps.light.remove() }, ps.t('light.remove'));
    const costRow = opt(ps.t('light.layer'), p.lightCost, p.lightRemove);
    costRow.classList.add('light-row');
    p.light = el('div', { class: 'opt-group' }, p.lightHour, p.lightSoft, opt(ps.t('light.cast'), p.lightCast), costRow);

    p.flip = opt(ps.t('move.flip'),
      el('button', { class: 'btn line small', onclick: () => ps.layers.flip('x') }, ps.t('move.flipX')),
      el('button', { class: 'btn line small', onclick: () => ps.layers.flip('y') }, ps.t('move.flipY')));

    bar = el('div', { class: 'opts', role: 'toolbar', 'aria-label': ps.t('options.title') },
      p.cur,
      p.size = opt(ps.t('size.title'), p.sizeRange, p.sizeNumber),
      p.op = opt(ps.t('opacity.title'), p.opRange, p.opValue),
      p.pressure, p.smooth, p.ends, p.effect, p.ascii, p.shapeOpts, p.gradTo, p.gradSteps, p.gaps, p.flip, p.persp, p.light,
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
    p.flip.classList.toggle('hidden', !moving);
    const ascii = pen && ps.pen.mode() === 'draw' && ps.pen.settings.effect === 'ascii';
    p.ascii.classList.toggle('hidden', !ascii);
    p.asciiMine.classList.toggle('hidden', ps.ascii.style() !== 'mine');
    p.flip.classList.toggle('off', !(ps.layers && ps.layers.canFlip()));
    // the bucket, the lasso and the gradient: their own options in place of the pen's
    const filling = ps.pen.mode() === 'lasso' || ps.pen.mode() === 'gradient' || (garticTool === 'fil' && ps.pen.mode() === 'draw');
    const grad = ps.pen.mode() === 'gradient';
    if (filling) for (const part of [p.size, p.pressure, p.smooth, p.ends, p.effect]) part.classList.add('hidden');
    p.gaps.classList.toggle('hidden', !(garticTool === 'fil' && ps.pen.mode() === 'draw') && !grad);
    p.gradTo.classList.toggle('hidden', !grad);
    p.gradSteps.classList.toggle('hidden', !grad);
    if (grad) {
      const fade = !!s.get('gradientFade');
      p.toChip.style.background = fade ? 'transparent' : s.get('gradientTo');
      p.toChip.classList.toggle('clear', fade);
      p.toInput.value = s.get('gradientTo');
      p.fade.classList.toggle('on', fade);
      p.fade.setAttribute('aria-pressed', String(fade));
    }
    // shapes: size and opacity stay, the pen's own options go
    const shaping = ps.pen.mode() === 'shapes';
    p.shapeOpts.classList.toggle('hidden', !shaping);
    if (shaping) {
      for (const part of [p.pressure, p.smooth, p.ends, p.effect]) part.classList.add('hidden');
      p.size.classList.toggle('off', !!s.get('filledShapes'));
      p.filled.classList.toggle('on', !!s.get('filledShapes'));
      p.filled.setAttribute('aria-pressed', String(!!s.get('filledShapes')));
      p.sides.classList.toggle('hidden', s.get('shapeKind') !== 'polygon');
    }
    // the perspective: only its own options
    const guiding = ps.pen.mode() === 'persp';
    p.persp.classList.toggle('hidden', !guiding);
    if (guiding) {
      for (const part of [p.size, p.op, p.pressure, p.smooth, p.ends, p.effect, p.gaps]) part.classList.add('hidden');
      const shown = ps.perspective.shown();
      p.perspShow.textContent = ps.t(shown ? 'persp.hide' : 'persp.show');
      p.perspSnap.classList.toggle('on', !!s.get('perspSnap'));
      p.perspSnap.setAttribute('aria-pressed', String(!!s.get('perspSnap')));
    }
    // the Light: only its own options, there only while it can be
    const lighting = ps.pen.mode() === 'light';
    p.light.classList.toggle('hidden', !lighting);
    const lightState = lighting ? ps.light.state() : 'off';
    if (lighting) {
      for (const part of [p.size, p.op, p.pressure, p.smooth, p.ends, p.effect, p.gaps]) part.classList.add('hidden');
      p.light.classList.toggle('off', lightState !== 'on');
      p.lightCast.classList.toggle('on', !!s.get('lightCast'));
      p.lightCast.setAttribute('aria-pressed', String(!!s.get('lightCast')));
      const cost = ps.light.cost(), left = ps.layers.left();
      const text = ps.t('light.cost', { n: cost.n, s: cost.s });
      if (p.lightCost.textContent !== text) p.lightCost.textContent = text;
      p.lightCost.classList.toggle('warn', left !== null && cost.s > left);
    }
    const hint = lighting ? (lightState === 'gone' ? 'light.gone' : lightState === 'classic' ? 'light.classic' : 'light.hint') : moving ? (ps.layers.waitingPicked() || s.get('layer') === 'sketch' ? 'move.hint' : 'move.notHere') : ps.pen.mode() === 'lasso' ? 'lasso.hint' : grad ? 'gradient.hint' : shaping ? 'shapes.hint' : guiding ? 'persp.hint' : null;
    p.hint.classList.toggle('hidden', !hint);
    if (hint) p.hint.textContent = ps.t(hint);
    for (const b of pickers) b.refresh();

    const size = ps.controls.size();
    const root = ps.ui.host() && ps.ui.host().shadowRoot;
    const focused = root && root.activeElement;
    if (focused !== p.sizeRange) { p.sizeRange.value = String(Math.min(size, MAX_SIZE)); paint(p.sizeRange); }
    if (focused !== p.sizeNumber) p.sizeNumber.value = String(size);
    if (focused !== p.asciiChars) p.asciiChars.value = s.get('asciiChars');

    const op = ps.controls.opacity();
    if (focused !== p.opRange) { p.opRange.value = String(op); paint(p.opRange); }
    p.opValue.textContent = op * 10 + '%';
    if (bar.parentNode === ps.ui.frame()) ps.ui.fitBar(bar);
    else bar.classList.remove('narrow');
  }

  ps.on('gartic-changed', update);
  ps.on('pen', update);
  ps.on('selection', update);
  ps.on('perspective', update);
  ps.on('light', () => { if (ps.pen.mode() === 'light') update(); });
  ps.on('layers', () => { if (ps.pen.mode() === 'move') update(); });
  ps.on('settings', (k) => { if (['layer', 'gradientTo', 'gradientFade', 'gradientSteps', 'fillGaps', 'shapeKind', 'shapeSides', 'filledShapes', 'perspKind', 'perspLines', 'perspSnap', 'lightHour', 'lightSoft', 'lightCast', 'asciiStyle', 'asciiChars', '*'].includes(k)) update(); });

  ps.optionsBar = { build, update, node: () => bar, height: () => (bar ? bar.offsetHeight : 0) };
})();
