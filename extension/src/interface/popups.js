// Gartic's popups and its countdown, redrawn in Studio over Gartic's, which stay underneath
// (hidden) and in charge: our buttons press Gartic's. From _app: a popup is .popup-wrapper >
// .content .content-inner, with .title-popup h2, .middle-popup p and .action-popup buttons;
// the countdown is .popup-wrapper > span.lottie, a 4 s animation (120 frames at 30 fps: 3, 2,
// 1 a second each, then the pencil) shown from the game's start until its first turn.
// Popups with fields, lists or pictures (contact form, languages, Gartic's QR) stay Gartic's.

(() => {
  const ps = window.PsOnGartic;
  const s = ps.settings;
  const el = (...a) => ps.ui.el(...a);
  const icon = (n) => ps.ui.icon(n);
  const MARK = 'data-ps-studio';

  let layer = null, dialog = null, count = null;
  let popKey = '', popWrapper = null;

  const live = (w) => !w.classList.contains('fade-exit') && !w.classList.contains('fade-exit-active') && !w.classList.contains('fade-exit-done');
  const wrappers = () => [...document.querySelectorAll('.popup-wrapper')].filter(live);
  const isCountdown = (w) => !!w.querySelector(':scope > .lottie');
  const nice = (t) => (ps.lobby.nice ? ps.lobby.nice(t) : String(t || '').trim());

  // forms, lists, Gartic's QR: left to Gartic (its animations sit in a figure)
  const leftToGartic = (box) => !!box.querySelector('input, textarea, select, canvas, .list')
    || [...box.querySelectorAll('svg, img')].some((x) => !x.closest('figure') && !x.closest('button'));

  // what a popup says and offers, or null if it's one we leave to Gartic
  function read(w) {
    const box = w.querySelector('.content-inner');
    if (!box || leftToGartic(box)) return null;
    const title = box.querySelector('.title-popup h2');
    const buttons = [...box.querySelectorAll('.action-popup button')];
    if (!title && !buttons.length) return null;
    // moderation (_app, component iz): link = mod.garticphone.com/<language>/<modCode>, copied by its button
    const mod = box.querySelector('.moderation');
    const modProps = mod && ps.lobby.propsOf(mod, (x) => 'modCode' in x, 6);
    return {
      mod: modProps && modProps.modCode ? 'https://mod.garticphone.com/' + garticLanguage() + '/' + modProps.modCode : null,
      steps: mod ? [...box.querySelectorAll('.middle-popup p')].map((p) => p.textContent.trim().replace(/^\d+\s*-\s*/, '')).filter(Boolean) : null,
      copied: mod ? [...box.querySelectorAll('.action-popup i')].map((p) => p.textContent.trim()).join(' ') : '',
      title: title ? nice(title.textContent) : '',
      texts: [...box.querySelectorAll('.middle-popup p, .action-popup i')].map((p) => p.textContent.trim()).filter(Boolean),
      buttons: buttons.map((b) => ({ label: nice(b.textContent), disabled: !!b.disabled })),
      close: !!box.querySelector('.close'),
    };
  }

  const garticLanguage = () => {
    const t = window.__NEXT_DATA__ && window.__NEXT_DATA__.props && window.__NEXT_DATA__.props.pageProps && window.__NEXT_DATA__.props.pageProps.texts;
    return (t && t.app && t.app.code) || document.documentElement.lang || 'en';
  };
  let linkShown = false;

  function press(i) {
    const w = popWrapper;
    const b = w && [...w.querySelectorAll('.content-inner .action-popup button')][i];
    if (b && b.isConnected) b.click();
  }
  function close() {
    const c = popWrapper && popWrapper.querySelector('.content-inner .close');
    if (c) c.click();
  }

  function showPopup(w, info) {
    const key = JSON.stringify(info) + linkShown;
    if (w === popWrapper && key === popKey) return;
    if (w !== popWrapper) linkShown = false;
    popWrapper = w;
    popKey = key;
    if (info.steps) { showModeration(info); return; }
    const last = info.buttons.length - 1;
    dialog.replaceChildren(
      el('div', { class: 'pop-head' },
        el('h2', null, info.title),
        info.close ? el('button', { class: 'btn square small', title: ps.t('common.close'), 'aria-label': ps.t('common.close'), onclick: close }, icon('close')) : null),
      el('div', { class: 'pop-body' }, info.texts.map((t) => el('p', null, t))),
      el('div', { class: 'pop-actions' }, info.buttons.map((b, i) =>
        el('button', { class: 'btn ' + (i === last ? 'main' : 'line'), disabled: b.disabled, onclick: () => press(i) }, b.label))));
    dialog.parentNode.classList.remove('hidden');
  }

  // the link stays blurred until asked: whoever has it is a moderator, and it may be on stream
  function showModeration(info) {
    dialog.replaceChildren(
      el('div', { class: 'pop-head' },
        el('h2', null, info.title),
        info.close ? el('button', { class: 'btn square small', title: ps.t('common.close'), 'aria-label': ps.t('common.close'), onclick: close }, icon('close')) : null),
      el('div', { class: 'pop-body' },
        el('ol', { class: 'pop-steps' }, info.steps.map((t) => el('li', null, t))),
        info.mod ? el('div', { class: 'pop-link' + (linkShown ? ' shown' : '') },
          el('code', null, info.mod),
          el('button', { class: 'btn square small', title: ps.t(linkShown ? 'mod.hideLink' : 'mod.showLink'), 'aria-label': ps.t(linkShown ? 'mod.hideLink' : 'mod.showLink'), onclick: () => { linkShown = !linkShown; popKey = ''; tick(); } }, icon(linkShown ? 'eyeOff' : 'eye'))) : null),
      el('div', { class: 'pop-actions' },
        el('span', { class: 'muted grow' }, info.copied),
        info.buttons.map((b, i) => el('button', { class: 'btn main', disabled: b.disabled, onclick: () => press(i) }, icon('copy'), b.label))));
    dialog.parentNode.classList.remove('hidden');
  }

  function hidePopup() {
    if (!popWrapper) return;
    popWrapper = null;
    popKey = '';
    dialog.parentNode.classList.add('hidden');
  }

  // ----- countdown -----

  function gameLine() {
    const L = ps.lobby;
    if (!L.here()) return '';
    const mode = L.mode();
    const game = ((L.catalog().games || []).find((g) => g.mode === mode) || {}).name || '';
    const n = L.players().filter((u) => !u.empty).length;
    return game ? ps.t('countdown.info', { game, n }) : '';
  }

  function showCount() {
    if (!count.started) {
      count.started = performance.now();
      count.info.textContent = gameLine();
    }
    const t = (performance.now() - count.started) / 1000;
    const n = 3 - Math.floor(t);
    const text = n > 0 ? String(n) : ps.t('countdown.go');
    if (count.num.textContent !== text) {
      count.num.textContent = text;
      count.num.classList.toggle('go', n <= 0);
    }
    count.bar.style.width = Math.min(100, (t / 3.5) * 100) + '%';
    count.root.classList.remove('hidden');
  }

  function hideCount() {
    if (!count.started) return;
    count.started = 0;
    count.root.classList.add('hidden');
  }

  // ----- each look -----

  function tick() {
    if (!layer) return;
    const on = ps.studio('studioPopups');
    let countdown = null, popup = null, info = null;
    for (const w of document.querySelectorAll('.popup-wrapper')) {
      if (!on || !live(w)) { w.removeAttribute(MARK); continue; }
      if (isCountdown(w)) { countdown = w; w.setAttribute(MARK, ''); continue; }
      const r = read(w);
      if (r) { popup = w; info = r; w.setAttribute(MARK, ''); } else w.removeAttribute(MARK);
    }
    if (countdown) showCount(); else hideCount();
    if (popup) showPopup(popup, info); else hidePopup();
  }

  ps.on('start', () => {
    dialog = el('div', { class: 'pop', role: 'dialog', 'aria-modal': 'true' });
    const scrim = el('div', { class: 'pop-layer hidden' }, dialog);
    count = {
      started: 0,
      num: el('b', { class: 'cd-num' }),
      info: el('span'),
      bar: el('i'),
    };
    count.root = el('div', { class: 'countdown hidden', role: 'status' },
      el('div', { class: 'bar' },
        el('div', { class: 'brand' }, el('img', { class: 'logo', src: ps.logo, alt: '' }), ps.name),
        el('div', { class: 'divider' }),
        el('div', { class: 'lb-title' }, el('b', null, ps.t('countdown.title')), count.info)),
      el('div', { class: 'cd-desk' },
        el('div', { class: 'cd-paper' }, count.num, el('span', { class: 'cd-note' }, ps.t('countdown.ready')), el('span', { class: 'cd-bar' }, count.bar))));
    layer = el('div', { class: 'pop-root' }, count.root, scrim);
    ps.ui.frame().append(layer);
    setInterval(ps.safe('popups', tick), 120);
    window.addEventListener('keydown', (e) => {
      if (!popWrapper || e.key !== 'Escape' || ps.elsewhere(e)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      close();
    }, true);
  });
  ps.on('language', () => { popKey = ''; if (count) count.root.querySelector('.cd-note').textContent = ps.t('countdown.ready'); });

  ps.popups = {
    tick,
    // a Gartic popup on screen that we didn't redraw: Gartic's own must stay visible
    foreign: () => wrappers().some((w) => !w.hasAttribute(MARK)),
    // for health: is the popup on screen one we can read (or one we leave to Gartic on purpose)
    readable() {
      const w = wrappers().find((x) => !isCountdown(x));
      if (!w) return true;
      const box = w.querySelector('.content-inner');
      if (!box) return !w.textContent.trim();
      return !!read(w) || leftToGartic(box);
    },
    countdown: () => !!(count && count.started),
    open: () => !!popWrapper,
  };
})();
