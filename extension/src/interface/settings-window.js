// Sections live in interface/settings/ and register with add().

(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;
  const s = ps.settings;

  const sections = [];
  let current = 'look';
  let win = null;

  const form = {
    head: (title, note) => el('div', { class: 'section-head' }, el('h2', { class: 'section-title' }, title), note ? el('p', null, note) : null),
    group: (title, ...rows) => el('div', { class: 'group-box' }, title ? el('div', { class: 'group-title' }, title) : null, el('div', { class: 'group' }, rows)),
    row: (title, note, control) => el('div', { class: 'row' }, el('div', null, el('b', null, title), note ? el('small', null, note) : null), control),
    toggle: (key, label) => el('button', {
      class: 'switch' + (s.get(key) ? ' on' : ''), role: 'switch', 'aria-checked': String(!!s.get(key)), 'aria-label': label,
      // the Gartic look shows them as Gartic's two-way switches, with these words
      'data-off': ps.t('turns.off'), 'data-on': ps.t('turns.on'),
      onclick: () => s.set(key, !s.get(key)),
    }, el('i')),
    choice: (key, value, label, extra) => el('button', {
      class: 'choice' + (s.get(key) === value ? ' on' : '') + (extra ? ' ' + extra : ''),
      'aria-pressed': String(s.get(key) === value),
      onclick: () => s.set(key, value),
    }, label),
    select: (key, options, label) => el('select', { 'aria-label': label, onchange: (e) => s.set(key, e.target.value) },
      options.map(([value, name]) => el('option', { value, selected: s.get(key) === value }, name))),
  };

  function body() {
    const section = sections.find((x) => x.id === current) || sections[0];
    const nav = el('nav', { class: 'settings-nav', 'aria-label': ps.t('settings.title') },
      sections.map((x) => el('button', {
        class: 'nav-item' + (x.id === section.id ? ' on' : ''),
        'aria-current': x.id === section.id ? 'page' : null,
        onclick: () => {
          current = x.id;
          win.refresh();
          // a new page starts at its top
          for (const e of win.shade.querySelectorAll('.window-body, .settings-body')) e.scrollTop = 0;
        },
      }, icon(x.icon), ps.t(x.title))),
      el('div', { class: 'nav-foot' }, ps.name + ' ' + ps.version));
    const content = el('div', { class: 'settings-body' });
    content.append(...[].concat(section.build(form, () => win && win.refresh())).filter((x) => x !== null && x !== undefined && x !== false));
    return el('div', { class: 'settings' }, nav, content);
  }

  ps.settingsWindow = {
    // { id, icon, title, build(form, refresh) }
    add: (section) => sections.push(section),
    open(id) {
      if (id) current = id;
      win = ps.windows.show({ title: ps.t('settings.title'), iconName: 'settings', body, wide: true, onClose: () => { win = null; ps.emit('settings-closed'); } });
    },
    section: () => current,
    isOpen: () => !!win,
  };
  ps.form = form;

  ps.on('settings', () => { if (win) win.refresh(); });
  ps.on('language', () => { if (win) ps.settingsWindow.open(current); });
})();
