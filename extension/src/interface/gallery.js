// "This game" window (features/keep-drawings.js) and its bar on the non-drawing screens.

(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;

  const what = (k) => (k.kind === 'mine' ? ps.t('keep.mine', { turn: k.turn + 1 })
    : k.kind === 'theirs' ? ps.t('keep.theirs', { turn: k.turn + 1 })
      : k.by ? ps.t('keep.albumBy', { name: k.by }) : ps.t('keep.album'));

  // a picture of each kept drawing, made once
  const urls = new WeakMap();
  const url = (k) => { if (!urls.has(k.canvas)) urls.set(k.canvas, k.canvas.toDataURL('image/png')); return urls.get(k.canvas); };

  // one drawing big, the others a click or an arrow key away
  function view(list, i) {
    if (!list.length) return;
    let at = Math.max(0, Math.min(list.length - 1, i));
    let win = null;
    // built again on each step: the window keeps the keys (Esc, arrows) once its button is gone
    const go = (d) => { at = (at + d + list.length) % list.length; win.refresh(); win.shade.querySelector('.window').focus(); };
    const body = () => {
      const k = list[at], more = list.length > 1;
      const said = el('span', { class: 'muted' });
      return [
        el('div', { class: 'viewer' },
          more ? el('button', { class: 'btn viewer-go', title: ps.t('keep.prev'), 'aria-label': ps.t('keep.prev'), onclick: () => go(-1) }, icon('prev')) : null,
          el('div', { class: 'viewer-stage' }, el('img', { src: url(k), alt: k.title || what(k) })),
          more ? el('button', { class: 'btn viewer-go', title: ps.t('keep.next'), 'aria-label': ps.t('keep.next'), onclick: () => go(1) }, icon('next')) : null),
        el('div', { class: 'viewer-foot' },
          el('div', { class: 'kept-text' }, el('b', null, k.title || what(k)), k.title ? el('small', null, what(k)) : null),
          more ? el('span', { class: 'muted viewer-at' }, (at + 1) + ' / ' + list.length) : null,
          el('button', { class: 'btn line small', onclick: () => ps.keep.save(k) }, icon('save'), ps.t('keep.save')),
          el('button', { class: 'btn line small', onclick: async () => { said.textContent = (await ps.keep.copy(k)) ? ps.t('keep.copied') : ''; } }, icon('copy'), ps.t('keep.copy')),
          said),
      ];
    };
    win = ps.windows.show({ title: ps.t('keep.title'), iconName: 'album', body, wide: true });
    win.shade.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      e.stopPropagation();
      go(e.key === 'ArrowLeft' ? -1 : 1);
    });
  }

  function card(k, i, list) {
    const copied = el('span');
    return el('div', { class: 'kept' },
      el('button', { class: 'kept-open', title: ps.t('keep.open'), 'aria-label': ps.t('keep.open'), onclick: () => view(list, i) }, el('img', { src: url(k), alt: k.title || what(k) })),
      el('div', { class: 'kept-text' },
        el('b', null, k.title || what(k)),
        k.title ? el('small', null, what(k)) : null),
      el('div', { class: 'kept-actions' },
        el('button', { class: 'btn line small', onclick: () => ps.keep.save(k) }, icon('save'), ps.t('keep.save')),
        el('button', { class: 'btn line small', onclick: async () => { copied.textContent = (await ps.keep.copy(k)) ? ps.t('keep.copied') : ''; } },
          icon('copy'), ps.t('keep.copy')),
        copied));
  }

  function body() {
    const all = ps.keep.all();
    return [
      el('div', { class: 'gallery-head' },
        el('p', { class: 'explain' }, ps.t('keep.note')),
        all.length ? el('button', { class: 'btn main', onclick: () => ps.keep.saveAll() }, icon('save'), ps.t('keep.saveAll', { n: all.length })) : null),
      all.length ? el('div', { class: 'gallery' }, all.slice().reverse().map((k, i, list) => card(k, i, list))) : el('div', { class: 'note' }, ps.t('keep.empty')),
    ];
  }

  let win = null;
  function open() {
    win = ps.windows.show({ title: ps.t('keep.title'), iconName: 'album', body, onClose: () => { win = null; } });
  }
  ps.on('kept', () => { if (win) win.refresh(); });

  let bar = null;
  function build() {
    bar = el('div', { class: 'keeper hidden' });
    update();
    return bar;
  }

  function update() {
    if (!bar) return;
    const screen = ps.gartic.screen();
    const all = ps.keep.all();
    const now = screen === 'write' ? ps.keep.now() : null;
    const show = (screen === 'write' && !!now && !(ps.turnScreen && ps.turnScreen.on())) || (screen === 'book' && all.length > 0 && !(ps.albumScreen && ps.albumScreen.on()));
    bar.classList.toggle('hidden', !show);
    if (!show) return;
    const copied = el('span', { class: 'muted' });
    bar.replaceChildren(
      now ? el('button', { class: 'btn', onclick: () => ps.keep.save(now) }, icon('save'), ps.t('keep.saveThis')) : null,
      now ? el('button', { class: 'btn', onclick: async () => { copied.textContent = (await ps.keep.copy(now)) ? ps.t('keep.copied') : ''; } }, icon('copy'), ps.t('keep.copy')) : null,
      now ? copied : null,
      el('button', { class: 'btn', onclick: open }, icon('album'), ps.t('keep.button', { n: all.length })));
  }

  ps.on('kept', update);
  ps.on('screen', update);

  // This game as a panel section (album, sentence, describe, scores): thumbnails, save, copy, save all
  // filter: which kept drawings to show (streamer mode hides album pages not on stream yet)
  function section(filter = () => true) {
    const node = el('section', { class: 'al-keep' });
    let at = 0, key = '';
    function draw(force) {
      const all = ps.keep.all().filter(filter);
      const now = all.length + '|' + at;
      if (now === key && !force) return;
      key = now;
      if (at >= all.length) at = Math.max(0, all.length - 1);
      const k = all[at];
      const said = el('span', { class: 'muted' });
      node.replaceChildren(...[
        el('h2', null, icon('album'), ps.t('keep.title'), el('span', { class: 'aside' }, ps.t('album.keep.count', { n: all.length }))),
        all.length ? el('div', { class: 'al-thumbs' }, all.map((x, i) => el('button', { class: 'al-thumb' + (i === at ? ' on' : ''), title: x.title || what(x), 'aria-label': x.title || what(x), onclick: () => { at = i; draw(); view(all, i); } },
          el('img', { src: url(x), alt: '' })))) : null,
        el('div', { class: 'al-kept-what' }, k ? (k.title || what(k)) : ps.t('album.keep.none')),
        el('div', { class: 'al-kept-actions' },
          el('button', { class: 'btn line small', disabled: !k, onclick: () => ps.keep.save(k) }, icon('save'), ps.t('keep.save')),
          el('button', { class: 'btn line small', disabled: !k, onclick: async () => { said.textContent = (await ps.keep.copy(k)) ? ps.t('keep.copied') : ''; } }, icon('copy'), ps.t('keep.copy')),
          el('button', { class: 'btn line small', disabled: !all.length, onclick: () => ps.keep.saveAll() }, icon('save'), ps.t('keep.saveAll', { n: all.length })),
          said),
        el('p', { class: 'al-keep-note' }, ps.t('album.keep.note'))].filter(Boolean));
    }
    return { node, draw };
  }

  ps.gallery = { open, build, update, section, view };
})();
