// Settings › Gartic: the Gartic look first, tweaks to Gartic's page, and how pieces are sent.

(() => {
  const ps = window.PsOnGartic;
  const { el } = ps.ui;

  // the Gartic look's switch, with Gartic Phone's own logo from its site (interface/gartic-look.js)
  function lookCard() {
    const on = ps.garticLook();
    return el('button', { class: 'gk-card' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: () => ps.settings.set('look', on ? 'studio' : 'gartic') },
      el('img', { class: 'gk-card-logo', src: '/images/phone.svg', alt: 'Gartic Phone' }),
      el('span', { class: 'gk-card-text' }, el('b', null, ps.t('settings.look.gartic')), el('small', null, ps.t('settings.look.gartic.note'))),
      el('span', { class: 'gk-card-state' }, ps.t(on ? 'settings.look.gartic.on' : 'settings.look.gartic.off')));
  }

  // the note stays readable, the switches are out of reach
  function lock(g) {
    if (!ps.garticLook() || !g) return g;
    for (const row of g.querySelectorAll('.group > *:not(.gk-lock)')) { row.classList.add('gk-locked'); row.setAttribute('inert', ''); }
    return g;
  }

  ps.settingsWindow.add({
    id: 'gartic', icon: 'classic', title: 'settings.gartic',
    build: (f) => {
      const n = ps.stats.all();
      return [
        f.head(ps.t('settings.gartic'), ps.t('settings.gartic.note')),
        lookCard(),
        f.group(ps.t('settings.gartic.page'),
          f.row(ps.t('settings.hideLogo'), ps.t('settings.hideLogo.note'), f.toggle('hideLogo', ps.t('settings.hideLogo'))),
          f.row(ps.t('settings.tabIcon'), ps.t('settings.tabIcon.note'), f.toggle('tabIcon', ps.t('settings.tabIcon')))),
        // our own screens: in the Gartic look they're Gartic's
        lock(f.group(ps.t('settings.gartic.screens'),
          ps.garticLook() ? el('div', { class: 'theme-rule gk-lock' }, ps.ui.icon('classic'), ps.t('gk.locked.screens')) : null,
          f.row(ps.t('settings.studioLobby'), ps.t('settings.studioLobby.note'), f.toggle('studioLobby', ps.t('settings.studioLobby'))),
          f.row(ps.t('settings.studioAlbum'), ps.t('settings.studioAlbum.note'), f.toggle('studioAlbum', ps.t('settings.studioAlbum'))),
          f.row(ps.t('settings.studioTurns'), ps.t('settings.studioTurns.note'), f.toggle('studioTurns', ps.t('settings.studioTurns'))),
          f.row(ps.t('settings.studioMod'), ps.t('settings.studioMod.note'), f.toggle('studioMod', ps.t('settings.studioMod'))),
          f.row(ps.t('settings.studioPopups'), ps.t('settings.studioPopups.note'), f.toggle('studioPopups', ps.t('settings.studioPopups'))))),
        f.group(ps.t('settings.turn'),
          f.row(ps.t('settings.confirmDone'), ps.t('settings.confirmDone.note'), el('div', { class: 'choices' },
            f.choice('confirmDone', 'host', ps.t('settings.confirmDone.host')), f.choice('confirmDone', 'always', ps.t('settings.confirmDone.always')),
            f.choice('confirmDone', 'never', ps.t('settings.confirmDone.never')))),
          f.row(ps.t('settings.confirmLayers'), ps.t('settings.confirmLayers.note'), f.toggle('confirmLayers', ps.t('settings.confirmLayers')))),
        f.group(ps.t('settings.sending'),
          el('p', { class: 'explain' }, ps.t('settings.sending.note')),
          f.row(ps.t('settings.sending.sent'), null, el('span', { class: 'value' }, String(n['pieces sent'] || 0))),
          f.row(ps.t('settings.sending.album'), ps.t('settings.sending.album.note'), el('span', { class: 'value' }, n['album: last check'] || ps.t('settings.sending.notYet')))),
      ];
    },
  });
})();
