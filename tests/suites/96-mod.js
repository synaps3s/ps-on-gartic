// The moderator's page in Studio (interface/mod-screen.js over gartic/mod.js)

const { open } = require('../lib');

// Gartic's moderator page as recorded: the page component's props carry data.list; each card
// is div.optionRate, its click toggles the Rate_block class; Confirm sits in Rate_bottom
const fakeMod = (list) => {
  const root = document.createElement('div');
  root.className = 'Rate_rate__x';
  root.innerHTML = '<div class="Rate_list__x"></div><div class="Rate_bottom__x"><div><span><button class="button">CONFERMA</button></span></div></div>';
  window.__toggles = [];
  window.__confirmed = 0;
  for (const item of list) {
    const c = document.createElement('div');
    c.className = 'optionRate Rate_option__x';
    c.innerHTML = '<div class="Rate_filter__x"><span><p></p></span></div><section><p></p></section>';
    c.querySelector('p').textContent = typeof item.data === 'string' ? item.data : '';
    c.querySelector('section p').textContent = item.user.nick;
    c.addEventListener('click', () => { c.classList.toggle('Rate_block__x'); __toggles.push(item.id); });
    root.querySelector('.Rate_list__x').append(c);
  }
  root.querySelector('button').addEventListener('click', () => { __confirmed++; });
  document.getElementById('__next').append(root);
  root.__reactFiber$test = { memoizedProps: { className: root.className }, return: { memoizedProps: { lang: {}, socket: {}, data: { turnNum: 0, list } }, return: null } };
  PsOnGartic.ui.frame().append(PsOnGartic.modScreen.build());
  PsOnGartic.modScreen.tick();
};
const LIST = [
  { id: 0, user: { nick: 'esprit' }, type: 2, data: 'a cat surfing on a pizza' },
  { id: 1, user: { nick: 'Teo' }, type: 2, data: 'my teacher is so stupid' },
  { id: 2, user: { nick: 'Mira' }, type: 1, data: [[1, 1, ['#ff0000', 30, 10], 300, 300, 200, 0, 0, 150]] },
];
const mod = async (g) => { await g.ps((a) => new Function('return ' + a[0])()(a[1]), [fakeMod.toString(), LIST]); await g.page.waitForTimeout(500); };
const settings = (more) => ({ 'ps-on-gartic:settings': JSON.stringify({ wordsLists: { en: true }, ...more }) });

module.exports = {
  'a sentence with a banned word is blocked as it arrives; a click lets it through; Confirm is Gartic\'s': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await mod(g);
    t.ok(await g.page.locator('.mod-screen').isVisible(), 'our panel');
    t.eq(await g.page.locator('.mod-screen .md-card').count(), 3, 'a card for each sentence and drawing');
    t.eq(await g.ps(() => __toggles), [1], 'the stupid one blocked on Gartic\'s page, by itself');
    t.ok((await g.page.locator('.mod-screen .md-card.blocked').innerText()).includes('Banned word: stupid'), 'and says why');
    await g.page.click('.mod-screen .md-card.blocked');
    await g.page.waitForTimeout(400);
    t.eq(await g.ps(() => __toggles), [1, 1], 'let through: Gartic\'s card clicked again');
    t.eq(await g.page.locator('.mod-screen .md-card.blocked').count(), 0, 'and it stays through');
    await g.page.click('.mod-screen .md-card >> nth=2');
    await g.page.click('.mod-screen .bar button:has-text("Confirm")');
    t.eq(await g.ps(() => __confirmed), 1, 'Confirm presses Gartic\'s');
  },

  'word check off: nothing blocked by itself': async (t) => {
    const g = t.page(await open({ storage: settings({ wordsOn: false }) }));
    await mod(g);
    t.eq(await g.ps(() => __toggles), [], 'nothing pressed');
    t.ok((await g.page.locator('.mod-screen .lb-right').innerText()).includes('Word check is off'), 'and it says so');
  },

  'not confirmed: confirmed by itself just before the time runs out, so the blocked stay blocked': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await mod(g);
    t.eq(await g.ps(() => __confirmed), 0, 'not yet');
    await g.page.waitForTimeout(14800);
    t.eq(await g.ps(() => __confirmed), 1, 'confirmed with about 3 s left');
  },
};

// the time is the one Gartic gives (its /mod page: 12 s and 1.5 s for each card): with many cards
// the moderator isn't hurried, with few the blocked are confirmed in time all the same
module.exports['the clock is Gartic\'s: 12 s, and 1.5 s more for each card'] = async (t) => {
  const many = Array.from({ length: 14 }, (_, i) => ({ id: i, user: { nick: 'P' + i }, type: 2, data: i === 5 ? 'my teacher is so stupid' : 'a cat number ' + i }));
  for (const [list, want] of [[LIST, ['0:16', '0:17']], [many, ['0:32', '0:33']]]) {
    const g = t.page(await open({ storage: settings() }));
    await g.ps((a) => new Function('return ' + a[0])()(a[1]), [fakeMod.toString(), list]);
    await g.page.waitForTimeout(300);
    const clock = await g.page.locator('.mod-screen .al-ring strong').innerText();
    t.ok(want.includes(clock), list.length + ' cards: ' + clock);
    await g.close();
  }
};

// the moderator's page between turns, as Gartic's _app lays it out: its page in #content, its
// popups next to it in #__next. here() stands in for the mod.garticphone.com address.
const waiting = () => {
  document.getElementById('__next').innerHTML = '<div id="content"><div class="screen"><div><h1>GARTIC PHONE MOD</h1><p>WAITING FOR THE NEXT TURN</p><p>THE GAME IS <b>IN THE ALBUM</b></p></div></div></div>';
  PsOnGartic.modPage.here = () => true;
  PsOnGartic.ui.frame().append(PsOnGartic.modScreen.build());
  PsOnGartic.modScreen.tick();
};
const between = async (g) => { await g.ps((f) => new Function('return ' + f)()(), waiting.toString()); await g.page.waitForTimeout(500); };
const seen = (g) => g.ps(() => ({
  ours: !document.querySelector('ps-on-gartic').shadowRoot.querySelector('.mod-screen').classList.contains('hidden'),
  mod: document.documentElement.classList.contains('ps-mod'),
  gartic: getComputedStyle(document.getElementById('content')).visibility,
}));

module.exports['between turns: Gartic\'s message on our page, though Gartic\'s page is hidden under it'] = async (t) => {
  const g = t.page(await open({ storage: settings() }));
  await between(g);
  t.eq(await seen(g), { ours: true, mod: true, gartic: 'hidden' }, 'ours over Gartic\'s');
  t.eq(await g.ps(() => PsOnGartic.modPage.message()), ['WAITING FOR THE NEXT TURN', 'THE GAME IS IN THE ALBUM'], 'its lines read all the same');
  const desk = await g.page.locator('.mod-screen .md-wait').innerText();
  t.ok(desk.includes('WAITING FOR THE NEXT TURN') && desk.includes('THE GAME IS IN THE ALBUM'), 'and on our page: ' + JSON.stringify(desk));
};

module.exports['a popup of Gartic\'s shows over ours; cards we can\'t read leave Gartic\'s page in charge'] = async (t) => {
  // our popups don't run on the moderator's page
  const g = t.page(await open({ storage: settings({ studioPopups: false }) }));
  await between(g);
  await g.ps(() => {
    const w = document.createElement('div');
    w.className = 'popup-wrapper';
    w.innerHTML = '<div class="content"><div class="content-inner"><p>INVALID CODE</p></div></div>';
    document.getElementById('__next').append(w);
  });
  await g.page.waitForTimeout(500);
  t.eq((await seen(g)).ours, false, 'ours steps aside');
  t.eq(await g.ps(() => getComputedStyle(document.querySelector('.popup-wrapper')).visibility), 'visible', 'Gartic\'s popup in view');
  await g.ps(() => document.querySelector('.popup-wrapper').remove());
  await g.page.waitForTimeout(500);
  t.eq((await seen(g)).ours, true, 'and comes back when it\'s gone');
  // a rating page that's changed: cards with nothing we know behind them
  await g.ps(() => { document.querySelector('#content .screen').innerHTML = '<div class="optionRate"><p>a sentence</p></div><div class="optionRate"><p>another</p></div>'; });
  await g.page.waitForTimeout(500);
  t.eq(await seen(g), { ours: false, mod: false, gartic: 'visible' }, 'Gartic\'s own page, not a locked door');
  t.ok(await g.ps(() => PsOnGartic.log.entries().some((e) => e.level === 'warn' && e.area === 'mod')), 'and the Debug log says why');
};

module.exports['Settings › Gartic turns our moderator page off; a button brings it back'] = async (t) => {
  const g = t.page(await open({ storage: settings() }));
  await between(g);
  await g.ps(() => PsOnGartic.settingsWindow.open('gartic'));
  await g.page.waitForTimeout(300);
  await g.page.click('.window .switch[aria-label="Our moderator page"]');
  await g.page.keyboard.press('Escape');
  await g.page.waitForTimeout(500);
  t.eq(await seen(g), { ours: false, mod: false, gartic: 'visible' }, 'off: Gartic\'s page as it comes');
  t.ok(await g.page.locator('.mod-back').isVisible(), 'with a way back');
  await g.page.click('.mod-back');
  await g.page.waitForTimeout(500);
  t.eq(await seen(g), { ours: true, mod: true, gartic: 'hidden' }, 'and ours again');
  t.eq(await g.page.locator('.mod-back').isVisible(), false, 'the button gone');
};

module.exports['the clock ticks without drawing the cards again'] = async (t) => {
  const g = t.page(await open({ storage: settings() }));
  await g.ps(() => {
    window.__png = 0;
    const to = HTMLCanvasElement.prototype.toDataURL;
    // a card's picture: 0.4 of the paper
    HTMLCanvasElement.prototype.toDataURL = function (...a) { if (this.width === 606) window.__png++; return to.apply(this, a); };
  });
  const drawing = (i) => [[1, 1, ['#ff0000', 30, 10], 100 + i * 20, 300, 200, 0, 0, 150]];
  const list = Array.from({ length: 6 }, (_, i) => ({ id: i, user: { nick: 'p' + i }, type: 1, data: drawing(i) }));
  await g.ps((a) => new Function('return ' + a[0])()(a[1]), [fakeMod.toString(), list]);
  await g.page.waitForTimeout(600);
  const clock = () => g.page.locator('.mod-screen .al-ring strong').innerText();
  const a = [await g.ps(() => __png), await clock()];
  await g.page.waitForTimeout(3000);
  const b = [await g.ps(() => __png), await clock()];
  t.eq(a[0], 6, 'one picture per drawing');
  t.eq(b[0], a[0], 'none made again in 3 s');
  t.ok(a[1] !== b[1], 'while the clock went on: ' + a[1] + ' then ' + b[1]);
};

// mod.garticphone.com: no screen of ours there but this one (src/start.js)
const onModSite = async (g) => { await g.ps(() => { PsOnGartic.modPage.site = () => true; }); };
const why = (g) => g.ps(() => [...document.querySelectorAll('.optionRate section')].map((x) => {
  const c = getComputedStyle(x, '::before').content;
  return c === 'none' || c === 'normal' ? null : c.replace(/"/g, '');
}));

module.exports['in the Gartic look: banned words blocked on Gartic\'s own page, each card saying why, confirmed by itself in time; our Settings over it'] = async (t) => {
  const g = t.page(await open({ storage: settings({ look: 'gartic' }) }));
  await onModSite(g);
  await mod(g);
  t.eq(await g.ps(() => document.querySelector('ps-on-gartic').shadowRoot.querySelector('.mod-screen').classList.contains('hidden')), true, 'Gartic\'s page');
  t.eq(await g.page.locator('.mod-back').isVisible(), false, 'no button to ours: it would do nothing');
  t.eq(await g.ps(() => __toggles), [1], 'the stupid one blocked all the same');
  t.eq(await why(g), [null, 'Banned word: stupid', null], 'and its card says why');
  const gear = g.page.locator('.gear-dock').last();
  t.ok(await gear.isVisible(), 'our Settings in a corner');
  await gear.click();
  await g.page.waitForTimeout(300);
  t.ok(await g.page.locator('.window').first().isVisible(), 'and they open');
  await g.page.keyboard.press('Escape');
  t.eq(await g.ps(() => __confirmed), 0, 'not confirmed yet');
  await g.page.waitForTimeout(14500);
  t.eq(await g.ps(() => __confirmed), 1, 'confirmed by itself with about 3 s left, or Gartic would let it through');
};

module.exports['in the Gartic look: a card let through by hand stays through; Gartic\'s Confirm pressed by hand isn\'t pressed again'] = async (t) => {
  const g = t.page(await open({ storage: settings({ look: 'gartic' }) }));
  await mod(g);
  t.eq(await g.ps(() => __toggles), [1], 'blocked by itself');
  await g.ps(() => document.querySelectorAll('.optionRate')[1].click());
  await g.page.waitForTimeout(800);
  t.eq(await g.ps(() => __toggles), [1, 1], 'let through on Gartic\'s card, and not blocked again');
  t.eq(await why(g), [null, null, null], 'nothing says blocked');
  await g.ps(() => document.querySelectorAll('.optionRate')[0].click());
  await g.ps(() => document.querySelector('[class*="Rate_bottom"] button').click());
  await g.page.waitForTimeout(15000);
  t.eq(await g.ps(() => __confirmed), 1, 'once, by the moderator');
};

// as Gartic's page really does it (React): a card's click sets the blocked list from the one of
// its last drawing, so clicks made before it draws again overwrite each other
const garticLike = (list) => {
  const root = document.createElement('div');
  root.className = 'Rate_rate__x';
  root.innerHTML = '<div class="Rate_list__x"></div><div class="Rate_bottom__x"><div><span><button class="button">CONFIRM</button></span></div></div>';
  let drawn = [];
  window.__sent = null;
  const cards = list.map((item) => {
    const c = document.createElement('div');
    c.className = 'optionRate Rate_option__x';
    c.innerHTML = '<div class="Rate_filter__x"><span><p></p></span></div><section><p></p></section>';
    c.querySelector('p').textContent = item.data;
    c.querySelector('section p').textContent = item.user.nick;
    c.addEventListener('click', () => {
      const next = drawn.includes(item.id) ? drawn.filter((x) => x !== item.id) : [...drawn, item.id];
      setTimeout(() => { drawn = next; for (const [i, el] of cards.entries()) el.classList.toggle('Rate_block__x', drawn.includes(list[i].id)); });
    });
    root.querySelector('.Rate_list__x').append(c);
    return c;
  });
  root.querySelector('button').addEventListener('click', () => { window.__sent = drawn.slice(); });
  document.getElementById('__next').append(root);
  root.__reactFiber$test = { memoizedProps: { className: root.className }, return: { memoizedProps: { lang: {}, socket: {}, data: { turnNum: 0, list } }, return: null } };
  PsOnGartic.ui.frame().append(PsOnGartic.modScreen.build());
};

module.exports['two banned sentences in one turn: both blocked, though Gartic\'s page keeps only the last of the clicks made before it draws again'] = async (t) => {
  const list = [
    { id: 0, user: { nick: 'Lia' }, type: 2, data: 'my stupid neighbour' },
    { id: 1, user: { nick: 'Teo' }, type: 2, data: 'pizza on the moon' },
    { id: 2, user: { nick: 'Ada' }, type: 2, data: 'you idiot' },
  ];
  for (const look of ['gartic', 'studio']) {
    const g = t.page(await open({ storage: settings({ look }) }));
    await g.ps((a) => new Function('return ' + a[0])()(a[1]), [garticLike.toString(), list]);
    await g.page.waitForTimeout(1500);
    t.eq(await g.ps(() => [...document.querySelectorAll('.optionRate')].map((c) => /Rate_block/.test(c.className))), [true, false, true], look + ' look: both on Gartic\'s page');
    await g.ps(() => document.querySelector('[class*="Rate_bottom"] button').click());
    t.eq(await g.ps(() => __sent), [0, 2], look + ' look: and both sent with Confirm');
  }
};
