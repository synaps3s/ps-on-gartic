// Keeps every drawing of this game (own, the one to describe, album) as the server's pieces, and
// draws them (gartic/render.js) only when they're looked at, saved or copied. In memory only,
// emptied when the next game starts.

(() => {
  const ps = window.PsOnGartic;
  // a 16-player game has about 150 drawings: past this, the oldest not yours go
  const MOST = 200;
  const THUMB = 0.3;

  let kept = [];  // { key, kind: 'mine' | 'theirs' | 'album', turn, title, by, sign, pieces, under }
  let prompts = new Map(); // turn -> prompt text
  // turn -> what Gartic's 42[2,11] started it with: the drawing so far (Co-op, Missing piece,
  // Exquisite corpse) and the background; your pieces go on them
  let given = new Map();
  // the store's background (_app: 5 empties it, 23 sets it, 11 may bring it), kept across turns
  let background = null;
  const thumbs = new Map(); // kept drawing -> { url, waiting }
  let turnNow = null, lastTurn = -1;
  let book = 0, lastId = -1; // which album, and the last page seen in it
  let full = false;

  // dedupe: own drawing comes back in the album
  // with the start of the last piece, so two drawings with as many pieces aren't taken for one
  const signOf = (pieces) => pieces.length + ':' + pieces[0][1] + ':' + pieces[pieces.length - 1][1] + ':' + JSON.stringify(pieces[pieces.length - 1]).slice(0, 80);

  const picture = (k, scale = 1) => ps.render.picture(k.pieces, { scale, under: k.under });

  function forget(k) {
    const t = thumbs.get(k);
    if (t && t.url) URL.revokeObjectURL(t.url);
    thumbs.delete(k);
  }

  function add(item, pieces) {
    item.sign = signOf(pieces);
    const same = kept.find((k) => k.sign === item.sign);
    if (same) {
      if (item.by && !same.by) { same.by = item.by; ps.emit('kept'); }
      return;
    }
    // the same turn or page number with another drawing: left from a game whose start we missed
    const old = kept.findIndex((k) => k.key === item.key);
    if (old >= 0) { forget(kept[old]); kept.splice(old, 1); }
    item.pieces = pieces;
    kept.push(item);
    if (kept.length > MOST) {
      const i = Math.max(0, kept.findIndex((k) => k.kind !== 'mine'));
      forget(kept[i]);
      kept.splice(i, 1);
      if (!full) ps.log.info('keep', 'More than ' + MOST + ' drawings this game: the oldest go');
      full = true;
    }
    ps.log.info('keep', 'Kept ' + item.key + ' (' + pieces.length + ' pieces)');
    ps.emit('kept', item);
  }

  function keepMine(except) {
    for (const t of ps.socket.turnsDrawn()) {
      if (t === except || kept.some((k) => k.key === 'mine-' + t)) continue;
      const pieces = ps.socket.mine(t);
      if (!pieces.length) continue;
      const g = given.get(t) || {};
      add({ key: 'mine-' + t, kind: 'mine', turn: t, title: prompts.get(t) || '', under: g.under || null }, g.draw ? [...g.draw, ...pieces] : pieces);
    }
  }

  function reset() {
    for (const k of kept) forget(k);
    kept = [];
    prompts = new Map();
    given = new Map();
    background = null;
    book = 0;
    lastId = -1;
    turnNow = null;
    lastTurn = -1;
    full = false;
    ps.emit('kept');
  }

  // a new game: Gartic counts turns and albums from 0 again
  ps.on('game', reset);

  ps.on('prompt', () => {
    const turn = ps.socket.turn();
    if (!turn || ps.gartic.screen() !== 'draw') return;
    const p = ps.translate.current();
    const text = p.original || ps.gartic.headerText();
    if (text) prompts.set(turn.turnNum, text);
  });

  ps.on('turn', (turn) => {
    // turns only go up in a game: a lower one is the next game
    if (turn.turnNum < lastTurn) reset();
    lastTurn = turn.turnNum;
    turnNow = turn;
    if ('background' in turn) background = ps.render.isDrawing(turn.background) ? turn.background : null;
    const draw = ps.render.isDrawing(turn.draw) ? turn.draw : null;
    if (draw || background) given.set(turn.turnNum, { draw, under: background });
    keepMine(turn.turnNum);
    const prev = turn.previous;
    if (prev && ps.render.isDrawing(prev.data)) {
      add({ key: 'theirs-' + turn.turnNum, kind: 'theirs', turn: turn.turnNum, title: '' }, prev.data);
    }
  });

  ps.on('background', (bg) => {
    background = ps.render.isDrawing(bg) ? bg : null;
    if (lastTurn < 0) return;
    const g = given.get(lastTurn) || { draw: null };
    given.set(lastTurn, { ...g, under: background });
  });

  // in the games on a background the album shows it under every drawing but itself
  function backgroundFor(pieces) {
    const st = ps.book && ps.book.here() ? ps.book.state() : null;
    const bg = st && st.onBackground && ps.render.isDrawing(st.background) ? st.background : null;
    return bg && signOf(bg) !== signOf(pieces) ? bg : null;
  }

  // a page's id starts again from 0 in every album and the event doesn't say which album:
  // a page not after the last one means another album
  ps.on('album-page', (page) => {
    keepMine(null);
    if (!page) return;
    if (page.id != null) { if (page.id <= lastId) book++; lastId = page.id; }
    if (!ps.render.isDrawing(page.data)) return;
    const by = page.user && (page.user.nick || page.user.name) || '';
    add({ key: 'album-' + book + '-' + (page.id != null ? page.id : kept.length), kind: 'album', turn: null, title: '', by, under: backgroundFor(page.data) }, page.data);
  });

  // a small PNG of a kept drawing in img, made the first time it's shown
  function thumb(k, img) {
    let t = thumbs.get(k);
    if (!t) {
      t = { url: '', waiting: [] };
      thumbs.set(k, t);
      picture(k, THUMB).toBlob((blob) => {
        if (thumbs.get(k) !== t || !blob) return;
        t.url = URL.createObjectURL(blob);
        for (const x of t.waiting) x.src = t.url;
        t.waiting = [];
      }, 'image/png');
    }
    if (t.url) img.src = t.url;
    else t.waiting.push(img);
    return img;
  }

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

  const save = (k) => saveCanvas(picture(k), fileName(k));
  const copy = (k) => copyCanvas(picture(k));

  // spaced out: browsers drop simultaneous downloads
  async function saveAll() {
    for (const k of kept.slice()) { save(k); await new Promise((r) => setTimeout(r, 350)); }
  }

  // pages already in the album when the page loads (back after a reload) never come as events:
  // they're read from the album's state while on it. Same drawing, same sign: no double.
  function fromBook() {
    const st = ps.book && ps.book.here() ? ps.book.state() : null;
    if (!st) return;
    for (const x of st.pages) {
      if (x.type !== ps.book.TYPE.drawing || x.active === false || x.block || !ps.render.isDrawing(x.data)) continue;
      const by = x.user && (x.user.nick || x.user.name) || '';
      add({ key: 'book-' + st.bookNum + '-' + x.id, kind: 'album', turn: null, title: '', by, under: backgroundFor(x.data) }, x.data);
    }
  }
  setInterval(fromBook, 2000);

  // the drawing to describe now: found by what it is, not by its turn's number
  function now() {
    const prev = turnNow && turnNow.previous;
    if (!prev || !ps.render.isDrawing(prev.data)) return null;
    const sign = signOf(prev.data);
    return kept.find((k) => k.sign === sign) || null;
  }

  ps.keep = { all: () => kept.slice(), signOf, now, picture, thumb, save, copy, saveAll, saveCanvas, copyCanvas, MOST };
})();
