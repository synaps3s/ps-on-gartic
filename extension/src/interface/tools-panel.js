// Curve, Copy and Ghost are pen modes (pen/engine.js), Select and move is the waiting layers' one
// (features/layers.js): on until another tool or Esc.
// Gartic's outline/filled rectangle and ellipse: one button each, plus the Filled switch.

(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;

  // our button -> Gartic's tool (outline, filled)
  const SHAPES = { rect: ['reb', 'rec'], ellipse: ['ellb', 'ell'] };
  // our button -> the pen's mode
  const MODES = { curve: 'curve', select: 'copy', ghost: 'ghost', shift: 'move' };

  let panel = null, chip = null;
  const buttons = {};

  function garticTool(name) {
    if (SHAPES[name]) return SHAPES[name][ps.settings.get('filledShapes') ? 1 : 0];
    return name;
  }

  // our name for Gartic's current tool (rect for both rectangles)
  function current() {
    const mode = ps.pen && ps.pen.mode();
    for (const [name, m] of Object.entries(MODES)) if (mode === m) return name;
    const now = ps.gartic.selectedTool() || 'pen';
    for (const [name, pair] of Object.entries(SHAPES)) if (pair.includes(now)) return name;
    return now;
  }

  function pick(name) {
    ps.controls.tool(garticTool(name));
    setTimeout(update, 80);
  }

  // curve needs the pen; copy and ghost work on any tool
  function pickMode(name) {
    const m = MODES[name];
    if (ps.pen.mode() === m) { ps.pen.setMode('draw'); return; }
    if (m === 'curve' && ps.gartic.selectedTool() !== 'pen') ps.controls.tool('pen');
    ps.pen.run(() => ps.pen.setMode(m));
  }

  function pickFromScreen() {
    if (!('EyeDropper' in window)) { ps.log.warn('interface', 'This browser has no eyedropper'); return; }
    new window.EyeDropper().open().then((r) => ps.controls.setColour(r.sRGBHex)).catch(() => {});
  }

  function toggleFilled() {
    const filled = !ps.settings.get('filledShapes');
    ps.settings.set('filledShapes', filled);
    const now = ps.gartic.selectedTool();
    for (const [outline, full] of Object.values(SHAPES)) {
      if (now === outline || now === full) ps.controls.tool(filled ? full : outline);
    }
    setTimeout(update, 80);
  }

  const button = (name, label, onclick, extra) => {
    const b = el('button', { class: 'tool' + (extra ? ' ' + extra : ''), title: label, 'aria-label': label, onclick }, icon(name));
    buttons[name] = b;
    return b;
  };

  function build() {
    chip = el('button', { class: 'colour-now', title: ps.t('colour.custom'), 'aria-label': ps.t('colour.custom'), onclick: () => ps.sidePanel.pickAny() });
    panel = el('nav', { class: 'tools', 'aria-label': ps.t('tools.title') },
      button('pen', ps.t('tool.pen'), () => pick('pen')),
      button('ers', ps.t('tool.ers'), () => pick('ers')),
      el('hr'),
      button('lin', ps.t('tool.lin'), () => pick('lin')),
      button('curve', ps.t('tool.curve'), () => pickMode('curve')),
      button('rect', ps.t('tool.rect'), () => pick('rect')),
      button('ellipse', ps.t('tool.ellipse'), () => pick('ellipse')),
      el('hr'),
      button('fil', ps.t('tool.fil'), () => pick('fil')),
      button('dropper', ps.t('colour.dropper'), pickFromScreen),
      el('hr'),
      button('shift', ps.t('tool.shift'), () => pickMode('shift')),
      button('select', ps.t('tool.select'), () => pickMode('select')),
      button('ghost', ps.t('tool.ghost'), () => pickMode('ghost')),
      el('div', { class: 'grow' }),
      button('symmetry', ps.t('tool.symmetry'), (e) => ps.ui.showList(e.currentTarget, {
        label: ps.t('tool.symmetry'), side: 'right',
        choices: ['off', 'v', 'h', 'both', 'k6', 'k8'].map((v) => [v, ps.t('pen.axis.' + v)]),
        get: () => (ps.pen.settings.sym ? ps.settings.get('symmetryAxis') : 'off'),
        set: (v) => { if (v !== 'off') ps.settings.set('symmetryAxis', v); ps.pen.setSymmetry(v !== 'off'); },
      }), 'mode'),
      button('snap', ps.t('tool.snap'), () => ps.settings.set('perfectShapes', !ps.settings.get('perfectShapes')), 'mode'),
      button('filled', ps.t('tool.filled'), toggleFilled, 'mode'),
      chip,
      buttons.fold = el('button', { class: 'fold', 'aria-label': ps.t('tools.hide'), title: ps.t('tools.hide'), onclick: () => ps.settings.set('toolsOpen', false) }));
    update();
    return panel;
  }

  function update() {
    if (!panel) return;
    const side = ps.settings.get('layout') === 'left' ? 'right' : 'left';
    panel.classList.toggle('at-left', side === 'left');
    panel.classList.toggle('at-right', side === 'right');
    buttons.fold.replaceChildren(icon(side === 'left' ? 'fold' : 'unfold'));
    const now = current();
    const modes = {
      filled: !!ps.settings.get('filledShapes'),
      symmetry: !!ps.pen.settings.sym,
      snap: !!ps.settings.get('perfectShapes'),
    };
    for (const [name, b] of Object.entries(buttons)) {
      if (name === 'fold') continue;
      const on = name in modes ? modes[name] : name === now;
      b.classList.toggle('on', on);
      b.classList.toggle('dipped', on && name !== 'filled' && name !== 'snap');
      b.setAttribute('aria-pressed', String(on));
    }
    chip.style.background = ps.controls.colour();
  }

  ps.on('gartic-changed', update);
  ps.on('pen', update);
  ps.on('settings', (k) => { if (['filledShapes', 'perfectShapes', 'layout', '*'].includes(k)) update(); });

  ps.toolsPanel = { build, update, current, width: () => (panel ? panel.offsetWidth : 0) };
})();
