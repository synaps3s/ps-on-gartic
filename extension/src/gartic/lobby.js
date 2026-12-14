// Reads and drives Gartic's lobby for interface/lobby-screen.js.
//
// Gartic's lobby (pages/lobby, build 7ZN9U_-DiX_eLmlWfyVr6):
//   store                    React context { data: { configs, users, invite, ... }, emit, setConfig }
//                            above .lobby; configs: tab (1 Presets, 2 Custom), mode (game number,
//                            0 = custom), maxUsers, speed, first, turns, keep, score, visible,
//                            animate, shape, mod
//   .tabs .options-tab-item  Presets / Custom (host only)
//   .game                    a game (Presets); props { value: game number, onClick(value), onConfig() }
//   .listconf > .label       a rule (Custom, and the guests' view), known by its icon (.legend i.ic_time...);
//                            control label.select or div.switch, props { value, options: [[value, name]], onChange(value) }
//   .users label.select      max players
// Start plays the open tab: Presets = the picked game, Custom = the rules as set. A game's gear
// (onConfig) opens Custom with its rules; changing any rule but canvas and moderation makes it
// custom (mode 0). Picking a game while the rules are custom asks "Discard?".

(() => {
  const ps = window.PsOnGartic;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  const BUILD = '7ZN9U_-DiX_eLmlWfyVr6';
  const RULE_OF_ICON = {
    ic_time: 'speed', ic_interaction: 'first', ic_turn: 'turns', ic_keep: 'keep', ic_placar: 'score',
    ic_visibility: 'visible', ic_configanimation: 'animate', ic_square: 'shape', ic_moderation: 'mod',
  };
  const RULES = Object.values(RULE_OF_ICON);
  // Gartic's preset table: [0] is Normal, the rest are diffs on it; canvas and moderation aren't part of a game
  const PRESETS = [{ mode: 1, visible: 1, speed: 2, turns: 3, first: 1, score: 2, animate: 2, keep: 2 }, { mode: 2, speed: 4 }, { mode: 3, visible: 2, speed: 3 },
    { mode: 4, turns: 3 }, { mode: 5, first: 4 }, { mode: 6, speed: 3 }, { mode: 7, speed: 3, turns: 1 }, { mode: 8, speed: 5, first: 3 }, { mode: 9, first: 7, turns: 12 },
    { mode: 10, score: 1 }, { mode: 11, first: 3, animate: 1 }, { mode: 12, speed: 6, turns: 4, first: 7, animate: 1 }, { mode: 13, speed: 4, turns: 7, first: 9, animate: 1 },
    { mode: 14, speed: 10, turns: 4, first: 10, animate: 1 }, { mode: 15, speed: 9, turns: 12, first: 11 }, { mode: 17, first: 12 }, { mode: 18, speed: 3, turns: 13, first: 7, keep: 1 },
    { mode: 19, first: 3, animate: 1, keep: 1 }, { mode: 20, speed: 7, turns: 6, first: 9 }, { mode: 21, first: 3, keep: 3 }, { mode: 24, speed: 1, turns: 11, first: 3, keep: 4 }];
  function presetRules(mode) {
    const own = PRESETS.find((x) => x.mode === mode);
    if (!own) return null;
    const { mode: _, ...rules } = { ...PRESETS[0], ...own };
    return rules;
  }
  function nearestGame(values) {
    let best = null, score = -1;
    for (const p of PRESETS) {
      const own = presetRules(p.mode);
      const n = Object.keys(own).filter((k) => String(own[k]) === String(values[k])).length;
      if (n > score) { best = p.mode; score = n; }
    }
    return best;
  }

  // el.__reactFiber$ can be the stale copy: resolve the current one (React's findCurrentFiberUsingSlowPath)
  function current(fiber) {
    const alternate = fiber && fiber.alternate;
    if (!alternate) return fiber;
    let a = fiber, b = alternate;
    for (let guard = 0; guard < 500; guard++) {
      const parentA = a.return;
      if (!parentA) break;
      const parentB = parentA.alternate;
      if (!parentB) {
        if (parentA.return) { a = b = parentA.return; continue; }
        break;
      }
      if (parentA.child === parentB.child) {
        for (let child = parentA.child; child; child = child.sibling) {
          if (child === a) return fiber;
          if (child === b) return alternate;
        }
        return fiber;
      }
      if (a.return !== b.return) { a = parentA; b = parentB; continue; }
      let found = false;
      for (let child = parentA.child; child && !found; child = child.sibling) {
        if (child === a) { found = true; a = parentA; b = parentB; } else if (child === b) { found = true; b = parentA; a = parentB; }
      }
      for (let child = parentB.child; child && !found; child = child.sibling) {
        if (child === a) { found = true; a = parentB; b = parentA; } else if (child === b) { found = true; b = parentB; a = parentA; }
      }
      if (!found) return fiber;
    }
    if (a.tag !== 3 || !a.stateNode) return fiber;
    return a.stateNode.current === a ? fiber : alternate;
  }

  const kickOf = (u) => propsOf(u, (x) => typeof x.onKick === 'function', 6);

  // the first useState of the component that renders el, e.g. on/off of Gartic's sound button
  function stateOf(el) {
    const key = el && Object.keys(el).find((k) => k.startsWith('__reactFiber$'));
    const f = key && current(el[key]);
    const comp = f && f.return && current(f.return);
    const hook = comp && comp.memoizedState;
    return hook && typeof hook.memoizedState === 'boolean' ? hook.memoizedState : null;
  }

  function propsOf(el, test, depth = 12) {
    const key = el && Object.keys(el).find((k) => k.startsWith('__reactFiber$'));
    for (let f = key && current(el[key]), i = 0; f && i < depth; f = f.return && current(f.return), i++) {
      const p = f.memoizedProps;
      if (p && typeof p === 'object' && test(p)) return p;
    }
    return null;
  }
  const isSelect = (p) => Array.isArray(p.options) && typeof p.onChange === 'function';
  // Gartic's text is all caps
  const nice = (t) => {
    t = String(t || '').trim();
    if (t !== t.toLocaleUpperCase() || !/\p{L}/u.test(t)) return t;
    const low = t.toLocaleLowerCase();
    return low.charAt(0).toLocaleUpperCase() + low.slice(1);
  };
  const text = (el) => (el ? nice(el.textContent) : '');
  const picture = (el) => {
    const m = el && getComputedStyle(el).backgroundImage.match(/url\("?(.*?)"?\)/);
    return m ? m[1] : '';
  };
  // Gartic's own picture, from its inline style: another extension may show its own over it
  const ownPicture = (el) => {
    const m = el && (el.style.backgroundImage || '').match(/url\("?(.*?)"?\)/);
    return m ? m[1] : picture(el);
  };

  // Gartic's <select> takes its value only when it's created: a change made from its props left
  // it showing the old one, to anyone reading the page. So the change goes through it, as a pick.
  function pickIn(native, v) {
    if (!native || native.disabled || !Object.keys(native).some((k) => k.startsWith('__reactProps$'))) return false;
    if (![...native.options].some((o) => o.value === v)) return false;
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(native, v);
    native.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }

  function select(control) {
    const p = propsOf(control, isSelect);
    if (!p) return null;
    return {
      value: p.value,
      options: p.options.map(([value, name]) => ({ value, name: nice(name) })),
      locked: !!p.others,
      set: (v) => { if (!pickIn($('select', control), String(v))) p.onChange(String(v)); },
    };
  }

  const store = () => {
    const p = propsOf($('.lobby'), (x) => x.value && x.value.data && x.value.data.configs, 80);
    return p ? p.value : null;
  };
  const config = () => { const s = store(); return s ? s.data.configs : null; };
  // language segment of Gartic's links (/en/..., /it/...)
  const path = () => document.documentElement.lang || 'en';
  const lang = () => path().slice(0, 2).toLowerCase();

  async function until(test, ms = 2500) {
    const t0 = performance.now();
    while (performance.now() - t0 < ms) { const v = test(); if (v) return v; await sleep(60); }
    return null;
  }

  const PLAYERS = 'ps-on-gartic:players', ME = 'ps-on-gartic:me';
  setInterval(ps.safe('lobby', () => {
    if (!$('.lobby')) return;
    const list = L.players();
    const n = list.filter((u) => !u.empty).length;
    if (n) sessionStorage.setItem(PLAYERS, String(n));
    const me = list.find((u) => u.you && u.nick);
    if (me) sessionStorage.setItem(ME, me.nick);
  }), 1000);

  // other extensions' avatars as Gartic's lobby shows them, by nick: our album uses them too
  const custom = new Map();
  const noteAvatar = (nick, url) => { if (nick && url && !/\/images\/avatar\/\d+\.svg/.test(url)) custom.set(nick.toLowerCase(), url); };

  const L = ps.lobby = {
    here: () => !!$('.lobby'),

    // only the host gets the tabs and an editable .config
    host: () => !!$('.lobby .tabs') || !!$('.lobby .config:not(.others)'),

    players() {
      const list = $$('.lobby .players .user').map((u) => ({
        empty: u.classList.contains('empty'),
        nick: text($('.nick', u)),
        avatar: picture($('.avatar span', u)) || picture($('.avatar', u)),
        host: !!$('.iconOwner', u),
        you: u.classList.contains('highlight'),
        // Gartic's red row: the moderator blocked something of theirs this round
        blocked: u.classList.contains('alert'),
        // Gartic's row gives the host onKick: its "Kick?" popup, then event 14 with the player's id
        canKick: !!kickOf(u),
        kick: () => { const k = kickOf(u); if (k) k.onKick(); return !!k; },
      }));
      for (const p of list) noteAvatar(p.nick, p.avatar);
      return list;
    },
    // a picture another extension gave this player (Custom Avatars, Artist Tools), or ''
    customAvatar: (nick) => custom.get(String(nick || '').toLowerCase()) || '',
    capacity: () => select($('.lobby .users label.select')),
    // your nick: Gartic's list above the screen, or as the lobby showed it
    myNick() {
      const box = $('.draw') || ($('#content .screen') && $('#content .screen').firstElementChild);
      const p = box && propsOf(box, (x) => x.value && x.value.data && Array.isArray(x.value.data.users), 80);
      const d = p && p.value.data;
      const me = d && d.user && d.users.find((u) => u.id === d.user.id);
      if (me && me.nick) { sessionStorage.setItem(ME, me.nick); return me.nick; }
      return sessionStorage.getItem(ME) || '';
    },
    // how many were in the lobby when the game started (viewers left out)
    inGame() { const n = +sessionStorage.getItem(PLAYERS); return n > 0 ? n : null; },
    count: () => text($('.lobby .left .common-title')),

    store, config, propsOf, until, RULES, nice,
    // { speed: 2, first: 1, ... }
    values() {
      const c = config();
      if (c) return Object.fromEntries(RULES.filter((k) => k in c).map((k) => [k, c[k]]));
      return Object.fromEntries(L.rules().map((r) => [r.key, r.value]));
    },
    // game number, 0 = custom rules
    mode() { const c = config(); if (c) return c.mode; const on = L.games().find((g) => g.on); return on ? on.mode : null; },
    tab() {
      const c = config();
      if (c && c.tab) return c.tab === 2 ? 'custom' : 'presets';
      const t = $$('.lobby .tabs .options-tab-item');
      return t[1] && t[1].classList.contains('active') ? 'custom' : $('.lobby .config') ? 'custom' : 'presets';
    },
    showTab(which) {
      const t = $$('.lobby .tabs .options-tab-item')[which === 'custom' ? 1 : 0];
      if (t && !t.classList.contains('active')) t.click();
    },

    games: () => $$('.lobby .game').map((g, i) => {
      const p = propsOf(g, (x) => 'value' in x && typeof x.onClick === 'function') || {};
      return {
        i, mode: p.value, name: text($('h4', g)), about: text($('p', g)), picture: ownPicture($('figure', g)), shown: picture($('figure', g)),
        on: g.classList.contains('checked'),
        pick: () => (p.onClick ? p.onClick(p.value) : g.click()),
        // the game's gear: Custom with its rules
        customize: typeof p.onConfig === 'function' ? () => p.onConfig() : null,
      };
    }),
    presetRules, nearestGame,

    rules() {
      return $$('.lobby .listconf > .label').map((row) => {
        const ico = $('.legend i', row);
        const key = ico && RULE_OF_ICON[[...ico.classList].find((c) => c.startsWith('ic_'))];
        const control = $('section > *', row);
        const s = control && select(control);
        if (!key || !s) return null;
        return { key, title: text($('h5', row)), about: text($('.legend p', row)), ...s };
      }).filter(Boolean);
    },

    // localized game and rule names, cached per language while on screen
    catalog() {
      try { return JSON.parse(localStorage.getItem('ps-on-gartic:catalog:' + lang())) || {}; } catch { return {}; }
    },
    remember() {
      const c = L.catalog();
      let changed = false;
      const games = L.games().filter((g) => typeof g.mode === 'number').map(({ mode, name, about, picture: pic }) => ({ mode, name, about, picture: pic }));
      if (games.length > 1 && JSON.stringify(games) !== JSON.stringify(c.games)) { c.games = games; changed = true; }
      const rules = L.rules().map(({ key, title, about, options }) => ({ key, title, about, options }));
      if (rules.length === RULES.length && JSON.stringify(rules) !== JSON.stringify(c.rules)) { c.rules = rules; changed = true; }
      // the name of Gartic's Custom tab (host only)
      const custom = text($$('.lobby .tabs .options-tab-item')[1]);
      if (custom && custom !== c.custom) { c.custom = custom; changed = true; }
      if (changed) { try { localStorage.setItem('ps-on-gartic:catalog:' + lang(), JSON.stringify(c)); } catch {} }
      return c;
    },

    // "Discard?" and similar popups: the last button is yes
    confirm() {
      const w = $('.popup-wrapper');
      if (!w) return false;
      const p = propsOf($('button', w) || w, (x) => Array.isArray(x.buttons) || (x.popup && Array.isArray(x.popup.buttons)), 30);
      const list = p && (p.buttons || p.popup.buttons);
      const yes = list && list.slice().reverse().find((b) => b && typeof b.onClick === 'function');
      if (yes) { yes.onClick(); return true; }
      const b = $$('button', w);
      if (b.length) { b[b.length - 1].click(); return true; }
      return false;
    },

    // "Estimated duration: 8 minutes" -> "8 minutes" (Custom tab only)
    // speeds 4, 6 and 7 have none: Gartic writes its "undefined" there, "NON DEFINITA" in Italian
    time: () => {
      const c = config();
      if (c && [4, 6, 7].includes(+c.speed)) return '';
      const t = text($('.lobby .estimatedTime p')); const v = t.includes(':') ? t.split(':').pop().trim() : t;
      return /undefined|nan/i.test(v) ? '' : v;
    },
    waiting: () => text($('.lobby .waiting')),

    // .actions: Invite, QR (not always there), Start
    actions: () => $$('.lobby .actions button'),
    invite() { const b = L.actions()[0]; if (b) b.click(); },
    qr() { const all = L.actions(); if (all.length > 2) all[1].click(); },
    start() { const all = L.actions(); const b = all[all.length - 1]; if (b && all.length > 1) b.click(); },
    back() { const b = $('.lobby .button-back'); if (b) b.click(); },
    sound() { const b = $('.lobby .sound'); if (b) b.click(); },
    soundOn() { return stateOf($('.lobby .sound')); },
    stateOf,
    popup: () => !!$('.popup-wrapper'),

    // origin/lang/code, as Gartic builds it
    link() {
      const p = propsOf($('.lobby'), (x) => typeof x.code === 'string' && x.code.length > 3, 40)
        || propsOf($('.lobby .actions'), (x) => typeof x.code === 'string' && x.code.length > 3, 40);
      return p ? location.origin + '/' + path() + '/' + p.code : '';
    },
    // Gartic's "Copy settings" link, plus the language segment it lacks
    settingsLink() {
      const c = config();
      if (!c) return '';
      return location.origin + '/' + path() + '?m=' + ['speed', 'first', 'turns', 'score', 'visible', 'animate', 'keep'].map((k) => Number(c[k]).toString(32)).join('');
    },
    // One-time invite: Gartic's button (Custom tab), else copy data.invite and emit 37 so Gartic
    // makes a new code (event 37 is from build 7ZN9U_-DiX_eLmlWfyVr6, only sent on that build)
    canOneTime() {
      if ($('.lobby .config .copy span:nth-child(2) button')) return true;
      const s = store();
      return !!(s && s.data.invite && window.__NEXT_DATA__ && window.__NEXT_DATA__.buildId === BUILD);
    },
    oneTimeInvite() {
      const b = $('.lobby .config .copy span:nth-child(2) button');
      if (b) { b.click(); return true; }
      if (!L.canOneTime()) return false;
      const s = store();
      navigator.clipboard.writeText(location.origin + '/' + path() + '/' + s.data.invite).catch(() => {});
      s.emit(37);
      return true;
    },

    // rules that aren't the game's own; canvas and moderation aren't part of a game
    differs(mode, rules) {
      const own = presetRules(mode);
      if (!own) return true;
      return Object.keys(own).some((k) => k in (rules || {}) && String(own[k]) !== String(rules[k]));
    },

    // leaving custom rules opens Gartic's "Discard?": confirmed
    async pickGame(mode) {
      if (L.mode() === mode && L.tab() === 'presets') return true;
      L.showTab('presets');
      const game = await until(() => L.games().find((x) => x.mode === mode));
      if (!game) { ps.log.warn('lobby', 'Gartic\'s games did not show up'); return false; }
      if (L.mode() !== mode) {
        game.pick();
        if (await until(() => L.popup(), 800)) { L.confirm(); await until(() => !L.popup(), 2000); }
      }
      const ok = !!(await until(() => L.mode() === mode));
      if (!ok) ps.log.warn('lobby', 'Gartic did not take game ' + mode);
      return ok;
    },

    // a game's gear opens Custom with that game's rules (still that game till one changes)
    async openCustom(mode) {
      if (L.tab() !== 'custom' || !L.rules().length) {
        const games = L.games();
        const game = games.find((x) => x.mode === mode) || games.find((x) => x.on);
        if (game && game.customize) game.customize(); else L.showTab('custom');
      }
      if (!(await until(() => L.rules().length))) { ps.log.warn('lobby', 'The rules did not show up'); return false; }
      return true;
    },

    // then each rule is changed there
    async customize(mode, rules) {
      if (!(await L.openCustom(mode))) return false;
      const same = (a, b) => String(a) === String(b);
      for (const [key, value] of Object.entries(rules || {})) {
        if (same(L.values()[key], value)) continue;
        const rule = L.rules().find((r) => r.key === key);
        if (!rule || rule.locked || !rule.options.some((o) => same(o.value, value))) continue;
        rule.set(value);
        await until(() => same(L.values()[key], value), 1500);
      }
      const now = L.values();
      const wrong = Object.keys(rules || {}).filter((k) => k in now && !same(now[k], rules[k]));
      if (wrong.length) ps.log.warn('lobby', 'Gartic did not take: ' + wrong.map((k) => k + ' ' + rules[k] + ' (is ' + now[k] + ')').join(', '));
      return !wrong.length;
    },
  };
})();
