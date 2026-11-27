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
    const spec = ps.icons[name] || ps.icons.close;
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', spec.d);
    path.setAttribute('fill', spec.fill ? 'currentColor' : 'none');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '1.8');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    svg.append(path);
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
