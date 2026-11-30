// For creators playing on stream (Settings › Creator): the channel's Twitch chat, read through
// src/bridge.js, for four things:
//   verify   players write a word in chat to show they read how to play; in the lobby they turn
//            green, the others stay red. Twitch vouches for who wrote it; the Gartic nick is anyone's
//            to pick, so the word is tied to the one player (Gartic's id in this room) who had that
//            name when it was written: someone joining later with the same name stays red, two
//            players with the same name both stay red, and writing it before joining doesn't count
//   votes    during the album each drawing gets a number; the chat votes by writing it
//   phrases  "!frase ..." / "!phrase ..." in chat: ideas the host can use for the first sentence
//   hide     "!hideme": a player hides their own pages from the stream (features/hidden.js);
//            the channel and its moderators "!hide name" / "!unhide name"
// Everything stays on the host's screen (which the stream shows); nothing is written in chat.

(() => {
  const ps = window.PsOnGartic;
  const s = ps.settings;
  const KEPT = 'ps-on-gartic:creator';

  let state = 'off';
  let verified = new Map();              // room code:Gartic id -> Twitch name (or name -> name, when Gartic's list can't be read)
  let notIn = new Map();                 // Twitch login -> name: wrote the word, no player of that name in the lobby
  let drawings = [];                     // album drawings in order: { n, by, data, key }
  let votes = new Map();                 // login -> drawing number
  let phrases = [];                      // { login, name, text }
  let showing = 0;                       // number of the drawing on show

  // names compared without case, spaces or signs: "Kura_Pika" = "kura pika"
  const norm = (x) => String(x || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');

  function save() {
    try { sessionStorage.setItem(KEPT, JSON.stringify({ verified: [...verified], notIn: [...notIn], votes: [...votes], phrases })); } catch (_) {}
  }
  try {
    const k = JSON.parse(sessionStorage.getItem(KEPT) || 'null');
    if (k) { verified = new Map(k.verified || []); notIn = new Map(k.notIn || []); votes = new Map(k.votes || []); phrases = k.phrases || []; }
  } catch (_) {}

  const changed = () => { save(); ps.emit('creator'); };

  // ----- the chat -----

  const send = (msg) => window.postMessage(msg, '/');
  // "twitch.tv/name", a whole link or "@name": the name
  const channelOf = (v) => { const m = String(v || '').match(/twitch\.tv\/([a-z0-9_]{2,25})/i); return (m ? m[1] : String(v || '').trim().replace(/^[@#]/, '')).slice(0, 25); };
  function connect() {
    const ch = channelOf(s.get('twitchChannel'));
    if (s.get('creator') && ch) send({ psTwitch: 'join', channel: ch });
    else send({ psTwitch: 'leave' });
  }

  const PHRASE = /^!(?:frase|phrase|prompt|idea)\s+(.+)$/i;
  const VOTE = /^\s*(?:!vot[aoe]\s*)?#?(\d{1,3})\s*!?$/i;
  const HIDE_ME = /^!(hideme|nascondimi|ocultarme)\b/i, SHOW_ME = /^!(unhideme|mostrami|mostrarme)\b/i;
  const HIDE = /^!(hide|nascondi|ocultar)\s+@?(\S.{0,39})$/i, SHOW = /^!(unhide|mostra|mostrar)\s+@?(\S.{0,39})$/i;

  // hiding from the stream: anyone themselves (their Twitch name is their Gartic name), the
  // channel and its moderators anyone; a player who hid themselves can come back
  function hide(m, text) {
    if (!s.get('chatHide') || !ps.hidden) return false;
    let x;
    if (HIDE_ME.test(text)) ps.hidden.add(m.name, 'self');
    else if (SHOW_ME.test(text)) { if (ps.hidden.by(m.name) === 'self') ps.hidden.remove(m.name); }
    else if (m.mod && (x = text.match(HIDE))) ps.hidden.add(x[2].trim(), 'chat');
    else if (m.mod && (x = text.match(SHOW))) ps.hidden.remove(x[2].trim());
    else return false;
    return true;
  }

  // one chat line: { login, name, text, mod }
  function hear(m) {
    if (!m || !m.login || typeof m.text !== 'string') return;
    const text = m.text.trim();
    if (hide(m, text)) return;
    let any = true;
    const word = norm(s.get('verifyWord'));
    const p = text.match(PHRASE);
    const v = text.match(VOTE);
    if (s.get('verifyOn') && word && norm(text).includes(word)) {
      if (!vouch(m)) any = false;
    } else if (s.get('chatPhrases') && p) {
      const phrase = p[1].trim().slice(0, 60);
      phrases = phrases.filter((x) => x.login !== m.login);
      phrases.push({ login: m.login, name: m.name, text: phrase });
      if (phrases.length > 30) phrases.shift();
    } else if (s.get('chatVotes') && v && drawings.length && +v[1] >= 1 && +v[1] <= drawings.length) {
      votes.set(m.login, +v[1]);
    } else any = false;
    if (any) changed();
  }

  // ----- who wrote the word -----

  // Gartic's own list of players in this room, with their ids (null if it can't be read).
  // data.code is the room's code, the one in its link; data.invite is a one-time invite that
  // Gartic makes anew each time one is copied (event 37), so it can't be the room
  function room() {
    const st = ps.lobby && ps.lobby.store && ps.lobby.store();
    const d = st && st.data;
    if (!d || !Array.isArray(d.users)) return null;
    return { code: String(d.code || ''), users: d.users.filter((u) => u && !u.viewer) };
  }
  const named = (users, n) => users.filter((u) => norm(u.nick) === n);

  // the chat line that has the word: tie it to the one player with that name, now
  function vouch(m) {
    const r = room();
    const names = [...new Set([norm(m.login), norm(m.name)])];
    if (!r) {
      if (verified.has(names[0])) return false;
      names.forEach((n) => verified.set(n, m.name));
      return true;
    }
    const found = names.map((n) => named(r.users, n)).find((list) => list.length) || [];
    if (found.length !== 1) { notIn.set(m.login, m.name); return true; }
    const id = r.code + ':' + found[0].id;
    if (verified.get(id) === m.name && !notIn.has(m.login)) return false;
    verified.set(id, m.name);
    notIn.delete(m.login);
    return true;
  }

  window.addEventListener('message', (e) => {
    if (e.source !== window || !e.data || !e.data.psOnGarticBridge) return;
    if (e.data.psTwitchChat) hear(e.data.psTwitchChat);
    if (e.data.psTwitchState) { state = e.data.psTwitchState.state; ps.emit('creator'); ps.emit('creator-state', state); }
  });

  // ----- the album: a number for each drawing -----

  let book = 0, lastId = -1;
  ps.on('album-page', (page) => {
    if (!page) return;
    if (page.id != null) { if (page.id <= lastId) book++; lastId = page.id; }
    if (!ps.render.isDrawing(page.data) || page.block) return;
    const key = book + '-' + (page.id != null ? page.id : drawings.length);
    let d = drawings.find((x) => x.key === key);
    if (!d) {
      d = { n: drawings.length + 1, key, by: page.user && (page.user.nick || page.user.name) || '', data: page.data };
      drawings.push(d);
    }
    showing = d.n;
    ps.emit('creator');
  });

  // a new game: new drawings to vote on, the same verified players
  ps.on('turn', (t) => {
    if (!t || t.turnNum !== 0) return;
    if (!drawings.length && !votes.size) return;
    drawings = []; votes = new Map(); showing = 0; book = 0; lastId = -1;
    changed();
  });

  function results() {
    const count = new Map();
    for (const n of votes.values()) count.set(n, (count.get(n) || 0) + 1);
    return drawings.map((d) => ({ ...d, votes: count.get(d.n) || 0 })).filter((d) => d.votes > 0).sort((a, b) => b.votes - a.votes || a.n - b.n);
  }

  // ----- the lobby -----

  // null when verifying is off; else whether this player wrote the word
  function isVerified(nick) {
    if (!s.get('creator') || !s.get('verifyOn') || !norm(s.get('verifyWord'))) return null;
    const r = room();
    if (!r) return verified.has(norm(nick));
    const same = named(r.users, norm(nick));
    return same.length === 1 && verified.has(r.code + ':' + same[0].id);
  }
  // two players in the lobby with this name: neither can be told apart
  const sameName = (nick) => { const r = room(); return !!r && named(r.users, norm(nick)).length > 1; };
  // wrote the word, but no player (or more than one) has their name in this lobby
  const wroteNotIn = () => { const r = room(); return [...notIn.values()].filter((name) => !r || named(r.users, norm(name)).length !== 1 || !isVerified(name)); };

  ps.on('settings', (k) => { if (['creator', 'twitchChannel', '*'].includes(k)) connect(); if (['verifyOn', 'verifyWord', 'chatVotes', 'chatPhrases'].includes(k)) ps.emit('creator'); });
  setTimeout(connect, 0);

  ps.creator = {
    on: () => !!s.get('creator'),
    state: () => state,
    hear, norm, isVerified, sameName, wroteNotIn, channelOf,
    verifiedCount: () => new Set(verified.values()).size,
    clearVerified() { verified = new Map(); notIn = new Map(); changed(); },
    drawings: () => drawings.slice(), showing: () => showing,
    votes: () => votes.size, results,
    clearVotes() { votes = new Map(); changed(); },
    phrases: () => phrases.slice(),
    // not one with a banned word: the field is on stream, and Gartic sends it to everyone
    usePhrase(i) {
      const p = phrases[i];
      if (!p || ps.words.find(p.text) || !ps.turnPage || !ps.turnPage.type(p.text)) return false;
      phrases.splice(i, 1);
      changed();
      return true;
    },
    dropPhrase(i) { phrases.splice(i, 1); changed(); },
  };
})();
