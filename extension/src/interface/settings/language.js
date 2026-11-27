// Settings › Language: the language of Ps On Gartic itself.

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
          onchange: (e) => { ps.settings.set('language', e.target.value); ps.i18n.use(e.target.value); },
        }, ps.i18n.list().map((l) => el('option', { value: l.code, selected: ps.settings.get('language') === l.code }, l.name))))),
      el('div', { class: 'note' }, ps.t('settings.language.help')),
    ],
  });
})();
