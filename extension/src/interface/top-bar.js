// The bar along the top: what to draw (translated), turn and time,
// light or dark, Settings, and Done.

(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;

  let bar = null, promptBox = null, clock = null, themeButton = null;

  function promptContent() {
    const p = ps.translate.current();
    const own = ps.gartic.headerText();
    const original = p.original || own;
    const showBoth = p.status === 'done' && ps.settings.get('showOriginal');
    const main = p.status === 'done' ? p.translated : original;
    const extra = [];
    if (p.status === 'needs-download') {
      extra.push(el('button', { class: 'btn line small', onclick: () => ps.translate.download() },
        icon('translate'), ps.t('prompt.download', { from: p.from.toUpperCase() })));
    } else if (p.status === 'downloading' || p.status === 'working') {
      extra.push(el('span', { class: 'muted' }, ps.t('prompt.translating')));
    } else if (p.status === 'done') {
      extra.push(el('button', {
        class: 'btn line small' + (ps.settings.get('showOriginal') ? ' on' : ''),
        title: ps.t('prompt.showOriginal'),
        'aria-pressed': String(!!ps.settings.get('showOriginal')),
        onclick: () => ps.settings.set('showOriginal', !ps.settings.get('showOriginal')),
      }, icon('translate'), p.from.toUpperCase() + ' → ' + ps.settings.get('translateTo').toUpperCase()));
    }
    return [
      el('div', { class: 'prompt-text' },
        showBoth ? el('div', { class: 'prompt-sub' }, original) : null,
        el('div', { class: 'prompt-main', title: main }, main || ps.t('prompt.none'))),
      ...extra,
    ];
  }

  function build() {
    promptBox = el('div', { class: 'prompt' });
    clock = el('div', { class: 'clock' });
    bar = el('header', { class: 'bar' },
      el('div', { class: 'brand' }, el('img', { class: 'logo', src: ps.logo, alt: '' }), ps.name),
      el('div', { class: 'divider' }),
      promptBox,
      clock,
      themeButton = el('button', { class: 'btn line', onclick: () => ps.settings.set('theme', ps.settings.get('theme') === 'light' ? 'dark' : 'light') }),
      el('button', { class: 'btn line', title: ps.t('settings.title'), 'aria-label': ps.t('settings.title'), onclick: () => ps.settingsWindow.open() }, icon('settings')),
      el('button', { class: 'btn main', onclick: () => ps.controls.done() }, icon('check'), ps.t('bar.done')));
    update();
    return bar;
  }

  function update() {
    if (!bar) return;
    promptBox.replaceChildren(...promptContent());
    const light = ps.settings.get('theme') === 'light';
    themeButton.replaceChildren(icon(light ? 'moon' : 'sun'));
    themeButton.title = light ? ps.t('bar.dark') : ps.t('bar.light');
    themeButton.setAttribute('aria-label', themeButton.title);
    const step = ps.gartic.stepText(), time = ps.gartic.timeText();
    clock.replaceChildren(step ? el('span', { class: 'muted' }, step) : '', time ? el('b', null, time) : '');
  }

  ps.on('prompt', update);
  ps.on('settings', (k) => { if (['showOriginal', 'translateTo', 'theme', '*'].includes(k)) update(); });

  ps.topBar = { build, update, height: () => (bar ? bar.offsetHeight : 0) };
})();
