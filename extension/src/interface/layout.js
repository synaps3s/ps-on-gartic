// Ps mode: bars and panels around Gartic's paper, fitted to the space left.
// Classic mode: only the corner button. Other screens: nothing.

(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;
  const s = ps.settings;
  const TAB = 22;

  const parts = {};
  let drag = null;
  let last = '';
  let free = null; // space left for the paper
  let entering = 0; // when Ps mode came on; the paper is covered till Gartic has moved it in place

  function build() {
    ps.ui.mount();
    makeParts();
    const run = ps.safe('layout', tick);
    setInterval(run, 300);
    // screens come and go between two polls: ours follow at once
    let seen = '';
    new MutationObserver(() => {
      const now = [!!ps.gartic.book() && ps.gartic.screen() === 'draw', !!document.querySelector('.lobby'), !!document.querySelector('.book')].join();
      if (now !== seen) { seen = now; run(); }
    }).observe(document.documentElement, { childList: true, subtree: true });
  }

  // rebuilt on language change
  function makeParts() {
    for (const part of Object.values(parts).flat()) if (part && part.remove) part.remove();
    parts.masks = [0, 1, 2, 3].map(() => el('div', { class: 'mask', 'aria-hidden': 'true' }));
    // a turned paper leaves corners of Gartic's notebook in view: the desk, with a hole the paper's shape
    parts.turnDesk = el('div', { class: 'mask turn-desk hidden', 'aria-hidden': 'true' });
    parts.edge = el('div', { class: 'paper-edge', 'aria-hidden': 'true' });
    parts.cover = el('div', { class: 'paper-cover hidden', 'aria-hidden': 'true' });
    parts.grid = ps.grid.build();
    parts.bar = ps.topBar.build();
    parts.opts = ps.optionsBar.build();
    parts.tools = ps.toolsPanel.build();
    parts.toolsTab = el('button', { class: 'tab', 'aria-label': ps.t('tools.show'), title: ps.t('tools.show'), onclick: () => s.set('toolsOpen', true) });
    parts.side = ps.sidePanel.build();
    parts.colours = ps.colourColumn.build();
    parts.sideTab = el('button', { class: 'tab', 'aria-label': ps.t('panel.show'), title: ps.t('panel.show'), onclick: () => s.set('panelsOpen', true) });
    parts.handle = el('button', {
      class: 'handle', 'aria-label': ps.t('panel.resize'), title: ps.t('panel.resize'),
      onpointerdown: (e) => { e.currentTarget.setPointerCapture(e.pointerId); drag = { x: e.clientX, w: s.get('panelsWidth') }; e.currentTarget.classList.add('dragging'); },
      onpointermove: (e) => {
        if (!drag) return;
        const toRight = ps.sides().side === 'right';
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
    // our Settings, on every page where no screen of ours has its own button (Gartic's own pages, Classic)
    parts.gear = el('button', { class: 'gear-dock hidden', title: ps.name + ': ' + ps.t('settings.title'), 'aria-label': ps.name + ': ' + ps.t('settings.title'), onclick: () => ps.settingsWindow.open() },
      el('img', { class: 'logo', src: ps.logo, alt: '' }), icon('settings'));
    parts.keeper = ps.gallery.build();
    parts.lobby = ps.lobbyScreen.build();
    parts.album = ps.albumScreen.build();
    parts.turns = ps.turnScreen.build();
    // after the parts it borrows from (interface/gartic-look.js)
    parts.gartic = ps.garticScreen.build();
    ps.ui.frame().append(...parts.masks, parts.turnDesk, parts.cover, parts.edge, parts.grid, parts.gartic, parts.bar, parts.opts, parts.tools, parts.toolsTab, parts.side, parts.colours, parts.sideTab, parts.handle, parts.paperBar, parts.reference, parts.corner, parts.gear, parts.keeper, parts.lobby, parts.album, parts.turns);
    arrange();
  }

  ps.on('rotate', () => { placeMasks(); if (ps.gartic.book()) ps.grid.place(s.get('mode') === 'ps' ? (ps.rotate.on() ? ps.rotate.layoutRect(ps.gartic.core()) : ps.fit.paperRect()) : null, ps.rotate.css()); });
  ps.on('language', () => { if (parts.bar) { makeParts(); ps.log.info('layout', 'Language: ' + ps.i18n.current()); } });

  const show = (part, on) => part.classList.toggle('hidden', !on);

  function arrange(live) {
    // the moderator's page has none of these (src/start.js), and its settings change too
    if (!parts.bar) return;
    const onDraw = ps.gartic.screen() === 'draw' && !!ps.gartic.book();
    const psMode = onDraw && s.get('mode') === 'ps';
    // the Gartic look: the same screen in Gartic's dress (interface/gartic-look.js)
    const gk = psMode && ps.garticLook();
    if (psMode && !document.documentElement.classList.contains('ps-on')) entering = performance.now();
    document.documentElement.classList.toggle('ps-on', psMode);
    for (const k of ['bar', 'opts', 'tools', 'toolsTab', 'side', 'colours', 'sideTab', 'handle', 'paperBar']) show(parts[k], psMode && !gk);
    show(parts.edge, psMode);
    show(parts.reference, psMode && !!s.get('reference').open);
    show(parts.corner, onDraw && !psMode);
    for (const m of parts.masks) show(m, psMode);
    ps.garticScreen.show(gk);
    if (!psMode) { free = null; entering = 0; show(parts.turnDesk, false); show(parts.cover, false); show(parts.grid, false); ps.fit.set(null); placeCorner(); return; }

    const W = document.documentElement.clientWidth, H = document.documentElement.clientHeight;
    if (gk) {
      free = { x: room.l, y: 0, w: W - room.l - room.r, h: H };
      const area = ps.garticScreen.arrange(W, H, room);
      ps.rotate.room(area);
      ps.fit.set(area);
      placeMasks();
      if (entering) requestAnimationFrame(settle);
      return;
    }
    const { tools: toolsSide, side: sideSide, compact } = ps.sides();
    const { l: roomL, r: roomR } = room;
    if (!live) { ps.toolsPanel.update(); ps.sidePanel.update(); ps.colourColumn.update(); ps.optionsBar.update(); }
    parts.toolsTab.className = 'tab at-' + toolsSide;
    parts.toolsTab.replaceChildren(icon(toolsSide === 'left' ? 'unfold' : 'fold'));
    parts.sideTab.className = 'tab at-' + sideSide;
    parts.sideTab.replaceChildren(icon(sideSide === 'right' ? 'fold' : 'unfold'));
    show(parts.tools, s.get('toolsOpen'));
    show(parts.toolsTab, !s.get('toolsOpen'));
    show(parts.side, s.get('panelsOpen'));
    show(parts.handle, s.get('panelsOpen'));
    // Compact: the colour column stands in for the closed side panel
    show(parts.colours, compact && !s.get('panelsOpen'));
    show(parts.sideTab, !compact && !s.get('panelsOpen'));
    ps.colourColumn.fit();

    if (s.get('toolsOpen')) ps.toolsPanel.fit();
    const toolsW = s.get('toolsOpen') ? parts.tools.offsetWidth : TAB;
    const sideW = s.get('panelsOpen') ? parts.side.offsetWidth : compact ? parts.colours.offsetWidth : TAB;
    const left = (toolsSide === 'left' ? toolsW : sideW) + roomL;
    const right = (toolsSide === 'left' ? sideW : toolsW) + roomR;
    parts.handle.style.left = sideSide === 'right' ? (W - roomR - sideW - 4) + 'px' : (roomL + sideW - 4) + 'px';
    Object.assign(parts.paperBar.style, { left: left + 'px', right: right + 'px' });
    ps.ui.fitBar(parts.paperBar);
    ps.ui.fitBar(parts.opts);

    const top = parts.bar.offsetHeight + parts.opts.offsetHeight;
    const bottom = parts.paperBar.offsetHeight;
    free = { x: left, y: top, w: W - left - right, h: H - top - bottom };
    ps.rotate.room(free);
    const gap = 26;
    ps.fit.set({ x: free.x + gap, y: free.y + gap, w: free.w - gap * 2, h: free.h - gap * 2 });
    placeMasks();
    if (entering) requestAnimationFrame(settle);
  }

  function settled() {
    const r = ps.fit.paperRect(), t = ps.fit.target();
    return !r || !t || (Math.abs(r.left - t.left) < 2 && Math.abs(r.top - t.top) < 2 && Math.abs(r.width - t.width) < 2);
  }

  // every frame until the paper is in place (or 2.5 s, if Gartic never takes our scale)
  function settle() {
    if (!entering) return;
    if (settled() || performance.now() - entering > 2500) entering = 0;
    placeMasks();
    if (entering) requestAnimationFrame(settle);
  }

  // masks hide Gartic's notebook around the paper
  function placeMasks() {
    const covered = !!entering && !settled();
    const r = (covered && ps.fit.target()) || ps.fit.paperRect();
    show(parts.cover, covered);
    if (!free || !r) return;
    const box = (m, x, y, w, h) => Object.assign(m.style, { left: x + 'px', top: y + 'px', width: Math.max(0, w) + 'px', height: Math.max(0, h) + 'px' });
    const [top, bottom, left, right] = parts.masks;
    const x2 = free.x + free.w, y2 = free.y + free.h;
    // turned: the shadow, the grid and the hole go round the straight paper, turned the same way
    const angle = ps.rotate.angle();
    const straight = angle ? ps.rotate.layoutRect(ps.gartic.core()) : r;
    box(parts.edge, straight.left, straight.top, straight.width, straight.height);
    parts.edge.style.transform = ps.rotate.css();
    // Gartic look: its notebook round the paper first, the turned paper's corners inside it
    const gk = ps.garticScreen.on();
    if (gk) ps.garticScreen.place(r);
    show(parts.turnDesk, !!angle);
    if (angle) {
      const d = (gk && ps.garticScreen.inside()) || free;
      box(parts.turnDesk, d.x, d.y, d.w, d.h);
      const pts = ps.rotate.corners();
      if (pts) pts.forEach(([x, y], i) => { parts.turnDesk.style.setProperty('--t' + (i + 1) + 'x', (x - d.x) + 'px'); parts.turnDesk.style.setProperty('--t' + (i + 1) + 'y', (y - d.y) + 'px'); });
    }
    box(parts.cover, r.left, r.top, r.width, r.height);
    // 1px overlap, or a line of Gartic's purple notebook shows at the edge
    box(top, free.x, free.y, free.w, r.top - free.y + 1);
    box(bottom, free.x, r.bottom - 1, free.w, y2 - r.bottom + 1);
    box(left, free.x, r.top, r.left - free.x + 1, r.height);
    box(right, r.right - 1, r.top, x2 - r.right + 1, r.height);
    // the paper's hole in an animated desk (theme-fx.js)
    const f = ps.ui.frame();
    f.style.setProperty('--paper-l', r.left + 'px');
    f.style.setProperty('--paper-t', r.top + 'px');
    f.style.setProperty('--paper-r', r.right + 'px');
    f.style.setProperty('--paper-b', r.bottom + 'px');
  }

  // Classic: the way back sits under Gartic's tools, dressed like them, never on the paper.
  // Narrow windows have no tools column: then it's an icon in Gartic's header, left of the clock.
  let cornerLook = '';
  function placeCorner() {
    const c = parts.corner;
    if (c.classList.contains('hidden')) return;
    const rect = (q) => { const e = document.querySelector(q); const b = e && e.getBoundingClientRect(); return b && b.width > 0 && b.height > 0 ? b : null; };
    const tools = rect('.draw .tools > div'), bottom = rect('.draw .bottom'), clock = rect('.draw .time');
    const H = document.documentElement.clientHeight;
    const RING = 3, GAP = 14, TALL = 40;
    const room = tools && (bottom && bottom.top > tools.bottom ? bottom.top : H) - tools.bottom - GAP - RING * 2;
    const under = !!tools && room >= TALL;
    const wide = under && tools.width >= 120;
    const look = [ps.i18n.current(), under, wide].join();
    if (look !== cornerLook) {
      cornerLook = look;
      c.replaceChildren(el('img', { class: 'logo', src: ps.logo, alt: '' }), wide ? el('span', null, ps.t('corner.ps')) : '');
      c.title = ps.t('corner.ps.note');
      c.setAttribute('aria-label', ps.t('corner.ps'));
      c.classList.toggle('tight', !wide);
    }
    if (under) {
      Object.assign(c.style, { left: tools.left + 'px', top: (tools.bottom + RING + GAP) + 'px', width: tools.width + 'px' });
    } else if (clock) {
      Object.assign(c.style, { left: (clock.left - TALL - 10) + 'px', top: (clock.top + (clock.height - TALL) / 2) + 'px', width: TALL + 'px' });
    } else {
      Object.assign(c.style, { left: (document.documentElement.clientWidth - TALL - 10) + 'px', top: '10px', width: TALL + 'px' });
    }
  }

  // Settings' own button when nothing of ours on screen has one; This game's bar moves over for it
  function placeGear() {
    const g = parts.gear;
    if (!g) return;
    const label = ps.t('settings.title');
    const seen = (b) => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !b.closest('.hidden'); };
    const others = [...ps.ui.frame().querySelectorAll('button[aria-label="' + label + '"]')].some(seen);
    const on = !others && !ps.lookChoice.open();
    if (g.classList.contains('hidden') === on) g.classList.toggle('hidden', !on);
    // Classic: next to our way back, under Gartic's tools (the corner of the page is other extensions').
    // The first spot that covers nothing of Gartic's: short windows put the way back in Gartic's
    // header, where left of it is Gartic's sound button
    const corner = on && !parts.corner.classList.contains('hidden') ? parts.corner.getBoundingClientRect() : null;
    const by = !!corner && corner.width > 0;
    g.classList.toggle('by-corner', by);
    if (by) {
      const T = corner.height, RING = 3, W = document.documentElement.clientWidth, H = document.documentElement.clientHeight;
      const theirs = [...document.querySelectorAll('.draw button, .draw .time, .draw .core, .draw .bottom, .draw .tools > div')]
        .map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height);
      const clock = document.querySelector('.draw .time'), tools = document.querySelector('.draw .tools > div');
      const c = clock && clock.getBoundingClientRect(), tl = tools && tools.getBoundingClientRect();
      const under = corner.width > 60;
      const spots = [
        under && [corner.left, corner.bottom + 16, corner.width],
        [corner.left - T - 10, corner.top, T],
        // where the way back goes in taller windows
        !under && tl && tl.width > 0 && [tl.left, tl.bottom + RING + 14, tl.width],
        [corner.right + 10, corner.top, T],
        c && c.width > 0 && [c.right + 10, c.top + (c.height - T) / 2, T],
        c && c.width > 0 && [c.left + (c.width - T) / 2, c.bottom + 10, T],
      ].filter(Boolean);
      const free = ([x, y, w]) => x >= RING && y >= RING && x + w + RING <= W && y + T + RING <= H
        && !theirs.some((r) => x - RING < r.right && r.left < x + w + RING && y - RING < r.bottom && r.top < y + T + RING);
      const [x, y, w] = spots.find(free) || spots[0];
      Object.assign(g.style, { left: x + 'px', top: y + 'px', width: w + 'px', bottom: 'auto' });
    } else if (g.style.top) g.removeAttribute('style');
    const left = on && !by ? (16 + g.offsetWidth + 8) + 'px' : '';
    if (parts.keeper.style.left !== left) parts.keeper.style.left = left;
  }

  // polled: Gartic changes screen, paper, tool or colour on its own. Each screen's part on its
  // own, so an error is told for that screen (features/health.js) and doesn't stop the others
  const screens = {
    lobby: ps.safe('lobby', () => ps.lobbyScreen.tick()),
    album: ps.safe('album', () => ps.albumScreen.tick()),
    turns: ps.safe('turns', () => ps.turnScreen.tick()),
    guests: ps.safe('layout', () => placeGuests()),
    gear: ps.safe('layout', () => placeGear()),
    draw: ps.safe('draw', () => drawTick()),
  };
  function tick() {
    makeRoom();
    const key = [ps.gartic.screen(), !!ps.gartic.book(), s.get('mode'), s.get('look'), document.documentElement.clientWidth, document.documentElement.clientHeight, room.l, room.r].join('|');
    if (key !== last) {
      if (last.split('|')[0] !== key.split('|')[0]) {
        ps.log.info('layout', 'Screen: ' + ps.gartic.screen());
        ps.emit('screen', ps.gartic.screen());
      }
      last = key;
      arrange();
    }
    if (s.get('language') === 'auto' && ps.i18n.gartic() !== ps.i18n.current()) ps.i18n.use('auto');
    screens.lobby();
    screens.album();
    screens.turns();
    screens.guests();
    screens.gear();
    ps.lookChoice.tick();
    if (ps.gartic.book()) screens.draw();
  }

  let garticState = '';
  function drawTick() {
    ps.fit.check();
    placeMasks();
    placeCorner();
    ps.grid.place(s.get('mode') === 'ps' ? (ps.rotate.on() ? ps.rotate.layoutRect(ps.gartic.core()) : ps.fit.paperRect()) : null, ps.rotate.css());
    ps.topBar.update();
    ps.paperBar.tick();
    ps.brushes.tick();
    ps.pen.tick();
    ps.layers.tick();
    ps.perspective.tick();
    ps.light.tick();
    ps.flipnote.tick();
    if (ps.garticScreen.on()) ps.garticScreen.update();
    // the tools Gartic has (Animation games have others), the frame before hidden, the drawing's colours
    const state = [ps.gartic.selectedTool(), ps.controls.colour(), ps.controls.size(), ps.controls.opacity(), !!ps.gartic.toolButton('note'), ps.gartic.lastHidden(), ps.gartic.marks().join()].join('|');
    if (state !== garticState) { garticState = state; ps.emit('gartic-changed'); }
  }

  // ----- other extensions' pieces (styles.js page rules) -----

  // Other extensions' columns (a Twitch chat, a side panel while it's open): fixed, tall, against
  // one side of the window. Our screens leave them that side.
  let room = { l: 0, r: 0 };
  function makeRoom() {
    const W = document.documentElement.clientWidth, H = document.documentElement.clientHeight;
    let l = 0, r = 0;
    for (const el of [...document.body.children, ...document.documentElement.children]) {
      if (el.tagName === 'PS-ON-GARTIC' || el.id === '__next' || el === document.body || el === document.head) continue;
      const st = getComputedStyle(el);
      if (st.position !== 'fixed' || st.display === 'none' || st.visibility === 'hidden' || +st.opacity < 0.05) continue;
      const b = el.getBoundingClientRect();
      if (b.height < H * 0.6 || b.width < 120 || b.width > W * 0.4 || b.right <= 0 || b.left >= W) continue;
      if (b.left <= 16) l = Math.max(l, Math.round(b.right));
      else if (b.right >= W - 16) r = Math.max(r, Math.round(W - b.left));
    }
    if (l === room.l && r === room.r) return;
    room = { l, r };
    const f = ps.ui.frame();
    f.style.setProperty('--room-l', l + 'px');
    f.style.setProperty('--room-r', r + 'px');
  }

  // at the end of our second bar: Garticverse's gear (its menu under it), then NataDeGallery's badge;
  // the bar keeps that end free. Gartic look: in the notebook's header, before our icons, which keeps
  // that room free. Garticverse's naming card: on the desk, above our bottom bar.
  function placeGuests() {
    const root = document.documentElement.style;
    const put = (k, v) => { if (root.getPropertyValue(k) !== v) root.setProperty(k, v); };
    const f = ps.ui.frame();
    const gk = ps.garticScreen.on();
    const bar = gk ? null : [...f.querySelectorAll('.opts')].find((b) => b.offsetHeight > 0);
    const gear = document.querySelector('button.gp-icon-btn:not([hidden])');
    const badge = document.getElementById('natadegallery-installed-indicator');
    let end = 0;
    const icons = gk && [...f.querySelectorAll('.gk-head-side.right > *')].find((x) => x.offsetWidth > 0);
    if (icons) {
      const r = icons.getBoundingClientRect(), W = document.documentElement.clientWidth;
      let right = W - r.left + 8;
      if (gear) {
        const h = gear.offsetHeight || 42;
        put('--ps-gear-top', Math.round(r.top + (r.height - h) / 2) + 'px');
        put('--ps-gear-right', Math.round(right) + 'px');
        put('--ps-gear-menu-top', Math.round(r.top + (r.height + h) / 2 + 6) + 'px');
        right += (gear.offsetWidth || 42) + 8;
        end += (gear.offsetWidth || 42) + 8;
      }
      if (badge && badge.style.display !== 'none') {
        put('--ps-badge-top', Math.round(r.top + (r.height - (badge.offsetHeight || 20)) / 2) + 'px');
        put('--ps-badge-right', Math.round(right) + 'px');
        end += (badge.offsetWidth || 105) + 8;
      }
    } else if (bar) {
      const r = bar.getBoundingClientRect(), W = document.documentElement.clientWidth;
      let right = W - r.right + 10;
      if (gear) {
        const h = gear.offsetHeight || 42;
        put('--ps-gear-top', Math.round(r.top + (r.height - h) / 2) + 'px');
        put('--ps-gear-right', Math.round(right) + 'px');
        put('--ps-gear-menu-top', Math.round(r.bottom + 6) + 'px');
        right += (gear.offsetWidth || 42) + 10;
        end += (gear.offsetWidth || 42) + 10;
      }
      if (badge && badge.style.display !== 'none') {
        put('--ps-badge-top', Math.round(r.top + (r.height - (badge.offsetHeight || 20)) / 2) + 'px');
        put('--ps-badge-right', Math.round(right) + 'px');
        end += (badge.offsetWidth || 105) + 10;
      }
    }
    const v = end + 'px';
    if (f.style.getPropertyValue('--guest-end') !== v) f.style.setProperty('--guest-end', v);
    const screen = [...f.querySelectorAll('.lobby-screen, .album-screen, .turn-screen')].find((x) => !x.classList.contains('hidden'));
    const left = screen && screen.querySelector(':scope > .lb-left'), under = screen && screen.querySelector(':scope > .lb-under');
    if (left && under) {
      put('--ps-naming-left', Math.round(left.getBoundingClientRect().right + 16) + 'px');
      put('--ps-naming-bottom', Math.round(document.documentElement.clientHeight - under.getBoundingClientRect().top + 16) + 'px');
    }
  }

  ps.on('settings', (k) => {
    if (['mode', 'look', 'layout', 'compact', 'toolsOpen', 'toolsColumns', 'toolsOrder', 'toolsHidden', 'panelsOpen', 'panelsWidth', 'size', 'reference', '*'].includes(k)) {
      if (k === 'mode') ps.log.info('layout', 'Mode: ' + s.get('mode'));
      requestAnimationFrame(() => arrange());
    }
  });

  ps.layout = { build, arrange };
})();
