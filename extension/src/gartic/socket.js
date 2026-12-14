// Gartic's server keeps ~16 pieces per 2 s per player and silently drops the rest (still on
// screen, missing from the album): new pieces are queued under that limit, and anything sent
// after them (e.g. Done) waits too. What waits belongs to a turn and a connection: a turn's
// leftovers are dropped when it's over, and after a reconnection they go out on the new
// connection once Gartic is back in. Also reads turn starts, new games and album pages.

(() => {
  const ps = window.PsOnGartic;

  const LIMITS = [[2600, 12], [700, 4]]; // [window ms, max new pieces]
  // a new piece waits while the browser still has this much to upload: behind one big fill on a
  // slow line, pieces spaced out here would reach the server all at once
  const BACKLOG = 32 * 1024;
  const CONFIRM_MS = 1000;  // after a reconnection, longest wait for the server to answer the join
  const GIVE_UP_MS = 60000; // no connection for this long: what's waiting is lost
  const MAX_KEPT = 8e6;     // characters of our pieces kept for the album check and the kept drawings
  const TURN_SCREENS = [3, 4, 5, 9]; // _app: first sentence, write, draw, reply

  const isDraw = (d) => typeof d === 'string' && d.startsWith('42[2,7,');
  const isNewPiece = (d) => isDraw(d) && /^42\[2,7,\{"t":-?\d+,"d":1,/.test(d);
  const isPing = (d) => d === '2' || d === '3';
  // 42[2,7,{t,d:2,v:id}] undoes a piece; d 1 starts one (or redoes it), d 3 finishes it
  const undoOf = (d) => { const m = /^42\[2,7,\{"t":(-?\d+),"d":2,"v":(\d+)\}/.exec(d); return m ? m[1] + ':' + m[2] : null; };
  const pieceOf = (d) => { const m = /^42\[2,7,\{"t":(-?\d+),"d":[13],"v":\[\d+,(\d+)/.exec(d); return m ? m[1] + ':' + m[2] : null; };
  // on "connect" Gartic joins (_app: m.emit(1 | 3 | 5 | 8, ...)); all it sends after is 42[2,...
  const isJoin = (d) => d.startsWith('42[') && !d.startsWith('42[2,');
  const isReady = (d) => d.startsWith('42[2,15,');
  // pieces (7) and texts (6) say which turn they're for, Done (15) doesn't
  const turnOf = (d) => { const m = /^42\[2,[67],\{"t":(-?\d+)/.exec(d); return m ? +m[1] : null; };
  // another site's connection (another extension's) is left alone; the tests' fakes have no url
  const foreign = (ws) => { try { return !/garticphone\.com/.test(ws.url); } catch (_) { return false; } };
  const backlog = (ws) => { try { return ws.bufferedAmount || 0; } catch (_) { return 0; } };
  const open = (ws) => !!ws && ws.readyState === 1;

  const originalSend = WebSocket.prototype.send;
  const sentAt = [];
  const queue = []; // { ws, d, since, kind: 'turn' | 'ready' | null, t }
  let timer = null;
  let giveUp = null;
  let socket = null; // the connection Gartic sends on now
  let hold = null;   // { ws, probe, timer }: a new connection, what's waiting stays till Gartic is back in
  const losses = { dropped: 0, late: 0, missing: 0, last: 0 };

  const turns = new Map(); // turn number -> Map(piece id -> piece as text)
  let kept = 0;            // characters in turns
  let turn = null;
  let fresh = false; // a game began, no turn of it yet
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
    if (isNewPiece(d)) { sentAt.push(performance.now()); ps.stats.add('pieces sent'); }
    if (isDraw(d)) remember(d);
    ps.stats.add('messages sent');
    ps.stats.add('bytes sent', d.length);
    originalSend.call(ws, d);
  }

  // Gartic's store: the turn and screen it's on, also when the join's answer came by polling
  function garticState() {
    const el = document.getElementById('content');
    const p = el && ps.lobby && ps.lobby.propsOf(el, (x) => x.value && x.value.data && 'turnNum' in x.value.data, 10);
    return p ? p.value.data : null;
  }

  function item(ws, d) {
    const at = { ws, d, since: performance.now(), kind: null, t: null };
    const t = turnOf(d);
    if (t !== null) { at.kind = 'turn'; at.t = t; } else if (isReady(d)) {
      const g = garticState();
      at.kind = 'ready';
      at.t = g && g.turnNum != null ? +g.turnNum : turn ? turn.turnNum : null;
    }
    return at;
  }

  // its own connection while that's open; after that the one Gartic is back in on
  function target(it) {
    if (hold && (it.ws === hold.ws || !open(it.ws))) return null;
    if (open(it.ws)) return it.ws;
    return open(socket) ? socket : null;
  }

  function pump() {
    if (timer) return;
    while (queue.length) {
      const it = queue[0];
      const ws = target(it);
      if (!ws) { stalled(); return; }
      if (giveUp) { clearTimeout(giveUp); giveUp = null; }
      let ms = isNewPiece(it.d) ? wait() : 0;
      if (!ms && isNewPiece(it.d) && backlog(ws) > BACKLOG) {
        ms = 40;
        ps.stats.max('largest upload backlog (KB)', Math.round(backlog(ws) / 1024));
      }
      if (ms > 0) {
        timer = setTimeout(() => { timer = null; pump(); }, ms + 5);
        ps.emit('sending', queue.length);
        return;
      }
      queue.shift();
      ps.stats.max('longest wait (ms)', Math.round(performance.now() - it.since));
      goOut(ws, it.d);
    }
    ps.emit('sending', 0);
  }

  function stalled() {
    ps.emit('sending', queue.length);
    if (giveUp) return;
    giveUp = setTimeout(() => {
      giveUp = null;
      if (!queue.length || target(queue[0])) { pump(); return; }
      endHold();
      drop(() => true, 'No connection to Gartic for a minute');
    }, GIVE_UP_MS);
  }

  function lost(dropped, missing, message, late = 0) {
    losses.dropped += dropped;
    losses.late += late;
    losses.missing += missing;
    losses.last = Date.now();
    ps.log.warn('socket', message);
    ps.emit('pieces-lost', { dropped, late, missing });
  }

  // late: the turn was over (drawing till the last second), not a connection gone wrong
  function drop(test, why, late = false) {
    const gone = queue.filter(test);
    if (!gone.length) return;
    const stay = queue.filter((it) => !test(it));
    queue.length = 0;
    for (const it of stay) queue.push(it);
    // a line is one piece and its points: the pieces are what's counted as lost
    const pieces = gone.filter((it) => isNewPiece(it.d)).length;
    const done = gone.some((it) => it.kind === 'ready');
    ps.stats.add('messages dropped', gone.length);
    lost(late ? 0 : pieces, 0, why + ': ' + gone.length + ' waiting messages not sent (' + pieces + ' pieces' + (done ? ', Done' : '') + ')', late ? pieces : 0);
    ps.emit('sending', queue.length);
  }

  // undone while still waiting (a big fill, a gradient): the server never had it, so neither the
  // piece nor its undo goes out, and what's behind them doesn't wait for them
  function cancel(d) {
    const key = undoOf(d);
    if (!key || !queue.some((it) => isNewPiece(it.d) && pieceOf(it.d) === key)) return false;
    const stay = queue.filter((it) => pieceOf(it.d) !== key);
    queue.length = 0;
    for (const it of stay) queue.push(it);
    ps.stats.add('pieces undone before they went out');
    // the wait was for the piece that's gone
    if (timer) { clearTimeout(timer); timer = null; }
    pump();
    return true;
  }

  // ----- reconnecting -----
  // socket.io opens a new engine.io connection: polling first, '40' and Gartic's rejoin
  // (42[3,uuid,code,...]) usually go by XHR, then a new WebSocket upgrades ('2probe', '5').
  // What's waiting was given to the old WebSocket: it goes on the new one, but only once the
  // server has Gartic back (its answer on this connection, or a moment after the upgrade or the
  // join), and not if the turn changed meanwhile.

  function switchTo(ws) {
    socket = ws;
    listen(ws);
    if (hold && hold.ws !== ws) endHold();
    if (!hold && queue.some((it) => !open(it.ws))) {
      hold = { ws, probe: false, timer: 0 };
      ps.log.info('socket', 'New connection: ' + queue.length + ' messages wait for Gartic to join again');
    }
  }

  // Gartic is on it: upgrade done, the join went out, or game messages on one that's no upgrade
  function seen(ws, d) {
    if (!hold || hold.ws !== ws) return;
    if (d === '2probe') hold.probe = true;
    else if (d === '5' || isJoin(d) || (!hold.probe && d.startsWith('42'))) {
      if (!hold.timer) hold.timer = setTimeout(() => release(null), CONFIRM_MS);
    }
  }

  function endHold() {
    if (!hold) return;
    clearTimeout(hold.timer);
    hold = null;
  }

  // state: the server's answer to the join, when it came on this connection
  function release(state) {
    if (!hold) return;
    endHold();
    const now = state || garticState();
    if (now && now.screen != null && !TURN_SCREENS.includes(+now.screen)) {
      drop((it) => !!it.kind, 'Back in after the turns were over');
    } else if (now && now.turnNum != null) {
      drop((it) => !!it.kind && it.t !== null && it.t !== +now.turnNum, 'Back in on turn ' + now.turnNum + ', they were for another');
    }
    ps.log.info('socket', 'Back in: ' + queue.length + ' waiting messages go out');
    pump();
  }

  function confirmed(d) {
    let state = null;
    if (d.startsWith('42[1,')) {
      try {
        const m = JSON.parse(d.slice(2))[1];
        if (m && typeof m === 'object') state = m.error ? { screen: 0 } : m;
      } catch (_) {}
    }
    release(state);
  }

  // ----- what we sent, per turn -----

  function forget(t) {
    const mine = turns.get(t);
    if (!mine) return;
    for (const p of mine.values()) kept -= p.length;
    turns.delete(t);
  }

  // our pieces per turn, checked against the album later
  function remember(d) {
    try {
      const m = JSON.parse(d.slice(2))[2];
      const key = m.d === 2 ? m.v : Array.isArray(m.v) ? m.v[1] : undefined;
      if (key === undefined) return;
      if (!turns.has(m.t)) turns.set(m.t, new Map());
      const mine = turns.get(m.t);
      const old = mine.get(key);
      if (old) kept -= old.length;
      if (m.d === 2) mine.delete(key);
      else { const text = JSON.stringify(m.v); mine.set(key, text); kept += text.length; }
      if (kept > MAX_KEPT) trim(m.t);
    } catch (_) {}
  }

  // the oldest turns go first, never the one being drawn: only their album check is missed
  function trim(now) {
    for (const t of [...turns.keys()]) {
      if (kept <= MAX_KEPT) return;
      if (t === now) continue;
      forget(t);
      ps.log.info('socket', 'Too much kept in memory: the pieces of turn ' + t + ' are forgotten');
    }
  }

  function newGame() {
    ps.log.info('socket', 'New game');
    ps.stats.add('games');
    ps.emit('game');
    turns.clear();
    kept = 0;
  }

  function heard(e) {
    const d = e.data;
    if (typeof d !== 'string') return;
    ps.stats.add('messages received');
    if (d.startsWith('42[2,11,')) {
      try {
        const next = JSON.parse(d.slice(2))[2];
        drop((it) => it.kind === 'ready' || (it.kind === 'turn' && it.t !== next.turnNum), 'Turn ' + next.turnNum + ' began', true);
        // a lower turn is the next game, its start (42[2,5) came some other way
        if (turn && next.turnNum < turn.turnNum && !fresh) newGame();
        fresh = false;
        turn = next;
        ready = new Set();
        ps.stats.add('turns');
        ps.log.info('socket', 'New turn ' + turn.turnNum);
        ps.emit('turn', turn);
      } catch (err) { ps.log.error('socket', 'Could not read the start of the turn', err); }
    } else if (/^42\[2,(5|20|24|35|38)[,\]]/.test(d)) {
      // _app: 5 a new game (turn and album back to 0), 20 lobby, 24 album, 35 scores, 38 moderation
      drop((it) => !!it.kind, 'The turn is over', true);
      if (d.startsWith('42[2,5,')) { newGame(); fresh = true; }
    } else if (d.startsWith('42[2,23,')) {
      // _app event 23 sets the store's background, to null when it has none
      try { const m = JSON.parse(d.slice(2))[2]; ps.emit('background', (m && m.background) || null); } catch (err) { ps.log.error('socket', 'Could not read event 23', err); }
    } else if (d.startsWith('42[2,25')) {
      // the clock starts now, in speeds 4, 6 and 7 (7, Masterpiece: the host's Done)
      ps.emit('clock');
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
    if (hold && e.currentTarget === hold.ws && d.startsWith('42')) confirmed(d);
  }

  function checkAlbum(page) {
    if (!page || !Array.isArray(page.data) || !page.data.length) return;
    const there = new Set(page.data.map((p) => JSON.stringify(p)));
    for (const [t, mine] of turns) {
      if (mine.size < 3) continue;
      let found = 0;
      for (const piece of mine.values()) if (there.has(piece)) found++;
      if (found < mine.size / 2) continue;
      const missing = mine.size - found;
      ps.stats.set('album: last check', found + ' / ' + mine.size);
      ps.stats.add('album: pieces missing', missing);
      if (missing) lost(0, missing, 'Album check: ' + missing + ' of ' + mine.size + ' pieces of turn ' + t + ' are missing');
      else ps.log.info('socket', 'Album check: all ' + mine.size + ' pieces of turn ' + t + ' are there');
      forget(t);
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
    if (typeof d !== 'string' || foreign(this)) return originalSend.call(this, d);
    noteId(d);
    if (this !== socket) switchTo(this);
    if (isPing(d)) return originalSend.call(this, d);
    seen(this, d);
    if (cancel(d)) return undefined;
    // engine.io's and socket.io's own ('2probe', '5', '40') and the join never wait behind pieces
    if (!d.startsWith('42') || isJoin(d)) { goOut(this, d); return undefined; }
    if (queue.length || (hold && hold.ws === this) || (isNewPiece(d) && (wait() > 0 || backlog(this) > BACKLOG))) {
      queue.push(item(this, d));
      ps.stats.max('most waiting at once', queue.length);
      pump();
      return undefined;
    }
    goOut(this, d);
    return undefined;
  };

  ps.socket = {
    waiting: () => queue.length,
    // new pieces among them: each takes its place under the server's limit
    piecesWaiting: () => queue.reduce((n, it) => n + (isNewPiece(it.d) ? 1 : 0), 0),
    queuedPieces: () => queue.filter((it) => isDraw(it.d) && /"d":[13],/.test(it.d)).map((it) => { try { return JSON.parse(it.d.slice(2))[2].v; } catch (_) { return null; } }).filter(Array.isArray),
    // this turn's pieces, sent and on their way, in send order, each once: a line's start (d:1) and its
    // whole (d:3) share an id
    ahead() {
      const out = new Map();
      if (turn) for (const p of this.mine(turn.turnNum)) out.set(p[1], p);
      for (const p of this.queuedPieces()) out.set(p[1], p);
      return [...out.values()];
    },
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
    // dropped: pieces never sent for want of a connection; late: left when their turn was over;
    // missing: pieces the album check didn't find
    losses: () => ({ ...losses }),
  };
})();
