// A key for each tool (Settings › Tools and keys). Loaded before the pen so it comes first:
// a key we use runs our tool and stops there, any other key reaches Gartic and the pen as before.
// Gartic's own: B E L R O F are the same tools as ours, U and C its filled shapes.

(() => {
  const ps = window.PsOnGartic;
  const s = ps.settings;

  const DEFAULTS = { pen: 'B', ers: 'E', lin: 'L', curve: 'P', rect: 'R', ellipse: 'O', fil: 'F', dropper: 'I', shift: 'V', select: 'M', symmetry: 'S' };
  // undo and redo, for Gartic and for the pen
  const RESERVED = ['Z', 'X'];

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
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = letter(e);
    if (!k || ps.classic() || typing(origin(e))) return;
    if (!ps.gartic || !ps.gartic.book() || ps.gartic.screen() !== 'draw' || !ps.toolsPanel) return;
    const id = toolFor(k);
    if (!id) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!e.repeat) ps.toolsPanel.run(id);
  }, true);

  ps.keys = {
    of, set, RESERVED,
    reset: () => s.set('keys', {}),
    // the next letter goes to done(letter); Backspace gives '', Esc null; capture(null) stops
    capture: (done) => { capture = done || null; },
  };
})();
