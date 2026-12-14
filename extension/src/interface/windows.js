// Modal windows, one at a time.

(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;
  let open = null;

  function close() {
    if (!open) return;
    open.shade.remove();
    document.documentElement.classList.remove('ps-window');
    if (open.onClose) open.onClose();
    open = null;
  }

  // body(refresh) returns the content; refresh() rebuilds it in place
  function show({ title, iconName, body, onClose, wide }) {
    close();
    const content = el('div', { class: 'window-body' + (wide ? ' flush' : '') });
    // keeps scroll positions
    const refresh = () => {
      const scrolled = [content, ...content.querySelectorAll('.settings-body, .settings-nav, .log, .pal-list, .bw-scroll')]
        .map((e) => [e === content ? null : '.' + e.classList[0], e.scrollTop]);
      const root = content.getRootNode();
      const had = !!(root.activeElement && content.contains(root.activeElement));
      // replaceChildren writes a null as the word "null"
      content.replaceChildren(...[].concat(body(refresh)).filter((x) => x != null && x !== false));
      // the button that had the focus is gone: the window keeps it, so Esc still closes it
      if (had && !content.contains(root.activeElement) && content.parentNode) content.parentNode.focus({ preventScroll: true });
      for (const [sel, top] of scrolled) {
        const e = sel ? content.querySelector(sel) : content;
        if (e && top) e.scrollTop = top;
      }
    };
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
    document.documentElement.classList.add('ps-window');
    box.focus();
    open = { shade, refresh, onClose };
    ps.log.info('interface', 'Opened ' + title);
    return open;
  }

  ps.windows = { show, close, isOpen: () => !!open, refresh: () => open && open.refresh() };
})();
