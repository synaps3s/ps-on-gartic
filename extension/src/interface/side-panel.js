// Colour (picker, Gartic's palette, recent), brushes and layers.

(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;
  const FALLBACK = ['#000000', '#666666', '#0050CD', '#FFFFFF', '#AAAAAA', '#26C9FF', '#017420', '#990000', '#964112', '#11B03C',
    '#FF0013', '#FF7829', '#B0701C', '#99004E', '#CB5A57', '#FFC126', '#FF008F', '#FEAFA8', '#5A0089', '#7B1DFC'];

  let panel = null;
  const p = {};
  let paletteKey = '', recentKey = '', marksKey = '';
  let hsv = { h: 0, s: 0, v: 0 };
  let dragging = null;

  let previewKey = '';
  let moving = null;   // layer being dragged: { id, row, y0, rows, mids, slot }
  let renaming = false;
  let shownLayer = null;

  function pickBrush(id) {
    ps.settings.set('brush', id);
    if (ps.settings.get('layer') === 'sketch') ps.settings.set('layer', 'drawing');
    if (ps.gartic.selectedTool() !== 'pen') ps.controls.tool('pen');
  }

  const swatch = (c) => el('button', { class: 'swatch', style: { background: c }, 'aria-label': c, title: c, 'data-colour': c, onclick: () => ps.controls.setColour(c) });

  // ----- colour maths -----

  function toHsv(hex) {
    const n = parseInt(hex.slice(1), 16);
    const r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
    let h = 0;
    if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return { h: (h * 60 + 360) % 360, s: max ? d / max : 0, v: max };
  }

  function toHex({ h, s, v }) {
    const f = (n) => {
      const k = (n + h / 60) % 6;
      return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))));
    };
    return '#' + [f(5), f(3), f(1)].map((x) => x.toString(16).padStart(2, '0')).join('').toUpperCase();
  }

  function showPicker() {
    p.sv.style.setProperty('--hue', hsv.h);
    p.sv.style.setProperty('--sx', hsv.s);
    p.sv.style.setProperty('--vy', 1 - hsv.v);
    p.hue.style.setProperty('--hx', hsv.h / 360);
  }

  // Gartic gets the colour on release only, so it isn't flooded with colours
  function drag(part) {
    const read = (e) => {
      const r = (part === 'sv' ? p.sv : p.hue).getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      const y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
      if (part === 'sv') { hsv.s = x; hsv.v = 1 - y; } else hsv.h = x * 359.9;
      showPicker();
      const hex = toHex(hsv);
      p.chip.style.background = hex;
      p.hex.textContent = hex;
    };
    return {
      onpointerdown: (e) => { e.currentTarget.setPointerCapture(e.pointerId); dragging = part; read(e); },
      onpointermove: (e) => { if (dragging === part) read(e); },
      onpointerup: (e) => { if (dragging !== part) return; read(e); dragging = null; ps.controls.setColour(toHex(hsv)); },
    };
  }

  function build() {
    paletteKey = recentKey = marksKey = '';
    p.custom = el('input', { type: 'color', 'aria-label': ps.t('colour.custom'), onchange: (e) => ps.controls.setColour(e.target.value) });
    p.chip = el('span', { class: 'chip' });
    p.hex = el('span', { class: 'hex' });
    p.sv = el('div', { class: 'sv', role: 'slider', 'aria-label': ps.t('colour.shade'), ...drag('sv') });
    p.hue = el('div', { class: 'hue', role: 'slider', 'aria-label': ps.t('colour.hue'), ...drag('hue') });
    p.palette = el('div', { class: 'swatches' });
    p.palName = el('b');
    p.palCount = el('small');
    p.palPick = el('button', { class: 'pick pal-pick', 'aria-haspopup': 'listbox', 'aria-label': ps.t('palette.title'), onclick: (e) => { e.stopPropagation(); paletteList(); } },
      icon('palette'), p.palName, p.palCount, icon('more'));
    p.credit = el('div', { class: 'pal-credit' });
    // the colours of the drawing you go on from (Gartic's, over its palette)
    p.marksName = el('div', { class: 'small-name hidden' }, ps.t('colour.marks'));
    p.marks = el('div', { class: 'swatches marks hidden' });
    p.recentName = el('div', { class: 'small-name' }, ps.t('colour.recent'));
    p.recent = el('div', { class: 'swatches recent' });
    p.fold = el('button', { class: 'btn small', 'aria-label': ps.t('panel.hide'), title: ps.t('panel.hide'), onclick: () => ps.settings.set('panelsOpen', false) });

    previewKey = '';
    p.brushName = el('span', { class: 'aside' });
    p.mine = el('div', { class: 'brush-group mine' });
    p.brushes = el('div', { class: 'brush-list' }, ps.brushes.groups.map((g) => el('div', { class: 'brush-group' },
      el('h3', null, ps.t('brush.group.' + g.id)), ...g.brushes.map(brushRow))), p.mine);
    mineKey = null;
    drawMine();
    p.replay = el('div', { class: 'replay' });

    p.addLayer = el('button', { class: 'btn small', title: ps.t('layer.add'), 'aria-label': ps.t('layer.add'), onclick: () => ps.layers.add() }, icon('plus'));
    p.layers = el('div', { class: 'layers' });

    panel = el('aside', { class: 'side', 'aria-label': ps.t('panel.title') },
      p.colourSection = el('section', { 'aria-label': ps.t('colour.title') },
        el('h2', null, ps.t('colour.title'), el('span', { class: 'aside' }, p.chip, p.hex), p.fold),
        p.sv, p.hue, p.custom,
        el('div', { class: 'pal-head' }, el('span', { class: 'small-name' }, ps.t('palette.label')), p.palPick), p.palette, p.credit, p.marksName, p.marks, p.recentName, p.recent),
      p.animSection = ps.animationPanel.build(),
      p.brushSection = el('section', { class: 'grow brushes-section', 'aria-label': ps.t('brush.title') },
        el('h2', null, ps.t('brush.title'), p.brushName),
        p.brushes, p.replay),
      p.layerSection = el('section', { class: 'grow layers-section', 'aria-label': ps.t('layer.title') },
        el('h2', { title: ps.t('layer.note') }, ps.t('layer.title'), el('span', { class: 'aside' }), p.addLayer),
        p.layers),
      p.flipSection = ps.flipnotePanel.build());
    p.layerSection.classList.toggle('hidden', ps.flipnote.on());
    drawLayers();
    update();
    return panel;
  }

  // the palettes, each with its strip of colours; the last line opens the Palettes window
  function paletteList(at = p.palPick) {
    const P = ps.palettes;
    const row = (pal) => [pal.id, P.nameOf(pal), ps.t('palette.colours', { n: pal.c.length }) + (pal.by ? ', ' + pal.by : ''), ps.paletteWindow.strip(pal.c)];
    const choices = [row(P.current(FALLBACK).id === 'gartic' ? P.current(FALLBACK) : P.byId('gartic', FALLBACK)),
      [null, ps.t('palette.group.yours')], ...P.own().map(row), ['__window', ps.t('palette.manage')],
      ...(P.artist().length ? [[null, ps.t('palette.group.artist')], ...P.artist().map(row)] : []),
      ...P.READY.flatMap((g) => [[null, ps.t('palette.group.' + g.group)], ...g.list.map(row)])];
    ps.ui.showList(at, { label: ps.t('palette.title'), choices, get: () => ps.settings.get('palette'), side: at === p.palPick ? undefined : 'right',
      set: (v) => { if (v === '__window') ps.paletteWindow.open(ps.palettes.isOwn(ps.settings.get('palette')) ? ps.settings.get('palette') : null); else ps.settings.set('palette', v); } });
  }

  // ----- brushes -----

  function brushRow(id) {
    const mine = id.startsWith('my:');
    return el('button', { class: 'brush', 'data-brush': id, title: mine ? ps.t('mine.note') : ps.t('brush.' + id + '.note'), onclick: () => pickBrush(id) },
      el('span', { class: 'name' }, ps.brushes.nameOf(id)), el('canvas', { class: 'stroke', 'aria-hidden': 'true' }));
  }

  // yours, last: each with its button to change it, and a new one while there's room
  let mineKey = null;
  function drawMine() {
    const M = ps.myBrushes, list = M.own();
    const key = JSON.stringify(list);
    if (key === mineKey) return;
    mineKey = key;
    p.mine.replaceChildren(el('h3', null, ps.t('brush.group.mine')),
      ...list.map((b) => el('div', { class: 'brush-mine' }, brushRow(b.id),
        el('button', { class: 'btn small brush-edit', title: ps.t('mine.edit'), 'aria-label': ps.t('mine.edit') + ': ' + b.name, onclick: () => ps.brushWindow.open(b.id) }, icon('settings')))),
      list.length < M.MAX ? el('button', { class: 'brush-new', onclick: () => ps.brushWindow.open(null) }, icon('plus'), el('span', null, ps.t('mine.new'))) : null);
    previewKey = '';
  }

  // as they come out in Gartic, in the text colour; again when the width, the theme or the ASCII
  // characters change
  function drawPreviews() {
    const first = p.brushes.querySelector('.stroke');
    const w = first ? first.clientWidth : 0;
    if (!w) return;
    const colour = getComputedStyle(panel).color, dpr = window.devicePixelRatio || 1;
    const key = [colour, w, dpr, ps.settings.get('asciiStyle'), ps.settings.get('asciiChars')].join('|');
    if (key === previewKey) return;
    previewKey = key;
    for (const c of p.brushes.querySelectorAll('.stroke')) {
      c.width = Math.round(c.clientWidth * dpr);
      c.height = Math.round(c.clientHeight * dpr);
      ps.brushes.preview(c.parentNode.dataset.brush, c, colour);
    }
  }

  // ----- layers: the Sketch on top (or at the bottom, when it's under the drawing), and the waiting
  // layers with Drawing among them -----

  function drawLayers() {
    if (!p.layers || moving || renaming) return;
    const at = ps.settings.get('layer');
    const focused = p.layers.querySelector('.layer[data-layer]:focus');
    const sketchEye = el('button', { class: 'eye', title: ps.t('layer.showHide'), 'aria-label': ps.t('layer.showHide'),
      onclick: (e) => { e.stopPropagation(); ps.settings.set('sketchShown', !ps.settings.get('sketchShown')); } }, icon(ps.settings.get('sketchShown') ? 'eye' : 'eyeOff'));
    const under = !!ps.settings.get('sketchUnder');
    const sketch = el('div', { class: 'layer' + (at === 'sketch' ? ' on' : ''), role: 'button', tabindex: '0', onclick: () => ps.settings.set('layer', 'sketch') },
      sketchEye,
      el('div', { class: 'name' }, el('b', null, ps.t('layer.sketch')), el('small', null, ps.t(under ? 'layer.sketch.under' : 'layer.sketch.note'))),
      el('button', { class: 'btn small', title: ps.t(under ? 'layer.sketch.toOver' : 'layer.sketch.toUnder'), 'aria-label': ps.t(under ? 'layer.sketch.toOver' : 'layer.sketch.toUnder'), 'aria-pressed': String(under),
        onclick: (e) => { e.stopPropagation(); ps.settings.set('sketchUnder', !under); } }, icon(under ? 'sketchUnder' : 'sketchOver')),
      el('button', { class: 'btn small', title: ps.t('layer.clear'), 'aria-label': ps.t('layer.clear'), onclick: (e) => { e.stopPropagation(); ps.brushes.clearSketch(); } }, icon('trash')));
    const rows = ps.layers.stack().slice().reverse().map((l) => (l.id === 'drawing' ? drawingRow(at === 'drawing') : l.id === ps.layers.LIGHT ? lightRow(l) : waitingRow(l, at === l.id)));
    // what's already sent can't go over a waiting layer
    const sent = ps.layers.sentUnder() ? [el('div', { class: 'layer sent-under' }, el('span', { class: 'eye still' }, icon('picture')),
      el('div', { class: 'name' }, el('small', null, ps.t('layer.sentUnder'))))] : [];
    const top = p.layers.scrollTop;
    p.layers.replaceChildren(...(under ? [...rows, ...sent, sketch] : [sketch, ...rows, ...sent]));
    p.layers.scrollTop = top;
    if (focused) { const row = p.layers.querySelector('.layer[data-layer="' + focused.dataset.layer + '"]'); if (row) row.focus(); }
    // the picked layer in view, scrolling the list only (a new one may be out of sight)
    const row = p.layers.querySelector('.layer.on');
    if (row && at !== shownLayer) {
      const r = row.offsetTop, list = p.layers;
      if (r < list.scrollTop) list.scrollTop = r;
      else if (r + row.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = r + row.offsetHeight - list.clientHeight;
    }
    shownLayer = at;
  }

  // Alt + up or down arrow moves the row
  const arrows = (id) => (e) => {
    if (!e.altKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
    e.preventDefault();
    const i = ps.layers.stack().findIndex((x) => x.id === id);
    ps.layers.move(id, i + (e.key === 'ArrowUp' ? 1 : -1));
  };

  // Drawing: sent as you draw, or held while a layer under it waits
  function drawingRow(on) {
    const L = ps.layers, n = L.pieces('drawing');
    const info = L.sentFirst() ? ps.t('layer.drawing.sentFirst') : n ? ps.t(n === 1 ? 'layer.waiting.one' : 'layer.waiting.count', { n, s: L.seconds('drawing') })
      : L.sending('drawing') ? ps.t('layer.sending') : L.holds() ? ps.t('layer.drawing.waits') : ps.t('layer.drawing.note');
    return el('div', { class: 'layer' + (on ? ' on' : ''), role: 'button', tabindex: '0', 'data-layer': 'drawing',
      onclick: () => ps.settings.set('layer', 'drawing'), onkeydown: arrows('drawing') },
      el('span', { class: 'eye still' }, icon('eye')),
      el('div', { class: 'name' }, el('b', null, ps.t('layer.drawing')), el('small', null, info)),
      el('button', { class: 'btn small', title: ps.t('layer.send'), 'aria-label': ps.t('layer.send'), disabled: !n,
        onclick: (e) => { e.stopPropagation(); L.sendAsked('drawing'); } }, icon('merge')),
      // where the others have Delete: the grips stay in line
      el('span', { class: 'btn small', 'aria-hidden': 'true', style: { visibility: 'hidden' } }, icon('trash')),
      el('span', { class: 'grip', title: ps.t('layer.move'), onpointerdown: (e) => dragStart(e, 'drawing') }, icon('grip')));
  }

  function waitingRow(l, on) {
    const n = ps.layers.pieces(l.id);
    const info = !l.shown ? ps.t('layer.hidden') : n ? ps.t(n === 1 ? 'layer.waiting.one' : 'layer.waiting.count', { n, s: ps.layers.seconds(l.id) })
      : ps.layers.sending() ? ps.t('layer.sending') : ps.t('layer.waiting');
    const name = el('b', null, l.name);
    const row = el('div', {
      class: 'layer waiting' + (on ? ' on' : '') + (l.shown ? '' : ' hidden-layer'), role: 'button', tabindex: '0', 'data-layer': l.id,
      onclick: () => ps.settings.set('layer', l.id),
      onkeydown: arrows(l.id),
    },
      el('button', { class: 'eye', title: ps.t('layer.showHide'), 'aria-label': ps.t('layer.showHide'), onclick: (e) => { e.stopPropagation(); ps.layers.toggle(l.id); } }, icon(l.shown ? 'eye' : 'eyeOff')),
      el('div', { class: 'name', title: ps.t('layer.rename'), ondblclick: (e) => { e.stopPropagation(); rename(l, name); } }, name, el('small', null, info)),
      el('button', { class: 'btn small', title: ps.t('layer.send'), 'aria-label': ps.t('layer.send'), disabled: !n || !l.shown,
        onclick: (e) => { e.stopPropagation(); ps.layers.sendAsked(l.id); } }, icon('merge')),
      el('button', { class: 'btn small', title: ps.t('layer.delete'), 'aria-label': ps.t('layer.delete'), onclick: (e) => { e.stopPropagation(); ps.layers.remove(l.id); } }, icon('trash')),
      el('span', { class: 'grip', title: ps.t('layer.move'), onpointerdown: (e) => dragStart(e, l.id) }, icon('grip')));
    return row;
  }

  // the Light: worked out, not drawn on; a click picks its tool. On top, no grip
  function lightRow(l) {
    const L = ps.layers, n = L.pieces(l.id);
    const info = !l.shown ? ps.t('layer.hidden') : n ? ps.t(n === 1 ? 'layer.waiting.one' : 'layer.waiting.count', { n, s: L.seconds(l.id) })
      : L.sending(l.id) ? ps.t('layer.sending') : ps.t('light.layer.note');
    return el('div', {
      class: 'layer waiting light-layer' + (ps.pen.mode() === 'light' ? ' on' : '') + (l.shown ? '' : ' hidden-layer'), role: 'button', tabindex: '0', 'data-layer': l.id,
      onclick: () => { if (ps.pen.mode() !== 'light' && ps.toolsPanel && ps.toolsPanel.run) ps.toolsPanel.run('light'); },
    },
      el('button', { class: 'eye', title: ps.t('layer.showHide'), 'aria-label': ps.t('layer.showHide'), onclick: (e) => { e.stopPropagation(); L.toggle(l.id); } }, icon(l.shown ? 'eye' : 'eyeOff')),
      el('div', { class: 'name' }, el('b', null, icon('light'), ps.t('light.layer')), el('small', null, info)),
      el('button', { class: 'btn small', title: ps.t('layer.send'), 'aria-label': ps.t('layer.send'), disabled: !n || !l.shown,
        onclick: (e) => { e.stopPropagation(); L.sendAsked(l.id); } }, icon('merge')),
      el('button', { class: 'btn small', title: ps.t('layer.delete'), 'aria-label': ps.t('layer.delete'), onclick: (e) => { e.stopPropagation(); ps.light.remove(); } }, icon('trash')),
      el('span', { class: 'grip-gap', 'aria-hidden': 'true' }));
  }

  function rename(l, name) {
    renaming = true;
    const stop = (e) => e.stopPropagation();
    const input = el('input', { class: 'rename', type: 'text', value: l.name, maxlength: '40', onclick: stop, onpointerdown: stop, onkeyup: stop,
      onkeydown: (e) => {
        e.stopPropagation();
        if (e.key === 'Enter') input.blur();
        else if (e.key === 'Escape') { input.value = l.name; input.blur(); }
      },
      onblur: () => { renaming = false; ps.layers.rename(l.id, input.value); drawLayers(); } });
    name.replaceWith(input);
    input.focus();
    input.select();
  }

  // the row follows the pointer; dropped, it takes the place it's over
  function dragStart(e, id) {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const grip = e.currentTarget, row = grip.closest('.layer');
    const rows = [...p.layers.querySelectorAll('.layer[data-layer]')];
    moving = { id, row, y0: e.clientY, rows, mids: rows.map((r) => { const b = r.getBoundingClientRect(); return b.top + b.height / 2; }), slot: rows.indexOf(row) };
    row.classList.add('dragging');
    grip.setPointerCapture(e.pointerId);
    grip.onpointermove = (ev) => {
      const dy = ev.clientY - moving.y0;
      row.style.transform = 'translateY(' + dy + 'px)';
      const mid = moving.mids[moving.rows.indexOf(row)] + dy;
      moving.slot = moving.rows.filter((r, i) => r !== row && moving.mids[i] < mid).length;
      moving.rows.forEach((r) => r.classList.remove('drop-above', 'drop-below'));
      const others = moving.rows.filter((r) => r !== row);
      if (others[moving.slot]) others[moving.slot].classList.add('drop-above');
      else if (others.length) others[others.length - 1].classList.add('drop-below');
    };
    grip.onpointerup = grip.onpointercancel = () => {
      grip.onpointermove = grip.onpointerup = grip.onpointercancel = null;
      const d = moving;
      moving = null;
      // rows are top first, the list bottom first
      ps.layers.move(d.id, d.rows.length - 1 - d.slot);
      drawLayers();
    };
  }

  function update() {
    if (!panel) return;
    const side = ps.sides().side;
    panel.classList.toggle('at-left', side === 'left');
    panel.classList.toggle('at-right', side === 'right');
    panel.style.width = ps.settings.get('panelsWidth') + 'px';
    p.fold.replaceChildren(icon(side === 'right' ? 'unfold' : 'fold'));

    const colour = ps.controls.colour();
    if (!dragging) {
      p.chip.style.background = colour;
      p.hex.textContent = colour;
      // greys have no hue: keep the strip where it was
      const next = toHsv(colour);
      hsv = { h: next.s ? next.h : hsv.h, s: next.s, v: next.v };
      showPicker();
    }
    p.custom.value = colour.toLowerCase();

    const pal = ps.palettes.current(FALLBACK);
    const list = pal.c;
    p.palName.textContent = ps.palettes.nameOf(pal);
    p.palCount.textContent = String(list.length);
    p.credit.textContent = pal.by ? ps.t('palette.creditBy', { name: ps.palettes.nameOf(pal), by: pal.by }) : '';
    if (list.join() !== paletteKey) { paletteKey = list.join(); p.palette.replaceChildren(...list.map(swatch)); }
    const recent = ps.settings.get('recentColours');
    if (recent.join() !== recentKey) { recentKey = recent.join(); p.recent.replaceChildren(...recent.map(swatch)); }
    const marks = ps.gartic.marks();
    if (marks.join() !== marksKey) { marksKey = marks.join(); p.marks.replaceChildren(...marks.map(swatch)); }
    p.marksName.classList.toggle('hidden', !marks.length);
    p.marks.classList.toggle('hidden', !marks.length);
    p.recentName.classList.toggle('hidden', !recent.length);
    p.recent.classList.toggle('hidden', !recent.length);
    for (const b of panel.querySelectorAll('.swatch')) b.classList.toggle('on', b.dataset.colour === colour);

    const brush = ps.settings.get('brush');
    drawMine();
    for (const b of p.brushes.querySelectorAll('.brush')) { const on = b.dataset.brush === brush; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
    p.brushName.textContent = ps.brushes.nameOf(brush);
    p.brushes.classList.toggle('idle', ps.gartic.selectedTool() !== 'pen');
    p.replay.textContent = ps.brushes.isLine(brush) && ps.brushes.effectOf(brush) !== 'pixel' ? ps.t('brush.replay.line') : ps.t('brush.replay.fill');
    drawPreviews();
  }

  ps.on('gartic-changed', update);
  ps.on('settings', (k) => {
    if (['recentColours', 'layout', 'compact', 'panelsWidth', 'brush', 'theme', 'size', 'palette', 'customPalettes', 'customBrushes', 'asciiStyle', 'asciiChars', '*'].includes(k)) update();
    if (['layer', 'layers', 'drawingAt', 'sketchShown', 'sketchUnder', '*'].includes(k)) drawLayers();
  });
  ps.on('layers', drawLayers);
  ps.on('flipnote', () => { if (p.layerSection) p.layerSection.classList.toggle('hidden', ps.flipnote.on()); });
  // the Light's row is lit while its tool is on; 'pen' comes with every change in the page
  let lighting = false;
  ps.on('pen', () => { const now = ps.pen.mode() === 'light'; if (now !== lighting) { lighting = now; if (ps.layers.light()) drawLayers(); } });

  ps.sidePanel = {
    build, update,
    pickAny: () => p.custom && p.custom.click(),
    paletteList,
    FALLBACK,
    sections: () => ({ colour: p.colourSection, animation: p.animSection, brushes: p.brushSection, layers: p.layerSection, flipnote: p.flipSection }),
    width: () => (panel ? panel.offsetWidth : 0),
  };
})();
