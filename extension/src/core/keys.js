// A key for each tool (Settings › Tools and keys). Loaded before the pen so it comes first:
// a key we use runs our tool and stops there, any other key reaches Gartic and the pen as before.
// Gartic's own: B E L R O F are the same tools as ours, U and C its filled shapes.

(() => {
  const ps = window.PsOnGartic;
  const s = ps.settings;

  const DEFAULTS = { pen: 'B', ers: 'E', lin: 'L', curve: 'P', rect: 'R', ellipse: 'O', fil: 'F', lasso: 'A', gradient: 'D', shapes: 'T', dropper: 'I', shift: 'V', select: 'M', symmetry: 'S', light: 'G', flipnote: 'K' };
  // Z undo, for Gartic and for the pen; X (as in Photoshop) and Q swap colours
  const RESERVED = ['Z', 'X', 'Q'];

  let capture = null;

  const origin = (e) => (e.composedPath ? e.composedPath()[0] : e.target);
  const typing = (t) => !!t && (t.isContentEditable || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' ||
    (t.tagName === 'INPUT' && !/^(color|range|checkbox|radio|button|file|submit|reset)$/i.test(t.type)));
  const letter = (e) => (/^Key[A-Z]$/.test(e.code) ? e.code.slice(3) : null);

  function of(id) {
    const saved = s.get('keys') || {};
    return id in saved ? saved[id] : DEFAULTS[id] || '';
  }

  function ids() {
    return [...new Set([...Object.keys(DEFAULTS), ...Object.keys(s.get('keys') || {}), ...(ps.toolsPanel ? ps.toolsPanel.ids() : [])])];
  }

  const toolFor = (key) => ids().find((id) => of(id) === key) || null;

  // a key belongs to one tool: whoever had it is left without
  function set(id, key) {
    const saved = { ...(s.get('keys') || {}) };
    if (key) for (const other of ids()) if (other !== id && of(other) === key) saved[other] = '';
    saved[id] = key;
    s.set('keys', saved);
  }

  // Artist Tools listens on body and ignores Cmd/Ctrl: on our drawing screen its keys stop here and
  // Gartic's own still get through; H (the frame before's eye) is pressed once, not by both
  function artistKeys(e) {
    if (!s.get('extArtistKeys') || !ps.others || !ps.others.here('artist')) return false;
    if (ps.classic() || typing(origin(e)) || ps.elsewhere(e) || !ps.gartic || !ps.gartic.book()) return false;
    const k = letter(e), plain = !e.ctrlKey && !e.metaKey && !e.altKey;
    if ((e.ctrlKey || e.metaKey) && k && k !== 'A' && k !== 'Z') { e.stopPropagation(); return true; }
    if (plain && !e.shiftKey && (e.code === 'BracketLeft' || e.code === 'BracketRight') && !s.get('colourKeys')) { e.stopPropagation(); return true; }
    if (plain && k === 'H' && !e.shiftKey && !toolFor('H') && ps.gartic.toolButton('hide')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat) ps.pen.run(() => { const b = ps.gartic.toolButton('hide'); if (b) b.click(); });
      return true;
    }
    return false;
  }

  window.addEventListener('keydown', (e) => {
    if (!e.isTrusted) return;
    if (capture) {
      e.preventDefault();
      e.stopImmediatePropagation();
      const k = letter(e);
      const done = capture;
      if (e.key === 'Escape') { capture = null; done(null); }
      else if (e.key === 'Backspace' || e.key === 'Delete') { capture = null; done(''); }
      else if (k && !RESERVED.includes(k) && !e.ctrlKey && !e.metaKey && !e.altKey) { capture = null; done(k); }
      return;
    }
    if (artistKeys(e)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (ps.classic() || typing(origin(e)) || ps.elsewhere(e) || !ps.gartic || !ps.gartic.book() || ps.gartic.screen() !== 'draw' || !ps.toolsPanel) return;
    // Shift + [ and ] turn the paper, Shift + 0 puts it straight, Shift + M mirrors the view (gartic/rotate.js)
    if (e.shiftKey && ['BracketLeft', 'BracketRight', 'Digit0', 'KeyM'].includes(e.code) && ps.rotate) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.code === 'KeyM') { if (!e.repeat) ps.rotate.mirror(); }
      else if (e.code === 'Digit0') ps.rotate.reset(); else ps.rotate.by(e.code === 'BracketLeft' ? -15 : 15);
      return;
    }
    // , and . the frame before and the one after, with Flip note on: as printed on the key, not
    // where it is (AZERTY has , where QWERTY has M)
    if ((e.key === ',' || e.key === '.') && !e.ctrlKey && !e.metaKey && !e.altKey && ps.flipnote && ps.flipnote.on()) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.key === ',') ps.flipnote.prev(); else ps.flipnote.next();
      return;
    }
    if (s.get('colourKeys') && colourKey(e)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    const k = letter(e);
    if (!k) return;
    const id = toolFor(k);
    if (!id) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!e.repeat) ps.toolsPanel.run(id);
  }, true);

  // colours: X or Q the one before (again: back), Shift + 1-8 the recent ones, [ and ] along the
  // palette. Off in the settings, X is Gartic's redo again (Ctrl + Shift + Z is, either way)
  function colourKey(e) {
    const now = ps.controls.colour().toUpperCase();
    const recent = s.get('recentColours') || [];
    let to = null;
    if (e.code === 'KeyX' || (e.code === 'KeyQ' && !e.shiftKey)) {
      to = recent.find((c) => c !== now) || null;
      // a colour that came from Gartic (a new turn, its dropper) is the one to come back to
      if (to && !e.repeat && recent[0] !== now) s.set('recentColours', [now, ...recent.filter((c) => c !== now)].slice(0, 8));
    } else if (e.shiftKey && /^Digit[1-8]$/.test(e.code)) to = recent[+e.code.slice(5) - 1] || null;
    else if (!e.shiftKey && (e.code === 'BracketLeft' || e.code === 'BracketRight')) {
      const list = ps.palettes.current(ps.sidePanel ? ps.sidePanel.FALLBACK : []).c.map((c) => c.toUpperCase());
      if (!list.length) return true;
      const i = list.indexOf(now);
      const step = e.code === 'BracketRight' ? 1 : -1;
      to = list[i < 0 ? (step > 0 ? 0 : list.length - 1) : (i + step + list.length) % list.length];
    } else return false;
    if (to && !e.repeat) ps.controls.setColour(to);
    return true;
  }

  ps.keys = {
    of, set, RESERVED,
    reset: () => s.set('keys', {}),
    // the next letter goes to done(letter); Backspace gives '', Esc null; capture(null) stops
    capture: (done) => { capture = done || null; },
  };
})();
