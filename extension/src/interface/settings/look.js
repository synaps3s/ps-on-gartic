// Settings › Look: Ps On Gartic's themes and your own (interface/themes.js), and the size.

(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;
  const s = ps.settings;
  const T = () => ps.themes;
  const COLOURS = ['bar', 'panel', 'desk', 'text', 'strong'];
  let note = '', noteTimer = 0;

  // a little drawing screen in the theme's colours, with its picture
  function preview(theme, big) {
    const r = theme ? { vars: T().colours(theme), bg: theme.bg && (theme.bg.link || T().resolve(theme.id).bg) ? theme.bg : null } : null;
    const v = r.vars;
    const box = el('div', { class: big ? 'theme-preview' : 'theme-look', style: { background: theme.base === 'gartic' ? ps.styles.garticDesk : v.desk } });
    if (r.bg) {
      const pic = el('div', { class: 'tp-pic' + (r.bg.where === 'all' ? '' : ' desk'), style: { backgroundSize: r.bg.fit === 'fit' ? 'contain' : r.bg.fit === 'tile' ? (big ? '140px auto' : '50px auto') : 'cover', backgroundRepeat: r.bg.fit === 'tile' ? 'repeat' : 'no-repeat' } });
      T().picture(theme).then((url) => { if (url) pic.style.backgroundImage = 'url("' + url + '")'; });
      box.append(pic);
    }
    box.append(el('div', { class: 'tp-grid' },
      el('i', { class: 'tp-top', style: { background: v.bar, color: v.text } }, big ? el('b', null, ps.name) : null, big ? el('span', { class: 'tp-done', style: { background: v.strong, color: v['on-strong'] } }, ps.t('bar.done')) : null),
      el('i', { class: 'tp-tools', style: { background: v.bar } }, big ? [0, 1, 2, 3].map((n) => el('em', { style: { background: n ? v.faint : v.strong } })) : null),
      el('i', { class: 'tp-desk' }, el('b', { class: 'tp-paper' })),
      el('i', { class: 'tp-side', style: { background: v.panel, color: v.text } }, big ? [el('small', null, ps.t('colour.title')), el('em', { style: { background: v.on } }), el('em', { style: { background: v.field } }), el('small', null, ps.t('layer.title')), el('em', { style: { background: v.field } })] : null)));
    return box;
  }

  function card(id) {
    const own = T().byId(id);
    const on = T().resolve(s.get('theme')).id === id;
    const theme = own || { id, name: '', base: id, c: {}, bg: null };
    return el('button', { class: 'theme-card' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: () => s.set('theme', id) },
      preview(theme, false),
      el('span', null, own ? own.name : ps.t('settings.theme.' + id), el('small', null, own ? ps.t(own.bg ? 'theme.yoursPicture' : 'theme.yours') : id === 'gartic' ? ps.t('settings.theme.special') : ps.name)));
  }

  function say(text, refresh) {
    note = text;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => { note = ''; refresh(); }, 2500);
    refresh();
  }

  function editor(f, theme, refresh) {
    const set = (patch) => T().save({ ...theme, ...patch });
    const setBg = (patch) => T().save({ ...theme, bg: { ...theme.bg, ...patch } });
    const colourRow = (k) => {
      // saved when the picker closes: redrawing the window while it's open would close it
      const chip = el('span', { class: 'colour-pick', style: { background: theme.c[k] } });
      const hexText = el('span', { class: 'muted hex' }, theme.c[k].toUpperCase());
      chip.append(el('input', { type: 'color', value: theme.c[k], 'aria-label': ps.t('theme.colour.' + k),
        oninput: (e) => { chip.style.background = e.target.value; hexText.textContent = e.target.value.toUpperCase(); },
        onchange: (e) => set({ c: { ...theme.c, [k]: e.target.value } }) }));
      return f.row(ps.t('theme.colour.' + k), ps.t('theme.colour.' + k + '.note'), el('span', { class: 'inline' }, chip, hexText));
    };
    const seg = (value, options, pick) => el('div', { class: 'seg' }, options.map(([v, label]) => el('button', { class: value === v ? 'on' : null, onclick: () => pick(v) }, label)));
    const slider = (k, min, max, unit) => el('span', { class: 'inline' },
      el('input', { type: 'range', min, max, value: theme.bg[k], onchange: (e) => setBg({ [k]: +e.target.value }), oninput: (e) => { e.target.nextSibling.textContent = e.target.value + unit; } }),
      el('span', { class: 'muted value' }, theme.bg[k] + unit));
    const file = el('input', { type: 'file', accept: 'image/*', class: 'hidden', onchange: async (e) => {
      const f0 = e.target.files[0];
      if (f0 && !(await T().setFile(theme.id, f0))) say(ps.t('theme.picture.tooBig'), refresh);
    } });
    const link = el('input', { type: 'text', class: 'text', placeholder: 'https://...', 'aria-label': ps.t('theme.picture.link'), onkeydown: (e) => e.stopPropagation() });
    const useLink = () => { const u = link.value.trim(); if (/^https?:\/\//.test(u)) setBg({ where: 'desk', fit: 'fill', dim: 20, blur: 0, see: 85, ...(theme.bg || {}), link: u }); };
    const paste = el('input', { type: 'text', class: 'text', placeholder: 'PSOG-THEME:...', 'aria-label': ps.t('theme.paste'), onkeydown: (e) => e.stopPropagation() });
    const bg = theme.bg;
    const name = el('input', { type: 'text', class: 'text', value: theme.name, 'aria-label': ps.t('theme.name'), maxlength: '40', onkeydown: (e) => e.stopPropagation(), onchange: (e) => set({ name: e.target.value.trim() || theme.name }) });

    return el('div', { class: 'theme-editor' },
      el('div', null,
        f.group(null,
          f.row(ps.t('theme.name'), null, name),
          f.row(ps.t('theme.base'), ps.t('theme.base.note'), seg(theme.base, [['dark', ps.t('settings.theme.dark')], ['light', ps.t('settings.theme.light')]],
            (v) => set({ base: v, c: COLOURS.reduce((o, k) => ({ ...o, [k]: ps.styles.themes[v][k] }), {}) })))),
        f.group(ps.t('theme.colours'), ...COLOURS.map(colourRow)),
        el('div', { class: 'theme-rule' }, icon('check'), ps.t('theme.rule')),
        f.group(ps.t('theme.picture'),
          f.row(ps.t('theme.picture.from'), ps.t(bg ? (bg.link ? 'theme.picture.isLink' : 'theme.picture.isFile') : 'theme.picture.none'),
            el('span', { class: 'inline wrap' }, file,
              el('button', { class: 'btn line', onclick: () => file.click() }, icon('picture'), ps.t('theme.picture.file')),
              bg ? el('button', { class: 'btn line danger', onclick: () => T().dropPicture(theme.id) }, ps.t('theme.picture.remove')) : null)),
          f.row(ps.t('theme.picture.link'), ps.t('theme.picture.link.note'), el('span', { class: 'inline' }, link, el('button', { class: 'btn line', onclick: useLink }, icon('link'), ps.t('theme.picture.use')))),
          bg ? [
            f.row(ps.t('theme.where'), ps.t('theme.where.note'), seg(bg.where, [['desk', ps.t('theme.where.desk')], ['all', ps.t('theme.where.all')]], (v) => setBg({ where: v }))),
            f.row(ps.t('theme.fit'), null, seg(bg.fit, [['fill', ps.t('theme.fit.fill')], ['fit', ps.t('theme.fit.fit')], ['tile', ps.t('theme.fit.tile')]], (v) => setBg({ fit: v }))),
            f.row(ps.t('theme.dim'), ps.t('theme.dim.note'), slider('dim', 0, 80, '%')),
            f.row(ps.t('theme.blur'), null, slider('blur', 0, 20, ' px')),
            bg.where === 'all' ? f.row(ps.t('theme.see'), ps.t('theme.see.note'), slider('see', 40, 100, '%')) : null,
          ] : null),
        f.group(ps.t('theme.share'),
          f.row(ps.t('theme.copy'), ps.t('theme.copy.note'), el('button', { class: 'btn line', onclick: () => navigator.clipboard.writeText(T().code(theme)).then(() => say(ps.t('theme.copied'), refresh), () => {}) }, icon('copy'), ps.t('theme.copy'))),
          f.row(ps.t('theme.paste'), ps.t('theme.paste.note'), el('span', { class: 'inline' }, paste, el('button', { class: 'btn line', onclick: () => { if (!T().fromCode(paste.value)) say(ps.t('theme.paste.bad'), refresh); } }, ps.t('theme.paste.go')))),
          f.row(ps.t('theme.delete'), null, el('button', { class: 'btn line danger', onclick: () => T().remove(theme.id) }, icon('trash'), ps.t('theme.delete')))),
        note ? el('div', { class: 'note' }, note) : null),
      el('div', { class: 'theme-side' }, preview(theme, true), el('p', { class: 'muted' }, ps.t('theme.preview.note'))));
  }

  ps.settingsWindow.add({
    id: 'look', icon: 'look', title: 'settings.look',
    build: (f, refresh) => {
      const current = T().byId(s.get('theme'));
      return [
        f.head(ps.t('settings.look'), ps.t('settings.look.note')),
        f.group(ps.t('settings.theme'), el('div', { class: 'cards' },
          ['dark', 'light', 'gartic', ...T().own().map((t) => t.id)].map(card),
          el('button', { class: 'theme-card new', onclick: () => T().create(s.get('theme')) }, icon('plus'), el('span', null, ps.t('theme.new'), el('small', null, ps.t('theme.new.note')))))),
        current ? editor(f, current, refresh)
          : el('p', { class: 'note' }, ps.t('theme.builtIn.note')),
        f.group(ps.t('settings.size'),
          f.row(ps.t('settings.size'), ps.t('settings.size.note'),
            el('div', { class: 'choices' }, ['S', 'M', 'L', 'XL'].map((k) => f.choice('size', k, k)))),
          el('div', { class: 'size-sample', style: { fontSize: 15 * ps.styles.sizes[s.get('size')] + 'px' } }, ps.t('settings.size.sample'))),
      ];
    },
  });
})();
