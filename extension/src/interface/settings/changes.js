// Settings › What's new: the changelog.

(() => {
  const ps = window.PsOnGartic;
  const { el } = ps.ui;

  ps.settingsWindow.add({
    id: 'changes', icon: 'changes', title: 'changelog.title',
    build: (f) => [
      f.head(ps.t('changelog.title'), ps.t('changelog.note')),
      ...ps.changelog.map((v, i) => el('div', { class: 'version' + (i === 0 ? ' latest' : '') },
        el('div', { class: 'version-head' }, el('b', null, v.version), el('span', null, v.date), i === 0 ? el('em', null, ps.t('changelog.current')) : null),
        el('ul', null, v.changes.map((c) => el('li', null, c))))),
    ],
  });
})();
