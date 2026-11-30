// Settings › Creator: the stream's Twitch chat (features/creator.js).

(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;
  const s = ps.settings;

  const text = (key, label, placeholder, max, clean = (v) => v.trim()) => el('input', {
    class: 'text', type: 'text', value: s.get(key) || '', placeholder, maxlength: String(max), 'aria-label': label, spellcheck: 'false',
    onchange: (e) => s.set(key, clean(e.target.value)),
    onkeydown: (e) => { e.stopPropagation(); if (e.key === 'Enter') e.target.blur(); },
  });

  // the connection's state as it changes (only that: chat lines would redraw it under your typing)
  ps.on('creator-state', () => { if (ps.settingsWindow.isOpen() && ps.settingsWindow.section() === 'creator') ps.windows.refresh(); });
  ps.on('hidden', () => { if (ps.settingsWindow.isOpen() && ps.settingsWindow.section() === 'creator') ps.windows.refresh(); });

  // players hidden from the stream (features/hidden.js), each with its way back
  function hiddenList() {
    const list = ps.hidden.list();
    if (!list.length) return el('p', { class: 'explain' }, ps.t('hidden.none'));
    return el('div', { class: 'cr-hidden' }, ...list.map((x) => el('div', { class: 'inline cr-hidden-row' },
      el('b', null, x.name), el('small', { class: 'muted' }, ps.t('hidden.by.' + x.by)),
      el('button', { class: 'btn line small', onclick: () => ps.hidden.remove(x.name) }, icon('eye'), ps.t('hidden.back')))));
  }

  ps.settingsWindow.add({
    id: 'creator', icon: 'stream', title: 'settings.creator',
    build: (f) => {
      const C = ps.creator;
      const st = C.state();
      const on = !!s.get('creator');
      return [
        f.head(ps.t('settings.creator'), ps.t('settings.creator.note')),
        f.group(ps.t('creator.chat'),
          f.row(ps.t('creator.on'), ps.t('creator.on.note'), f.toggle('creator', ps.t('creator.on'))),
          f.row(ps.t('creator.channel'), ps.t('creator.channel.note'), text('twitchChannel', ps.t('creator.channel'), ps.t('creator.channel.placeholder'), 120, (v) => ps.creator.channelOf(v))),
          on && s.get('twitchChannel') ? f.row(ps.t('creator.state'), null, el('span', { class: 'inline' }, el('span', { class: 'cr-dot ' + st }), ps.t('creator.state.' + (['joined', 'connecting', 'lost'].includes(st) ? st : 'off')))) : null),
        f.group(ps.t('creator.verify'),
          f.row(ps.t('creator.verify.on'), ps.t('creator.verify.on.note'), f.toggle('verifyOn', ps.t('creator.verify.on'))),
          f.row(ps.t('creator.verify.word'), ps.t('creator.verify.word.note'), text('verifyWord', ps.t('creator.verify.word'), ps.t('creator.verify.word.placeholder'), 30)),
          f.row(ps.t('creator.verify.count', { n: C.verifiedCount() }), null,
            el('button', { class: 'btn line small', disabled: !C.verifiedCount(), onclick: () => C.clearVerified() }, icon('trash'), ps.t('creator.verify.clear')))),
        f.group(ps.t('creator.votes'),
          f.row(ps.t('creator.votes.on'), ps.t('creator.votes.on.note'), f.toggle('chatVotes', ps.t('creator.votes.on')))),
        f.group(ps.t('creator.phrases'),
          f.row(ps.t('creator.phrases.on'), ps.t('creator.phrases.on.note'), f.toggle('chatPhrases', ps.t('creator.phrases.on')))),
        f.group(ps.t('creator.stream'),
          f.row(ps.t('cover.on'), ps.t('cover.on.note'), f.toggle('streamCover', ps.t('cover.on'))),
          f.row(ps.t('hidden.chat'), ps.t('hidden.chat.note'), f.toggle('chatHide', ps.t('hidden.chat'))),
          f.row(ps.t('hidden.title', { n: ps.hidden.list().length }), ps.t('hidden.note'),
            el('button', { class: 'btn line small', disabled: !ps.hidden.list().length, onclick: () => ps.hidden.clear() }, icon('eye'), ps.t('hidden.clear'))),
          hiddenList()),
        el('p', { class: 'explain' }, ps.t('creator.privacy')),
      ];
    },
  });
})();
