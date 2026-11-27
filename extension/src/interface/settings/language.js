(() => {
  const ps = window.PsOnGartic;
  const { el } = ps.ui;

  ps.settingsWindow.add({
    id: 'language', icon: 'language', title: 'settings.language',
    build: (f) => [
      f.head(ps.t('settings.language'), ps.t('settings.language.note')),
      f.group(null,
        f.row(ps.t('settings.language'), null, el('select', {
          'aria-label': ps.t('settings.language'),
          onchange: (e) => { ps.i18n.use(e.target.value); ps.settings.set('language', e.target.value); },
        }, [el('option', { value: 'auto', selected: ps.settings.get('language') === 'auto' }, ps.t('settings.language.auto', { name: (ps.i18n.list().find((l) => l.code === ps.i18n.gartic()) || {}).name || 'English' }))]
          .concat(ps.i18n.list().map((l) => el('option', { value: l.code, selected: ps.settings.get('language') === l.code }, l.name)))))),
      el('div', { class: 'note' }, ps.t('settings.language.help')),
    ],
  });
})();
