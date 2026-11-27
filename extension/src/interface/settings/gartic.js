// Settings › Gartic: the small things Ps On Gartic changes on Gartic's page,
// and how pieces are sent.

(() => {
  const ps = window.PsOnGartic;
  const { el } = ps.ui;

  ps.settingsWindow.add({
    id: 'gartic', icon: 'gartic', title: 'settings.gartic',
    build: (f) => {
      const n = ps.stats.all();
      return [
        f.head(ps.t('settings.gartic'), ps.t('settings.gartic.note')),
        f.group(ps.t('settings.gartic.page'),
          f.row(ps.t('settings.hideLogo'), ps.t('settings.hideLogo.note'), f.toggle('hideLogo', ps.t('settings.hideLogo'))),
          f.row(ps.t('settings.tabIcon'), ps.t('settings.tabIcon.note'), f.toggle('tabIcon', ps.t('settings.tabIcon')))),
        f.group(ps.t('settings.sending'),
          el('p', { class: 'explain' }, ps.t('settings.sending.note')),
          f.row(ps.t('settings.sending.sent'), null, el('span', { class: 'value' }, String(n['pieces sent'] || 0))),
          f.row(ps.t('settings.sending.album'), ps.t('settings.sending.album.note'), el('span', { class: 'value' }, n['album: last check'] || ps.t('settings.sending.notYet')))),
      ];
    },
  });
})();
