// Settings: how it looks, where things go, and what it does for you.

(() => {
  const ps = window.PsOnGartic;
  const { el } = ps.ui;
  const s = ps.settings;

  const ACCENTS = ['#7c5cff', '#2f7df6', '#e8590c', '#0f9d75', '#d6336c', '#c99700'];
  const TRANSLATE_TO = [['it', 'Italiano'], ['en', 'English'], ['es', 'Español'], ['pt', 'Português'], ['fr', 'Français'], ['de', 'Deutsch'], ['ja', '日本語'], ['ko', '한국어'], ['zh', '中文'], ['ru', 'Русский']];

  const choice = (key, value, label, extra) => el('button', {
    class: 'choice' + (s.get(key) === value ? ' on' : '') + (extra ? ' ' + extra : ''),
    'aria-pressed': String(s.get(key) === value),
    onclick: () => s.set(key, value),
  }, label);

  const toggle = (key, title, note) => el('div', { class: 'row' },
    el('div', null, el('b', null, title), el('small', null, note)),
    el('button', { class: 'switch' + (s.get(key) ? ' on' : ''), role: 'switch', 'aria-checked': String(!!s.get(key)), 'aria-label': title, onclick: () => s.set(key, !s.get(key)) }, el('i')));

  function themeCard(name) {
    const c = ps.styles.themes[name];
    return el('button', { class: 'choice theme-card' + (s.get('theme') === name ? ' on' : ''), 'aria-pressed': String(s.get('theme') === name), onclick: () => s.set('theme', name) },
      el('div', { class: 'theme-look', style: { background: c.bg } },
        el('i', { style: { width: '18%', background: c.panel } }), el('i', { style: { flex: '1', background: '#fff' } }), el('i', { style: { width: '26%', background: c.panel } })),
      ps.t('settings.theme.' + name));
  }

  function body() {
    return [
      el('div', { class: 'field' }, el('b', null, ps.t('settings.theme')),
        el('div', { class: 'choices' }, ['dark', 'light', 'gartic'].map(themeCard))),
      el('div', { class: 'field' }, el('b', null, ps.t('settings.accent')),
        el('div', { class: 'choices' }, ACCENTS.map((c) => el('button', { class: 'accent' + (s.get('accent') === c ? ' on' : ''), style: { background: c }, 'aria-label': c, onclick: () => s.set('accent', c) })))),
      el('div', { class: 'field' }, el('b', null, ps.t('settings.size')),
        el('div', { class: 'choices' }, ['S', 'M', 'L', 'XL'].map((k) => choice('size', k, k)))),
      el('div', { class: 'field' }, el('b', null, ps.t('settings.layout')),
        el('div', { class: 'choices' }, choice('layout', 'right', ps.t('settings.layout.right')), choice('layout', 'left', ps.t('settings.layout.left')))),
      el('div', { class: 'field' }, el('b', null, ps.t('settings.gartic')),
        el('div', null,
          toggle('hideLogo', ps.t('settings.hideLogo'), ps.t('settings.hideLogo.note')),
          toggle('tabIcon', ps.t('settings.tabIcon'), ps.t('settings.tabIcon.note')),
          toggle('translate', ps.t('settings.translate'), ps.t('settings.translate.note')),
          toggle('showOriginal', ps.t('settings.showOriginal'), ps.t('settings.showOriginal.note')))),
      el('label', { class: 'field' }, el('b', null, ps.t('settings.translateTo')),
        el('select', { onchange: (e) => s.set('translateTo', e.target.value) },
          TRANSLATE_TO.map(([code, name]) => el('option', { value: code, selected: s.get('translateTo') === code }, name)))),
      el('label', { class: 'field' }, el('b', null, ps.t('settings.language')),
        el('select', { onchange: (e) => { s.set('language', e.target.value); ps.i18n.use(e.target.value); } },
          ps.i18n.list().map((l) => el('option', { value: l.code, selected: s.get('language') === l.code }, l.name))),
        el('div', { class: 'note' }, ps.t('settings.language.note'))),
      el('div', null, el('button', { class: 'btn line', onclick: () => { s.reset(); ps.i18n.use(s.get('language')); } }, ps.t('settings.reset'))),
    ];
  }

  let win = null;
  ps.settingsWindow = {
    open() { win = ps.windows.show({ title: ps.t('settings.title'), iconName: 'settings', body, onClose: () => { win = null; } }); },
  };
  ps.on('settings', () => { if (win) win.refresh(); });
})();
