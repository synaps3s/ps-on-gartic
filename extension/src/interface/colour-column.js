// Compact layout (Settings › Layout): the colours in a narrow column, as in Gartic, on the side
// away from the tools. The whole side panel (picker, brushes, layers) opens from its foot.

(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;
  const s = ps.settings;

  let column = null, chip = null, custom = null, swatches = null, recent = null, palPick = null;
  let paletteKey = '', recentKey = '';

  const swatch = (c) => el('button', { class: 'swatch', style: { background: c }, 'aria-label': c, title: c, 'data-colour': c, onclick: () => ps.controls.setColour(c) });

  function build() {
    custom = el('input', { type: 'color', 'aria-label': ps.t('colour.custom'), onchange: (e) => ps.controls.setColour(e.target.value) });
    chip = el('button', { class: 'cc-now', title: ps.t('colour.custom'), 'aria-label': ps.t('colour.custom'), onclick: () => custom.click() });
    palPick = el('button', { class: 'btn small cc-pal', title: ps.t('palette.title'), 'aria-label': ps.t('palette.title'),
      onclick: (e) => { e.stopPropagation(); ps.sidePanel.paletteList(palPick); } }, icon('palette'));
    swatches = el('div', { class: 'cc-swatches' });
    recent = el('div', { class: 'cc-swatches recent' });
    column = el('aside', { class: 'colours', 'aria-label': ps.t('colour.title') },
      el('div', { class: 'cc-head' }, chip, custom, palPick),
      swatches,
      el('hr'),
      recent,
      el('button', { class: 'btn small cc-more', title: ps.t('compact.panel'), 'aria-label': ps.t('compact.panel'), onclick: () => s.set('panelsOpen', true) }, icon('pen')));
    paletteKey = recentKey = '';
    update();
    return column;
  }

  // the whole palette in sight, the recent ones under it: as many columns as it takes, swatches
  // close together. The palette's box takes the column's height that's left (styles.js)
  function fit() {
    if (!column || column.classList.contains('hidden')) return;
    const n = swatches.children.length, r = recent.classList.contains('hidden') ? 0 : recent.children.length;
    if (!n || !swatches.clientHeight) return;
    const gap = 2, pad = 3;
    const big = Math.round(32 * (parseFloat(getComputedStyle(column).getPropertyValue('--s')) || 1));
    const w = swatches.clientWidth - pad * 2;
    const room = swatches.clientHeight - pad * 2 + (r ? recent.offsetHeight - pad * 2 : 0);
    const tall = (rows, size) => (rows ? rows * size + (rows - 1) * gap : 0);
    let cols = 2, size = 0;
    for (; cols <= 6; cols++) {
      size = Math.min(big, Math.floor((w - gap * (cols - 1)) / cols));
      if (tall(Math.ceil(n / cols), size) + tall(Math.ceil(r / cols), size) <= room) break;
    }
    cols = Math.min(cols, 6);
    column.style.setProperty('--cc-cols', cols);
    column.style.setProperty('--cc-sw', size + 'px');
    column.style.setProperty('--cc-gap', gap + 'px');
  }

  function update() {
    if (!column) return;
    const side = ps.sides().side;
    column.classList.toggle('at-left', side === 'left');
    column.classList.toggle('at-right', side === 'right');
    const colour = ps.controls.colour();
    chip.style.background = colour;
    custom.value = /^#[0-9a-f]{6}$/i.test(colour) ? colour.toLowerCase() : '#000000';
    const list = ps.palettes.current(ps.sidePanel.FALLBACK).c;
    const last = s.get('recentColours').slice(0, 6);
    const changed = list.join() !== paletteKey || last.join() !== recentKey;
    if (list.join() !== paletteKey) { paletteKey = list.join(); swatches.replaceChildren(...list.map(swatch)); }
    if (last.join() !== recentKey) { recentKey = last.join(); recent.replaceChildren(...last.map(swatch)); }
    recent.classList.toggle('hidden', !last.length);
    recent.previousElementSibling.classList.toggle('hidden', !last.length);
    if (changed) fit();
    for (const b of column.querySelectorAll('.swatch')) b.classList.toggle('on', b.dataset.colour.toLowerCase() === colour.toLowerCase());
  }

  ps.on('gartic-changed', update);
  ps.on('settings', (k) => { if (['recentColours', 'layout', 'compact', 'palette', 'customPalettes', 'theme', 'size', '*'].includes(k)) update(); });

  ps.colourColumn = { build, update, fit, width: () => (column ? column.offsetWidth : 0) };
})();
