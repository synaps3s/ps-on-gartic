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

  function update() {
    if (!column) return;
    const side = ps.sides().side;
    column.classList.toggle('at-left', side === 'left');
    column.classList.toggle('at-right', side === 'right');
    const colour = ps.controls.colour();
    chip.style.background = colour;
    custom.value = /^#[0-9a-f]{6}$/i.test(colour) ? colour.toLowerCase() : '#000000';
    const list = ps.palettes.current(ps.sidePanel.FALLBACK).c;
    if (list.join() !== paletteKey) { paletteKey = list.join(); swatches.replaceChildren(...list.map(swatch)); }
    const last = s.get('recentColours').slice(0, 6);
    if (last.join() !== recentKey) { recentKey = last.join(); recent.replaceChildren(...last.map(swatch)); }
    recent.classList.toggle('hidden', !last.length);
    recent.previousElementSibling.classList.toggle('hidden', !last.length);
    for (const b of column.querySelectorAll('.swatch')) b.classList.toggle('on', b.dataset.colour.toLowerCase() === colour.toLowerCase());
  }

  ps.on('gartic-changed', update);
  ps.on('settings', (k) => { if (['recentColours', 'layout', 'compact', 'palette', 'customPalettes', 'theme', 'size', '*'].includes(k)) update(); });

  ps.colourColumn = { build, update, width: () => (column ? column.offsetWidth : 0) };
})();
