// The tools, in groups. Each one presses the matching Gartic tool.
// Gartic has an outline and a filled version of the rectangle and the
// ellipse: here that's one button each, plus a "Filled" switch.

(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;

  // our button -> Gartic's tool (outline, filled)
  const SHAPES = { rect: ['reb', 'rec'], ellipse: ['ellb', 'ell'] };

  let panel = null;
  const buttons = {};

  function garticTool(name) {
    if (SHAPES[name]) return SHAPES[name][ps.settings.get('filledShapes') ? 1 : 0];
    return name;
  }

  function pick(name) {
    ps.controls.tool(garticTool(name));
    setTimeout(update, 80);
  }

  function pickFromScreen() {
    if (!('EyeDropper' in window)) return;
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

  const button = (name, label, onclick, iconName) => {
    const b = el('button', { class: 'btn', title: label, 'aria-label': label, onclick }, icon(iconName || name));
    buttons[name] = b;
    return b;
  };

  function build() {
    panel = el('nav', { class: 'tools', 'aria-label': ps.t('tools.title') },
      el('div', { class: 'group-name' }, ps.t('tools.draw')),
      el('div', { class: 'tool-grid' },
        button('pen', ps.t('tool.pen'), () => pick('pen')),
        button('ers', ps.t('tool.ers'), () => pick('ers'))),
      el('div', { class: 'group-name' }, ps.t('tools.shapes')),
      el('div', { class: 'tool-grid' },
        button('lin', ps.t('tool.lin'), () => pick('lin')),
        button('rect', ps.t('tool.rect'), () => pick('rect'), 'reb'),
        button('ellipse', ps.t('tool.ellipse'), () => pick('ellipse'), 'ellb'),
        button('filled', ps.t('tool.filled'), toggleFilled, 'filled')),
      el('div', { class: 'group-name' }, ps.t('tools.colour')),
      el('div', { class: 'tool-grid' },
        button('fil', ps.t('tool.fil'), () => pick('fil')),
        button('dropper', ps.t('colour.dropper'), pickFromScreen, 'dropper')),
      buttons.fold = el('button', { class: 'btn fold', 'aria-label': ps.t('tools.hide'), title: ps.t('tools.hide'), onclick: () => ps.settings.set('toolsOpen', false) }));
    update();
    return panel;
  }

  function update() {
    if (!panel) return;
    const side = ps.settings.get('layout') === 'left' ? 'right' : 'left';
    panel.classList.toggle('at-left', side === 'left');
    panel.classList.toggle('at-right', side === 'right');
    buttons.fold.replaceChildren(icon(side === 'left' ? 'left' : 'right'));
    const now = ps.gartic.selectedTool();
    const filled = !!ps.settings.get('filledShapes');
    const on = { pen: now === 'pen', ers: now === 'ers', lin: now === 'lin', fil: now === 'fil',
      rect: now === 'reb' || now === 'rec', ellipse: now === 'ellb' || now === 'ell', filled, dropper: false };
    for (const [name, b] of Object.entries(buttons)) {
      if (name === 'fold') continue;
      b.classList.toggle('on', !!on[name]);
      b.setAttribute('aria-pressed', String(!!on[name]));
    }
  }

  ps.on('gartic-changed', update);
  ps.on('settings', (k) => { if (k === 'filledShapes' || k === 'layout' || k === '*') update(); });

  ps.toolsPanel = { build, update, width: () => (panel ? panel.offsetWidth : 0) };
})();
