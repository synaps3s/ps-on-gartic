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
    const lobby = (users) => g.ps((u) => { PsOnGartic.lobby.store = () => ({ data: { code: 'ROOM1', invite: 'ONCE1', users: u } }); }, users);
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

  'a one-time invite doesn\'t undo the green: the room is its code, not the invite': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ creator: true, twitchChannel: 'x', verifyOn: true, verifyWord: 'banana' }) } }));
    // as Gartic's lobby: data.code is the room (its link), data.invite the one-time code that
    // event 37 replaces each time the host copies one
    await g.ps(() => {
      window.__room = { code: 'ROOM7', invite: 'AAAA1111', user: { id: 1 }, users: [{ id: 1, nick: 'host', owner: true }, { id: 2, nick: 'Teo' }] };
      PsOnGartic.lobby.store = () => ({ data: window.__room });
    });
    await g.ps(() => window.postMessage({ psOnGarticBridge: true, psTwitchChat: { login: 'teo', name: 'Teo', text: 'banana!' } }, '/'));
    await g.page.waitForTimeout(200);
    const ok = () => g.ps(() => PsOnGartic.creator.isVerified('Teo'));
    t.eq(await ok(), true, 'green');
    await g.ps(() => { window.__room.invite = 'BBBB2222'; });
    t.eq(await ok(), true, 'still green after a one-time invite');
    await g.ps(() => { window.__room = { ...window.__room, code: 'ROOM8', invite: 'CCCC3333' }; });
    t.eq(await ok(), false, 'another room, where ids start again: red');
  },

  'the chat hides from the stream: !hideme for yourself, !hide and !unhide for the channel and its moderators': async (t) => {
    const g = t.page(await open());
    const say = (m) => g.ps((x) => PsOnGartic.creator.hear(x), m);
    const has = (n) => g.ps((x) => PsOnGartic.hidden.has(x), n);
    await say({ login: 'esprit', name: 'Esprit', text: '!hideme' });
    t.eq([await has('esprit'), await g.ps(() => PsOnGartic.hidden.by('esprit'))], [true, 'self'], '!hideme: hidden, by themselves');
    await say({ login: 'troll', name: 'troll', text: '!hide sad' });
    t.eq(await has('sad'), false, 'a viewer can\'t hide someone else');
    await say({ login: 'modguy', name: 'ModGuy', text: '!hide @Sad', mod: true });
    t.eq([await has('sad'), await g.ps(() => PsOnGartic.hidden.by('sad'))], [true, 'chat'], 'a moderator can');
    await say({ login: 'sad', name: 'sad', text: '!unhideme' });
    t.eq(await has('sad'), true, '!unhideme undoes only what you did yourself');
    await say({ login: 'esprit', name: 'Esprit', text: '!unhideme' });
    t.eq(await has('esprit'), false, 'and that it does');
    await say({ login: 'modguy', name: 'ModGuy', text: '!unhide sad', mod: true });
    t.eq(await has('sad'), false, '!unhide from a moderator');
    await g.ps(() => PsOnGartic.settings.set('chatHide', false));
    await say({ login: 'esprit', name: 'Esprit', text: '!hideme' });
    t.eq(await has('esprit'), false, 'off in Settings: the chat hides nobody');
  },

  'the chat on stream: banned words covered in its phrases and names, and such a phrase can\'t be used': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ creator: true, twitchChannel: 'somechannel', chatPhrases: true, verifyOn: true, verifyWord: 'banana', wordsOn: true, wordsMine: ['badword'] }) } }));
    await g.ps(() => {
      window.__typed = [];
      PsOnGartic.turnPage.page = () => 'start';
      PsOnGartic.turnPage.type = (x) => { window.__typed.push(x); return true; };
    });
    const say = (login, name, text) => g.ps(([l, n, x]) => window.postMessage({ psOnGarticBridge: true, psTwitchChat: { login: l, name: n, text: x } }, '/'), [login, name, text]);
    await say('troll', 'badword_fan', '!frase badword everywhere');
    await say('kind', 'Kind', '!frase a cat on the moon');
    await g.page.waitForTimeout(800);
    const dock = g.page.locator('.cr-dock');
    const text = await dock.innerText();
    t.ok(!/badword/i.test(text), 'nothing of the banned word on the panel: ' + JSON.stringify(text));
    t.ok(text.includes('███████ everywhere') && text.includes('███████_fan'), 'covered, as the players\' nicks');
    t.ok(text.includes('a cat on the moon') && text.includes('Kind'), 'the others as written');
    t.ok(text.includes('Banned word'), 'the panel says why it can\'t be used');
    t.eq(await dock.locator('li:has-text("everywhere") button:has-text("Use")').count(), 0, 'no Use for it');
    t.eq(await g.ps(() => { const i = PsOnGartic.creator.phrases().findIndex((p) => p.login === 'troll'); return [PsOnGartic.creator.usePhrase(i), window.__typed]; }), [false, []], 'refused, nothing typed');
    await dock.locator('li:has-text("a cat on the moon") button:has-text("Use")').click();
    t.eq(await g.ps(() => window.__typed), ['a cat on the moon'], 'the other one goes in the field');

    // the lobby: who wrote the word without being in it, named on stream
    await g.ps(() => {
      PsOnGartic.turnPage.page = () => null;
      PsOnGartic.lobby.here = () => true;
      PsOnGartic.lobby.players = () => [{ nick: 'host', host: true }];
      PsOnGartic.lobby.store = () => ({ data: { code: 'R', users: [{ id: 1, nick: 'host', owner: true }] } });
    });
    await say('troll', 'badword_fan', 'banana');
    await g.page.waitForTimeout(800);
    const lobbyText = await dock.innerText();
    t.ok(lobbyText.includes('███████_fan') && !/badword/i.test(lobbyText), 'not in the lobby, the name covered: ' + JSON.stringify(lobbyText));
  },
};
