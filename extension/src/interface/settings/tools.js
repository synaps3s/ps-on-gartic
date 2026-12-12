// Settings › Tools and keys: the order of the tools panel (drag, or Alt + arrows), which tools
// it shows, one or two columns, and the key of each tool (core/keys.js).

(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;
  const s = ps.settings;

  let waiting = null; // the tool whose new key we're waiting for

  function save(order) {
    s.set('toolsOrder', JSON.stringify(order) === JSON.stringify(ps.toolsPanel.DEFAULT_ORDER) ? null : order);
  }

  function move(from, to, refresh) {
    const order = ps.toolsPanel.order();
    if (to < 0 || to >= order.length || to === from) { refresh(); return; }
    const [item] = order.splice(from, 1);
    order.splice(to, 0, item);
    save(order);
    refresh();
  }

  function keyButton(id, refresh) {
    const key = ps.keys.of(id);
    const on = waiting === id;
    return el('button', {
      class: 'keycap' + (on ? ' wait' : '') + (key || on ? '' : ' none'),
      title: ps.t('keys.change'), 'aria-label': ps.t('keys.change') + ': ' + ps.toolsPanel.label(id),
      onclick: () => {
        if (on) { waiting = null; ps.keys.capture(null); refresh(); return; }
        waiting = id;
        ps.keys.capture((k) => { waiting = null; if (k !== null) ps.keys.set(id, k); refresh(); });
        refresh();
      },
    }, on ? ps.t('keys.press') : key || ps.t('keys.none'));
  }

  // the row follows the pointer; dropped, it takes the place it's over
  function dragStart(e, from, refresh) {
    if (e.button !== 0) return;
    e.preventDefault();
    const grip = e.currentTarget, row = grip.closest('.trow');
    const rows = [...row.parentNode.children];
    const mids = rows.map((r) => { const b = r.getBoundingClientRect(); return b.top + b.height / 2; });
    const y0 = e.clientY;
    let slot = from;
    row.classList.add('dragging');
    grip.setPointerCapture(e.pointerId);
    grip.onpointermove = (ev) => {
      const dy = ev.clientY - y0;
      row.style.transform = 'translateY(' + dy + 'px)';
      const others = rows.filter((r) => r !== row);
      slot = rows.filter((r, i) => r !== row && mids[i] < mids[from] + dy).length;
      others.forEach((r) => r.classList.remove('drop-above', 'drop-below'));
      if (others[slot]) others[slot].classList.add('drop-above');
      else if (others.length) others[others.length - 1].classList.add('drop-below');
    };
    grip.onpointerup = grip.onpointercancel = () => {
      grip.onpointermove = grip.onpointerup = grip.onpointercancel = null;
      move(from, slot, refresh);
    };
  }

  function list(refresh) {
    const hidden = s.get('toolsHidden') || [];
    const order = ps.toolsPanel.order();
    return el('div', { class: 'tool-list' }, order.map((id, i) => {
      const grip = el('span', { class: 'grip', title: ps.t('settings.tools.drag'), onpointerdown: (e) => dragStart(e, i, refresh) }, icon('grip'));
      const keys = (e) => {
        if (!e.altKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
        e.preventDefault();
        move(i, i + (e.key === 'ArrowUp' ? -1 : 1), refresh);
      };
      if (id === '~') {
        return el('div', { class: 'trow gap', tabindex: '0', onkeydown: keys }, grip,
          el('div', { class: 'name' }, el('b', null, ps.t('settings.tools.bottom')), el('small', null, ps.t('settings.tools.bottom.note'))));
      }
      if (id === '|') {
        return el('div', { class: 'trow sep', tabindex: '0', onkeydown: keys }, grip,
          el('div', { class: 'name' }, el('i', { class: 'sep-line' }), el('span', null, ps.t('settings.tools.divider'))),
          el('button', { class: 'btn small', title: ps.t('settings.tools.removeDivider'), 'aria-label': ps.t('settings.tools.removeDivider'),
            onclick: () => { const o = ps.toolsPanel.order(); o.splice(i, 1); save(o); } }, icon('trash')));
      }
      const off = hidden.includes(id);
      return el('div', { class: 'trow' + (off ? ' off' : ''), tabindex: '0', onkeydown: keys }, grip,
        el('span', { class: 'ticon' }, icon(id)),
        el('div', { class: 'name' }, el('b', null, ps.toolsPanel.label(id))),
        keyButton(id, refresh),
        el('button', { class: 'eye', title: ps.t('settings.tools.showHide'), 'aria-label': ps.t('settings.tools.showHide') + ': ' + ps.toolsPanel.label(id), 'aria-pressed': String(!off),
          onclick: () => s.set('toolsHidden', off ? hidden.filter((x) => x !== id) : [...hidden, id]) }, icon(off ? 'eyeOff' : 'eye')));
    }));
  }

  // keys that don't change: Gartic's and the pen's
  const FIXED = [
    ['1 – 9', 'keys.sizes'], [', .', 'keys.opacity'], ['Z', 'keys.undo'], ['Ctrl + Shift + Z', 'keys.redo'],
    ['+ − 0', 'keys.zoom'], ['keys.space', 'keys.pan'], ['Alt + P', 'keys.pressure'],
    ['Enter', 'keys.enter'], ['Esc', 'keys.esc'], ['U  C', 'keys.gartic'], ['Shift + [  ]', 'keys.turn'], ['Shift + 0', 'keys.straight'],
  ];
  const COLOUR_KEYS = [['X  Q', 'keys.swap'], ['Shift + 1 – 8', 'keys.recent'], ['[  ]', 'keys.palette']];

  ps.settingsWindow.add({
    id: 'tools', icon: 'keys', title: 'settings.tools',
    build: (f, refresh) => [
      f.head(ps.t('settings.tools'), ps.t('settings.tools.note')),
      f.group(ps.t('settings.tools.panel'),
        f.row(ps.t('settings.toolsColumns'), ps.t('settings.toolsColumns.note'), el('div', { class: 'choices' },
          f.choice('toolsColumns', 1, ps.t('settings.toolsColumns.one')), f.choice('toolsColumns', 2, ps.t('settings.toolsColumns.two')))),
        f.row(ps.t('settings.toolKeysShown'), ps.t('settings.toolKeysShown.note'), f.toggle('toolKeysShown', ps.t('settings.toolKeysShown')))),
      f.group(ps.t('settings.tools.order'),
        el('p', { class: 'group-note' }, ps.t('settings.tools.order.note')),
        list(refresh),
        el('div', { class: 'inline tool-actions' },
          el('button', { class: 'btn line', onclick: () => { const o = ps.toolsPanel.order(); o.splice(o.indexOf('~'), 0, '|'); save(o); } }, icon('plus'), ps.t('settings.tools.addDivider')),
          el('button', { class: 'btn line', onclick: () => { s.set('toolsOrder', null); s.set('toolsHidden', []); ps.keys.reset(); } }, ps.t('settings.tools.reset')))),
      f.group(ps.t('settings.tools.fixed'), ...FIXED.map(([key, text]) =>
        el('div', { class: 'row' }, el('div', null, el('b', null, ps.t(text))), el('kbd', { class: 'keycap still' }, key.startsWith('keys.') ? ps.t(key) : key)))),
      f.group(ps.t('settings.colourKeys.group'),
        f.row(ps.t('settings.colourKeys'), ps.t('settings.colourKeys.note'), f.toggle('colourKeys', ps.t('settings.colourKeys'))),
        ...COLOUR_KEYS.map(([key, text]) => el('div', { class: 'row' + (s.get('colourKeys') ? '' : ' off') }, el('div', null, el('b', null, ps.t(text))), el('kbd', { class: 'keycap still' }, key)))),
    ],
  });

  ps.on('settings-closed', () => { if (waiting) { waiting = null; ps.keys.capture(null); } });
})();
