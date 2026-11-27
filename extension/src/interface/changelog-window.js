// Changelog: what's new in each version, and who made it.

(() => {
  const ps = window.PsOnGartic;
  const { el } = ps.ui;

  function body() {
    return [
      el('div', { class: 'about' }, el('img', { src: ps.logoFull, alt: '' }),
        el('div', null, el('b', null, ps.name), el('div', { class: 'muted' }, ps.t('changelog.credits', { version: ps.version, author: ps.author })))),
      ...ps.changelog.map((v) => el('div', { class: 'version' },
        el('b', null, ps.t('changelog.version', { version: v.version, date: v.date })),
        el('ul', null, v.changes.map((c) => el('li', null, c))))),
    ];
  }

  ps.changelogWindow = {
    open() { ps.windows.show({ title: ps.t('changelog.title'), iconName: 'changes', body }); },
  };
})();
