// The panel with colour, size and opacity. It can be folded away, and
// made wider or narrower by dragging its edge.

(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;
  const FALLBACK = ['#000000', '#666666', '#0050CD', '#FFFFFF', '#AAAAAA', '#26C9FF', '#017420', '#990000', '#964112', '#11B03C',
    '#FF0013', '#FF7829', '#B0701C', '#99004E', '#CB5A57', '#FFC126', '#FF008F', '#FEAFA8', '#5A0089', '#7B1DFC'];

  let panel = null;

  function build() {
    panel = el('aside', { class: 'side', 'aria-label': ps.t('panel.title') });
    update();
    return panel;
  }

  function pickFromScreen() {
    if (!('EyeDropper' in window)) { ps.log.warn('interface', 'This browser has no eyedropper'); return; }
    new window.EyeDropper().open()
      .then((r) => ps.controls.setColour(r.sRGBHex))
      .catch(() => {});
  }

  function colourSection() {
    const now = ps.controls.colour();
    const palette = ps.controls.palette();
    const custom = el('input', { type: 'color', value: now.toLowerCase(), 'aria-label': ps.t('colour.custom'), onchange: (e) => ps.controls.setColour(e.target.value) });
    const swatch = (c) => el('button', {
      class: 'swatch' + (c === now ? ' on' : ''),
      style: { background: c },
      'aria-label': c,
      title: c,
      onclick: () => ps.controls.setColour(c),
    });
    const recent = ps.settings.get('recentColours');
    const side = ps.settings.get('layout') === 'left' ? 'left' : 'right';
    return el('section', { 'aria-label': ps.t('colour.title') },
      el('h2', null, ps.t('colour.title'),
        el('button', { class: 'btn small', 'aria-label': ps.t('panel.hide'), title: ps.t('panel.hide'), onclick: () => ps.settings.set('panelsOpen', false) }, icon(side === 'right' ? 'right' : 'left'))),
      el('div', { class: 'current' },
        el('div', { class: 'chip', style: { background: now } }),
        el('span', { class: 'hex' }, now),
        el('span', { style: { marginLeft: 'auto', display: 'flex', gap: '4px' } },
          el('button', { class: 'btn line', title: ps.t('colour.custom'), 'aria-label': ps.t('colour.custom'), onclick: () => custom.click() }, el('div', { class: 'chip', style: { width: '18px', height: '18px', background: 'conic-gradient(red, yellow, lime, cyan, blue, magenta, red)', borderRadius: '50%' } })),
          el('button', { class: 'btn line', title: ps.t('colour.dropper'), 'aria-label': ps.t('colour.dropper'), onclick: pickFromScreen }, icon('dropper'))),
        custom),
      el('div', { class: 'swatches' }, (palette.length ? palette : FALLBACK).map(swatch)),
      recent.length ? el('div', { class: 'group-name', style: { padding: '2px 0 0' } }, ps.t('colour.recent')) : null,
      recent.length ? el('div', { class: 'recent' }, recent.map(swatch)) : null);
  }

  function sizeSection() {
    const now = ps.controls.size();
    return el('section', { 'aria-label': ps.t('size.title') },
      el('h2', null, ps.t('size.title')),
      el('div', { class: 'sizes' }, ps.gartic.SIZES.map((n) => el('button', {
        class: 'btn' + (n === now ? ' on' : ''),
        'aria-label': ps.t('size.value', { n }),
        title: ps.t('size.value', { n }),
        onclick: () => ps.controls.setSize(n),
      }, el('i', { class: 'dot', style: { width: (4 + n / 2.2) + 'px', height: (4 + n / 2.2) + 'px' } })))),
      el('label', { class: 'slider' },
        el('input', { type: 'range', min: '1', max: '100', value: String(now), 'aria-label': ps.t('size.title'), onchange: (e) => ps.controls.setSize(+e.target.value), oninput: (e) => { e.target.nextSibling.textContent = e.target.value; } }),
        el('span', null, String(now))));
  }

  function opacitySection() {
    const now = ps.controls.opacity();
    return el('section', { 'aria-label': ps.t('opacity.title') },
      el('h2', null, ps.t('opacity.title')),
      el('label', { class: 'slider' },
        el('input', { type: 'range', min: '1', max: '10', value: String(now), 'aria-label': ps.t('opacity.title'), oninput: (e) => { ps.controls.setOpacity(+e.target.value); e.target.nextSibling.textContent = e.target.value * 10 + '%'; } }),
        el('span', null, now * 10 + '%')));
  }

  function update() {
    if (!panel) return;
    const side = ps.settings.get('layout') === 'left' ? 'left' : 'right';
    panel.classList.toggle('at-left', side === 'left');
    panel.classList.toggle('at-right', side === 'right');
    panel.style.width = ps.settings.get('panelsWidth') + 'px';
    panel.replaceChildren(colourSection(), sizeSection(), opacitySection());
  }

  ps.on('gartic-changed', update);
  ps.on('settings', (k) => { if (['recentColours', 'layout', 'panelsWidth', '*'].includes(k)) update(); });

  ps.sidePanel = { build, update, width: () => (panel ? panel.offsetWidth : 0) };
})();
