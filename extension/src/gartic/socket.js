// Gartic's server keeps ~16 pieces per 2 s per player and silently drops the rest (still on
// screen, missing from the album): new pieces are queued under that limit, and anything sent
// after them (e.g. Done) waits too. Also reads turn starts and album pages.

(() => {
  const ps = window.PsOnGartic;

  const LIMITS = [[2600, 12], [700, 4]]; // [window ms, max new pieces]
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
  // who has pressed Done this turn: Gartic tells everyone, 42[2,15,{"user":id,"ready":bool}]
  let ready = new Set();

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

  // our pieces per turn, checked against the album later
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
        ready = new Set();
        ps.stats.add('turns');
        ps.log.info('socket', 'New turn ' + turn.turnNum);
        ps.emit('turn', turn);
      } catch (err) { ps.log.error('socket', 'Could not read the start of the turn', err); }
    } else if (d.startsWith('42[2,15,')) {
      try {
        const m = JSON.parse(d.slice(2))[2];
        if (m && m.user != null) { if (m.ready) ready.add(m.user); else ready.delete(m.user); ps.emit('ready', ready.size); }
      } catch (_) {}
    } else if (d.startsWith('42[2,9,') && d.includes('"data":')) {
      try {
        const page = JSON.parse(d.slice(2))[2];
        ps.emit('album-page', page);
        if (page && Array.isArray(page.data)) checkAlbum(page);
      } catch (err) { ps.log.error('socket', 'Could not read the album', err); }
    }
  }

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

  // highest piece id seen, so injected pieces never collide
  let maxId = 0;
  function noteId(d) {
    const m = isDraw(d) && d.match(/^42\[2,7,\{"t":-?\d+,"d":[13],"v":\[\d+,(\d+)/);
    if (m && +m[1] > maxId) maxId = +m[1];
  }

  const listening = new WeakSet();
  function listen(ws) {
    if (listening.has(ws)) return;
    listening.add(ws);
    try {
      ws.addEventListener('message', heard);
      ps.log.info('socket', 'Connected to Gartic');
    } catch (e) { ps.log.warn('socket', 'Cannot listen to this connection', e); }
  }

  // listened to from the moment Gartic opens it: a turn can start before we've sent anything
  // (it used to be caught at our first message, and a first turn's start was missed)
  try {
    const Native = window.WebSocket;
    window.WebSocket = new Proxy(Native, {
      construct(target, args, newTarget) {
        const ws = Reflect.construct(target, args, newTarget);
        try { if (/garticphone\.com/.test(String(args[0]))) listen(ws); } catch (_) {}
        return ws;
      },
    });
  } catch (e) { ps.log.warn('socket', 'Cannot watch new connections', e); }

  WebSocket.prototype.send = function (d) {
    noteId(d);
    if (socket !== this && typeof d === 'string' && d.startsWith('42')) {
      socket = this;
      listen(this);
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
    // in send order, undone pieces left out
    mine(t) {
      const pieces = turns.get(t);
      return pieces ? [...pieces.values()].map((p) => JSON.parse(p)) : [];
    },
    turnsDrawn: () => [...turns.keys()],
    maxId: () => maxId,
    recent() {
      const now = performance.now();
      return sentAt.filter((t) => now - t <= LIMITS[0][0]).length;
    },
    turn: () => turn,
    ready: () => ready.size,
  };
})();
