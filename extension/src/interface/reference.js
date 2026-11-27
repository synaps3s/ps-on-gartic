// A picture to look at while you draw. It floats in its own window that
// you can move, resize and close, and only you can see it. It never goes
// into your drawing: Ps On Gartic has no way to put a picture in there.

(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;

  let box = null, picture = null;
  let drag = null;

  function load() {
    const input = el('input', { type: 'file', accept: 'image/*', onchange: () => {
      const file = input.files && input.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => { picture = reader.result; ps.log.info('reference', 'Picture loaded (' + Math.round(file.size / 1024) + ' KB)'); update(); };
      reader.readAsDataURL(file);
    } });
    input.click();
  }

  function grab(mode) {
    return (e) => {
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}
      drag = { mode, x: e.clientX, y: e.clientY, start: { ...ps.settings.get('reference') } };
    };
  }
  function move(e) {
    if (!drag) return;
    const r = { ...drag.start };
    if (drag.mode === 'move') { r.x = Math.max(0, r.x + e.clientX - drag.x); r.y = Math.max(0, r.y + e.clientY - drag.y); }
    else r.w = Math.max(200, Math.min(900, r.w + e.clientX - drag.x));
    box.style.left = r.x + 'px'; box.style.top = r.y + 'px'; box.style.width = r.w + 'px';
    drag.now = r;
  }
  function drop() {
    if (drag && drag.now) ps.settings.set('reference', drag.now);
    drag = null;
  }

  function build() {
    box = el('div', { class: 'float', role: 'dialog', 'aria-label': ps.t('reference.title') });
    update();
    return box;
  }

  function update() {
    if (!box) return;
    const r = ps.settings.get('reference');
    Object.assign(box.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px' });
    box.replaceChildren(
      el('div', { class: 'float-head' },
        el('button', { class: 'float-drag', 'aria-label': ps.t('reference.move'), onpointerdown: grab('move'), onpointermove: move, onpointerup: drop },
          icon('picture'), el('b', null, ps.t('reference.title')), el('small', null, ps.t('reference.onlyYou'))),
        picture ? el('button', { class: 'btn small', title: ps.t('reference.change'), 'aria-label': ps.t('reference.change'), onclick: load }, icon('picture')) : null,
        el('button', { class: 'btn small', 'aria-label': ps.t('common.close'), onclick: () => ps.settings.set('reference', { ...r, open: false }) }, icon('close'))),
      picture
        ? el('img', { src: picture, alt: ps.t('reference.title'), draggable: 'false' })
        : el('div', { class: 'float-empty' }, ps.t('reference.empty'), el('button', { class: 'btn line', onclick: load }, icon('picture'), ps.t('reference.load'))),
      el('button', { class: 'float-size', 'aria-label': ps.t('reference.resize'), onpointerdown: grab('size'), onpointermove: move, onpointerup: drop },
        el('span', { 'aria-hidden': 'true' }, '◢')));
  }

  ps.on('settings', (k) => { if (k === 'reference' || k === '*') update(); });

  ps.reference = { build, update };
})();
