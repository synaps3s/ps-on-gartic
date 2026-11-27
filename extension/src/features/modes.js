// Saved modes: a Gartic game + rules + what to do turn by turn, like NataDeGallery's community modes.
// Numbers only, names come from Gartic (localized):
//   { id, v: 3, name, mode (game number), rules: { speed, first, turns, keep, score, visible,
//     animate, shape, mod } (only those set), steps: [one line per turn], after: 'last' | 'loop'
//     (more turns than steps), explain (notes), tags, author, gif, link }
//
// Gartic's rule values (pages/lobby, build 7ZN9U_-DiX_eLmlWfyVr6):
//   speed   1 slow, 2 normal, 3 fast, 4 dynamic, 5 regressive, 6 paralyzed, 7 host's decision,
//           8 progressive, 9 faster first turn, 10 slower first turn
//   first   1 write, 2 draw, 3 only drawings, 4 write at start and end, 5 write at start,
//           6 write at end, 7 same prompt, 8 same drawing, 9 solo drawing, 10 draw the background,
//           11 background without preview, 12 only writing
//   turns   1 few, 2 most, 3 all, 12 all+1, 4 200%, 5 300%; fixed count (value=turns):
//           6=1, 10=2, 11=3, 17=4, 7=5, 13=6, 14=7, 15=8, 16=9, 8=10, 18=15, 9=20, 19=30
//   keep    1 all drawings, 2 off, 3 only the last, 4 on top
//   score, animate, mod (moderation): 1 on, 2 off; visible (secrecy): 1 off, 2 on
//   shape   1 standard, 2 square, 3 photo

(() => {
  const ps = window.PsOnGartic;
  const s = ps.settings;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const L = () => ps.lobby;
  const until = (test, ms) => L().until(test, ms);
  const same = (a, b) => String(a) === String(b);

  // "First turn: ...", "2nd turn - ...", "Turn 3: ...", "1° turno: ...", "Segundo turno: ..."
  const ORDINALS = ['first|primo|prima|primer|primero', 'second|secondo|seconda|segundo', 'third|terzo|terza|tercer|tercero',
    'fourth|quarto|quarta|cuarto', 'fifth|quinto|quinta', 'sixth|sesto|sesta|sexto', 'seventh|settimo|settima|s[eé]ptimo',
    'eighth|ottavo|ottava|octavo', 'ninth|nono|nona|noveno', 'tenth|decimo|decima|d[eé]cimo'];
  const ORD = ORDINALS.join('|');
  const MARK = new RegExp('^(?:(\\d+)\\s*(?:st|nd|rd|th|°|º|ª)?\\s*(?:turn|turno)|(?:turn|turno)\\s*(\\d+)|(' + ORD + ')\\s+(?:turn|turno))\\s*[:.)\\-–—]\\s*', 'i');
  function splitExplain(text) {
    const steps = [], notes = [];
    let open = -1, blank = true;
    for (const raw of String(text || '').split('\n')) {
      const line = raw.trim();
      if (!line) { blank = true; open = -1; notes.push(''); continue; }
      const m = MARK.exec(line);
      if (m) {
        const n = m[1] || m[2] ? +(m[1] || m[2]) : ORDINALS.findIndex((o) => new RegExp('^(?:' + o + ')$', 'i').test(m[3])) + 1;
        open = n >= 1 && n <= 50 && !steps[n - 1] ? n - 1 : steps.length;
        steps[open] = line.slice(m[0].length);
      } else if (open >= 0 && !blank) steps[open] += ' ' + line;
      else notes.push(line);
      blank = false;
    }
    return { steps: Array.from(steps, (x) => (x ? x.charAt(0).toUpperCase() + x.slice(1) : '')), explain: notes.join('\n').replace(/\n{3,}/g, '\n\n').trim() };
  }

  // Migrations:
  //   0.8.0 stored the list position (gameIndex) and Normal's rules: fixed in use()
  //   0.8.1-0.8.2 read rules by position on Custom, skipping switches: their 'score' is the canvas shape
  //   up to 0.11: one free text (explain); the lines that name a turn become steps
  function upgrade(m) {
    if (!m || m.v === 3) return m;
    let out = m;
    if (m.v !== 2) {
      out = { ...m, v: 2 };
      if (m.mode !== undefined) { // 0.8.0: fixed in use(), needs the lobby
        const r = { ...(m.rules || {}) };
        if ('score' in r && !('visible' in r) && !('shape' in r)) { r.shape = r.score; delete r.score; }
        out.rules = r;
        delete out.ruleNames; delete out.rulesSummary; delete out.custom; delete out.game;
      }
    }
    return { ...out, v: 3, after: 'last', ...splitExplain(out.explain) };
  }

  // what this turn asks for (turnNum from Gartic, 0 first)
  function stepFor(m, turnNum) {
    const steps = (m && m.steps || []).filter((x, i, a) => x || i < a.length - 1);
    if (!steps.length || typeof turnNum !== 'number' || turnNum < 0) return null;
    const i = turnNum < steps.length ? turnNum : m.after === 'loop' ? turnNum % steps.length : steps.length - 1;
    return { n: turnNum + 1, index: i, text: steps[i] };
  }

  // from NataDeGallery; seeded once, so a deleted one stays deleted
  const EXAMPLES = [{
    id: 'ex-domain-expansion', v: 2, name: 'Domain Expansion', mode: 1,
    // host's decision, 2 turns, only drawings, keep all, secrecy off, animation off
    rules: { speed: 7, first: 3, turns: 10, keep: 1, visible: 1, animate: 2 },
    explain: 'First turn: draw your OC (in a fight pose or a normal pose).\n'
      + 'Second turn: draw the domain of the OC you got. A fighter manifests their inner world as a real pocket dimension inside it, '
      + 'their attacks cannot miss. It also reflects who they are as a person: kind characters tend to have beautiful domains, '
      + 'twisted ones have horrifying hellscapes. Ultimate move, basically a death sentence if you can\'t counter it.',
    tags: ['oc based', 'background'],
    author: 'Rottenappleee',
    gif: 'https://base44.app/api/apps/6956d35aad030d61b35ace67/files/mp/public/6956d35aad030d61b35ace67/74c589435_album_2026-04-04_21-48-05.gif',
    link: 'https://natiiebouzie.com/natadegallery?mode=domain-expansion',
  }];
  function addExamples() {
    const added = s.get('examplesAdded') || [];
    const mine = s.get('modes') || [];
    const fresh = EXAMPLES.filter((e) => !added.includes(e.id));
    if (!fresh.length) return;
    s.set('modes', mine.concat(fresh.filter((e) => !mine.some((m) => m.id === e.id))));
    s.set('examplesAdded', added.concat(fresh.map((e) => e.id)));
  }
  addExamples();

  const all = () => (s.get('modes') || []).map(upgrade);
  const byId = (id) => all().find((m) => m.id === id) || null;

  function save(mode) {
    const list = all().slice();
    const m = { ...mode, v: 3 };
    if (!m.id) m.id = 'm' + Date.now().toString(36);
    const i = list.findIndex((x) => x.id === m.id);
    if (i >= 0) list[i] = m; else list.push(m);
    s.set('modes', list);
    ps.log.info('modes', 'Saved "' + m.name + '": game ' + m.mode + ', ' + JSON.stringify(m.rules));
    return m;
  }

  function remove(id) {
    s.set('modes', all().filter((m) => m.id !== id));
    if (s.get('activeMode') === id) s.set('activeMode', null);
  }

  // only keys in the preset count: canvas and moderation aren't part of one
  function differs(mode, rules) {
    const own = L().presetRules(mode);
    if (!own) return true;
    return Object.keys(own).some((k) => k in (rules || {}) && !same(own[k], rules[k]));
  }

  // leaving custom rules opens Gartic's "Discard?" popup: confirm it
  async function pickGame(mode) {
    if (L().mode() === mode && L().tab() === 'presets') return true;
    L().showTab('presets');
    const game = await until(() => L().games().find((x) => x.mode === mode));
    if (!game) { ps.log.warn('modes', 'Gartic\'s games did not show up'); return false; }
    if (L().mode() !== mode) {
      game.pick();
      if (await until(() => L().popup(), 800)) { L().confirm(); await until(() => !L().popup(), 2000); }
    }
    const ok = !!(await until(() => L().mode() === mode));
    if (!ok) ps.log.warn('modes', 'Gartic did not take game ' + mode);
    return ok;
  }

  // a game's gear opens Custom with that game's rules preloaded
  async function customize(mode, rules) {
    if (L().tab() !== 'custom' || !L().rules().length) {
      const games = L().games();
      const game = games.find((x) => x.mode === mode) || games.find((x) => x.on);
      if (game && game.customize) game.customize(); else L().showTab('custom');
    }
    if (!(await until(() => L().rules().length))) { ps.log.warn('modes', 'The rules did not show up'); return false; }
    for (const [key, value] of Object.entries(rules || {})) {
      if (same(L().values()[key], value)) continue;
      const rule = L().rules().find((r) => r.key === key);
      if (!rule || rule.locked || !rule.options.some((o) => same(o.value, value))) continue;
      rule.set(value);
      await until(() => same(L().values()[key], value), 1500);
    }
    const now = L().values();
    const wrong = Object.keys(rules || {}).filter((k) => k in now && !same(now[k], rules[k]));
    if (wrong.length) ps.log.warn('modes', 'Gartic did not take: ' + wrong.map((k) => k + ' ' + rules[k] + ' (is ' + now[k] + ')').join(', '));
    return !wrong.length;
  }

  async function use(id) {
    let m = byId(id);
    if (!m || !L().here() || !L().host()) return false;
    if (m.mode === undefined && m.gameIndex !== undefined) {
      const games = L().catalog().games || [];
      if (games[m.gameIndex]) m = save({ ...m, mode: games[m.gameIndex].mode, rules: L().presetRules(games[m.gameIndex].mode) || {} });
    }
    if (typeof m.mode !== 'number') { ps.log.warn('modes', '"' + m.name + '" has no game: save it again'); return false; }
    ps.log.info('modes', 'Using "' + m.name + '": game ' + m.mode + ', ' + JSON.stringify(m.rules));
    if (!(await pickGame(m.mode))) return false;
    const now = L().values();
    const todo = Object.fromEntries(Object.entries(m.rules || {}).filter(([k, v]) => L().RULES.includes(k) && !same(now[k], v)));
    if (Object.keys(todo).length && !(await customize(m.mode, todo))) return false;
    s.set('activeMode', m.id);
    ps.emit('modes');
    return true;
  }

  // explanation as Twitch chat messages: 500 chars max each (Twitch limit), in numbered parts
  const CHAT_MAX = 500;
  function chatParts(m) {
    const lines = (m.steps || []).filter(Boolean).map((t, i) => ps.t('lobby.turnN', { n: i + 1 }) + ': ' + t)
      .concat(String(m.explain || '').split(/\n+/).map((l) => l.trim()).filter(Boolean));
    if (!lines.length) return [];
    const text = (m.name + ': ' + lines.join(' | ') + (m.author ? ' (' + ps.t('lobby.chat.by', { name: m.author }) + ')' : '')).replace(/\s+/g, ' ').trim();
    if (text.length <= CHAT_MAX) return [text];
    const room = CHAT_MAX - 8; // for " (1/2)"
    const parts = [];
    let part = '';
    for (const word of text.split(' ')) {
      const w = word.length > room ? word.slice(0, room) : word;
      if (part && (part + ' ' + w).length > room) { parts.push(part); part = w; } else part = part ? part + ' ' + w : w;
    }
    if (part) parts.push(part);
    return parts.map((p, i) => p + ' (' + (i + 1) + '/' + parts.length + ')');
  }

  async function start(id) {
    if (await use(id)) { await sleep(400); L().start(); }
  }

  const active = () => byId(s.get('activeMode'));
  const current = () => { const t = ps.socket.turn(); return stepFor(active(), t ? t.turnNum : null); };

  ps.modes = { all, byId, save, remove, use, start, pickGame, customize, differs, chatParts, active, current, stepFor, splitExplain };
})();
