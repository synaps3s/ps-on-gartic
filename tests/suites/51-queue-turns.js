// The send queue against turns, games and connections, as Gartic really does them:
// a turn's leftovers, a reconnection (new WebSocket, '40' and the rejoin), a slow upload, a new game

const { open } = require('../lib');

// which socket each message really went out on: window.__out = [[socket, message], ...]. The mock
// replaces WebSocket.prototype.send with a recorder that doesn't keep `this`
const SPY = `(() => {
  let first = null, inner = null;
  window.__out = [];
  Object.defineProperty(WebSocket.prototype, 'send', { configurable: true,
    get() { const f = inner; return f && f === first ? function (d) { window.__out.push([this, d]); return f.call(this, d); } : f; },
    set(fn) { if (!first) first = fn; inner = fn; } });
})();`;

// in the page: a socket of Gartic's that can close and hear the server
const SOCKETS = `
  window.mk = (name) => {
    const ws = new EventTarget();
    Object.setPrototypeOf(ws, WebSocket.prototype);
    let st = 1;
    Object.defineProperty(ws, 'readyState', { get: () => st });
    ws.name = name;
    ws.close = () => { st = 3; ws.dispatchEvent(new Event('close')); };
    ws.hear = (m) => ws.dispatchEvent(new MessageEvent('message', { data: m }));
    return ws;
  };
  window.piece = (t, id, d = 1) => '42[2,7,' + JSON.stringify({ t, d, v: [1, id, ['#000000', 12, 10], 10 * id, 10, 5, 5] }) + ']';
  window.out = (ws) => __out.filter(([w]) => !ws || w === ws).map(([, d]) => d);
  window.lost = [];
  PsOnGartic.on('pieces-lost', (x) => lost.push(x));
  window.sleep = (ms) => new Promise((r) => setTimeout(r, ms));
`;

const ids = (list) => list.filter((d) => d.startsWith('42[2,7,')).map((d) => JSON.parse(d.slice(2))[2].v[1]);

async function page() {
  const g = await open({ before: { content: SPY } });
  await g.ps((src) => { new Function(src)(); }, SOCKETS);
  return g;
}

module.exports = {
  'a new turn drops the last one\'s leftovers, Done too; the new turn\'s go out at once': async (t) => {
    const g = t.page(await page());
    const r = await g.ps(async () => {
      const ws = mk('ws');
      ws.send('40');
      ws.hear('42[2,11,{"turnNum":0,"screen":5,"previous":null}]');
      for (let i = 1; i <= 30; i++) ws.send(piece(0, i));
      ws.send('42[2,6,{"t":0,"v":"old words"}]');
      ws.send('42[2,15,true]');
      await sleep(2000);
      const waiting = PsOnGartic.socket.waiting();
      const at = __out.length;
      ws.hear('42[2,11,{"turnNum":1,"screen":5,"previous":null}]');
      ws.send('42[2,6,{"t":1,"v":"new words"}]');
      ws.send('42[2,15,true]');
      const atOnce = __out.slice(at).map(([, d]) => d);
      ws.send(piece(1, 100));
      await sleep(3000);
      return {
        waiting, atOnce, after: __out.slice(at).map(([, d]) => d),
        losses: PsOnGartic.socket.losses(), lost,
        warned: PsOnGartic.log.entries().some((e) => e.level === 'warn' && e.area === 'socket' && e.message.startsWith('Turn 1 began')),
      };
    });
    t.ok(r.waiting > 10, 'pieces were still waiting when the turn ended (' + r.waiting + ')');
    t.eq(r.atOnce, ['42[2,6,{"t":1,"v":"new words"}]', '42[2,15,true]'], 'the new turn\'s text and Done go at once, not behind the old ones');
    t.eq(r.after.slice(2).map((d) => d.slice(0, 14)), ['42[2,7,{"t":1,'], 'then its piece; nothing of the last turn');
    // the 30 pieces less the ones already out; the old words and Done aren't pieces
    t.eq([r.losses.dropped, r.losses.late], [0, r.waiting - 2], 'what was waiting counted as late, not as a connection problem');
    t.ok(r.losses.last > 0, 'and when');
    t.eq(r.lost, [{ dropped: 0, late: r.waiting - 2, missing: 0 }], 'one pieces-lost event');
    t.ok(r.warned, 'a warning in the log');
  },

  'the album starting drops what was still waiting for a turn': async (t) => {
    const g = t.page(await page());
    const r = await g.ps(async () => {
      const ws = mk('ws');
      ws.send('40');
      ws.hear('42[2,11,{"turnNum":2,"screen":5,"previous":null}]');
      for (let i = 1; i <= 20; i++) ws.send(piece(2, i));
      ws.send('42[2,15,true]');
      ws.send('42[2,37]');
      await sleep(500);
      const at = __out.length;
      ws.hear('42[2,24]');
      await sleep(1500);
      return { after: __out.slice(at).map(([, d]) => d), waiting: PsOnGartic.socket.waiting() };
    });
    t.eq(r.after, ['42[2,37]'], 'only what isn\'t a turn\'s went out');
    t.eq(r.waiting, 0, 'nothing left');
  },

  'reconnection: what waited goes on the new connection, after Gartic has joined again': async (t) => {
    const g = t.page(await page());
    const r = await g.ps(async () => {
      const ws1 = mk('ws1');
      ws1.send('40');
      ws1.hear('42[2,11,{"turnNum":0,"screen":5,"previous":null}]');
      for (let i = 1; i <= 30; i++) ws1.send(piece(0, i));
      ws1.send('42[2,15,true]');
      await sleep(1500);
      ws1.close();
      const onOld = out(ws1).length;
      // socket.io: a new WebSocket, its connect packet, the server's answer, Gartic's rejoin (_app: m.emit(3, uuid, code, ...))
      const ws2 = mk('ws2');
      ws2.send('40');
      ws2.hear('40{"sid":"abc"}');
      ws2.send('42[3,"uuid","ABCD",0]');
      // drawn meanwhile: waits behind the old ones
      ws2.send(piece(0, 31));
      await sleep(400);
      const beforeAnswer = out(ws2);
      ws2.hear('42[1,{"turnNum":0,"screen":5,"user":{"id":2}}]');
      await sleep(7000);
      return {
        onOld, afterClose: out(ws1).length - onOld, beforeAnswer,
        all: out(), onNew: out(ws2), waiting: PsOnGartic.socket.waiting(), losses: PsOnGartic.socket.losses(),
      };
    });
    t.eq(r.afterClose, 0, 'nothing more on the closed one');
    t.eq(r.beforeAnswer, ['40', '42[3,"uuid","ABCD",0]'], 'the connect packet and the rejoin first, nothing of ours before the server answers');
    t.eq(ids(r.all), Array.from({ length: 31 }, (_, i) => i + 1), 'every piece once, in order');
    const done = r.onNew.indexOf('42[2,15,true]');
    t.ok(done > 0 && ids(r.onNew.slice(0, done)).pop() === 30 && ids(r.onNew.slice(done)).join() === '31', 'Done after the old pieces, before the one drawn meanwhile');
    t.eq(r.waiting, 0, 'nothing left');
    t.eq(r.losses.dropped, 0, 'nothing lost');
  },

  'reconnection through an upgrade: nothing goes on the new WebSocket before it\'s upgraded': async (t) => {
    const g = t.page(await page());
    const r = await g.ps(async () => {
      const ws1 = mk('ws1');
      ws1.send('40');
      ws1.hear('42[2,11,{"turnNum":0,"screen":5,"previous":null}]');
      for (let i = 1; i <= 20; i++) ws1.send(piece(0, i));
      await sleep(800);
      ws1.close();
      // engine.io's default: polling first ('40' and the rejoin go by XHR), then the upgrade probe
      const ws2 = mk('ws2');
      ws2.send('2probe');
      ws2.hear('3probe');
      await sleep(600);
      const probing = out(ws2);
      const t0 = performance.now();
      ws2.send('5');
      await sleep(300);
      const right = out(ws2);
      await sleep(6000);
      return { probing, right, all: out(), losses: PsOnGartic.socket.losses(), t0 };
    });
    t.eq(r.probing, ['2probe'], 'only the probe while probing');
    t.eq(r.right, ['2probe', '5'], 'the upgrade at once, our pieces a moment after');
    t.eq(ids(r.all), Array.from({ length: 20 }, (_, i) => i + 1), 'then every piece, in order');
    t.eq(r.losses.dropped, 0, 'nothing lost');
  },

  'reconnection after the turn changed: its leftovers and Done are dropped': async (t) => {
    const g = t.page(await page());
    const r = await g.ps(async () => {
      const ws1 = mk('ws1');
      ws1.send('40');
      ws1.hear('42[2,11,{"turnNum":0,"screen":5,"previous":null}]');
      for (let i = 1; i <= 30; i++) ws1.send(piece(0, i));
      ws1.send('42[2,15,true]');
      await sleep(1000);
      ws1.close();
      const waiting = PsOnGartic.socket.waiting();
      const ws2 = mk('ws2');
      ws2.send('40');
      ws2.send('42[3,"uuid","ABCD",0]');
      ws2.hear('42[1,{"turnNum":1,"screen":5,"user":{"id":2}}]');
      await sleep(2000);
      return { waiting, onNew: out(ws2), left: PsOnGartic.socket.waiting(), losses: PsOnGartic.socket.losses(), lost };
    });
    t.eq(r.onNew, ['40', '42[3,"uuid","ABCD",0]'], 'none of the old turn on the new connection');
    t.eq(r.left, 0, 'nothing left waiting');
    // the pieces, Done is not one
    t.eq(r.losses.dropped, r.waiting - 1, 'all its pieces counted as lost (' + (r.waiting - 1) + ')');
    t.eq(r.lost.length, 1, 'one pieces-lost event');
  },

  'no connection for a minute: what waits is counted as lost': async (t) => {
    const g = t.page(await page());
    const r = await g.ps(async () => {
      // the minute goes by in a moment
      const real = window.setTimeout;
      window.setTimeout = (fn, ms, ...a) => real(fn, ms >= 60000 ? 300 : ms, ...a);
      const ws = mk('ws');
      ws.send('40');
      for (let i = 1; i <= 20; i++) ws.send(piece(0, i));
      await sleep(200);
      ws.close();
      const waiting = PsOnGartic.socket.waiting();
      await sleep(1500);
      window.setTimeout = real;
      return { waiting, left: PsOnGartic.socket.waiting(), losses: PsOnGartic.socket.losses() };
    });
    t.ok(r.waiting > 0, 'some were waiting (' + r.waiting + ')');
    t.eq(r.left, 0, 'given up');
    t.eq(r.losses.dropped, r.waiting, 'counted');
  },

  'a slow upload: new pieces wait while the browser still has a lot to send': async (t) => {
    const g = t.page(await page());
    const r = await g.ps(async () => {
      const ws = mk('ws');
      window.__backlog = 0;
      Object.defineProperty(ws, 'bufferedAmount', { get: () => window.__backlog });
      ws.send('40');
      ws.send(piece(0, 1));
      const first = out(ws).length;
      // a big fill is still going out
      window.__backlog = 200 * 1024;
      ws.send(piece(0, 2));
      ws.send(piece(0, 3, 3));
      ws.send('42[2,15,true]');
      await sleep(500);
      const held = out(ws).length;
      window.__backlog = 20 * 1024;
      await sleep(200);
      return { first, held, after: out(ws).slice(held), waiting: PsOnGartic.socket.waiting() };
    });
    t.eq(r.first, 2, 'with nothing left to upload a piece goes at once');
    t.eq(r.held, 2, 'with 200 KB still to upload the next waits, and what comes after it');
    t.eq(ids(r.after), [2, 3], 'below 32 KB they go');
    t.eq(r.after[r.after.length - 1], '42[2,15,true]', 'in order');
    t.eq(r.waiting, 0, 'nothing left');
  },

  'a new game: one "game" event, then the pieces of the last game are forgotten': async (t) => {
    const g = t.page(await page());
    const r = await g.ps(async () => {
      const games = [];
      PsOnGartic.on('game', () => games.push(PsOnGartic.socket.mine(0).map((p) => p[1])));
      let ws = mk('ws');
      ws.send('40');
      const turn = (n) => ws.hear('42[2,11,' + JSON.stringify({ turnNum: n, screen: 5, previous: null }) + ']');
      // the recording: 42[2,5,turns] then turn 0, every game
      ws.hear('42[2,5,2]');
      turn(0);
      for (const id of [1, 2, 3]) ws.send(piece(0, id, 3));
      turn(1);
      ws.hear('42[2,24]');
      const afterGame1 = games.length;
      ws.hear('42[2,5,2]');
      const heldInGame = games[games.length - 1];
      const mineAfter = PsOnGartic.socket.mine(0).length;
      turn(0);
      for (const id of [7, 8]) ws.send(piece(0, id, 3));
      // a reconnection halfway: a new socket, the rejoin and its answer
      ws.close();
      ws = mk('ws2');
      ws.send('40');
      ws.send('42[3,"uuid","ABCD",0]');
      ws.hear('42[1,{"turnNum":0,"screen":5}]');
      turn(1);
      const afterRejoin = games.length;
      // a game whose start came some other way: its turn 0 after turn 1 is enough
      turn(0);
      return { afterGame1, heldInGame, mineAfter, afterRejoin, games: games.length, mine0: PsOnGartic.socket.mine(0).map((p) => p[1]) };
    });
    t.eq(r.afterGame1, 1, 'one event at the first game');
    t.eq(r.heldInGame, [1, 2, 3], 'the listeners still see the last game\'s pieces');
    t.eq(r.mineAfter, 0, 'forgotten right after');
    t.eq(r.afterRejoin, 2, 'none at a reconnection');
    t.eq(r.games, 3, 'a turn 0 after turn 1 is a new game too');
    t.eq(r.mine0, [], 'and its pieces start empty');
  },

  'the pieces kept as text have a cap: the oldest turns go first': async (t) => {
    const g = t.page(await page());
    const r = await g.ps(async () => {
      const ws = mk('ws');
      ws.send('40');
      const big = (t, id) => '42[2,7,' + JSON.stringify({ t, d: 3, v: [8, id, ['#000000', 10], ...new Array(500000).fill(1)] }) + ']';
      for (const t of [0, 1, 2]) {
        ws.hear('42[2,11,' + JSON.stringify({ turnNum: t, screen: 5, previous: null }) + ']');
        for (let i = 1; i <= 3; i++) ws.send(big(t, 10 * t + i));
      }
      __sent.length = 0;
      __out.length = 0;
      return { turns: PsOnGartic.socket.turnsDrawn(), last: PsOnGartic.socket.mine(2).length };
    });
    t.eq(r.turns, [1, 2], 'about 9 million characters: turn 0 forgotten');
    t.eq(r.last, 3, 'the turn being drawn is whole');
  },
};

// undo of a big fill or gradient still on its way: Gartic's undo sends 42[2,7,{t,d:2,v:id}] for each
// piece, newest first, behind everything waiting
module.exports['undone before it went out: the piece and its undo both stay home, and nothing waits behind them'] = async (t) => {
  const g = t.page(await page());
  const r = await g.ps(async () => {
    const ws = mk('ws');
    ws.send('40');
    ws.hear('42[2,11,{"turnNum":0,"screen":5,"previous":null}]');
    for (let i = 1; i <= 40; i++) ws.send(piece(0, i));
    await sleep(300);
    const sentBefore = out(ws).filter((d) => d.startsWith('42[2,7,')).length;
    for (let i = 40; i >= 1; i--) ws.send('42[2,7,' + JSON.stringify({ t: 0, d: 2, v: i }) + ']');
    const waiting = PsOnGartic.socket.piecesWaiting();
    ws.send('42[2,15,true]');
    const doneAtOnce = out(ws).includes('42[2,15,true]');
    await sleep(3000);
    const all = out(ws).filter((d) => d.startsWith('42[2,7,')).map((d) => JSON.parse(d.slice(2))[2]);
    return { sentBefore, waiting, doneAtOnce, pieces: all.filter((m) => m.d === 1).map((m) => m.v[1]), undos: all.filter((m) => m.d === 2).map((m) => m.v) };
  });
  t.ok(r.sentBefore > 0 && r.sentBefore < 40, 'some had gone out (' + r.sentBefore + ')');
  t.eq(r.waiting, 0, 'none waits once undone');
  t.ok(r.doneAtOnce, 'Done goes at once');
  t.eq(r.pieces, Array.from({ length: r.sentBefore }, (_, i) => i + 1), 'no piece goes out after its undo');
  t.eq(r.undos, Array.from({ length: r.sentBefore }, (_, i) => r.sentBefore - i), 'the undos go only for the pieces Gartic got');
};

// a line's start (d:1) and its whole (d:3) share an id: Play and the Flip note's timing count it once
module.exports['this turn\'s pieces, sent and on their way, each once'] = async (t) => {
  const g = t.page(await page());
  const r = await g.ps(async () => {
    const ws = mk('ws');
    ws.send('40');
    ws.hear('42[2,11,{"turnNum":0,"screen":5,"previous":null}]');
    for (let i = 1; i <= 20; i++) ws.send(piece(0, i));
    await sleep(100);
    const gone = PsOnGartic.socket.mine(0).map((p) => p[1]);
    ws.send(piece(0, gone[0], 3));
    ws.send(piece(0, 30));
    ws.send(piece(0, 30, 3));
    const list = PsOnGartic.socket.ahead().map((p) => p[1]);
    return { gone: gone.length, list };
  });
  t.ok(r.gone > 0 && r.gone < 20, 'some gone, some waiting: ' + r.gone);
  t.eq(r.list, [...Array.from({ length: 20 }, (_, i) => i + 1), 30], 'each id once, in order');
};
