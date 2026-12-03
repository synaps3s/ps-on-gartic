// The first sentence, describing a drawing and the scores, drawn over Gartic's start, write and
// rank pages, which stay underneath and in charge (gartic/turn.js).
//   top bar      what to do, time left, players ready, Ready / Edit (scores: waiting for the host)
//   options bar  sentence: length, the suggestion, clear; describe: replay, this drawing, length;
//                scores: this round or all rounds, copy for chat
//   left         players and where they are, This game
//   desk         the sentence on the paper / the drawing and the answer / the podium
//   right        this turn, how the game goes, your mode / how points work, what comes next
//   bottom       status; scores: leave, finish and next round, sound

(() => {
  const ps = window.PsOnGartic;
  const s = ps.settings;
  const el = (...a) => ps.ui.el(...a);
  const icon = (n) => ps.ui.icon(n);
  const T = () => ps.turnPage;
  const SPEEDS = [1, 0.5, 0.1];
  const MAX = 60;

  let root = null;
  const p = {};
  let st = null;
  let keys = {};
  let keep = null;
  let shown = null;       // describe: { key, player }
  let speed = 1;
  let view = 'round';     // scores: 'round' or 'total'
  let flashTimer = 0;
  let still = false;      // after a resize: the drawing as it was left, no replay

  const nickOf = (u) => (u && st && u.id === st.me ? ps.t('album.you') : ps.words.nick((u && u.nick) || ''));
  const avatarOf = (u) => el('span', { class: 'lb-avatar', style: u && u.avatar ? { backgroundImage: 'url("' + u.avatar + '")' } : null });
  const turnText = () => ps.t('turns.turnOf', { n: st.turn + 1, of: st.total });

  // what each turn of the game asks for, by Gartic's task flow (configs.first); null when unsure
  function flow() {
    const n = st.total, last = n - 1;
    const pick = {
      1: (i) => (i === 0 ? 'sentence' : i % 2 ? 'draw' : 'describe'),
      2: (i) => (i === 0 ? 'drawFree' : i % 2 ? 'describe' : 'draw'),
      3: (i) => (i === 0 ? 'drawFree' : 'draw'),
      4: (i) => (i === 0 ? 'sentence' : i === last ? 'describe' : 'draw'),
      5: (i) => (i === 0 ? 'sentence' : 'draw'),
      6: (i) => (i === last ? 'describe' : i === 0 ? 'drawFree' : 'draw'),
      12: (i) => (i === 0 ? 'storyStart' : 'story'),
    }[st.first];
    return pick && n ? Array.from({ length: n }, (_, i) => pick(i)) : null;
  }

  // ----- build -----

  function build() {
    keys = {};
    stopShown();
    p.title = el('b');
    p.sub = el('span');
    p.clock = el('div', { class: 'al-ring hidden', title: ps.t('turns.timeLeft') }, p.clockRing = ringSvg(1), p.clockTime = el('strong', { class: 'time' }));
    p.readyRing = el('div', { class: 'al-ring hidden', title: ps.t('turns.readyNote') }, p.readyArc = ringSvg(0), p.readyText = el('strong'), el('span', { class: 'muted' }, ps.t('turns.readyWord')));
    p.ready = el('button', { class: 'btn main tu-ready hidden', onclick: () => T().ready() });
    p.waitChip = el('span', { class: 'al-chip hidden' }, icon('wait'), ps.t('album.waitingHost'));
    const top = el('div', { class: 'bar' },
      el('div', { class: 'brand' }, el('img', { class: 'logo', src: ps.logo, alt: '' }), ps.name),
      el('div', { class: 'divider' }),
      el('div', { class: 'lb-title' }, p.title, p.sub),
      p.clock, p.readyRing,
      ps.themes.button(),
      el('button', { class: 'btn square', title: ps.t('settings.title'), 'aria-label': ps.t('settings.title'), onclick: () => ps.settingsWindow.open() }, icon('settings')),
      p.ready, p.waitChip);

    p.opts = el('div', { class: 'opts lb-opts al-opts' });
    p.flash = el('span', { class: 'muted' });

    p.count = el('span', { class: 'aside' });
    p.players = el('div', { class: 'lb-players' });
    // the drawing to describe stays out of This game while it's covered (features/turn-cover.js)
    keep = ps.gallery.section((k) => !(ps.turnCover && ps.turnCover.covered() === 'write' && k === ps.keep.now()));
    const left = el('aside', { class: 'lb-left' }, el('section', null, el('h2', null, ps.t('album.players'), p.count)), p.players, keep.node);

    p.desk = el('main', { class: 'lb-desk al-desk tu-desk' });
    p.right = el('div', { class: 'tu-options' });
    const right = el('aside', { class: 'lb-right' }, p.right);

    p.status = el('div', { class: 'lb-status' });
    p.leave = el('button', { class: 'btn', onclick: () => T().leave() }, icon('back'), ps.t('lobby.leave'));
    p.finish = el('button', { class: 'btn line', onclick: () => T().finish() }, icon('back'), ps.t('turns.finish'));
    p.next = el('button', { class: 'btn line', onclick: () => T().nextRound() }, icon('play'), ps.t('turns.nextRound'));
    p.sound = ps.ui.soundButton(() => T().sound(), () => T().soundOn());
    const under = el('div', { class: 'paperbar lb-under al-under' },
      el('div', { class: 'al-under-left' }, p.leave, p.status),
      el('div', { class: 'al-nav' }, p.finish, p.next),
      el('div', { class: 'al-under-right' }, p.sound));

    root = el('div', { class: 'turn-screen hidden' }, top, p.opts, left, p.desk, right, under);
    return root;
  }

  function flash(text) {
    p.flash.textContent = text || '';
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => { p.flash.textContent = ''; }, 2200);
  }

  const RING = 2 * Math.PI * 12;
  function ringSvg(part) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 30 30');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = '<circle cx="15" cy="15" r="12" fill="none" stroke="var(--soft)" stroke-width="4"/>'
      + '<circle cx="15" cy="15" r="12" fill="none" stroke="var(--text)" stroke-width="4" transform="rotate(-90 15 15)"/>';
    setRing(svg, part);
    return svg;
  }
  const setRing = (svg, part) => attr(svg.lastChild, 'stroke-dasharray', (Math.max(0, Math.min(1, part)) * RING).toFixed(1) + ' ' + RING.toFixed(1));
  const mmss = (ms) => { const n = Math.ceil(ms / 1000); return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0'); };

  // set only when different: the tick runs every 300 ms, and a button whose insides are swapped
  // between press and release never gets the click
  const put = (node, text) => { if (node.textContent !== text) node.textContent = text; };
  const attr = (node, k, v) => { if (node.getAttribute(k) !== v) node.setAttribute(k, v); };

  // ----- top -----

  function drawHead() {
    const scores = st.page === 'rank', check = st.page === 'mod';
    if (scores) {
      put(p.title, ps.t('turns.scores.title', { n: st.round }));
      put(p.sub, ps.t('turns.scores.sub'));
    } else if (check) {
      put(p.title, ps.t('turns.mod.title'));
      put(p.sub, ps.t('turns.sub.mod', { n: st.turn + 1, of: st.total }));
    } else {
      put(p.title, ps.t(st.page === 'write' ? 'turns.describe.title' : st.story ? 'turns.story.title' : 'turns.sentence.title'));
      put(p.sub, ps.t(st.page === 'write' ? 'turns.sub.describe' : st.story ? 'turns.sub.story' : 'turns.sub.sentence', { n: st.turn + 1, of: st.total }));
    }
    const t = scores ? null : ps.gartic.time();
    p.clock.classList.toggle('hidden', !t);
    if (t) { setRing(p.clockRing, t.left / t.total); attr(p.clockRing.lastChild, 'stroke', ps.ui.timeTint(t.left / t.total)); put(p.clockTime, mmss(t.left)); }
    p.readyRing.classList.toggle('hidden', scores || check);
    if (!scores && !check) {
      setRing(p.readyArc, st.readyCount / Math.max(1, st.playingCount));
      put(p.readyText, ps.t('turns.readyCount', { n: st.readyCount, of: st.playingCount }));
    }
    const cls = 'btn main tu-ready' + (st.ready ? ' edit' : '') + (scores || check || st.mirror ? ' hidden' : '');
    if (p.ready.className !== cls) p.ready.className = cls;
    if (!scores && !check) {
      p.ready.disabled = !st.ready && !T().canReady();
      attr(p.ready, 'title', st.ready ? ps.t('turns.edit.note') : p.ready.disabled ? ps.t('turns.ready.empty') : '');
      const look = st.ready ? 'edit' : 'ready';
      if (p.ready.dataset.look !== look) {
        p.ready.dataset.look = look;
        p.ready.replaceChildren(icon(st.ready ? 'pen' : 'check'), ps.t(st.ready ? 'turns.edit' : 'turns.ready'));
      }
    }
    p.waitChip.classList.toggle('hidden', !(scores && !st.host));
  }

  // ----- options bar -----

  function drawOpts() {
    const key = JSON.stringify([st.page, st.story, !!st.suggestion, view, s.get('language')]);
    if (key !== keys.opts) {
      keys.opts = key;
      if (st.page === 'start') {
        p.count1 = el('span', { class: 'tu-count' });
        p.use = el('button', { class: 'btn line', title: ps.t('turns.useSuggestion.note'), onclick: () => setText(st.suggestion) }, icon('pen'), ps.t('turns.useSuggestion'));
        p.clear = el('button', { class: 'btn line', onclick: () => setText('') }, icon('trash'), ps.t('turns.clear'));
        p.opts.replaceChildren(...[el('span', { class: 'opt-label' }, ps.t(st.story ? 'turns.story' : 'turns.sentence')), p.count1, el('div', { class: 'sep' }),
          st.suggestion && !st.story ? [p.use, el('div', { class: 'sep' })] : null, p.clear, p.flash].flat().filter(Boolean));
      } else if (st.page === 'write') {
        p.pause = el('button', { class: 'btn square', 'aria-label': ps.t('album.pause'), onclick: () => { if (shown && shown.player) { shown.player.toggle(); drawOpts(); } } }, icon('play'));
        p.replay = el('button', { class: 'btn square', title: ps.t('album.fromStart'), 'aria-label': ps.t('album.fromStart'), onclick: () => { if (shown && shown.player) { shown.player.restart(); drawOpts(); } } }, icon('replay'));
        p.progress = el('i');
        p.speed = el('div', { class: 'seg' }, SPEEDS.map((v) => el('button', { 'data-v': String(v), title: ps.t('album.speed.' + v + '.note'), onclick: () => { speed = v; drawOpts(); } }, ps.t('album.speed.' + v))));
        p.count1 = el('span', { class: 'tu-count' });
        p.opts.replaceChildren(
          el('span', { class: 'opt-label' }, ps.t('album.replay')), p.pause, p.replay, el('span', { class: 'al-progress' }, p.progress),
          el('span', { class: 'opt-label' }, ps.t('album.speed')), p.speed,
          el('div', { class: 'sep' }),
          el('span', { class: 'opt-label' }, ps.t('album.thisDrawing')),
          el('button', { class: 'btn line', title: ps.t('turns.save.note'), onclick: () => drawingPicture((c) => ps.keep.saveCanvas(c, 'to-describe')) }, icon('save'), ps.t('keep.save')),
          el('button', { class: 'btn line', onclick: () => drawingPicture(async (c) => flash((await ps.keep.copyCanvas(c)) ? ps.t('keep.copied') : '')) }, icon('copy'), ps.t('keep.copy')),
          el('div', { class: 'sep' }),
          el('span', { class: 'opt-label' }, ps.t('turns.answer')), p.count1, p.flash);
      } else if (st.page === 'mod') {
        p.count1 = null;
        p.opts.replaceChildren(el('span', { class: 'opt-label' }, ps.t('turns.mod.label')), el('span', { class: 'muted' }, ps.t('turns.mod.nothing')));
      } else {
        p.opts.replaceChildren(el('span', { class: 'opt-label' }, ps.t('turns.show')),
          el('div', { class: 'seg' }, [['round', 'turns.thisRound'], ['total', 'turns.allRounds']].map(([v, k]) => el('button', { class: view === v ? 'on' : null, onclick: () => { view = v; keys = {}; update(); } }, ps.t(k)))),
          el('div', { class: 'sep' }),
          el('button', { class: 'btn line', title: ps.t('turns.copyChat.note'), onclick: copyScores }, icon('copy'), ps.t('turns.copyChat')), p.flash);
      }
    }
    if (p.count1) {
      const n = (st.page === 'start' || st.page === 'write') ? st.write.length : 0;
      put(p.count1, n + ' / ' + MAX);
      p.count1.classList.toggle('full', n >= MAX);
    }
    if (st.page === 'start') {
      if (p.use) p.use.disabled = st.ready || st.mirror;
      p.clear.disabled = st.ready || st.mirror || !st.write;
    }
    if (st.page === 'write') {
      const pl = shown && shown.player;
      const running = !!pl && pl.playing();
      const look = running ? 'pause' : 'play';
      if (p.pause.dataset.look !== look) { p.pause.dataset.look = look; p.pause.replaceChildren(icon(look)); }
      attr(p.pause, 'title', running ? ps.t('album.pause') : pl && pl.finished() ? ps.t('album.again') : ps.t('album.goOn'));
      if (pl) p.progress.style.width = (pl.progress() * 100) + '%';
      for (const b of p.speed.children) b.classList.toggle('on', +b.dataset.v === speed);
    }
  }

  function drawingPicture(fn) {
    if (st && st.drawing) fn(ps.render.picture(st.drawing, { width: st.width }));
  }

  // "Round 1: esprit 3, sad 2, ..." in one line
  function copyScores() {
    const key = view === 'round' ? 'change' : 'points';
    const list = st.users.slice().sort((a, b) => b[key] - a[key]).map((u) => ps.words.nick(u.nick) + ' ' + u[key]).join(', ');
    const text = ps.t(view === 'round' ? 'turns.chat' : 'turns.chat.all', { n: st.round, list });
    navigator.clipboard.writeText(text).then(() => flash(ps.t('turns.copied')), () => {});
  }

  // ----- players -----

  function drawPlayers() {
    const key = JSON.stringify([st.page, st.users, st.me, view]);
    if (key === keys.players) return;
    keys.players = key;
    const scores = st.page === 'rank';
    const check = st.page === 'mod';
    p.count.textContent = scores ? ps.t('turns.points') : check ? ps.t('turns.mod.count', { n: st.playingCount }) : ps.t('turns.readyCount', { n: st.readyCount, of: st.playingCount }) + ' ' + ps.t('turns.readyWord');
    const list = scores ? st.users.slice().sort((a, b) => b.points - a.points) : st.users;
    p.players.replaceChildren(...list.map((u) => {
      const status = scores ? (u.change > 0 ? ps.t('turns.round.plus', { n: u.change }) : ps.t('turns.round.none'))
        : u.away ? ps.t('turns.status.away') : check ? ps.t('turns.status.waitCheck') : u.ready ? ps.t('turns.status.ready') : ps.t(st.page === 'write' ? 'turns.status.describing' : 'turns.status.writing');
      return el('div', { class: 'lb-player' + (u.away && !scores ? ' late' : '') + (u.blocked ? ' blocked' : '') },
        avatarOf(u),
        el('span', { class: 'al-who' }, el('b', null, ps.words.nick(u.nick)), el('small', { class: !scores && !check && u.ready && !u.away ? 'tu-yes' : null }, !scores && !check && u.ready && !u.away ? icon('check') : null, status)),
        u.blocked ? el('span', { class: 'lb-tag blocked', title: ps.t('player.blocked.note') }, ps.t('player.blocked')) : null,
        u.id === st.me ? el('span', { class: 'lb-tag' }, ps.t('lobby.you')) : null,
        u.host ? el('span', { class: 'lb-crown', title: ps.t('lobby.host') }, icon('crown')) : null,
        scores ? el('span', { class: 'tu-pts', title: ps.t('turns.allRounds') }, String(u.points)) : null);
    }));
  }

  // ----- desk -----

  // ours and Gartic's field together, the cursor at the end
  function setText(text) {
    if (!T().type(text)) return;
    const f = root && root.querySelector('.tu-field');
    if (!f) return;
    f.value = text;
    f.focus();
    f.setSelectionRange(text.length, text.length);
  }

  function field(cls, placeholder) {
    return el('input', {
      class: 'tu-field ' + cls, maxlength: String(MAX), autocomplete: 'off', spellcheck: 'true', placeholder,
      oninput: (e) => T().type(e.target.value),
      onkeydown: (e) => { e.stopPropagation(); if (e.key === 'Enter' && !st.ready && T().canReady()) T().ready(); },
    });
  }

  function syncField(f) {
    if (!f) return;
    const typing = f.getRootNode().activeElement === f;
    if (!typing && f.value !== st.write) f.value = st.write;
    f.disabled = st.ready || st.mirror;
    f.classList.toggle('secret', st.secret || st.mirror);
  }

  function caption(titleKey, noteKey) {
    return el('div', { class: 'al-caption' },
      el('div', { class: 'al-cap-text' }, el('b', null, ps.t(titleKey)), el('small', null, ps.t(noteKey))),
      st.secret ? el('span', { class: 'al-badge quiet' }, icon('eyeOff'), ps.t('turns.secret')) : null);
  }

  function drawDesk() {
    if (st.page === 'rank') { stopShown(); drawBoard(); return; }
    if (st.page === 'mod') { drawCheck(); return; }
    const key = JSON.stringify([st.page, st.story, st.secret, !!st.suggestion, st.turn, s.get('language')]);
    if (key !== keys.desk) {
      keys.desk = key;
      if (st.page === 'start') {
        stopShown();
        p.foot = el('div', { class: 'tu-foot' });
        p.paper = el('div', { class: 'al-paper tu-write' }, field('tu-big', st.story ? ps.t('turns.placeholder.story') : st.suggestion || ps.t('turns.sentence.title')), p.foot);
        p.desk.replaceChildren(caption(st.story ? 'turns.cap.story' : 'turns.cap.sentence', st.story ? 'turns.cap.story.note' : 'turns.cap.sentence.note'),
          el('div', { class: 'al-stage tu-stage' }, p.paper));
      } else {
        p.paper = el('div', { class: 'al-paper draw', title: ps.t('turns.clickToPause'), onclick: () => { if (shown && shown.player) { shown.player.toggle(); drawOpts(); } } });
        p.answerCount = el('span', { class: 'tu-count' });
        p.desk.replaceChildren(caption('turns.cap.describe', 'turns.cap.describe.note'),
          el('div', { class: 'al-stage tu-stage' }, p.paper),
          el('div', { class: 'tu-answer' }, icon('album'), field('tu-line', ps.t('turns.placeholder.describe')), p.answerCount));
      }
      fitPaper();
    }
    const f = p.desk.querySelector('.tu-field');
    syncField(f);
    if (st.page === 'start') {
      const n = st.write.length;
      const footKey = JSON.stringify([st.ready, n, !n && !st.story && st.suggestion]);
      if (p.foot.dataset.key !== footKey) {
        p.foot.dataset.key = footKey;
        p.foot.replaceChildren(
          st.ready ? el('span', { class: 'tu-locked' }, icon('check'), ps.t('turns.foot.locked'))
            : !n && st.suggestion && !st.story ? el('span', null, ps.t('turns.foot.suggestion'), ' ', el('b', null, st.suggestion))
              : el('span', null, ps.t('turns.foot.length')),
          el('span', { class: 'tu-count' + (n >= MAX ? ' full' : '') }, n + ' / ' + MAX));
      }
    } else {
      showDrawing();
      const n = st.write.length;
      put(p.answerCount, st.ready ? ps.t('turns.status.ready') : n + ' / ' + MAX);
    }
  }

  // the moderator's check: nothing to do, the time it takes
  function drawCheck() {
    const key = JSON.stringify(['mod', st.turn, s.get('language')]);
    if (key !== keys.desk) {
      keys.desk = key;
      stopShown();
      p.checkBar = el('i');
      p.checkLeft = el('small');
      p.paper = el('div', { class: 'al-paper tu-check msg' }, icon('moderate'),
        el('h1', null, ps.t('turns.mod.title')), el('p', null, ps.t('turns.mod.note')),
        el('span', { class: 'tu-check-bar' }, p.checkBar), p.checkLeft);
      p.desk.replaceChildren(caption('turns.cap.mod', 'turns.cap.mod.note'), el('div', { class: 'al-stage tu-stage' }, p.paper));
      fitPaper();
    }
    const t = ps.gartic.time();
    const n = t ? Math.ceil(t.left / 1000) : 0;
    p.checkBar.style.transform = 'scaleX(' + (t ? t.left / t.total : 0) + ')';
    put(p.checkLeft, n > 0 ? ps.t('turns.mod.left', { n }) : ps.t('turns.mod.done'));
  }

  // the paper as large as the stage allows, in the game's shape
  function fitPaper() {
    if (!p.paper || !p.paper.parentNode) return;
    const box = p.paper.parentNode.getBoundingClientRect();
    if (!box.width || !box.height) { requestAnimationFrame(fitPaper); return; }
    const ratio = (st ? st.width : 1516) / 848;
    const w = Math.min(box.width, box.height * ratio);
    Object.assign(p.paper.style, { width: Math.floor(w) + 'px', height: Math.floor(w / ratio) + 'px' });
  }

  // Gartic plays the drawing to describe once as the page opens
  function showDrawing() {
    if (!st.drawing) return;
    // streamer: covered till you uncover it (features/turn-cover.js)
    const covered = !!ps.turnCover && ps.turnCover.covered() === 'write';
    const key = st.turn + ':' + st.drawing.length + (covered ? ':covered:' + ps.onlyYou.isOpen() : '');
    if (shown && shown.key === key && shown.node.isConnected) return;
    stopShown();
    fitPaper();
    if (covered) {
      const card = el('div', { class: 'tu-covered', onclick: (e) => e.stopPropagation() },
        el('b', null, ps.t('cover.drawing')), el('small', null, ps.t('cover.drawing.note')),
        el('div', { class: 'inline' },
          el('button', { class: 'btn line', title: ps.t('album.stream.window.note'), onclick: () => ps.turnCover.window() }, icon(ps.onlyYou.isOpen() ? 'eyeOff' : 'eye'), ps.t(ps.onlyYou.isOpen() ? 'album.stream.window.close' : 'album.stream.window')),
          el('button', { class: 'btn main', onclick: () => ps.turnCover.uncover() }, icon('stream'), ps.t('cover.uncover'))));
      p.paper.replaceChildren(card);
      shown = { key, node: card, player: null };
      return;
    }
    const r = p.paper.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    if (!r.width) { requestAnimationFrame(() => { if (st) showDrawing(); }); return; }
    const canvas = el('canvas', { class: 'al-art' });
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    p.paper.replaceChildren(canvas);
    const player = ps.render.player(canvas, st.drawing, { width: st.width, speed: () => speed,
      onFrame: (t) => { if (p.progress) p.progress.style.width = (t * 100) + '%'; }, onEnd: () => drawOpts() });
    shown = { key, node: canvas, player };
    if (still) { still = false; player.end(); } else player.play();
  }

  function stopShown() {
    if (shown && shown.player) shown.player.stop();
    shown = null;
  }

  // Gartic's rank page: this round (change) with shared places on a tie, or all rounds (points)
  function drawBoard() {
    const field = view === 'round' ? 'change' : 'points';
    const key = JSON.stringify([st.users, field, st.me, s.get('language')]);
    if (key === keys.desk) return;
    keys.desk = key;
    const sorted = st.users.slice().sort((a, b) => b[field] - a[field]);
    let pos = 0, prev = null;
    const all = sorted.map((u) => { if (u[field] !== prev) { pos++; prev = u[field]; } return { u, pos, got: u[field] }; });
    const unit = (n) => ps.t(n === 1 ? 'turns.unit.one' : 'turns.unit.many');
    const place = (n) => {
      const at = all.filter((x) => x.pos === n);
      if (!at.length) return el('div', { class: 'tu-place empty' }, el('span', { class: 'pos' }, ps.t('turns.place.' + n)), el('span', null, ps.t('turns.nobody')));
      return el('div', { class: 'tu-place p' + n },
        el('span', { class: 'pos' }, ps.t('turns.place.' + n) + (at.length > 1 ? ps.t('turns.tied') : '')),
        el('div', { class: 'faces' }, at.map((x) => avatarOf(x.u))),
        el('b', null, at.map((x) => nickOf(x.u)).join(ps.t('turns.and'))),
        el('span', { class: 'got' }, String(at[0].got), el('small', null, unit(at[0].got))));
    };
    const rest = all.filter((x) => x.pos > 3);
    p.desk.replaceChildren(...[
      el('div', { class: 'al-desk-head' }, el('h1', null, view === 'round' ? ps.t('turns.board.round', { n: st.round }) : ps.t('turns.allRounds')),
        el('p', null, ps.t(view === 'round' ? 'turns.board.round.note' : 'turns.board.all.note'))),
      el('div', { class: 'tu-podium' }, place(2), place(1), place(3)),
      rest.length ? el('div', { class: 'tu-rest' }, rest.map((x) => el('div', { class: 'tu-rest-row' },
        el('span', { class: 'n' }, ps.t('turns.place.n', { n: x.pos })), avatarOf(x.u), el('span', { class: 'al-who' }, el('b', null, nickOf(x.u))),
        el('span', { class: 'got' }, String(x.got), el('small', null, unit(x.got)))))) : null].filter(Boolean));
  }

  // ----- right -----

  const row = (name, value, hint) => el('div', { class: 'al-row tu-row' }, el('span', { class: 'name' }, name), el('span', { class: 'value' }, value), hint ? el('span', { class: 'hint' }, hint) : null);

  function drawRight() {
    const key = JSON.stringify([st.page, st.turn, st.total, st.first, st.secret, st.host, st.round, s.get('language')]);
    if (key === keys.right) return;
    keys.right = key;
    if (st.page === 'rank') {
      p.right.replaceChildren(
        el('section', { class: 'al-set' }, el('h2', null, ps.t('turns.points'), el('span', { class: 'aside' }, ps.t('turns.garticRules'))),
          row(ps.t('turns.pointsHow'), '', ps.t('turns.pointsHow.note')),
          row(ps.t('turns.rounds'), String(st.round))),
        el('section', { class: 'al-set' }, el('h2', null, ps.t('turns.next'), el('span', { class: 'aside' }, ps.t(st.host ? 'album.youChoose' : 'album.hostChooses'))),
          row(ps.t('turns.nextRound'), '', ps.t('turns.nextRound.note')),
          row(ps.t('turns.finish'), '', ps.t('turns.finish.note'))));
      return;
    }
    const steps = flow();
    // mode 0: custom rules, no game name
    const game = st.mode ? ((ps.lobby.catalog().games || []).find((g) => g.mode === st.mode) || {}).name : null;
    p.right.replaceChildren(...[
      el('section', { class: 'al-set' }, el('h2', null, ps.t('turns.thisTurn'), el('span', { class: 'aside' }, turnText())),
        game ? row(ps.t('turns.game'), game) : null,
        row(ps.t('turns.secrecy'), ps.t(st.secret ? 'turns.on' : 'turns.off'), st.secret ? ps.t('turns.secrecy.note') : null),
        st.page === 'mod' ? row(ps.t('turns.mod.label'), ps.t('turns.on')) : row(ps.t('turns.length'), ps.t('turns.foot.length'))),
      steps ? el('section', { class: 'al-set' }, el('h2', null, ps.t('turns.flow'), el('span', { class: 'aside' }, ps.t('turns.flow.count', { n: st.total }))),
        el('ol', { class: 'tu-steps' }, steps.map((k, i) => {
          // on the check, the turn just played is done and the check comes after it
          const checking = st.page === 'mod';
          const li = el('li', { class: i < st.turn || (checking && i === st.turn) ? 'done' : i === st.turn ? 'now' : null },
            el('span', { class: 'n' }, String(i + 1)), icon(k.startsWith('draw') ? 'pen' : 'album'), ps.t('turns.step.' + k));
          return checking && i === st.turn ? [li, el('li', { class: 'now' }, el('span', { class: 'n' }), icon('moderate'), ps.t('turns.step.check'))] : li;
        }).flat())) : null,
    ].filter(Boolean));
  }

  // ----- bottom -----

  function drawUnder() {
    const scores = st.page === 'rank';
    p.leave.classList.toggle('hidden', !scores);
    p.sound.classList.toggle('hidden', !scores || !T().hasSound());
    for (const b of [p.finish, p.next]) {
      b.classList.toggle('hidden', !scores);
      b.disabled = !st.host;
      attr(b, 'title', st.host ? '' : ps.t('turns.onlyHost'));
    }
    const next = 'btn ' + (st.host ? 'main' : 'line') + (scores ? '' : ' hidden');
    if (p.next.className !== next) p.next.className = next;
    put(p.status, statusText());
  }

  // Gartic sends the text as it's typed, so this can only warn, not stop it
  const warning = () => (st.page !== 'rank' && st.page !== 'mod' && s.get('wordsWarn') && st.write ? ps.words.find(st.write) : null);

  function statusText() {
    const w = warning();
    if (w) return ps.t('turns.warnWord', { word: w });
    if (st.page === 'rank') return ps.t(st.host ? 'turns.status.scoresHost' : 'turns.status.scoresGuest');
    if (st.page === 'mod') return ps.t('turns.status.mod');
    if (st.mirror) return '';
    if (st.ready) {
      const left = st.playingCount - st.readyCount;
      return left > 0 ? ps.t('turns.status.readyWait', { n: left }) : ps.t('turns.status.allReady');
    }
    if (st.page === 'write') return ps.t(st.write.trim() ? 'turns.status.describeDone' : 'turns.status.describe');
    if (st.story) return ps.t('turns.status.story');
    return ps.t(st.suggestion ? 'turns.status.sentence' : 'turns.status.sentenceNoSuggestion');
  }

  // ----- update -----

  function update() {
    if (p.sound) p.sound.sync();
    st = T().state();
    if (!st || !root) return;
    drawHead();
    drawOpts();
    drawPlayers();
    keep.draw();
    drawDesk();
    drawRight();
    drawUnder();
  }

  const on = () => !!(ps.studio('studioTurns') && T().here() && T().state());

  function tick() {
    if (!root) return;
    const there = on();
    document.documentElement.classList.toggle('ps-turns', there);
    const visible = there && !ps.popups.foreign();
    const was = !root.classList.contains('hidden');
    root.classList.toggle('hidden', !visible);
    if (was !== visible) { ps.gallery.update(); keys = {}; if (!visible) stopShown(); }
    if (!visible) return;
    update();
  }

  window.addEventListener('resize', () => {
    if (!root || root.classList.contains('hidden')) return;
    still = !!shown;
    stopShown();
    keys.desk = '';
    update();
  });
  ps.on('kept', () => { if (on() && keep) keep.draw(true); });
  ps.on('cover', () => { if (shown && !shown.player) stopShown(); if (keep) keep.draw(true); tick(); });
  ps.on('only-you', () => { if (shown && !shown.player) stopShown(); tick(); });
  ps.on('settings', (k) => { if (['studioTurns', 'theme', '*'].includes(k)) { keys = {}; tick(); } });
  ps.on('screen', () => { stopShown(); keys = {}; view = 'round'; });

  ps.turnScreen = { build, tick, update, on: () => on() && !!root && !root.classList.contains('hidden') };
})();
