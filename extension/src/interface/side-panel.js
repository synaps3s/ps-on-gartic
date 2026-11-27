// The panel with colour, size and opacity. It can be folded away, and
// made wider or narrower by dragging its edge.
//
// It's built once and then only its values change, so a slider you're
// dragging or a number you're typing is never thrown away under you.

(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;
  const FALLBACK = ['#000000', '#666666', '#0050CD', '#FFFFFF', '#AAAAAA', '#26C9FF', '#017420', '#990000', '#964112', '#11B03C',
    '#FF0013', '#FF7829', '#B0701C', '#99004E', '#CB5A57', '#FFC126', '#FF008F', '#FEAFA8', '#5A0089', '#7B1DFC'];
  const MAX_SIZE = 100;

  let panel = null;
  const p = {};
  let paletteKey = '', recentKey = '';

  const swatch = (c) => el('button', { class: 'swatch', style: { background: c }, 'aria-label': c, title: c, 'data-colour': c, onclick: () => ps.controls.setColour(c) });

  function pickFromScreen() {
    if (!('EyeDropper' in window)) { ps.log.warn('interface', 'This browser has no eyedropper'); return; }
    new window.EyeDropper().open().then((r) => ps.controls.setColour(r.sRGBHex)).catch(() => {});
  }

  function sizeFrom(input) {
    const n = Math.round(+input.value);
    if (!n || n < 1) return null;
    return Math.min(MAX_SIZE, n);
  }

  function build() {
    p.custom = el('input', { type: 'color', 'aria-label': ps.t('colour.custom'), onchange: (e) => ps.controls.setColour(e.target.value) });
    p.chip = el('button', { class: 'chip', title: ps.t('colour.custom'), 'aria-label': ps.t('colour.custom'), onclick: () => p.custom.click() });
    p.hex = el('span', { class: 'hex' });
    p.palette = el('div', { class: 'swatches' });
    p.recentName = el('div', { class: 'small-name' }, ps.t('colour.recent'));
    p.recent = el('div', { class: 'swatches recent' });
    p.fold = el('button', { class: 'btn small', 'aria-label': ps.t('panel.hide'), title: ps.t('panel.hide'), onclick: () => ps.settings.set('panelsOpen', false) });

    p.presets = el('div', { class: 'presets' }, ps.gartic.SIZES.map((n) => el('button', {
      class: 'preset', 'data-size': String(n), 'aria-label': ps.t('size.value', { n }), title: ps.t('size.value', { n }),
      onclick: () => ps.controls.setSize(n),
    }, el('i', { class: 'dot', style: { width: (3 + n / 3) + 'px', height: (3 + n / 3) + 'px' } }))));
    p.sizeRange = el('input', { type: 'range', min: '1', max: String(MAX_SIZE), 'aria-label': ps.t('size.title'),
      oninput: (e) => { p.sizeNumber.value = e.target.value; },
      onchange: (e) => ps.controls.setSize(+e.target.value) });
    p.sizeNumber = el('input', { type: 'number', class: 'number', min: '1', max: String(MAX_SIZE), 'aria-label': ps.t('size.type'),
      onchange: (e) => { const n = sizeFrom(e.target); if (n) ps.controls.setSize(n); else update(); },
      onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); e.stopPropagation(); } });
    p.opRange = el('input', { type: 'range', min: '1', max: '10', 'aria-label': ps.t('opacity.title'),
      oninput: (e) => { p.opValue.textContent = e.target.value * 10 + '%'; ps.controls.setOpacity(+e.target.value); } });
    p.opValue = el('span', { class: 'value' });

    panel = el('aside', { class: 'side', 'aria-label': ps.t('panel.title') },
      el('section', { 'aria-label': ps.t('colour.title') },
        el('h2', null, ps.t('colour.title'), p.fold),
        el('div', { class: 'current' }, p.chip, p.hex,
          el('button', { class: 'btn line square', title: ps.t('colour.dropper'), 'aria-label': ps.t('colour.dropper'), onclick: pickFromScreen }, icon('dropper')),
          p.custom),
        p.palette, p.recentName, p.recent),
      el('section', { 'aria-label': ps.t('size.brush') },
        el('h2', null, ps.t('size.brush')),
        p.presets,
        el('div', { class: 'rows' },
          el('span', null, ps.t('size.title')), p.sizeRange, p.sizeNumber,
          el('span', null, ps.t('opacity.title')), p.opRange, p.opValue)));
    update();
    return panel;
  }

  function update() {
    if (!panel) return;
    const side = ps.settings.get('layout') === 'left' ? 'left' : 'right';
    panel.classList.toggle('at-left', side === 'left');
    panel.classList.toggle('at-right', side === 'right');
    panel.style.width = ps.settings.get('panelsWidth') + 'px';
    p.fold.replaceChildren(icon(side === 'right' ? 'right' : 'left'));

    const colour = ps.controls.colour();
    p.chip.style.background = colour;
    p.hex.textContent = colour;
    p.custom.value = colour.toLowerCase();

    const palette = ps.controls.palette();
    const list = palette.length ? palette : FALLBACK;
    if (list.join() !== paletteKey) { paletteKey = list.join(); p.palette.replaceChildren(...list.map(swatch)); }
    const recent = ps.settings.get('recentColours');
    if (recent.join() !== recentKey) { recentKey = recent.join(); p.recent.replaceChildren(...recent.map(swatch)); }
    p.recentName.classList.toggle('hidden', !recent.length);
    p.recent.classList.toggle('hidden', !recent.length);
    for (const b of panel.querySelectorAll('.swatch')) b.classList.toggle('on', b.dataset.colour === colour);

    const size = ps.controls.size();
    for (const b of p.presets.children) b.classList.toggle('on', +b.dataset.size === size);
    const root = ps.ui.host() && ps.ui.host().shadowRoot;
    const focused = root && root.activeElement;
    if (focused !== p.sizeRange) p.sizeRange.value = String(Math.min(size, MAX_SIZE));
    if (focused !== p.sizeNumber) p.sizeNumber.value = String(size);

    const op = ps.controls.opacity();
    if (focused !== p.opRange) p.opRange.value = String(op);
    p.opValue.textContent = op * 10 + '%';
  }

  ps.on('gartic-changed', update);
  ps.on('settings', (k) => { if (['recentColours', 'layout', 'panelsWidth', '*'].includes(k)) update(); });

  ps.sidePanel = { build, update, width: () => (panel ? panel.offsetWidth : 0) };
})();
