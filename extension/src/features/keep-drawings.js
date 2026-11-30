// Keeps every drawing of the game (own, the one to describe, album), re-rendered from
// the server's pieces (gartic/render.js). In memory only.

(() => {
  const ps = window.PsOnGartic;

  const kept = [];  // { key, kind: 'mine' | 'theirs' | 'album', turn, title, by, canvas, sign }
  const prompts = new Map(); // turn -> prompt text

  // dedupe: own drawing comes back in the album
  // with the start of the last piece, so two drawings with as many pieces aren't taken for one
  const signOf = (pieces) => pieces.length + ':' + pieces[0][1] + ':' + pieces[pieces.length - 1][1] + ':' + JSON.stringify(pieces[pieces.length - 1]).slice(0, 80);

  function add(item, pieces) {
    item.sign = signOf(pieces);
    const same = kept.find((k) => k.key === item.key || k.sign === item.sign);
    if (same) {
      if (item.by && !same.by) { same.by = item.by; ps.emit('kept'); }
      return;
    }
    item.canvas = ps.render.picture(pieces);
    kept.push(item);
    ps.log.info('keep', 'Kept ' + item.key + ' (' + pieces.length + ' pieces)');
    ps.emit('kept', item);
  }

  function keepMine(except) {
    for (const t of ps.socket.turnsDrawn()) {
      if (t === except || kept.some((k) => k.key === 'mine-' + t)) continue;
      const pieces = ps.socket.mine(t);
      if (pieces.length) add({ key: 'mine-' + t, kind: 'mine', turn: t, title: prompts.get(t) || '' }, pieces);
    }
  }

  ps.on('prompt', () => {
    const turn = ps.socket.turn();
    if (!turn || ps.gartic.screen() !== 'draw') return;
    const p = ps.translate.current();
    const text = p.original || ps.gartic.headerText();
    if (text) prompts.set(turn.turnNum, text);
  });

  ps.on('turn', (turn) => {
    keepMine(turn.turnNum);
    const prev = turn.previous;
    if (prev && ps.render.isDrawing(prev.data)) {
      add({ key: 'theirs-' + turn.turnNum, kind: 'theirs', turn: turn.turnNum, title: '' }, prev.data);
    }
  });

  // a page's id starts again from 0 in every album and the event doesn't say which album:
  // a page not after the last one means another album
  let book = 0, lastId = -1;
  ps.on('album-page', (page) => {
    keepMine(null);
    if (!page) return;
    if (page.id != null) { if (page.id <= lastId) book++; lastId = page.id; }
    if (!ps.render.isDrawing(page.data)) return;
    const by = page.user && (page.user.nick || page.user.name) || '';
    add({ key: 'album-' + book + '-' + (page.id != null ? page.id : kept.length), kind: 'album', turn: null, title: '', by }, page.data);
  });

  // ----- saving -----

  const stamp = () => new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
  const fileName = (k) => 'gartic-' + stamp() + '-' + k.kind + (k.turn != null ? '-turn-' + (k.turn + 1) : '') + '-' + kept.indexOf(k) + '.png';

  function saveCanvas(canvas, name) {
    canvas.toBlob((blob) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name.endsWith('.png') ? name : 'gartic-' + stamp() + '-' + name + '.png';
      // inside our own frame: listeners on the page (another extension waiting for Gartic's file) don't see it
      (ps.ui.frame() || document.body).append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      ps.log.info('keep', 'Saved ' + a.download);
    }, 'image/png');
  }

  function copyCanvas(canvas) {
    return new Promise((resolve) => canvas.toBlob((blob) => {
      navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
        .then(() => resolve(true), (e) => { ps.log.warn('keep', 'Could not copy the picture', e); resolve(false); });
    }, 'image/png'));
  }

  const save = (k) => saveCanvas(k.canvas, fileName(k));
  const copy = (k) => copyCanvas(k.canvas);

  // spaced out: browsers drop simultaneous downloads
  async function saveAll() {
    for (const k of kept) { save(k); await new Promise((r) => setTimeout(r, 350)); }
  }

  // pages already in the album when the page loads (back after a reload) never come as events:
  // they're read from the album's state while on it. Same drawing, same sign: no double.
  function fromBook() {
    const st = ps.book && ps.book.here() ? ps.book.state() : null;
    if (!st) return;
    for (const x of st.pages) {
      if (x.type !== ps.book.TYPE.drawing || x.active === false || x.block || !ps.render.isDrawing(x.data)) continue;
      const by = x.user && (x.user.nick || x.user.name) || '';
      add({ key: 'book-' + st.bookNum + '-' + x.id, kind: 'album', turn: null, title: '', by }, x.data);
    }
  }
  setInterval(fromBook, 2000);

  function now() {
    const turn = ps.socket.turn();
    return turn ? kept.find((k) => k.key === 'theirs-' + turn.turnNum) || null : null;
  }

  ps.keep = { all: () => kept.slice(), signOf, now, save, copy, saveAll, saveCanvas, copyCanvas };
})();
