(() => {
  const ps = window.PsOnGartic;
  const { el } = ps.ui;
  const s = ps.settings;

  function layoutCard(value) {
    const on = s.get('layout') === value;
    const compact = !!s.get('compact');
    const tools = el('i', { class: 'mini-tools' + (compact ? ' tight' : '') }), paper = el('i', { class: 'mini-paper' }), side = el('i', { class: compact ? 'mini-colours' : 'mini-side' });
    // Compact: "right" puts the tools on the right
    const flip = compact ? value !== 'right' : value === 'right';
    return el('button', { class: 'theme-card' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: () => s.set('layout', value) },
      el('div', { class: 'mini' }, ...(flip ? [tools, paper, side] : [side, paper, tools])),
      el('span', null, ps.t('settings.layout.' + (flip ? 'right' : 'left'))));
  }

  // Normal, or Compact: tools on one side in a tight grid, colours on the other, as in Gartic
  function modeCard(compact, label, noteText) {
    const on = !!s.get('compact') === compact;
    const right = s.get('layout') !== 'left';
    const tools = el('i', { class: 'mini-tools' + (compact ? ' tight' : '') }), paper = el('i', { class: 'mini-paper' });
    const side = el('i', { class: compact ? 'mini-colours' : 'mini-side' });
    const order = compact ? (right ? [side, paper, tools] : [tools, paper, side]) : (right ? [tools, paper, side] : [side, paper, tools]);
    return el('button', { class: 'theme-card' + (on ? ' on' : ''), 'aria-pressed': String(on),
      onclick: () => { if (on) return; s.set('compact', compact); s.set('panelsOpen', !compact); } },
      el('div', { class: 'mini' }, ...order),
      el('span', null, label, el('small', null, noteText)));
  }

  ps.settingsWindow.add({
    id: 'layout', icon: 'layout', title: 'settings.layout',
    build: (f) => {
      const width = el('span', { class: 'value' }, s.get('panelsWidth') + ' px');
      // the Gartic look has Gartic's layout (interface/gartic-look.js)
      const locked = ps.garticLook();
      const lock = (g) => { if (locked && g) { g.classList.add('gk-locked'); g.setAttribute('inert', ''); } return g; };
      return [
        f.head(ps.t('settings.layout'), ps.t('settings.layout.note')),
        locked ? el('div', { class: 'theme-rule gk-lock' }, ps.ui.icon('classic'), ps.t('gk.locked.layout')) : null,
        lock(f.group(ps.t('settings.layout.mode'), el('div', { class: 'cards' },
          modeCard(false, ps.t('settings.layout.normal'), ps.t('settings.layout.normal.note')),
          modeCard(true, ps.t('settings.layout.compact'), ps.t('settings.layout.compact.note'))))),
        lock(f.group(ps.t('settings.layout.sides'), el('div', { class: 'cards' },
          layoutCard('right'), layoutCard('left')))),
        lock(f.group(ps.t('settings.layout.panels'),
          f.row(ps.t('settings.toolsOpen'), ps.t('settings.toolsOpen.note'), f.toggle('toolsOpen', ps.t('settings.toolsOpen'))),
          f.row(ps.t('settings.panelsOpen'), ps.t('settings.panelsOpen.note'), f.toggle('panelsOpen', ps.t('settings.panelsOpen'))),
          f.row(ps.t('settings.panelsWidth'), ps.t('settings.panelsWidth.note'), el('div', { class: 'inline' },
            el('input', { type: 'range', min: '240', max: '520', value: String(s.get('panelsWidth')), 'aria-label': ps.t('settings.panelsWidth'),
              oninput: (e) => { width.textContent = e.target.value + ' px'; }, onchange: (e) => s.set('panelsWidth', +e.target.value) }),
            width)))),
        f.group(ps.t('settings.layout.start'),
          f.row(ps.t('settings.mode'), ps.t('settings.mode.note'),
            el('div', { class: 'choices' }, f.choice('mode', 'ps', ps.t('corner.ps')), f.choice('mode', 'classic', ps.t('corner.classic'))))),
      ];
    },
  });
})();
