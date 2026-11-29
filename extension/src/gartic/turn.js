// Gartic's start (first sentence), write (describe a drawing) and rank (scores) pages,
// build 7ZN9U_-DiX_eLmlWfyVr6. Read from the store above the page, driven through Gartic's own
// field and Ready button so it sends what it always sends:
//   start  .first   field: emits 6 {t, v} on each change; empty sends the suggestion (data.sentence)
//   write  .write   field: emits 6 {t, v}; Ready is off until something is written; the drawing is previous.data
//   rank   .result  users' points (all rounds) and change (this round); host: 20 finish, 34 next round
//   Ready (both) toggles: emits 15 true/false, the button then reads "Edit"
//   mod    .mod    moderation on: everyone waits while the moderator checks the last turn (pages/mod),
//                  nothing to do; data.modList = how many things to check, the clock as on the others

(() => {
  const ps = window.PsOnGartic;
  const $ = (s) => document.querySelector(s);
  const ROOT = { start: '.first', write: '.write', rank: '.result', mod: '.mod' };
  // each page by a part of its own: the address can lag behind the screen
  const MARK = { start: '.first form.phrase', write: '.write form.bottom', rank: '.result .ranking', mod: '.mod .middle' };
  const EV = { finish: 20, nextRound: 34 };
  // configs.first 12 = only writing (Story: "start a story"); visible 2 = secrecy on
  const ONLY_WRITING = 12, SECRET = 2;
  const WIDTH = { 1: 1516, 2: 848, 3: 1272 };

  const page = () => Object.keys(MARK).find((k) => $(MARK[k])) || null;
  const root = () => { const p = page(); return p ? $(ROOT[p]) : null; };

  function store() {
    const r = root();
    const v = r && ps.lobby.propsOf(r, (x) => x.value && x.value.data && Array.isArray(x.value.data.users), 80);
    return v ? v.value : null;
  }

  const avatar = (n) => (n != null ? location.origin + '/images/avatar/' + n + '.svg' : '');

  function state() {
    const which = page(), st = store();
    if (!which || !st) return null;
    const d = st.data, c = d.configs || {};
    const users = (d.users || []).filter((u) => !u.viewer);
    const me = d.user ? d.user.id : null;
    const playing = users.filter((u) => !u.away);
    const prev = d.previous;
    return {
      page: which,
      me,
      host: !!(d.user && d.user.owner) && !d.mirror,
      mirror: !!d.mirror,
      turn: +d.turnNum || 0,
      total: +d.turnMax || 0,
      round: +d.roundNum || 1,
      mode: +c.mode,
      first: +c.first,
      story: +c.first === ONLY_WRITING,
      secret: +c.visible === SECRET,
      speed: +c.speed,
      toCheck: +d.modList || 0,
      width: WIDTH[c.shape] || 1516,
      write: typeof d.write === 'string' ? d.write : '',
      suggestion: which === 'start' && typeof d.sentence === 'string' ? d.sentence : '',
      drawing: which === 'write' && prev && Array.isArray(prev.data) ? prev.data : null,
      users: users.map((u) => ({ id: u.id, nick: u.nick, avatar: avatar(u.avatar), host: !!u.owner, away: !!u.away, ready: !!u.ready, blocked: !!u.alert, points: u.points || 0, change: u.change || 0 })),
      ready: !!(users.find((u) => u.id === me) || {}).ready,
      readyCount: playing.filter((u) => u.ready).length,
      playingCount: playing.length,
    };
  }

  const field = () => { const r = root(); return r && r.querySelector('form input'); };
  const readyButton = () => { const r = root(); return r && r.querySelector('form .content-button button'); };

  // React reads the value through its own setter; a plain .value = ... is lost
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  function type(text) {
    const f = field();
    if (!f || f.disabled) { ps.log.warn('turn', 'Gartic\'s field is not there or locked'); return false; }
    setter.call(f, String(text).slice(0, 60));
    f.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  }

  function ready() {
    const b = readyButton();
    if (!b || b.disabled) return false;
    b.click();
    return true;
  }

  function emit(ev) {
    const st = store();
    if (!st || typeof st.emit !== 'function') { ps.log.warn('turn', 'Could not reach Gartic to send ' + ev); return false; }
    ps.log.info('turn', 'Event ' + ev);
    st.emit(ev);
    return true;
  }

  ps.turnPage = {
    here: () => !!page(),
    page, store, state, type, ready,
    canReady: () => { const b = readyButton(); return !!b && !b.disabled; },
    finish: () => emit(EV.finish),
    nextRound: () => emit(EV.nextRound),
    leave() { const r = root(); const b = r && r.querySelector('.button-exit'); if (b) b.click(); },
    sound() { const r = root(); const b = r && r.querySelector('.sound'); if (b) b.click(); },
    soundOn() { const r = root(); return ps.lobby.stateOf(r && r.querySelector('.sound')); },
    hasSound: () => { const r = root(); return !!(r && r.querySelector('.sound')); },
  };
})();
