// Settings › Words: banned words, covered on this screen and blocked from the moderator's page.

(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;
  const s = ps.settings;
  const W = () => ps.words;
  const NAMES = { en: 'English', it: 'Italiano', es: 'Español' };
  const nameOf = (l) => { try { return new Intl.DisplayNames([ps.i18n.current()], { type: 'language' }).of(l); } catch (_) { return NAMES[l] || l; } };
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

  // a ready-made list, each word can be turned off (wordsAllowed)
  function showList(lang) {
    ps.windows.show({
      title: ps.t('words.listTitle', { lang: cap(nameOf(lang)) }), iconName: 'words',
      body: () => {
        const allowed = new Set(s.get('wordsAllowed') || []);
        return [
          el('p', { class: 'explain' }, ps.t('words.list.note')),
          el('div', { class: 'word-chips' }, W().list(lang).map((w) => el('button', {
            class: 'word-chip' + (allowed.has(w) ? ' off' : ''), 'aria-pressed': String(!allowed.has(w)), title: ps.t(allowed.has(w) ? 'words.list.turnOn' : 'words.list.turnOff'),
            onclick: () => {
              const now = new Set(s.get('wordsAllowed') || []);
              if (now.has(w)) now.delete(w); else now.add(w);
              s.set('wordsAllowed', [...now]);
            },
          }, w))),
        ];
      },
    });
  }

  ps.settingsWindow.add({
    id: 'words', icon: 'words', title: 'settings.words',
    build: (f, refresh) => {
      const lang = W().language();
      const has = W().languages().includes(lang);
      const others = W().languages().filter((l) => l !== lang);
      const mine = s.get('wordsMine') || [];
      const listSwitch = (l) => el('button', { class: 'switch' + (W().listOn(l) ? ' on' : ''), role: 'switch', 'aria-checked': String(W().listOn(l)), 'aria-label': cap(nameOf(l)), 'data-off': ps.t('turns.off'), 'data-on': ps.t('turns.on'), onclick: () => W().setList(l, !W().listOn(l)) }, el('i'));

      const input = el('input', { type: 'text', class: 'text', placeholder: ps.t('words.add.placeholder'), 'aria-label': ps.t('words.add'),
        onkeydown: (e) => { e.stopPropagation(); if (e.key === 'Enter') add(); } });
      function add() {
        const v = input.value.trim();
        if (!v) return;
        s.set('wordsMine', [...new Set([...(s.get('wordsMine') || []), v])]);
        input.value = '';
      }

      const verdict = el('div', { class: 'try-result' });
      const tryIt = el('input', { type: 'text', class: 'text', placeholder: ps.t('words.try.placeholder'), 'aria-label': ps.t('words.try'),
        onkeydown: (e) => e.stopPropagation(),
        oninput: () => {
          const v = tryIt.value.trim();
          const hit = v ? W().find(v) : null;
          verdict.replaceChildren(!v ? '' : hit ? el('span', { class: 'caught' }, ps.t('words.try.caught', { word: hit })) : el('span', { class: 'clean' }, ps.t('words.try.clean')));
        } });

      const off = !s.get('wordsOn');
      return [
        f.head(ps.t('settings.words'), ps.t('settings.words.note')),
        f.group(null, f.row(ps.t('words.on'), ps.t(off ? 'words.on.offNote' : 'words.on.note'), f.toggle('wordsOn', ps.t('words.on')))),
        el('div', { class: 'words-groups' + (off ? ' words-off' : '') },
          f.group(ps.t('words.ready'),
            has ? f.row(ps.t('words.ready.this', { lang: cap(nameOf(lang)), n: W().list(lang).length }), ps.t('words.ready.thisNote', { examples: W().list(lang).slice(0, 2).join(', ') }),
              el('div', { class: 'inline' }, el('button', { class: 'btn line small', onclick: () => showList(lang) }, ps.t('words.see')), listSwitch(lang)))
              : f.row(ps.t('words.ready.none', { lang: cap(nameOf(lang)) }), ps.t('words.ready.noneNote'), null),
            f.row(ps.t('words.others'), ps.t('words.others.note'),
              el('div', { class: 'choices' }, others.map((l) => el('button', { class: 'choice' + (W().listOn(l) ? ' on' : ''), 'aria-pressed': String(W().listOn(l)), onclick: () => W().setList(l, !W().listOn(l)) }, cap(nameOf(l))))))),
          f.group(ps.t('words.mine', { n: mine.length }),
            el('div', { class: 'word-chips' }, mine.length ? mine.map((w) => el('span', { class: 'word-chip mine' }, w,
              el('button', { class: 'btn square small', title: ps.t('words.remove'), 'aria-label': ps.t('words.remove'), onclick: () => s.set('wordsMine', (s.get('wordsMine') || []).filter((x) => x !== w)) }, icon('close'))))
              : el('span', { class: 'muted' }, ps.t('words.mine.none'))),
            el('div', { class: 'inline' }, input, el('button', { class: 'btn line', onclick: add }, ps.t('words.add')))),
          f.group(ps.t('words.how'),
            f.row(ps.t('words.tricks'), ps.t('words.tricks.note'), f.toggle('wordsTricks', ps.t('words.tricks'))),
            f.row(ps.t('words.inside'), ps.t('words.inside.note'), f.toggle('wordsInside', ps.t('words.inside'))),
            f.row(ps.t('words.translations'), ps.t('words.translations.note'), f.toggle('wordsTranslations', ps.t('words.translations'))),
            el('div', { class: 'try-box' }, el('b', null, ps.t('words.try')), tryIt, verdict)),
          f.group(ps.t('words.what'),
            f.row(ps.t('words.cover'), ps.t('words.cover.note'), el('div', { class: 'choices' }, f.choice('wordsCover', 'word', ps.t('words.cover.word')), f.choice('wordsCover', 'all', ps.t('words.cover.all')))),
            f.row(ps.t('words.albumSkip'), ps.t('words.albumSkip.note'), f.toggle('wordsAlbumSkip', ps.t('words.albumSkip'))),
            f.row(ps.t('words.modAuto'), ps.t('words.modAuto.note'), f.toggle('wordsModAuto', ps.t('words.modAuto'))),
            f.row(ps.t('words.warn'), ps.t('words.warn.note'), f.toggle('wordsWarn', ps.t('words.warn'))))),
      ];
    },
  });
})();
