// Drawn over Gartic's own lobby, which stays underneath and in charge.
//   top bar      game, time, players, Start
//   options bar  invites, match settings
//   left         players, capacity
//   middle       Gartic's games as tiles
//   right        rules of the picked game
//   bottom       leave, status, sound
// Values come from Gartic's store (gartic/lobby.js), names from its per-language catalog.
// Gartic's lobby stays readable underneath (styles.js): other extensions find their way in it by text.

(() => {
  const ps = window.PsOnGartic;
  const s = ps.settings;
  const el = (...a) => ps.ui.el(...a);
  const icon = (n) => ps.ui.icon(n);

  let root = null;
  const p = {};
  // the picked game's mode; CUSTOM for rules set one by one (Gartic's Custom tab, another
  // extension, a rules link). Rules changed here from a game stay that game, with your changes
  const CUSTOM = 'custom';
  let base = null;
  let wantCustom = false;  // our Custom tile: Gartic's Custom tab, no rule changed yet
  // the rules as this panel left them, and the game they came from
  const MINE = 'ps-on-gartic:lobby-rules';
  const mine = () => { try { return JSON.parse(sessionStorage.getItem(MINE) || 'null'); } catch (_) { return null; } };
  const keepMine = (from) => { try { sessionStorage.setItem(MINE, JSON.stringify({ base: from, values: JSON.stringify(L().values()) })); } catch (_) {} };
  let keys = { players: '', games: '', rules: '' };
  let busy = false;
  let learnTries = 0;
  // pictures another extension shows over Gartic's (Garticverse's): shown here too, never kept
  const looks = {};
  // games: { mode, name, about, picture }; rules: { key, title, about, options }
  const games = () => L().catalog().games || [];
  const defs = () => L().catalog().rules || null;
  const gameOf = (mode) => games().find((g) => g.mode === mode) || null;

  const L = () => ps.lobby;

  // ----- build -----

  function build() {
    // rebuilt on language change
    keys = { players: '', games: '', rules: '' };
    p.capacityKey = '';
    p.title = el('b');
    p.sub = el('span');
    p.start = el('button', { class: 'btn main', onclick: () => L().start() }, icon('play'), ps.t('lobby.start'));
    const top = el('div', { class: 'bar' },
      el('div', { class: 'brand' }, el('img', { class: 'logo', src: ps.logo, alt: '' }), ps.name),
      el('div', { class: 'divider' }),
      el('div', { class: 'lb-title' }, p.title, p.sub),
      ps.updates.pill(),
      ps.themes.button(),
      el('button', { class: 'btn square', title: ps.t('settings.title'), 'aria-label': ps.t('settings.title'), onclick: () => ps.settingsWindow.open() }, icon('settings')),
      p.start);

    p.copied = el('span', { class: 'muted' });
    const note = (key) => () => { p.copied.textContent = ps.t(key); setTimeout(() => { p.copied.textContent = ''; }, 2200); };
    p.oneTime = el('button', { class: 'btn line', title: ps.t('lobby.oneTime.note'), onclick: () => { if (L().oneTimeInvite()) note('lobby.copied.invite')(); } }, icon('ticket'), ps.t('lobby.oneTime'));
    p.copySettings = el('button', { class: 'btn line', title: ps.t('lobby.copySettings.note'), onclick: () => {
      const link = L().settingsLink();
      if (link) navigator.clipboard.writeText(link).then(note('lobby.copied.settings'), () => {});
    } }, icon('copy'), ps.t('lobby.copySettings'));
    const opts = el('div', { class: 'opts lb-opts' },
      el('span', { class: 'opt-label' }, ps.t('lobby.invite')),
      el('button', { class: 'btn line', onclick: () => { copyLink(); note('lobby.copied.link')(); } }, icon('link'), ps.t('lobby.copyLink')),
      el('button', { class: 'btn line', onclick: showQr }, icon('qr'), ps.t('lobby.qr')),
      p.oneTime,
      el('div', { class: 'sep' }),
      el('span', { class: 'opt-label' }, ps.t('lobby.matchSettings')),
      p.copySettings,
      p.copied);

    p.count = el('span', { class: 'aside' });
    p.capacity = el('div');
    p.players = el('div', { class: 'lb-players' });
    const players = el('aside', { class: 'lb-left' },
      el('section', null, el('h2', null, ps.t('lobby.players'), p.count), p.capacity),
      p.players);

    p.tiles = el('div', { class: 'lb-tiles' });
    const desk = el('main', { class: 'lb-desk' }, el('h2', { class: 'lb-head' }, ps.t('lobby.games')), el('p', { class: 'lb-note' }, ps.t('lobby.games.note')), p.tiles);

    p.time = el('span', { class: 'aside' });
    p.rulesNote = el('p', { class: 'lb-rules-note' });
    p.reset = el('button', { class: 'btn line hidden', onclick: () => { if (base !== null) pick(base); } });
    p.rules = el('div', { class: 'lb-rules' });
    const rules = el('aside', { class: 'lb-right' },
      el('div', { class: 'lb-rules-head' }, el('h2', null, ps.t('lobby.rules'), p.time), p.rulesNote, p.reset),
      p.rules);

    p.status = el('div', { class: 'lb-status' });
    const under = el('div', { class: 'paperbar lb-under' },
      el('button', { class: 'btn', onclick: () => L().back() }, icon('back'), ps.t('lobby.leave')),
      p.status,
      p.sound = ps.ui.soundButton(() => L().sound(), () => L().soundOn()));

    root = el('div', { class: 'lobby-screen hidden' }, top, opts, players, desk, rules, under);
    return root;
  }

  function copyLink() {
    const link = L().link();
    if (link && navigator.clipboard) navigator.clipboard.writeText(link).catch(() => L().invite());
    else L().invite(); // Gartic copies it itself
  }

  function showQr() {
    const link = L().link();
    if (!link) { L().qr(); return; }
    const copied = el('span', { class: 'muted' });
    ps.windows.show({
      title: ps.t('lobby.qr.title'), iconName: 'qr',
      body: () => [el('div', { class: 'lb-qr' },
        ps.qr.svg(link, 300),
        el('p', null, ps.t('lobby.qr.note')),
        el('code', null, link),
        el('div', { class: 'lb-actions' }, el('span', { class: 'grow' }), copied,
          el('button', { class: 'btn main', onclick: () => { navigator.clipboard.writeText(link).then(() => { copied.textContent = ps.t('lobby.copied.link'); }); } }, icon('link'), ps.t('lobby.copyLink'))))],
    });
  }

  // ----- draw -----

  // the stream's word, written in chat (features/creator.js): null when not in use, never for you or the host
  const seen = (u) => (u.empty || u.you || u.host || !ps.creator ? null : ps.creator.isVerified(u.nick));

  function drawPlayers() {
    const list = L().players();
    const key = JSON.stringify([list, list.map(seen), ps.hidden.list()]);
    if (key === keys.players) return;
    keys.players = key;
    const taken = list.filter((x) => !x.empty);
    const cap = L().capacity();
    p.count.textContent = ps.t('lobby.count', { n: taken.length, max: cap ? cap.value : list.length });
    const rows = list.slice(0, Math.max(taken.length + 4, 6)).map((u) => el('div', { class: 'lb-player' + (u.empty ? ' free' : '') + (u.blocked ? ' blocked' : '') + (seen(u) === true ? ' verified' : seen(u) === false ? ' unverified' : '') },
      el('span', { class: 'lb-avatar', style: u.avatar ? { backgroundImage: 'url("' + u.avatar + '")' } : null }),
      el('span', { class: 'lb-nick' }, u.empty ? ps.t('lobby.free') : ps.words.nick(u.nick)),
      u.blocked ? el('span', { class: 'lb-tag blocked', title: ps.t('player.blocked.note') }, ps.t('player.blocked')) : null,
      seen(u) === true ? el('span', { class: 'lb-tag verified', title: ps.t('creator.verified.note') }, ps.t('creator.verified')) : null,
      seen(u) === false ? (ps.creator.sameName(u.nick)
        ? el('span', { class: 'lb-tag unverified', title: ps.t('creator.sameName.note') }, ps.t('creator.sameName'))
        : el('span', { class: 'lb-tag unverified', title: ps.t('creator.unverified.note', { word: ps.settings.get('verifyWord') }) }, ps.t('creator.unverified'))) : null,
      u.you ? el('span', { class: 'lb-tag' }, ps.t('lobby.you')) : null,
      u.host ? el('span', { class: 'lb-crown', title: ps.t('lobby.host') }, icon('crown')) : null,
      !u.empty && !u.you && u.nick ? ps.ui.hideButton(u.nick) : null,
      u.canKick && !u.you ? el('button', { class: 'btn square small lb-kick', title: ps.t('lobby.kick', { name: u.nick }), 'aria-label': ps.t('lobby.kick', { name: u.nick }), onclick: () => u.kick() }, icon('close')) : null));
    const more = list.length - rows.length;
    p.players.replaceChildren(...rows, more > 0 ? el('div', { class: 'lb-more' }, ps.t('lobby.more', { n: more })) : '');
  }

  function drawCapacity() {
    const c = L().capacity();
    const key = c ? c.value + '|' + c.locked + '|' + c.options.length : '';
    if (key === p.capacityKey) return;
    p.capacityKey = key;
    if (!c) { p.capacity.replaceChildren(); return; }
    const picker = ps.ui.picker({ label: ps.t('lobby.capacity'), choices: c.options.map((o) => [String(o.value), o.name]), get: () => { const x = L().capacity(); return x ? String(x.value) : ''; }, set: (v) => { const x = L().capacity(); if (x) x.set(v); } });
    picker.disabled = c.locked;
    p.capacity.replaceChildren(picker);
  }

  function gameTile(g) {
    return el('button', { class: 'lb-tile' + (g.mode === base ? ' on' : ''), disabled: !L().host() || busy, onclick: () => pick(g.mode) },
      looks[g.mode] || g.picture ? el('img', { src: looks[g.mode] || g.picture, alt: '' }) : el('span', { class: 'lb-pic' }),
      el('b', null, g.name), el('span', null, g.about),
      el('span', { class: 'lb-check' }, icon('check')));
  }

  const customName = () => L().catalog().custom || ps.t('lobby.custom');
  function customTile() {
    return el('button', { class: 'lb-tile' + (base === CUSTOM ? ' on' : ''), disabled: !L().host() || busy, onclick: pickCustom },
      el('span', { class: 'lb-pic custom' }, icon('settings')),
      el('b', null, customName()), el('span', null, ps.t('lobby.custom.about')),
      el('span', { class: 'lb-check' }, icon('check')));
  }

  function drawTiles(force) {
    for (const g of L().games()) if (typeof g.mode === 'number') { if (g.shown && g.shown !== g.picture) looks[g.mode] = g.shown; else delete looks[g.mode]; }
    const key = base + '|' + busy + '|' + L().host() + '|' + JSON.stringify(games().map((g) => g.name)) + '|' + customName() + '|' + JSON.stringify(looks);
    if (!force && key === keys.games) return;
    keys.games = key;
    p.tiles.replaceChildren(...(games().length ? [...games().map(gameTile), customTile()] : [el('p', { class: 'lb-note' }, ps.t('lobby.games.loading'))]));
  }

  function drawRules() {
    const d = defs();
    const values = L().values();
    const host = L().host();
    const key = JSON.stringify([d ? d.length : 0, values, host, busy]);
    if (key === keys.rules) return;
    keys.rules = key;
    p.time.textContent = L().time();
    if (!d) {
      p.rules.replaceChildren(el('p', { class: 'lb-note' }, host ? ps.t('lobby.rules.loading') : ps.t('lobby.rules.guest')));
      return;
    }
    p.rules.replaceChildren(...d.map((r) => {
      const picker = ps.ui.picker({
        label: r.title, choices: r.options.map((o) => [String(o.value), o.name]),
        get: () => { const v = L().values()[r.key]; return v === undefined ? '' : String(v); },
        set: (v) => change(r.key, v),
      });
      picker.disabled = !host || busy;
      return el('div', { class: 'lb-rule' }, el('b', null, r.title), r.about ? el('small', null, r.about) : null, picker);
    }));
  }

  async function change(key, value) {
    if (busy || !L().host() || base === null) return;
    const from = base;
    busy = true;
    update(true);
    try {
      await L().customize(from, { [key]: value });
      keepMine(from);
    } finally { busy = false; update(true); }
  }

  function drawHead() {
    const g = gameOf(base);
    const custom = base === CUSTOM;
    const changed = !!g && L().differs(base, L().values());
    p.title.textContent = custom ? customName() : g ? (changed ? ps.t('lobby.changedTitle', { name: g.name }) : g.name) : ps.t('lobby.title');
    p.sub.textContent = [L().time() && ps.t('lobby.about', { time: L().time() }), ps.t('lobby.playersCount', { count: p.count.textContent })].filter(Boolean).join(', ');
    p.rulesNote.textContent = custom ? ps.t('lobby.rules.custom') : g ? ps.t(changed ? 'lobby.rules.changed' : 'lobby.rules.game', { name: g.name }) : '';
    p.reset.classList.toggle('hidden', !g || !L().host() || !changed);
    p.reset.textContent = g ? ps.t('lobby.reset', { name: g.name }) : '';
    const host = L().host();
    p.start.classList.toggle('hidden', !host);
    p.oneTime.disabled = !host || !L().canOneTime();
    p.status.textContent = busy ? ps.t('lobby.busy') : host ? ps.t('lobby.status.host') : (L().waiting() || ps.t('lobby.status.guest'));
  }

  // ----- pick -----

  async function pick(mode) {
    if (busy || !L().host()) return;
    busy = true;
    wantCustom = false;
    update(true);
    try {
      if (await L().pickGame(mode)) base = mode;
    } finally { busy = false; update(true); }
  }

  // Gartic's Custom tab with the rules as they are: Start plays them as set
  async function pickCustom() {
    if (busy || !L().host() || base === CUSTOM) return;
    busy = true;
    update(true);
    try {
      if (await L().openCustom(base)) { wantCustom = true; base = CUSTOM; keepMine(CUSTOM); }
    } finally { busy = false; update(true); }
  }

  // custom rules (mode 0) are a game with your changes only if they're as this panel left them
  function followGame() {
    const m = L().mode();
    if (typeof m === 'number' && m > 0) {
      if (wantCustom && L().tab() === 'custom') base = CUSTOM;
      else { wantCustom = false; base = m; }
    } else if (m === 0) {
      const k = mine();
      base = k && k.base !== null && k.values === JSON.stringify(L().values()) ? k.base : CUSTOM;
    } else if (base === null) { const v = L().values(); if (Object.keys(v).length) base = L().nearestGame(v); }
  }

  // games and rules are on separate Gartic tabs: briefly open the missing one to read its names
  async function learn() {
    const c = L().catalog();
    const need = !c.rules ? 'custom' : !(c.games && c.games.length) ? 'presets' : null;
    if (!need || learnTries >= 2) return;
    learnTries++;
    const back = L().tab();
    if (back === need) return; // on screen already: remember() reads it
    busy = true;
    update(true);
    try {
      L().showTab(need);
      await L().until(() => (need === 'custom' ? L().rules().length === L().RULES.length : L().games().length > 1), 3000);
      L().remember();
    } finally {
      L().showTab(back);
      await L().until(() => L().tab() === back, 2000);
      busy = false;
      update(true);
    }
  }

  // ----- update -----

  function update(force) {
    if (p.sound) p.sound.sync();
    if (!root || root.classList.contains('hidden')) return;
    drawPlayers();
    drawCapacity();
    drawTiles(force);
    drawRules();
    drawHead();
  }

  function tick() {
    if (!root) return;
    const on = ps.studio('studioLobby') && L().here() && !ps.popups.foreign();
    const under = !!(ps.studio('studioLobby') && L().here());
    document.documentElement.classList.toggle('ps-lobby', under);
    // out of reach of the mouse and the keyboard, still there for code (Gartic's goes when it leaves)
    const lobby = document.querySelector('.lobby');
    if (lobby && lobby.inert !== under) lobby.inert = under;
    root.classList.toggle('hidden', !on);
    if (!on) return;
    L().remember();
    if (!busy) followGame();
    if (L().host() && !busy) learn();
    update(false);
  }

  ps.on('settings', (k) => { if (['studioLobby', '*'].includes(k)) { keys = { players: '', games: '', rules: '' }; tick(); } });
  ps.on('hidden', () => { keys.players = ''; update(false); });
  ps.on('screen', (screen) => { if (screen !== 'lobby') { base = null; wantCustom = false; learnTries = 0; keys = { players: '', games: '', rules: '' }; p.capacityKey = ''; } });

  ps.lobbyScreen = { build, tick, update };
})();
