// Settings › Look: theme, main colour, size of buttons and text.

(() => {
  const ps = window.PsOnGartic;
  const { el } = ps.ui;
  const s = ps.settings;
  const ACCENTS = ['#7c5cff', '#2f7df6', '#0ea5b7', '#0f9d75', '#65a30d', '#c99700', '#e8590c', '#d6336c', '#c026d3'];

  function themeCard(name) {
    const c = ps.styles.themes[name];
    const on = s.get('theme') === name;
    return el('button', { class: 'theme-card' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: () => s.set('theme', name) },
      el('div', { class: 'theme-look', style: { background: c.well } },
        el('i', { style: { background: c.panel, gridRow: '1 / 3' } }),
        el('i', { style: { background: c.panel, gridColumn: '2 / 4' } }),
        el('i', { style: { background: '#fff' } }),
        el('i', { style: { background: c.panel } })),
      el('span', null, ps.t('settings.theme.' + name)));
  }

  ps.settingsWindow.add({
    id: 'look', icon: 'look', title: 'settings.look',
    build: (f) => {
      const custom = el('input', { type: 'color', value: s.get('accent'), 'aria-label': ps.t('settings.accent.custom'), onchange: (e) => s.set('accent', e.target.value) });
      return [
        f.head(ps.t('settings.look'), ps.t('settings.look.note')),
        f.group(ps.t('settings.theme'), el('div', { class: 'cards' }, ['dark', 'light', 'gartic'].map(themeCard))),
        f.group(ps.t('settings.accent'),
          el('div', { class: 'accents' },
            ACCENTS.map((c) => el('button', { class: 'accent' + (s.get('accent') === c ? ' on' : ''), style: { background: c }, 'aria-label': c, title: c, onclick: () => s.set('accent', c) })),
            el('button', { class: 'accent pick' + (ACCENTS.includes(s.get('accent')) ? '' : ' on'), style: { background: ACCENTS.includes(s.get('accent')) ? 'conic-gradient(#f43f5e, #f59e0b, #84cc16, #06b6d4, #8b5cf6, #f43f5e)' : s.get('accent') }, title: ps.t('settings.accent.custom'), 'aria-label': ps.t('settings.accent.custom'), onclick: () => custom.click() }),
            custom)),
        f.group(ps.t('settings.size'),
          f.row(ps.t('settings.size'), ps.t('settings.size.note'),
            el('div', { class: 'choices' }, ['S', 'M', 'L', 'XL'].map((k) => f.choice('size', k, k)))),
          el('div', { class: 'size-sample', style: { fontSize: 15 * ps.styles.sizes[s.get('size')] + 'px' } }, ps.t('settings.size.sample'))),
      ];
    },
  });
})();
