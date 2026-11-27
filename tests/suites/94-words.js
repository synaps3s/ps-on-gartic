// features/words.js and Settings › Words: banned words found, covered on this screen

const { open } = require('../lib');

const settings = (more) => ({ 'ps-on-gartic:settings': JSON.stringify({ wordsLists: { en: true }, ...more }) });

module.exports = {
  'found as written and through the tricks, not inside other words': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    const f = (x) => g.ps((y) => PsOnGartic.words.find(y), x);
    t.eq(await f('you are so stupid'), 'stupid', 'as written');
    t.eq(await f('you are so S7UP1D'), 'stupid', 'numbers for letters, capitals');
    t.eq(await f('so s.t.u.p.i.d'), 'stupid', 'letters set apart');
    t.eq(await f('so stuuuupid'), 'stupid', 'stretched');
    t.eq(await f('a cat surfing on a pizza'), null, 'a clean sentence');
    t.eq(await f('dickens wrote books'), null, 'not inside another word');
    await g.ps(() => PsOnGartic.settings.set('wordsTricks', false));
    t.eq(await f('so s.t.u.p.i.d'), null, 'tricks off: only as written');
  },

  'the list of the language you play in, others only when asked; phrases and ñ': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({}) } }));
    const lang = await g.ps(() => PsOnGartic.words.language());
    t.eq(await g.ps(() => PsOnGartic.words.languages().filter((l) => PsOnGartic.words.listOn(l))), ['en', 'it', 'es'].includes(lang) ? [lang] : [], 'only ' + lang + ' on by itself');
    await g.ps(() => PsOnGartic.settings.set('wordsLists', { it: true, es: true }));
    const f = (x) => g.ps((y) => PsOnGartic.words.find(y), x);
    t.eq(await f('porco che balla'), null, 'a pig is fine');
    t.eq(await f('porco dio'), 'porco dio', 'the phrase is caught');
    t.eq(await f('un cono gelato'), null, 'cono is not coño');
    t.eq(await f('coño'), 'coño', 'coño is');
  },

  'covered on this screen: the word, or the whole sentence; off for 18+ streams': async (t) => {
    const g = t.page(await open({ storage: settings({ wordsMine: ['potato'] }) }));
    const c = (x, o) => g.ps((a) => PsOnGartic.words.cover(a[0], a[1]).text, [x, o]);
    t.eq(await c('my teacher is so stupid'), 'my teacher is so ██████', 'the word under a bar');
    t.eq(await c('a potato dancing'), 'a ██████ dancing', 'your own words too');
    t.eq(await c('una patata', 'a potato'), '██████████', 'translated: caught in the original, the whole of it covered');
    await g.ps(() => PsOnGartic.settings.set('wordsCover', 'all'));
    t.eq(await c('so stupid'), '█████████', 'or the whole sentence');
    await g.ps(() => PsOnGartic.settings.set('wordsOn', false));
    t.eq(await c('so stupid'), 'so stupid', 'off: nothing covered');
  },

  'Settings › Words: your language first, your words, try it': async (t) => {
    const g = t.page(await open({ storage: settings() }));
    await g.ps(() => PsOnGartic.settingsWindow.open('words'));
    await g.page.waitForTimeout(300);
    const body = await g.page.locator('.settings-body').innerText();
    t.ok(body.includes('Check words') && body.includes('Also check other languages'), 'the switch and the other languages');
    await g.page.locator('.settings-body input[aria-label="Add"]').fill('potato');
    await g.page.click('.settings-body button:has-text("Add")');
    await g.page.waitForTimeout(200);
    t.eq(await g.ps(() => PsOnGartic.settings.get('wordsMine')), ['potato'], 'a word of yours');
    await g.page.locator('.settings-body input[aria-label="Try it"]').fill('a big p0tat0');
    t.ok((await g.page.locator('.settings-body .try-result').innerText()).includes('potato'), 'try it: caught');
  },
};
