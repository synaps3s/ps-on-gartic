(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;

  // where to find someone: a button named after the site (Discord, Twitch...)
  const site = (link) => {
    let name = link;
    try { name = new URL(link).hostname.replace(/^www\./, '').split('.')[0]; } catch (_) {}
    return el('button', { class: 'btn line', title: link, onclick: () => window.open(link, '_blank', 'noopener') }, icon('link'), name.charAt(0).toUpperCase() + name.slice(1));
  };

  ps.settingsWindow.add({
    id: 'about', icon: 'about', title: 'about.title',
    build: (f) => [
      el('div', { class: 'about' },
        el('img', { src: ps.logoFull, alt: '' }),
        el('div', null, el('b', null, ps.name), el('div', { class: 'muted' }, ps.t('about.version', { version: ps.version })), el('div', { class: 'muted' }, ps.t('about.by', { author: ps.author })))),
      el('p', { class: 'explain' }, ps.t('about.what')),
      f.group(ps.t('update.group'),
        (() => { const st = ps.updates.status(); return f.row(ps.t('update.status'), st.text, st.action ? el('button', { class: 'btn main', onclick: st.action }, ps.t('update.see')) : null); })(),
        f.row(ps.t('settings.updateCheck'), ps.t('settings.updateCheck.note'), f.toggle('updateCheck', ps.t('settings.updateCheck')))),
      (ps.thanks || []).length ? f.group(ps.t('about.people'), ps.thanks.map((x) => f.row(x.name, x.for, x.link ? site(x.link) : null))) : null,
      f.group(ps.t('about.thanks'),
        f.row('Atkinson Hyperlegible Next', ps.t('about.fonts'), null),
        f.row(ps.t('about.iconsName'), ps.t('about.icons'), null)),
      f.group(ps.t('about.reset'),
        f.row(ps.t('settings.reset'), ps.t('settings.reset.note'),
          el('button', { class: 'btn line', onclick: () => { ps.settings.reset(); ps.i18n.use(ps.settings.get('language')); } }, ps.t('settings.reset.go')))),
    ],
  });
})();
