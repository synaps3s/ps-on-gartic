// Settings › Creator: the Twitch chat through src/bridge.js (features/creator.js)

const { open } = require('../lib');

module.exports = {
  'turning it on asks the bridge to join the channel; off, to leave': async (t) => {
    const g = t.page(await open());
    await g.ps(() => { window.__asked = []; window.addEventListener('message', (e) => { if (e.data && e.data.psTwitch) __asked.push([e.data.psTwitch, e.data.channel || '']); }); });
    await g.page.click('header.bar button[aria-label="Settings"]');
    await g.page.click('.nav-item:has-text("Creator")');
    await g.page.fill('.window input[aria-label="Channel"]', 'My_Channel');
    await g.page.keyboard.press('Enter');
    await g.page.click('.window .switch[aria-label="Use the chat"]');
    await g.page.waitForTimeout(300);
    t.eq(await g.ps(() => __asked[__asked.length - 1]), ['join', 'My_Channel'], 'join, with the channel');
    await g.ps(() => window.postMessage({ psOnGarticBridge: true, psTwitchState: { state: 'joined', channel: 'my_channel' } }, '/'));
    await g.page.waitForTimeout(300);
    t.ok((await g.page.locator('.window .settings-body').innerText()).includes('Reading the chat'), 'says it is reading the chat');
    await g.page.click('.window .switch[aria-label="Use the chat"]');
    await g.page.waitForTimeout(300);
    t.eq(await g.ps(() => __asked[__asked.length - 1][0]), 'leave', 'off: leave');
    t.eq(await g.page.locator('.cr-dock:not(.hidden)').count(), 0, 'no panel while drawing');
  },

  'only the bridge\'s lines are chat: our own requests to it are not': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ creator: true, twitchChannel: 'x', verifyOn: true, verifyWord: 'ok' }) } }));
    await g.ps(() => window.postMessage({ psTwitchChat: { login: 'a', name: 'a', text: 'ok' } }, '/'));
    await g.page.waitForTimeout(200);
    t.eq(await g.ps(() => PsOnGartic.creator.verifiedCount()), 0, 'not counted');
    await g.ps(() => window.postMessage({ psOnGarticBridge: true, psTwitchChat: { login: 'a', name: 'a', text: 'ok' } }, '/'));
    await g.page.waitForTimeout(200);
    t.eq(await g.ps(() => PsOnGartic.creator.verifiedCount()), 1, 'the bridge\'s line is');
  },

  'the word is tied to the player who had that name when it was written: a copycat stays red': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ creator: true, twitchChannel: 'x', verifyOn: true, verifyWord: 'ananas' }) } }));
    const lobby = (users) => g.ps((u) => { PsOnGartic.lobby.store = () => ({ data: { invite: 'ROOM1', users: u } }); }, users);
    const say = async (login, text) => { await g.ps(([l, x]) => window.postMessage({ psOnGarticBridge: true, psTwitchChat: { login: l.toLowerCase(), name: l, text: x } }, '/'), [login, text]); await g.page.waitForTimeout(150); };
    const ok = (nick) => g.ps((n) => PsOnGartic.creator.isVerified(n), nick);
    const host = { id: 1, nick: 'me', owner: true };
    await lobby([host, { id: 2, nick: 'Kura_Pika' }]);
    await say('Kura_Pika', 'ananas');
    t.eq(await ok('Kura_Pika'), true, 'she wrote it: green');
    await lobby([host, { id: 2, nick: 'Kura_Pika' }, { id: 3, nick: 'kura pika' }]);
    t.eq([await ok('Kura_Pika'), await g.ps(() => PsOnGartic.creator.sameName('kura pika'))], [false, true], 'a copycat with her name: both red, "same name"');
    await lobby([host, { id: 4, nick: 'Kura_Pika' }]);
    t.eq(await ok('Kura_Pika'), false, 'she left, someone else took the name: red');
    await say('Zed', 'ANANAS');
    t.eq(await g.ps(() => PsOnGartic.creator.wroteNotIn()), ['Zed'], 'wrote it before joining: listed, not green');
    await lobby([host, { id: 4, nick: 'Kura_Pika' }, { id: 5, nick: 'zed' }]);
    t.eq(await ok('zed'), false, 'joining afterwards is not enough');
    await say('Zed', 'ananas');
    t.eq([await ok('zed'), await g.ps(() => PsOnGartic.creator.wroteNotIn())], [true, []], 'written again once in: green');
    t.eq(await g.ps(() => ['https://www.twitch.tv/My_Chan?sr=a', 'twitch.tv/abc_1', '@someone', 'plain'].map(PsOnGartic.creator.channelOf)), ['My_Chan', 'abc_1', 'someone', 'plain'], 'a link or a name: the channel');
  },
};

