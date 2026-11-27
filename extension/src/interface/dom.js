// Small helpers to build the interface without a framework.
//
//   el('button', { class: 'btn', onclick: go }, 'Click me')
//   icon('pen')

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
    const parts = ps.icons[name] || ps.icons.close;
    const svg = document.createElementNS(SVG, 'svg');
    for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', class: 'icon', 'aria-hidden': 'true', fill: 'none', stroke: 'currentColor',
      'stroke-width': '1.75', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })) svg.setAttribute(k, v);
    for (const [tag, attrs] of parts) {
      const part = document.createElementNS(SVG, tag);
      for (const [k, v] of Object.entries(attrs)) part.setAttribute(k, v);
      svg.append(part);
    }
    return svg;
  }

  // Our whole interface hangs off one element, in its own shadow root
  let host = null, root = null, frame = null;
  function mount() {
    if (root) return root;
    host = document.createElement('ps-on-gartic');
    root = host.attachShadow({ mode: 'open' });
    root.append(el('style', null, ps.styles.shadow));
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
    const colours = ps.styles.themes[s.get('theme')] || ps.styles.themes.dark;
    for (const [k, v] of Object.entries(colours)) frame.style.setProperty('--' + k, v);
    frame.style.setProperty('--accent', s.get('accent'));
    frame.style.setProperty('--s', ps.styles.sizes[s.get('size')] || 1);
  }

  ps.on('settings', (k) => { if (['theme', 'accent', 'size', '*'].includes(k)) theme(); });

  ps.ui = { el, icon, mount, frame: () => frame, host: () => host };
})();
