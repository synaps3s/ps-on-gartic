// "This game" window (features/keep-drawings.js) and its bar on the non-drawing screens.

(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;

  const what = (k) => (k.kind === 'mine' ? ps.t('keep.mine', { turn: k.turn + 1 })
    : k.kind === 'theirs' ? ps.t('keep.theirs', { turn: k.turn + 1 })
      : k.by ? ps.t('keep.albumBy', { name: k.by }) : ps.t('keep.album'));

  function card(k) {
    const copied = el('span');
    return el('div', { class: 'kept' },
      el('img', { src: k.canvas.toDataURL('image/png'), alt: k.title || what(k) }),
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
      all.length ? el('div', { class: 'gallery' }, all.slice().reverse().map(card)) : el('div', { class: 'note' }, ps.t('keep.empty')),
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
    const thumbs = new WeakMap();
    const thumb = (k) => { if (!thumbs.has(k.canvas)) thumbs.set(k.canvas, k.canvas.toDataURL('image/png')); return thumbs.get(k.canvas); };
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
        all.length ? el('div', { class: 'al-thumbs' }, all.map((x, i) => el('button', { class: 'al-thumb' + (i === at ? ' on' : ''), title: x.title || what(x), 'aria-label': x.title || what(x), onclick: () => { at = i; draw(); } },
          el('img', { src: thumb(x), alt: '' })))) : null,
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

  ps.gallery = { open, build, update, section };
})();
