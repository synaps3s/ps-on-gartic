// Gartic's album page (pages/book, build 7ZN9U_-DiX_eLmlWfyVr6): read from its store, driven
// with its own events, the way its buttons do.
//   bookNum -1 = the album's settings (only the host chooses; guests learn them after Start)
//   timeline = what has been shown, in arrival order: a page comes first with load: true, then
//   again with its data; {} ends the album. With bookOrder 0 (from the end) the pages come
//   last first, and Gartic shows the list upside down.

(() => {
  const ps = window.PsOnGartic;
  const $ = (s) => document.querySelector(s);
  const EV = { start: 23, show: 9, next: 16, previous: 17, newGame: 20, scores: 35, animation: 36, frames: 45, result: 44 };
  const TYPE = { drawing: 1, text: 2, animation: 5, result: 10 };
  // configs.first of the games with drawings only (no voice-over there); 10 and 11 draw over a background
  const DRAW_ONLY = [3, 9, 10, 11];
  const ON_BACKGROUND = [10, 11];
  // configs.shape: 1 wide, 2 square, 3 photo
  const WIDTH = { 1: 1516, 2: 848, 3: 1272 };

  const store = () => {
    const at = $('.book .timeline') && $('.book .timeline').closest('.book');
    const p = at && ps.lobby.propsOf(at, (x) => x.value && x.value.data && Array.isArray(x.value.data.timeline), 80);
    return p ? p.value : null;
  };
  const avatar = (n) => (n != null ? location.origin + '/images/avatar/' + n + '.svg' : '');
  // another extension's picture for this player, as our lobby saw it (Settings › Extensions)
  const avatarOf = (u) => (ps.settings.get('extAvatarsAlbum') && ps.lobby && ps.lobby.customAvatar(u.nick)) || avatar(u.avatar);

  function state() {
    const st = store();
    if (!st) return null;
    const d = st.data, c = d.configs || {};
    const users = (d.users || []).filter((u) => !u.viewer);
    const timeline = d.timeline || [];
    const last = timeline[timeline.length - 1] || null;
    const pages = timeline.filter((x) => x.type === TYPE.drawing || x.type === TYPE.text);
    const fromStart = d.bookOrder !== false && d.bookOrder !== 0;
    return {
      choosing: d.bookNum === -1,
      host: !!(d.user && d.user.owner) && !d.mirror,
      me: d.user ? d.user.id : null,
      bookNum: d.bookNum,
      author: d.bookAuthor || null,
      users: users.map((u) => ({ id: u.id, nick: u.nick, avatar: avatarOf(u), host: !!u.owner, away: !!u.away, blocked: !!u.alert, points: u.points || 0 })),
      viewers: (d.users || []).filter((u) => u.viewer).map((u) => ({ id: u.id, nick: u.nick, avatar: avatarOf(u) })),
      automatic: d.bookAutomatic !== false && d.bookAutomatic !== 0,
      voice: !!d.bookVoice,
      fromStart,
      // album order, page 1 first
      pages: fromStart ? pages : pages.slice().reverse(),
      total: Math.max(d.turnMax || 0, pages.length),
      coming: !!(last && last.load),
      ended: !!last && !last.type && !last.load,
      animationItem: timeline.find((x) => x.type === TYPE.animation && !x.load) || null,
      resultItem: timeline.find((x) => x.type === TYPE.result && !x.load) || null,
      timelineLength: timeline.length,
      drawOnly: DRAW_ONLY.includes(c.first),
      onBackground: ON_BACKGROUND.includes(c.first),
      background: d.background || null,
      animate: c.animate === 1,
      joined: c.keep === 4,
      score: c.score === 1,
      soloDraw: c.first === 9 && d.turnMax === 1,
      width: WIDTH[c.shape] || 1516,
      animation: d.animationConfigs || { speed: 3, loop: 1 },
      resultType: (d.resultConfigs && d.resultConfigs.type) || 1,
    };
  }

  function emit(ev, v) {
    const st = store();
    if (!st || typeof st.emit !== 'function') { ps.log.warn('book', 'Could not reach Gartic to send ' + ev); return false; }
    ps.log.info('book', 'Event ' + ev + (v !== undefined ? ' ' + JSON.stringify(v) : ''));
    if (v === undefined) st.emit(ev); else st.emit(ev, v);
    return true;
  }

  // Gartic's own download button at the end of an album (its GIF, or PNG for joined drawings
  // and single drawings), found by its props: it's the one with a loading state
  function download() {
    for (const b of document.querySelectorAll('.book .timeline button')) {
      const p = ps.lobby.propsOf(b, (x) => typeof x.onClick === 'function' && 'loading' in x, 4);
      if (p) { p.onClick(); return true; }
    }
    ps.log.warn('book', 'Gartic\'s download button is not there');
    return false;
  }

  ps.book = {
    // .book is also the paper's frame on the draw and write pages: only the album page has the timeline
    TYPE, here: () => !!$('.book .timeline'), store, state,
    popup: () => !!document.querySelector('.popup-wrapper'),
    start: ({ automatic, voice, fromStart }) => emit(EV.start, { exhibition: automatic ? 1 : 0, narration: voice ? 1 : 0, orientation: fromStart ? 1 : 0 }),
    show() {
      const s = state();
      if (!s || !s.host || s.automatic || !s.coming) return false;
      return emit(EV.show, s.timelineLength - 1);
    },
    next() { const s = state(); return !!s && emit(EV.next, s.bookNum); },
    previous() { const s = state(); return !!s && emit(EV.previous, s.bookNum); },
    newGame: () => emit(EV.newGame),
    scores: () => emit(EV.scores),
    animation(change) {
      const st = store();
      if (st && st.setAnimation) st.setAnimation(change);
      return emit(EV.animation, change);
    },
    frames(stepId, frames) {
      const st = store();
      if (st && st.setFrames) st.setFrames(stepId, frames);
      return emit(EV.frames, { stepId, frames });
    },
    result(type) {
      const st = store();
      if (st && st.setResult) st.setResult({ type });
      return emit(EV.result, { type });
    },
    download,
    leave() { const b = $('.book .button-exit'); if (b) b.click(); },
    sound() { const b = $('.book .sound'); if (b) b.click(); },
    soundOn() { return ps.lobby.stateOf($('.book .sound')); },
  };
})();
