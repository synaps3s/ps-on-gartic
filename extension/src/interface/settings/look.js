// Settings › Look: Ps On Gartic's themes and your own (interface/themes.js, theme-fx.js), and the size.

(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;
  const s = ps.settings;
  const T = () => ps.themes;
  const FX = () => ps.themeFx;
  const COLOURS = ['bar', 'panel', 'desk', 'text', 'strong'];
  const PREVIEW_RADII = { square: 1, round: 3, soft: 5, pill: 999 };
  let note = '', noteTimer = 0;
  let linkFor = null; // the place whose link box is open

  // a picture, GIF or video filling a part of the preview
  function media(ref, url) {
    if (ref.kind === 'video') return el('video', { class: 'tp-fx', src: url, muted: true, loop: true, autoplay: true, playsInline: true, style: { opacity: (ref.op || 100) / 100, objectFit: ref.fit === 'contain' ? 'contain' : 'cover' } });
    return el('i', { class: 'tp-fx', style: { opacity: (ref.op || 100) / 100, backgroundImage: 'url("' + url + '")', backgroundSize: ref.fit === 'contain' ? 'contain' : ref.fit === 'tile' ? 'auto 100%' : 'cover', backgroundRepeat: ref.fit === 'tile' ? 'repeat' : 'no-repeat' } });
  }
  function withFx(part, ref) {
    if (!ref) return part;
    FX().urlOf(ref).then((url) => { if (url) part.prepend(media(ref, url)); });
    return part;
  }

  // a little drawing screen in the theme's colours, looks and animations
  function preview(theme, big) {
    const v = T().colours(theme);
    const st = FX().style(theme);
    const fx = theme.fx || {};
    const glow = st.glowColour || v.strong;
    const r = PREVIEW_RADII[st.corners] || 3;
    const box = el('div', { class: (big ? 'theme-preview' : 'theme-look') + (st.pulse && st.glow !== 'off' ? ' tp-pulse' : ''),
      style: { background: theme.base === 'gartic' ? ps.styles.garticDesk : v.desk } });
    box.style.setProperty('--glow', glow);
    const bg = theme.bg && (theme.bg.link || theme.bg.file || T().resolve(theme.id).bg) ? theme.bg : null;
    if (bg) {
      const pic = el('div', { class: 'tp-pic' + (bg.where === 'all' ? '' : ' desk'), style: { backgroundSize: bg.fit === 'fit' ? 'contain' : bg.fit === 'tile' ? (big ? '140px auto' : '50px auto') : 'cover', backgroundRepeat: bg.fit === 'tile' ? 'repeat' : 'no-repeat', filter: 'blur(' + ((bg.blur || 0) / 3) + 'px) brightness(' + (1 - (bg.dim || 0) / 100) + ')' } });
      if (bg.kind === 'video' || bg.animated) FX().urlOf(bg).then((url) => { if (url) pic.append(media({ kind: bg.kind, fit: bg.fit === 'fit' ? 'contain' : 'cover', op: 100 }, url)); });
      else T().picture(theme).then((url) => { if (url) pic.style.backgroundImage = 'url("' + url + '")'; });
      box.append(pic);
    }
    const line = st.lines ? '1px solid ' + v.line : '0';
    const shade = st.shadow ? '0 3px 8px -2px rgba(0,0,0,.6)' : 'none';
    const see = bg && bg.where === 'all';
    const bar = see ? v.bar : v['bar-solid'] || v.bar;
    const lit = '0 0 0 1px ' + glow + ', 0 0 7px 1px ' + glow;
    const tool = (on) => {
      const look = { borderRadius: r + 'px', background: v.faint, opacity: 0.55 };
      if (on) {
        Object.assign(look, { opacity: 1, background: v.on, boxShadow: 'inset 0 0 0 1px ' + v.text });
        if (st.pick === 'fill') look.boxShadow = 'none';
        if (st.pick === 'outline') look.background = 'transparent';
        if (st.pick === 'glow') Object.assign(look, { background: 'transparent', boxShadow: 'inset 0 0 0 1px ' + glow + ', 0 0 6px ' + glow });
        if (st.glow !== 'off') look.boxShadow = lit;
      }
      const t = el('em', { class: on ? 'tp-on' : null, style: look });
      return on ? withFx(t, fx.tool) : t;
    };
    const done = big ? withFx(el('span', { class: 'tp-done' + (st.glow !== 'off' ? ' tp-lit' : ''), style: { background: v.strong, color: v['on-strong'], borderRadius: r + 'px', boxShadow: st.glow !== 'off' ? lit : 'none' } }, ps.t('bar.done')), fx.done) : null;
    box.append(el('div', { class: 'tp-grid' + (big ? ' big' : '') },
      withFx(el('i', { class: 'tp-top', style: { background: bar, color: v.text, borderBottom: line, boxShadow: shade } }, big ? el('b', null, ps.name) : null, done), fx.top),
      withFx(el('i', { class: 'tp-opts', style: { background: bar, color: v.muted, borderBottom: line, boxShadow: shade } }, big ? [el('small', null, ps.t('theme.fx.slot.options')), el('em', { style: { background: v.field, borderRadius: r + 'px' } })] : null), fx.options),
      withFx(el('i', { class: 'tp-tools', style: { background: bar, borderRight: line, boxShadow: shade } }, big ? [0, 1, 2, 3, 4].map((n) => tool(n === 0)) : null), fx.tools),
      el('i', { class: 'tp-desk' }, el('b', { class: 'tp-paper' })),
      withFx(el('i', { class: 'tp-bottom', style: { background: bar, borderTop: line, boxShadow: shade } }, big ? [0, 1, 2].map(() => el('em', { style: { background: v.faint, borderRadius: r + 'px' } })) : null), fx.bottom),
      withFx(el('i', { class: 'tp-side', style: { background: see ? v.panel : v['panel-solid'] || v.panel, color: v.text, borderLeft: line, boxShadow: shade } },
        big ? [el('small', null, ps.t('colour.title')), el('em', { style: { background: v.on } }), el('em', { style: { background: v.field } }), el('small', null, ps.t('layer.title')), el('em', { style: { background: v.field } })] : null), fx.side)));
    if (big) box.style.fontFamily = { atkinson: '"Ps Atkinson", system-ui, sans-serif', system: 'system-ui, sans-serif', rounded: 'ui-rounded, "SF Pro Rounded", system-ui, sans-serif', serif: 'ui-serif, Georgia, serif', mono: 'ui-monospace, Menlo, monospace' }[st.font];
    return box;
  }

  function card(id) {
    const own = T().byId(id);
    const on = T().resolve(s.get('theme')).id === id;
    const theme = own || { id, name: '', base: id, c: {}, bg: null };
    const moving = own && (Object.keys(own.fx || {}).length || (own.bg && (own.bg.kind === 'video' || own.bg.animated)));
    return el('button', { class: 'theme-card' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: () => s.set('theme', id) },
      preview(theme, false),
      el('span', null, own ? own.name : ps.t('settings.theme.' + id), el('small', null, own ? ps.t(moving ? 'theme.yoursMoving' : own.bg ? 'theme.yoursPicture' : 'theme.yours') : id === 'gartic' ? ps.t('settings.theme.special') : ps.name)));
  }

  function say(text, refresh) {
    note = text;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => { note = ''; refresh(); }, 2500);
    refresh();
  }

  // the code, after saying which files stay on this computer
  function share(theme, refresh) {
    const copy = () => navigator.clipboard.writeText(T().code(theme)).then(() => say(ps.t('theme.copied'), refresh), () => {});
    const local = T().localFiles(theme);
    if (!local.length) { copy(); return; }
    ps.windows.show({
      title: ps.t('theme.local.title'), iconName: 'copy',
      body: () => [
        el('p', { class: 'explain' }, ps.t('theme.local.note')),
        el('ul', { class: 'local-list' }, local.map((slot) => el('li', null, ps.t(slot === 'desk' ? 'theme.picture' : slot === 'logo' ? 'theme.logo' : 'theme.fx.slot.' + slot)))),
        el('p', { class: 'explain' }, ps.t('theme.local.links')),
        el('div', { class: 'inline done-actions' },
          el('button', { class: 'btn line', onclick: () => ps.windows.close() }, ps.t('theme.local.cancel')),
          el('button', { class: 'btn main', onclick: () => { ps.windows.close(); copy(); } }, icon('copy'), ps.t('theme.local.copy'))),
      ],
    });
  }

  // a pasted theme with links: whose sites it loads from, before it's added and they're asked
  function addCode(text, refresh) {
    const d = T().readCode(text);
    if (!d) { say(ps.t('theme.paste.bad'), refresh); return; }
    const sites = T().sites(d);
    if (!sites.length) { T().fromCode(text); return; }
    ps.windows.show({
      title: ps.t('theme.links.title'), iconName: 'link',
      body: () => [
        el('p', { class: 'explain' }, ps.t('theme.links.note')),
        el('ul', { class: 'local-list' }, sites.map((h) => el('li', null, h))),
        el('p', { class: 'explain' }, ps.t('theme.links.see')),
        el('div', { class: 'inline done-actions' },
          el('button', { class: 'btn line', onclick: () => ps.settingsWindow.open('look') }, ps.t('theme.local.cancel')),
          el('button', { class: 'btn main', onclick: () => { T().fromCode(text); ps.settingsWindow.open('look'); } }, icon('check'), ps.t('theme.paste.go'))),
      ],
    });
  }

  function editor(f, theme, refresh) {
    const set = (patch) => T().save({ ...theme, ...patch });
    const setBg = (patch) => T().save({ ...theme, bg: { ...theme.bg, ...patch } });
    const st = FX().style(theme);
    const setStyle = (patch) => set({ style: { ...st, ...patch } });
    const setFx = (slot, ref) => { const fx = { ...(theme.fx || {}) }; if (ref) fx[slot] = ref; else delete fx[slot]; set({ fx }); FX().tidy(); };

    const colourInput = (value, label, save) => {
      // saved when the picker closes: redrawing the window while it's open would close it
      const chip = el('span', { class: 'colour-pick', style: { background: value } });
      const hexText = el('span', { class: 'muted hex' }, value.toUpperCase());
      chip.append(el('input', { type: 'color', value, 'aria-label': label,
        oninput: (e) => { chip.style.background = e.target.value; hexText.textContent = e.target.value.toUpperCase(); },
        onchange: (e) => save(e.target.value) }));
      return el('span', { class: 'inline' }, chip, hexText);
    };
    const colourRow = (k) => f.row(ps.t('theme.colour.' + k), ps.t('theme.colour.' + k + '.note'),
      colourInput(theme.c[k], ps.t('theme.colour.' + k), (c) => set({ c: { ...theme.c, [k]: c } })));
    const seg = (value, options, pick) => el('div', { class: 'seg' }, options.map(([v, label, look]) => el('button', { class: value === v ? 'on' : null, style: look || null, onclick: () => pick(v) }, label)));
    const yesNo = (value, pick) => seg(value, [[true, ps.t('common.yes')], [false, ps.t('common.no')]], pick);
    const slider = (k, min, max, unit) => el('span', { class: 'inline' },
      el('input', { type: 'range', min, max, value: theme.bg[k], onchange: (e) => setBg({ [k]: +e.target.value }), oninput: (e) => { e.target.nextSibling.textContent = e.target.value + unit; } }),
      el('span', { class: 'muted value' }, theme.bg[k] + unit));
    const file = el('input', { type: 'file', accept: 'image/*,video/*', class: 'hidden', onchange: async (e) => {
      const f0 = e.target.files[0];
      if (f0 && !(await T().setFile(theme.id, f0))) say(ps.t('theme.picture.tooBig'), refresh);
    } });
    const link = el('input', { type: 'text', class: 'text', placeholder: 'https://...', 'aria-label': ps.t('theme.picture.link'), onkeydown: (e) => e.stopPropagation() });
    const useLink = () => T().setLink(theme.id, link.value.trim());
    const logoFile = el('input', { type: 'file', accept: 'image/*', class: 'hidden', onchange: async (e) => {
      const f0 = e.target.files[0];
      if (f0 && !(await T().setLogoFile(theme.id, f0))) say(ps.t('theme.picture.tooBig'), refresh);
    } });
    const logoLink = el('input', { type: 'text', class: 'text', placeholder: 'https://...', 'aria-label': ps.t('theme.logo'), onkeydown: (e) => e.stopPropagation() });
    const logo = theme.logo && (theme.logo.link || theme.logo.file) ? theme.logo : null;
    const paste = el('input', { type: 'text', class: 'text', placeholder: 'PSOG-THEME:...', 'aria-label': ps.t('theme.paste'), onkeydown: (e) => e.stopPropagation() });
    const bg = theme.bg;
    const name = el('input', { type: 'text', class: 'text', value: theme.name, 'aria-label': ps.t('theme.name'), maxlength: '40', onkeydown: (e) => e.stopPropagation(), onchange: (e) => set({ name: e.target.value.trim() || theme.name }) });

    // one place of the screen: a file, a link, or nothing; how strong, how it fits
    const fxRow = (slot) => {
      const ref = (theme.fx || {})[slot];
      const small = slot === 'done' || slot === 'tool';
      const pickFile = el('input', { type: 'file', accept: small ? 'image/*' : 'image/*,video/*', class: 'hidden', onchange: async (e) => {
        const r = await FX().keep(e.target.files[0]).catch(() => null);
        if (!r) return;
        if (r.tooBig) { say(ps.t('theme.picture.tooBig'), refresh); return; }
        setFx(slot, { ...r, op: ref ? ref.op : 100, fit: ref ? ref.fit : 'cover' });
      } });
      const linkBox = el('input', { type: 'text', class: 'text', placeholder: 'https://...', 'aria-label': ps.t('theme.picture.link'), onkeydown: (e) => { e.stopPropagation(); if (e.key === 'Enter') useFxLink(); } });
      const useFxLink = () => {
        const u = linkBox.value.trim();
        if (!/^https?:\/\//.test(u)) return;
        if (small && FX().linkKind(u) === 'video') { say(ps.t('theme.fx.noVideo'), refresh); return; }
        linkFor = null;
        setFx(slot, { link: u, kind: FX().linkKind(u), op: ref ? ref.op : 100, fit: ref ? ref.fit : 'cover' });
      };
      const what = !ref ? ps.t('theme.picture.none') : ref.link ? ps.t('theme.fx.isLink') : ps.t(ref.kind === 'video' ? 'theme.fx.isVideo' : 'theme.fx.isFile');
      const rows = [f.row(ps.t('theme.fx.slot.' + slot), small ? ps.t('theme.fx.small') + ' ' + what : what,
        el('span', { class: 'inline wrap' }, pickFile,
          el('button', { class: 'btn line small', onclick: () => pickFile.click() }, icon('picture'), ps.t('theme.fx.file')),
          el('button', { class: 'btn line small' + (linkFor === slot ? ' on' : ''), onclick: () => { linkFor = linkFor === slot ? null : slot; refresh(); } }, icon('link'), ps.t('theme.fx.link')),
          ref ? el('button', { class: 'btn line small danger', 'aria-label': ps.t('theme.picture.remove'), title: ps.t('theme.picture.remove'), onclick: () => setFx(slot, null) }, icon('trash')) : null))];
      if (linkFor === slot) rows.push(el('div', { class: 'row fx-link' }, el('span', { class: 'inline field-use' }, linkBox, el('button', { class: 'btn line', onclick: useFxLink }, ps.t('theme.picture.use')))));
      if (ref) {
        rows.push(el('div', { class: 'row fx-more' }, el('span', { class: 'inline wrap' },
          el('span', { class: 'muted' }, ps.t('theme.fx.strength')),
          el('input', { type: 'range', min: '10', max: '100', step: '5', value: String(ref.op || 100), 'aria-label': ps.t('theme.fx.strength'),
            oninput: (e) => { e.target.nextSibling.textContent = e.target.value + '%'; }, onchange: (e) => setFx(slot, { ...ref, op: +e.target.value }) }),
          el('span', { class: 'muted value' }, (ref.op || 100) + '%'),
          seg(ref.fit || 'cover', [['cover', ps.t('theme.fit.fill')], ['contain', ps.t('theme.fit.fit')], ...(ref.kind === 'video' ? [] : [['tile', ps.t('theme.fit.tile')]])], (v) => setFx(slot, { ...ref, fit: v })))));
      }
      return rows;
    };

    const glowOn = st.glow !== 'off' || st.pick === 'glow';
    const FONT_LOOK = { atkinson: '"Ps Atkinson", sans-serif', system: 'system-ui, sans-serif', rounded: 'ui-rounded, "SF Pro Rounded", system-ui, sans-serif', serif: 'ui-serif, Georgia, serif', mono: 'ui-monospace, Menlo, monospace' };

    // the Gartic look keeps Gartic's shapes: only the colours and the picture count (interface/gartic-look.js)
    const locked = ps.garticLook();
    const lock = (g) => { if (locked && g) { g.classList.add('gk-locked'); g.setAttribute('inert', ''); } return g; };

    return el('div', { class: 'theme-editor' },
      el('div', null,
        f.group(null,
          f.row(ps.t('theme.name'), null, name),
          f.row(ps.t('theme.base'), ps.t('theme.base.note'), seg(theme.base, [['dark', ps.t('settings.theme.dark')], ['light', ps.t('settings.theme.light')]],
            (v) => set({ base: v, c: COLOURS.reduce((o, k) => ({ ...o, [k]: ps.styles.themes[v][k] }), {}) })))),
        f.group(ps.t('theme.colours'), ...COLOURS.map(colourRow)),

        locked ? el('div', { class: 'theme-rule gk-lock' }, icon('classic'), ps.t('gk.locked.theme')) : null,
        lock(f.group(ps.t('theme.looks'),
          f.row(ps.t('theme.corners'), null, seg(st.corners, ['square', 'round', 'soft', 'pill'].map((k) => [k, ps.t('theme.corners.' + k)]), (v) => setStyle({ corners: v }))),
          f.row(ps.t('theme.pick'), ps.t('theme.pick.note'), seg(st.pick, ['fill', 'outline', 'glow'].map((k) => [k, ps.t('theme.pick.' + k)]), (v) => setStyle({ pick: v }))),
          f.row(ps.t('theme.glow'), ps.t('theme.glow.note'), seg(st.glow, ['off', 'main', 'all'].map((k) => [k, ps.t('theme.glow.' + k)]), (v) => setStyle({ glow: v }))),
          glowOn ? f.row(ps.t('theme.glowColour'), ps.t('theme.glowColour.note'), colourInput(st.glowColour || T().colours(theme).strong, ps.t('theme.glowColour'), (c) => setStyle({ glowColour: c }))) : null,
          st.glow !== 'off' ? f.row(ps.t('theme.pulse'), ps.t('theme.pulse.note'), yesNo(st.pulse, (v) => setStyle({ pulse: v }))) : null,
          f.row(ps.t('theme.lines'), ps.t('theme.lines.note'), yesNo(st.lines, (v) => setStyle({ lines: v }))),
          f.row(ps.t('theme.shadow'), ps.t('theme.shadow.note'), yesNo(st.shadow, (v) => setStyle({ shadow: v }))),
          f.row(ps.t('theme.font'), null, seg(st.font, FX().FONTS.map((k) => [k, ps.t('theme.font.' + k), { fontFamily: FONT_LOOK[k] }]), (v) => setStyle({ font: v }))))),

        f.group(ps.t('theme.picture'),
          el('div', { class: 'theme-rule' }, icon('check'), ps.t('theme.rule')),
          f.row(ps.t('theme.picture.from'), ps.t(bg ? (bg.link ? 'theme.picture.isLink' : bg.kind === 'video' ? 'theme.fx.isVideo' : 'theme.picture.isFile') : 'theme.picture.none'),
            el('span', { class: 'inline wrap' }, file,
              el('button', { class: 'btn line', onclick: () => file.click() }, icon('picture'), ps.t('theme.picture.file')),
              bg ? el('button', { class: 'btn line danger', onclick: () => T().dropPicture(theme.id) }, ps.t('theme.picture.remove')) : null)),
          f.row(ps.t('theme.picture.link'), ps.t('theme.picture.link.note'), el('span', { class: 'inline field-use' }, link, el('button', { class: 'btn line', onclick: useLink }, icon('link'), ps.t('theme.picture.use')))),
          bg ? [
            f.row(ps.t('theme.where'), ps.t('theme.where.note'), seg(bg.where, [['desk', ps.t('theme.where.desk')], ['all', ps.t('theme.where.all')]], (v) => setBg({ where: v }))),
            f.row(ps.t('theme.fit'), null, seg(bg.fit, [['fill', ps.t('theme.fit.fill')], ['fit', ps.t('theme.fit.fit')], ...(bg.kind === 'video' ? [] : [['tile', ps.t('theme.fit.tile')]])], (v) => setBg({ fit: v }))),
            f.row(ps.t('theme.dim'), ps.t('theme.dim.note'), slider('dim', 0, 80, '%')),
            f.row(ps.t('theme.blur'), null, slider('blur', 0, 20, ' px')),
            bg.where === 'all' ? f.row(ps.t('theme.see'), ps.t('theme.see.note'), slider('see', 40, 100, '%')) : null,
          ] : null),

        f.group(ps.t('theme.logo'),
          f.row(ps.t('theme.logo'), ps.t('theme.logo.note') + ' ' + ps.t(logo ? (logo.link ? 'theme.picture.isLink' : 'theme.picture.isFile') : 'theme.picture.none'),
            el('span', { class: 'inline wrap' }, logoFile,
              el('button', { class: 'btn line', onclick: () => logoFile.click() }, icon('picture'), ps.t('theme.picture.file')),
              logo ? el('button', { class: 'btn line danger', onclick: () => T().dropLogo(theme.id) }, ps.t('theme.picture.remove')) : null)),
          f.row(ps.t('theme.picture.link'), null, el('span', { class: 'inline field-use' }, logoLink,
            el('button', { class: 'btn line', onclick: () => T().setLogoLink(theme.id, logoLink.value.trim()) }, icon('link'), ps.t('theme.picture.use'))))),

        lock(f.group(ps.t('theme.fx'),
          el('p', { class: 'group-note' }, ps.t('theme.fx.note')),
          ...FX().SLOTS.flatMap(fxRow))),

        lock(f.group(ps.t('theme.layout'),
          f.row(ps.t('theme.layout'), ps.t(theme.layout ? 'theme.layout.has' : 'theme.layout.none'),
            el('span', { class: 'inline wrap' },
              el('button', { class: 'btn line', onclick: () => { set({ layout: FX().layoutNow() }); say(ps.t('theme.layout.saved'), refresh); } }, icon('layout'), ps.t('theme.layout.save')),
              theme.layout ? el('button', { class: 'btn line danger', onclick: () => set({ layout: null }) }, ps.t('theme.picture.remove')) : null)))),

        f.group(ps.t('theme.share'),
          f.row(ps.t('theme.copy'), ps.t('theme.copy.note'), el('button', { class: 'btn line', onclick: () => share(theme, refresh) }, icon('copy'), ps.t('theme.copy'))),
          f.row(ps.t('theme.paste'), ps.t('theme.paste.note'), el('span', { class: 'inline field-use' }, paste, el('button', { class: 'btn line', onclick: () => addCode(paste.value, refresh) }, ps.t('theme.paste.go')))),
          f.row(ps.t('theme.delete'), null, el('button', { class: 'btn line danger', onclick: () => T().remove(theme.id) }, icon('trash'), ps.t('theme.delete')))),
        note ? el('div', { class: 'note' }, note) : null),
      el('div', { class: 'theme-side' }, preview(theme, true), el('p', { class: 'muted' }, ps.t(ps.garticLook() ? 'theme.preview.noteGartic' : 'theme.preview.note')),
        // Gartic's own screens in the Gartic look: its lobby with this theme's colours and logo (interface/gartic-paint.js)
        locked ? el('div', { class: 'gk-lobby', style: { marginTop: '14px', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 0 0 1px var(--line), 0 14px 30px -14px rgba(0,0,0,.6)' } }, ps.garticPaint.lobby(theme)) : null,
        locked ? el('p', { class: 'muted' }, ps.t('theme.lobby.note')) : null));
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
        f.group(ps.t('settings.fxStill.group'),
          f.row(ps.t('settings.fxStill'), ps.t('settings.fxStill.note'), f.toggle('fxStill', ps.t('settings.fxStill')))),
      ];
    },
  });
})();
