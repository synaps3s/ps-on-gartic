// Health: a notice when a part of Gartic we rely on is gone

const { open } = require('../lib');

const run = (g, times = 3) => g.ps((n) => { for (let i = 0; i < n; i++) PsOnGartic.health.run(); }, times);
const state = (g) => g.ps(() => Object.fromEntries(PsOnGartic.health.list().map((c) => [c.id, c.state])));
const notice = async (g) => ((await g.page.locator('.health').isVisible()) ? g.page.locator('.health').innerText() : '');
// Gartic's drawing as React has it: the paper's props (data, setData, emit) and the clock's
const fibers = (g, o = {}) => g.ps((o) => {
  const props = { data: [], setData(fn) { props.data = fn(props.data); }, emit() {} };
  if (o.noSetData) delete props.setData;
  document.querySelector('.drawingContainer canvas').__reactFiber$test = { memoizedProps: { width: 1516 }, return: { memoizedProps: props, return: null } };
  const clock = o.noClock ? { value: 60 } : { timeStarted: true, elapsedTime: performance.now(), elapsedBase: performance.now(), value: 60000, speed: 2, screen: 5, turnNum: 0, turnMax: 4 };
  document.querySelector('.draw .time').__reactFiber$test = { memoizedProps: {}, return: { memoizedProps: clock, return: null } };
  // the fake Gartic has no Done button of its own (out of the flow: the paper stays where it is)
  const b = document.createElement('div'); b.className = 'bottom'; b.style.position = 'absolute'; b.innerHTML = '<div class="content-button"><button>Done</button></div>';
  document.querySelector('.draw').append(b);
}, o);

module.exports = {
  'all fine: no notice, and the checks are listed in Debug': async (t) => {
    const g = t.page(await open());
    await fibers(g);
    await run(g);
    t.eq(await g.page.locator('.health').isVisible(), false, 'no notice');
    const st = await state(g);
    t.eq([st['draw.paper'], st['draw.tools'], st['draw.done'], st['draw.pen'], st['draw.sizes'], st['draw.pieces'], st['draw.clock']], ['ok', 'ok', 'ok', 'ok', 'ok', 'ok', 'ok'], 'the drawing\'s checks looked at, and working');
    await g.ps(() => PsOnGartic.debug.open('health'));
    const text = await g.page.locator('.window').innerText();
    t.ok(text.includes('Gartic\'s tools') && text.includes('Works'), 'the checks, working');
  },

  'a part of Gartic that is gone: a notice, and Gartic\'s own screen as a way out': async (t) => {
    const g = t.page(await open());
    await g.ps(() => document.querySelector('.draw .tools .tool.pen').remove());
    await run(g, 2);
    t.eq(await g.page.locator('.health').isVisible(), false, 'not after one or two looks: it could be loading');
    await run(g, 1);
    t.ok(await g.page.locator('.health').isVisible(), 'then the notice');
    t.ok((await notice(g)).includes('Gartic\'s tools'), 'saying what doesn\'t work');
    await g.page.click('.health button:has-text("Use Gartic\'s drawing screen")');
    t.eq(await g.ps(() => PsOnGartic.settings.get('mode')), 'classic', 'Gartic\'s own drawing screen');
    t.eq(await g.page.locator('.health').isVisible(), false, 'and the notice goes away');
    t.ok((await g.ps(() => PsOnGartic.debug.report())).includes('draw.tools: broken'), 'in the report');
  },

  'the paper\'s data and the clock: really read, and told when they can\'t be': async (t) => {
    const g = t.page(await open());
    await fibers(g, { noSetData: true, noClock: true });
    await run(g);
    const st = await state(g);
    t.eq([st['draw.pieces'], st['draw.clock']], ['broken', 'broken'], 'both broken');
    const text = await notice(g);
    t.ok(text.includes('Brushes and waiting layers') && text.includes('The clock'), 'both in the notice');
  },

  'the pen: Gartic\'s mousedown never caught, or its sizes without onChangeThickness': async (t) => {
    const g = t.page(await open());
    await fibers(g);
    // as Gartic would be without the prop: only its own sizes
    await g.ps(() => { for (const b of document.querySelectorAll('.thickness')) delete b.__reactFiber$mock; });
    await run(g);
    t.eq((await state(g))['draw.sizes'], 'broken', 'sizes');
    t.ok((await notice(g)).includes('Sizes between Gartic\'s'), 'told');
    await g.ps(() => { PsOnGartic.pen.problems = () => ['hook']; });
    await run(g);
    t.eq((await state(g))['draw.pen'], 'broken', 'the pen too, though it never failed a line');
    t.ok(await g.page.locator('.health button:has-text("Use Gartic\'s drawing screen")').isVisible(), 'the way out');
  },

  'pieces lost on the way: a few now and then are no alarm, a handful at once is': async (t) => {
    const g = t.page(await open());
    await fibers(g);
    await g.ps(() => { window.__lost = 0; PsOnGartic.socket.losses = () => ({ dropped: __lost, missing: 0, last: null }); });
    await run(g, 1);
    await g.ps(() => { __lost = 2; });
    await run(g, 2);
    t.eq(await g.page.locator('.health').isVisible(), false, 'two lost: nothing');
    await g.ps(() => { __lost = 9; });
    await run(g, 1);
    const text = await notice(g);
    t.ok(text.includes('Pieces lost on the way'), 'seven more at once: told at once');
    t.ok(!text.includes('Gartic may have changed') && !text.includes('Use Gartic'), 'not as if Gartic had changed, and no other screen to offer');
  },

  'the lobby: Invite and Start, and the players, where Gartic lists them': async (t) => {
    const g = t.page(await open());
    await g.ps(() => {
      document.querySelector('.draw').remove();
      const root = document.createElement('div');
      root.innerHTML = '<div class="lobby"><div class="players"></div><span class="actions"><button>INVITE</button></span></div>';
      document.getElementById('content').append(root);
      const value = { data: { configs: { mode: 1 }, users: [{ id: 1, nick: 'sad' }], user: { id: 1, owner: true } } };
      root.querySelector('.lobby').__reactFiber$test = { memoizedProps: {}, return: { memoizedProps: { value }, return: null } };
    });
    await run(g);
    const st = await state(g);
    t.eq([st['lobby.store'], st['lobby.start'], st['lobby.players']], ['ok', 'broken', 'broken'], 'its data read, but no Start and no players on its screen');
    t.ok((await notice(g)).includes('Invite and Start'), 'told');
    await g.page.click('.health button:has-text("Use Gartic\'s lobby")');
    t.eq(await g.ps(() => PsOnGartic.settings.get('studioLobby')), false, 'Gartic\'s lobby');
  },

  'the moderator\'s page: checked there too, with Gartic\'s page as the way out': async (t) => {
    const g = t.page(await open());
    await g.ps(() => {
      PsOnGartic.modPage.site = () => true;
      PsOnGartic.emit('mod-start');
      const r = document.createElement('div');
      r.className = 'Rate_rate__x';
      // Gartic's page, its data no longer where it was
      r.__reactFiber$test = { memoizedProps: {}, return: { memoizedProps: { lang: {}, socket: {} }, return: null } };
      document.getElementById('__next').append(r);
    });
    t.eq(await g.page.locator('.health').count(), 1, 'one notice, started once');
    await run(g);
    t.eq((await state(g))['mod.rate'], 'broken', 'the cards\' data');
    t.ok((await notice(g)).includes('The moderator page'), 'told');
    await g.page.click('.health button:has-text("Use Gartic\'s moderator page")');
    t.eq(await g.ps(() => PsOnGartic.settings.get('studioMod')), false, 'Gartic\'s page');
  },

  'errors piling up in one part are told too, with that part\'s way out': async (t) => {
    const g = t.page(await open());
    await g.ps(() => { for (let i = 0; i < 3; i++) PsOnGartic.log.error('lobby', 'Cannot read the rules'); });
    t.ok((await notice(g)).includes('Errors in the lobby'), 'errors in the lobby');
    t.ok(await g.page.locator('.health button:has-text("Use Gartic\'s lobby")').isVisible(), 'and Gartic\'s lobby offered');
  },

  'an error in a screen\'s part: told for that screen, the others go on': async (t) => {
    const g = t.page(await open());
    await g.ps(() => { PsOnGartic.albumScreen.tick = () => { throw new Error('A new kind of page'); }; });
    await g.page.waitForTimeout(1500);
    const text = await notice(g);
    t.ok(text.includes('Errors in the album') && text.includes('A new kind of page'), 'the album\'s: ' + text.replace(/\s+/g, ' ').slice(0, 120));
    t.eq(await g.ps(() => PsOnGartic.log.entries().some((e) => e.level === 'error' && e.area === 'layout')), false, 'not lumped in with the layout');
    t.ok(await g.ps(() => !document.querySelector('ps-on-gartic').shadowRoot.querySelector('header.bar').closest('.hidden')), 'the drawing screen still up');
    await g.page.click('.health button:has-text("Use Gartic\'s albums")');
    t.eq(await g.ps(() => PsOnGartic.settings.get('studioAlbum')), false, 'Gartic\'s albums');
  },
};
