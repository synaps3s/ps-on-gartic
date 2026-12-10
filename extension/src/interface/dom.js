// el('button', { class: 'btn', onclick: go }, 'Click me'), icon('pen')

(() => {
  const ps = window.PsOnGartic;
  const SVG = 'http://www.w3.org/2000/svg';

  function el(tag, props, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k.startsWith('on')) node.addEventListener(k.slice(2), ps.safe('interface', v));
      else if (k === 'class') node.className = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
      else if (k === 'value' || k === 'checked') node[k] = v;
      else node.setAttribute(k, v === true ? '' : v);
    }
    for (const c of children.flat(Infinity)) {
      if (c === null || c === undefined || c === false) continue;
      node.append(c instanceof Node ? c : document.createTextNode(String(c)));
    }
    return node;
  }

  function icon(name) {
    const svg = document.createElementNS(SVG, 'svg');
    for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', class: 'icon', 'aria-hidden': 'true' })) svg.setAttribute(k, v);
    svg.innerHTML = ps.icons[name] || ps.icons.close;
    return svg;
  }

  let host = null, root = null, frame = null;
  function mount() {
    if (root) return root;
    host = document.createElement('ps-on-gartic');
    root = host.attachShadow({ mode: 'open' });
    root.append(el('style', null, ps.styles.shadow + (ps.styles.garticLook || '')));
    frame = el('div', { class: 'ps' });
    root.append(frame);
    document.documentElement.append(host);
    const base = document.documentElement.dataset.psOnGarticBase || '';
    const page = el('style', { id: 'ps-on-gartic-page' }, ps.styles.page + (base ? ps.styles.fonts(base) : ''));
    if (!base) ps.log.warn('interface', 'Could not find the extension\'s fonts, using the system ones');
    (document.head || document.documentElement).append(page);
    theme();
    return root;
  }

  function theme() {
    if (!frame) return;
    const s = ps.settings;
    const t = ps.themes.resolve(s.get('theme'));
    for (const [k, v] of Object.entries(t.vars)) frame.style.setProperty('--' + k, v);
    frame.style.setProperty('--s', ps.styles.sizes[s.get('size')] || 1);
    frame.classList.toggle('light', t.light);
    frame.classList.toggle('theme-gartic', t.special === 'gartic');
    frame.style.setProperty('--gartic-desk', ps.styles.garticDesk);
    // the picture: behind the paper (the desk) or behind everything, never on the paper
    const bg = t.bg;
    frame.classList.toggle('bg-desk', !!bg && bg.where !== 'all');
    frame.classList.toggle('bg-all', !!bg && bg.where === 'all');
    if (bg) {
      frame.style.setProperty('--theme-size', bg.fit === 'fit' ? 'contain' : bg.fit === 'tile' ? 'calc(var(--s) * 360px) auto' : 'cover');
      frame.style.setProperty('--theme-repeat', bg.fit === 'tile' ? 'repeat' : 'no-repeat');
      const want = s.get('theme');
      ps.themes.picture(t.theme).then((url) => { if (frame && s.get('theme') === want) frame.style.setProperty('--theme-image', url ? 'url("' + url + '")' : 'none'); });
    } else frame.style.setProperty('--theme-image', 'none');
    ink(ps.controls.colour());
  }

  // --ink-edge: darker or lighter, so white or yellow still shows; --ink-text: readable on it
  let lastInk = '';
  function ink(hex) {
    if (!frame || !/^#[0-9a-f]{6}$/i.test(hex) || hex === lastInk) return;
    lastInk = hex;
    const n = parseInt(hex.slice(1), 16);
    const rgb = [n >> 16, (n >> 8) & 255, n & 255];
    const lum = (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255;
    const mix = (to, a) => rgb.map((c) => Math.round(c + (to - c) * a));
    const edge = lum > 0.55 ? mix(0, 0.5) : mix(255, 0.45);
    frame.style.setProperty('--ink', hex);
    frame.style.setProperty('--ink-edge', 'rgb(' + edge.join(',') + ')');
    frame.style.setProperty('--ink-text', lum > 0.55 ? '#161616' : '#ffffff');
  }
  ps.on('gartic-changed', () => ink(ps.controls.colour()));

  ps.on('settings', (k) => { if (['theme', 'size', 'customThemes', '*'].includes(k)) theme(); });

  // custom <select>; choices: [[value, name, note?, extra element?]]; a null value is a group title
  let openList = null;
  function closeList() {
    if (!openList) return;
    openList.list.remove();
    openList.button.setAttribute('aria-expanded', 'false');
    openList = null;
  }
  function showList(button, { label, choices, get, set, side }) {
    if (openList && openList.button === button) { closeList(); return; }
    closeList();
    const list = el('div', { class: 'pick-list', role: 'listbox', 'aria-label': label },
      choices.map(([value, text, note, extra]) => (value === null ? el('div', { class: 'pick-group' }, text) : el('button', {
        class: 'pick-item' + (get() === value ? ' on' : ''), role: 'option', 'aria-selected': String(get() === value),
        onclick: (ev) => { ev.stopPropagation(); closeList(); set(value); },
      }, el('span', null, text), note ? el('small', null, note) : null, extra || null))));
    const r = button.getBoundingClientRect();
    const at = side === 'right' ? { left: r.right + 6, top: r.top } : { left: r.left, top: r.bottom + 4 };
    Object.assign(list.style, { left: at.left + 'px', top: at.top + 'px', minWidth: (side === 'right' ? 0 : r.width) + 'px' });
    frame.append(list);
    const box = list.getBoundingClientRect();
    const W = document.documentElement.clientWidth, H = document.documentElement.clientHeight;
    if (box.right > W - 8) list.style.left = Math.max(8, W - 8 - box.width) + 'px';
    if (box.bottom > H - 8) list.style.top = Math.max(8, H - 8 - box.height) + 'px';
    button.setAttribute('aria-expanded', 'true');
    openList = { list, button };
  }

  // steady: as wide as its longest choice, so picking another moves nothing
  function picker({ label, choices, get, set, title, steady = false }) {
    const shown = el('span');
    const name = steady ? el('span', { class: 'pick-name steady' }, shown, ...choices.map(([, text]) => el('span', { class: 'pick-ghost', 'aria-hidden': 'true' }, text)))
      : el('span', { class: 'pick-name' });
    const button = el('button', { class: 'pick', 'aria-haspopup': 'listbox', 'aria-expanded': 'false', 'aria-label': label, title: title || label,
      onclick: (e) => { e.stopPropagation(); showList(button, { label, choices, get, set }); } }, name, icon('more'));
    button.refresh = () => {
      const now = choices.find(([value]) => value === get());
      (steady ? shown : name).textContent = now ? now[1] : '';
    };
    button.refresh();
    return button;
  }
  document.addEventListener('pointerdown', (e) => {
    const path = e.composedPath();
    if (openList && !path.includes(openList.list) && !path.includes(openList.button)) closeList();
  }, true);
  document.addEventListener('keydown', (e) => { if (openList && e.key === 'Escape' && !ps.elsewhere(e)) { e.stopPropagation(); closeList(); } }, true);

  // Gartic's sound button, with its icon showing whether the sound is on (null: can't tell)
  function soundButton(press, isOn) {
    const b = el('button', { class: 'btn square', onclick: () => { press(); setTimeout(b.sync, 80); } });
    let last;
    b.sync = () => {
      const on = isOn() !== false;
      if (on === last) return;
      last = on;
      b.replaceChildren(icon(on ? 'sound' : 'soundOff'));
      b.title = ps.t(on ? 'lobby.soundOff' : 'lobby.soundOn');
      b.setAttribute('aria-label', b.title);
    };
    b.sync();
    return b;
  }

  // a player's row: hidden from the stream or not (features/hidden.js), and the switch
  function hideButton(nick) {
    const on = ps.hidden.has(nick);
    const label = ps.t(on ? 'hidden.show' : 'hidden.hide', { name: nick });
    return el('span', { class: 'lb-hidebox' },
      on ? el('span', { class: 'lb-tag hidden-tag', title: ps.t('hidden.tag.note') }, ps.t('hidden.tag')) : null,
      el('button', { class: 'btn square small lb-hide' + (on ? ' on' : ''), title: label, 'aria-label': label, 'aria-pressed': String(on), onclick: (e) => { e.stopPropagation(); ps.hidden.toggle(nick); } }, icon(on ? 'eyeOff' : 'eye')));
  }

  // a countdown's colour by the part of the time left: green, yellow at half, red at the end
  const timeTint = (part) => 'hsl(' + Math.round(120 * Math.max(0, Math.min(1, part))) + ' 85% 52%)';

  // one of ours open over the page (window, list, popover, popup): Escape closes it first, before
  // it puts the hand down (zoom.js) or leaves a tool, whose listeners come first
  const opened = () => !!openList || document.documentElement.classList.contains('ps-window')
    || !!(ps.garticScreen && ps.garticScreen.popOpen()) || !!(ps.popups && ps.popups.open());

  // a bar wider than the window: its tighter look (.narrow), so nothing goes out of sight
  function fitBar(node) {
    if (!node || !node.clientWidth) return;
    node.classList.remove('narrow');
    if (node.scrollWidth > node.clientWidth + 1) node.classList.add('narrow');
  }

  ps.ui = { el, icon, mount, soundButton, hideButton, ink, picker, showList, closeList, opened, timeTint, fitBar, frame: () => frame, host: () => host };
})();
