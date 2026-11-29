// Drawn over Gartic's own lobby, which stays underneath and in charge.
//   top bar      game, time, players, Start
//   options bar  invites, match settings
//   left         players, capacity
//   middle       games and modes as tiles
//   right        rules of the picked game
//   bottom       leave, status, sound
// Values come from Gartic's store (gartic/lobby.js), names from its per-language catalog.

(() => {
  const ps = window.PsOnGartic;
  const s = ps.settings;
  const el = (...a) => ps.ui.el(...a);
  const icon = (n) => ps.ui.icon(n);

  let root = null;
  const p = {};
  let tab = 'games', query = '';
  let base = null;         // picked game's mode (custom rules: the preset they came from)
  let keys = { players: '', games: '', rules: '', modes: '' };
  let busy = false;
  let learnTries = 0;
  // games: { mode, name, about, picture }; rules: { key, title, about, options }
  const games = () => L().catalog().games || [];
  const defs = () => L().catalog().rules || null;
  const gameOf = (mode) => games().find((g) => g.mode === mode) || null;

  const L = () => ps.lobby;

  // ----- build -----

  function build() {
    // rebuilt on language change
    keys = { players: '', games: '', rules: '', modes: '' };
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

    p.tabs = el('div', { class: 'seg lb-tabs' },
      p.tabGames = el('button', { onclick: () => { tab = 'games'; update(true); } }, ps.t('lobby.games')),
      p.tabModes = el('button', { onclick: () => { tab = 'modes'; update(true); } }, ps.t('lobby.modes'), p.modeCount = el('span', { class: 'count' })));
    p.search = el('input', { type: 'search', placeholder: ps.t('lobby.search'), 'aria-label': ps.t('lobby.search'),
      oninput: (e) => { query = e.target.value; p.clear.classList.toggle('hidden', !query); filter(); },
      onkeydown: (e) => e.stopPropagation() });
    p.clear = el('button', { class: 'clear hidden', title: ps.t('lobby.clear'), 'aria-label': ps.t('lobby.clear'), onclick: () => { p.search.value = query = ''; p.clear.classList.add('hidden'); filter(); p.search.focus(); } }, icon('close'));
    p.searchBox = el('label', { class: 'lb-search hidden' }, icon('search'), p.search, p.clear);
    p.tabNote = el('p', { class: 'lb-note' });
    p.tiles = el('div', { class: 'lb-tiles' });
    p.none = el('p', { class: 'lb-note hidden' }, ps.t('lobby.noMatch'));
    const desk = el('main', { class: 'lb-desk' }, el('div', { class: 'lb-deskbar' }, p.tabs, p.searchBox), p.tabNote, p.tiles, p.none);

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
    const key = JSON.stringify([list, list.map(seen)]);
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
    return el('button', { class: 'lb-tile' + (g.mode === base && !ps.modes.active() ? ' on' : ''), disabled: !L().host() || busy, onclick: () => pick(g.mode) },
      g.picture ? el('img', { src: g.picture, alt: '' }) : el('span', { class: 'lb-pic' }),
      el('b', null, g.name), el('span', null, g.about),
      el('span', { class: 'lb-check' }, icon('check')));
  }

  function modeTile(m) {
    const g = gameFor(m);
    return el('button', { class: 'lb-tile cover' + (ps.modes.active() && ps.modes.active().id === m.id ? ' on' : ''), 'data-mode': m.id, onclick: () => openMode(m.id) },
      el('span', { class: 'lb-cover', style: { backgroundImage: 'url("' + (m.gif || (g && g.picture) || '') + '")', backgroundSize: m.gif ? 'cover' : '64px' } }),
      el('span', { class: 'lb-words' },
        el('b', null, m.name),
        el('span', null, [g ? g.name : '', typeof m.mode === 'number' && ps.modes.differs(m.mode, m.rules) ? ps.t('lobby.withChanges') : ''].filter(Boolean).join(', ')),
        m.tags && m.tags.length ? el('span', { class: 'lb-tags' }, m.tags.map((t) => el('i', null, t))) : null),
      el('span', { class: 'lb-check' }, icon('check')));
  }

  function drawTiles(force) {
    const modes = ps.modes.all();
    const key = tab + '|' + base + '|' + busy + '|' + L().host() + '|' + JSON.stringify(games().map((g) => g.name)) + '|' + JSON.stringify(modes) + '|' + s.get('activeMode');
    if (!force && key === keys.games) return;
    keys.games = key;
    p.tabGames.classList.toggle('on', tab === 'games');
    p.tabModes.classList.toggle('on', tab === 'modes');
    p.modeCount.textContent = modes.length ? ' ' + modes.length : '';
    p.searchBox.classList.toggle('hidden', tab !== 'modes');
    p.tabNote.textContent = tab === 'games' ? ps.t('lobby.games.note') : ps.t('lobby.modes.note');
    if (tab === 'games') {
      p.tiles.replaceChildren(...(games().length ? games().map(gameTile) : [el('p', { class: 'lb-note' }, ps.t('lobby.games.loading'))]));
    } else {
      p.tiles.replaceChildren(
        el('button', { class: 'lb-tile add', disabled: !L().host(), onclick: () => openForm(null) },
          el('span', { class: 'lb-plus' }, icon('plus')), el('b', null, ps.t('lobby.newMode')), el('span', null, ps.t('lobby.newMode.note'))),
        ...modes.map(modeTile));
    }
    filter();
  }

  function filter() {
    if (tab !== 'modes') { p.none.classList.add('hidden'); return; }
    const q = query.trim().toLowerCase();
    let shown = 0;
    for (const t of p.tiles.querySelectorAll('[data-mode]')) {
      const m = ps.modes.byId(t.dataset.mode);
      const ok = !q || [m.name, (gameFor(m) || {}).name, ...(m.steps || []), m.explain, m.author, ...(m.tags || [])].join(' ').toLowerCase().includes(q);
      t.classList.toggle('hidden', !ok);
      if (ok) shown++;
    }
    p.none.classList.toggle('hidden', !q || shown > 0);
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
    busy = true;
    update(true);
    try {
      await ps.modes.customize(base, { [key]: value });
      followMode();
    } finally { busy = false; update(true); }
  }

  function followMode() {
    const m = ps.modes.active();
    if (!m || m.mode !== base) return;
    ps.modes.save({ ...m, rules: L().values() });
  }

  function drawHead() {
    const m = ps.modes.active();
    const g = gameOf(base);
    const changed = !!g && ps.modes.differs(base, L().values());
    p.title.textContent = m ? m.name : g ? (changed ? ps.t('lobby.changedTitle', { name: g.name }) : g.name) : ps.t('lobby.title');
    p.sub.textContent = [L().time() && ps.t('lobby.about', { time: L().time() }), ps.t('lobby.playersCount', { count: p.count.textContent })].filter(Boolean).join(', ');
    p.rulesNote.textContent = m ? ps.t('lobby.rules.mode', { name: m.name }) : g ? ps.t(changed ? 'lobby.rules.changed' : 'lobby.rules.game', { name: g.name }) : '';
    p.reset.classList.toggle('hidden', !g || !!m || !L().host() || !changed);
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
    update(true);
    try {
      if (await ps.modes.pickGame(mode)) base = mode;
      s.set('activeMode', null);
    } finally { busy = false; update(true); }
  }

  // custom rules: base is the nearest preset
  function followGame() {
    const m = L().mode();
    if (typeof m === 'number' && m > 0) base = m;
    else if (base === null) { const v = L().values(); if (Object.keys(v).length) base = L().nearestGame(v); }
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

  // ----- modes -----

  function field(label, control, note) {
    return el('div', { class: 'lb-field' }, el('b', null, label), note ? el('small', null, note) : null, control);
  }

  function openMode(id) {
    const m = ps.modes.byId(id);
    if (!m) return;
    const gif = el('div', { class: 'lb-gif' + (m.gif ? '' : ' empty'), style: m.gif ? { backgroundImage: 'url("' + m.gif + '")' } : null }, m.gif ? '' : ps.t('lobby.noPicture'));
    const facts = el('dl', { class: 'lb-facts' },
      el('dt', null, ps.t('lobby.basedOn')), el('dd', null, (gameFor(m) || {}).name || ''),
      ...Object.entries(namesFor(m.rules)).flatMap(([title, value]) => [el('dt', null, title), el('dd', null, value)]));
    const host = L().host();
    ps.windows.show({
      title: m.name, iconName: 'album', wide: false,
      body: () => [el('div', { class: 'lb-view' },
        el('div', null, gif,
          m.tags && m.tags.length ? el('div', { class: 'lb-tags' }, m.tags.map((t) => el('i', null, t))) : null,
          el('h3', null, ps.t('lobby.rules')), facts,
          m.author || m.link ? el('div', null, el('h3', null, ps.t('lobby.from')),
            m.author ? el('p', null, ps.t('lobby.madeBy', { name: m.author })) : null,
            m.link ? el('a', { class: 'lb-link', href: m.link, target: '_blank', rel: 'noopener' }, m.link) : null) : null),
        howToPlay(m)),
      el('div', { class: 'lb-actions' },
        el('button', { class: 'btn line', onclick: () => { ps.modes.remove(m.id); ps.windows.close(); update(true); } }, icon('trash'), ps.t('lobby.delete')),
        el('button', { class: 'btn line', onclick: () => { ps.windows.close(); openForm(m.id); } }, ps.t('lobby.change')),
        copyForChat(m),
        el('span', { class: 'grow' }),
        el('button', { class: 'btn line', disabled: !host, onclick: async () => { ps.windows.close(); busy = true; update(true); try { if (await ps.modes.use(m.id)) base = ps.modes.byId(m.id).mode; } finally { busy = false; update(true); } } }, ps.t('lobby.use')),
        el('button', { class: 'btn main', disabled: !host, onclick: async () => { ps.windows.close(); busy = true; update(true); try { await ps.modes.start(m.id); } finally { busy = false; update(true); } } }, icon('play'), ps.t('lobby.startWith')))],
    });
  }

  // the turns, the current one marked (now = index), then the notes
  function howToPlay(m, now = -1) {
    const steps = m.steps || [];
    return el('div', null,
      el('h3', null, ps.t('lobby.turnByTurn')),
      steps.length
        ? el('ol', { class: 'lb-steps' }, steps.map((t, i) => el('li', { class: i === now ? 'now' : null },
          el('b', null, ps.t('lobby.turnN', { n: i + 1 })), el('span', null, t), i === now ? el('em', null, ps.t('mode.now')) : null)))
        : el('p', { class: 'muted' }, ps.t('lobby.noSteps')),
      steps.length > 0 ? el('p', { class: 'lb-after' }, m.after === 'loop' ? ps.t('lobby.after.loopNote') : ps.t('lobby.after.lastNote', { n: steps.length })) : null,
      m.explain ? [el('h3', null, ps.t('lobby.notes')), el('p', { class: 'lb-explain' }, m.explain)] : null);
  }

  // one line per turn, growing with the text; 'more turns than lines' under them
  function stepsEditor(m, rulesNow) {
    const fixed = { 6: 1, 10: 2, 11: 3, 17: 4, 7: 5, 13: 6, 14: 7, 15: 8, 16: 9, 8: 10 }[(rulesNow() || {}).turns];
    let steps = m ? (m.steps || []).slice() : Array(Math.min(fixed || 2, 10)).fill('');
    let after = m && m.after === 'loop' ? 'loop' : 'last';
    const rows = el('div', { class: 'lb-step-rows' });
    const seg = el('div', { class: 'seg' });
    const draw = (focus) => {
      rows.replaceChildren(...steps.map((t, i) => el('div', { class: 'lb-step-row' },
        el('span', null, ps.t('lobby.turnN', { n: i + 1 })),
        el('textarea', { rows: 1, placeholder: i === 0 ? ps.t('lobby.step.first') : ps.t('lobby.step.placeholder'), oninput: (e) => { steps[i] = e.target.value; }, onkeydown: (e) => e.stopPropagation() }, t),
        el('button', { class: 'btn square', title: ps.t('lobby.removeTurn'), 'aria-label': ps.t('lobby.removeTurn'), onclick: () => { steps.splice(i, 1); draw(); } }, icon('close')))));
      seg.replaceChildren(...[['last', ps.t('lobby.after.last')], ['loop', ps.t('lobby.after.loop')]].map(([v, label]) =>
        el('button', { class: after === v ? 'on' : null, onclick: () => { after = v; draw(); } }, label)));
      if (focus) { const all = rows.querySelectorAll('textarea'); if (all.length) all[all.length - 1].focus(); }
    };
    draw();
    const node = el('div', null, rows,
      el('button', { class: 'btn line', onclick: () => { steps.push(''); draw(true); } }, icon('plus'), ps.t('lobby.addTurn')),
      el('div', { class: 'lb-after-pick' }, el('span', null, ps.t('lobby.after')), seg));
    return { node, value: () => ({ steps: steps.map((x) => x.trim()).filter(Boolean), after }) };
  }

  // cycles through the parts on each click
  function copyForChat(m) {
    let next = 0;
    const label = el('span', null, ps.t('lobby.copyChat'));
    const note = el('span', { class: 'muted' });
    const button = el('button', { class: 'btn line', title: ps.t('lobby.copyChat.note'), disabled: !ps.modes.chatParts(m).length, onclick: () => {
      const parts = ps.modes.chatParts(m);
      if (!parts.length) return;
      const i = next % parts.length;
      navigator.clipboard.writeText(parts[i]).then(() => {
        next = i + 1;
        const more = parts.length > 1 && next < parts.length;
        label.textContent = more ? ps.t('lobby.copyChat.part', { n: next + 1, total: parts.length }) : ps.t('lobby.copyChat');
        if (!more) next = 0;
        note.textContent = parts.length > 1 ? ps.t('lobby.copied.part', { n: i + 1, total: parts.length }) : ps.t('lobby.copied.chat');
        clearTimeout(note.timer);
        note.timer = setTimeout(() => { note.textContent = ''; }, 2500);
      }, () => {});
    } }, icon('copy'), label);
    return el('span', { class: 'inline' }, button, note);
  }

  const gameFor = (m) => (typeof m.mode === 'number' ? gameOf(m.mode) : games()[m.gameIndex] || null);

  function namesFor(rules) {
    const out = {};
    for (const d of defs() || []) {
      if (!rules || !(d.key in rules)) continue;
      const o = d.options.find((x) => String(x.value) === String(rules[d.key]));
      out[d.title] = o ? o.name : String(rules[d.key]);
    }
    return out;
  }

  function openForm(id) {
    const m = id ? ps.modes.byId(id) : null;
    const name = el('input', { class: 'text', value: m ? m.name : '', placeholder: 'Alice in Wonderland', onkeydown: (e) => e.stopPropagation() });
    let mode = m ? (gameFor(m) || {}).mode : base;
    // another game: its preset rules over the current ones (canvas, moderation kept)
    const nowFor = (g) => (g === base ? L().values() : { ...L().values(), ...(L().presetRules(g) || {}) });
    let takeNow = !m;
    const rulesNow = () => (takeNow ? nowFor(mode) : m.rules || {});
    const summary = el('dl', { class: 'lb-facts' });
    const showRules = () => {
      const names = namesFor(rulesNow());
      summary.replaceChildren(...(Object.keys(names).length
        ? Object.entries(names).flatMap(([t, v]) => [el('dt', null, t), el('dd', null, v)])
        : [el('dd', null, ps.t('lobby.rules.sameAs', { name: (gameOf(mode) || {}).name || '' }))]));
    };
    const gamePicker = ps.ui.picker({ label: ps.t('lobby.basedOn'), choices: games().map((g) => [String(g.mode), g.name]), get: () => String(mode), set: (v) => { mode = +v; gamePicker.refresh(); showRules(); } });
    showRules();
    const take = m ? el('button', { class: 'switch', role: 'switch', 'aria-checked': 'false', onclick: (e) => { takeNow = !takeNow; e.currentTarget.classList.toggle('on', takeNow); showRules(); } }, el('i')) : null;
    const tags = el('input', { class: 'text', value: m ? (m.tags || []).join(', ') : '', placeholder: 'split screen, long', onkeydown: (e) => e.stopPropagation() });
    const steps = stepsEditor(m, rulesNow);
    const explain = el('textarea', { class: 'lb-textarea', placeholder: ps.t('lobby.notes.placeholder'), onkeydown: (e) => e.stopPropagation() }, m ? m.explain || '' : '');
    const preview = el('div', { class: 'lb-gif empty' }, ps.t('lobby.noPicture'));
    const showGif = () => { const u = gif.value.trim(); preview.classList.toggle('empty', !u); preview.style.backgroundImage = u ? 'url("' + u.replace(/"/g, '%22') + '")' : ''; preview.textContent = u ? '' : ps.t('lobby.noPicture'); };
    const gif = el('input', { class: 'text', value: m ? m.gif || '' : '', placeholder: 'https://...gif', oninput: showGif, onkeydown: (e) => e.stopPropagation() });
    const link = el('input', { class: 'text', value: m ? m.link || '' : '', placeholder: 'https://natiiebouzie.com/natadegallery?mode=...', onkeydown: (e) => e.stopPropagation() });
    const author = el('input', { class: 'text', value: m ? m.author || '' : '', placeholder: 'Rottenappleee', onkeydown: (e) => e.stopPropagation() });
    showGif();
    ps.windows.show({
      title: m ? ps.t('lobby.changeMode', { name: m.name }) : ps.t('lobby.newMode'), iconName: 'plus', wide: false,
      body: () => [el('div', { class: 'lb-view' },
        el('div', null,
          field(ps.t('lobby.name'), name),
          field(ps.t('lobby.basedOn'), gamePicker),
          field(ps.t('lobby.rules'), el('div', null, take ? el('div', { class: 'inline', style: { marginBottom: '8px' } }, take, el('span', null, ps.t('lobby.takeRules'))) : null, summary), m ? null : ps.t('lobby.rules.saved')),
          field(ps.t('lobby.tags'), tags)),
        el('div', null,
          field(ps.t('lobby.turnByTurn'), steps.node, ps.t('lobby.turnByTurn.note')),
          field(ps.t('lobby.notes'), explain, ps.t('lobby.notes.note')),
          field(ps.t('lobby.picture'), el('div', null, gif, preview), ps.t('lobby.picture.note')),
          field(ps.t('lobby.author'), author, ps.t('lobby.author.note')),
          field(ps.t('lobby.link'), link, ps.t('lobby.link.note')))),
      el('div', { class: 'lb-actions' },
        el('span', { class: 'grow' }),
        el('button', { class: 'btn line', onclick: () => ps.windows.close() }, ps.t('lobby.cancel')),
        el('button', { class: 'btn main', onclick: () => {
          if (typeof mode !== 'number') return;
          ps.modes.save({
            id: m ? m.id : null, name: name.value.trim() || ps.t('lobby.myMode'), mode, rules: rulesNow(),
            tags: tags.value.split(',').map((t) => t.trim()).filter(Boolean), ...steps.value(), explain: explain.value.trim(), author: author.value.trim(), gif: gif.value.trim(), link: link.value.trim(),
          });
          ps.windows.close();
          tab = 'modes';
          update(true);
        } }, icon('check'), ps.t('lobby.save')))],
    });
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
    const on = s.get('studioLobby') && L().here() && !ps.popups.foreign();
    document.documentElement.classList.toggle('ps-lobby', !!(s.get('studioLobby') && L().here()));
    root.classList.toggle('hidden', !on);
    if (!on) return;
    L().remember();
    followGame();
    if (L().host() && !busy) learn();
    update(false);
  }

  ps.on('settings', (k) => { if (['modes', 'activeMode', 'studioLobby', '*'].includes(k)) { keys = { players: '', games: '', rules: '', modes: '' }; tick(); } });
  ps.on('screen', (screen) => { if (screen !== 'lobby') { base = null; learnTries = 0; keys = { players: '', games: '', rules: '', modes: '' }; p.capacityKey = ''; } });

  ps.lobbyScreen = { build, tick, update, copyForChat, howToPlay };
})();
