// The Palettes window: yours to make and change (up to 64 colours), the ready-made ones to look
// at or copy. features/palettes.js keeps them.

(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;
  const P = () => ps.palettes;
  let editing = null;
  let note = '', noteTimer = 0, win = null;

  const go = (id) => { editing = id; if (win) win.refresh(); };
  const strip = (c) => el('span', { class: 'pal-strip' }, c.slice(0, 24).map((x) => el('i', { style: { background: x } })));
  const say = (t) => { note = t; clearTimeout(noteTimer); noteTimer = setTimeout(() => { note = ''; if (win) win.refresh(); }, 2200); if (win) win.refresh(); };

  function item(p) {
    return el('button', { class: 'pal-item' + (p.id === editing ? ' on' : ''), onclick: () => { editing = p.id; win.refresh(); } },
      el('b', null, P().nameOf(p)), el('small', null, String(p.c.length)), strip(p.c));
  }

  function editor(p) {
    const f = ps.form;
    const save = (patch) => P().save({ ...p, ...patch });
    const cells = p.c.map((c, i) => el('span', { class: 'pal-cell', style: { background: c }, title: c },
      el('input', { type: 'color', value: c.toLowerCase(), 'aria-label': c, onchange: (e) => { const next = p.c.slice(); next[i] = e.target.value; save({ c: next }); } }),
      el('button', { class: 'pal-x', title: ps.t('palette.remove'), 'aria-label': ps.t('palette.remove'), onclick: (e) => { e.stopPropagation(); save({ c: p.c.filter((_, j) => j !== i) }); } }, icon('close'))));
    const paste = el('textarea', { class: 'lb-textarea pal-paste', placeholder: '#ff004d #29adff #ffec27', onkeydown: (e) => e.stopPropagation() });
    const name = el('input', { type: 'text', class: 'text', value: p.name, maxlength: '40', 'aria-label': ps.t('palette.name'), onkeydown: (e) => e.stopPropagation(), onchange: (e) => save({ name: e.target.value.trim() || p.name }) });
    const full = p.c.length >= P().MAX;
    const now = ps.controls.colour();
    return [
      el('h2', { class: 'pal-title' }, p.name), el('p', { class: 'muted' }, ps.t('palette.edit.note', { max: P().MAX })),
      f.group(null, f.row(ps.t('palette.name'), null, name)),
      f.group(null, el('div', { class: 'pal-grid' }, cells,
        full ? null : el('button', { class: 'pal-cell add', title: ps.t('palette.add'), 'aria-label': ps.t('palette.add'), onclick: () => save({ c: [...p.c, '#888888'] }) }, icon('plus'))),
      el('div', { class: 'muted pal-count' }, ps.t('palette.count', { n: p.c.length, max: P().MAX }))),
      f.group(null,
        f.row(ps.t('palette.addNow'), now, el('button', { class: 'btn line', disabled: full, onclick: () => save({ c: [...p.c, now] }) }, el('span', { class: 'chip', style: { background: now } }), ps.t('palette.addIt'))),
        el('div', { class: 'pal-paste-row' }, el('div', null, el('b', null, ps.t('palette.paste')), el('small', null, ps.t('palette.paste.note'))),
          el('div', { class: 'inline' }, paste, el('button', { class: 'btn line', onclick: () => {
            const found = P().parse(paste.value);
            const before = p.c.length;
            const next = P().save({ ...p, c: [...p.c, ...found] });
            say(ps.t('palette.pasted', { n: next.c.length - before }));
          } }, ps.t('palette.paste.go'))))),
      f.group(null,
        f.row(ps.t('palette.share'), ps.t('palette.share.note'), el('button', { class: 'btn line', onclick: () => navigator.clipboard.writeText(P().code(p)).then(() => say(ps.t('palette.copied')), () => {}) }, icon('copy'), ps.t('palette.copy'))),
        f.row(ps.t('palette.delete'), null, el('button', { class: 'btn line danger', onclick: () => { P().remove(p.id); go(null); } }, icon('trash'), ps.t('palette.delete')))),
      note ? el('div', { class: 'note' }, note) : null,
    ];
  }

  function viewer(p) {
    return [
      el('h2', { class: 'pal-title' }, P().nameOf(p)),
      el('p', { class: 'muted' }, (p.by ? ps.t('palette.by', { name: p.by }) + ' ' : '') + ps.t('palette.ready.note', { n: p.c.length })),
      el('div', { class: 'group-box' }, el('div', { class: 'group' }, el('div', { class: 'pal-grid' }, p.c.map((c) => el('span', { class: 'pal-cell still', style: { background: c }, title: c }))))),
      el('div', { class: 'inline' },
        el('button', { class: 'btn line', onclick: () => { ps.settings.set('palette', p.id); } }, icon('check'), ps.t('palette.use')),
        el('button', { class: 'btn main', onclick: () => go(P().create(p.id).id) }, icon('plus'), ps.t('palette.makeMine'))),
    ];
  }

  function body() {
    const own = P().own();
    if (!editing || !P().byId(editing)) editing = own[0] ? own[0].id : P().ready()[0].id;
    const p = P().byId(editing);
    const paste = el('input', { type: 'text', class: 'text', placeholder: 'PSOG-PALETTE:...', 'aria-label': ps.t('palette.pasteCode'), onkeydown: (e) => e.stopPropagation() });
    return el('div', { class: 'pal-window' },
      el('div', { class: 'pal-list' },
        el('div', { class: 'pick-group' }, ps.t('palette.group.yours')),
        own.map(item),
        el('button', { class: 'pal-item new', onclick: () => go(P().create(null).id) }, icon('plus'), el('b', null, ps.t('palette.new'))),
        el('div', { class: 'pal-code' }, paste, el('button', { class: 'btn line small', onclick: () => { const made = P().fromCode(paste.value); if (made) go(made.id); else say(ps.t('palette.pasteCode.bad')); } }, ps.t('palette.pasteCode.go'))),
        P().READY.map((g) => [el('div', { class: 'pick-group' }, ps.t('palette.group.' + g.group)), g.list.map(item)])),
      el('div', { class: 'pal-body' }, P().isOwn(p.id) ? editor(p) : viewer(p)));
  }

  function open(id) {
    if (id) editing = id;
    win = ps.windows.show({ title: ps.t('palette.title'), iconName: 'palette', body, wide: true, onClose: () => { win = null; } });
  }

  ps.on('settings', (k) => { if ((k === 'customPalettes' || k === 'palette' || k === '*') && win) win.refresh(); });

  ps.paletteWindow = { open, strip };
})();
