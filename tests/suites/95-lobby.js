// Lobby screen: players, games, rules

const { open } = require('../lib');

// Fake lobby, behaving like Gartic's pages/lobby (build 7ZN9U_-DiX_eLmlWfyVr6):
//   - store in React context; tab 1 = Presets, 2 = Custom; mode 0 = custom rules
//   - Start plays the open tab; a game's gear opens Custom with its rules
//   - changing a rule (but canvas and moderation) makes the game custom
//   - picking a game over custom rules asks "Discard?"
//   - rules: 5 lists + 4 switches, each row with its icon
//   - elements point at fiber A, which is current only every other render
//   - real: Gartic's own English names and values, its <select> (value read only when it's
//     created, changes come back through 'change') and its radio switches
const fakeLobby = (o = {}) => {
  document.querySelector('.draw') && document.querySelector('.draw').remove();
  // four of Gartic's games, in its order, with its numbers and rules
  const PRESETS = [{ mode: 1, visible: 1, speed: 2, turns: 3, first: 1, score: 2, animate: 2, keep: 2 }, { mode: 8, speed: 5, first: 3 }, { mode: 20, speed: 7, turns: 6, first: 9 }, { mode: 3, visible: 2, speed: 3 }];
  const NAMES = { 1: 'NORMAL', 8: 'KNOCK-OFF', 20: 'MASTERPIECE', 3: 'SECRET' };
  const ROWS = [['TIME', 'speed', 'ic_time', 10, 'select'], ['TASK FLOW', 'first', 'ic_interaction', 12, 'select'], ['TURNS', 'turns', 'ic_turn', 19, 'select'], ['KEEP DRAWING', 'keep', 'ic_keep', 4, 'select'],
    ['SCOREBOARD', 'score', 'ic_placar', 2, 'switch'], ['SECRECY', 'visible', 'ic_visibility', 2, 'switch'], ['ANIMATION', 'animate', 'ic_configanimation', 2, 'switch'],
    ['CANVAS FORMAT', 'shape', 'ic_square', 3, 'select'], ['MODERATION', 'mod', 'ic_moderation', 2, 'switch']];
  // pages/lobby and lobby.json (en): value, name; the switches' radio names
  const REAL = {
    speed: [[1, 'SLOW'], [2, 'NORMAL'], [3, 'FAST'], [4, 'DYNAMIC'], [5, 'REGRESSIVE'], [6, 'INFINITE'], [7, 'HOST\'S DECISION'], [8, 'PROGRESSIVE'], [9, 'FASTER FIRST TURN'], [10, 'SLOWER FIRST TURN']],
    first: [[1, 'WRITING, DRAWING'], [2, 'DRAWING, WRITING'], [3, 'ONLY DRAWINGS'], [4, 'WRITING ONLY AT THE BEGINNING AND THE END'], [5, 'WRITING ONLY AT THE BEGINNING'], [6, 'WRITING ONLY AT THE END'],
      [7, 'SINGLE SENTENCE'], [8, 'SINGLE DRAWING'], [9, 'SOLO DRAWING'], [10, 'DRAWINGS WITH A BACKGROUND'], [11, 'DRAWINGS WITH A BACKGROUND, NO PREVIEW'], [12, 'ONLY WRITING']],
    turns: [[1, 'FEW'], [2, 'MOST'], [3, 'ALL'], [12, 'ALL +1'], [4, '200%'], [5, '300%'], [6, 'SINGLE TURN'], [10, '2 TURNS'], [11, '3 TURNS'], [17, '4 TURNS'], [7, '5 TURNS'],
      [13, '6 TURNS'], [14, '7 TURNS'], [15, '8 TURNS'], [16, '9 TURNS'], [8, '10 TURNS'], [18, '15 TURNS'], [9, '20 TURNS'], [19, '30 TURNS']],
    keep: [[1, 'ALL DRAWINGS'], [2, 'DISABLED'], [3, 'ONLY THE PREVIOUS DRAWING'], [4, 'CONNECTED BY THE TOP']],
    score: [[1, 'ON'], [2, 'OFF']], visible: [[1, 'OFF'], [2, 'ON']], animate: [[1, 'ON'], [2, 'OFF']],
    shape: [[1, 'STANDARD'], [2, 'SQUARE'], [3, 'PHOTO']], mod: [[1, 'ON'], [2, 'OFF']],
  };
  const RADIO = { score: 'score', visible: 'visibility', animate: 'animate', mod: 'moderation' };
  const optionsOf = (key, n) => (o.real ? REAL[key] : Array.from({ length: n }, (_, k) => [k + 1, 'CHOICE ' + (k + 1)]));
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
      const control = (key, n, kind) => {
        if (!o.real) return kind === 'select' ? '<label class="select"><select></select></label>' : '<div class="switch"><input type="radio"><label>A</label><input type="radio"><label>B</label></div>';
        const list = optionsOf(key, n);
        if (kind === 'select') return `<label class="select"><select name="${key}">${list.map(([v, name]) => `<option value="${v}">${name}</option>`).join('')}</select></label>`;
        return '<div class="switch">' + list.map(([v, name], k) => `<input type="radio" id="${RADIO[key]}_${k}" value="${v}" name="${RADIO[key]}"><label for="${RADIO[key]}_${k}">${name}</label>`).join('') + '</div>';
      };
      data.innerHTML = '<div class="config"><div class="listconf">' + ROWS.map(([title, key, ico, n, kind]) => `<div class="label"><div class="legend"><i class="${ico}"></i><span><h5 class="${ico}">${title}</h5><p>About ${title.toLowerCase()}</p></span></div><section>${control(key, n, kind)}</section></div>`).join('')
        + '</div><div class="estimatedTime"><span><p>ESTIMATED DURATION: 8 MINUTES</p></span></div></div>';
      data.querySelectorAll('.listconf > .label').forEach((row, i) => {
        const [, key, , n, kind] = ROWS[i];
        const box = row.querySelector('section > *');
        fiber(box, [() => ({}), () => ({ others: false, value: config[key], options: optionsOf(key, n), onChange: (v) => rule(key, v) })]);
        if (!o.real) return;
        // like React: a select gets its value once, radios follow the store; both answer 'change'
        const sel = box.querySelector('select');
        if (sel) { sel.value = String(config[key]); sel.__reactProps$x = {}; sel.addEventListener('change', () => rule(key, sel.value)); }
        box.querySelectorAll('input[type=radio]').forEach((r) => r.addEventListener('change', () => { if (r.checked) rule(key, r.value); }));
      });
    }
  }
  function paint() {
    if (mounted !== config.tab) mount();
    tabs.forEach((t, i) => t.classList.toggle('active', i === config.tab - 1));
    data.querySelectorAll('.game').forEach((g, i) => g.classList.toggle('checked', PRESETS[i].mode === config.mode));
    data.querySelectorAll('.listconf > .label').forEach((row, i) => row.querySelectorAll('input[type=radio]').forEach((r) => { r.checked = r.value === String(config[ROWS[i][1]]); }));
    commit();
  }
  tabs.forEach((t, i) => t.addEventListener('click', () => { setConfig({ tab: i + 1 }); emit(27, i + 1); }));
  const cap = root.querySelector('.users label.select');
  fiber(cap, [() => ({}), () => ({ value: config.maxUsers, options: [[8, '8 PLAYERS'], [14, '14 PLAYERS']], onChange: (v) => setConfig({ maxUsers: +v }) })]);
  root.querySelectorAll('.actions button')[2].addEventListener('click', () => calls.push(['start', config.tab, config.mode, { ...config }]));
  paint();
};

const clean = () => open();
const setup = async (g, o = {}) => { await g.ps(([f, opts]) => new Function('return ' + f)()(opts), [fakeLobby.toString(), o]); await g.page.waitForTimeout(2500); };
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
    t.eq(await g.page.locator('.lobby-screen .lb-tile').count(), 5, 'Gartic\'s games, and Custom');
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
    t.ok(sizes.length === 5 && new Set(sizes.map((x) => x.split('@')[0])).size === 1 && new Set(sizes.map((x) => x.split('@')[1])).size === 3, 'every tile the same size, row after row: ' + sizes.join(' '));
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
    t.eq(await g.page.locator('.lobby-screen .lb-tile').count(), 5, 'the games, after changing language');
  },

  'Gartic\'s lobby under ours: out of sight and out of reach, but its text reads as on screen': async (t) => {
    const g = t.page(await clean());
    await setup(g, { real: true });
    const r = await g.ps(() => {
      const lobby = document.querySelector('.lobby');
      const tab = lobby.querySelectorAll('.options-tab-item')[1];
      const b = tab.getBoundingClientRect();
      const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
      return { text: tab.innerText.trim(), inert: lobby.inert, opacity: getComputedStyle(lobby).opacity, onGartic: !!(hit && hit.closest && hit.closest('.lobby')) };
    });
    t.eq(r.text, 'CUSTOM SETTINGS', 'its text, for extensions that find their way by it');
    t.eq([r.inert, r.opacity, r.onGartic], [true, '0', false], 'see-through, and neither mouse nor keyboard reach it');
    await g.ps(() => PsOnGartic.settings.set('studioLobby', false));
    await g.page.waitForTimeout(500);
    t.eq(await g.ps(() => [document.querySelector('.lobby').inert, getComputedStyle(document.querySelector('.lobby')).opacity]), [false, '1'], 'our lobby off: Gartic\'s as it comes');
  },

  'a rule changed in our lobby is changed in Gartic\'s own menu too': async (t) => {
    const g = t.page(await clean());
    await setup(g, { real: true });
    await g.page.click('.lobby-screen .lb-tile:has-text("Masterpiece")');
    await g.page.waitForTimeout(800);
    await choose(g, 'Time', 'Fast');
    t.eq(await g.ps(() => [__lobby.speed, document.querySelector('.lobby select[name=speed]').value]), [3, '3'], 'the rule and the menu agree');
    await choose(g, 'Turns', '5 turns');
    t.eq(await g.ps(() => [__lobby.turns, document.querySelector('.lobby select[name=turns]').value]), [7, '7'], 'every time');
    await choose(g, 'Secrecy', 'On');
    t.eq(await g.ps(() => [__lobby.visible, document.querySelector('.lobby input[name=visibility]:checked').value]), [2, '2'], 'a switch too');
  },

  'another extension setting the rules through Gartic\'s own lobby, by their names: ours follows': async (t) => {
    const g = t.page(await clean());
    await setup(g, { real: true });
    // the way such extensions do it: the tab by its text, the menus by their options, the switches by their labels
    const found = await g.ps(async () => {
      const tab = [...document.querySelectorAll('button, div, span, label')].find((el) => (el.innerText || '').trim().toUpperCase() === 'CUSTOM SETTINGS');
      if (!tab) return false;
      tab.click();
      await new Promise((r) => setTimeout(r, 350));
      const menus = [...document.querySelectorAll('select')];
      const pick = (name) => {
        const sel = menus.find((x) => [...x.options].some((y) => y.text === name));
        const opt = [...sel.options].find((y) => y.text === name);
        Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(sel, opt.value);
        sel.dispatchEvent(new Event('input', { bubbles: true }));
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      };
      pick('DYNAMIC');
      pick('ONLY DRAWINGS');
      const radio = document.querySelector('input[type=radio][name=visibility][value="2"]');
      document.querySelector('label[for="' + radio.id + '"]').click();
      return true;
    });
    t.ok(found, 'Gartic\'s Custom tab found by its text');
    await g.page.waitForTimeout(800);
    t.eq(await g.ps(() => [__lobby.tab, __lobby.mode, __lobby.speed, __lobby.first, __lobby.visible]), [2, 0, 4, 3, 2], 'Gartic took all three');
    t.ok((await shown(g, 'Time')).includes('Dynamic') && (await shown(g, 'Task flow')).includes('Only drawings'), 'our lobby shows them');
    // Normal was picked: these rules aren't Normal's with changes, they're custom
    t.eq(await g.page.locator('.lobby-screen .lb-title b').innerText(), 'Custom settings', 'the title is Gartic\'s Custom, not "Normal, with your changes"');
    t.eq(await g.page.locator('.lobby-screen .lb-tile.on').innerText().then((x) => x.split('\n')[0]), 'Custom settings', 'and its tile is the picked one');
    t.eq(await g.page.locator('.lobby-screen .lb-right button:has-text("Back to the rules of")').isVisible(), false, 'no game to go back to');
  },

  'the Custom tile: Gartic\'s Custom tab with the rules as they are, and our changes there stay custom': async (t) => {
    const g = t.page(await clean());
    await setup(g, { real: true });
    t.eq(await g.page.locator('.lobby-screen .lb-tile').count(), 5, 'Gartic\'s four games and Custom');
    await g.page.click('.lobby-screen .lb-tile:has-text("Masterpiece")');
    await g.page.waitForTimeout(800);
    await g.page.click('.lobby-screen .lb-tile:has-text("Custom settings")');
    await g.page.waitForTimeout(1200);
    t.eq(await g.ps(() => [__lobby.tab, __lobby.mode, __lobby.speed, __lobby.turns]), [2, 20, 7, 6], 'Gartic\'s Custom tab, Masterpiece\'s rules untouched');
    t.eq(await g.page.locator('.lobby-screen .lb-title b').innerText(), 'Custom settings', 'the title says Custom');
    t.ok((await g.page.locator('.lobby-screen .lb-tile.on').innerText()).startsWith('Custom settings'), 'its tile picked');
    await choose(g, 'Time', 'Fast');
    t.eq(await g.ps(() => [__lobby.tab, __lobby.mode, __lobby.speed]), [2, 0, 3], 'a rule changed there');
    t.eq(await g.page.locator('.lobby-screen .lb-title b').innerText(), 'Custom settings', 'still Custom, not Masterpiece with changes');
    await g.page.click('.lobby-screen .lb-tile:has-text("Normal")');
    await g.page.waitForTimeout(1500);
    t.eq(await g.ps(() => [__lobby.tab, __lobby.mode]), [1, 1], 'a game picked again, through "Discard?"');
    t.eq(await g.page.locator('.lobby-screen .lb-title b').innerText(), 'Normal', 'and its name is back');
    await choose(g, 'Turns', '5 turns');
    t.eq(await g.page.locator('.lobby-screen .lb-title b').innerText(), 'Normal, with your changes', 'changed here from a game: that game, with your changes');
    await g.ps(() => {
      const sel = document.querySelector('.lobby select[name=speed]');
      Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(sel, '4');
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await g.page.waitForTimeout(1200);
    t.eq(await g.page.locator('.lobby-screen .lb-title b').innerText(), 'Custom settings', 'then changed from somewhere else: Custom');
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

  'a player hidden from the stream from their row, and back': async (t) => {
    const g = t.page(await clean());
    await setup(g);
    await g.page.click('.lobby-screen .lb-player:has-text("sad") .lb-hide');
    await g.page.waitForTimeout(400);
    t.eq(await g.ps(() => PsOnGartic.hidden.has('sad')), true, 'hidden');
    t.ok((await g.page.locator('.lobby-screen .lb-player:has-text("sad")').innerText()).includes('Hidden'), 'and the row says so');
    await g.page.click('.lobby-screen .lb-player:has-text("sad") .lb-hide');
    await g.page.waitForTimeout(400);
    t.eq(await g.ps(() => PsOnGartic.hidden.has('sad')), false, 'back on stream');
  },

  'stream: players who wrote the word in the Twitch chat turn green, the others red': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ creator: true, twitchChannel: 'mychannel', verifyOn: true, verifyWord: 'Ananas' }) } }));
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

  'the length of the game: none with speeds 4, 6 and 7, in any language': async (t) => {
    const g = t.page(await open());
    await g.ps((s) => new Function('return ' + s)()({ real: true }), fakeLobby.toString());
    const res = await g.ps(() => {
      const store = () => PsOnGartic.lobby.propsOf(document.querySelector('.lobby'), (x) => x.value && x.value.data && x.value.data.configs, 80).value;
      const say = (s) => { document.querySelector('.lobby .estimatedTime p').textContent = s; };
      const out = [];
      for (const speed of [4, 6, 7]) { store().setConfig({ tab: 2, speed }); say('DURATA STIMATA: NON DEFINITA'); out.push(PsOnGartic.lobby.time()); }
      store().setConfig({ speed: 2 });
      say('DURATA STIMATA: 12 MINUTI');
      out.push(PsOnGartic.lobby.time());
      return out;
    });
    t.eq(res, ['', '', '', '12 minuti'], 'nothing for Dynamic, Infinite and Host decides, the minutes otherwise');
  },
};

// for other suites (not a test: not enumerable)
Object.defineProperty(module.exports, 'fakeLobby', { value: fakeLobby, enumerable: false });
