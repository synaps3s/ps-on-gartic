// A newer version on GitHub: src/bridge.js asks, the lobby says so, Settings › About shows where you are

const fs = require('fs');
const path = require('path');
const { open } = require('../lib');
const { fakeLobby } = require('./95-lobby');

const latest = (tag) => ({ 'ps-on-gartic:latest': JSON.stringify({ tag, notes: 'What changed:\n\n- **A big thing**\n- Another one\n\nTo install...', at: Date.now() }) });
const lobby = async (storage) => {
  const g = await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ examplesAdded: ['ex-domain-expansion'] }), ...storage } });
  await g.ps((f) => new Function('return ' + f)()(), fakeLobby.toString());
  await g.page.waitForTimeout(2500);
  return g;
};
const pill = (g) => g.page.locator('.lobby-screen .update-pill');

module.exports = {
  'a newer version: a button in the lobby, its changes, Not now hides it till the next one': async (t) => {
    const g = t.page(await lobby(latest('v9.1.0')));
    t.ok(await pill(g).isVisible(), 'the button');
    t.eq(await pill(g).innerText(), '9.1.0 is out', 'saying which');
    await pill(g).click();
    await g.page.waitForTimeout(300);
    t.eq(await g.page.locator('.window .update-list li').allInnerTexts(), ['A big thing', 'Another one'], 'what changed, as plain text');
    t.ok(await g.page.locator('.window .btn:has-text("Download the zip")').isVisible(), 'the download');
    await g.page.click('.window .btn:has-text("Not now")');
    await g.page.waitForTimeout(300);
    t.ok(!(await pill(g).isVisible()), 'hidden after Not now');
    await g.ps(() => PsOnGartic.settingsWindow.open('about'));
    await g.page.waitForTimeout(300);
    t.ok((await g.page.locator('.window').innerText()).includes('9.1.0 is out'), 'About still says so');
  },

  'the same version, or the check off: no button': async (t) => {
    const g = t.page(await lobby(latest('v' + '0.0.1')));
    t.ok(!(await pill(g).isVisible()), 'older: nothing');
    await g.ps(() => PsOnGartic.settingsWindow.open('about'));
    await g.page.waitForTimeout(300);
    t.ok((await g.page.locator('.window').innerText()).includes('This is the latest'), 'About: the latest');
    await g.ps(() => PsOnGartic.settingsWindow.close && PsOnGartic.settingsWindow.close());

    const h = t.page(await lobby({ ...latest('v9.1.0'), 'ps-on-gartic:settings': JSON.stringify({ examplesAdded: ['ex-domain-expansion'], updateCheck: false }) }));
    t.ok(!(await pill(h).isVisible()), 'check off: nothing');
  },

  'bridge.js asks GitHub at most every few hours, and keeps only the version and its notes': async (t) => {
    const g = t.page(await open());
    const src = fs.readFileSync(path.join(__dirname, '..', '..', 'extension', 'src', 'bridge.js'), 'utf8');
    const got = await g.ps(async (code) => {
      localStorage.removeItem('ps-on-gartic:latest');
      const asked = [];
      const fakeFetch = (url) => { asked.push(url); return Promise.resolve({ ok: true, json: () => Promise.resolve({ tag_name: 'v1.2.3', body: '- x', author: { login: 'someone' } }) }); };
      const run = () => new Function('chrome', 'fetch', code)({ runtime: { getURL: () => '' } }, fakeFetch);
      run();
      await new Promise((r) => setTimeout(r, 50));
      run();
      await new Promise((r) => setTimeout(r, 50));
      const kept = JSON.parse(localStorage.getItem('ps-on-gartic:latest'));
      return { asked, kept: Object.keys(kept), tag: kept.tag };
    }, src);
    t.eq(got.asked, ['https://api.github.com/repos/synaps3s/ps-on-gartic/releases/latest'], 'asked once');
    t.eq(got.kept, ['tag', 'notes', 'at'], 'only these kept');
    t.eq(got.tag, 'v1.2.3', 'the version');
  },
};
