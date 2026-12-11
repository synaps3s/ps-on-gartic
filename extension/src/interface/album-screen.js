// The albums after the last turn, drawn over Gartic's album page, which stays underneath and in charge.
//   top bar      whose album, pages shown, Start
//   options bar  replay and speed, this drawing, this album
//   left         players in album order, This game
//   desk         the albums before Start, then the page and the strip of pages
//   right        album's settings, then animation or joined drawings when the game has them, your screen
//   bottom       leave, status, previous album / show next page / next album, sound
// Everything comes from Gartic's store (gartic/book.js); drawings are replayed the way Gartic does.

(() => {
  const ps = window.PsOnGartic;
  const s = ps.settings;
  const el = (...a) => ps.ui.el(...a);
  const icon = (n) => ps.ui.icon(n);
  const B = () => ps.book;
  const INTRO_MS = 2600;
  const SPEEDS = [1, 0.5, 0.1];
  // Gartic's animation speeds, as drawings a second (24 / speed)
  const ANIM_SPEEDS = [2, 3, 4, 10, 50];
  const LOOPS = [[1, 'album.loop.loop'], [3, 'album.loop.bounce'], [2, 'album.loop.hold']];

  let root = null;
  const p = {};
  let st = null;          // ps.book.state() of this tick
  let choice = null;      // the host's picks before Start
  let view = null;        // what's looked back at: { slot } or { extra }, null = the newest
  let speed = 1;
  let keep = null;
  let keys = {};
  let lastLive = '';
  let intro = null;       // { until, timer }
  let shown = null;       // what the paper shows now: key and its player
  const words = new Map(); // text -> { status, translated, from }
  const thumbs = new Map(); // page id and what's on it -> small PNG, for this album only
  let thumbsOf = null;      // the album they're of
  let flashTimer = 0;

  const mine = (u) => !!u && !!st && u.id === st.me;
  // this screen may be on stream: names and sentences go through the banned words (ps.words);
  // the streamer's own window shows them as they are
  const rawNick = (u) => (mine(u) ? ps.t('album.you') : (u && u.nick) || '');
  const nick = (u) => ps.words.nick(rawNick(u));
  const whose = (u) => (mine(u) ? ps.t('album.yours') : ps.t('album.whose', { name: ps.words.nick((u && u.nick) || '') }));
  // "your album" reads differently from "esprit's album" in every language: two keys
  const owned = (key, u, more) => ps.t(mine(u) ? key + '.you' : key, { name: ps.words.nick((u && u.nick) || ''), ...more });
  const avatarOf = (u) => el('span', { class: 'lb-avatar', style: u && u.avatar ? { backgroundImage: 'url("' + u.avatar + '")' } : null });
  const userAvatar = (user) => avatarOf(user ? { avatar: location.origin + '/images/avatar/' + user.avatar + '.svg' } : null);

  // a flip note (features/flipnote.js) plays at 0.1 by itself; a speed picked on a page stays with it
  const picked = new Map();
  const flipNotes = new WeakMap();
  const isFlip = (item) => {
    if (!Array.isArray(item.data)) return false;
    if (!flipNotes.has(item.data)) flipNotes.set(item.data, ps.flipnoteMath.isFlipnote(item.data));
    return flipNotes.get(item.data);
  };
  const speedOf = (item) => (!item ? speed : picked.has(keyOf(item)) ? picked.get(keyOf(item)) : isFlip(item) ? 0.1 : speed);

  // drawings replay as in Gartic: ps.render.player
  function player(canvas, item, { width, background, onEnd }) {
    return ps.render.player(canvas, item.data, { width, background, onEnd, speed: () => speedOf(item),
      onFrame: (t) => { if (p.progress) p.progress.style.width = (t * 100) + '%'; } });
  }

  // a page's drawing on its background, drawn when asked for and not kept
  function picture(item, scale = 1) {
    const bg = Array.isArray(item.bg) ? item.bg : st.onBackground && st.background ? st.background : null;
    return ps.render.picture([...(bg || []), ...(item.data || [])], { width: st.width, scale });
  }

  // the strip's pictures: made once per page, let go with the album
  function thumb(item) {
    if (thumbsOf !== st.bookNum) { thumbs.clear(); thumbsOf = st.bookNum; }
    const key = item.id + '-' + hashOf(item);
    if (!thumbs.has(key)) thumbs.set(key, picture(item, 0.2).toDataURL('image/png'));
    return thumbs.get(key);
  }

  // ----- what's on show -----

  // the album's pages by place: slot n is page n + 1, null until it's shown
  function slots() {
    const out = Array(st.total).fill(null);
    const k = st.pages.length;
    st.pages.forEach((item, i) => { out[st.fromStart ? i : st.total - k + i] = item; });
    return out;
  }
  const slotOf = (item) => slots().indexOf(item);

  // the newest thing shown: a page, the animation or the joined drawings
  function live() {
    if (st.gated) {
      if (st.extrasOn) return { extra: st.resultItem ? 'result' : 'animation' };
      const last = st.passedLast;
      return last ? { slot: slotOf(last) } : null;
    }
    const list = (B().store().data.timeline || []).filter((x) => x.type && !x.load);
    const last = list[list.length - 1];
    if (!last) return null;
    if (last.type === B().TYPE.animation) return { extra: 'animation' };
    if (last.type === B().TYPE.result) return { extra: 'result' };
    return { slot: slotOf(last) };
  }
  const nextSlot = () => (st.fromStart ? st.pages.length : st.total - st.pages.length - 1);
  const same = (a, b) => !!a && !!b && a.slot === b.slot && a.extra === b.extra;
  const current = () => view || live();

  // ----- build -----

  function build() {
    keys = {};
    shown = null;
    // it lives in the frame, outside the parts layout.js builds again on a language change
    if (p.back) p.back.remove();
    p.title = el('b');
    p.sub = el('span');
    p.ring = el('div', { class: 'al-ring hidden' });
    p.start = el('button', { class: 'btn main hidden', onclick: start }, icon('play'), ps.t('album.start'));
    p.waitChip = el('span', { class: 'al-chip hidden' }, icon('wait'), ps.t('album.waitingHost'));
    const top = el('div', { class: 'bar' },
      el('div', { class: 'brand' }, el('img', { class: 'logo', src: ps.logo, alt: '' }), ps.name),
      el('div', { class: 'divider' }),
      el('div', { class: 'lb-title' }, p.title, p.sub),
      p.ring,
      ps.themes.button(),
      el('button', { class: 'btn square', title: ps.t('settings.title'), 'aria-label': ps.t('settings.title'), onclick: () => ps.settingsWindow.open() }, icon('settings')),
      p.start, p.waitChip);

    p.pause = el('button', { class: 'btn square', 'aria-label': ps.t('album.pause'), onclick: togglePlay }, icon('play'));
    p.replay = el('button', { class: 'btn square', title: ps.t('album.fromStart'), 'aria-label': ps.t('album.fromStart'), onclick: () => { if (shown && shown.player) { endIntro(); shown.player.restart(); drawOpts(); } } }, icon('replay'));
    p.progress = el('i');
    p.bar = el('span', { class: 'al-progress' }, p.progress);
    p.speed = el('div', { class: 'seg' }, SPEEDS.map((v) => el('button', { 'data-v': String(v), title: ps.t('album.speed.' + v + '.note'), onclick: () => { speed = v; if (shown && shown.item) picked.set(keyOf(shown.item), v); drawOpts(); } }, ps.t('album.speed.' + v))));
    p.savePage = el('button', { class: 'btn line', onclick: () => pagePicture((c) => ps.keep.saveCanvas(c, 'album-page')) }, icon('save'), ps.t('keep.save'));
    p.copyPage = el('button', { class: 'btn line', onclick: () => pagePicture(async (c) => flash((await ps.keep.copyCanvas(c)) ? ps.t('keep.copied') : '')) }, icon('copy'), ps.t('keep.copy'));
    // video, GIF, or Gartic's own file (features/album-movie.js)
    p.gif = el('button', { class: 'btn line', onclick: () => ps.albumMovie.open() }, icon('save'), el('span'));
    p.flash = el('span', { class: 'muted' });
    // other extensions' buttons (Garticverse's) sit on Gartic's own album page: a way there and back
    p.garticPage = el('button', { class: 'btn line hidden', title: ps.t('album.garticPage.note'), onclick: () => { garticPage = true; tick(); } }, icon('album'), ps.t('album.garticPage'));
    p.back = el('button', { class: 'album-back hidden', title: ps.t('album.backToOurs.note'), onclick: () => { garticPage = false; tick(); } }, icon('album'), ps.t('album.backToOurs'));
    const opts = el('div', { class: 'opts lb-opts al-opts' },
      el('span', { class: 'opt-label' }, ps.t('album.replay')), p.pause, p.replay, p.bar,
      el('span', { class: 'opt-label' }, ps.t('album.speed')), p.speed,
      el('div', { class: 'sep' }),
      el('span', { class: 'opt-label' }, ps.t('album.thisDrawing')), p.savePage, p.copyPage,
      el('div', { class: 'sep' }),
      el('span', { class: 'opt-label' }, ps.t('album.thisAlbum')), p.gif, p.garticPage, p.flash);

    p.count = el('span', { class: 'aside' });
    p.players = el('div', { class: 'lb-players' });
    keep = ps.gallery.section((k) => k.kind !== 'album' || ((!k.by || !ps.hidden.has(k.by)) && (!s.get('streamer') || passedSigns.has(k.sign))));
    p.keep = keep.node;
    const left = el('aside', { class: 'lb-left' },
      el('section', null, el('h2', null, ps.t('album.players'), p.count)),
      p.players, p.keep);

    p.desk = el('main', { class: 'lb-desk al-desk' });

    p.options = el('div', { class: 'al-options' });
    const right = el('aside', { class: 'lb-right' }, p.options);

    p.status = el('div', { class: 'lb-status' });
    p.prev = el('button', { class: 'btn line', onclick: () => B().previous() }, icon('prevAlbum'), ps.t('album.previous'));
    p.show = el('button', { class: 'btn line', onclick: () => { if (B().show()) { p.show.disabled = true; } } }, icon('pageNext'), ps.t('album.showNext'));
    p.next = el('button', { class: 'btn line', onclick: goOn }, el('span'));
    const under = el('div', { class: 'paperbar lb-under al-under' },
      el('div', { class: 'al-under-left' }, el('button', { class: 'btn', onclick: () => B().leave() }, icon('back'), ps.t('lobby.leave')), p.status),
      el('div', { class: 'al-nav' }, p.prev, p.show, p.next),
      el('div', { class: 'al-under-right' }, p.sound = ps.ui.soundButton(() => B().sound(), () => B().soundOn())));

    root = el('div', { class: 'album-screen hidden' }, top, opts, left, p.desk, right, under);
    return root;
  }

  function start() {
    const c = choice || { automatic: st.automatic, voice: st.voice, fromStart: st.fromStart };
    B().start({ ...c, voice: c.voice && !st.drawOnly });
  }

  function goOn() {
    if (!st) return;
    if (st.bookNum < st.users.length - 1) B().next();
    else if (st.score) B().scores();
    else B().newGame();
  }

  function flash(text) {
    p.flash.textContent = text || '';
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => { p.flash.textContent = ''; }, 2200);
  }

  function pagePicture(fn) {
    const c = current();
    const item = c && c.slot !== undefined ? slots()[c.slot] : null;
    if (item && item.type === B().TYPE.drawing && item.data) fn(picture(item));
  }

  // ----- top, options bar, bottom -----

  function drawHead() {
    if (st.choosing) {
      p.title.textContent = ps.t('album.settingsTitle');
      p.sub.textContent = ps.t(st.host ? 'album.settingsSub.host' : 'album.settingsSub.guest', { n: st.users.length });
      p.ring.classList.add('hidden');
    } else {
      p.title.textContent = st.author ? whose(st.author) : '';
      const c = live();
      const item = c && c.slot !== undefined ? slots()[c.slot] : null;
      p.sub.textContent = st.ended ? ps.t('album.sub.ended', { n: st.bookNum + 1, of: st.users.length })
        : item ? ps.t(item.type === B().TYPE.drawing ? 'album.sub.drew' : 'album.sub.wrote', { n: st.bookNum + 1, of: st.users.length, name: nick(item.user) })
          : ps.t('album.sub.first', { n: st.bookNum + 1, of: st.users.length });
      const k = st.pages.length, RING = 2 * Math.PI * 12;
      p.ring.replaceChildren(
        ringSvg(k / Math.max(1, st.total), RING),
        el('strong', null, ps.t('album.pagesShown', { n: k, of: st.total })));
      p.ring.title = ps.t('album.pagesShown.note');
      p.ring.classList.remove('hidden');
    }
    p.start.classList.toggle('hidden', !(st.choosing && st.host));
    p.waitChip.classList.toggle('hidden', !(st.choosing && !st.host));
  }

  function ringSvg(part, RING) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 30 30');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = '<circle cx="15" cy="15" r="12" fill="none" stroke="var(--soft)" stroke-width="4"/>'
      + '<circle cx="15" cy="15" r="12" fill="none" stroke="var(--text)" stroke-width="4" transform="rotate(-90 15 15)" stroke-dasharray="' + (part * RING).toFixed(1) + ' ' + RING.toFixed(1) + '"/>';
    return svg;
  }

  function drawOpts() {
    const c = current();
    const item = c && c.slot !== undefined ? slots()[c.slot] : null;
    const drawing = !!(item && item.type === B().TYPE.drawing && item.data && item.active !== false && !item.block);
    const pl = shown && shown.player;
    const running = !!pl && pl.playing() && !intro;
    for (const b of [p.pause, p.replay, p.savePage, p.copyPage]) b.disabled = !drawing;
    // only when it changes: a button made again under the pointer loses the click
    const pause = running ? 'album.pause' : pl && pl.finished() ? 'album.again' : 'album.goOn';
    if (keys.pause !== pause) {
      keys.pause = pause;
      p.pause.replaceChildren(icon(running ? 'pause' : 'play'));
      p.pause.title = ps.t(pause);
    }
    p.bar.classList.toggle('off', !drawing);
    if (!drawing) p.progress.style.width = '0%';
    else if (pl) p.progress.style.width = (pl.progress() * 100) + '%';
    const now = speedOf(shown && shown.item);
    for (const b of p.speed.children) b.classList.toggle('on', +b.dataset.v === now);
    p.gif.lastChild.textContent = ps.t('album.saveAlbum');
    p.gif.title = ps.t('album.saveAlbum.note');
    p.gif.disabled = st.choosing || !st.pages.some((x) => x.data);
  }

  function drawUnder() {
    const h = st.host, running = !st.choosing;
    const last = st.bookNum >= st.users.length - 1;
    const canPrev = h && running && st.ended && st.bookNum > 0;
    const canShow = h && running && !st.ended && !st.automatic && st.coming;
    const canNext = h && running && st.ended;
    p.prev.disabled = !canPrev;
    p.show.disabled = !canShow;
    p.show.className = 'btn ' + (canShow ? 'main' : 'line');
    p.next.disabled = !canNext;
    p.next.className = 'btn ' + (canNext ? 'main' : 'line');
    const next = last ? (st.score ? 'album.scores' : 'album.again.game') : 'album.next';
    if (keys.next !== next) {
      keys.next = next;
      p.next.replaceChildren(icon(last ? (st.score ? 'podium' : 'play') : 'nextAlbum'), ps.t(next));
    }
    const only = h ? '' : ps.t('album.onlyHost');
    for (const b of [p.prev, p.next]) b.title = only;
    p.show.title = !h ? only : st.automatic ? ps.t('album.autoNote') : '';
    p.status.textContent = statusText();
  }

  function statusText() {
    const h = st.host;
    if (st.choosing) return h ? ps.t('album.status.choose') : ps.t('album.status.waitStart');
    if (view) return ps.t('album.status.lookingBack');
    if (st.gated && st.queue.length) return ps.t('album.status.held', { n: st.queue.length });
    if (st.ended) {
      if (st.bookNum >= st.users.length - 1) return h ? ps.t(st.score ? 'album.status.lastScores' : 'album.status.lastAgain') : ps.t('album.status.lastGuest');
      return owned(h ? 'album.status.endHost' : 'album.status.endGuest', st.author);
    }
    if (st.automatic) return ps.t('album.status.auto');
    return h ? ps.t('album.status.manualHost') : ps.t('album.status.manualGuest');
  }

  // ----- players and This game -----

  function drawPlayers() {
    const key = JSON.stringify([st.users, st.viewers, st.bookNum, st.ended, st.pages.length, st.choosing, st.me, hiddenKey()]);
    if (key === keys.players) return;
    keys.players = key;
    p.count.textContent = ps.t('album.count', { n: st.users.length });
    const rows = st.users.map((u, i) => {
      let status;
      if (st.choosing) status = ps.t('album.player.order', { n: i + 1 });
      else if (i < st.bookNum) status = ps.t('album.player.seen');
      else if (i === st.bookNum) status = st.ended ? ps.t('album.player.nowDone') : ps.t('album.player.now', { n: st.pages.length, of: st.total });
      else if (i === st.bookNum + 1) status = ps.t('album.player.next');
      else status = ps.t('album.player.later');
      return el('div', { class: 'lb-player' + (!st.choosing && i === st.bookNum ? ' now' : '') + (u.blocked ? ' blocked' : '') },
        avatarOf(u),
        el('span', { class: 'al-who' }, el('b', null, ps.words.nick(u.nick)), el('small', null, status)),
        u.away ? el('span', { class: 'lb-tag', title: ps.t('album.away.note') }, ps.t('album.away')) : null,
        u.blocked ? el('span', { class: 'lb-tag blocked', title: ps.t('player.blocked.note') }, ps.t('player.blocked')) : null,
        u.id === st.me ? el('span', { class: 'lb-tag' }, ps.t('lobby.you')) : null,
        u.host ? el('span', { class: 'lb-crown', title: ps.t('lobby.host') }, icon('crown')) : null,
        u.id !== st.me ? ps.ui.hideButton(u.nick) : null);
    });
    const late = st.viewers.length ? [
      el('div', { class: 'al-sub' }, el('b', null, ps.t('album.late')), el('small', null, ps.t('album.late.note'))),
      ...st.viewers.map((u) => el('div', { class: 'lb-player late' }, avatarOf(u), el('span', { class: 'al-who' }, el('b', null, ps.words.nick(u.nick)), el('small', null, ps.t('album.late.watching'))))),
    ] : [];
    p.players.replaceChildren(...rows, ...late);
  }

  // ----- right: album's settings, extras, your screen -----

  function seg(options, value, can, pick) {
    return el('div', { class: 'seg' + (can ? '' : value === null ? ' unset' : ' locked') },
      options.map(([v, label]) => el('button', { class: value !== null && String(v) === String(value) ? 'on' : '', disabled: !can, onclick: () => pick(v) }, label)));
  }
  function sw(on, can, label, flip) {
    return el('button', { class: 'switch' + (on ? ' on' : ''), role: 'switch', 'aria-checked': String(!!on), 'aria-label': label, disabled: !can, onclick: flip }, el('i'));
  }
  const row = (name, hint, control) => el('div', { class: 'al-row' }, el('span', { class: 'name' }, name), el('span', { class: 'hint' }, hint), el('div', { class: 'control' }, control));
  const inline = (name, hint, control) => el('div', { class: 'al-row al-inline' }, el('span', { class: 'name' }, name), el('div', { class: 'control' }, control), el('span', { class: 'hint' }, hint));

  function drawOptions() {
    const c = current();
    const item = c && c.slot !== undefined ? slots()[c.slot] : null;
    const key = JSON.stringify([st.choosing, st.host, choice, st.automatic, st.voice, st.fromStart, st.drawOnly, st.animate, st.joined, st.animation, st.resultType,
      !!st.animationItem, !!st.resultItem, item && item.id, item && item.frames, s.get('introReplay'), s.get('translate'), s.get('streamer')]);
    if (key === keys.options) return;
    keys.options = key;
    const edit = st.choosing && st.host, unset = st.choosing && !st.host;
    if (edit && !choice) choice = { automatic: st.automatic, voice: st.voice, fromStart: st.fromStart };
    const v = edit ? choice : unset ? null : st;
    const set = (k, val) => { choice = { ...choice, [k]: val }; update(); };
    const parts = [
      el('section', { class: 'al-set' },
        el('h2', null, ps.t('album.settings'), el('span', { class: 'aside' }, ps.t(edit ? 'album.youChoose' : unset ? 'album.notYet' : 'album.inUse'))),
        el('p', { class: 'al-set-note' }, ps.t(edit ? 'album.settings.host' : unset ? 'album.settings.guest' : 'album.settings.inUse')),
        row(ps.t('album.display'), ps.t('album.display.note'),
          seg([[1, ps.t('album.auto')], [0, ps.t('album.manual')]], v ? (v.automatic ? 1 : 0) : null, edit, (x) => set('automatic', !!x))),
        st.drawOnly ? null : inline(ps.t('album.voice'), ps.t('album.voice.note'), sw(!!(v && v.voice), edit, ps.t('album.voice'), () => set('voice', !choice.voice))),
        row(ps.t('album.from'), ps.t('album.from.note'),
          seg([[1, ps.t('album.from.start')], [0, ps.t('album.from.end')]], v ? (v.fromStart ? 1 : 0) : null, edit, (x) => set('fromStart', !!x)))),
    ];
    if (st.animate) {
      const can = st.host && !st.choosing && !!st.animationItem;
      const canFrames = st.host && !!item && item.type === B().TYPE.drawing;
      parts.push(el('section', { class: 'al-set' },
        el('h2', null, ps.t('album.animation'), el('span', { class: 'aside' }, ps.t(st.host ? 'album.youChoose' : 'album.hostChooses'))),
        el('p', { class: 'al-set-note' }, ps.t('album.animation.note')),
        row(ps.t('album.animSpeed'), ps.t('album.animSpeed.note'),
          seg(ANIM_SPEEDS.map((x) => [x, String(Math.round((24 / x) * 10) / 10)]), st.animation.speed, can, (x) => B().animation({ speed: x }))),
        row(ps.t('album.loop'), ps.t('album.loop.note'),
          seg(LOOPS.map(([x, k]) => [x, ps.t(k)]), st.animation.loop, can, (x) => B().animation({ loop: x }))),
        row(ps.t('album.frames'), ps.t('album.frames.note'),
          seg([[0, ps.t('album.frames.skip')], [1, '1'], [2, '2'], [3, '3']], item && item.type === B().TYPE.drawing ? (item.frames != null ? item.frames : 1) : null, canFrames, (x) => B().frames(item.id, x)))));
    }
    if (st.joined) {
      parts.push(el('section', { class: 'al-set' },
        el('h2', null, ps.t('album.joined'), el('span', { class: 'aside' }, ps.t(st.host ? 'album.youChoose' : 'album.hostChooses'))),
        el('p', { class: 'al-set-note' }, ps.t('album.joined.note')),
        row(ps.t('album.joined.size'), ps.t('album.joined.size.note'),
          seg([[1, ps.t('album.joined.half')], [2, ps.t('album.joined.full')]], st.resultType, st.host && !!st.resultItem, (x) => B().result(x)))));
    }
    parts.push(el('section', { class: 'al-set' },
      el('h2', null, ps.t('album.yourScreen'), el('span', { class: 'aside' }, ps.t('album.onlyYou'))),
      inline(ps.t('album.intro'), ps.t('album.intro.note'), sw(s.get('introReplay'), true, ps.t('album.intro'), () => s.set('introReplay', !s.get('introReplay')))),
      inline(ps.t('album.translate'), ps.t('album.translate.note'), sw(s.get('translate'), true, ps.t('album.translate'), () => s.set('translate', !s.get('translate')))),
      inline(ps.t('album.streamer'), ps.t('album.streamer.note'), sw(s.get('streamer'), true, ps.t('album.streamer'), () => s.set('streamer', !s.get('streamer'))))));
    p.options.replaceChildren(...parts.filter(Boolean));
  }

  // ----- desk -----

  function drawDesk() {
    if (st.choosing) { drawShelf(); return; }
    if (!p.desk.querySelector('.al-stage')) {
      keys.shelf = '';
      p.caption = el('div', { class: 'al-caption' });
      p.stage = el('div', { class: 'al-stage' });
      p.strip = el('div', { class: 'al-strip' });
      p.desk.replaceChildren(p.caption, p.stage, p.strip);
    }
    const lv = live();
    const liveKey = st.bookNum + '|' + JSON.stringify(lv);
    const arrived = liveKey !== lastLive;
    if (arrived) { lastLive = liveKey; view = null; }
    drawCaption();
    drawStrip();
    drawPaper(arrived);
  }

  // before Start: one tile per album, in the order Gartic will show them
  function drawShelf() {
    const fromStart = choice ? choice.fromStart : st.fromStart;
    const key = JSON.stringify([st.users, st.total, fromStart, st.host, choice && choice.automatic]);
    if (key === keys.shelf) return;
    keys.shelf = key;
    stopShown();
    const nums = Array.from({ length: st.total }, (_, i) => i + 1);
    const pages = st.host && !fromStart ? nums.reverse() : nums;
    const lead = st.host
      ? ps.t('album.shelf.host') + ' ' + ps.t((choice ? choice.automatic : st.automatic) ? 'album.shelf.auto' : 'album.shelf.manual') + ' ' + ps.t(fromStart ? 'album.shelf.fromStart' : 'album.shelf.fromEnd')
      : ps.t('album.shelf.guest');
    p.desk.replaceChildren(
      el('div', { class: 'al-desk-head' }, el('h1', null, ps.t('album.shelf.title')), el('p', null, lead)),
      el('div', { class: 'al-albums' }, st.users.map((u, i) => el('div', { class: 'al-album' },
        avatarOf(u),
        el('b', null, whose(u)),
        el('span', null, ps.t('album.shelf.order', { n: i + 1, of: st.users.length, pages: st.total })),
        el('div', { class: 'al-pages' }, pages.map((n) => el('i', null, String(n))))))));
  }

  function drawCaption() {
    const c = current();
    const sl = slots();
    const key = JSON.stringify([c, sl.map((x) => (x ? x.id + ':' + (x.data ? 1 : 0) : 0)), st.ended, !!view, s.get('translate'), st.voice, st.bookNum, words.size, st.gated && st.queue.length, privateWindow.isOpen(), hiddenKey(), skipped.size]);
    if (key === keys.caption) return;
    keys.caption = key;
    if (!c && st.gated) {
      p.caption.replaceChildren(el('div', { class: 'al-cap-text' }, el('b', null, owned('album.stream.started', st.author)), el('small', null, ps.t('album.stream.started.note'))), ...streamButtons());
      return;
    }
    if (!c) { p.caption.replaceChildren(el('div', { class: 'al-cap-text' }, el('b', null, ps.t('album.firstComing')))); return; }
    let who, line, page = '';
    if (c.extra) {
      who = ps.t(c.extra === 'animation' ? 'album.extra.animation' : 'album.extra.joined');
      line = ps.t(c.extra === 'animation' ? 'album.extra.animation.note' : 'album.extra.joined.note');
    } else {
      const item = sl[c.slot];
      const drawing = item.type === B().TYPE.drawing;
      who = ps.t(drawing ? 'album.cap.drew' : 'album.cap.wrote', { name: nick(item.user) });
      page = ps.t('album.cap.page', { n: c.slot + 1, of: st.total });
      if (drawing) {
        const before = sl[c.slot - 1];
        line = before && typeof before.data === 'string' ? (unseen(before) ? ps.t('album.cap.hadHidden') : ps.t('album.cap.had', { text: said(before.data) }))
          : c.slot === 0 ? ps.t('album.cap.firstDrawing') : ps.t('album.cap.hadLater');
      } else line = c.slot === 0 ? ps.t('album.cap.first') : ps.t('album.cap.describes', { n: c.slot });
    }
    const item = c.slot !== undefined ? sl[c.slot] : null;
    const voice = item && item.type === B().TYPE.text && st.voice ? el('span', { class: 'al-badge quiet' }, icon('sound'), ps.t('album.readOut')) : null;
    const badge = view ? el('span', { class: 'al-badge quiet' }, ps.t('album.badge.back'))
      : st.gated && st.queue.length ? null
        : st.gated ? el('span', { class: 'al-badge quiet' }, ps.t('album.badge.onStream'))
          : st.ended ? el('span', { class: 'al-badge' }, owned('album.badge.end', st.author))
            : el('span', { class: 'al-badge' }, ps.t('album.badge.newest'));
    p.caption.replaceChildren(...[
      item ? userAvatar(item.user) : el('span', { class: 'lb-avatar al-gartic' }, icon('album')),
      el('div', { class: 'al-cap-text' }, el('b', null, who), page ? el('span', { class: 'pg' }, page) : null, el('small', null, line)),
      voice, badge, ...(st.gated && !view ? streamButtons() : [])].filter(Boolean));
  }

  // your own window (outside what's captured) and the button that puts the next page on stream
  function streamButtons() {
    const n = st.queue.length;
    return [
      el('button', { class: 'btn line', title: ps.t('album.stream.window.note'), onclick: () => privateWindow.toggle() }, icon(privateWindow.isOpen() ? 'eyeOff' : 'eye'), ps.t(privateWindow.isOpen() ? 'album.stream.window.close' : 'album.stream.window')),
      n ? el('button', { class: 'btn main al-pass', title: ps.t('album.stream.pass.note'), onclick: () => pass(false) }, icon('pageNext'), ps.t(st.passedLast ? 'album.stream.pass' : 'album.stream.passFirst'), el('span', { class: 'al-count' }, String(n))) : null,
    ].filter(Boolean);
  }

  function drawStrip() {
    const sl = slots(), c = current(), lv = live(), next = nextSlot();
    const key = JSON.stringify([sl.map((x) => (x ? x.id + ':' + (x.data ? 1 : 0) + (x.active === false ? 'e' : '') : 0)), c, lv, st.ended, st.coming, st.automatic, st.host, !!st.animationItem, !!st.resultItem, words.size, st.gated ? [...st.held] : 0, skipped.size, hiddenKey()]);
    if (key === keys.strip) return;
    keys.strip = key;
    const tiles = sl.map((item, i) => {
      const head = el('span', { class: 't-head' }, String(i + 1) + ' ', item ? nick(item.user) : '', lv && lv.slot === i ? el('em', null, ps.t('album.new')) : null);
      if (!item && st.gated && st.held.has(i)) return el('div', { class: 'al-tile held' }, head, el('span', { class: 't-wait' }, ps.t('album.stream.waiting')));
      if (!item) {
        const wait = i !== next ? ps.t('album.tile.later') : st.automatic ? ps.t('album.tile.auto') : st.host ? ps.t('album.tile.press') : ps.t('album.tile.host');
        return el('div', { class: 'al-tile later' }, head, el('span', { class: 't-wait' }, wait));
      }
      const pic = skipped.has(keyOf(item)) ? el('span', { class: 't-pic text' }, ps.t('album.stream.skippedShort'))
        : veiled(item) ? el('span', { class: 't-pic text' }, ps.t('album.hidden.short'))
        : item.type === B().TYPE.drawing && item.data
        ? el('span', { class: 't-pic' }, el('img', { src: thumb(item), alt: '' }))
        : el('span', { class: 't-pic text' }, typeof item.data === 'string' ? said(item.data) : item.active === false ? ps.t('album.empty') : '');
      return el('button', { class: 'al-tile' + (c && c.slot === i ? ' on' : ''), title: ps.t('album.tile.look', { n: i + 1 }), onclick: () => look({ slot: i }) }, head, pic);
    });
    const extras = [];
    if (st.animationItem) extras.push(el('button', { class: 'al-tile extra' + (c && c.extra === 'animation' ? ' on' : ''), onclick: () => look({ extra: 'animation' }) }, el('span', { class: 't-head' }, ps.t('album.extra.animation')), el('span', { class: 't-wait' }, icon('play'))));
    if (st.resultItem) extras.push(el('button', { class: 'al-tile extra' + (c && c.extra === 'result' ? ' on' : ''), onclick: () => look({ extra: 'result' }) }, el('span', { class: 't-head' }, ps.t('album.extra.joined')), el('span', { class: 't-wait' }, icon('album'))));
    const end = el('div', { class: 'al-tile end' + (st.ended ? ' reached' : ' later') }, el('span', { class: 't-head' }, ps.t('album.end')), el('span', { class: 't-wait' }, ps.t(st.ended ? 'album.end.done' : 'album.end.after')));
    p.strip.replaceChildren(...tiles, ...extras, end);
  }

  function look(where) {
    view = same(where, live()) ? null : where;
    update();
  }

  // ----- the paper -----

  function stopShown() {
    if (!shown) return;
    if (shown.player) shown.player.stop();
    if (shown.anim) clearTimeout(shown.anim);
    endIntro(true);
    shown = null;
  }

  function endIntro(quiet) {
    if (!intro) return;
    clearTimeout(intro.timer);
    if (intro.card) intro.card.remove();
    intro = null;
    if (!quiet && shown && shown.player) shown.player.play();
  }

  function paperBox(width) {
    const box = p.stage.getBoundingClientRect();
    const w = Math.max(100, Math.min(box.width, (box.height * width) / 848));
    return { w, h: (w * 848) / width };
  }

  function drawPaper(arrived) {
    const c = current();
    const sl = slots();
    const item = c && c.slot !== undefined ? sl[c.slot] : null;
    const key = st.bookNum + '|' + JSON.stringify(c) + '|' + (item ? item.id + ':' + (item.data ? 1 : 0) + (veiled(item) ? 'v' : '') : '') + '|' + (c && c.extra ? JSON.stringify([st.animation, st.resultType]) : '');
    const box = p.stage.getBoundingClientRect();
    const size = Math.round(box.width) + 'x' + Math.round(box.height);
    if (shown && shown.key === key && shown.size === size) {
      // a skipped or blocked page keeps its note
      if (item && item.type === B().TYPE.text && item.active !== false && !item.block && !unseen(item)) drawText(shown.paper, item);
      return;
    }
    const resized = shown && shown.key === key;
    const progress = resized && shown.player ? shown.player.progress() : 0;
    stopShown();
    shown = { key, size };
    if (!c && st.gated) {
      const { w, h } = paperBox(st.width);
      p.stage.replaceChildren(el('div', { class: 'al-paper text msg', style: { width: w + 'px', height: h + 'px' } }, el('div', { class: 'said quiet' }, ps.t('album.stream.waiting')), el('div', { class: 'orig' }, ps.t('album.stream.waiting.note'))));
      return;
    }
    if (!c) { p.stage.replaceChildren(el('div', { class: 'al-paper text msg' }, el('div', { class: 'said quiet' }, ps.t('album.firstComing')))); return; }
    if (c.extra === 'animation') { showAnimation(); return; }
    if (c.extra === 'result') { showJoined(); return; }
    const { w, h } = paperBox(st.width);
    const paper = el('div', { class: 'al-paper', style: { width: w + 'px', height: h + 'px' } });
    shown.paper = paper;
    p.stage.replaceChildren(paper);
    if (!item) return;
    if (skipped.has(keyOf(item))) {
      paper.classList.add('text');
      paper.append(el('div', { class: 'said quiet' }, skippedHidden.has(keyOf(item)) ? ps.t('album.stream.skippedHidden', { name: nick(item.user) })
        : ps.t(skippedWords.has(keyOf(item)) ? 'album.stream.skippedWord' : 'album.stream.skipped')));
      return;
    }
    if (veiled(item)) {
      paper.classList.add('text');
      paper.append(el('div', { class: 'said quiet' }, ps.t('album.hidden.page', { name: nick(item.user) })),
        el('button', { class: 'btn line', title: ps.t('album.hidden.show.note'), onclick: (e) => { e.stopPropagation(); revealed.add(keyOf(item)); store(); keys = {}; update(); } }, icon('eye'), ps.t('album.hidden.show')));
      return;
    }
    if (item.active === false || item.block) {
      paper.classList.add('text');
      paper.append(el('div', { class: 'said quiet' }, ps.t(item.block ? 'album.blocked' : 'album.empty')));
      return;
    }
    if (item.type === B().TYPE.text) { paper.classList.add('text'); drawText(paper, item); return; }
    if (!item.data) { paper.classList.add('text', 'msg'); paper.append(el('div', { class: 'said quiet' }, ps.t('album.loading'))); return; }
    const dpr = window.devicePixelRatio || 1;
    const canvas = el('canvas', { class: 'al-art' });
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    paper.append(canvas);
    paper.classList.add('draw');
    paper.title = ps.t('album.paper.note');
    paper.onclick = togglePlay;
    const bg = Array.isArray(item.bg) ? item.bg : st.onBackground && st.background ? st.background : null;
    shown.item = item;
    shown.player = player(canvas, item, { width: st.width, background: bg, onEnd: drawOpts });
    if (resized) { shown.player.end(); if (progress < 1) shown.player.play(); return; }
    // a new drawing on show: who had to draw what, then the replay; looking back: straight away
    const before = sl[c.slot - 1];
    if (arrived && !view && s.get('introReplay') && before && typeof before.data === 'string' && !unseen(before)) {
      const card = el('div', { class: 'al-intro' },
        el('small', null, ps.t(item.user && item.user.id === st.me ? 'album.intro.you' : 'album.intro.had', { name: nick(item.user) })),
        el('b', null, said(before.data)),
        ps.settings.get('translate') && words.get(before.data) && words.get(before.data).status === 'done' ? el('span', null, ps.t('intro.original', { text: before.data })) : null);
      paper.append(card);
      intro = { card, timer: setTimeout(() => endIntro(), INTRO_MS) };
    } else if (arrived || view) shown.player.play();
    else shown.player.end();
    drawOpts();
  }

  function textOf(t) {
    if (!s.get('translate')) return t;
    const w = words.get(t);
    if (!w) {
      words.set(t, { status: 'working' });
      ps.translate.text(t).then((r) => { words.set(t, r); keys.caption = keys.strip = ''; if (shown) shown.textKey = ''; update(); }, () => {});
      return t;
    }
    return w.status === 'done' ? w.translated : t;
  }

  // on stream: translated or not, with the banned words covered
  const said = (t) => ps.words.cover(textOf(t), t).text;

  // a hidden player's page (features/hidden.js), till it's shown anyway: covered
  const hiddenUser = (u) => !!u && !mine(u) && ps.hidden.has(u.nick);
  const veiled = (item) => !!item && hiddenUser(item.user) && !revealed.has(keyOf(item));
  // not to be read on stream: skipped, or veiled
  const unseen = (item) => !!item && (skipped.has(keyOf(item)) || veiled(item));
  const hiddenKey = () => JSON.stringify([ps.hidden.list().map((x) => x.name), revealed.size]);

  function drawText(paper, item) {
    const t = typeof item.data === 'string' ? item.data : '';
    const translated = textOf(t) !== t;
    const shownText = said(t);
    const w = words.get(t);
    const key = shownText + '|' + (w && w.status);
    if (shown.textKey === key) return;
    shown.textKey = key;
    const lang = w && w.status === 'done' && w.from ? languageName(w.from) : '';
    paper.replaceChildren(...[
      el('div', { class: 'said' }, shownText),
      translated ? el('div', { class: 'orig' }, lang ? el('b', null, lang) : null, ps.words.cover(t).text) : null].filter(Boolean));
  }

  function languageName(code) {
    try { return new Intl.DisplayNames([ps.i18n.current()], { type: 'language' }).of(code); } catch (_) { return code; }
  }

  // Gartic's animation: every drawing for its frames, 24 / speed drawings a second
  function showAnimation() {
    const { w, h } = paperBox(st.width);
    const paper = el('div', { class: 'al-paper draw', style: { width: w + 'px', height: h + 'px' } });
    const canvas = el('canvas', { class: 'al-art' });
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    paper.append(canvas);
    p.stage.replaceChildren(paper);
    const drawings = st.pages.filter((x) => x.type === B().TYPE.drawing && x.data && x.active !== false && !x.block).slice(st.onBackground ? 1 : 0);
    const frames = drawings.flatMap((x) => Array(x.frames != null ? x.frames : 1).fill(x));
    if (!frames.length) return;
    const ctx = canvas.getContext('2d');
    const ms = (st.animation.speed * 1000) / 24;
    // each drawing once, at the paper's size, for as long as the animation is on
    const made = new Map();
    const scale = Math.min(1, canvas.width / st.width);
    const frame = (x) => { if (!made.has(x)) made.set(x, picture(x, scale)); return made.get(x); };
    let i = 0, dir = 1;
    const step = () => {
      const x = frames[i];
      ctx.drawImage(frame(x), 0, 0, canvas.width, canvas.height);
      let wait = ms;
      if (st.animation.loop === 2 && i === frames.length - 1) wait *= 5;
      if (st.animation.loop === 3 && frames.length > 1) { if (i + dir >= frames.length || i + dir < 0) dir = -dir; i += dir; } else i = (i + 1) % frames.length;
      shown.anim = setTimeout(step, wait);
    };
    step();
  }

  // joined drawings: one under the other, 64 px over the one above (pages/book, PNG export)
  function showJoined() {
    const drawings = st.pages.filter((x) => x.type === B().TYPE.drawing && x.data && x.active !== false && !x.block).slice(st.onBackground ? 1 : 0);
    const step = 848 - 64;
    const tall = document.createElement('canvas');
    tall.width = st.width;
    tall.height = Math.max(848, 64 + drawings.length * step);
    const ctx = tall.getContext('2d');
    drawings.forEach((x, i) => ctx.drawImage(picture(x), 0, i * step));
    const box = p.stage.getBoundingClientRect();
    const half = st.resultType === 1;
    const w = Math.min(box.width, st.width * (box.height / 848) * (half ? 0.5 : 1));
    p.stage.replaceChildren(el('div', { class: 'al-joined' }, el('img', { src: tall.toDataURL('image/png'), alt: '', style: { width: w + 'px' } })));
  }

  function togglePlay() {
    if (intro) { endIntro(); drawOpts(); return; }
    if (shown && shown.player) { shown.player.toggle(); drawOpts(); }
  }

  // ----- streamer mode: pages wait in a queue until put on stream (this screen) -----
  // A page's key is its album, its place and what's on it: every album starts with nothing on
  // stream, its first page included, and a page of another game never counts as shown. What's
  // been put on stream lasts the game (every album, a reload of the tab) and goes at the next one.

  const STORE = 'ps-on-gartic:stream';
  const passed = new Set(), skipped = new Set(), skippedWords = new Set(), skippedHidden = new Set();
  const passedSigns = new Set(); // kept drawings (This game) that may show
  const revealed = new Set();    // pages of hidden players shown anyway, one by one
  const sets = { passed, skipped, skippedWords, skippedHidden, passedSigns, revealed };

  function restore() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORE) || '{}');
      for (const [name, set] of Object.entries(sets)) for (const x of Array.isArray(saved[name]) ? saved[name] : []) set.add(String(x));
    } catch (_) {}
  }
  function store() {
    try { sessionStorage.setItem(STORE, JSON.stringify(Object.fromEntries(Object.entries(sets).map(([name, set]) => [name, [...set]])))); } catch (_) {}
  }
  restore();

  // what's on a page, as a short hash (Gartic puts a new object in the timeline for every change)
  const hashes = new WeakMap();
  function hashOf(item) {
    if (!hashes.has(item)) {
      const d = item.data;
      const text = typeof d === 'string' ? 't' + d : ps.render.isDrawing(d) ? 'd' + ps.keep.signOf(d) : '';
      let h = 0x811c9dc5;
      for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); }
      hashes.set(item, (h >>> 0).toString(36));
    }
    return hashes.get(item);
  }
  const keyIn = (bookNum, item) => bookNum + '-' + item.id + '-' + hashOf(item);
  const keyOf = (item) => keyIn(st.bookNum, item);

  ps.on('game', () => { for (const set of Object.values(sets)) set.clear(); store(); thumbs.clear(); picked.clear(); });

  // what Gartic has shown, in arrival order: the queue is the part not passed yet
  function gate(raw) {
    const k = (item) => keyIn(raw.bookNum, item);
    const arrived = (B().store().data.timeline || []).filter((x) => (x.type === B().TYPE.drawing || x.type === B().TYPE.text) && !x.load);
    // a sentence with a banned word, or a page of a hidden player, at the head of the queue goes
    // by itself, skipped
    const had = passed.size;
    for (const x of arrived) {
      if (passed.has(k(x))) continue;
      const word = s.get('wordsAlbumSkip') && typeof x.data === 'string' && !!ps.words.find(x.data);
      if (!word && !hiddenUser(x.user)) break;
      passed.add(k(x));
      skipped.add(k(x));
      (word ? skippedWords : skippedHidden).add(k(x));
    }
    if (passed.size !== had) store();
    const queue = arrived.filter((x) => !passed.has(k(x)));
    const onStream = arrived.filter((x) => passed.has(k(x)));
    const pages = raw.pages.filter((x) => passed.has(k(x)));
    const n = pages.length;
    const held = new Set(queue.map((_, i) => (raw.fromStart ? n + i : raw.total - n - 1 - i)));
    const extrasOn = !queue.length && raw.ended && !!(raw.animationItem || raw.resultItem);
    return { ...raw, gated: true, pages, queue, held, passedLast: onStream[onStream.length - 1] || null, extrasOn,
      ended: raw.ended && !queue.length, animationItem: extrasOn ? raw.animationItem : null, resultItem: extrasOn ? raw.resultItem : null };
  }

  // your own window (interface/only-you.js): the next page waiting, to show or skip
  const privateWindow = (() => {
    const source = {
      key: () => {
        const q = st && st.gated ? st.queue : [];
        const item = q[0];
        return JSON.stringify([q.length, item && keyOf(item), item && (item.data ? 1 : 0), s.get('translate'), words.size, ps.i18n.current()]);
      },
      nodes: (n, d) => {
        const q = st.gated ? st.queue : [];
        const item = q[0];
        const head = n('header', null, ps.t('album.stream.onlyYou'), n('span', null, q.length ? ps.t('album.stream.count', { n: q.length }) : ps.t('album.stream.none')));
        if (!item) return [head, n('div', 'empty', ps.t('album.stream.empty'))];
        const slot = [...st.held][0];
        const drawing = item.type === B().TYPE.drawing;
        let pic;
        if (drawing && Array.isArray(item.data)) {
          const img = d.createElement('img');
          img.src = picture(item, 0.5).toDataURL('image/png');
          pic = n('div', 'pic', img);
        } else pic = n('div', 'pic', item.active === false ? ps.t('album.empty') : typeof item.data === 'string' ? textOf(item.data) : '');
        const skip = n('button', null, ps.t('album.stream.skip'));
        const show = n('button', 'main', ps.t('album.stream.show'));
        skip.onclick = () => pass(true);
        show.onclick = () => pass(false);
        // all of theirs, this one and the next ones (features/hidden.js)
        let hideAll = null;
        if (item.user && !mine(item.user)) {
          hideAll = n('button', 'quiet', ps.t('album.stream.hidePlayer', { name: rawNick(item.user) }));
          hideAll.onclick = () => ps.hidden.add(item.user.nick);
        }
        return [head, n('main', null,
          n('div', 'what', ps.t(drawing ? 'album.stream.next.drew' : 'album.stream.next.wrote', { n: slot + 1, name: rawNick(item.user) })),
          pic, n('div', 'row', skip, show), hideAll)];
      },
    };
    const W = () => ps.onlyYou;
    return {
      toggle: () => W().toggle(),
      close: () => W().close(),
      isOpen: () => W().isOpen(),
      // only while the album is on screen, in streamer mode
      draw: () => { if (st && st.gated && root && !root.classList.contains('hidden')) W().use(source); else W().drop(source); },
    };
  })();

  function pass(skip) {
    if (!st || !st.gated || !st.queue.length) return;
    const item = st.queue[0];
    passed.add(keyOf(item));
    if (skip) skipped.add(keyOf(item));
    else if (item.type === B().TYPE.drawing && Array.isArray(item.data) && item.data.length) passedSigns.add(ps.keep.signOf(item.data));
    store();
    view = null;
    update();
    privateWindow.draw();
  }

  // ----- update -----

  function update() {
    if (p.sound) p.sound.sync();
    if (!root || root.classList.contains('hidden')) return;
    st = B().state();
    if (!st) return;
    if (s.get('streamer') && !st.choosing) st = gate(st);
    if (!st.choosing) choice = null;
    drawHead();
    drawPlayers();
    keep.draw();
    drawDesk();
    drawOptions();
    drawOpts();
    drawUnder();
    privateWindow.draw();
  }

  let garticPage = false;
  const on = () => !!(ps.studio('studioAlbum') && B().here() && B().state());
  const guestButtons = () => !!document.querySelector('[data-gp-bulk-row]');

  function tick() {
    if (!root) return;
    if (!p.back.isConnected) ps.ui.frame().append(p.back);
    if (garticPage && !B().here()) garticPage = false;
    p.back.classList.toggle('hidden', !(garticPage && on()));
    p.garticPage.classList.toggle('hidden', !guestButtons());
    const there = on() && !garticPage;
    document.documentElement.classList.toggle('ps-album', there);
    const visible = there && !ps.popups.foreign();
    const was = !root.classList.contains('hidden');
    root.classList.toggle('hidden', !visible);
    if (was !== visible) ps.gallery.update();
    if (!visible) { if (was) { stopShown(); privateWindow.draw(); } return; }
    update();
  }

  ps.on('album-page', () => setTimeout(tick, 0));
  ps.on('kept', () => { if (on() && keep) keep.draw(true); });
  ps.on('hidden', () => { keys = {}; if (keep) keep.draw(true); tick(); });
  // opened or closed: the button that says so
  ps.on('only-you', () => { keys.caption = ''; tick(); });
  ps.on('settings', (k) => {
    if (k === 'streamer' && !s.get('streamer')) privateWindow.close();
    if (['studioAlbum', 'introReplay', 'translate', 'theme', 'streamer', '*'].includes(k) || k.startsWith('words')) { keys = {}; if (shown) shown.textKey = ''; tick(); }
  });
  // Space puts the next page on stream
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'Space' || !st || !st.gated || !st.queue.length || !root || root.classList.contains('hidden') || ps.elsewhere(e)) return;
    const t = e.composedPath ? e.composedPath()[0] : e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(t.tagName))) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    pass(false);
  }, true);
  ps.on('screen', (screen) => { if (screen !== 'book') { choice = null; view = null; lastLive = ''; thumbs.clear(); stopShown(); } });

  ps.albumScreen = { build, tick, update, pass, on: () => on() && !!root && !root.classList.contains('hidden') };
})();
