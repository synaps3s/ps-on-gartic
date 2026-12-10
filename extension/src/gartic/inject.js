// Adds a piece to Gartic's drawing the way its bucket does: setData (rendered, undoable) and
// emit(1, piece) with the next id. data/setData/emit are React props above the canvas.
// Used by the painting brushes (bucket-fill pieces).
//
// Gartic numbers its own pieces with a counter of its canvas (draw-*.js: [tool, g.current++, ...]),
// raised to the last piece's id + 1 whenever data changes (an effect on l.data). Its data is React
// state and its socket sends one message per tick, so neither has our pieces yet when several are
// added in a row: ids come from a counter of ours, above all of them. Once our last piece is
// rendered, Gartic's counter goes on past it.

(() => {
  const ps = window.PsOnGartic;
  const NEW_PIECE = 1;
  const isCanvas = (p) => typeof p.setData === 'function' && typeof p.emit === 'function' && Array.isArray(p.data);

  // the current copy of the fiber, not the one the element points to (gartic/lobby.js)
  function props() {
    const c = ps.gartic.canvas();
    return c && ps.lobby ? ps.lobby.propsOf(c, isCanvas, 40) : null;
  }

  let last = 0;
  function nextId(p) {
    let top = Math.max(last, ps.socket.maxId());
    for (const pc of p.data) if (pc[1] > top) top = pc[1];
    last = top + 1;
    return last;
  }

  // piece without its id: [tool, [colour, opacity], ...]; returns the id or null
  function add(tool, ...rest) {
    const p = props();
    if (!p) { ps.log.warn('inject', 'Could not find Gartic\'s drawing to add a piece to'); return null; }
    const id = nextId(p);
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
    const id = nextId(p);
    const out = pc.slice();
    out[1] = id;
    p.setData((d) => d.concat([out]));
    p.emit(NEW_PIECE, out);
    return id;
  }

  // pieces in Gartic's drawing now (null if it can't be read)
  const count = () => { const p = props(); return p ? p.data.length : null; };

  // the drawing's count and newest piece: changes when Gartic's drawing does
  const stamp = () => { const p = props(); if (!p) return ''; const last = p.data[p.data.length - 1]; return p.data.length + ':' + (last ? last[1] : ''); };

  ps.inject = { add, piece, count, stamp, ready: () => !!props() };
})();
