// The moderator's page in Studio, over Gartic's (gartic/mod.js), which stays underneath and in
// charge: our cards press Gartic's, Confirm presses its button. Sentences with a banned word
// (features/words.js) are blocked as they arrive, for everyone, on Gartic's page too (the Gartic
// look); a click lets one through.

(() => {
  const ps = window.PsOnGartic;
  const s = ps.settings;
  const el = (...a) => ps.ui.el(...a);
  const icon = (n) => ps.ui.icon(n);
  const M = () => ps.modPage;
  // s: the others' clock while you check, as Gartic's /mod page sets it (12 s and 1.5 s for each
  // card); its server goes on about 2 s later, with what isn't blocked
  const wait = (st) => 12 + 1.5 * st.cards.length;

  let root = null, timer = 0;
  const p = {};
  let key = '', clockKey = '';
  let turnAt = 0, turnKey = '';
  const pics = new Map();      // card -> its picture, for the cards on show
  let lost = false;            // Gartic's page couldn't be read
  let filter = 'all';
  const auto = new Set();     // turn-id blocked by a banned word
  const letGo = new Set();    // turn-id let through by hand after that
  const perPlayer = new Map(); // nick -> blocked this game
  let confirmed = '';          // turn already confirmed

  const idOf = (st, c) => st.turnNum + '-' + c.item.id;
  const ring = (part) => {
    const R = 2 * Math.PI * 12;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 30 30');
    svg.innerHTML = '<circle cx="15" cy="15" r="12" fill="none" stroke="var(--soft)" stroke-width="4"/><circle cx="15" cy="15" r="12" fill="none" stroke="var(--text)" stroke-width="4" transform="rotate(-90 15 15)" stroke-dasharray="' + (Math.max(0, part) * R).toFixed(1) + ' ' + R.toFixed(1) + '"/>';
    return svg;
  };

  function build() {
    if (!timer) timer = setInterval(ps.safe('mod', tick), 250);
    p.title = el('b');
    p.sub = el('span');
    p.ring = el('div', { class: 'al-ring hidden', title: ps.t('mod.time.note') });
    p.confirm = el('button', { class: 'btn main hidden', onclick: confirm });
    p.opts = el('div', { class: 'opts lb-opts al-opts' });
    p.players = el('div', { class: 'lb-players' });
    p.desk = el('main', { class: 'lb-desk al-desk md-desk' });
    p.right = el('div', { class: 'tu-options' });
    p.status = el('div', { class: 'lb-status' });
    root = el('div', { class: 'mod-screen hidden' },
      el('div', { class: 'bar' },
        el('div', { class: 'brand' }, el('img', { class: 'logo', src: ps.logo, alt: '' }), ps.name),
        el('div', { class: 'divider' }),
        el('div', { class: 'lb-title' }, p.title, p.sub),
        p.ring,
        ps.themes.button(),
        el('button', { class: 'btn square', title: ps.t('settings.title'), 'aria-label': ps.t('settings.title'), onclick: () => ps.settingsWindow.open() }, icon('settings')),
        p.confirm),
      p.opts,
      el('aside', { class: 'lb-left' }, el('section', null, el('h2', null, ps.t('album.players'), el('span', { class: 'aside' }, ps.t('mod.blockedSoFar')))), p.players),
      p.desk,
      el('aside', { class: 'lb-right' }, p.right),
      el('div', { class: 'paperbar lb-under al-under' }, el('div', { class: 'al-under-left' }, p.status)));
    // with our page off, the only way back to it on this site
    if (p.back) p.back.remove();
    p.back = el('button', { class: 'mod-back hidden', title: ps.t('mod.backToOurs.note'), onclick: () => s.set('studioMod', true) }, icon('album'), ps.t('mod.backToOurs'));
    ps.ui.frame().append(p.back);
    // our Settings over Gartic's page: on this site there's no screen of ours with them (layout.js isn't here)
    if (p.gear) p.gear.remove();
    p.gear = M().site() ? el('button', { class: 'gear-dock hidden', title: ps.name + ': ' + ps.t('settings.title'), 'aria-label': ps.name + ': ' + ps.t('settings.title'), onclick: () => ps.settingsWindow.open() },
      el('img', { class: 'logo', src: ps.logo, alt: '' }), icon('settings')) : null;
    if (p.gear) ps.ui.frame().append(p.gear);
    return root;
  }

  // counted once a turn, whoever confirms: our button, Gartic's or the clock
  function counted() {
    const st = M().state();
    if (!st || confirmed === st.turnNum + ':' + st.cards.length) return;
    confirmed = st.turnNum + ':' + st.cards.length;
    for (const c of st.cards) if (c.blocked) perPlayer.set(c.item.user.nick, (perPlayer.get(c.item.user.nick) || 0) + 1);
  }
  function confirm() {
    counted();
    M().confirm();
  }
  document.addEventListener('click', (e) => { if (e.target instanceof Element && e.target.closest('[class*="Rate_bottom"] button')) counted(); }, true);

  // banned words: blocked once, as the turn arrives; a card let through stays through. One click
  // a round: Gartic's page sets its list from the one it last drew, so a second click before it
  // draws again would undo the first
  function autoBlock(st) {
    if (!s.get('wordsOn') || !s.get('wordsModAuto')) return false;
    for (const c of st.cards) {
      const id = idOf(st, c);
      if (c.item.type !== M().TYPE.text || auto.has(id) || letGo.has(id) || c.blocked) continue;
      if (!ps.words.find(c.item.data)) continue;
      auto.add(id);
      M().toggle(c.item.id);
      return true;
    }
    return false;
  }

  // on Gartic's page, a card blocked for a word says which (styles.js)
  function why(st) {
    for (const c of st.cards) {
      const foot = c.el && c.el.querySelector('section');
      if (!foot) continue;
      const word = auto.has(idOf(st, c)) ? ps.words.find(c.item.data) : null;
      const text = word ? ps.t('mod.word', { word }) : null;
      if (foot.getAttribute('data-ps-why') === text) continue;
      if (text) foot.setAttribute('data-ps-why', text); else foot.removeAttribute('data-ps-why');
    }
  }

  // banned words and the clock, whichever page is on show: unconfirmed, Gartic lets everything
  // through, so with something blocked it's confirmed just before the time runs out
  function guard() {
    const st = M().state();
    let clicked = false;
    if (st) {
      const tk = st.turnNum + ':' + st.cards.length;
      if (tk !== turnKey) { turnKey = tk; turnAt = performance.now(); }
      clicked = autoBlock(st);
    }
    const now = M().state();
    const left = now ? Math.max(0, Math.ceil(wait(now) - (performance.now() - turnAt) / 1000)) : 0;
    // not in the round of a click: Gartic's page hasn't drawn it yet, Confirm would send the list before it
    if (now && !clicked && left <= 3 && confirmed !== turnKey && now.cards.some((c) => c.blocked)) { ps.log.info('mod', 'Confirmed by itself before the time ran out'); confirm(); }
    if (now) why(now);
    return [now, left];
  }

  function click(st, c) {
    const id = idOf(st, c);
    if (c.blocked && auto.has(id)) letGo.add(id);
    M().toggle(c.item.id);
    setTimeout(update, 50);
  }

  // made once per card: the turn number, the id and what's drawn (numbers start again every game)
  const picKey = (st, c) => idOf(st, c) + ':' + (ps.render.isDrawing(c.item.data) ? ps.keep.signOf(c.item.data) : '');
  function picOf(st, c) {
    const k = picKey(st, c);
    if (!pics.has(k)) pics.set(k, ps.render.picture(c.item.data || [], { scale: 0.4 }).toDataURL('image/png'));
    return pics.get(k);
  }

  function card(st, c) {
    const id = idOf(st, c);
    const drawing = c.item.type === M().TYPE.drawing;
    const word = !drawing && auto.has(id) && c.blocked ? ps.words.find(c.item.data) : null;
    const pic = drawing
      ? el('span', { class: 'md-pic' }, el('img', { src: picOf(st, c), alt: '' }))
      : el('span', { class: 'md-pic text' }, String(c.item.data || ''));
    return el('button', { class: 'md-card' + (c.blocked ? ' blocked' : ''), title: ps.t(c.blocked ? 'mod.card.letGo' : 'mod.card.block'), onclick: () => click(st, c) },
      pic,
      word ? el('span', { class: 'md-why' }, icon('ban'), ps.t('mod.word', { word })) : null,
      el('span', { class: 'md-foot' }, el('span', null, c.item.user.nick),
        el('span', { class: 'md-state' }, icon(c.blocked ? 'ban' : 'check'), ps.t(c.blocked ? 'mod.blocked' : 'mod.through'))));
  }

  function update() {
    if (!root || root.classList.contains('hidden')) return;
    const [now, left] = guard();
    // the seconds left change only the clock (below), not the cards
    const k = JSON.stringify([now && now.turnNum, now && now.cards.map((c) => [c.item.id, c.blocked]), filter, s.get('wordsOn'), s.get('wordsModAuto'), s.get('theme'), ps.i18n.current(), now ? '' : M().message()]);
    if (k !== key) { key = k; clockKey = ''; draw(now); }
    clock(now, left);
  }

  function clock(st, left) {
    const blocked = st ? st.cards.filter((c) => c.blocked).length : 0;
    const k = st ? left + ':' + blocked : '-';
    if (k === clockKey) return;
    clockKey = k;
    if (st) p.ring.replaceChildren(ring(left / wait(st)), el('strong', null, Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0')), el('span', { class: 'muted' }, ps.t('mod.left')));
    p.status.textContent = !st ? ps.t('mod.status.wait') : blocked ? ps.t('mod.status.blocked', { n: blocked, s: left }) : ps.t('mod.status.none', { s: left });
  }

  function draw(st) {
    const blocked = st ? st.cards.filter((c) => c.blocked).length : 0;
    const drawings = !!st && st.cards.length > 0 && st.cards.every((c) => c.item.type === M().TYPE.drawing);
    if (st) { const on = new Set(st.cards.map((c) => picKey(st, c))); for (const k of pics.keys()) if (!on.has(k)) pics.delete(k); } else pics.clear();
    p.title.textContent = st ? ps.t('mod.title', { n: st.turnNum + 1 }) : ps.t('mod.titleWait');
    p.sub.textContent = st ? ps.t(drawings ? 'mod.sub.drawings' : 'mod.sub.sentences') : (M().message()[1] || '');
    p.ring.classList.toggle('hidden', !st);
    p.confirm.classList.toggle('hidden', !st);
    p.confirm.replaceChildren(icon('check'), blocked ? ps.t('mod.confirmN', { n: blocked }) : ps.t('mod.confirm'));

    p.opts.replaceChildren(...(st ? [
      el('span', { class: 'opt-label' }, ps.t('mod.show')),
      el('div', { class: 'seg' }, [['all', ps.t('mod.show.all', { n: st.cards.length })], ['blocked', ps.t('mod.show.blocked', { n: blocked })]].map(([v, t]) =>
        el('button', { class: filter === v ? 'on' : null, onclick: () => { filter = v; key = ''; update(); } }, t))),
    ] : []));

    const nicks = st ? [...new Set(st.cards.map((c) => c.item.user.nick))] : [...perPlayer.keys()];
    p.players.replaceChildren(...nicks.map((n) => {
      const k = perPlayer.get(n) || 0;
      return el('div', { class: 'lb-player' }, el('span', { class: 'lb-avatar' }),
        el('span', { class: 'al-who' }, el('b', null, n), el('small', null, k ? ps.t('mod.player.blocked', { n: k }) : ps.t('mod.player.none'))),
        k ? el('span', { class: 'lb-tag md-count' }, String(k)) : null);
    }));

    if (st) {
      const shown = st.cards.filter((c) => filter === 'all' || c.blocked);
      p.desk.replaceChildren(
        el('div', { class: 'al-desk-head' }, el('h1', null, ps.t('mod.desk')), el('p', null, ps.t('mod.desk.note'))),
        el('div', { class: 'md-grid' }, shown.map((c) => card(st, c))));
    } else {
      const m = M().message();
      p.desk.replaceChildren(el('div', { class: 'md-wait' }, el('b', null, m[0] || ps.t('mod.titleWait')), ...m.slice(1).map((x) => el('p', null, x))));
    }

    const on = s.get('wordsOn');
    const nAuto = st ? st.cards.filter((c) => c.blocked && auto.has(idOf(st, c))).length : 0;
    p.right.replaceChildren(
      el('section', { class: 'al-set' }, el('h2', null, ps.t('mod.words'), el('span', { class: 'aside' }, ps.t(on && s.get('wordsModAuto') ? 'turns.on' : 'turns.off'))),
        on ? el('div', { class: 'al-row al-inline' }, el('span', { class: 'name' }, ps.t('words.modAuto')),
          el('div', { class: 'control' }, el('button', { class: 'switch' + (s.get('wordsModAuto') ? ' on' : ''), role: 'switch', 'aria-checked': String(!!s.get('wordsModAuto')), 'aria-label': ps.t('words.modAuto'), onclick: () => s.set('wordsModAuto', !s.get('wordsModAuto')) }, el('i'))),
          el('span', { class: 'hint' }, ps.t('mod.auto.note')))
          : el('div', { class: 'al-row' }, el('span', { class: 'name' }, ps.t('mod.wordsOff')), el('span', { class: 'hint' }, ps.t('mod.wordsOff.note'))),
        st ? el('div', { class: 'al-row' }, el('span', { class: 'name' }, ps.t('mod.autoCount', { n: nAuto })), el('span', { class: 'hint' }, ps.t(nAuto ? 'mod.autoCount.note' : 'mod.autoCount.none'))) : null,
        el('div', { class: 'al-row' }, el('button', { class: 'btn line small', onclick: () => ps.settingsWindow.open('words') }, icon('words'), ps.t('mod.editWords')))),
      el('section', { class: 'al-set' }, el('h2', null, ps.t('mod.how'), el('span', { class: 'aside' }, ps.t('mod.how.gartic'))),
        el('div', { class: 'al-row' }, el('span', { class: 'name' }, ps.t('mod.how.see')), el('span', { class: 'hint' }, ps.t('mod.how.see.note'))),
        el('div', { class: 'al-row' }, el('span', { class: 'name' }, ps.t('mod.how.time')), el('span', { class: 'hint' }, ps.t('mod.how.time.note'))),
        el('div', { class: 'al-row' }, el('span', { class: 'name' }, ps.t('mod.how.drawings')), el('span', { class: 'hint' }, ps.t('mod.how.drawings.note')))));
  }

  // ours only while it can read Gartic's page; Gartic's popups show over it
  function tick() {
    if (!root) return;
    const here = M().here() && !!document.querySelector('#__next');
    const wanted = here && ps.studio('studioMod');
    const can = wanted && M().readable();
    if (wanted && !can && !lost) ps.log.warn('mod', 'Could not read Gartic\'s moderator page: Gartic\'s own is on show');
    lost = wanted && !can;
    document.documentElement.classList.toggle('ps-mod', can);
    const visible = can && !ps.popups.foreign();
    root.classList.toggle('hidden', !visible);
    // in the Gartic look ours is off: the button would do nothing
    p.back.classList.toggle('hidden', !here || wanted || ps.garticLook());
    if (p.gear) p.gear.classList.toggle('hidden', !here || visible);
    if (visible) update();
    else if (here && M().rating()) guard();
  }

  ps.on('settings', (k) => { if (k.startsWith('words') || ['theme', 'studioMod', '*'].includes(k)) { key = ''; clockKey = ''; tick(); } });

  ps.modScreen = { build, tick, update, on: () => !!root && !root.classList.contains('hidden') };
})();
