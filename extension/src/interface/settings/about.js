// Settings › About: who made it, what it uses, and starting over.

(() => {
  const ps = window.PsOnGartic;
  const { el } = ps.ui;

  ps.settingsWindow.add({
    id: 'about', icon: 'about', title: 'about.title',
    build: (f) => [
      el('div', { class: 'about' },
        el('img', { src: ps.logoFull, alt: '' }),
        el('div', null, el('b', null, ps.name), el('div', { class: 'muted' }, ps.t('about.version', { version: ps.version })), el('div', { class: 'muted' }, ps.t('about.by', { author: ps.author })))),
      el('p', { class: 'explain' }, ps.t('about.what')),
      f.group(ps.t('about.thanks'),
        f.row('Inter, Space Grotesk', ps.t('about.fonts'), null),
        f.row('Lucide', ps.t('about.icons'), null)),
      f.group(ps.t('about.reset'),
        f.row(ps.t('settings.reset'), ps.t('settings.reset.note'),
          el('button', { class: 'btn line', onclick: () => { ps.settings.reset(); ps.i18n.use(ps.settings.get('language')); } }, ps.t('settings.reset.go')))),
    ],
  });
})();
