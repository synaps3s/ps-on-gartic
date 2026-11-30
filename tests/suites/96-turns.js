// First sentence, describe, scores (interface/turn-screen.js over Gartic's start, write, rank pages)

const { open } = require('../lib');

// Fake pages, as Gartic's (build 7ZN9U_-DiX_eLmlWfyVr6): the store in React context above the
// page; the field sends 6 {t, v} on each change (start: empty sends the suggestion); Ready sends
// 15 true/false and locks the field; on write Ready is off until something is written
const fakeTurn = (opts) => {
  const html = {
    start: '<div class="first"><div class="time"></div><div class="center"><div class="start-container"><h3 class="title-page">WRITE</h3></div>'
      + '<form class="phrase"><input type="text"><div class="content-button"><span><button class="small"><strong>READY</strong></button></span></div></form></div></div>',
    write: '<div class="write"><div class="time"></div><div class="center"><div class="book"><div class="core"></div></div>'
      + '<form class="bottom"><input type="text"><div class="content-button"><span><button class="small"><strong>READY</strong></button></span></div></form></div></div>',
    rank: '<div class="result"><button class="button-line button-exit">HOME</button><button class="sound"></button><div class="center"><div class="players"></div>'
      + '<div class="right"><div class="box"><div class="ranking"></div></div></div></div></div>',
  }[opts.page];
  document.querySelector('.draw').closest('.screen').innerHTML = html;
  const calls = window.__calls = [];
  const users = [
    { id: 1, nick: 'sad', avatar: 3, owner: true, ready: false, points: 4, change: 2 },
    { id: 2, nick: 'esprit', avatar: 5, ready: true, points: 6, change: 3 },
    { id: 3, nick: 'Teo', avatar: 7, ready: false, points: 4, change: 2 },
    { id: 4, nick: 'Mira', avatar: 8, away: true, ready: false, points: 2, change: 0 },
  ];
  const data = window.__data = {
    turnNum: opts.page === 'write' ? 2 : 0, turnMax: 5, roundNum: 1, mirror: false,
    configs: { first: 1, visible: 1, mode: 1, shape: 1, speed: 2, ...(opts.configs || {}) },
    write: '', sentence: opts.page === 'start' ? 'a dog eating spaghetti in space' : '',
    previous: opts.page === 'write' ? { user: users[1], type: 1, data: [[1, 1, ['#ff0000', 30, 10], 300, 300, 400, 0, 0, 200], [6, 2, ['#0050cd', 4, 10], 800, 300, 1100, 600]] } : null,
    users, user: { id: opts.me || 1, owner: (opts.me || 1) === 1 },
  };
  const value = { data, emit(ev, v) { calls.push([ev, v]); }, setData(x) { Object.assign(data, x); } };
  const root = document.querySelector('.first, .write, .result');
  root.__reactFiber$test = { memoizedProps: { className: root.className }, return: { memoizedProps: { value }, return: null } };
  const input = root.querySelector('form input');
  const button = root.querySelector('form button');
  if (!input) return;
  root.querySelector('form').addEventListener('submit', (e) => e.preventDefault());
  const me = users.find((u) => u.id === data.user.id);
  const lockReady = () => { if (opts.page === 'write') button.disabled = !data.write.length && !me.ready; };
  lockReady();
  input.addEventListener('input', (e) => {
    const v = e.target.value;
    value.setData({ write: v });
    value.emit(6, { t: data.turnNum, v: opts.page === 'start' && !v.length && data.sentence ? data.sentence : v });
    lockReady();
  });
  button.addEventListener('click', () => { me.ready = !me.ready; value.emit(15, me.ready); input.disabled = me.ready; lockReady(); });
};

const turn = async (g, opts) => { await g.ps((a) => new Function('return ' + a[0])()(a[1]), [fakeTurn.toString(), opts]); await g.page.waitForTimeout(800); };
const calls = (g, ev) => g.ps((e) => __calls.filter((c) => c[0] === e), ev);
const shadow = (g, fn) => g.ps((f) => { const sr = [...document.querySelectorAll('*')].map((e) => e.shadowRoot).find(Boolean); return new Function('sr', 'return (' + f + ')(sr)')(sr); }, fn.toString());

module.exports = {
  'first sentence: typed in our field, sent by Gartic\'s; the suggestion; Ready and Edit': async (t) => {
    const g = t.page(await open());
    await turn(g, { page: 'start' });
    t.ok(await g.page.locator('.turn-screen').isVisible(), 'our screen');
    t.eq(await g.ps(() => document.documentElement.classList.contains('ps-turns')), true, 'Gartic\'s underneath');
    t.ok((await g.page.locator('.turn-screen .lb-title').innerText()).includes('Write a sentence'), 'what to do');
    t.ok((await g.page.locator('.turn-screen .tu-foot').innerText()).includes('a dog eating spaghetti in space'), 'Gartic\'s suggestion, said');
    t.ok((await g.page.locator('.turn-screen .bar').innerText()).includes('1 of 3'), 'ready players, the away one left out');
    await g.page.locator('.turn-screen .tu-big').fill('a whale playing the violin');
    t.eq(await g.ps(() => document.querySelector('.first form input').value), 'a whale playing the violin', 'in Gartic\'s field');
    t.eq((await calls(g, 6)).pop(), [6, { t: 0, v: 'a whale playing the violin' }], 'sent by Gartic as it types');
    await g.page.click('.turn-screen .opts button:has-text("Clear")');
    t.eq((await calls(g, 6)).pop(), [6, { t: 0, v: 'a dog eating spaghetti in space' }], 'empty: Gartic sends its suggestion');
    await g.page.click('.turn-screen .opts button:has-text("Use the suggestion")');
    t.eq(await g.page.locator('.turn-screen .tu-big').inputValue(), 'a dog eating spaghetti in space', 'the suggestion in the field, to change it');
    await g.page.click('.turn-screen .bar .tu-ready');
    await g.page.waitForTimeout(400);
    t.eq((await calls(g, 15)).pop(), [15, true], 'Ready through Gartic\'s button');
    t.ok((await g.page.locator('.turn-screen .bar .tu-ready').innerText()).includes('Edit'), 'then Edit');
    t.eq(await g.page.locator('.turn-screen .tu-big').isDisabled(), true, 'the field locked');
    t.ok((await g.page.locator('.turn-screen .lb-left').innerText()).includes('Ready'), 'you, ready in the list');
  },

  'Story: its own title, no suggestion': async (t) => {
    const g = t.page(await open());
    await turn(g, { page: 'start', configs: { first: 12 } });
    await g.ps(() => { __data.sentence = ''; });
    await g.page.waitForTimeout(500);
    t.ok((await g.page.locator('.turn-screen .lb-title').innerText()).includes('Start a story'), 'Start a story');
    t.eq(await g.page.locator('.turn-screen .opts button:has-text("Use the suggestion")').count(), 0, 'nothing to use');
    t.ok((await g.page.locator('.turn-screen .lb-right').innerText()).includes('Go on with the story'), 'how the game goes');
  },

  'describe: the drawing replayed, Ready only once something is written, Enter for Ready': async (t) => {
    const g = t.page(await open());
    await turn(g, { page: 'write' });
    await g.page.waitForTimeout(1600);
    const inked = await shadow(g, (sr) => { const c = sr.querySelector('.turn-screen .al-paper canvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 1] < 120) n++; return n; });
    t.ok(inked > 50, 'the drawing to describe (' + inked + ' px)');
    t.eq(await g.page.locator('.turn-screen .bar .tu-ready').isDisabled(), true, 'Ready off with nothing written');
    await g.page.locator('.turn-screen .tu-line').fill('cat on a nacho');
    await g.page.waitForTimeout(400);
    t.eq((await calls(g, 6)).pop(), [6, { t: 2, v: 'cat on a nacho' }], 'sent by Gartic');
    t.eq(await g.page.locator('.turn-screen .bar .tu-ready').isDisabled(), false, 'Ready on');
    await g.page.locator('.turn-screen .tu-line').press('Enter');
    await g.page.waitForTimeout(400);
    t.eq((await calls(g, 15)).pop(), [15, true], 'Enter is Ready');
    t.ok((await g.page.locator('.turn-screen .lb-right').innerText()).includes('Describe the drawing'), 'turn 3 of Normal: describe');
  },

  'streamer: the drawing to describe comes covered, uncovered for this turn only': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ streamCover: true }) } }));
    await turn(g, { page: 'write' });
    await g.page.waitForTimeout(800);
    t.ok((await g.page.locator('.turn-screen .al-paper').innerText()).includes('Drawing covered'), 'covered');
    t.eq(await shadow(g, (sr) => sr.querySelectorAll('.turn-screen .al-paper canvas').length), 0, 'nothing of it on the paper');
    await g.page.click('.turn-screen .tu-covered button:has-text("Uncover")');
    await g.page.waitForTimeout(1600);
    const inked = await shadow(g, (sr) => { const c = sr.querySelector('.turn-screen .al-paper canvas'); if (!c) return 0; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 1] < 120) n++; return n; });
    t.ok(inked > 50, 'Uncover: the drawing, replayed (' + inked + ' px)');
    await g.ps(() => PsOnGartic.emit('turn', { turnNum: 3, previous: null }));
    await g.page.waitForTimeout(800);
    t.ok((await g.page.locator('.turn-screen .al-paper').innerText()).includes('Drawing covered'), 'the next turn: covered again');
  },

  'streamer: the sentence to draw comes covered in the top bar': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ streamCover: true }) } }));
    await g.page.waitForTimeout(800);
    const bar = () => g.page.locator('.prompt').innerText();
    t.ok((await bar()).includes('Sentence covered') && !/gatto/i.test(await bar()), 'covered, not a word of it');
    await g.page.click('.prompt button:has-text("Uncover")');
    await g.page.waitForTimeout(500);
    t.ok(/gatto/i.test(await bar()), 'Uncover: the sentence');
    await g.ps(() => PsOnGartic.settings.set('streamCover', false));
    await g.ps(() => PsOnGartic.emit('turn', { turnNum: 1, previous: null }));
    await g.page.waitForTimeout(500);
    t.ok(/gatto/i.test(await bar()), 'off: as always');
  },

  'Ready and Edit take a slow click: the button isn\'t remade under the mouse at each redraw': async (t) => {
    const g = t.page(await open());
    await turn(g, { page: 'start' });
    await g.page.locator('.turn-screen .tu-big').fill('a whale playing the violin');
    const slow = async () => {
      const b = await g.page.locator('.turn-screen .bar .tu-ready').boundingBox();
      await g.page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
      await g.page.mouse.down();
      await g.page.waitForTimeout(400);
      await g.page.mouse.up();
      await g.page.waitForTimeout(400);
    };
    const same = await shadow(g, (sr) => { window.__ready = sr.querySelector('.turn-screen .tu-ready').firstElementChild; return true; });
    await g.page.waitForTimeout(700);
    t.eq(await shadow(g, (sr) => sr.querySelector('.turn-screen .tu-ready').firstElementChild === window.__ready), same, 'its icon stays the same element');
    await slow();
    t.eq((await calls(g, 15)).pop(), [15, true], 'Ready reached Gartic');
    await slow();
    t.eq((await calls(g, 15)).pop(), [15, false], 'and Edit');
  },

  'scores: this round with shared places, the host goes on, a guest waits': async (t) => {
    const g = t.page(await open());
    await turn(g, { page: 'rank' });
    t.ok((await g.page.locator('.turn-screen .lb-title').innerText()).includes('Scores, round 1'), 'the round');
    const podium = await g.page.locator('.turn-screen .tu-podium').innerText();
    t.ok(/2nd, tied[\s\S]*You and Teo/.test(podium) && /1st[\s\S]*esprit/.test(podium) && /3rd[\s\S]*Mira/.test(podium), 'esprit first, you and Teo second together, Mira third (places go by score, as in Gartic)');
    await g.page.click('.turn-screen .opts button:has-text("All rounds")');
    t.ok(/1st[\s\S]*esprit[\s\S]*6/.test(await g.page.locator('.turn-screen .tu-podium').innerText()), 'all rounds: the totals');
    await g.page.click('.turn-screen .al-nav button:has-text("Next round")');
    await g.page.click('.turn-screen .al-nav button:has-text("Finish")');
    t.eq((await g.ps(() => __calls.map((c) => c[0]))), [34, 20], 'Gartic\'s events: next round, finish');

    const h = t.page(await open());
    await turn(h, { page: 'rank', me: 2 });
    t.eq(await h.page.locator('.turn-screen .al-nav button:has-text("Next round")').isDisabled(), true, 'a guest can\'t go on');
    t.ok(await h.page.locator('.turn-screen .al-chip').isVisible(), 'and waits for the host');
  },

  'the drawing screen\'s paper frame is not the album: no album screen over it': async (t) => {
    const g = t.page(await open());
    await g.ps(() => {
      const value = { data: { timeline: [], users: [], configs: {} } };
      document.querySelector('.draw .book').__reactFiber$test = { memoizedProps: { className: 'book' }, return: { memoizedProps: { value }, return: null } };
    });
    await g.page.waitForTimeout(800);
    t.eq(await g.ps(() => PsOnGartic.book.here()), false, 'not the album page');
    t.eq(await g.page.locator('.album-screen').isVisible(), false, 'no album screen');
    t.eq(await g.page.locator('.turn-screen').isVisible(), false, 'nor ours for the turns');
  },
};

module.exports['stream: ideas from the chat (!frase) for the first sentence, one click puts it in the field'] = async (t) => {
  const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ creator: true, twitchChannel: 'mychannel' }) } }));
  await turn(g, { page: 'start' });
  t.ok((await g.page.locator('.cr-dock').innerText()).includes('!frase'), 'the panel says how');
  await g.ps(() => {
    const say = (login, text) => window.postMessage({ psOnGarticBridge: true, psTwitchChat: { login, name: login, text } }, '/');
    say('ann', '!frase un gatto che guida una moto');
    say('bob', 'ciao a tutti');
    say('cy', '!phrase a whale in a bathtub');
    say('ann', '!frase un pinguino al mare');
  });
  await g.page.waitForTimeout(700);
  const items = await g.page.locator('.cr-dock .cr-list li').allInnerTexts();
  t.eq(items.length, 2, 'one idea per person, the last one: ' + items.join(' | '));
  t.ok(items[0].includes('pinguino') && items[1].includes('whale'), 'newest first');
  await g.page.click('.cr-dock .cr-list li:has-text("whale") button:has-text("Use")');
  await g.page.waitForTimeout(300);
  t.eq(await g.ps(() => __data.write), 'a whale in a bathtub', 'in Gartic\'s field');
  t.eq(await g.page.locator('.cr-dock .cr-list li').count(), 1, 'and off the list');
};
