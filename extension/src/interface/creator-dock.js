// The creator panel (features/creator.js), on the host's screen and so on the stream: who wrote
// the word (lobby), the chat's phrases (first sentence), the vote on the album's drawings.

(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;
  const s = ps.settings;
  const C = () => ps.creator;

  let dock = null, key = '';
  const WORDS = ['wordsOn', 'wordsLists', 'wordsAllowed', 'wordsMine', 'wordsTricks', 'wordsInside', 'wordsCover'];

  // which part fits this screen
  function part() {
    if (ps.lobby.here()) return s.get('verifyOn') ? 'verify' : null;
    if (ps.turnPage && ps.turnPage.page() === 'start') return s.get('chatPhrases') ? 'phrases' : null;
    if (ps.book.here() || (ps.albumScreen && ps.albumScreen.on())) return s.get('chatVotes') ? 'votes' : null;
    return null;
  }

  const STATES = { joined: 'creator.state.joined', connecting: 'creator.state.connecting', lost: 'creator.state.lost', off: 'creator.state.off' };

  function head(what) {
    const st = C().state();
    return el('div', { class: 'cr-head' },
      el('span', { class: 'cr-dot ' + st, title: ps.t(STATES[st] || STATES.off) }),
      el('b', null, ps.t('creator.dock.' + what), ' · ', String(s.get('twitchChannel') || '').replace(/^#/, '')),
      el('button', { class: 'btn square small', title: ps.t('creator.settings'), 'aria-label': ps.t('creator.settings'), onclick: () => ps.settingsWindow.open('creator') }, icon('settings')),
      el('button', { class: 'btn square small', title: ps.t(s.get('creatorFolded') ? 'creator.unfold' : 'creator.fold'), 'aria-label': ps.t(s.get('creatorFolded') ? 'creator.unfold' : 'creator.fold'), onclick: () => s.set('creatorFolded', !s.get('creatorFolded')) },
        icon(s.get('creatorFolded') ? 'unfold' : 'fold')));
  }

  function verify() {
    const players = ps.lobby.players().filter((u) => !u.empty && !u.you && !u.host);
    const missing = players.filter((u) => C().isVerified(u.nick) === false);
    return [
      el('p', { class: 'cr-note' }, ps.t('creator.verify.how', { word: s.get('verifyWord') })),
      el('div', { class: 'cr-big' }, el('b', null, (players.length - missing.length) + '/' + players.length), el('span', { class: 'cr-note' }, ps.t('creator.verify.done'))),
      C().wroteNotIn().length ? el('p', { class: 'cr-note' }, ps.t('creator.verify.notIn', { names: C().wroteNotIn().slice(0, 6).map((n) => ps.words.nick(n)).join(', ') })) : null,
      missing.length ? el('p', { class: 'cr-note' }, ps.t('creator.verify.missing', { names: missing.slice(0, 8).map((u) => ps.words.nick(u.nick)).join(', ') + (missing.length > 8 ? '…' : '') })) : null,
    ];
  }

  // the chat's words go on stream as the players' nicks do: banned ones covered, and not usable
  function phrases() {
    const list = C().phrases();
    if (!list.length) return [el('p', { class: 'cr-note' }, ps.t('creator.phrases.none'))];
    return [
      el('p', { class: 'cr-note' }, ps.t('creator.phrases.how')),
      el('ul', { class: 'cr-list' }, list.map((p, i) => {
        const text = ps.words.cover(p.text).text;
        const banned = !!ps.words.find(p.text);
        return el('li', null,
          el('span', { title: text }, text, ' ', el('small', null, ps.words.nick(p.name))),
          banned ? el('span', { class: 'cr-note', title: ps.t('creator.phrases.banned.note') }, ps.t('creator.phrases.banned'))
            : el('button', { class: 'btn line small', onclick: () => C().usePhrase(i) }, ps.t('creator.phrases.use')),
          el('button', { class: 'btn square small', title: ps.t('creator.phrases.drop'), 'aria-label': ps.t('creator.phrases.drop'), onclick: () => C().dropPhrase(i) }, icon('close')));
      }).reverse()),
    ];
  }

  function votes() {
    const n = C().showing(), top = C().results(), total = C().votes();
    return [
      n ? el('div', { class: 'cr-big' }, el('b', null, '#' + n), el('span', { class: 'cr-note' }, ps.t('creator.votes.now'))) : el('p', { class: 'cr-note' }, ps.t('creator.votes.wait')),
      el('p', { class: 'cr-note' }, ps.t('creator.votes.how')),
      top.length ? el('ul', { class: 'cr-list' }, top.slice(0, 3).map((d) => el('li', null,
        el('span', { class: 'cr-n' }, '#' + d.n),
        el('span', null, ps.words.nick(d.by)),
        el('span', { class: 'cr-bar' }, el('i', { style: { width: Math.round((d.votes / total) * 100) + '%' } })),
        el('small', null, String(d.votes))))) : null,
      el('div', { class: 'inline' },
        el('button', { class: 'btn main small', disabled: !top.length, onclick: ranking }, icon('podium'), ps.t('creator.votes.show', { n: total })),
        el('button', { class: 'btn line small', disabled: !total, onclick: () => C().clearVotes() }, ps.t('creator.votes.clear'))),
    ];
  }

  // the winners, big, for the stream
  function ranking() {
    ps.windows.show({
      title: ps.t('creator.ranking.title'), iconName: 'podium', wide: true,
      body: () => {
        const top = C().results().slice(0, 6);
        return [el('div', { class: 'window-body' }, el('div', { class: 'cr-ranking' }, top.map((d, i) => {
          const c = el('canvas', { width: '758', height: '424' });
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#fff';
          ctx.fillRect(0, 0, 758, 424);
          ps.render.draw(ctx, d.data, 0.5);
          return el('div', { class: 'cr-place' + (i === 0 ? ' first' : '') }, c,
            el('div', { class: 'cr-big' }, el('b', null, String(i + 1)), el('span', null, el('b', null, ps.words.nick(d.by)), el('br'), el('small', { class: 'muted' }, ps.t('creator.ranking.votes', { n: d.votes, num: d.n })))));
        })))];
      },
    });
  }

  function update() {
    if (!dock) return;
    const what = C() && C().on() ? part() : null;
    dock.classList.toggle('hidden', !what);
    if (!what) { key = ''; return; }
    const folded = !!s.get('creatorFolded');
    // the banned words in use: what's covered changes with them
    const words = WORDS.map((k) => s.get(k)).concat(ps.words.language());
    const now = JSON.stringify([what, folded, C().state(), C().verifiedCount(), C().phrases(), C().showing(), C().results().map((d) => [d.n, d.votes]),
      what === 'verify' ? [ps.lobby.players().map((u) => u.nick), C().wroteNotIn()] : 0, s.get('verifyWord'), s.get('twitchChannel'), s.get('language'), words]);
    if (now === key) return;
    key = now;
    dock.classList.toggle('folded', folded);
    dock.replaceChildren(head(what), folded ? '' : el('div', { class: 'cr-body' }, ...{ verify, phrases, votes }[what]()));
  }

  ps.on('start', () => {
    dock = el('aside', { class: 'cr-dock hidden', 'aria-label': ps.t('creator.title') });
    ps.ui.frame().append(dock);
    update();
    setInterval(ps.safe('creator', update), 500);
  });
  ps.on('creator', update);
  ps.on('settings', update);

  ps.creatorDock = { update, ranking };
})();
