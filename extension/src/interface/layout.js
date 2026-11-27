// Puts every piece of the interface in its place, and keeps it there.
//
// On Gartic's drawing screen, in Ps mode: our top bar, tools on one side,
// the colour panel on the other, the paper bar at the bottom, and Gartic's
// paper as big as the space in between allows.
// In Classic mode: Gartic as it comes, plus one small button on the paper
// to come back. On every other screen: nothing of ours.

(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;
  const s = ps.settings;
  const TAB = 22;

  const parts = {};
  let drag = null;
  let last = '';
  let free = null; // the space between our bars and panels, where the paper goes

  function build() {
    ps.ui.mount();
    parts.masks = [0, 1, 2, 3].map(() => el('div', { class: 'mask', 'aria-hidden': 'true' }));
    parts.grid = ps.grid.build();
    parts.bar = ps.topBar.build();
    parts.tools = ps.toolsPanel.build();
    parts.toolsTab = el('button', { class: 'tab', 'aria-label': ps.t('tools.show'), title: ps.t('tools.show'), onclick: () => s.set('toolsOpen', true) });
    parts.side = ps.sidePanel.build();
    parts.sideTab = el('button', { class: 'tab', 'aria-label': ps.t('panel.show'), title: ps.t('panel.show'), onclick: () => s.set('panelsOpen', true) });
    parts.handle = el('button', {
      class: 'handle', 'aria-label': ps.t('panel.resize'), title: ps.t('panel.resize'),
      onpointerdown: (e) => { e.currentTarget.setPointerCapture(e.pointerId); drag = { x: e.clientX, w: s.get('panelsWidth') }; e.currentTarget.classList.add('dragging'); },
      onpointermove: (e) => {
        if (!drag) return;
        const toRight = s.get('layout') !== 'left';
        const w = Math.max(240, Math.min(520, drag.w + (toRight ? drag.x - e.clientX : e.clientX - drag.x)));
        parts.side.style.width = w + 'px';
        drag.now = w;
        arrange(true);
      },
      onpointerup: (e) => { e.currentTarget.classList.remove('dragging'); if (drag && drag.now) s.set('panelsWidth', drag.now); drag = null; },
    });
    parts.paperBar = ps.paperBar.build();
    parts.reference = ps.reference.build();
    parts.corner = el('button', { class: 'corner', onclick: () => s.set('mode', s.get('mode') === 'ps' ? 'classic' : 'ps') });
    ps.ui.frame().append(...parts.masks, parts.grid, parts.bar, parts.tools, parts.toolsTab, parts.side, parts.sideTab, parts.handle, parts.paperBar, parts.reference, parts.corner);
    arrange();
    setInterval(ps.safe('layout', tick), 300);
  }

  const show = (part, on) => part.classList.toggle('hidden', !on);

  function arrange(live) {
    const onDraw = ps.gartic.screen() === 'draw' && !!ps.gartic.book();
    const psMode = onDraw && s.get('mode') === 'ps';
    document.documentElement.classList.toggle('ps-on', psMode);
    for (const k of ['bar', 'tools', 'toolsTab', 'side', 'sideTab', 'handle', 'paperBar', 'reference']) show(parts[k], psMode);
    show(parts.corner, onDraw);
    for (const m of parts.masks) show(m, psMode);
    if (!psMode) { free = null; show(parts.grid, false); ps.fit.set(null); placeCorner(); return; }

    const W = document.documentElement.clientWidth, H = document.documentElement.clientHeight;
    const toolsSide = s.get('layout') === 'left' ? 'right' : 'left';
    const sideSide = toolsSide === 'left' ? 'right' : 'left';
    if (!live) { ps.toolsPanel.update(); ps.sidePanel.update(); }
    parts.toolsTab.className = 'tab at-' + toolsSide;
    parts.toolsTab.replaceChildren(icon(toolsSide === 'left' ? 'right' : 'left'));
    parts.sideTab.className = 'tab at-' + sideSide;
    parts.sideTab.replaceChildren(icon(sideSide === 'right' ? 'left' : 'right'));
    show(parts.tools, s.get('toolsOpen'));
    show(parts.toolsTab, !s.get('toolsOpen'));
    show(parts.side, s.get('panelsOpen'));
    show(parts.handle, s.get('panelsOpen'));
    show(parts.sideTab, !s.get('panelsOpen'));
    show(parts.reference, !!s.get('reference').open);

    const toolsW = s.get('toolsOpen') ? parts.tools.offsetWidth : TAB;
    const sideW = s.get('panelsOpen') ? parts.side.offsetWidth : TAB;
    const left = toolsSide === 'left' ? toolsW : sideW;
    const right = toolsSide === 'left' ? sideW : toolsW;
    parts.handle.style.left = sideSide === 'right' ? (W - sideW - 4) + 'px' : (sideW - 4) + 'px';
    Object.assign(parts.paperBar.style, { left: left + 'px', right: right + 'px' });

    const top = parts.bar.offsetHeight;
    const bottom = parts.paperBar.offsetHeight;
    free = { x: left, y: top, w: W - left - right, h: H - top - bottom };
    const gap = 20;
    ps.fit.set({ x: free.x + gap, y: free.y + gap, w: free.w - gap * 2, h: free.h - gap * 2 });
    placeMasks();
  }

  // Everything around the paper (Gartic's notebook, its background) is
  // covered with our own background, so only the white paper shows
  function placeMasks() {
    const r = ps.fit.paperRect();
    if (!free || !r) return;
    const box = (m, x, y, w, h) => Object.assign(m.style, { left: x + 'px', top: y + 'px', width: Math.max(0, w) + 'px', height: Math.max(0, h) + 'px' });
    const [top, bottom, left, right] = parts.masks;
    const x2 = free.x + free.w, y2 = free.y + free.h;
    box(top, free.x, free.y, free.w, r.top - free.y);
    box(bottom, free.x, r.bottom, free.w, y2 - r.bottom);
    box(left, free.x, r.top, r.left - free.x, r.height);
    box(right, r.right, r.top, x2 - r.right, r.height);
  }

  function placeCorner() {
    const r = ps.fit.paperRect();
    const psMode = s.get('mode') === 'ps';
    parts.corner.replaceChildren(icon('classic'), psMode ? ps.t('corner.classic') : ps.t('corner.ps'));
    parts.corner.title = psMode ? ps.t('corner.classic.note') : ps.t('corner.ps.note');
    if (!r) return;
    parts.corner.style.top = (r.top + 8) + 'px';
    parts.corner.style.left = (r.right - parts.corner.offsetWidth - 8) + 'px';
  }

  // Watches Gartic: a new screen, the paper moving, a tool or colour
  // changed with Gartic's own keyboard shortcuts...
  function tick() {
    const key = [ps.gartic.screen(), !!ps.gartic.book(), s.get('mode'), document.documentElement.clientWidth, document.documentElement.clientHeight].join('|');
    if (key !== last) {
      if (last.split('|')[0] !== key.split('|')[0]) {
        ps.log.info('layout', 'Screen: ' + ps.gartic.screen());
        ps.emit('screen', ps.gartic.screen());
      }
      last = key;
      arrange();
    }
    if (!ps.gartic.book()) return;
    ps.fit.check();
    placeMasks();
    placeCorner();
    ps.grid.place(s.get('mode') === 'ps' ? ps.fit.paperRect() : null);
    ps.topBar.update();
    const state = [ps.gartic.selectedTool(), ps.controls.colour(), ps.controls.size(), ps.controls.opacity()].join('|');
    if (state !== tick.state) { tick.state = state; ps.emit('gartic-changed'); }
  }

  ps.on('settings', (k) => {
    if (['mode', 'layout', 'toolsOpen', 'panelsOpen', 'panelsWidth', 'size', 'reference', '*'].includes(k)) {
      if (k === 'mode') ps.log.info('layout', 'Mode: ' + s.get('mode'));
      requestAnimationFrame(() => arrange());
    }
  });

  ps.layout = { build, arrange };
})();
