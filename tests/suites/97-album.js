// Album screen: settings before Start, pages on the desk, Gartic's events

const { open } = require('../lib');

// Fake album page, as Gartic's pages/book: the store in React context, events through its emit.
// The "server" answers Start like Gartic's (42[2,23] then 42[2,12]).
const fakeBook = (opts) => {
  document.querySelector('.draw').closest('.screen').innerHTML = '<div><div class="book"><button class="button-line button-exit">HOME</button><button class="sound"></button><div class="center"><div class="scrapbook"><div class="timeline"></div></div></div></div></div>';
  const calls = window.__calls = [];
  const users = [{ id: 1, nick: 'sad', avatar: 3, owner: true }, { id: 2, nick: 'esprit', avatar: 5 }, { id: 3, nick: 'bot', avatar: 7 }];
  const data = window.__data = {
    bookNum: -1, bookAutomatic: true, bookVoice: false, bookOrder: 1, bookAuthor: { id: 0, nick: '' }, timeline: [],
    user: { id: opts.me || 1, owner: opts.host !== false }, users, turnMax: 3, background: null,
    configs: { first: 1, animate: 2, keep: 2, score: 2, shape: 1, ...(opts.configs || {}) },
    animationConfigs: { speed: 3, loop: 1 }, resultConfigs: { type: 1 },
  };
  const value = {
    data,
    emit(ev, v) {
      calls.push([ev, v]);
      if (ev === 23) Object.assign(data, { bookAutomatic: !!v.exhibition, bookVoice: !!v.narration, bookOrder: !!v.orientation, bookNum: 0, bookAuthor: users[0], timeline: [] });
    },
    setAnimation() {}, setFrames() {}, setResult() {},
  };
  document.querySelector('.book').__reactFiber$test = { memoizedProps: { className: 'book' }, return: { memoizedProps: { value }, return: null } };
  // a page as the server sends it: first loading, then with its data
  window.__page = (item) => {
    const last = data.timeline[data.timeline.length - 1];
    if (item.load || !item.type || !last || !last.load) data.timeline = [...data.timeline, item];
    else data.timeline = [...data.timeline.slice(0, -1), item];
  };
};

const book = async (g, opts = {}) => { await g.ps((a) => new Function('return ' + a[0])()(a[1]), [fakeBook.toString(), opts]); await g.page.waitForTimeout(700); };
const calls = (g) => g.ps(() => __calls);
const shadow = (g, fn) => g.ps((f) => { const sr = [...document.querySelectorAll('*')].map((e) => e.shadowRoot).find(Boolean); return new Function('sr', 'return (' + f + ')(sr)')(sr); }, fn.toString());
const user = (id) => ({ id, nick: ['', 'sad', 'esprit', 'bot'][id], avatar: 3 });
const LINE = [1, 7, ['#000000', 12, 10], 200, 200, 40, 10, 40, 10, 40, 10, 40, 10];

module.exports = {
  'before Start, the host picks how the albums are shown, and Start sends it to Gartic': async (t) => {
    const g = t.page(await open());
    await book(g);
    t.ok(await g.page.locator('.album-screen').isVisible(), 'our album screen');
    t.eq(await g.ps(() => document.documentElement.classList.contains('ps-album')), true, 'Gartic\'s underneath');
    t.ok((await g.page.locator('.album-screen .lb-title').innerText()).includes('Album\'s settings'), 'its title');
    t.eq(await g.page.locator('.album-screen .al-album').count(), 3, 'one tile per album');
    t.ok((await g.page.locator('.album-screen .al-options').innerText()).includes('Voice-over'), 'voice-over, in a game with sentences');
    await g.page.click('.al-options .seg button:has-text("Manual")');
    await g.page.click('.al-options .seg button:has-text("The end")');
    await g.page.click('.al-options .switch[aria-label="Voice-over"]');
    await g.page.click('.album-screen .bar button:has-text("Start")');
    await g.page.waitForTimeout(500);
    t.eq((await calls(g)).find((c) => c[0] === 23), [23, { exhibition: 0, narration: 1, orientation: 0 }], 'Gartic\'s Start event, with the choices');
    t.ok((await g.page.locator('.album-screen .lb-title').innerText()).includes('Your album'), 'then the first album: the host\'s own');
  },

  'a guest waits, with the settings not chosen yet': async (t) => {
    const g = t.page(await open());
    await book(g, { host: false, me: 2 });
    t.ok(await g.page.locator('.album-screen .al-chip').isVisible(), 'waiting for the host');
    t.eq(await g.page.locator('.album-screen .bar button:has-text("Start")').isVisible(), false, 'no Start');
    t.ok((await g.page.locator('.al-options').innerText()).includes('Not chosen yet'), 'settings not known yet');
    t.eq(await g.page.locator('.al-options .seg button:not([disabled])').count(), 0, 'nothing to change');
  },

  'pages: the newest on the desk, the strip of pages, Show next page in manual': async (t) => {
    const g = t.page(await open());
    await book(g);
    await g.ps(() => __data.emit !== undefined);
    await g.ps(() => Object.assign(__data, { bookNum: 0, bookAutomatic: false, bookAuthor: { id: 1, nick: 'sad' } }));
    await g.ps((u) => { __page({ id: 0, user: u, type: 2, active: true, load: true }); __page({ id: 0, user: u, type: 2, active: true, data: 'a cat on a pizza' }); __page({ id: 1, user: { ...u, id: 2, nick: 'esprit' }, type: 1, active: true, load: true }); }, user(1));
    await g.page.waitForTimeout(600);
    t.ok((await g.page.locator('.al-caption').innerText()).includes('You wrote'), 'who wrote the page');
    t.ok((await g.page.locator('.al-paper').innerText()).includes('a cat on a pizza'), 'the sentence on the paper');
    t.eq(await g.page.locator('.al-strip .al-tile.later').count(), 2, 'pages still to come');
    t.ok(await g.page.locator('.al-nav button:has-text("Show next page")').isEnabled(), 'manual: the host shows the next one');
    await g.page.click('.al-nav button:has-text("Show next page")');
    t.eq((await calls(g)).find((c) => c[0] === 9), [9, 1], 'Gartic\'s show event, for the page that\'s waiting');
    await g.ps((line) => __page({ id: 1, user: { id: 2, nick: 'esprit', avatar: 5 }, type: 1, active: true, data: [line] }), LINE);
    await g.page.waitForTimeout(1800);
    t.ok((await g.page.locator('.al-caption').innerText()).includes('esprit drew'), 'the drawing, with who drew it');
    t.ok((await g.page.locator('.al-caption').innerText()).includes('a cat on a pizza'), 'and what they had to draw');
    const inked = await shadow(g, (sr) => { const c = sr.querySelector('.al-paper canvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 100) n++; return n; });
    t.ok(inked > 50, 'replayed on the paper (' + inked + ' dark pixels)');
    await g.page.click('.al-strip button.al-tile:has-text("1")');
    t.ok((await g.page.locator('.al-caption').innerText()).includes('Looking back'), 'an older page, only on your screen');
    await g.ps(() => __page({}));
    await g.page.waitForTimeout(600);
    t.ok(await g.page.locator('.al-nav button:has-text("Next album")').isEnabled(), 'album over: next album');
    await g.page.click('.al-nav button:has-text("Next album")');
    t.eq((await calls(g)).find((c) => c[0] === 16), [16, 0], 'Gartic\'s next event');
  },

  'from the end: pages fill the strip from the last one': async (t) => {
    const g = t.page(await open());
    await book(g);
    await g.ps(() => Object.assign(__data, { bookNum: 1, bookOrder: false, bookAuthor: { id: 2, nick: 'esprit' } }));
    await g.ps(() => __page({ id: 2, user: { id: 3, nick: 'bot', avatar: 7 }, type: 2, active: true, data: 'the last sentence' }));
    await g.page.waitForTimeout(600);
    const tiles = await g.page.locator('.al-strip .al-tile').evaluateAll((all) => all.map((x) => (x.classList.contains('later') ? '-' : 'x')));
    t.eq(tiles.slice(0, 3), ['-', '-', 'x'], 'the third page first');
    t.ok((await g.page.locator('.al-caption').innerText()).includes('page 3 of 3'), 'numbered as in the album');
  },

  'the card before a replay on Gartic\'s album: the prompt the drawing came from, in either order': async (t) => {
    const g = t.page(await open());
    await book(g);
    await g.ps(() => { const s = PsOnGartic.settings; s.set('studioAlbum', false); s.set('introReplay', true); s.set('translate', false); });
    const card = () => shadow(g, (sr) => { const c = sr.querySelector('.album-intro'); return c && !c.classList.contains('hidden') ? c.innerText : null; });
    const drawing = (page) => g.ps((p) => {
      document.querySelector('.book .timeline').append(document.createElement('canvas'));
      __page(p);
      PsOnGartic.emit('album-page', p);
    }, page);
    const D = (id, uid) => ({ id, user: user(uid), type: 1, active: true, data: [LINE] });

    await g.ps((u) => { Object.assign(__data, { bookNum: 0, bookOrder: 1, timeline: [] }); __page({ id: 0, user: u, type: 2, active: true, data: 'a cat on a pizza' }); }, user(1));
    await drawing(D(1, 2));
    await g.page.waitForTimeout(300);
    const first = await card();
    t.ok(first && first.includes('esprit had to draw') && first.includes('a cat on a pizza'), 'from the start: the sentence before it (' + first + ')');

    await g.page.waitForTimeout(2700);
    await g.ps((u) => { Object.assign(__data, { bookNum: 1, bookOrder: false, timeline: [] }); __page({ id: 2, user: u, type: 2, active: true, data: 'the last sentence' }); }, user(3));
    await drawing(D(1, 2));
    await g.page.waitForTimeout(300);
    const reversed = await card();
    t.ok(reversed && reversed.includes('Drawn by esprit') && !reversed.includes('the last sentence'), 'from the end: its prompt hasn\'t come yet, so only who drew it (' + reversed + ')');

    await g.page.waitForTimeout(2700);
    await g.ps(() => Object.assign(__data, { bookNum: 2, bookOrder: 1, timeline: [] }));
    await drawing(D(0, 3));
    await g.page.waitForTimeout(300);
    const opening = await card();
    t.ok(opening && opening.includes('Drawn by bot') && !opening.includes('sentence') && !opening.includes('pizza'), 'an album that opens with a drawing: nothing left from the album before (' + opening + ')');
  },

  'streamer mode: pages wait for you, the first one too, and every album starts again with nothing on stream': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ streamer: true, introReplay: false }) } }));
    await book(g);
    await g.ps((u) => {
      Object.assign(__data, { bookNum: 0, bookAutomatic: true, bookAuthor: u });
      __page({ id: 0, user: u, type: 2, active: true, data: 'a cat on a pizza' });
      __page({ id: 1, user: { ...u, id: 2, nick: 'esprit' }, type: 1, active: true, data: [[1, 1, ['#ff0000', 30, 10], 300, 300, 200, 0]] });
    }, user(1));
    await g.page.waitForTimeout(700);
    t.ok((await g.page.locator('.al-caption').innerText()).includes('album has started'), 'the album started, nothing on stream');
    t.ok((await g.page.locator('.al-paper').innerText()).includes('Waiting for you'), 'the paper waits');
    t.eq(await g.page.locator('.al-strip .al-tile.held').count(), 2, 'both pages wait, without showing them');
    t.ok(!(await g.page.locator('.album-screen').innerText()).includes('a cat on a pizza'), 'not a word of them on screen');
    await g.page.keyboard.press('Space');
    await g.page.waitForTimeout(400);
    t.ok((await g.page.locator('.al-paper').innerText()).includes('a cat on a pizza'), 'Space: the first page on stream');
    t.eq(await g.page.locator('.al-strip .al-tile.held').count(), 1, 'one still waiting');
    await g.ps(() => PsOnGartic.albumScreen.pass(true));
    await g.page.waitForTimeout(400);
    t.ok((await g.page.locator('.al-paper').innerText()).includes('Skipped by the streamer'), 'skipped: it stays off the stream');
    await g.ps((u) => { Object.assign(__data, { bookNum: 1, timeline: [] }); __page({ id: 0, user: u, type: 2, active: true, data: 'a dog in space' }); }, user(3));
    await g.page.waitForTimeout(700);
    t.ok((await g.page.locator('.al-paper').innerText()).includes('Waiting for you'), 'next album: waiting again from its first page');
  },

  'streamer mode: a page with a banned word is skipped by itself': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ streamer: true, introReplay: false, wordsLists: { en: true } }) } }));
    await book(g);
    await g.ps((u) => {
      Object.assign(__data, { bookNum: 0, bookAutomatic: true, bookAuthor: u });
      __page({ id: 0, user: u, type: 2, active: true, data: 'my teacher is so stupid' });
    }, user(1));
    await g.page.waitForTimeout(700);
    t.ok((await g.page.locator('.al-paper').innerText()).includes('Skipped: it had a banned word'), 'skipped without waiting for you');
    t.ok(!(await g.page.locator('.album-screen').innerText()).includes('stupid'), 'the word nowhere on screen');
  },

  'streamer mode: a hidden player\'s page is skipped by itself, and the drawing after it doesn\'t tell it': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ streamer: true, introReplay: false }) } }));
    await book(g);
    await g.ps(() => PsOnGartic.hidden.add('Esprit'));
    await g.ps((u) => {
      Object.assign(__data, { bookNum: 0, bookAutomatic: true, bookAuthor: u });
      __page({ id: 0, user: { ...u, id: 2, nick: 'esprit' }, type: 2, active: true, data: 'a rude sentence' });
      __page({ id: 1, user: u, type: 1, active: true, data: [[1, 1, ['#ff0000', 30, 10], 300, 300, 200, 0]] });
    }, user(1));
    await g.page.waitForTimeout(700);
    t.ok((await g.page.locator('.al-paper').innerText()).includes('Skipped: esprit is hidden'), 'skipped without waiting for you');
    t.eq(await g.page.locator('.al-strip .al-tile.held').count(), 1, 'the next page waits for you');
    await g.page.keyboard.press('Space');
    await g.page.waitForTimeout(500);
    t.ok((await g.page.locator('.al-caption').innerText()).includes('sentence isn\'t shown'), 'the drawing on stream, without the sentence it came from');
    t.ok(!(await g.page.locator('.album-screen').innerText()).includes('rude'), 'not a word of it anywhere');
  },

  'a hidden player without streamer mode: their page covered, a click shows that one only': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ introReplay: false }) } }));
    await book(g);
    await g.ps((u) => {
      Object.assign(__data, { bookNum: 0, bookAutomatic: true, bookAuthor: u });
      __page({ id: 0, user: u, type: 2, active: true, data: 'a rude sentence' });
    }, user(2));
    await g.page.waitForTimeout(700);
    await g.page.click('.album-screen .lb-player:has-text("esprit") .lb-hide');
    await g.page.waitForTimeout(500);
    t.ok((await g.page.locator('.al-paper').innerText()).includes('A page of esprit, hidden from the stream'), 'hidden from their row: their page covered');
    t.ok(!(await g.page.locator('.album-screen').innerText()).includes('rude'), 'the strip too');
    t.ok((await g.page.locator('.album-screen .lb-player:has-text("esprit")').innerText()).includes('Hidden'), 'the row says so');
    await g.page.click('.al-paper button:has-text("Show this page")');
    await g.page.waitForTimeout(500);
    t.ok((await g.page.locator('.al-paper').innerText()).includes('a rude sentence'), 'shown, that one');
    await g.ps((u) => __page({ id: 1, user: u, type: 2, active: true, data: 'another one' }), user(2));
    await g.page.waitForTimeout(700);
    t.ok((await g.page.locator('.al-paper').innerText()).includes('A page of esprit'), 'their next one covered again');
  },

  'only what the game has: no voice-over with drawings only, animation controls in animated games': async (t) => {
    const g = t.page(await open());
    await book(g, { configs: { first: 3, animate: 1 } });
    const text = await g.page.locator('.al-options').innerText();
    t.ok(!text.includes('Voice-over'), 'no voice-over in a drawings-only game');
    t.ok(text.includes('Animation speed') && text.includes('Frames for this drawing'), 'the animation controls');
    t.ok(!text.includes('Joined drawings'), 'no joined drawings here');
  },

  'joined drawings (Exquisite corpse): the tall picture keeps its shape and scrolls, it isn\'t squashed': async (t) => {
    const g = t.page(await open());
    const r = await g.ps(() => {
      const c = document.createElement('canvas');
      c.width = 200; c.height = 600;
      const box = PsOnGartic.ui.el('div', { style: { position: 'fixed', left: '0', top: '0', width: '400px', height: '300px' } },
        PsOnGartic.ui.el('div', { class: 'al-joined' }, PsOnGartic.ui.el('img', { src: c.toDataURL(), style: { width: '200px' } })));
      PsOnGartic.ui.frame().append(box);
      return new Promise((done) => setTimeout(() => { const img = box.querySelector('img'); done([img.getBoundingClientRect().width, img.getBoundingClientRect().height]); box.remove(); }, 200));
    });
    t.eq(r, [200, 600], 'as tall as it is');
  },
};

// for other suites (not tests: not enumerable)
Object.defineProperty(module.exports, 'fakeBook', { value: fakeBook, enumerable: false });
Object.defineProperty(module.exports, 'LINE', { value: LINE, enumerable: false });

module.exports['stream: the chat votes the album\'s drawings by number, the ranking shows the winners'] = async (t) => {
  const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ creator: true, twitchChannel: 'mychannel' }) } }));
  await book(g);
  await g.ps((line) => {
    const ws = new WebSocket('ws://127.0.0.1:9/garticphone.com/socket.io/?EIO=4');
    const hear = (p) => ws.dispatchEvent(new MessageEvent('message', { data: '42[2,9,' + JSON.stringify(p) + ']' }));
    hear({ id: 0, user: { id: 1, nick: 'sad' }, type: 1, data: [line] });
    hear({ id: 1, user: { id: 2, nick: 'esprit' }, type: 1, data: [line, line] });
    hear({ id: 2, user: { id: 3, nick: 'bot' }, type: 1, data: [line] });
  }, LINE);
  await g.page.waitForTimeout(600);
  t.ok((await g.page.locator('.cr-dock').innerText()).includes('#3'), 'the drawing on show has a number');
  await g.ps(() => {
    const say = (login, text) => window.postMessage({ psOnGarticBridge: true, psTwitchChat: { login, name: login, text } }, '/');
    say('a', '2'); say('b', '#2'); say('c', '!vota 3'); say('d', '7'); say('e', 'bello il 2'); say('a', '3'); say('f', '2');
  });
  await g.page.waitForTimeout(700);
  const res = await g.ps(() => PsOnGartic.creator.results().map((d) => [d.n, d.by, d.votes]));
  t.eq(res, [[2, 'esprit', 2], [3, 'bot', 2]], 'one vote each, the last one counts, only numbers that exist');
  await g.page.click('.cr-dock button:has-text("Ranking")');
  t.eq(await g.page.locator('.window .cr-place').count(), 2, 'the ranking, with the drawings');
  t.ok((await g.page.locator('.window .cr-place.first').innerText()).includes('esprit'), 'the winner first (a tie: the earlier drawing)');
};

module.exports['another extension\'s buttons on Gartic\'s album page: Gartic\'s album takes you there, and back'] = async (t) => {
  const g = t.page(await open());
  await book(g);
  await g.page.waitForTimeout(500);
  const button = g.page.locator('.album-screen .al-opts button:has-text("Gartic\'s album")');
  t.eq(await button.isVisible(), false, 'not there while no extension has put anything on Gartic\'s page');
  await g.ps(() => { const row = document.createElement('div'); row.setAttribute('data-gp-bulk-row', ''); document.querySelector('.book').append(row); });
  await g.page.waitForTimeout(500);
  t.eq(await button.isVisible(), true, 'there once one has');
  await button.click();
  await g.page.waitForTimeout(500);
  t.eq(await g.ps(() => document.documentElement.classList.contains('ps-album')), false, 'Gartic\'s album page shows');
  t.eq(await g.page.locator('.album-screen').isVisible(), false, 'ours out of the way');
  await g.page.click('.album-back');
  await g.page.waitForTimeout(500);
  t.eq([await g.ps(() => document.documentElement.classList.contains('ps-album')), await g.page.locator('.album-screen').isVisible(), await g.page.locator('.album-back').isVisible()], [true, true, false], 'and ours back');
};

module.exports['streamer mode: what\'s on stream lasts the game (other albums, a reload), and the next game starts with nothing'] = async (t) => {
  const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ streamer: true, introReplay: false }) } }));
  await book(g);
  const paper = () => g.page.locator('.al-paper').innerText();
  const album = async (n, text) => {
    await g.ps((a) => { Object.assign(__data, { bookNum: a.n, bookAutomatic: true, bookAuthor: a.u, timeline: [] }); __page({ id: 0, user: a.u, type: 2, active: true, data: a.text }); }, { n, text, u: user(1) });
    await g.page.waitForTimeout(700);
  };
  await album(0, 'game one first album');
  t.ok((await paper()).includes('Waiting for you'), 'game one: the page waits');
  await g.page.keyboard.press('Space');
  await g.page.waitForTimeout(400);
  t.ok((await paper()).includes('game one first album'), 'Space: on stream');
  await album(1, 'game one second album');
  t.ok((await paper()).includes('Waiting for you'), 'the next album waits again');
  await album(0, 'game one first album');
  t.ok((await paper()).includes('game one first album'), 'back to the first album: still on stream');
  // the next game, its start not seen: Gartic's numbers are the same, the page isn't
  await album(0, 'GAME TWO SECRET');
  t.ok((await paper()).includes('Waiting for you'), 'another game\'s page with the same numbers waits');
  t.eq(await g.page.locator('.al-strip .al-tile.held').count(), 1, 'held');
  t.ok(!(await g.page.locator('.album-screen').innerText()).includes('GAME TWO SECRET'), 'not a word of it on screen');
  await g.page.reload();
  await g.page.waitForTimeout(700);
  await book(g);
  await album(0, 'game one first album');
  t.ok((await paper()).includes('game one first album'), 'after a reload of the tab: still on stream');
  // the next game, seen: nothing on stream, even the same sentence in the same place
  await g.ps(() => PsOnGartic.emit('game'));
  await album(0, 'game one first album');
  t.ok((await paper()).includes('Waiting for you'), 'a new game starts with nothing on stream');
};

module.exports['Copy on the album: copied, said for a moment, no error'] = async (t) => {
  const g = t.page(await open());
  await book(g);
  await g.ps((a) => { Object.assign(__data, { bookNum: 0, bookAutomatic: true, bookAuthor: a.u }); __page({ id: 0, user: a.u, type: 1, active: true, data: [a.line] }); }, { u: user(1), line: LINE });
  await g.page.waitForTimeout(900);
  const flash = () => shadow(g, (sr) => sr.querySelector('.al-opts > .muted').textContent);
  await g.page.click('.al-opts button:has-text("Copy")');
  await g.page.waitForTimeout(500);
  t.eq(await flash(), 'Copied', 'said');
  await g.page.waitForTimeout(2300);
  t.eq(await flash(), '', 'and gone after a moment');
};

module.exports['on Gartic\'s album page, a language change leaves one way back, not two'] = async (t) => {
  const g = t.page(await open());
  await book(g);
  await g.ps(() => { const row = document.createElement('div'); row.setAttribute('data-gp-bulk-row', ''); document.querySelector('.book').append(row); });
  await g.page.waitForTimeout(500);
  await g.page.click('.album-screen .al-opts button:has-text("Gartic\'s album")');
  await g.page.waitForTimeout(400);
  await g.ps(() => { PsOnGartic.i18n.use('it'); PsOnGartic.settings.set('language', 'it'); });
  await g.page.waitForTimeout(700);
  const backs = () => shadow(g, (sr) => [...sr.querySelectorAll('.album-back')].map((b) => (b.classList.contains('hidden') ? 'hidden' : 'shown') + ': ' + b.textContent.trim()));
  t.eq(await backs(), ['shown: Album di Ps On Gartic'], 'one button, in the new language');
  await g.ps(() => { document.querySelector('.book').closest('.screen').innerHTML = '<div><div class="lobby"></div></div>'; });
  await g.page.waitForTimeout(700);
  t.eq(await backs(), ['hidden: Album di Ps On Gartic'], 'and it goes with the album');
};

module.exports['Pause and Next album stay the same buttons while nothing changes, so a click isn\'t lost'] = async (t) => {
  const g = t.page(await open());
  await book(g);
  await g.ps((a) => { Object.assign(__data, { bookNum: 0, bookAutomatic: true, bookAuthor: a.u }); __page({ id: 0, user: a.u, type: 1, active: true, data: [a.line] }); __page({}); }, { u: user(1), line: LINE });
  // the replay over: nothing changes from here
  await g.page.waitForTimeout(2500);
  await shadow(g, (sr) => { sr.querySelector('.al-nav .btn.main svg').dataset.mark = 'next'; sr.querySelector('.al-opts .btn.square svg').dataset.mark = 'pause'; });
  await g.page.waitForTimeout(1500);
  t.eq(await shadow(g, (sr) => [...sr.querySelectorAll('[data-mark]')].map((x) => x.dataset.mark).sort()), ['next', 'pause'], 'the same icons after a few ticks');
  let pressed = 0;
  for (let i = 0; i < 6; i++) {
    const box = await g.page.locator('.al-nav button:has-text("Next album") svg').boundingBox();
    const before = (await calls(g)).filter((c) => c[0] === 16).length;
    await g.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await g.page.mouse.down();
    await g.page.waitForTimeout(350);
    await g.page.mouse.up();
    await g.page.waitForTimeout(80);
    if ((await calls(g)).filter((c) => c[0] === 16).length > before) pressed++;
  }
  t.eq(pressed, 6, 'held down across a tick, on the icon: every click counts');
};

module.exports['the strip\'s pictures are made once per page, not again when the strip changes'] = async (t) => {
  const g = t.page(await open());
  await book(g);
  await g.ps(() => {
    window.__png = 0;
    const to = HTMLCanvasElement.prototype.toDataURL;
    // the strip's size: a fifth of the paper
    HTMLCanvasElement.prototype.toDataURL = function (...a) { if (this.width === 303) window.__png++; return to.apply(this, a); };
  });
  await g.ps((a) => {
    Object.assign(__data, { bookNum: 0, bookAutomatic: false, bookAuthor: a.u });
    __page({ id: 0, user: a.u, type: 1, active: true, data: [a.line] });
    __page({ id: 1, user: { ...a.u, id: 2, nick: 'esprit' }, type: 1, active: true, data: [a.line, a.line] });
  }, { u: user(1), line: LINE });
  await g.page.waitForTimeout(900);
  const first = await g.ps(() => __png);
  await g.page.click('.al-strip button.al-tile >> nth=0');
  await g.page.waitForTimeout(400);
  await g.page.click('.al-strip button.al-tile >> nth=1');
  await g.page.waitForTimeout(1200);
  t.eq(first, 2, 'one small picture per drawing');
  t.eq(await g.ps(() => __png), first, 'none made again while looking back and forth');
};

// gartic/render.js player as Gartic's (book page, component 6465): it starts after the last 11
module.exports['the replay as Gartic\'s: what comes before the last 11 is there at once, a 12 is a white page that comes once the piece before is done'] = async (t) => {
  const g = t.page(await open());
  const r = await g.ps(() => {
    const line = (y) => { const p = [1, 0, ['#000000', 12, 10], 100, y]; for (let i = 0; i < 20; i++) p.push(20, 0); return p; };
    const A = line(100), B = line(400);
    const at = (c, x, y) => c.getContext('2d').getImageData(x, y, 1, 1).data[0];
    const c1 = document.createElement('canvas'); c1.width = 1516; c1.height = 848;
    PsOnGartic.render.player(c1, [A, [11, 0], B]);
    const c2 = document.createElement('canvas'); c2.width = 1516; c2.height = 848;
    // 142 units in 1.2 s, a step more for each line: A is drawn by about 190 ms, then the white
    // page comes at once and stays its 100 units, to about 1030 ms
    PsOnGartic.render.player(c2, [A, [12, 0], B]).play();
    window.__c2 = c2;
    const units = PsOnGartic.render.units;
    return { before: at(c1, 150, 100), after: at(c1, 150, 400), u12: units && units([12, 0]), uA: units && units(A) };
  });
  await g.page.waitForTimeout(500);
  r.clear = await g.ps(() => window.__c2.getContext('2d').getImageData(150, 100, 1, 1).data[0]);
  t.eq(r.before, 0, 'before the 11: there at once');
  t.eq(r.after, 255, 'after it: still to come');
  t.eq(r.clear, 255, 'a 12 is no marker: halfway, the white page is on the line before it');
  t.eq([r.u12, r.uA], [100, 21], 'units: 100 for a white page, a point a step for a line');
};

module.exports['a flip note page plays at 0.1 by itself; the next drawing at the speed you had'] = async (t) => {
  const g = t.page(await open());
  await book(g);
  await g.ps((a) => {
    const M = PsOnGartic.flipnoteMath;
    const disc = (x) => [7, 0, ['#000000', 4, 10], x - 60, 240, x + 60, 360];
    const flip = M.build([M.frame([disc(300)]), M.frame([disc(500)])]).pieces;
    Object.assign(__data, { bookNum: 0, bookAutomatic: false, bookAuthor: a.u });
    __page({ id: 0, user: a.u, type: 1, active: true, data: flip });
    __page({ id: 1, user: { ...a.u, id: 2, nick: 'esprit' }, type: 1, active: true, data: [a.line] });
  }, { u: user(1), line: LINE });
  await g.page.waitForTimeout(900);
  const on = () => g.page.locator('.album-screen .seg button[data-v].on').getAttribute('data-v');
  await g.page.click('.al-strip button.al-tile >> nth=0');
  await g.page.waitForTimeout(400);
  t.eq(await on(), '0.1', 'the flip note at 0.1');
  await g.page.click('.al-strip button.al-tile >> nth=1');
  await g.page.waitForTimeout(400);
  t.eq(await on(), '1', 'the drawing after it at the speed you had');
  await g.page.click('.album-screen .seg button[data-v="0.5"]');
  await g.page.click('.al-strip button.al-tile >> nth=0');
  await g.page.waitForTimeout(400);
  t.eq(await on(), '0.1', 'the flip note still at 0.1');
  await g.page.click('.album-screen .seg button[data-v="1"]');
  await g.page.click('.al-strip button.al-tile >> nth=1');
  await g.page.waitForTimeout(300);
  await g.page.click('.al-strip button.al-tile >> nth=0');
  await g.page.waitForTimeout(400);
  t.eq(await on(), '1', 'picked on its page: yours');
};

// Exquisite corpse on our album: the joined drawings saved and copied like a page
module.exports['joined drawings on our album: Save takes the tall picture'] = async (t) => {
  const g = t.page(await open());
  await book(g, { configs: { first: 3, keep: 4 } });
  await g.ps((line) => {
    Object.assign(__data, { bookNum: 0, bookAutomatic: true, bookAuthor: { id: 1, nick: 'sad' } });
    [0, 1, 2].forEach((id) => __page({ id, user: { id: id + 1, nick: 'p' + id, avatar: 3 }, type: 1, active: true, data: [line] }));
    __page({ id: 3, type: 10, active: true, data: [] });
    __page({});
  }, LINE);
  await g.page.waitForTimeout(900);
  await g.page.click('.al-strip .al-tile.extra:has-text("Joined")');
  await g.page.waitForTimeout(500);
  t.ok(await g.page.locator('.al-joined img').isVisible(), 'the joined drawings on the desk');
  t.ok(await g.page.locator('.al-opts .btn:has-text("Save")').first().isEnabled(), 'Save is on');
  const [download] = await Promise.all([g.page.waitForEvent('download'), g.page.locator('.al-opts .btn:has-text("Save")').first().click()]);
  t.ok(/album-joined\.png$/.test(download.suggestedFilename()), 'saved as ' + download.suggestedFilename());
  const png = require('fs').readFileSync(await download.path());
  t.eq([png.readUInt32BE(16), png.readUInt32BE(20)], [1516, 64 + 3 * 784], 'the tall picture');
};

// notes (Animation games) are in Gartic's album replay, red and over everything; on a background
// the eraser uncovers it (book page, eraserAlpha)
module.exports['the replay as Gartic\'s: notes in red on top, the eraser shows the background'] = async (t) => {
  const g = t.page(await open());
  const r = await g.ps(() => {
    const line = (tool, style, y, n = 20) => { const p = [tool, 0, style, 100, y]; for (let i = 0; i < n; i++) p.push(20, 0); return p; };
    const at = (c, x, y) => [...c.getContext('2d').getImageData(x, y, 1, 1).data].slice(0, 3);
    const c1 = document.createElement('canvas'); c1.width = 1516; c1.height = 848;
    // the note first, a black block over it after
    PsOnGartic.render.player(c1, [line(10, null, 300), [6, 1, ['#000000', 4, 10], 0, 200, 1516, 400]]).end();
    const c2 = document.createElement('canvas'); c2.width = 1516; c2.height = 848;
    const green = [[8, 1, ['#11B03C', 10], 0, 0, 1516, 848, 0]];
    PsOnGartic.render.player(c2, [[6, 1, ['#0050CD', 4, 10], 0, 0, 1516, 848], line(2, 60, 500)], { background: green }).end();
    return { note: at(c1, 200, 300), block: at(c1, 200, 250), erased: at(c2, 200, 500), kept: at(c2, 200, 200) };
  });
  t.eq(r.note, [204, 0, 83], 'the note, red, over the block drawn after it');
  t.eq(r.block, [0, 0, 0], 'the block');
  t.eq(r.erased, [17, 176, 60], 'erased: the background shows');
  t.eq(r.kept, [0, 80, 205], 'the drawing elsewhere');
};
