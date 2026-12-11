// Curve, Copy and Ghost are pen modes (pen/engine.js), Select and move is the waiting layers' one
// (features/layers.js): on until another tool or Esc.
// Gartic's outline/filled rectangle and ellipse: one button each, plus the Filled switch.
// Order, hidden tools, columns and keys: Settings › Tools and keys (settings/tools.js, core/keys.js).

(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;

  // which side each panel is on: normally the tools face the side panel; Compact puts the tools on
  // the chosen side and the colours (interface/colour-column.js) on the other, as Gartic does
  ps.sides = () => {
    const left = ps.settings.get('layout') === 'left';
    const compact = !!ps.settings.get('compact');
    const tools = compact ? (left ? 'left' : 'right') : (left ? 'right' : 'left');
    return { tools, side: tools === 'left' ? 'right' : 'left', compact };
  };

  // our button -> Gartic's tool (outline, filled)
  const SHAPES = { rect: ['reb', 'rec'], ellipse: ['ellb', 'ell'] };
  // our button -> the pen's mode
  const MODES = { curve: 'curve', select: 'copy', ghost: 'ghost', shift: 'move', lasso: 'lasso', gradient: 'gradient', shapes: 'shapes', perspective: 'persp', light: 'light' };

  let panel = null, chip = null;
  const buttons = {};

  // Animation games have no bucket and no filled shapes (pages/draw: fillBlock)
  const has = (cls) => !ps.gartic.book() || !!ps.gartic.toolButton(cls);

  function garticTool(name) {
    if (SHAPES[name]) { const [outline, full] = SHAPES[name]; return ps.settings.get('filledShapes') && has(full) ? full : outline; }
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

  function symmetryList(e) {
    ps.ui.showList(e.currentTarget, {
      label: ps.t('tool.symmetry'), side: 'right',
      choices: ['off', 'v', 'h', 'both', 'k6', 'k8'].map((v) => [v, ps.t('pen.axis.' + v)]),
      get: () => (ps.pen.settings.sym ? ps.settings.get('symmetryAxis') : 'off'),
      set: (v) => { if (v !== 'off') ps.settings.set('symmetryAxis', v); ps.pen.setSymmetry(v !== 'off'); },
    });
  }
  const toggle = (key) => () => ps.settings.set(key, !ps.settings.get(key));

  // click, and key when the key does something else (Symmetry's key turns it on and off)
  const TOOLS = {
    pen: { click: () => pick('pen') },
    ers: { click: () => pick('ers') },
    lin: { click: () => pick('lin') },
    curve: { click: () => pickMode('curve') },
    rect: { click: () => pick('rect') },
    ellipse: { click: () => pick('ellipse') },
    shapes: { click: () => pickMode('shapes') },
    fil: { click: () => pick('fil') },
    lasso: { click: () => pickMode('lasso') },
    gradient: { click: () => pickMode('gradient') },
    dropper: { click: pickFromScreen, label: 'colour.dropper' },
    shift: { click: () => pickMode('shift') },
    select: { click: () => pickMode('select') },
    ghost: { click: () => pickMode('ghost') },
    symmetry: { click: symmetryList, key: () => ps.pen.setSymmetry(!ps.pen.settings.sym), mode: true },
    // its points are placed in its own mode; the guides stay when you go back to drawing
    perspective: { click: () => pickMode('perspective'), mode: true },
    // the sun is placed in its own mode; the light stays when you go back to drawing
    light: { click: () => pickMode('light'), mode: true },
    // frames on your screen, sent at Done as a little film (features/flipnote.js)
    flipnote: { click: () => ps.flipnote.toggle(), mode: true },
    snap: { click: toggle('perfectShapes'), mode: true },
    filled: { click: toggleFilled, mode: true },
  };
  const label = (id) => ps.t(TOOLS[id].label || 'tool.' + id);

  // '|' a divider, '~' the space before the group at the bottom
  const DEFAULT_ORDER = ['pen', 'ers', '|', 'lin', 'curve', 'rect', 'ellipse', 'shapes', '|', 'fil', 'lasso', 'gradient', 'dropper', '|', 'shift', 'select', 'ghost', '~', 'symmetry', 'perspective', 'light', 'flipnote', 'snap', 'filled'];

  // the saved order, cleaned: unknown ids out, one '~', tools added in a later version where they go by default
  function order() {
    const saved = ps.settings.get('toolsOrder');
    if (!Array.isArray(saved)) return DEFAULT_ORDER.slice();
    const seen = new Set();
    const out = saved.filter((x) => {
      if (x === '|') return true;
      if (!(x === '~' || TOOLS[x]) || seen.has(x)) return false;
      seen.add(x);
      return true;
    });
    DEFAULT_ORDER.forEach((x, i) => {
      if (x === '|' || out.includes(x)) return;
      // after the last of the tools that come before it by default
      const at = Math.max(-1, ...DEFAULT_ORDER.slice(0, i).filter((y) => y !== '|').map((y) => out.indexOf(y)));
      out.splice(at + 1, 0, x);
    });
    return out;
  }

  function button(id) {
    const key = ps.keys.of(id);
    const b = el('button', {
      class: 'tool' + (TOOLS[id].mode ? ' mode' : ''), title: key ? label(id) + ' (' + key + ')' : label(id), 'aria-label': label(id), onclick: TOOLS[id].click,
    }, icon(id), key && ps.settings.get('toolKeysShown') ? el('span', { class: 'key', 'aria-hidden': 'true' }, key) : null);
    buttons[id] = b;
    return b;
  }

  // Gartic's own in its Animation games only: notes (N) and the frame before's eye (H), keys
  // Gartic's. Not in Settings › Tools and keys
  let animGroup = null, animLine = null;
  function animTools() {
    const note = el('button', { class: 'tool', 'data-gartic': 'note', title: ps.t('tool.note') + ' (N)', 'aria-label': ps.t('tool.note'), onclick: () => ps.controls.tool('note') }, icon('note'));
    const hide = el('button', { class: 'tool mode', 'data-gartic': 'hide', title: ps.t('tool.hideLast') + ' (H)', 'aria-label': ps.t('tool.hideLast'), 'aria-pressed': 'false',
      onclick: () => { const b = ps.gartic.toolButton('hide'); if (b) b.click(); setTimeout(update, 80); } }, icon('eye'));
    animLine = el('hr', { class: 'hidden' });
    animGroup = el('div', { class: 'tgroup hidden' }, note, hide);
    return [animLine, animGroup];
  }
  function showAnimTools() {
    if (!animGroup) return;
    let any = false;
    for (const b of animGroup.children) {
      const has = !!ps.gartic.book() && !!ps.gartic.toolButton(b.dataset.gartic);
      b.classList.toggle('hidden', !has);
      any = any || has;
      if (b.dataset.gartic === 'note') { const on = has && ps.gartic.selectedTool() === 'note' && ps.pen.mode() === 'draw'; b.classList.toggle('on', on); b.classList.toggle('dipped', on); b.setAttribute('aria-pressed', String(on)); }
      if (b.dataset.gartic === 'hide') {
        const hidden = ps.gartic.lastHidden();
        if (b.dataset.on !== String(hidden)) {
          b.dataset.on = String(hidden);
          b.replaceChildren(icon(hidden ? 'eyeOff' : 'eye'));
          b.title = ps.t(hidden ? 'tool.showLast' : 'tool.hideLast') + ' (H)';
          b.setAttribute('aria-pressed', String(hidden));
        }
      }
    }
    animGroup.classList.toggle('hidden', !any);
    animLine.classList.toggle('hidden', !any);
  }

  function build() {
    chip = el('button', { class: 'colour-now', title: ps.t('colour.custom'), 'aria-label': ps.t('colour.custom'), onclick: () => ps.sidePanel.pickAny() });
    panel = el('nav', { class: 'tools', 'aria-label': ps.t('tools.title') });
    fill();
    return panel;
  }

  // tools between dividers go in a group: one or two columns
  function fill() {
    if (!panel) return;
    const hidden = ps.settings.get('toolsHidden') || [];
    for (const k of Object.keys(buttons)) delete buttons[k];
    const parts = [];
    let group = [];
    const close = () => { if (group.length) parts.push(el('div', { class: 'tgroup' }, group)); group = []; };
    const lastIs = (tag) => parts.length && parts[parts.length - 1].tagName === tag;
    for (const id of order()) {
      if (id === '|' || id === '~') {
        close();
        if (lastIs('HR')) parts.pop();
        if (id === '~') parts.push(el('div', { class: 'grow' }));
        else if (lastIs('DIV') && parts[parts.length - 1].classList.contains('tgroup')) parts.push(el('hr'));
      } else if (!hidden.includes(id)) group.push(button(id));
    }
    close();
    if (lastIs('HR')) parts.pop();
    // after the tools, before the group at the bottom
    const grow = parts.findIndex((x) => x.classList && x.classList.contains('grow'));
    parts.splice(grow < 0 ? parts.length : grow, 0, ...animTools());
    buttons.fold = el('button', { class: 'fold', 'aria-label': ps.t('tools.hide'), title: ps.t('tools.hide'), onclick: () => ps.settings.set('toolsOpen', false) });
    panel.replaceChildren(...parts, chip, buttons.fold);
    panel.classList.toggle('compact', !!ps.settings.get('compact'));
    fit();
    update();
  }

  // every tool in sight: when the column is taller than the window, tighter buttons, then two columns
  function fit() {
    if (!panel) return;
    const compact = !!ps.settings.get('compact');
    const two = compact || ps.settings.get('toolsColumns') === 2;
    const tries = two ? [[true, compact], [true, true]] : [[false, false], [false, true], [true, false], [true, true]];
    for (const [cols, tight] of tries) {
      panel.classList.toggle('two', cols);
      panel.classList.toggle('tight', tight && !compact);
      if (!panel.clientHeight || panel.scrollHeight <= panel.clientHeight + 1) return;
    }
  }

  function update() {
    if (!panel) return;
    const side = ps.sides().tools;
    panel.classList.toggle('at-left', side === 'left');
    panel.classList.toggle('at-right', side === 'right');
    buttons.fold.replaceChildren(icon(side === 'left' ? 'fold' : 'unfold'));
    const now = current();
    const modes = {
      filled: !!ps.settings.get('filledShapes'),
      symmetry: !!ps.pen.settings.sym,
      snap: !!ps.settings.get('perfectShapes'),
      perspective: ps.pen.mode() === 'persp' || (!!ps.perspective && ps.perspective.shown()),
      light: ps.pen.mode() === 'light' || !!ps.layers.light(),
      flipnote: ps.flipnote.on(),
    };
    // Animation games: out of sight, as Gartic has them, with its notes and eye in their place
    const anim = !!ps.gartic.book() && !!ps.gartic.toolButton('note');
    // the Light and Flip note are made of buckets
    const missing = { fil: !has('fil'), filled: !has('rec'), light: anim && !has('fil'), flipnote: anim && !has('fil') };
    // there, but not now
    const flipping = ps.flipnote.on();
    const notNow = { light: flipping ? 'light.notFlip' : '', flipnote: !flipping && ps.layers.flipGone() ? 'flip.gone' : '' };
    for (const [name, b] of Object.entries(buttons)) {
      if (name === 'fold') continue;
      if (name in missing) b.classList.toggle('hidden', anim && missing[name]);
      const no = missing[name] ? 'tool.notHere' : notNow[name] || '';
      if ((name in missing || name in notNow) && (b.dataset.no || '') !== no) {
        b.dataset.no = no;
        b.disabled = !!no;
        b.title = no ? label(name) + ': ' + ps.t(no) : (ps.keys.of(name) ? label(name) + ' (' + ps.keys.of(name) + ')' : label(name));
      }
      const on = (name in modes ? modes[name] : name === now) && !no;
      b.classList.toggle('on', on);
      b.classList.toggle('dipped', on && name !== 'filled' && name !== 'snap');
      b.setAttribute('aria-pressed', String(on));
    }
    chip.style.background = ps.controls.colour();
    showAnimTools();
  }

  ps.on('gartic-changed', update);
  ps.on('pen', update);
  ps.on('perspective', update);
  ps.on('light', update);
  ps.on('flipnote', update);
  ps.on('settings', (k) => {
    if (['toolsOrder', 'toolsHidden', 'toolsColumns', 'toolKeysShown', 'keys', 'compact', '*'].includes(k)) fill();
    else if (['filledShapes', 'perfectShapes', 'layout'].includes(k)) update();
  });

  ps.toolsPanel = {
    build, update, fit, current, order, label, DEFAULT_ORDER,
    ids: () => Object.keys(TOOLS),
    run: (id) => { const t = TOOLS[id]; if (t) (t.key || t.click)(); },
    // as a click on a button of ours: Symmetry's kinds open next to it
    open: (id, button) => { const t = TOOLS[id]; if (t) t.click({ currentTarget: button }); },
    width: () => (panel ? panel.offsetWidth : 0),
  };
})();
