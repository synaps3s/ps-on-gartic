// The tools, in groups. Each one presses the matching Gartic tool.

(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;

  const GROUPS = [
    ['tools.draw', ['pen', 'ers']],
    ['tools.shapes', ['lin', 'reb', 'rec', 'ellb', 'ell']],
    ['tools.colour', ['fil']],
  ];

  let panel = null;

  function build() {
    panel = el('nav', { class: 'tools', 'aria-label': ps.t('tools.title') });
    update();
    return panel;
  }

  function update() {
    if (!panel) return;
    const now = ps.gartic.selectedTool();
    const side = ps.settings.get('layout') === 'left' ? 'right' : 'left';
    panel.classList.toggle('at-left', side === 'left');
    panel.classList.toggle('at-right', side === 'right');
    panel.replaceChildren(
      ...GROUPS.flatMap(([name, tools]) => [
        el('div', { class: 'group-name' }, ps.t(name)),
        el('div', { class: 'tool-grid' }, tools.map((t) => el('button', {
          class: 'btn' + (now === t ? ' on' : ''),
          title: ps.t('tool.' + t),
          'aria-label': ps.t('tool.' + t),
          'aria-pressed': String(now === t),
          onclick: () => { ps.controls.tool(t); setTimeout(update, 60); },
        }, icon(t)))),
      ]),
      el('button', {
        class: 'btn fold',
        'aria-label': ps.t('tools.hide'),
        title: ps.t('tools.hide'),
        onclick: () => ps.settings.set('toolsOpen', false),
      }, icon(side === 'left' ? 'left' : 'right')));
  }

  ps.on('gartic-changed', update);

  ps.toolsPanel = { build, update, width: () => (panel ? panel.offsetWidth : 0) };
})();
