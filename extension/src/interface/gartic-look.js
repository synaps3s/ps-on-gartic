// Gartic look (Settings › Gartic): the drawing screen dressed as Gartic's own, with every tool of
// ours still there. Measures and colours are read from Gartic's page, its tool icons are glyphs of the
// "ico" font its page loads, its pictures come from its own site: nothing of Gartic's is copied here.
// Our own parts (the prompt, Done, the options, the colour, brush and layer sections, what's being
// sent) move into Gartic's boxes while this look is on, and go back to their place when it's off.
// Styles: interface/gartic-styles.js. Placed by interface/layout.js.

(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;
  const s = ps.settings;

  ps.garticLook = () => s.get('look') === 'gartic';
  // windows (Settings first) dress as Gartic's on every page while this look is on: interface/gartic-styles.js
  const lookClass = () => {
    const f = ps.ui.frame();
    if (f) f.classList.toggle('gk-look', ps.garticLook());
    // Gartic's moderator page has no texture: in the Gartic look it gets it, as Gartic's other screens
    document.documentElement.classList.toggle('ps-gk-mod', ps.garticLook() && ps.modPage.site());
  };
  ps.on('settings', (k) => { if (k === 'look' || k === '*') lookClass(); });

  // Gartic's tools box: [its tool, its glyph, our id for the key and the name]
  const BOX = [
    ['pen', '', 'pen'], ['ers', '', 'ers'],
    ['reb', '', 'rect'], ['ellb', '', 'ellipse'],
    ['rec', '', 'rect'], ['ell', '', 'ellipse'],
    ['lin', '', 'lin'], ['fil', '', 'fil'], ['note', '', 'note'],
  ];
  const GLYPH = { undo: '', redo: '', dropper: '', hide: '', hideOn: '' };
  const FILLED = { rec: true, ell: true };
  // ours, behind +
  const MORE = ['curve', 'shapes', 'lasso', 'gradient', 'shift', 'select', 'ghost', 'symmetry', 'snap'];
  const MODES = { curve: 'curve', shapes: 'shapes', lasso: 'lasso', gradient: 'gradient', shift: 'move', select: 'copy', ghost: 'ghost' };
  // on your screen, behind the view box's +
  const VIEW_MORE = ['mirror', 'perspective', 'light', 'reference', 'flipnote'];

  let root = null;
  const p = {};
  const tools = {};   // Gartic's tool -> button
  const more = {};    // our tool -> button in the + window
  const viewMore = {}; // the same in the view box's + window
  let swatchKey = '';
  let swFit = { step: 0, most: 2 }; // the colours' steps bigger, as fitSwatches() left them
  let k = 1;          // scale of everything, from the window's height
  let geo = null;     // where things go: arrange() works it out, place() follows the paper

  // ----- our parts, lent to Gartic's boxes -----

  const homes = new Map(); // node -> [parent, next sibling]
  function borrow(node, into) {
    if (!node || !into) return;
    if (!homes.has(node)) homes.set(node, [node.parentNode, node.nextSibling]);
    if (node.parentNode !== into) into.append(node);
  }
  function giveBack(node) {
    const h = homes.get(node);
    if (!h) return;
    homes.delete(node);
    const [parent, next] = h;
    if (!parent) { node.remove(); return; }
    parent.insertBefore(node, next && next.parentNode === parent ? next : null);
  }
  // last lent first, so each finds the sibling it went back before
  const giveAllBack = () => { closePop(); for (const node of [...homes.keys()].reverse()) giveBack(node); };

  // Gartic's own font for its icons; ours when its page hasn't got it
  let glyphs = null;
  function hasGlyphs() {
    if (glyphs) return true;
    const face = document.fonts && [...document.fonts].find((f) => f.family.replace(/["']/g, '') === 'ico');
    glyphs = !!face && face.status !== 'error';
    return glyphs;
  }
  const mark = (glyph, ours) => (hasGlyphs() ? el('i', { class: 'gk-glyph', 'aria-hidden': 'true' }, glyph) : icon(ours));

  const keyOf = (id) => (s.get('toolKeysShown') ? ps.keys.of(id) : null);
  const badge = (id) => { const key = keyOf(id); return key ? el('span', { class: 'gk-key', 'aria-hidden': 'true' }, key.length > 1 ? key.slice(-1) : key) : null; };
  const named = (id, label) => { const key = ps.keys.of(id); return key ? label + ' (' + key + ')' : label; };

  // ----- building -----

  function toolButton(cls, glyph, id) {
    const label = ps.t('tool.' + id) + (FILLED[cls] ? ' · ' + ps.t('shapes.filled') : '');
    const b = el('button', { class: 'gk-tool', 'data-tool': cls, 'data-id': id, title: named(id, label), 'aria-label': label,
      onclick: () => pickGartic(cls, b) }, mark(glyph, FILLED[cls] ? 'filled' : id), badge(id));
    tools[cls] = b;
    return b;
  }

  function build() {
    homes.clear();
    for (const o of [tools, more]) for (const key of Object.keys(o)) delete o[key];
    swatchKey = toolKey = '';
    glyphs = null;

    // top left: the turn, who has finished, what's being sent
    p.step = el('div', { class: 'gk-step' });
    p.ready = el('div', { class: 'gk-ready hidden', title: ps.t('bar.ready.note') }, el('span', { class: 'gk-ready-icon' }, icon('check')), p.readyText = el('b'));
    p.sent = el('div', { class: 'gk-sent' });
    p.counter = el('div', { class: 'gk-counter' }, p.step, p.ready, p.sent);

    // top right: Gartic's clock, or its padlock and the time gone by
    p.pie = el('i', { class: 'gk-pie' });
    p.time = el('p', { class: 'gk-time' });
    p.clock = el('div', { class: 'gk-clock', title: ps.t('bar.timeLeft') }, el('div', { class: 'gk-dial' }, p.pie), p.time);

    // the notebook: its header (our prompt in it), its rings, the paper's edge and the pages under it
    p.download = el('button', { class: 'gk-icon', title: ps.t('gk.download'), 'aria-label': ps.t('gk.download'), onclick: download }, icon('save'));
    p.settings = el('button', { class: 'gk-icon', title: ps.t('settings.title'), 'aria-label': ps.t('settings.title'), onclick: () => ps.settingsWindow.open() }, icon('settings'));
    p.sound = ps.ui.soundButton(() => { const b = document.querySelector('.draw .sound'); if (b) b.click(); }, () => ps.lobby.stateOf(document.querySelector('.draw .sound')));
    p.sound.className = 'gk-icon';
    p.headLeft = el('div', { class: 'gk-head-side' }, p.download);
    p.headRight = el('div', { class: 'gk-head-side right' }, p.sound, p.settings);
    p.promptSlot = el('div', { class: 'gk-prompt' });
    p.title = el('div', { class: 'gk-title hidden' });
    p.head = el('div', { class: 'gk-head' }, p.headLeft, el('div', { class: 'gk-center' }, p.title, p.promptSlot), p.headRight);
    p.book = el('div', { class: 'gk-book' }, p.head, el('div', { class: 'gk-pages', 'aria-hidden': 'true' }));
    p.rings = el('div', { class: 'gk-rings', 'aria-hidden': 'true' });

    // left: the palette, then the paper's view. Over it, the colours bigger or smaller
    const sizeButton = (cls, ic, label, by) => el('button', { class: 'gk-sw-size ' + cls, title: ps.t(label), 'aria-label': ps.t(label), onclick: () => bigger(by) }, icon(ic));
    p.swLess = sizeButton('gk-sw-less', 'minus', 'gk.swatches.smaller', -1);
    p.swMore = sizeButton('gk-sw-more', 'plus', 'gk.swatches.bigger', 1);
    p.swSizes = el('div', { class: 'gk-sw-sizes' }, p.swLess, p.swMore);
    p.palettes = el('button', { class: 'gk-palettes', title: ps.t('palette.title'), onclick: (e) => { e.stopPropagation(); ps.sidePanel.paletteList(p.palettes); } }, ps.t('gk.palettes'));
    p.swatches = el('div', { class: 'gk-swatches' });
    // the colours of the drawing you go on from, as Gartic shows them over its palette
    p.marks = el('div', { class: 'gk-marks hidden', role: 'group', 'aria-label': ps.t('colour.marks') });
    p.marksLine = el('hr', { class: 'hidden' });
    p.now = el('button', { class: 'gk-now', title: ps.t('gk.colour'), 'aria-label': ps.t('gk.colour'), onclick: () => togglePop('colour', p.now) });
    p.colours = el('div', { class: 'gk-box gk-colours', role: 'group', 'aria-label': ps.t('colour.title') }, p.swSizes, p.palettes, p.marks, p.marksLine, p.swatches, el('hr'), p.now);

    const viewButton = (id, ic, label, go) => (p[id] = el('button', { class: 'gk-tool small', title: label, 'aria-label': label, onclick: go }, icon(ic)));
    p.levels = el('button', { class: 'gk-levels', title: ps.t('gk.view.reset'), onclick: () => { ps.zoom.whole(); ps.rotate.reset(); ps.rotate.mirror(false); } });
    p.view = el('div', { class: 'gk-box gk-view', role: 'group', 'aria-label': ps.t('gk.view') },
      viewButton('zoomOut', 'zoomOut', ps.t('zoom.out'), () => ps.zoom.zoomOut()), viewButton('zoomIn', 'zoomIn', ps.t('zoom.in'), () => ps.zoom.zoomIn()),
      viewButton('turnLeft', 'turnLeft', ps.t('turn.left'), () => ps.rotate.by(-15)), viewButton('turnRight', 'turnRight', ps.t('turn.right'), () => ps.rotate.by(15)),
      viewButton('grid', 'grid', ps.t('paper.grid'), () => gridList()),
      viewButton('viewMore', 'plus', ps.t('gk.more'), () => togglePop('view', p.viewMore)),
      p.levels);
    p.grid.setAttribute('aria-haspopup', 'listbox');
    p.viewMore.dataset.icon = 'plus';
    p.left = el('div', { class: 'gk-col' }, p.colours, p.view);

    // right: Gartic's tools, then ours
    p.more = el('button', { class: 'gk-tool', title: ps.t('gk.more'), 'aria-label': ps.t('gk.more'), onclick: () => togglePop('more', p.more) }, icon('plus'));
    p.tools = el('div', { class: 'gk-box gk-tools', role: 'group', 'aria-label': ps.t('tools.title') },
      BOX.map(([cls, glyph, id]) => toolButton(cls, glyph, id)),
      p.hideLast = el('button', { class: 'gk-tool', 'data-tool': 'hide', title: ps.t('tool.hideLast') + ' (H)', 'aria-label': ps.t('tool.hideLast'), 'aria-pressed': 'false', onclick: hideLast }),
      p.undo = el('button', { class: 'gk-tool', title: ps.t('paper.undo'), 'aria-label': ps.t('paper.undo'), onclick: () => ps.controls.undo() }, mark(GLYPH.undo, 'undo')),
      p.redo = el('button', { class: 'gk-tool', title: ps.t('paper.redo'), 'aria-label': ps.t('paper.redo'), onclick: () => ps.controls.redo() }, mark(GLYPH.redo, 'redo')),
      tools.dropper = el('button', { class: 'gk-tool', 'data-id': 'dropper', title: named('dropper', ps.t('colour.dropper')), 'aria-label': ps.t('colour.dropper'), onclick: () => ps.toolsPanel.run('dropper') }, mark(GLYPH.dropper, 'dropper'), badge('dropper')),
      p.more);
    p.hideLast.dataset.on = '';
    const wide = (ic, text, go, title) => el('button', { class: 'gk-wide', title: title || text, onclick: go }, icon(ic), el('span', null, text));
    p.layersButton = wide('layers', ps.t('layer.title'), () => togglePop('layers', p.layersButton), ps.t('layer.note'));
    p.layersCount = el('b', { class: 'gk-count hidden' });
    p.layersButton.append(p.layersCount);
    // Solo animation games: the animation so far (interface/animation-panel.js)
    p.anim = wide('play', ps.t('anim.title'), () => togglePop('animation', p.anim), ps.t('anim.note'));
    p.anim.classList.add('hidden');
    p.kept = wide('album', ps.t('gk.thisGame'), () => ps.gallery.open(), ps.t('keep.note'));
    p.keptCount = el('b', { class: 'gk-count hidden' });
    p.kept.append(p.keptCount);
    p.extras = el('div', { class: 'gk-box gk-extras' }, p.layersButton, p.anim, p.kept,
      wide('classic', ps.t('corner.classic'), () => s.set('mode', 'classic'), ps.t('corner.classic.note')));
    // Flip note's frames in their place while it's on (interface/flipnote-panel.js)
    p.flip = el('div', { class: 'gk-box gk-flip hidden' }, ps.flipnotePanel.build('gartic'));
    p.right = el('div', { class: 'gk-col' }, p.tools, p.extras, p.flip);

    // under the notebook: Gartic's sizes and opacity, and Done
    p.sizes = el('div', { class: 'gk-sizes', role: 'group', 'aria-label': ps.t('size.title') },
      ps.gartic.SIZES.map((n, i) => el('button', { class: 'gk-size', 'data-size': String(n), style: '--dot: ' + (i + 1), title: ps.t('size.title') + ': ' + n, 'aria-label': ps.t('size.title') + ' ' + n, onclick: () => ps.controls.setSize(n) })));
    p.opacity = el('input', { type: 'range', min: '1', max: '10', class: 'gk-opacity', 'aria-label': ps.t('opacity.title'),
      oninput: (e) => { paint(e.target); ps.controls.setOpacity(+e.target.value); } });
    p.options = el('div', { class: 'gk-box gk-options' },
      p.sizes,
      el('div', { class: 'gk-op' }, el('i', { class: 'gk-op-lo', 'aria-hidden': 'true' }), p.opacity, el('i', { class: 'gk-op-hi', 'aria-hidden': 'true' })));
    p.doneSlot = el('div', { class: 'gk-done' });
    p.bottom = el('div', { class: 'gk-bottom' }, p.options, p.doneSlot);

    // the window next to a button: a tool's options, the colour, the layers, our tools
    p.popTitle = el('h2');
    p.popBody = el('div', { class: 'gk-pop-body' });
    sizer.observe(p.popBody);
    p.pop = el('div', { class: 'gk-pop hidden', role: 'dialog' }, p.popTitle, p.popBody);

    lookClass();
    root = el('div', { class: 'gk hidden' },
      el('div', { class: 'gk-frame', 'aria-hidden': 'true' }),
      p.counter, p.clock, p.book, p.rings, p.left, p.right, p.bottom, p.pop);
    return root;
  }

  const paint = (range) => range.style.setProperty('--v', (range.value - range.min) / (range.max - range.min));

  function download() {
    const b = document.querySelector('.draw button.download');
    if (b) b.click();
    else ps.log.warn('gartic-look', 'Gartic\'s download button is not on the page');
  }

  // ----- tools -----

  function pickGartic(cls, button) {
    if (button.disabled) return;
    if (ps.pen.mode() !== 'draw') ps.pen.setMode('draw');
    if (cls in { reb: 1, ellb: 1, rec: 1, ell: 1 }) {
      const filled = !!FILLED[cls];
      if (!!s.get('filledShapes') !== filled) s.set('filledShapes', filled);
      ps.controls.tool(cls);
    } else if (cls === 'note') {
      // Gartic's own (Animation games), with nothing to set: no window
      ps.controls.tool('note');
      setTimeout(update, 80);
      closePop();
      return;
    } else ps.toolsPanel.run(cls);
    setTimeout(update, 80);
    const open = pop && pop.kind === 'tool' && pop.anchor === button;
    if (open) closePop(); else showPop('tool', button);
  }

  // the frame before (Animation games): Gartic's own eye button
  function hideLast() {
    const b = ps.gartic.toolButton('hide');
    if (b) b.click();
    setTimeout(update, 80);
  }

  function pickMore(id, button) {
    // its kinds, as in Studio (off among them)
    if (id === 'symmetry') { ps.toolsPanel.open(id, button); return; }
    ps.toolsPanel.run(id);
    setTimeout(() => { update(); if (pop && pop.kind === 'more') fillPop(); }, 80);
  }

  // its sizes, off among them, as in Studio
  function gridList() {
    closePop();
    ps.ui.showList(p.grid, { label: ps.t('paper.grid'), choices: ps.grid.choices(), get: ps.grid.get, set: ps.grid.set, side: 'right' });
  }

  // Perspective's points and the Light's sun are placed in their mode, with its options in the
  // window; again, back to drawing, the guides and the light kept
  const placing = () => ['persp', 'light'].includes(ps.pen.mode());
  function pickView(id) {
    if (id === 'mirror') ps.rotate.mirror();
    else if (id === 'reference') { const ref = s.get('reference'); s.set('reference', { ...ref, open: !ref.open }); }
    else if (id === 'flipnote') ps.flipnote.toggle();
    else ps.toolsPanel.run(id);
    setTimeout(() => { if (pop && pop.kind === 'view') fillPop(); else update(); }, 80);
  }
  const viewLabel = (id) => ps.t({ mirror: 'turn.mirror', perspective: 'tool.perspective', light: 'tool.light', reference: 'paper.reference', flipnote: 'tool.flipnote' }[id]);
  const keyedView = (id) => id !== 'mirror' && id !== 'reference';
  // no: why it can't be used now
  const viewTitle = (id, no = '') => (no ? viewLabel(id) + ': ' + ps.t(no) : keyedView(id) ? named(id, viewLabel(id)) : viewLabel(id));
  function viewItem(id) {
    const keyed = keyedView(id);
    return (viewMore[id] = el('button', { class: 'gk-tool', 'data-id': keyed ? id : null, title: viewTitle(id), 'aria-label': viewLabel(id), onclick: () => pickView(id) },
      icon(id === 'reference' ? 'picture' : id), keyed ? badge(id) : null));
  }

  // ours the pen is in: the + button shows it
  function ourTool() {
    const mode = ps.pen.mode();
    return Object.keys(MODES).find((id) => MODES[id] === mode) || null;
  }

  // ----- the window next to a button -----

  let pop = null; // { kind, anchor }

  function togglePop(kind, anchor) {
    if (pop && pop.kind === kind) { closePop(); return; }
    showPop(kind, anchor);
  }

  function showPop(kind, anchor) {
    closePop();
    pop = { kind, anchor };
    anchor.classList.add('open');
    fillPop();
    p.popTitle.classList.toggle('hidden', kind === 'colour' || kind === 'layers' || kind === 'animation');
    p.pop.classList.remove('hidden');
    placePop();
    shown = p.pop.getBoundingClientRect();
  }

  // what's in it grows or shrinks (a tool picked in More, its options): the window follows smoothly
  let shown = null, sizing = null;
  const sizingNow = () => !!sizing && sizing.playState === 'running';
  const sizer = new ResizeObserver(() => {
    if (!pop || !shown) return;
    const from = sizingNow() ? p.pop.getBoundingClientRect() : shown;
    if (sizing) sizing.cancel();
    placePop();
    const to = p.pop.getBoundingClientRect();
    shown = to;
    if (Math.abs(from.height - to.height) < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    sizing = p.pop.animate([
      { top: from.top + 'px', height: from.height + 'px', overflow: 'hidden' },
      { top: to.top + 'px', height: to.height + 'px', overflow: 'hidden' },
    ], { duration: 220, easing: 'cubic-bezier(.2, .8, .2, 1)' });
  });

  function fillPop() {
    if (!pop) return;
    const sec = ps.sidePanel.sections();
    const opts = ps.optionsBar.node();
    for (const node of [sec.colour, sec.brushes, sec.layers, sec.animation, opts]) if (node && node.parentNode === p.popBody) giveBack(node);
    p.popBody.replaceChildren();
    if (pop.kind === 'tool') {
      const now = ps.gartic.selectedTool() || 'pen';
      p.popTitle.textContent = ps.t('tool.' + ps.toolsPanel.current());
      if (now === 'pen' && ps.pen.mode() === 'draw') borrow(sec.brushes, p.popBody);
      borrow(opts, p.popBody);
    } else if (pop.kind === 'more') {
      p.popTitle.textContent = ps.t('gk.more');
      p.popBody.append(el('div', { class: 'gk-more' }, MORE.filter((id) => !(s.get('toolsHidden') || []).includes(id)).map((id) => {
        const b = el('button', { class: 'gk-tool', 'data-id': id, title: named(id, ps.toolsPanel.label(id)), 'aria-label': ps.toolsPanel.label(id), onclick: (e) => pickMore(id, e.currentTarget) }, icon(id), badge(id));
        more[id] = b;
        return b;
      })));
      if (ourTool()) borrow(opts, p.popBody);
    } else if (pop.kind === 'view') {
      p.popTitle.textContent = ps.t('gk.more');
      p.popBody.append(el('div', { class: 'gk-more' }, VIEW_MORE.map(viewItem)));
      if (placing()) borrow(opts, p.popBody);
    } else if (pop.kind === 'colour') {
      p.popTitle.textContent = ps.t('colour.title');
      sec.colour.dataset.gk = 'colour';
      borrow(sec.colour, p.popBody);
    } else if (pop.kind === 'layers') {
      p.popTitle.textContent = ps.t('layer.title');
      borrow(sec.layers, p.popBody);
    } else if (pop.kind === 'animation') {
      p.popTitle.textContent = ps.t('anim.title');
      if (sec.animation) borrow(sec.animation, p.popBody);
    }
    update();
    // the brushes' strokes are drawn at the width they're shown: once they're in the window
    requestAnimationFrame(() => ps.sidePanel.update());
  }

  function placePop() {
    if (!pop) return;
    const W = document.documentElement.clientWidth, H = document.documentElement.clientHeight;
    // beside the button's whole box, at the button's height
    const a = pop.anchor.getBoundingClientRect();
    const side = (pop.anchor.closest('.gk-box') || pop.anchor).getBoundingClientRect();
    // its size once grown, not halfway
    const box = sizingNow() ? shown : p.pop.getBoundingClientRect();
    const gap = 16 * k;
    const toLeft = a.left + a.width / 2 > W / 2;
    const left = toLeft ? side.left - gap - box.width : side.right + gap;
    const top = Math.max(10, Math.min(H - box.height - 10, a.top - 12 * k));
    p.pop.style.left = Math.max(10, Math.min(W - box.width - 10, left)) + 'px';
    p.pop.style.top = top + 'px';
  }

  function closePop() {
    if (!pop) return;
    pop.anchor.classList.remove('open');
    const sec = ps.sidePanel.sections();
    for (const node of [sec.colour, sec.brushes, sec.layers, sec.animation, ps.optionsBar.node()]) if (node && node.parentNode === p.popBody) giveBack(node);
    p.popBody.replaceChildren();
    p.pop.classList.add('hidden');
    if (sizing) sizing.cancel();
    shown = null;
    pop = null;
  }

  // a press anywhere else closes it, the paper included (and the line still starts); lists opened
  // from inside it (a picker, the palettes) are part of it
  document.addEventListener('pointerdown', (e) => {
    if (!pop) return;
    const path = e.composedPath();
    if (path.includes(p.pop) || path.includes(pop.anchor)) return;
    if (path.some((n) => n.classList && (n.classList.contains('pick-list') || n.classList.contains('window')))) return;
    closePop();
  }, true);
  document.addEventListener('keydown', (e) => {
    if (pop && e.key === 'Escape' && !ps.elsewhere(e)) { e.stopPropagation(); closePop(); }
  }, true);

  // ----- where things go -----

  const on = () => !!root && !root.classList.contains('hidden');

  // the paper's room, given the window: the columns, the notebook's header and the bottom row around it
  function arrange(W, H, room) {
    k = Math.max(0.68, Math.min(1.3, H / 900));
    root.style.setProperty('--k', k);
    const pad = 16 * k, gap = 24 * k, ring = 3 * k;
    const col = 146 * k;
    const head = 86 * k, side = 8 * k, pages = 26 * k, rings = 22 * k;
    const bottom = 66 * k, under = 14 * k;
    const leftX = room.l + pad + ring, rightX = W - room.r - pad - ring - col;
    const x0 = leftX + col + ring + gap, x1 = rightX - ring - gap;
    const top = pad + rings;
    const yEnd = H - pad - bottom - under;
    geo = { W, H, pad, col, head, side, pages, under, leftX, rightX, top, bottom, room };
    const area = { x: x0 + side, y: top + head, w: Math.max(80, x1 - x0 - side * 2), h: Math.max(60, yEnd - pages - top - head) };
    geo.area = area;

    Object.assign(p.counter.style, { left: leftX + 'px', top: pad + 'px', width: col + 'px' });
    Object.assign(p.clock.style, { left: rightX + 'px', top: pad + 'px', width: col + 'px' });
    // under the turn and the clock, and what's being sent under the turn
    const colTop = pad + 150 * k;
    for (const [c, x] of [[p.left, leftX], [p.right, rightX]]) Object.assign(c.style, { left: x + 'px', top: colTop + 'px', width: col + 'px', height: Math.max(100, H - pad - colTop) + 'px' });
    const frame = root.querySelector('.gk-frame');
    Object.assign(frame.style, { left: (room.l + pad / 2) + 'px', top: (pad / 2) + 'px', width: (W - room.l - room.r - pad) + 'px', height: (H - pad) + 'px' });
    fitSwatches();
    return area;
  }

  // the notebook round the paper as it really is, the bottom row under it
  function place(r) {
    if (!geo || !r || !on()) return;
    const g = geo;
    const box = (node, x, y, w, h) => Object.assign(node.style, { left: x + 'px', top: y + 'px', width: Math.max(0, w) + 'px', height: Math.max(0, h) + 'px' });
    const straight = ps.rotate.angle() ? ps.rotate.layoutRect(ps.gartic.core()) : r;
    // turned, the paper fits inside the room the notebook had for it
    const a = ps.rotate.angle() ? g.area : { x: straight.left, y: straight.top, w: straight.width, h: straight.height };
    const x = a.x - g.side, y = a.y - g.head, w = a.w + g.side * 2, h = g.head + a.h + g.pages;
    box(p.book, x, y, w, h);
    p.book.style.setProperty('--paper-h', a.h + 'px');
    const rw = Math.min(w * 0.67, 560 * k);
    box(p.rings, x + (w - rw) / 2, y - 20 * k, rw, 59 * k);
    const by = Math.min(g.H - g.pad - g.bottom, y + h + g.under);
    box(p.bottom, x, by, w, g.bottom);
    // the cards (the waiting layers', the health ones) over the paper's corner, above Done: they covered it
    const f = ps.ui.frame();
    if (f) { f.style.setProperty('--gk-card-r', Math.max(16, g.W - x - w) + 'px'); f.style.setProperty('--gk-card-b', (g.H - by + 10 * k) + 'px'); }
    geo.book = { x, y, w, h };
    if (pop) placePop();
  }

  // where the turned paper's corners show: inside the notebook only
  const inside = () => (geo && geo.book ? { x: geo.book.x + geo.side, y: geo.book.y + geo.head, w: geo.book.w - geo.side * 2, h: geo.book.h - geo.head - geo.pages } : null);

  function show(yes) {
    if (!root) return;
    root.classList.toggle('hidden', !yes);
    const f = ps.ui.frame();
    if (f) f.classList.toggle('gk-on', yes);
    if (!yes) {
      const had = homes.size;
      giveAllBack();
      // Done back in our own words
      const done = ps.topBar.parts().done;
      if (had && done) { delete done.dataset.state; ps.topBar.update(); }
      return;
    }
    const top = ps.topBar.parts();
    borrow(top.prompt, p.promptSlot);
    borrow(top.intro, p.headLeft);
    borrow(top.sign, p.headLeft);
    borrow(top.done, p.doneSlot);
    borrow(ps.paperBar.sending(), p.sent);
    colours();
    update();
  }

  // ----- what changes -----

  const put = (node, text) => { if (node.textContent !== text) node.textContent = text; };
  const showIf = (node, yes) => node.classList.toggle('hidden', !yes);
  const hms = (ms) => { const n = Math.floor(ms / 1000), h = Math.floor(n / 3600), m = Math.floor(n / 60) % 60, sec = n % 60; return (h ? h + ':' + String(m).padStart(2, '0') : String(m).padStart(2, '0')) + ':' + String(sec).padStart(2, '0'); };
  const mmss = (ms) => { const n = Math.ceil(ms / 1000); return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'); };

  const swatch = (c, title) => el('button', { class: 'gk-swatch', style: { background: c }, title: title || c, 'aria-label': title || c, 'data-colour': c, onclick: () => ps.controls.setColour(c) });

  // Gartic's tools box as Gartic has it now: in Animation games the dropper, notes and the frame
  // before's eye instead of the filled shapes and the bucket (pages/draw, fillBlock)
  let toolKey = '';
  function toolSet() {
    const anim = !!ps.gartic.book() && !!ps.gartic.toolButton('note');
    const hide = anim && !!ps.gartic.toolButton('hide');
    const list = anim
      ? [tools.pen, tools.ers, tools.reb, tools.ellb, tools.lin, tools.dropper, tools.note, hide ? p.hideLast : null, p.undo, p.redo, p.more]
      : [tools.pen, tools.ers, tools.reb, tools.ellb, tools.rec, tools.ell, tools.lin, tools.fil, p.undo, p.redo, tools.dropper, p.more];
    const key = anim + '|' + hide;
    if (key === toolKey) return;
    toolKey = key;
    p.tools.replaceChildren(...list.filter(Boolean));
  }

  // the whole palette in its box, no scrolling: as many columns as it takes, small swatches close
  // together. The drawing's own colours over it take the same columns and count in the height
  function fitSwatches() {
    if (!on() || !p.left.clientHeight) return;
    const n = p.swatches.children.length, m = p.marks.classList.contains('hidden') ? 0 : p.marks.children.length;
    if (!n) return;
    const gap = Math.max(1, Math.round(1.5 * k)), pad = 3 * k;
    const w = p.swatches.clientWidth - pad * 2;
    // the column's height, less the view box under it and the rest of this box (the grids' padding
    // is taken back by their margins)
    const other = p.colours.offsetHeight - p.swatches.offsetHeight - (m ? p.marks.offsetHeight : 0);
    const room = p.left.clientHeight - p.view.offsetHeight - 22 * k - other - pad * 2 - (m ? pad * 2 : 0);
    const tall = (rows, size) => (rows ? rows * size + (rows - 1) * gap : 0);
    let cols = 5, size = 0;
    for (; cols <= 12; cols++) {
      size = Math.floor((w - gap * (cols - 1)) / cols);
      if (tall(Math.ceil(n / cols), size) + tall(Math.ceil(m / cols), size) <= room) break;
    }
    cols = Math.min(cols, 12);
    // bigger if you like it: a column less each step, down to Gartic's 3. What doesn't fit scrolls
    const most = cols - 3, step = Math.max(0, Math.min(most, Math.floor(s.get('gkSwatches'))));
    if (step) { cols -= step; size = Math.floor((w - gap * (cols - 1)) / cols); }
    swFit = { step, most };
    p.swLess.disabled = !step;
    p.swMore.disabled = step >= most;
    const st = p.colours.style;
    st.setProperty('--sw-cols', cols);
    st.setProperty('--sw', size + 'px');
    st.setProperty('--sw-gap', gap + 'px');
    // border-box: the room plus the grid's own padding
    st.setProperty('--sw-room', (Math.max(size, room - tall(Math.ceil(m / cols), size)) + pad * 2) + 'px');
  }

  // from the step in use, not the one saved: one taken with a big palette can be more than a small one has
  const bigger = (by) => s.set('gkSwatches', Math.max(0, Math.min(swFit.most, swFit.step + by)));

  function update() {
    if (!on()) return;
    // Garticverse's skin changes from its own panel: followed every second and a half
    if (performance.now() - skinAt > 1500) {
      skinAt = performance.now();
      if (!ps.themes.resolve(s.get('theme')).theme && JSON.stringify(skin()) !== skinKey) colours();
    }
    // Gartic's header: its title (h4) over the sentence to draw (h3), or only the title
    const h3 = document.querySelector('.draw .header h3'), h4 = document.querySelector('.draw .header h4');
    const two = !!(h3 && h4 && h3.textContent.trim() && h4.textContent.trim());
    showIf(p.title, two);
    if (two) put(p.title, h4.textContent.trim());
    p.head.classList.toggle('two', two);
    gartics();

    // the turn as Gartic writes it ("1/3"), who has finished
    put(p.step, ps.gartic.stepText() || '');
    const r = ps.topBar.readyNow();
    showIf(p.ready, !!(r && r.of > 1));
    if (r && r.of > 1) put(p.readyText, r.n + '/' + r.of);

    // the clock: a pie that empties, or the padlock and the time gone by
    const t = ps.gartic.time();
    const gone = t ? null : ps.gartic.elapsed();
    p.clock.classList.toggle('lock', !t);
    p.pie.style.setProperty('--left', t ? (t.left / t.total).toFixed(3) : 0);
    p.pie.style.setProperty('--tint', t ? ps.ui.timeTint(t.left / t.total) : '#ffffff');
    put(p.time, t ? mmss(t.left) : gone !== null ? hms(gone) : '');
    p.clock.title = t ? ps.t('bar.timeLeft') : ps.t('bar.gone.note');

    // tools: Gartic's picked one, or ours on +
    const now = ps.gartic.selectedTool() || 'pen';
    const ours = ourTool();
    const guiding = ps.pen.mode() === 'persp';
    toolSet();
    const book = !!ps.gartic.book();
    const missing = { fil: !ps.gartic.toolButton('fil') && book, rec: !ps.gartic.toolButton('rec') && book, ell: !ps.gartic.toolButton('ell') && book };
    for (const [cls, b] of Object.entries(tools)) {
      if (cls === 'dropper') continue;
      const off = !!missing[cls];
      if (b.disabled !== off) b.disabled = off;
      b.classList.toggle('on', !ours && !guiding && now === cls && !off);
    }
    const hidden = ps.gartic.lastHidden();
    if (p.hideLast.dataset.on !== String(hidden)) {
      p.hideLast.dataset.on = String(hidden);
      p.hideLast.replaceChildren(mark(hidden ? GLYPH.hideOn : GLYPH.hide, hidden ? 'eyeOff' : 'eye'));
      p.hideLast.setAttribute('aria-pressed', String(hidden));
      p.hideLast.title = ps.t(hidden ? 'tool.showLast' : 'tool.hideLast') + ' (H)';
    }
    p.more.classList.toggle('on', !!ours);
    const moreIcon = ours || 'plus';
    if (p.more.dataset.icon !== moreIcon) { p.more.dataset.icon = moreIcon; p.more.replaceChildren(icon(moreIcon)); }
    for (const [id, b] of Object.entries(more)) {
      const st = id === 'symmetry' ? !!ps.pen.settings.sym : id === 'snap' ? !!s.get('perfectShapes') : ours === id;
      b.classList.toggle('on', st);
      b.setAttribute('aria-pressed', String(st));
    }

    // colours: the palette in use, the drawing's own over it, the one picked
    const colour = ps.controls.colour();
    const list = ps.palettes.current(ps.sidePanel.FALLBACK).c;
    const marks = ps.gartic.marks();
    if (list.join() + '|' + marks.join() !== swatchKey) {
      swatchKey = list.join() + '|' + marks.join();
      p.swatches.replaceChildren(...list.map((c) => swatch(c)));
      p.marks.replaceChildren(...marks.map((c) => swatch(c, ps.t('colour.marks') + ': ' + c)));
      showIf(p.marks, marks.length > 0);
      showIf(p.marksLine, marks.length > 0);
      put(p.palettes, ps.t('gk.palettes'));
      fitSwatches();
    }
    for (const b of p.colours.querySelectorAll('.gk-swatch')) b.classList.toggle('on', b.dataset.colour.toLowerCase() === String(colour).toLowerCase());
    p.now.style.background = colour;

    // sizes and opacity
    const size = ps.controls.size();
    for (const b of p.sizes.children) b.classList.toggle('on', +b.dataset.size === size);
    const root2 = ps.ui.host() && ps.ui.host().shadowRoot;
    if (!root2 || root2.activeElement !== p.opacity) { p.opacity.value = String(ps.controls.opacity()); paint(p.opacity); }
    p.opacity.disabled = now === 'ers';

    // the paper's view
    const z = ps.zoom.level(), angle = ps.rotate.angle(), mirrored = ps.rotate.mirrored();
    p.zoomOut.disabled = z <= 1;
    p.zoomIn.disabled = z >= 3;
    p.grid.classList.toggle('on', !!s.get('grid'));
    // the view box's +: lit while something in it is on, the mode in use as its icon. The Light
    // and Flip note are made of buckets: not in Animation games
    const lighting = ps.pen.mode() === 'light', flipping = ps.flipnote.on();
    const noBucket = !!ps.gartic.book() && !!ps.gartic.toolButton('note') && !ps.gartic.toolButton('fil');
    const lit = { mirror: mirrored, perspective: guiding || ps.perspective.shown(), light: !noBucket && (lighting || !!ps.layers.light()), reference: !!s.get('reference').open, flipnote: flipping };
    const notNow = {
      light: noBucket ? 'tool.notHere' : flipping ? 'light.notFlip' : '',
      flipnote: noBucket ? 'tool.notHere' : !flipping && ps.layers.flipGone() ? 'flip.gone' : '',
    };
    for (const [id, b] of Object.entries(viewMore)) {
      const no = notNow[id] || '';
      if (b.disabled !== !!no) b.disabled = !!no;
      const title = viewTitle(id, no);
      if (b.title !== title) b.title = title;
      b.classList.toggle('on', lit[id]);
      b.setAttribute('aria-pressed', String(lit[id]));
    }
    p.viewMore.classList.toggle('on', Object.values(lit).some(Boolean));
    const viewIcon = guiding ? 'perspective' : flipping ? 'flipnote' : lighting ? 'light' : 'plus';
    if (p.viewMore.dataset.icon !== viewIcon) { p.viewMore.dataset.icon = viewIcon; p.viewMore.replaceChildren(icon(viewIcon)); }
    if (pop && pop.kind === 'view' && (ps.optionsBar.node().parentNode === p.popBody) !== placing()) fillPop();
    // lit on the side the paper leans to
    p.turnLeft.classList.toggle('on', angle < 0);
    p.turnRight.classList.toggle('on', angle > 0);
    put(p.levels, Math.round(z * 100) + '% · ' + angle + '°');
    p.levels.classList.toggle('on', z > 1 || !!angle || mirrored);

    // Solo animation games: their own button
    const sec = ps.sidePanel.sections();
    const anim = !!sec.animation && !!ps.animationPanel.game();
    showIf(p.anim, anim);
    if (!anim && pop && pop.kind === 'animation') closePop();

    // Flip note's frames in place of Layers and the rest
    showIf(p.extras, !flipping);
    showIf(p.flip, flipping);
    if (flipping && pop && pop.kind === 'layers') closePop();

    // layers waiting to go out
    const waiting = ps.layers.waiting();
    showIf(p.layersCount, !!waiting);
    if (waiting) put(p.layersCount, String(waiting));
    const kept = ps.keep.all().length;
    showIf(p.keptCount, !!kept);
    if (kept) put(p.keptCount, String(kept));
    p.sound.sync();
    p.sound.classList.toggle('hidden', !document.querySelector('.draw .sound'));
    p.download.classList.toggle('hidden', !document.querySelector('.draw button.download'));
  }

  // Done in Gartic's words and with its icon, taken from its own button while it says Done
  function gartics() {
    const done = ps.topBar.parts().done, theirs = ps.gartic.doneButton();
    if (!done || !theirs || done.dataset.state !== 'done') return;
    const label = (theirs.textContent || '').trim();
    const span = done.querySelector('span');
    if (label && span && span.textContent !== label) span.textContent = label;
    const svg = theirs.querySelector('svg');
    if (svg && !done.querySelector('.gk-their-icon')) {
      const mine = done.querySelector('svg.icon');
      const copy = svg.cloneNode(true);
      copy.classList.add('gk-their-icon');
      if (mine) mine.replaceWith(copy);
    }
  }

  // ----- a theme's colours on Gartic's shapes -----

  const rgb = (h) => [1, 3, 5].map((i) => parseInt(String(h).slice(i, i + 2), 16) || 0);
  const mix = (a, b, f) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * f).toString(16).padStart(2, '0')).join(''); };
  const alpha = (h, pct) => String(h).slice(0, 7) + Math.round(Math.max(0, Math.min(100, pct)) * 2.55).toString(16).padStart(2, '0');

  // Garticverse's skin (Settings › Extensions): its CSS lands on Gartic's own boxes, still there under
  // ours, so it's read off them. null: no skin to follow
  let skinKey = '', skinAt = 0;
  function skin() {
    const st = document.getElementById('gp-skin');
    if (!s.get('extGarticverseSkin') || !ps.others.here('garticverse') || !st || !st.textContent.trim() || !ps.gartic.book()) return null;
    const cs = (sel, pseudo) => { const e = document.querySelector(sel); return e ? getComputedStyle(e, pseudo) : null; };
    const box = cs('.draw .tools > div'), tool = cs('.draw .tools .tool'), glyph = cs('.draw .tools .tool', '::after');
    const book = cs('.draw .book'), head = cs('.draw .book .header'), title = cs('.draw .book .header h4'), body = getComputedStyle(document.body);
    return {
      box: box && box.backgroundColor, edge: box && box.borderTopColor, tool: tool && tool.borderTopColor, glyph: glyph && glyph.color,
      book: book && book.backgroundColor, head: head && head.backgroundColor, prompt: title && title.color,
      deskImage: body.backgroundImage, deskColour: body.backgroundColor,
    };
  }

  // the built-in themes keep Gartic's own colours; one of yours paints its boxes, notebook and desk;
  // else Garticverse's skin, if there is one
  function colours() {
    // the moderator's page has no drawing screen (src/start.js): there only the windows take them
    const box = root || document.createElement('div');
    const t = ps.themes.resolve(s.get('theme'));
    const st = box.style;
    const VARS = ['--gk-desk', '--gk-box', '--gk-edge', '--gk-ring', '--gk-glyph', '--gk-text', '--gk-book', '--gk-head', '--gk-head-edge', '--gk-prompt', '--gk-stroke', '--gk-tool-edge'];
    for (const v of VARS) st.removeProperty(v);
    box.classList.toggle('themed', !!t.theme);
    const f = ps.ui.frame();
    if (f) f.classList.toggle('gk-themed', !!t.theme);
    if (f) f.style.removeProperty('--gk-inside');
    // the windows and lists by the tools: Gartic's bordeaux unless a theme or a skin says otherwise
    const POP = ['panel', 'bar', 'field', 'line', 'soft', 'hover', 'on', 'text', 'muted', 'faint', 'strong', 'on-strong', 'track', 'fill', 'edge', 'ring', 'thumb', 'ink'];
    if (f) for (const k of POP) f.style.removeProperty('--gkp-' + k);
    // Settings and the other windows: Gartic's purple unless a theme of yours says otherwise
    if (f) for (const k of [...f.style]) if (k.startsWith('--gkw-')) f.style.removeProperty(k);
    const popColours = (vals) => { if (f) for (const [k, v] of Object.entries(vals)) if (v && v !== 'rgba(0, 0, 0, 0)') f.style.setProperty('--gkp-' + k, v); };
    const sk = t.theme ? null : skin();
    skinKey = JSON.stringify(sk);
    box.classList.toggle('skinned', !!sk);
    if (f) f.classList.toggle('gk-skinned', !!sk);
    if (sk) {
      const put = (k, v) => { if (v && v !== 'rgba(0, 0, 0, 0)') st.setProperty(k, v); };
      put('--gk-box', sk.box); put('--gk-edge', sk.edge); put('--gk-tool-edge', sk.tool); put('--gk-glyph', sk.glyph);
      put('--gk-book', sk.book); put('--gk-head', sk.head); put('--gk-prompt', sk.prompt);
      put('--gk-ring', sk.box);
      // the notebook's edges from its own colours
      const hex = (c) => { const m = /(\d+),\s*(\d+),\s*(\d+)/.exec(c || ''); return m ? '#' + m.slice(1).map((n) => (+n).toString(16).padStart(2, '0')).join('') : null; };
      if (hex(sk.head)) put('--gk-head-edge', mix(hex(sk.head), '#ffffff', 0.15));
      if (hex(sk.book)) put('--gk-stroke', mix(hex(sk.book), '#000000', 0.6));
      if (f) {
        const img = sk.deskImage && sk.deskImage !== 'none' ? (/gradient/.test(sk.deskImage) ? 'url(' + ps.modPage.texture + '), ' + sk.deskImage : sk.deskImage) : 'none';
        f.style.setProperty('--gk-skin-image', img);
        f.style.setProperty('--gk-skin-colour', sk.deskColour);
        if (sk.book) f.style.setProperty('--gk-inside', sk.book);
      }
      popColours({ panel: sk.book, bar: sk.head, field: 'rgba(0, 0, 0, .25)', line: sk.edge, soft: sk.edge, hover: 'rgba(255, 255, 255, .1)',
        faint: sk.glyph, muted: '#ffffff', fill: sk.glyph, track: 'rgba(255, 255, 255, .2)', 'on-strong': sk.book, edge: sk.edge, ring: sk.box, thumb: sk.glyph });
      return;
    }
    if (!t.theme) return;
    const c = { ...t.vars, ...(t.theme.c || {}) };
    const T = { mix, alpha };
    st.setProperty('--gk-desk', c.desk);
    st.setProperty('--gk-box', T.alpha(c.panel, 60));
    st.setProperty('--gk-edge', T.mix(c.panel, c.text, 0.4));
    st.setProperty('--gk-ring', T.alpha(T.mix(c.panel, '#000000', 0.35), 60));
    st.setProperty('--gk-glyph', T.alpha(c.text, 60));
    st.setProperty('--gk-text', c.text);
    st.setProperty('--gk-book', T.mix(c.bar, '#000000', 0.3));
    st.setProperty('--gk-head', c.bar);
    st.setProperty('--gk-head-edge', T.mix(c.bar, '#ffffff', 0.15));
    st.setProperty('--gk-prompt', c.strong);
    st.setProperty('--gk-stroke', T.mix(c.bar, '#000000', 0.6));
    popColours({ panel: c.panel, bar: c.bar, field: c.field, line: c.line, soft: c.soft, hover: c.hover, on: c.on, text: c.text, muted: c.muted,
      faint: c.faint, strong: c.strong, 'on-strong': c['on-strong'], track: c.track, fill: c.fill,
      edge: T.mix(c.panel, c.text, 0.4), ring: T.alpha(T.mix(c.panel, '#000000', 0.35), 80), thumb: c.faint, ink: T.mix(c.desk, '#000000', 0.25) });
    const W = {
      top: T.mix(c.panel, '#ffffff', 0.08), bottom: T.mix(c.panel, '#000000', 0.15), line: T.mix(c.panel, c.text, 0.35),
      well: T.alpha(T.mix(c.panel, '#000000', 0.45), 40), field: T.alpha(T.mix(c.panel, '#000000', 0.45), 45),
      ink: c.text, 'ink-soft': T.mix(c.text, c.panel, 0.1), 'ink-hi': c.text, 'lit-edge': c.text, 'on-ink': c.panel, option: c.text,
      title: c.strong, 'title-edge': T.mix(c.panel, '#000000', 0.6), chip: T.alpha(c.text, 20),
      halo: T.alpha(T.mix(c.panel, '#000000', 0.6), 30), hover: T.alpha(c.text, 25), 'hover-soft': T.alpha(c.text, 14), 'hover-soft2': T.alpha(c.text, 12),
      'main-top': c.strong, 'main-bottom': T.mix(c.strong, '#000000', 0.08), 'main-ink': c['on-strong'], 'main-edge': T.mix(c.strong, '#000000', 0.35),
      'main-hover-top': T.mix(c.strong, '#ffffff', 0.12), 'main-hover-bottom': c.strong,
      panel: c.panel, soft: T.alpha(c.text, 35), on: T.alpha(c.text, 22), text: c.text, muted: c.muted, faint: c.faint, 'on-strong': c['on-strong'],
      // the menus' arrow, in the text's colour
      arrow: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 14 10\'%3E%3Cpath d=\'M1 1l6 7 6-7\' fill=\'none\' stroke=\'%23'
        + String(c.text).slice(1, 7) + '\' stroke-width=\'2.6\' stroke-linecap=\'round\' stroke-linejoin=\'round\'/%3E%3C/svg%3E")',
    };
    if (f) for (const [k, v] of Object.entries(W)) if (v) f.style.setProperty('--gkw-' + k, v);
    if (f) {
      // darker at the top right, as Gartic's
      f.style.setProperty('--gk-desk-colour', c.desk);
      f.style.setProperty('--gk-desk-dark', T.mix(c.desk, '#000000', 0.3));
      f.style.setProperty('--gk-inside', T.mix(c.bar, '#000000', 0.3));
    }
  }

  ps.on('mod-start', () => { lookClass(); colours(); });
  ps.on('gartic-changed', () => { update(); if (pop && pop.kind === 'tool') fillPop(); });
  ps.on('pen', update);
  ps.on('zoom', update);
  ps.on('rotate', update);
  ps.on('layers', update);
  ps.on('perspective', update);
  ps.on('light', update);
  ps.on('flipnote', update);
  ps.on('kept', update);
  ps.on('ready', update);
  // a key's letter in the corner of each tool, as in Settings › Tools and keys
  function keyBadges() {
    if (!root) return;
    for (const b of root.querySelectorAll('.gk-tool[data-id]')) {
      const old = b.querySelector('.gk-key');
      if (old) old.remove();
      const n = badge(b.dataset.id);
      if (n) b.append(n);
      const label = b.getAttribute('aria-label');
      b.title = named(b.dataset.id, label);
    }
  }

  ps.on('settings', (k2) => {
    if (['theme', 'customThemes', 'extGarticverseSkin', '*'].includes(k2)) colours();
    if (['toolKeysShown', 'keys', '*'].includes(k2)) keyBadges();
    if (['gkSwatches', '*'].includes(k2)) fitSwatches();
    if (pop && pop.kind === 'more' && ['toolsHidden', 'perfectShapes', '*'].includes(k2)) fillPop();
    update();
  });

  ps.garticScreen = { build, arrange, place, show, update, inside, on, close: closePop, popOpen: () => (pop ? pop.kind : null) };
})();
