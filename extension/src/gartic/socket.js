// Gartic's connection to its server.
//
// Gartic's server keeps about 16 pieces every 2 seconds from each player
// and quietly throws away the rest (a piece is one line, shape or bucket
// fill). Those pieces are still on your screen, but missing from the
// album. So every piece waits here until it can go out safely under that
// limit, in order, and anything sent after it (like Done) waits too.
//
// It also listens: the start of each turn says what the previous player
// wrote, and at the end the album says which of our pieces made it.

(() => {
  const ps = window.PsOnGartic;

  const LIMITS = [[2600, 12], [700, 4]]; // [milliseconds, at most this many new pieces]
  const isDraw = (d) => typeof d === 'string' && d.startsWith('42[2,7,');
  const isNewPiece = (d) => isDraw(d) && /^42\[2,7,\{"t":-?\d+,"d":1,/.test(d);
  const isPing = (d) => d === '2' || d === '3';

  const originalSend = WebSocket.prototype.send;
  const sentAt = [];
  const queue = [];
  let timer = null;
  let socket = null;

  const turns = new Map(); // turn number -> Map(piece id -> piece as text)
  let turn = null;

  function wait() {
    const now = performance.now();
    while (sentAt.length && now - sentAt[0] > LIMITS[0][0]) sentAt.shift();
    let ms = 0;
    for (const [span, most] of LIMITS) {
      if (sentAt.length >= most) ms = Math.max(ms, sentAt[sentAt.length - most] + span - now);
    }
    return Math.max(0, ms);
  }

  function goOut(ws, d) {
    if (ws.readyState !== 1) { ps.log.warn('socket', 'Connection closed, a message was not sent'); return; }
    if (isNewPiece(d)) { sentAt.push(performance.now()); ps.stats.add('pieces sent'); }
    if (isDraw(d)) remember(d);
    ps.stats.add('messages sent');
    ps.stats.add('bytes sent', d.length);
    originalSend.call(ws, d);
  }

  function pump() {
    if (timer) return;
    while (queue.length) {
      const [ws, d, since] = queue[0];
      const ms = isNewPiece(d) ? wait() : 0;
      if (ms > 0) {
        timer = setTimeout(() => { timer = null; pump(); }, ms + 5);
        ps.emit('sending', queue.length);
        return;
      }
      queue.shift();
      ps.stats.max('longest wait (ms)', Math.round(performance.now() - since));
      goOut(ws, d);
    }
    ps.emit('sending', 0);
  }

  // Keep our pieces of this turn, to check them against the album later
  function remember(d) {
    try {
      const m = JSON.parse(d.slice(2))[2];
      if (!turns.has(m.t)) turns.set(m.t, new Map());
      const mine = turns.get(m.t);
      if (m.d === 2) mine.delete(m.v);
      else if (Array.isArray(m.v)) mine.set(m.v[1], JSON.stringify(m.v));
    } catch (_) {}
  }

  function heard(e) {
    const d = e.data;
    if (typeof d !== 'string') return;
    ps.stats.add('messages received');
    if (d.startsWith('42[2,11,')) {
      try {
        turn = JSON.parse(d.slice(2))[2];
        ps.stats.add('turns');
        ps.log.info('socket', 'New turn ' + turn.turnNum);
        ps.emit('turn', turn);
      } catch (err) { ps.log.error('socket', 'Could not read the start of the turn', err); }
    } else if (d.startsWith('42[2,9,') && d.includes('"data":[')) {
      try { checkAlbum(JSON.parse(d.slice(2))[2]); } catch (err) { ps.log.error('socket', 'Could not read the album', err); }
    }
  }

  // One drawing of the album: if it's one of ours, how many pieces made it?
  function checkAlbum(page) {
    if (!page || !Array.isArray(page.data) || !page.data.length) return;
    const there = new Set(page.data.map((p) => JSON.stringify(p)));
    for (const [t, mine] of turns) {
      if (mine.size < 3) continue;
      let kept = 0;
      for (const piece of mine.values()) if (there.has(piece)) kept++;
      if (kept < mine.size / 2) continue;
      const missing = mine.size - kept;
      ps.stats.set('album: last check', kept + ' / ' + mine.size);
      ps.stats.add('album: pieces missing', missing);
      if (missing) ps.log.warn('socket', 'Album check: ' + missing + ' of ' + mine.size + ' pieces of turn ' + t + ' are missing');
      else ps.log.info('socket', 'Album check: all ' + mine.size + ' pieces of turn ' + t + ' are there');
      turns.delete(t);
      return;
    }
  }

  WebSocket.prototype.send = function (d) {
    if (socket !== this && typeof d === 'string' && d.startsWith('42')) {
      socket = this;
      try {
        this.addEventListener('message', heard);
        ps.log.info('socket', 'Connected to Gartic');
      } catch (e) { ps.log.warn('socket', 'Cannot listen to this connection', e); }
    }
    if (isPing(d)) return originalSend.call(this, d);
    if (queue.length || (isNewPiece(d) && wait() > 0)) {
      queue.push([this, d, performance.now()]);
      ps.stats.max('most waiting at once', queue.length);
      pump();
      return undefined;
    }
    goOut(this, d);
    return undefined;
  };

  ps.socket = {
    waiting: () => queue.length,
    turn: () => turn,
  };
})();
