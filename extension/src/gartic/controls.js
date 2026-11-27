// Our buttons don't draw anything themselves: they press Gartic's own
// buttons for you (hidden while our screen is on), so Gartic stays in
// charge of the drawing and nothing about the game changes.

(() => {
  const ps = window.PsOnGartic;
  const g = ps.gartic;
  const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;

  // Change an input the way typing in it would, so Gartic notices
  function setInput(input, value) {
    if (!input) return false;
    setValue.call(input, String(value));
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }

  // Gartic's size buttons stop at 36, but what's behind them takes any
  // size. We find that through React's data on one of the buttons.
  function setThickness(n) {
    const btn = g.sizeButtons()[0];
    const key = btn && Object.keys(btn).find((k) => k.startsWith('__reactFiber$'));
    for (let f = key && btn[key], i = 0; f && i < 20; f = f.return, i++) {
      const p = f.memoizedProps;
      if (p && typeof p.onChangeThickness === 'function') { p.onChangeThickness(n); return true; }
    }
    return false;
  }

  const hex = (rgb) => {
    const m = String(rgb).match(/\d+/g);
    return m ? '#' + m.slice(0, 3).map((v) => (+v).toString(16).padStart(2, '0')).join('').toUpperCase() : null;
  };

  ps.controls = {
    tool(cls) {
      const b = g.toolButton(cls);
      if (!b) { ps.log.warn('controls', 'Gartic has no ' + cls + ' button here'); return; }
      b.click();
      ps.log.info('controls', 'Tool: ' + cls);
    },
    undo() { const b = g.toolButton('undo'); if (b) b.click(); },
    redo() { const b = g.toolButton('redo'); if (b) b.click(); },

    colour() {
      const input = g.colourInput();
      return input ? input.value.toUpperCase() : '#000000';
    },
    palette: () => g.swatches().map((s) => hex(getComputedStyle(s).backgroundColor)).filter(Boolean),
    setColour(c) {
      const swatch = g.swatches().find((s) => hex(getComputedStyle(s).backgroundColor) === c.toUpperCase());
      if (swatch) swatch.click();
      else if (!setInput(g.colourInput(), c.toLowerCase())) { ps.log.warn('controls', 'Could not set the colour'); return; }
      const recent = [c.toUpperCase(), ...ps.settings.get('recentColours').filter((x) => x !== c.toUpperCase())].slice(0, 8);
      ps.settings.set('recentColours', recent);
      ps.emit('gartic-changed');
    },

    opacity() { const i = g.opacityInput(); return i ? +i.value : 10; },
    setOpacity(v) { setInput(g.opacityInput(), v); ps.emit('gartic-changed'); },

    size() {
      const i = g.sizeButtons().findIndex((b) => b.classList.contains('sel'));
      return i >= 0 ? g.SIZES[i] : ps.controls.customSize || g.SIZES[1];
    },
    setSize(n) {
      const i = g.SIZES.indexOf(n);
      const buttons = g.sizeButtons();
      if (i >= 0 && buttons[i]) { buttons[i].click(); ps.controls.customSize = null; }
      else if (setThickness(n)) ps.controls.customSize = n;
      else { ps.log.warn('controls', 'Gartic did not take size ' + n); return; }
      ps.emit('gartic-changed');
    },
    customSize: null,

    done() {
      const b = g.doneButton();
      if (b) { b.click(); ps.log.info('controls', 'Done'); } else ps.log.warn('controls', 'Could not find the Done button');
    },
  };
})();
