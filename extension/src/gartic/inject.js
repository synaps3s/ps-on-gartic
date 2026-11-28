// Adds a piece to Gartic's drawing the way its bucket does: setData (rendered, undoable) and
// emit(1, piece) with the next id. data/setData/emit are React props above the canvas.
// Used by the painting brushes (bucket-fill pieces).

(() => {
  const ps = window.PsOnGartic;
  const NEW_PIECE = 1;

  function props() {
    const c = ps.gartic.canvas();
    const key = c && Object.keys(c).find((k) => k.startsWith('__reactFiber$'));
    for (let f = key && c[key], i = 0; f && i < 40; f = f.return, i++) {
      const p = f.memoizedProps;
      if (p && typeof p.setData === 'function' && typeof p.emit === 'function' && Array.isArray(p.data)) return p;
    }
    return null;
  }

  // piece without its id: [tool, [colour, opacity], ...]; returns the id or null
  function add(tool, ...rest) {
    const p = props();
    if (!p) { ps.log.warn('inject', 'Could not find Gartic\'s drawing to add a piece to'); return null; }
    const last = p.data.length ? p.data[p.data.length - 1][1] : 0;
    const id = Math.max(ps.socket.maxId(), last) + 1;
    const piece = [tool, id, ...rest];
    p.setData((d) => [...d, piece]);
    p.emit(NEW_PIECE, piece);
    return id;
  }

  // a whole piece [tool, any id, look, ...data], however long: no spreading into arguments, which
  // a big fill (tens of thousands of numbers) overflows
  function piece(pc) {
    const p = props();
    if (!p) { ps.log.warn('inject', 'Could not find Gartic\'s drawing to add a piece to'); return null; }
    const last = p.data.length ? p.data[p.data.length - 1][1] : 0;
    const id = Math.max(ps.socket.maxId(), last) + 1;
    const out = pc.slice();
    out[1] = id;
    p.setData((d) => d.concat([out]));
    p.emit(NEW_PIECE, out);
    return id;
  }

  // pieces in Gartic's drawing now (null if it can't be read)
  const count = () => { const p = props(); return p ? p.data.length : null; };

  ps.inject = { add, piece, count, ready: () => !!props() };
})();
