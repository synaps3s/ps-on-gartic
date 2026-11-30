// Pieces we add to Gartic's drawing (brush and bucket fills, waiting layers): their ids, with
// Gartic's timing (setData is React state, rendered later; emit goes through engine.io, one
// message per tick) and two copies of the canvas' fiber

const { open } = require('../lib');

// in the page: Gartic's canvas as React keeps it. The element points to one copy of the fiber, a
// render fills the other and makes it current. Gartic's own pieces take their id from a counter of
// the canvas, raised to the last id + 1 after each render (draw-*.js)
const CANVAS = `
  const ws = new EventTarget();
  Object.setPrototypeOf(ws, WebSocket.prototype);
  Object.defineProperty(ws, 'readyState', { value: 1 });
  let writable = true;
  const buffer = [];
  const flush = () => {
    if (!writable || !buffer.length) return;
    writable = false;
    for (const m of buffer.splice(0)) ws.send(m);
    Promise.resolve().then(() => { writable = true; flush(); });
  };
  const g = window.__canvas = { data: [], counter: 1 };
  const A = [{}, {}], B = [{}, {}], root = {};
  const rootA = { tag: 3, stateNode: root, child: A[1], return: null };
  const rootB = { tag: 3, stateNode: root, child: B[1], return: null, alternate: rootA };
  rootA.alternate = rootB;
  let parity = 0;
  Object.defineProperty(root, 'current', { get: () => (parity ? rootB : rootA) });
  for (const [S, other, r] of [[A, B, rootA], [B, A, rootB]]) S.forEach((f, i) => Object.assign(f, { tag: 0, return: S[i + 1] || r, child: S[i - 1] || null, sibling: null, alternate: other[i] }));
  const paint = (S) => { S[0].memoizedProps = { className: 'canvas' }; S[1].memoizedProps = { data: g.data, setData, emit }; };
  let pending = [];
  function setData(fn) {
    if (!pending.length) {
      setTimeout(() => {
        for (const f of pending.splice(0)) g.data = f(g.data);
        paint(parity ? A : B);
        parity ^= 1;
        if (g.data.length) g.counter = Math.max(g.counter, g.data[g.data.length - 1][1] + 1);
      }, 0);
    }
    pending.push(fn);
  }
  function emit(d, v) { buffer.push('42[2,7,' + JSON.stringify({ t: 0, d, v }) + ']'); flush(); }
  paint(A);
  paint(B);
  // one of Gartic's own: [tool, counter++, ...], sent and added
  window.__theirs = (x) => { const pc = [1, g.counter++, ['#000000', 12, 10], x, 10, 5, 5]; emit(1, pc); setData((d) => [...d, pc]); return pc[1]; };
  document.querySelector('.drawingContainer canvas').__reactFiber$test = A[0];
`;

const fill = (x, y) => [8, 0, ['#ff0000', 10], x, y, 20, 20, 0];

module.exports = {
  'pieces added in a row get ids of their own, read from the current copy of the fiber': async (t) => {
    const g = t.page(await open());
    const r = await g.ps(async ([src, fillSrc]) => {
      new Function(src)();
      const fill = new Function('return ' + fillSrc)();
      const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
      const first = [0, 1, 2, 3, 4].map((i) => PsOnGartic.inject.piece(fill(10 * i, 10)));
      await sleep(50);
      // one render later the element still points to the copy without them
      const count = PsOnGartic.inject.count();
      const second = [0, 1, 2].map((i) => PsOnGartic.inject.piece(fill(10 * i, 60)));
      // past the server's limit of 4 new pieces in 0.7 s
      await sleep(1000);
      const sent = __sent.map(([, d]) => d).filter((d) => d.startsWith('42[2,7,')).map((d) => JSON.parse(d.slice(2))[2].v[1]);
      return { first, count, second, sent, data: __canvas.data.map((p) => p[1]) };
    }, [CANVAS, String(fill)]);
    t.eq(r.first, [1, 2, 3, 4, 5], 'five in one go, five ids');
    t.eq(r.count, 5, 'Gartic\'s drawing read from its current copy');
    t.eq(r.second, [6, 7, 8], 'the next ones go on from there');
    t.eq(r.sent, [1, 2, 3, 4, 5, 6, 7, 8], 'sent with those ids');
    t.eq(r.data, [1, 2, 3, 4, 5, 6, 7, 8], 'and in Gartic\'s drawing');
  },

  'Gartic\'s own pieces go on after ours, and ours after Gartic\'s': async (t) => {
    const g = t.page(await open());
    const r = await g.ps(async ([src, fillSrc]) => {
      new Function(src)();
      const fill = new Function('return ' + fillSrc)();
      const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
      const ours = [0, 1, 2].map((i) => PsOnGartic.inject.piece(fill(10 * i, 10)));
      await sleep(50);
      // three pen lines of Gartic's, from three presses: each its own task
      const theirs = [];
      for (let i = 0; i < 3; i++) { theirs.push(__theirs(100 + i)); await sleep(0); }
      const more = [0, 1].map((i) => PsOnGartic.inject.piece(fill(10 * i, 60)));
      await sleep(1000);
      const sent = __sent.map(([, d]) => d).filter((d) => d.startsWith('42[2,7,')).map((d) => JSON.parse(d.slice(2))[2].v[1]);
      return { ours, theirs, more, sent };
    }, [CANVAS, String(fill)]);
    t.eq(r.ours, [1, 2, 3], 'ours');
    t.eq(r.theirs, [4, 5, 6], 'Gartic\'s counter moved past ours after the render');
    t.eq(r.more, [7, 8], 'ours again, past them');
    t.eq(new Set(r.sent).size, r.sent.length, 'no id twice (' + r.sent.join(',') + ')');
  },
};
