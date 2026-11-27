// Settings › Translation: what to translate, into what, and a box to try it.

(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;
  const LANGUAGES = [['it', 'Italiano'], ['en', 'English'], ['es', 'Español'], ['pt', 'Português'], ['fr', 'Français'], ['de', 'Deutsch'],
    ['nl', 'Nederlands'], ['pl', 'Polski'], ['tr', 'Türkçe'], ['ru', 'Русский'], ['ja', '日本語'], ['ko', '한국어'], ['zh', '中文']];

  ps.settingsWindow.add({
    id: 'translation', icon: 'translate', title: 'settings.translation',
    build: (f) => {
      const result = el('div', { class: 'try-result' });
      const input = el('input', { type: 'text', class: 'text', placeholder: ps.t('settings.try.placeholder'), 'aria-label': ps.t('settings.try'),
        onkeydown: (e) => { e.stopPropagation(); if (e.key === 'Enter') go(); } });
      async function go() {
        if (!input.value.trim()) return;
        result.textContent = ps.t('prompt.translating');
        const r = await ps.translate.text(input.value.trim());
        if (r.status === 'done') result.replaceChildren(el('small', null, r.from.toUpperCase() + ' → ' + ps.settings.get('translateTo').toUpperCase()), el('div', null, r.translated));
        else if (r.status === 'needs-download') result.replaceChildren(el('button', { class: 'btn line', onclick: async () => { await ps.translate.download(r); go(); } }, icon('save'), ps.t('prompt.download', { from: r.from.toUpperCase() })));
        else result.textContent = ps.t('settings.try.' + r.status);
      }
      const can = 'Translator' in self;
      return [
        f.head(ps.t('settings.translation'), ps.t('settings.translation.note')),
        f.group(null,
          f.row(ps.t('settings.translate'), ps.t('settings.translate.note'), f.toggle('translate', ps.t('settings.translate'))),
          f.row(ps.t('settings.translateTo'), null, f.select('translateTo', LANGUAGES, ps.t('settings.translateTo'))),
          f.row(ps.t('settings.showOriginal'), ps.t('settings.showOriginal.note'), f.toggle('showOriginal', ps.t('settings.showOriginal')))),
        f.group(ps.t('settings.try'),
          el('div', { class: 'inline' }, input, el('button', { class: 'btn main', onclick: go }, ps.t('settings.try.go'))),
          result),
        el('div', { class: 'note' }, can ? ps.t('settings.translation.ready') : ps.t('settings.translation.missing')),
      ];
    },
  });
})();
