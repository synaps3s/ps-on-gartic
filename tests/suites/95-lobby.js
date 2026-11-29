// Lobby screen: players, games, rules, modes

const { open } = require('../lib');

// Fake lobby, behaving like Gartic's pages/lobby (build 7ZN9U_-DiX_eLmlWfyVr6):
//   - store in React context; tab 1 = Presets, 2 = Custom; mode 0 = custom rules
//   - Start plays the open tab; a game's gear opens Custom with its rules
//   - changing a rule (but canvas and moderation) makes the game custom
//   - picking a game over custom rules asks "Discard?"
//   - rules: 5 lists + 4 switches, each row with its icon
//   - elements point at fiber A, which is current only every other render
const fakeLobby = () => {
  document.querySelector('.draw') && document.querySelector('.draw').remove();
  // four of Gartic's games, in its order, with its numbers and rules
  const PRESETS = [{ mode: 1, visible: 1, speed: 2, turns: 3, first: 1, score: 2, animate: 2, keep: 2 }, { mode: 8, speed: 5, first: 3 }, { mode: 20, speed: 7, turns: 6, first: 9 }, { mode: 3, visible: 2, speed: 3 }];
  const NAMES = { 1: 'NORMAL', 8: 'KNOCK-OFF', 20: 'MASTERPIECE', 3: 'SECRET' };
  const ROWS = [['TIME', 'speed', 'ic_time', 10, 'select'], ['TASK FLOW', 'first', 'ic_interaction', 12, 'select'], ['TURNS', 'turns', 'ic_turn', 19, 'select'], ['KEEP DRAWING', 'keep', 'ic_keep', 4, 'select'],
    ['SCOREBOARD', 'score', 'ic_placar', 2, 'switch'], ['SECRECY', 'visible', 'ic_visibility', 2, 'switch'], ['ANIMATION', 'animate', 'ic_configanimation', 2, 'switch'],
    ['CANVAS FORMAT', 'shape', 'ic_square', 3, 'select'], ['MODERATION', 'mod', 'ic_moderation', 2, 'switch']];
  const calls = window.__calls = [];
  const config = { tab: 1, mode: 1, maxUsers: 14, speed: 2, first: 1, turns: 3, keep: 2, score: 2, visible: 1, animate: 2, shape: 1, mod: 2 };
  window.__lobby = config;

  // current/alternate fibers
  let parity = 0;
  const chains = [];
  function fiber(el, levels) {
    const make = () => levels.map(() => ({ memoizedProps: null, return: null, child: null, sibling: null, alternate: null, tag: 0 }));
    const A = make(), B = make();
    const root = {};
    const rootA = { tag: 3, stateNode: root, child: A[A.length - 1], return: null, alternate: null };
    const rootB = { tag: 3, stateNode: root, child: B[B.length - 1], return: null, alternate: rootA };
    rootA.alternate = rootB;
    Object.defineProperty(root, 'current', { get: () => (parity ? rootB : rootA) });
    for (const [S, other, r] of [[A, B, rootA], [B, A, rootB]]) S.forEach((f, i) => { f.return = S[i + 1] || r; f.child = S[i - 1] || null; f.alternate = other[i]; f.memoizedProps = levels[i](); });
    el.__reactFiber$x = A[0];
    chains.push({ A, B, levels });
  }
  // render: the alternate gets the new props and becomes current
  function commit() {
    for (const c of chains) (parity ? c.A : c.B).forEach((f, i) => { f.memoizedProps = c.levels[i](); });
    parity ^= 1;
  }
  const emit = (...a) => calls.push(['emit', ...a]);
  const setConfig = (o) => { Object.assign(config, o); paint(); };

  const root = document.createElement('div');
  root.id = 'content';
  root.innerHTML = `<div class="lobby">
    <div class="left"><h4 class="common-title">PLAYERS 1/14</h4><div class="users"><label class="select"><p>14 PLAYERS</p></label>
      <div class="players"><div class="user-container"><div class="user"><div class="avatar"><span></span></div><span><p class="nick">sad</p></span><figure class="icon iconOwner"></figure></div></div>
      <div class="user-container"><div class="user empty"><div class="avatar"></div><span><p>EMPTY</p></span></div></div></div></div></div>
    <div class="right"><div class="settings"><div class="tabs"><div class="options-tab-item active"><span>PRESETS</span></div><div class="options-tab-item"><span>CUSTOM SETTINGS</span></div></div>
      <div class="data"></div></div><div class="actions"><button>INVITE</button><button>QR</button><button>START</button></div></div></div>
    <div class="pop"></div>`;
  document.body.append(root);
  const lobby = root.querySelector('.lobby'), tabs = root.querySelectorAll('.options-tab-item'), data = root.querySelector('.data'), pop = root.querySelector('.pop');
  fiber(lobby, [() => ({ className: 'lobby' }), () => ({ code: 'ABCD1234', tab: config.tab, mode: config.mode, maxUsers: config.maxUsers, first: config.first, keep: config.keep, emit, setConfig, owner: true }),
    () => ({ value: { data: { configs: { ...config }, invite: 'ONCE5678' }, emit, setConfig } })]);

  // a game picked (Gartic's games onChange)
  const apply = (n) => { setConfig({ mode: n, ...PRESETS[0], ...PRESETS.find((p) => p.mode === n) }); emit(26, n); };
  const pick = (n) => {
    if (config.mode !== 0) { apply(n); return; }
    pop.innerHTML = '<div class="popup-wrapper"><h3>DISCARD?</h3><div class="buttons"><button>NO</button><button>YES</button></div></div>';
    const close = () => { pop.innerHTML = ''; };
    const buttons = [{ value: 'NO' }, { value: 'YES', onClick: () => { apply(n); close(); } }];
    const [no, yes] = pop.querySelectorAll('button');
    fiber(no, [() => ({}), () => ({ value: 'NO' }), () => ({ type: 5, title: 'DISCARD?', buttons })]);
    no.onclick = close;
    yes.onclick = () => buttons[1].onClick();
  };
  // a rule changed (Gartic's u)
  const rule = (key, v) => {
    const n = parseInt(v, 10);
    calls.push([key, n]);
    setConfig({ [key]: n });
    emit(18, { [key]: n });
    if (key !== 'shape' && key !== 'mod' && config.mode !== 0) { setConfig({ mode: 0 }); emit(26, 0); }
  };
  let mounted = 0;
  function mount() {
    mounted = config.tab;
    if (config.tab === 1) {
      data.innerHTML = PRESETS.map((p) => `<div class="game-container"><div class="game"><figure></figure><section class="description"><h4>${NAMES[p.mode]}</h4><p>About ${NAMES[p.mode]}</p></section></div></div>`).join('');
      data.querySelectorAll('.game').forEach((g, i) => {
        const n = PRESETS[i].mode;
        fiber(g, [() => ({ className: 'game' }), () => ({ value: n, checked: n === config.mode, onClick: pick, onConfig: () => { setConfig({ tab: 2 }); emit(18, { tab: 2 }); calls.push(['gear']); } })]);
      });
    } else {
      data.innerHTML = '<div class="config"><div class="listconf">' + ROWS.map(([title, , ico, , kind]) => `<div class="label"><div class="legend"><i class="${ico}"></i><span><h5 class="${ico}">${title}</h5><p>About ${title.toLowerCase()}</p></span></div><section>${kind === 'select' ? '<label class="select"><select></select></label>' : '<div class="switch"><input type="radio"><label>A</label><input type="radio"><label>B</label></div>'}</section></div>`).join('')
        + '</div><div class="estimatedTime"><span><p>ESTIMATED DURATION: 8 MINUTES</p></span></div></div>';
      data.querySelectorAll('.listconf > .label').forEach((row, i) => {
        const [, key, , n] = ROWS[i];
        fiber(row.querySelector('section > *'), [() => ({}), () => ({ others: false, value: config[key], options: Array.from({ length: n }, (_, k) => [k + 1, 'CHOICE ' + (k + 1)]), onChange: (v) => rule(key, v) })]);
      });
    }
  }
  function paint() {
    if (mounted !== config.tab) mount();
    tabs.forEach((t, i) => t.classList.toggle('active', i === config.tab - 1));
    data.querySelectorAll('.game').forEach((g, i) => g.classList.toggle('checked', PRESETS[i].mode === config.mode));
    commit();
  }
  tabs.forEach((t, i) => t.addEventListener('click', () => { setConfig({ tab: i + 1 }); emit(27, i + 1); }));
  const cap = root.querySelector('.users label.select');
  fiber(cap, [() => ({}), () => ({ value: config.maxUsers, options: [[8, '8 PLAYERS'], [14, '14 PLAYERS']], onChange: (v) => setConfig({ maxUsers: +v }) })]);
  root.querySelectorAll('.actions button')[2].addEventListener('click', () => calls.push(['start', config.tab, config.mode, { ...config }]));
  paint();
};

// example modes already seeded (and deleted)
const clean = () => open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ examplesAdded: ['ex-domain-expansion'] }) } });
const setup = async (g) => { await g.ps((f) => new Function('return ' + f)()(), fakeLobby.toString()); await g.page.waitForTimeout(2500); };
const last = (g, what) => g.ps((w) => [...__calls].reverse().find((c) => c[0] === w) || null, what);
const rulesOf = (c) => ({ speed: c.speed, first: c.first, turns: c.turns, keep: c.keep, score: c.score, visible: c.visible, animate: c.animate, shape: c.shape, mod: c.mod });
const choose = async (g, rule, choice) => {
  await g.page.click('.lobby-screen .lb-rule:has-text("' + rule + '") .pick');
  await g.page.click('.pick-list button:has-text("' + choice + '")');
  await g.page.waitForTimeout(700);
};
const shown = (g, rule) => g.page.locator('.lobby-screen .lb-rule:has-text("' + rule + '") .pick').innerText();

module.exports = {
  'our lobby: players, Gartic\'s games and their rules, over Gartic\'s own': async (t) => {
    const g = t.page(await clean());
    await setup(g);
    t.ok(await g.page.locator('.lobby-screen').isVisible(), 'shown');
    t.eq(await g.ps(() => document.documentElement.classList.contains('ps-lobby')), true, 'Gartic\'s hidden underneath');
    t.ok((await g.page.locator('.lobby-screen .lb-players').innerText()).includes('sad'), 'the players');
    // first run reads rule names from Gartic's Custom tab, then goes back
    t.eq(await g.page.locator('.lobby-screen .lb-tile').count(), 4, 'Gartic\'s games');
    t.eq(await g.page.locator('.lobby-screen .lb-rule').count(), 9, 'all the rules, the switches too');
    t.eq(await g.ps(() => [__lobby.tab, __lobby.mode]), [1, 1], 'Gartic back on its Presets tab, Normal untouched');
    await g.ps(() => {
      const k = Object.keys(localStorage).find((x) => x.startsWith('ps-on-gartic:catalog:'));
      const c = JSON.parse(localStorage.getItem(k));
      c.games[1].about = 'A long description '.repeat(12);
      localStorage.setItem(k, JSON.stringify(c));
      PsOnGartic.lobbyScreen.update(true);
    });
    // 480px = two tiles per row
    const sizes = await g.ps(() => {
      const sr = [...document.querySelectorAll('*')].map((e) => e.shadowRoot).find((r) => r && r.querySelector('.lb-tiles'));
      sr.querySelector('.lb-tiles').style.width = '480px';
      return [...sr.querySelectorAll('.lb-tile')].map((t) => { const b = t.getBoundingClientRect(); return Math.round(b.width) + 'x' + Math.round(b.height) + '@' + Math.round(b.top); });
    });
    t.ok(sizes.length === 4 && new Set(sizes.map((x) => x.split('@')[0])).size === 1 && new Set(sizes.map((x) => x.split('@')[1])).size === 2, 'every tile the same size, row after row: ' + sizes.join(' '));
    await g.ps(() => { const sr = [...document.querySelectorAll('*')].map((e) => e.shadowRoot).find((r) => r && r.querySelector('.lb-tiles')); sr.querySelector('.lb-tiles').style.width = ''; });
    await g.page.click('.lobby-screen .lb-tile:has-text("Masterpiece")');
    await g.page.waitForTimeout(800);
    t.eq(await g.ps(() => [__lobby.mode, __lobby.tab]), [20, 1], 'Masterpiece picked');
    t.ok((await shown(g, 'Time')).includes('Choice 7'), 'its time, as Gartic has it now');
    await choose(g, 'Time', 'Choice 9');
    t.eq(await g.ps(() => [__lobby.tab, __lobby.mode, __lobby.speed, __lobby.turns]), [2, 0, 9, 6], 'Custom tab, Masterpiece with the time changed');
    t.ok((await shown(g, 'Time')).includes('Choice 9'), 'and shown at once');
    t.eq(await g.ps(() => PsOnGartic.lobby.values().speed), 9, 'read from what\'s on screen, not the copy before');
    await choose(g, 'Secrecy', 'Choice 2');
    t.eq(await g.ps(() => __lobby.visible), 2, 'a switch too');
    t.ok((await g.page.locator('.lobby-screen .lb-title b').innerText()).includes('with your changes'), 'the title says so');
    await g.page.click('.lobby-screen .lb-opts button:has-text("QR code")');
    t.ok((await g.page.locator('.window .lb-qr code').innerText()).endsWith('/ABCD1234'), 'the room\'s link, with its code');
    t.eq(await g.page.locator('.window .lb-qr > svg').count(), 1, 'and its QR code');
    await g.page.keyboard.press('Escape');
    t.ok((await g.ps(() => PsOnGartic.lobby.settingsLink())).includes('/en?m=9'), 'the rules link keeps the language');
    // through Gartic's "Discard?" popup
    await g.page.click('.lobby-screen .lb-right button:has-text("Back to the rules of")');
    await g.page.waitForTimeout(1500);
    t.eq(await g.ps(() => [__lobby.mode, __lobby.tab, __lobby.speed, __lobby.visible]), [20, 1, 7, 1], 'Masterpiece as it is');
    await g.ps(() => { PsOnGartic.settings.set('language', 'it'); PsOnGartic.i18n.use('it'); });
    await g.page.waitForTimeout(800);
    t.ok((await g.page.locator('.lobby-screen .lb-players').innerText()).includes('sad'), 'the players, after changing language');
    t.eq(await g.page.locator('.lobby-screen .lb-tile').count(), 4, 'the games, after changing language');
  },

  'your modes start the game they were made on, with their own rules': async (t) => {
    const g = t.page(await clean());
    await setup(g);
    // 'Big art': plain Masterpiece
    await g.page.click('.lobby-screen .lb-tile:has-text("Masterpiece")');
    await g.page.waitForTimeout(600);
    await g.page.click('.lobby-screen .lb-tabs button:has-text("Your modes")');
    await g.page.click('.lobby-screen .lb-tile.add');
    await g.page.locator('.window input.text').first().fill('Big art');
    await g.page.click('.window button:has-text("Save mode")');
    // 'Slow art': Masterpiece, slowest time, wide canvas
    await g.page.click('.lobby-screen .lb-tabs button:has-text("Gartic")');
    await choose(g, 'Time', 'Choice 1');
    await choose(g, 'Canvas format', 'Choice 2');
    await g.page.click('.lobby-screen .lb-tabs button:has-text("Your modes")');
    await g.page.click('.lobby-screen .lb-tile.add');
    await g.page.locator('.window input.text').first().fill('Slow art');
    t.eq(await g.page.locator('.window .lb-step-row').count(), 1, 'one line per turn of the rules: Masterpiece is a single turn');
    await g.page.locator('.window .lb-step-row textarea').fill('Draw an item');
    await g.page.click('.window button:has-text("Add a turn")');
    await g.page.locator('.window .lb-step-row textarea').nth(1).fill('Draw a portal');
    await g.page.click('.window .lb-after-pick button:has-text("Start over")');
    await g.page.locator('.window textarea.lb-textarea').fill('Example: a teddy bear');
    await g.page.click('.window button:has-text("Save mode")');
    t.eq(await g.ps(() => { const m = PsOnGartic.settings.get('modes')[1]; return [m.v, m.steps, m.after, m.explain]; }), [3, ['Draw an item', 'Draw a portal'], 'loop', 'Example: a teddy bear'], 'the turns, what comes after them, and the notes');
    const modes = await g.ps(() => PsOnGartic.settings.get('modes').map((m) => [m.name, m.mode, m.rules.speed, m.rules.turns, m.rules.shape]));
    t.eq(modes, [['Big art', 20, 7, 6, 1], ['Slow art', 20, 1, 6, 2]], 'saved with their game and every rule');
    // back to Normal, through "Discard?"
    await g.page.click('.lobby-screen .lb-tabs button:has-text("Gartic")');
    await g.page.click('.lobby-screen .lb-tile:has-text("Normal")');
    await g.page.waitForTimeout(1500);
    t.eq(await g.ps(() => [__lobby.mode, __lobby.tab]), [1, 1], 'Normal now');
    await g.page.click('.lobby-screen .lb-tabs button:has-text("Your modes")');
    await g.page.fill('.lobby-screen .lb-search input', 'slow');
    await g.page.click('.lobby-screen .lb-tile.cover:not(.hidden)');
    t.ok((await g.page.locator('.window').innerText()).includes('Draw an item'), 'the summary shows the turns');
    await g.page.click('.window button:has-text("Start with this mode")');
    await g.page.waitForTimeout(3500);
    const slow = await last(g, 'start');
    t.eq([slow[1], slow[2], rulesOf(slow[3])], [2, 0, { speed: 1, first: 9, turns: 6, keep: 2, score: 2, visible: 1, animate: 2, shape: 2, mod: 2 }], 'started as Masterpiece with the slow clock and wide canvas');
    t.ok((await g.ps(() => __calls.map((c) => c[0]))).includes('gear'), 'through Masterpiece\'s gear, keeping its rules');
    await g.page.fill('.lobby-screen .lb-search input', 'big');
    await g.page.click('.lobby-screen .lb-tile.cover:not(.hidden)');
    await g.page.click('.window button:has-text("Start with this mode")');
    await g.page.waitForTimeout(3500);
    const big = await last(g, 'start');
    // canvas isn't part of a game: mode stays 20, not custom
    t.eq([big[2], rulesOf(big[3])], [20, { speed: 7, first: 9, turns: 6, keep: 2, score: 2, visible: 1, animate: 2, shape: 1, mod: 2 }], 'started as Masterpiece itself, canvas back to its own');
  },

  'the mode in use follows the rules you change, and Start plays them': async (t) => {
    const g = t.page(await clean());
    await setup(g);
    await g.page.click('.lobby-screen .lb-tabs button:has-text("Your modes")');
    await g.page.click('.lobby-screen .lb-tile.add');
    await g.page.locator('.window input.text').first().fill('test');
    await g.page.click('.window button:has-text("Save mode")');
    await g.page.click('.lobby-screen .lb-tile.cover');
    await g.page.click('.window button:has-text("Use these rules")');
    await g.page.waitForTimeout(1500);
    await choose(g, 'Turns', 'Choice 5');
    await choose(g, 'Animation', 'Choice 1');
    const m = await g.ps(() => PsOnGartic.settings.get('modes')[0]);
    t.eq([m.rules.turns, m.rules.animate], [5, 1], 'kept in the mode, nothing else to press');
    await g.page.click('.lobby-screen .lb-tabs button:has-text("Gartic")');
    await g.page.click('.lobby-screen .lb-tile:has-text("Knock-off")');
    await g.page.waitForTimeout(1500);
    await g.page.click('.lobby-screen .lb-tabs button:has-text("Your modes")');
    await g.page.click('.lobby-screen .lb-tile.cover');
    await g.page.click('.window button:has-text("Start with this mode")');
    await g.page.waitForTimeout(3500);
    const s = await last(g, 'start');
    t.eq([s[1], s[3].turns, s[3].animate, s[3].speed], [2, 5, 1, 2], 'Normal with 5 turns and no animation');
  },

  'modes saved by older versions start as they should': async (t) => {
    const old = [
      // 0.8.0: list position, Normal's rules, Italian names
      { id: 'old1', name: 'tes', game: 'Capolavoro', gameIndex: 2, rules: { speed: 2, first: 1, turns: 3 }, ruleNames: { Tempo: 'Normale' }, tags: [] },
      // 0.8.2: rules by position, canvas stored as 'score'
      { id: 'old2', name: 'wide', mode: 1, custom: true, rules: { speed: 2, first: 1, turns: 5, keep: 2, score: 2 }, ruleNames: { Tempo: 'Normale' }, tags: [] },
    ];
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ modes: old, examplesAdded: ['ex-domain-expansion'] }) } }));
    await setup(g);
    await g.page.click('.lobby-screen .lb-tabs button:has-text("Your modes")');
    t.ok((await g.page.locator('.lobby-screen .lb-tile.cover').first().innerText()).includes('Masterpiece'), 'named the way Gartic names it now');
    await g.page.locator('.lobby-screen .lb-tile.cover').first().click();
    await g.page.click('.window button:has-text("Start with this mode")');
    await g.page.waitForTimeout(3500);
    t.eq((await last(g, 'start')).slice(1, 3), [1, 20], 'Masterpiece itself, not Normal');
    await g.page.locator('.lobby-screen .lb-tile.cover').nth(1).click();
    await g.page.click('.window button:has-text("Start with this mode")');
    await g.page.waitForTimeout(3500);
    const s = await last(g, 'start');
    t.eq([s[1], s[3].turns, s[3].shape, s[3].score], [2, 5, 2, 2], 'Normal with 5 turns and the wide canvas, the scoreboard untouched');
  },

  'the example that comes with it: Domain Expansion, as NataDeGallery has it': async (t) => {
    const g = t.page(await open());
    await setup(g);
    await g.page.click('.lobby-screen .lb-tabs button:has-text("Your modes")');
    t.eq(await g.page.locator('.lobby-screen .lb-tile.cover').count(), 1, 'there, the first time');
    await g.page.click('.lobby-screen .lb-tile.cover');
    const box = await g.page.locator('.window').innerText();
    t.ok(box.includes('Made by Rottenappleee') && box.includes('natadegallery?mode=domain-expansion'), 'with its credit and its page');
    t.ok(box.includes('Turn 2') && box.includes('Draw the domain of the OC you got'), 'and what to do in each turn, from its old explanation');
    // Twitch: 500 chars per message
    t.ok(await g.page.locator('.window button:has-text("Copy for chat")').isVisible(), 'a button to copy it for the chat');
    const parts = await g.ps(() => PsOnGartic.modes.chatParts(PsOnGartic.modes.byId('ex-domain-expansion')));
    t.eq(parts.length, 1, 'one message (454 characters)');
    t.ok(parts[0].startsWith('Domain Expansion: Turn 1: ') && parts[0].endsWith('(mode by Rottenappleee)') && !parts[0].includes('\n'), 'one line, with the credit');
    const long = await g.ps(() => PsOnGartic.modes.chatParts({ name: 'Long', explain: Array.from({ length: 12 }, (_, i) => 'Turn ' + (i + 1) + ': draw something with plenty of detail in it').join('\n') }));
    t.ok(long.length === 2 && long.every((p) => p.length <= 500) && long[0].endsWith('(1/2)') && long[1].endsWith('(2/2)'), 'a longer one in numbered parts of 500 at most');
    t.ok(parts.join(' ').includes('Turn 1: Draw your OC (in a fight pose or a normal pose). | Turn 2: Draw the domain'), 'the turns split by a bar');
    await g.page.click('.window button:has-text("Start with this mode")');
    await g.page.waitForTimeout(3500);
    const s = await last(g, 'start');
    t.eq([s[1], s[2], { speed: s[3].speed, first: s[3].first, turns: s[3].turns, keep: s[3].keep, visible: s[3].visible, animate: s[3].animate }],
      [2, 0, { speed: 7, first: 3, turns: 10, keep: 1, visible: 1, animate: 2 }], 'host\'s decision, 2 turns, only drawings, all drawings kept, no secrecy, no animation');
    await g.page.click('.lobby-screen .lb-tile.cover');
    await g.page.click('.window button:has-text("Delete")');
    await g.page.reload();
    await setup(g);
    await g.page.click('.lobby-screen .lb-tabs button:has-text("Your modes")');
    t.eq(await g.page.locator('.lobby-screen .lb-tile.cover').count(), 0, 'deleted for good');
  },

  'old explanations become turns, and the drawing screen says what this turn asks for': async (t) => {
    const g = t.page(await open());
    const split = await g.ps(() => PsOnGartic.modes.splitExplain('1st turn: draw an item.\n2nd turn: a portal\ngoing on here\n\nExample: a bear.'));
    t.eq(split, { steps: ['Draw an item.', 'A portal going on here'], explain: 'Example: a bear.' }, 'numbered turns, a line that goes on, the rest as notes');
    await g.ps(() => PsOnGartic.settings.set('activeMode', 'ex-domain-expansion'));
    const atTurn = (n) => g.ps(async (turnNum) => {
      const ws = new EventTarget();
      Object.setPrototypeOf(ws, WebSocket.prototype);
      Object.defineProperty(ws, 'readyState', { value: 1 });
      ws.send('42[2,5]');
      ws.dispatchEvent(new MessageEvent('message', { data: '42[2,11,' + JSON.stringify({ turnNum, screen: 5, previous: null }) + ']' }));
      await new Promise((r) => setTimeout(r, 300));
      const sr = [...document.querySelectorAll('*')].map((e) => e.shadowRoot).find(Boolean);
      return sr.querySelector('.bar .howto').lastChild.textContent;
    }, n);
    t.ok((await atTurn(0)).startsWith('Turn 1: Draw your OC'), 'turn 1');
    t.ok((await atTurn(1)).startsWith('Turn 2: Draw the domain'), 'turn 2');
    t.ok((await atTurn(3)).startsWith('Turn 4: Draw the domain'), 'more turns than lines: the last one goes on');
    await g.page.click('.bar .howto');
    t.eq(await g.page.locator('.window .lb-steps li.now b').innerText(), 'Turn 2', 'the window marks the line in use');
  },

  'the host removes a player from their row, through Gartic\'s own Kick?': async (t) => {
    const g = t.page(await clean());
    await setup(g);
    await g.ps(() => {
      const row = document.createElement('div');
      row.className = 'user-container';
      row.innerHTML = '<div class="user"><div class="avatar"><span></span></div><span><p class="nick">esprit</p></span></div>';
      document.querySelector('.lobby .players').prepend(row);
      row.firstChild.__reactFiber$test = { memoizedProps: { className: 'user' }, return: { memoizedProps: { onKick: () => { window.__kicked = 'esprit'; } }, return: null } };
    });
    await g.page.waitForTimeout(800);
    t.eq(await g.page.locator('.lobby-screen .lb-player:has-text("esprit") .lb-kick').count(), 1, 'a Remove button on their row');
    t.eq(await g.page.locator('.lobby-screen .lb-player:has-text("sad") .lb-kick').count(), 0, 'none on yours');
    await g.page.click('.lobby-screen .lb-player:has-text("esprit") .lb-kick');
    t.eq(await g.ps(() => window.__kicked), 'esprit', 'Gartic\'s own kick, which asks first');
  },

  'a player Gartic marks in red (the moderator blocked something of theirs) is red in our list too': async (t) => {
    const g = t.page(await clean());
    await setup(g);
    await g.ps(() => {
      const row = document.createElement('div');
      row.className = 'user-container';
      row.innerHTML = '<div class="user alert"><div class="avatar"><span></span></div><span><p class="nick">rossa</p></span></div>';
      document.querySelector('.lobby .players').prepend(row);
    });
    await g.page.waitForTimeout(800);
    t.eq(await g.page.locator('.lobby-screen .lb-player.blocked:has-text("rossa") .lb-tag.blocked').innerText(), 'Blocked', 'red, and says why');
    t.eq(await g.page.locator('.lobby-screen .lb-player.blocked').count(), 1, 'only that one');
  },

  'stream: players who wrote the word in the Twitch chat turn green, the others red': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ examplesAdded: ['ex-domain-expansion'], creator: true, twitchChannel: 'mychannel', verifyOn: true, verifyWord: 'Ananas' }) } }));
    await setup(g);
    await g.ps(() => {
      for (const nick of ['Kura_Pika', 'teo']) {
        const row = document.createElement('div');
        row.className = 'user-container';
        row.innerHTML = '<div class="user"><div class="avatar"><span></span></div><span><p class="nick">' + nick + '</p></span></div>';
        document.querySelector('.lobby .players').prepend(row);
      }
    });
    await g.page.waitForTimeout(800);
    t.eq(await g.page.locator('.lobby-screen .lb-player.unverified').count(), 2, 'both red to start with');
    t.eq(await g.page.locator('.lobby-screen .lb-player:has-text("sad").unverified').count(), 0, 'never the host (the streamer)');
    t.ok((await g.page.locator('.cr-dock').innerText()).includes('0/2'), 'the panel: nobody yet');
    await g.ps(() => {
      const say = (login, name, text) => window.postMessage({ psOnGarticBridge: true, psTwitchChat: { login, name, text } }, '/');
      say('kura_pika', 'Kura_Pika', 'ok ho letto, ANANAS!');
      say('someone', 'Someone', 'pineapple');
    });
    await g.page.waitForTimeout(800);
    t.eq(await g.page.locator('.lobby-screen .lb-player.verified:has-text("Kura") .lb-tag.verified').count(), 1, 'the one who wrote it: green');
    t.eq(await g.page.locator('.lobby-screen .lb-player.unverified:has-text("teo")').count(), 1, 'the other one still red');
    const dock = await g.page.locator('.cr-dock').innerText();
    t.ok(dock.includes('1/2') && dock.includes('teo'), 'the panel says who is missing: ' + dock.replace(/\n/g, ' | '));
  },

  'the length of the game: Gartic writes "undefined" when the time is Infinite, and that isn\'t shown': async (t) => {
    const g = t.page(await open());
    const res = await g.ps(() => {
      const box = document.createElement('div');
      box.className = 'lobby';
      box.innerHTML = '<div class="estimatedTime"><span><p>ESTIMATED DURATION: UNDEFINED</p></span></div>';
      document.body.append(box);
      const none = PsOnGartic.lobby.time();
      box.querySelector('p').textContent = 'ESTIMATED DURATION: 12 MINUTES';
      return [none, PsOnGartic.lobby.time()];
    });
    t.eq(res, ['', '12 minutes'], 'nothing for Infinite, the minutes otherwise');
  },
};

// for other suites (not a test: not enumerable)
Object.defineProperty(module.exports, 'fakeLobby', { value: fakeLobby, enumerable: false });
