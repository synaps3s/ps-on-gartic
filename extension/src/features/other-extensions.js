// The most used Gartic extensions, recognised by what each one leaves on Gartic's page: asking
// Chrome which extensions are installed takes a permission Chrome warns every user about. Seen
// once, remembered (Settings › Extensions). How we live with each: interface/settings/extensions.js.

(() => {
  const ps = window.PsOnGartic;
  const s = ps.settings;

  // marks: elements only that extension adds, on every page of Gartic's (prove-convivenza/impronte.js)
  const LIST = [
    { id: 'streamer', name: 'Streamer Tools', by: 'SillyV', marks: '#preview-pane, #safe-mode-button' },
    { id: 'artist', name: 'Artist Tools', by: 'SillyV', marks: '#new-settings-btn, #new-settings-panel' },
    { id: 'avatars', name: 'Custom Avatars', by: 'SillyV', marks: '#custom-avatar-dialog-root' },
    { id: 'garticverse', name: 'Garticverse', by: 'RottenApple', marks: '#gp-skin, button.gp-icon-btn' },
    { id: 'nata', name: 'NataDeGallery', by: 'NataDeBarbie', marks: '#natadegallery-installed-indicator' },
  ];

  // NataDeGallery lets pages load its logo (its web_accessible_resources); the others, ours.
  // Asked for once seen: without it installed, each ask is an error in the console
  const ICON = { streamer: 'xStreamer', artist: 'xArtist', avatars: 'xAvatars', garticverse: 'xGarticverse', nata: 'xNata' };
  const LOGO = { nata: 'chrome-extension://midhbhoccbgfdhennnnnljidhadgndlb/logo.png' };
  function icon(id) {
    const { el } = ps.ui;
    const box = el('span', { class: 'x-icon', 'data-x': id }, ps.ui.icon(ICON[id] || 'puzzle'));
    if (LOGO[id] && seen().includes(id)) {
      const img = el('img', { alt: '', src: LOGO[id] });
      img.addEventListener('load', () => box.replaceChildren(img), { once: true });
    }
    return box;
  }

  let present = new Set();
  const here = (id) => present.has(id);
  const seen = () => { const had = s.get('seenExtensions'); return LIST.map((x) => x.id).filter((id) => had.includes(id)); };

  function look() {
    const now = new Set(LIST.filter((x) => document.querySelector(x.marks)).map((x) => x.id));
    const changed = now.size !== present.size || [...now].some((id) => !present.has(id));
    if (!changed) return;
    present = now;
    const root = document.documentElement.classList;
    for (const x of LIST) root.toggle('ps-x-' + x.id, now.has(x.id));
    const had = s.get('seenExtensions');
    const fresh = [...now].filter((id) => !had.includes(id));
    if (fresh.length) {
      s.set('seenExtensions', [...had, ...fresh]);
      ps.log.info('others', 'Found ' + fresh.map((id) => LIST.find((x) => x.id === id).name).join(', '));
    }
    ps.emit('others', [...now]);
  }

  // what the page rules (interface/styles.js) follow
  function classes() {
    const root = document.documentElement.classList;
    root.toggle('ps-x-preview', !!s.get('extStreamerPreview'));
    root.toggle('ps-x-artist-hide', here('artist') && !!s.get('extArtistOverlays'));
    const own = here('artist') && ps.gartic.book() ? ps.gartic.canvas() : null;
    if (own && !own.hasAttribute('data-ps-own')) own.setAttribute('data-ps-own', '');
  }

  setInterval(ps.safe('others', () => { look(); classes(); }), 1500);
  ps.on('settings', (k) => { if (k === '*' || /^ext/.test(k)) classes(); });

  ps.others = { LIST, here, seen, icon, present: () => LIST.map((x) => x.id).filter(here), byId: (id) => LIST.find((x) => x.id === id) || null };
})();
