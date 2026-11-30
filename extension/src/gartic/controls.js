// Our controls press Gartic's own (hidden) buttons, so Gartic stays in charge of the drawing.

(() => {
  const ps = window.PsOnGartic;
  const g = ps.gartic;
  const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;

  // native setter + events, so React picks up the change
  function setInput(input, value) {
    if (!input) return false;
    setValue.call(input, String(value));
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }

  // The buttons stop at 36, but their onChangeThickness prop takes any size. Read from the current
  // fiber: the other copy's is closed over an older state (just after Edit, "handed in": it does nothing).
  let anySize = true; // false once the buttons are there but the prop isn't
  const hasThickness = (p) => typeof p.onChangeThickness === 'function';
  function thicknessProps(btn) {
    if (ps.lobby) return ps.lobby.propsOf(btn, hasThickness, 20);
    const key = Object.keys(btn).find((k) => k.startsWith('__reactFiber$'));
    for (let f = key && btn[key], i = 0; f && i < 20; f = f.return, i++) if (f.memoizedProps && hasThickness(f.memoizedProps)) return f.memoizedProps;
    return null;
  }
  function setThickness(n) {
    const btn = g.sizeButtons()[0];
    const p = btn && thicknessProps(btn);
    if (p) { p.onChangeThickness(n); return true; }
    if (btn) lost();
    return false;
  }
  function lost() {
    if (!anySize) return;
    anySize = false;
    ps.log.warn('controls', 'Gartic\'s sizes have no onChangeThickness: only its own sizes from now on');
  }

  const hex = (rgb) => {
    const m = String(rgb).match(/\d+/g);
    return m ? '#' + m.slice(0, 3).map((v) => (+v).toString(16).padStart(2, '0')).join('').toUpperCase() : null;
  };

  // pen/engine.js may still be sending lines: tool, colour and opacity changes wait for them
  const afterLines = (fn) => (ps.pen ? ps.pen.run(fn) : fn());

  // reported until Gartic's colour input catches up (slower while lines are sending)
  let wanted = null;
  let wantedSize = null; // same for the size
  let lastPalette = null; // Gartic's swatches as they were before the paper was handed in

  ps.controls = {
    tool(cls) {
      const b = g.toolButton(cls);
      if (!b) { ps.log.warn('controls', 'Gartic has no ' + cls + ' button here'); return; }
      if (ps.pen) ps.pen.setMode('draw');
      afterLines(() => { if (b.isConnected) b.click(); });
      ps.log.info('controls', 'Tool: ' + cls);
    },
    // a pen action (line + mirrors + effect) undoes as one
    undo() {
      if (ps.pen && ps.pen.canUndo()) { ps.pen.undo(); return; }
      const b = g.toolButton('undo'); if (b) b.click();
    },
    redo() {
      if (ps.pen && ps.pen.canUndo()) { ps.pen.redo(); return; }
      const b = g.toolButton('redo'); if (b) b.click();
    },

    colour() {
      const input = g.colourInput();
      const real = input ? input.value.toUpperCase() : '#000000';
      if (wanted && real !== wanted.colour && (performance.now() < wanted.until || (ps.pen && ps.pen.busy()))) return wanted.colour;
      wanted = null;
      return real;
    },
    // handed in, Gartic paints every swatch the same faint pink: the colours from before stay
    palette() {
      if (g.handedIn() && lastPalette) return lastPalette;
      const list = g.swatches().map((s) => hex(getComputedStyle(s).backgroundColor)).filter(Boolean);
      if (!g.handedIn() && list.length) lastPalette = list;
      return list;
    },
    setColour(c) {
      const swatch = g.swatches().find((s) => hex(getComputedStyle(s).backgroundColor) === c.toUpperCase());
      if (!swatch && !g.colourInput()) { ps.log.warn('controls', 'Could not set the colour'); return; }
      wanted = { colour: c.toUpperCase(), until: performance.now() + 1500 };
      afterLines(() => {
        if (swatch) swatch.click();
        else setInput(g.colourInput(), c.toLowerCase());
        ps.emit('gartic-changed');
      });
      const recent = [c.toUpperCase(), ...ps.settings.get('recentColours').filter((x) => x !== c.toUpperCase())].slice(0, 8);
      ps.settings.set('recentColours', recent);
      ps.emit('gartic-changed');
    },

    opacity() { const i = g.opacityInput(); return i ? +i.value : 10; },
    setOpacity(v) { afterLines(() => { setInput(g.opacityInput(), v); ps.emit('gartic-changed'); }); },

    // the size picked, not the one a tapered line is going through
    size() {
      if (wantedSize && ps.pen && ps.pen.busy()) return wantedSize;
      const picked = ps.pen && ps.pen.size();
      if (picked) return picked;
      const i = g.sizeButtons().findIndex((b) => b.classList.contains('sel'));
      return i >= 0 ? g.SIZES[i] : ps.controls.customSize || g.SIZES[1];
    },
    // after pending lines too, or their rest would come out in the new size
    setSize(n) {
      wantedSize = n;
      afterLines(() => {
        wantedSize = null;
        const i = g.SIZES.indexOf(n);
        const buttons = g.sizeButtons();
        if (i >= 0 && buttons[i]) { buttons[i].click(); ps.controls.customSize = null; }
        else if (setThickness(n)) ps.controls.customSize = n;
        else { ps.log.warn('controls', 'Gartic did not take size ' + n); ps.emit('gartic-changed'); return; }
        if (ps.pen) ps.pen.pickedSize(n);
        ps.emit('gartic-changed');
      });
      ps.emit('gartic-changed');
    },
    customSize: null,
    setThickness,
    // false once Gartic turned out to take only its own sizes (no onChangeThickness)
    anySize() {
      const btn = anySize && g.sizeButtons()[0];
      if (btn && !thicknessProps(btn)) lost();
      return anySize;
    },

    // after pending lines are sent
    done() {
      const b = g.doneButton();
      if (!b) { ps.log.warn('controls', 'Could not find the Done button'); return; }
      // Gartic's Done doesn't say which turn it's for: one held past the end of its turn stays here
      const turn = ps.socket ? ps.socket.turn() : null;
      afterLines(() => {
        if (ps.socket && ps.socket.turn() !== turn) { ps.log.warn('controls', 'The turn ended before Done could go'); return; }
        if (b.isConnected) press(b);
        ps.log.info('controls', 'Done');
      });
    },
    pressing: () => pressing,
  };

  // The last press, after every question (features/confirm-done.js): it goes to Gartic marked as
  // handled, so other extensions' "are you sure?" don't ask again (they skip handled clicks).
  let pressing = false;
  function press(b) {
    pressing = true;
    try { b.click(); } finally { pressing = false; }
  }
  window.addEventListener('click', (e) => { if (pressing) e.preventDefault(); }, true);
})();
