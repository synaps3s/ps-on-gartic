(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;
  const SVG = 'http://www.w3.org/2000/svg';
  const RING = 2 * Math.PI * 12;

  let introBtn = null, signBtn = null;
  let bar = null, promptBox = null, clock = null, ring = null, themeButton = null, howTo = null, doneButton = null;

  function showHowTo() {
    const m = ps.modes.active();
    if (!m) return;
    ps.windows.show({
      title: m.name, iconName: 'album',
      body: () => [el('div', { class: 'lb-view' },
        el('div', null, m.gif ? el('div', { class: 'lb-gif', style: { backgroundImage: 'url("' + m.gif + '")' } }) : null,
          m.link ? el('p', null, el('a', { class: 'lb-link', href: m.link, target: '_blank', rel: 'noopener' }, m.link)) : null),
        ps.lobbyScreen.howToPlay(m, (ps.modes.current() || { index: -1 }).index)),
        el('div', { class: 'lb-actions' }, ps.lobbyScreen.copyForChat(m))],
    });
  }

  function promptContent() {
    const p = ps.translate.current();
    const own = ps.gartic.headerText();
    const original = p.original || own;
    const showBoth = p.status === 'done' && ps.settings.get('showOriginal');
    // this screen may be on stream: banned words covered (features/words.js)
    const main = ps.words.cover(p.status === 'done' ? p.translated : original, p.status === 'done' ? original : null).text;
    const extra = [];
    if (p.status === 'needs-download') {
      extra.push(el('button', { class: 'btn line small', onclick: () => ps.translate.download() },
        icon('translate'), ps.t('prompt.download', { from: p.from.toUpperCase() })));
    } else if (p.status === 'downloading') {
      extra.push(el('span', { class: 'muted' }, ps.t('prompt.downloading', { n: p.progress || 0 })));
    } else if (p.status === 'working') {
      extra.push(el('span', { class: 'muted' }, ps.t('prompt.translating')));
    } else if (p.status === 'failed') {
      extra.push(el('span', { class: 'muted', title: ps.t('prompt.failed.note') }, ps.t('prompt.failed')),
        el('button', { class: 'btn line small', onclick: () => ps.translate.retry() }, icon('translate'), ps.t('prompt.retry')));
    } else if (p.status === 'unavailable' && p.from) {
      extra.push(el('span', { class: 'muted', title: ps.t('prompt.unavailable.note') }, ps.t('prompt.unavailable', { from: p.from.toUpperCase() })));
    } else if (p.status === 'done') {
      extra.push(el('button', {
        class: 'btn small' + (ps.settings.get('showOriginal') ? ' on' : ''),
        title: ps.t('prompt.showOriginal'),
        'aria-pressed': String(!!ps.settings.get('showOriginal')),
        onclick: () => ps.settings.set('showOriginal', !ps.settings.get('showOriginal')),
      }, icon('translate'), p.from.toUpperCase() + ' → ' + ps.settings.get('translateTo').toUpperCase()));
    }
    return [
      el('div', { class: 'prompt-text' },
        el('div', { class: 'prompt-main', title: main }, main || ps.t('prompt.none')),
        showBoth ? el('div', { class: 'prompt-sub' }, ps.words.cover(original).text) : null),
      ...extra,
    ];
  }

  function makeRing() {
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', '0 0 30 30');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = '<circle cx="15" cy="15" r="12" fill="none" stroke="var(--soft)" stroke-width="4"/>'
      + '<circle cx="15" cy="15" r="12" fill="none" stroke="var(--text)" stroke-width="4" transform="rotate(-90 15 15)"/>';
    return svg;
  }

  // 4:05, or 1:04:05 past the hour
  const hms = (ms) => { const n = Math.floor(ms / 1000), h = Math.floor(n / 3600), m = Math.floor(n / 60) % 60, s = n % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };
  const mmss = (ms) => { const n = Math.ceil(ms / 1000); return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0'); };

  function build() {
    promptBox = el('div', { class: 'prompt' });
    clock = el('div', { class: 'clock' });
    ring = makeRing();
    bar = el('header', { class: 'bar' },
      el('div', { class: 'brand' }, el('img', { class: 'logo', src: ps.logo, alt: '' }), ps.name),
      el('div', { class: 'divider' }),
      promptBox,
      clock,
      howTo = el('button', { class: 'btn line small howto hidden', onclick: showHowTo }, icon('album'), el('span')),
      el('div', { class: 'divider' }),
      themeButton = ps.themes.button(),
      el('button', { class: 'btn square', title: ps.t('settings.title'), 'aria-label': ps.t('settings.title'), onclick: () => ps.settingsWindow.open() }, icon('settings')),
      el('div', { class: 'divider' }),
      // the intro and the signature by hand (features/signature.js), when you want them now
      introBtn = el('button', { class: 'btn square', 'aria-label': ps.t('sign.now.intro'), onclick: () => { ps.signature.introByHand(); update(); } }, icon('intro')),
      signBtn = el('button', { class: 'btn square', 'aria-label': ps.t('sign.now.sign'), onclick: () => { ps.signature.signByHand(); update(); } }, icon('sign')),
      doneButton = el('button', { class: 'btn main', onclick: () => ps.controls.done() }, icon('check'), el('span', null, ps.t('bar.done'))));
    update();
    return bar;
  }

  // how many have pressed Done, out of those playing: from Gartic's own list (as the writing
  // screen, gartic/turn.js; away players left out), or else what the socket heard this turn
  function readyNow() {
    const draw = document.querySelector('.draw');
    const p = draw && ps.lobby.propsOf(draw, (x) => x.value && x.value.data && Array.isArray(x.value.data.users), 80);
    const playing = p ? p.value.data.users.filter((u) => u && !u.viewer && !u.away) : [];
    if (playing.length) return { n: playing.filter((u) => u.ready).length, of: playing.length };
    const of = ps.lobby.inGame();
    return of && ps.socket.turn() ? { n: Math.min(of, ps.socket.ready()), of } : null;
  }

  function update() {
    if (!bar) return;
    promptBox.replaceChildren(...promptContent());
    const m = ps.modes.active();
    howTo.classList.toggle('hidden', !m);
    if (m) {
      const step = ps.modes.current();
      howTo.lastChild.textContent = step ? ps.t('mode.step', { n: step.n, text: step.text }) : ps.t('mode.howTo', { name: m.name });
      howTo.title = step ? m.name + ': ' + step.text : '';
    }

    // handed in: pressing again takes it back, as Gartic's own button says
    if (doneButton) {
      const back = ps.gartic.handedIn();
      // nothing on the paper yet (Gartic's drawing and the waiting layers): Done looks quieter
      const n = ps.inject.count();
      const empty = !back && n === 0 && !ps.layers.waiting();
      doneButton.classList.toggle('handed-in', back);
      doneButton.classList.toggle('empty', empty);
      doneButton.title = back ? ps.t('bar.edit.note') : empty ? ps.t('bar.empty.note') : '';
      // only when it changes, and leaving a theme's animation on it (theme-fx.js) in place
      if (doneButton.dataset.back !== String(back)) {
        doneButton.dataset.back = String(back);
        for (const c of [...doneButton.children]) if (!c.classList.contains('fx')) c.remove();
        doneButton.append(icon(back ? 'redo' : 'check'), el('span', null, ps.t(back ? 'bar.edit' : 'bar.done')));
      }
    }
    const step = ps.gartic.stepText(), t = ps.gartic.time();
    // no countdown: the time gone by since the round began, counting up
    const gone = t ? null : ps.gartic.elapsed();
    if (t) ring.lastChild.setAttribute('stroke-dasharray', ((t.left / t.total) * RING).toFixed(1) + ' ' + RING.toFixed(1));
    for (const [b, st, name] of [[introBtn, ps.signature.introNow(), 'sign.now.intro'], [signBtn, ps.signature.signNow(), 'sign.now.sign']]) {
      b.disabled = !st.ok;
      const title = ps.t(name) + ': ' + ps.t(st.why);
      if (b.title !== title) b.title = title;
    }
    const r = readyNow();
    const count = r && r.of > 1 ? el('span', { class: 'ready-count', title: ps.t('bar.ready.note') }, icon('check'), el('b', null, r.n + '/' + r.of)) : '';
    clock.replaceChildren(
      count,
      step ? el('span', null, ps.t('bar.turn', { step })) : '',
      t ? ring : '',
      t ? el('b', { title: ps.t('bar.timeLeft') }, mmss(t.left)) : '',
      gone !== null ? el('span', { class: 'gone' }, ps.t('bar.gone')) : '',
      gone !== null ? el('b', { title: ps.t('bar.gone.note') }, hms(gone)) : '');
  }

  ps.on('prompt', update);
  ps.on('turn', update);
  ps.on('ready', update);
  ps.on('settings', (k) => { if (['showOriginal', 'translateTo', 'theme', 'activeMode', 'modes', '*'].includes(k) || k.startsWith('words')) update(); });

  ps.topBar = { build, update, howTo: showHowTo, height: () => (bar ? bar.offsetHeight : 0) };
})();
