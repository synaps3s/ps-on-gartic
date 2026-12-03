(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;
  const SVG = 'http://www.w3.org/2000/svg';
  const RING = 2 * Math.PI * 12;

  let introBtn = null, signBtn = null;
  let bar = null, promptBox = null, clock = null, ring = null, themeButton = null, doneButton = null;
  let promptKey = '';
  const c = {}; // the clock's parts, made once

  // redrawn only when it changes: a button swapped between press and release loses the click
  function drawPrompt() {
    const p = ps.translate.current();
    const own = ps.gartic.headerText();
    const original = p.original || own;
    const showBoth = p.status === 'done' && ps.settings.get('showOriginal');
    // this screen may be on stream: banned words covered (features/words.js)
    const main = ps.words.cover(p.status === 'done' ? p.translated : original, p.status === 'done' ? original : null).text;
    const sub = showBoth ? ps.words.cover(original).text : null;
    // streamer: covered till you uncover it (features/turn-cover.js)
    const covered = !!ps.turnCover && ps.turnCover.covered() === 'draw';
    const key = JSON.stringify([p.status, p.from, p.progress, main, sub, ps.settings.get('showOriginal'), ps.settings.get('translateTo'), ps.i18n.current(), covered, covered && ps.onlyYou.isOpen()]);
    if (key === promptKey) return;
    promptKey = key;
    if (covered) {
      promptBox.replaceChildren(
        el('div', { class: 'prompt-text' }, el('div', { class: 'prompt-main covered' }, ps.t(main ? 'cover.prompt' : 'cover.under'))),
        el('button', { class: 'btn line small', title: ps.t('album.stream.window.note'), onclick: () => ps.turnCover.window() }, icon(ps.onlyYou.isOpen() ? 'eyeOff' : 'eye'), ps.t(ps.onlyYou.isOpen() ? 'album.stream.window.close' : 'album.stream.window')),
        el('button', { class: 'btn small', onclick: () => ps.turnCover.uncover() }, icon('stream'), ps.t('cover.uncover')));
      return;
    }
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
    promptBox.replaceChildren(
      el('div', { class: 'prompt-text' },
        el('div', { class: 'prompt-main', title: main }, main || ps.t('prompt.none')),
        sub !== null ? el('div', { class: 'prompt-sub' }, sub) : null),
      ...extra);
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

  // Done pressed, and the layers and the signature still going out before Gartic gets it
  // (features/confirm-done.js; presses meanwhile are left out)
  const sending = () => !!(ps.doneGuard && ps.doneGuard.pending && ps.doneGuard.pending());
  let pressedOn = null; // handed in or not when Done was pressed, while it's on its way

  function build() {
    promptBox = el('div', { class: 'prompt' });
    promptKey = '';
    ring = makeRing();
    clock = el('div', { class: 'clock' },
      c.count = el('span', { class: 'ready-count hidden', title: ps.t('bar.ready.note') }, icon('check'), c.ready = el('b')),
      c.step = el('span', { class: 'hidden' }),
      ring,
      c.left = el('b', { class: 'hidden', title: ps.t('bar.timeLeft') }),
      c.goneWord = el('span', { class: 'gone hidden' }, ps.t('bar.gone')),
      c.gone = el('b', { class: 'hidden', title: ps.t('bar.gone.note') }));
    bar = el('header', { class: 'bar' },
      el('div', { class: 'brand' }, el('img', { class: 'logo', src: ps.logo, alt: '' }), ps.name),
      el('div', { class: 'divider' }),
      promptBox,
      clock,
      el('div', { class: 'divider' }),
      themeButton = ps.themes.button(),
      el('button', { class: 'btn square', title: ps.t('settings.title'), 'aria-label': ps.t('settings.title'), onclick: () => ps.settingsWindow.open() }, icon('settings')),
      el('div', { class: 'divider' }),
      // the intro and the signature by hand (features/signature.js), when you want them now
      introBtn = el('button', { class: 'btn square', 'aria-label': ps.t('sign.now.intro'), onclick: () => { ps.signature.introByHand(); update(); } }, icon('intro')),
      signBtn = el('button', { class: 'btn square', 'aria-label': ps.t('sign.now.sign'), onclick: () => { ps.signature.signByHand(); update(); } }, icon('sign')),
      doneButton = el('button', { class: 'btn main', onclick: () => { if (sending()) return; pressedOn = ps.gartic.handedIn(); ps.controls.done(); update(); } }, icon('check'), el('span', null, ps.t('bar.done'))));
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

  const show = (node, on) => node.classList.toggle('hidden', !on);
  const put = (node, text) => { if (node.textContent !== text) node.textContent = text; };
  const attr = (node, k, v) => { if (node.getAttribute(k) !== v) node.setAttribute(k, v); };

  function update() {
    if (!bar) return;
    drawPrompt();

    // handed in: pressing again takes it back, as Gartic's own button says
    if (doneButton) {
      const handed = ps.gartic.handedIn();
      if (!sending()) pressedOn = null;
      else if (pressedOn === null) pressedOn = handed;
      // Sending till Gartic shows the press: handed in, or taken back
      const going = pressedOn !== null && handed === pressedOn;
      const back = !going && handed;
      // nothing on the paper yet (Gartic's drawing and the waiting layers): Done looks quieter
      const n = ps.inject.count();
      const empty = !going && !back && n === 0 && !ps.layers.waiting();
      doneButton.classList.toggle('sending', going);
      doneButton.classList.toggle('handed-in', back);
      doneButton.classList.toggle('empty', empty);
      attr(doneButton, 'aria-disabled', String(going));
      attr(doneButton, 'title', going ? ps.t('bar.sending.note') : back ? ps.t('bar.edit.note') : empty ? ps.t('bar.empty.note') : '');
      // only when it changes, and leaving a theme's animation on it (theme-fx.js) in place
      const state = going ? 'sending' : back ? 'back' : 'done';
      if (doneButton.dataset.state !== state) {
        doneButton.dataset.state = state;
        for (const x of [...doneButton.children]) if (!x.classList.contains('fx')) x.remove();
        doneButton.append(icon({ sending: 'wait', back: 'redo', done: 'check' }[state]), el('span', null, ps.t({ sending: 'bar.sending', back: 'bar.edit', done: 'bar.done' }[state])));
      }
    }
    const step = ps.gartic.stepText(), t = ps.gartic.time();
    // no countdown: the time gone by since the round began, counting up
    const gone = t ? null : ps.gartic.elapsed();
    if (t) {
      attr(ring.lastChild, 'stroke-dasharray', ((t.left / t.total) * RING).toFixed(1) + ' ' + RING.toFixed(1));
      attr(ring.lastChild, 'stroke', ps.ui.timeTint(t.left / t.total));
    }
    for (const [b, st, name] of [[introBtn, ps.signature.introNow(), 'sign.now.intro'], [signBtn, ps.signature.signNow(), 'sign.now.sign']]) {
      b.disabled = !st.ok;
      const title = ps.t(name) + ': ' + ps.t(st.why);
      if (b.title !== title) b.title = title;
    }
    // the clock's parts stay put, only their text changes: their tips stay up under the mouse
    const r = readyNow();
    show(c.count, !!(r && r.of > 1));
    if (r && r.of > 1) put(c.ready, r.n + '/' + r.of);
    show(c.step, !!step);
    if (step) put(c.step, ps.t('bar.turn', { step }));
    show(ring, !!t);
    show(c.left, !!t);
    if (t) put(c.left, mmss(t.left));
    show(c.goneWord, gone !== null);
    show(c.gone, gone !== null);
    if (gone !== null) put(c.gone, hms(gone));
  }

  ps.on('prompt', update);
  ps.on('cover', update);
  ps.on('only-you', update);
  ps.on('turn', update);
  ps.on('ready', update);
  ps.on('settings', (k) => { if (['showOriginal', 'translateTo', 'theme', '*'].includes(k) || k.startsWith('words')) update(); });

  ps.topBar = { build, update, readyNow, height: () => (bar ? bar.offsetHeight : 0), parts: () => ({ prompt: promptBox, done: doneButton, intro: introBtn, sign: signBtn }) };
})();
