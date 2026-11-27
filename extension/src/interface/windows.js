// The big windows (Settings, Debug, Changelog): one at a time, in the
// middle of the screen. Click outside, press Esc or the X to close.

(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;
  let open = null;

  function close() {
    if (!open) return;
    open.shade.remove();
    if (open.onClose) open.onClose();
    open = null;
  }

  // body(refresh) returns the content; refresh() rebuilds it in place
  function show({ title, iconName, body, onClose, wide }) {
    close();
    const content = el('div', { class: 'window-body' + (wide ? ' flush' : '') });
    const refresh = () => { content.replaceChildren(...[].concat(body(refresh))); };
    const box = el('div', { class: 'window' + (wide ? ' wide' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': title, tabindex: '-1' },
      el('div', { class: 'window-head' },
        icon(iconName),
        el('h1', null, title),
        el('button', { class: 'btn', 'aria-label': ps.t('common.close'), onclick: close }, icon('close'))),
      content);
    const shade = el('div', { class: 'shade', onclick: (e) => { if (e.target === shade) close(); } }, box);
    box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
    refresh();
    ps.ui.frame().append(shade);
    box.focus();
    open = { shade, refresh, onClose };
    ps.log.info('interface', 'Opened ' + title);
    return open;
  }

  ps.windows = { show, close, isOpen: () => !!open, refresh: () => open && open.refresh() };
})();
