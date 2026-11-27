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
