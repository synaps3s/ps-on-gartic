// Settings › Extensions: the other Gartic extensions (features/other-extensions.js), how each one is
// found, what Ps On Gartic does next to it, and the choices.

(() => {
  const ps = window.PsOnGartic;
  const { el } = ps.ui;

  // id -> its choices
  const CHOICES = {
    streamer: ['extStreamerPreview'],
    artist: ['extArtistPalettes', 'extArtistKeys', 'extArtistOverlays'],
    avatars: ['extAvatarsAlbum'],
    garticverse: ['extGarticverseSkin'],
  };
  const KEY = { extStreamerPreview: 'ext.streamerPreview', extArtistPalettes: 'ext.artistPalettes', extArtistKeys: 'ext.artistKeys', extArtistOverlays: 'ext.artistOverlays', extAvatarsAlbum: 'ext.avatarsAlbum', extGarticverseSkin: 'ext.garticverseSkin' };

  function card(f, x) {
    const state = ps.others.here(x.id) ? 'here' : ps.others.seen().includes(x.id) ? 'seen' : 'never';
    return el('div', { class: 'x-card', 'data-x': x.id, 'data-state': state },
      el('div', { class: 'x-card-head' },
        ps.others.icon(x.id),
        el('div', { class: 'x-name' }, el('b', null, x.name), x.by ? el('small', null, ps.t('ext.by', { by: x.by })) : null),
        el('span', { class: 'x-state' }, ps.t('ext.state.' + state))),
      el('p', { class: 'x-what' }, ps.t('ext.' + x.id + '.what')),
      (CHOICES[x.id] || []).map((k) => f.row(ps.t(KEY[k]), ps.t(KEY[k] + '.note'), f.toggle(k, ps.t(KEY[k])))));
  }

  ps.settingsWindow.add({
    id: 'extensions', icon: 'puzzle', title: 'settings.extensions',
    build: (f) => [
      f.head(ps.t('settings.extensions'), ps.t('settings.extensions.note')),
      el('div', { class: 'x-cards' }, ps.others.LIST.map((x) => card(f, x))),
    ],
  });

  // a card's state follows the page
  ps.on('others', () => { if (ps.settingsWindow.isOpen() && ps.settingsWindow.section() === 'extensions') ps.windows.refresh(); });
})();
