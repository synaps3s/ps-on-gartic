// The Gartic look with a theme of yours: Gartic's own screens (home, lobby, sentences, album, results)
// in its colours. Each colour of Gartic's stylesheets is written again by its part in Gartic's design;
// its texture (#__next) stays over the desk. A theme's logo goes in place of Gartic's.

(() => {
  const ps = window.PsOnGartic;
  const s = ps.settings;
  const ID = 'ps-gartic-paint';

  // ----- colours -----

  const parse = (v) => {
    let m = /^#([0-9a-f]{3,8})$/i.exec(v);
    if (m) {
      let h = m[1];
      if (h.length === 3 || h.length === 4) h = h.split('').map((x) => x + x).join('');
      if (h.length !== 6 && h.length !== 8) return null;
      const n = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
      return [...n, h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1];
    }
    m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i.exec(v);
    if (!m) return null;
    const a = m[4] == null ? 1 : /%$/.test(m[4]) ? parseFloat(m[4]) / 100 : +m[4];
    return [+m[1], +m[2], +m[3], a];
  };
  const hex = (rgb) => '#' + rgb.slice(0, 3).map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const x = parse(a), y = parse(b); return hex(x.map((v, i) => v + (y[i] - v) * Math.max(0, Math.min(1, t)))); };
  const css = (h, a) => { if (a >= 1) return h; const [r, g, b] = parse(h); return 'rgba(' + r + ', ' + g + ', ' + b + ', ' + +a.toFixed(3) + ')'; };
  function hsl([r, g, b]) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
    if (!d) return [0, 0, l];
    const sat = d / (1 - Math.abs(2 * l - 1));
    const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [(h * 60 + 360) % 360, sat, l];
  }
  const L = (h) => hsl(parse(h))[2];

  // Gartic's purples (build 7ZN9U), dark to light: the outlines' #201255, the page's #7454f9, the ink #e7dfff
  const PURPLE = [L('#201255'), L('#7454f9'), L('#e7dfff')];
  const BUTTON_TOP = L('#fbf6ff');
  // the notebook of the sentence and memory pages, as on our drawing screen (interface/gartic-look.js)
  const NOTEBOOK = { '#301a6b': 'book', '#5322a0': 'head', '#683dd1': 'headEdge', '#6e46d5': 'headLight', '#170557': 'stroke', '#1b0055': 'stroke', '#160c30': 'stroke' };
  // what a colour says on its own: right, wrong, waiting, the highlight, the illustrations' greens, the link blue
  const KEEP = new Set(['#37c491', '#c9143c', '#f7b500', '#ffd2dc', '#defff0', '#16563a', '#087f6e', '#cfffde', '#425fc1']);
  const WRITTEN = /^(color|fill|stroke|-webkit-text-fill-color|caret-color)$/;
  const EDGE = /^(border-.*color|outline-color|column-rule-color|text-decoration-color|-webkit-text-stroke-color|--.*border.*)$/;
  const BUTTON = /button|\.small\b/;
  // the lavender buttons' gradient, pressed, disabled and their edge, wherever they're used
  const LAVENDER = new Set(['#fbf6ff', '#e7d0ff', '#efe0ff', '#dbc6f2', '#c4b1d9', '#c1a6db', '#b499d1', '#d0c2e2', '#9687bf', '#a890e8']);

  // a light theme (dark text): Gartic's light cards stay light with the text on them, and the
  // titles' thick dark outline turns into a thin light one
  function roles(t) {
    const c = { ...t.vars, ...(t.theme.c || {}) };
    const light = L(c.text) < L(c.panel);
    return {
      light, surface: light ? mix(c.panel, '#ffffff', 0.7) : c.text, cardInk: light ? c.text : c.panel, halo: mix(c.panel, '#ffffff', 0.85),
      desk: c.desk, deskDark: mix(c.desk, '#000000', 0.3),
      edge: mix(c.panel, '#000000', 0.6), panel: c.panel, line: mix(c.panel, c.text, 0.35), text: c.text, strong: c.strong, onStrong: c['on-strong'],
      book: mix(c.bar, '#000000', 0.3), head: c.bar, headEdge: mix(c.bar, '#ffffff', 0.15), headLight: mix(c.bar, '#ffffff', 0.2), stroke: mix(c.bar, '#000000', 0.6),
    };
  }

  // edge, panel, light surface at Gartic's three lightnesses; in between, the same share of the way
  function ramp(l, p) {
    const [e, m, i] = PURPLE;
    if (l <= e) return mix(p.edge, '#000000', (e - l) / e);
    if (l <= m) return mix(p.edge, p.panel, (l - e) / (m - e));
    if (l <= i) return mix(p.panel, p.surface, (l - m) / (i - m));
    return p.surface;
  }
  // light inks: the text when written, else the light surface; a little toward the panel the dimmer Gartic's is
  const ink = (l, p, written) => mix(written ? p.text : p.surface, p.panel, Math.max(0, Math.min(0.5, PURPLE[2] - l)));
  // the lavender buttons: the top is the strong colour; hover lighter, the bottom, the edge, pressed and disabled darker
  const button = (l, p) => (l >= BUTTON_TOP ? mix(p.strong, '#ffffff', ((l - BUTTON_TOP) / (1 - BUTTON_TOP)) * 0.12)
    : mix(p.strong, '#000000', Math.min(0.9, (BUTTON_TOP - l) * 1.45)));

  // [colour, alpha] for Gartic's colour in this property, or null to leave it
  function paint([r, g, b, a], prop, sel, p) {
    const key = hex([r, g, b]);
    // the lobby's pastel cards stay
    if (KEEP.has(key) || /\bshiny\b/.test(sel)) return null;
    const [h, sat, l] = hsl([r, g, b]);
    if (sat < 0.12) {
      if (l <= 0.9) return null;
      // white words are the text; the white glow under the buttons' words, the button
      if (WRITTEN.test(prop) || /^--.*color$/.test(prop)) return [p.text, a];
      return prop === 'text-shadow' && BUTTON.test(sel) ? [p.strong, a] : null;
    }
    if (h >= 140 && h <= 175 && sat >= 0.6 && l >= 0.4 && l <= 0.85) return [p.strong, a];
    // dark words, navy or purple, are on light inks: the panel; on the lavender buttons, the colour that reads on the strong one
    if ((prop === 'color' || prop === '-webkit-text-fill-color') && l < 0.45 && sat >= 0.2 && h >= 200 && h <= 315) return [BUTTON.test(sel) ? p.onStrong : p.cardInk, a];
    if (!(sat >= 0.2 && h >= 225 && h <= 315)) return null;
    if (p.light && prop === 'text-shadow') return [p.halo, a];
    if (NOTEBOOK[key]) return [p[NOTEBOOK[key]], a];
    const written = WRITTEN.test(prop) || prop === 'text-shadow';
    if (LAVENDER.has(key) && !written) return [button(l, p), a];
    if (EDGE.test(prop) && l >= 0.35) return [l < 0.75 ? p.line : ink(l, p, false), a];
    if (l < 0.45) return [ramp(l, p), a];
    if (written) return [ink(l, p, true), a];
    if (BUTTON.test(sel)) return [button(l, p), a];
    return [l >= 0.75 ? ink(l, p, false) : ramp(l, p), a];
  }

  // a picture's address isn't a colour, even with #abc in it
  const COLOUR = /url\([^)]*\)|#[0-9a-f]{3,8}\b|rgba?\([^)]*\)/gi;
  function rewrite(value, prop, sel, p) {
    let changed = false;
    const out = value.replace(COLOUR, (m) => {
      const c = /^url/i.test(m) ? null : parse(m);
      const r = c && paint(c, prop, sel, p);
      if (!r) return m;
      changed = true;
      return css(r[0], r[1]);
    });
    if (changed && p.light && prop === 'text-shadow') return out.replace(/(-?\d*\.?\d+)px/g, (m, n) => +(n * 0.5).toFixed(3) + 'px');
    return changed ? out : null;
  }

  // ----- Gartic's stylesheets -----

  // styled-jsx's tags and Next's CSS; not ours, not other extensions'
  function garticSheets() {
    const out = [];
    for (const sh of document.styleSheets) {
      const n = sh.ownerNode;
      if (!n || !n.getAttribute) continue;
      const id = n.id || '';
      if (id.startsWith('__jsx-') || n.hasAttribute('data-styled-jsx') || n.hasAttribute('data-n-href') || n.hasAttribute('data-n-css')
        || (n.tagName === 'LINK' && /\/_next\//.test(n.getAttribute('href') || ''))) out.push(sh);
    }
    return out;
  }
  const rulesOf = (sh) => { try { return sh.cssRules; } catch (_) { return null; } };

  const nested = (r) => r.cssRules && (r.type === CSSRule.MEDIA_RULE || r.type === CSSRule.SUPPORTS_RULE);
  // the page's gradient is ours (body below); #__next has only the texture
  const page = (sel) => /^(html|body|html\s*,\s*body|body\s*,\s*#__next)$/i.test(sel.trim());

  // the properties written again somewhere
  function changes(rules, p, props) {
    for (const r of rules) {
      if (nested(r)) changes(r.cssRules, p, props);
      if (r.type !== CSSRule.STYLE_RULE || page(r.selectorText)) continue;
      for (let i = 0; i < r.style.length; i++) {
        const prop = r.style[i];
        if (!props.has(prop) && rewrite(r.style.getPropertyValue(prop), prop, r.selectorText, p)) props.add(prop);
      }
    }
  }

  // Ours are !important, so every rule of Gartic's screens setting one of those properties comes
  // along, as it is if its colours stay: its own order and weight still decide (an empty seat's
  // background-image: none over the seat's gradient). Only scoped rules (jsx-): a global one would
  // reach the page's other elements, and a relative url would point elsewhere from here
  function walk(rules, p, out, props) {
    for (const r of rules) {
      if (r.type === CSSRule.STYLE_RULE) {
        const sel = r.selectorText;
        if (page(sel)) continue;
        const decls = [];
        for (let i = 0; i < r.style.length; i++) {
          const prop = r.style[i];
          const was = r.style.getPropertyValue(prop);
          const v = rewrite(was, prop, sel, p) || (props.has(prop) && was && sel.includes('.jsx-') && !/url\((?!["']?(https?:|data:|\/))/i.test(was) ? was : null);
          if (v) decls.push(prop + ': ' + v + ' !important');
        }
        if (decls.length) out.push(sel + ' { ' + decls.join('; ') + ' }');
      } else if (nested(r)) {
        const inner = [];
        walk(r.cssRules, p, inner, props);
        if (inner.length) out.push('@' + (r.type === CSSRule.MEDIA_RULE ? 'media ' : 'supports ') + r.conditionText + ' { ' + inner.join('\n') + ' }');
      }
    }
  }

  // ----- on the page -----

  const theme = () => ps.themes.resolve(s.get('theme'));
  const active = () => ps.garticLook() && !!theme().theme;

  let logo = { key: '', url: null };
  function logoUrl(t) {
    const ref = t.logo;
    const key = ref ? ref.link || ref.file || '' : '';
    if (key !== logo.key) {
      logo = { key, url: null };
      if (ref) ps.themeFx.urlOf(ref).then((url) => { if (logo.key === key) { logo.url = url; build(); } });
    }
    return logo.url;
  }

  let seen = '';
  // sheets and how many rules each has: styled-jsx adds rules to its tag as screens come
  const signature = () => garticSheets().map((sh) => { const r = rulesOf(sh); return r ? r.length : 0; }).join(',');

  function build() {
    let tag = document.getElementById(ID);
    if (!active()) { if (tag) tag.remove(); seen = ''; return; }
    const t = theme(), p = roles(t);
    seen = signature();
    const out = [
      // Gartic sets each screen's gradient on body itself; the texture on #__next stays over it
      'body { background-image: linear-gradient(215deg, ' + p.deskDark + ' 0%, ' + p.desk + ' 85%) !important; }',
    ];
    const sheets = garticSheets().map(rulesOf).filter(Boolean), props = new Set();
    for (const r of sheets) changes(r, p, props);
    for (const r of sheets) walk(r, p, out, props);
    const url = logoUrl(t.theme);
    if (url) {
      const u = 'url("' + url.replace(/"/g, '%22') + '")';
      // the lobby's, album's and results' logo, the moderator's page's, the small one over the sentence, and the home's animated one
      out.push('#__next figure.logo-garticphone, #__next .logo > figure, #__next [class*="Header_logo__"] { background-image: ' + u + ' !important; background-size: contain !important; background-position: center !important; background-repeat: no-repeat !important; }',
        '#__next .logo > span:first-child { background: ' + u + ' center / contain no-repeat !important; }',
        '#__next .logo > span:first-child > * { visibility: hidden !important; }');
    }
    // the moderator's page: its badge is a purple picture, the word on it stays white; a light
    // theme's light cards would hide the players' white icon
    out.push('#__next .moderationMode p { color: #fff !important; }');
    if (p.light) out.push('#__next [class*="Rate_option__"] section::after { filter: brightness(0) opacity(.55) !important; }');
    if (!tag) { tag = document.createElement('style'); tag.id = ID; }
    const text = out.join('\n');
    if (tag.textContent !== text) tag.textContent = text;
    // after head and body: what Gartic and the others add to head stays before it
    if (tag.parentNode !== document.documentElement) document.documentElement.append(tag);
  }

  let queued = false;
  function later() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; ps.safe('gartic-paint', build)(); });
  }

  new MutationObserver((list) => {
    if (list.some((m) => m.addedNodes.length || m.removedNodes.length)) later();
  }).observe(document.head || document.documentElement, { childList: true });
  setInterval(() => { if (active() && signature() !== seen) later(); }, 700);
  ps.on('settings', (k) => { if (['theme', 'customThemes', 'look', '*'].includes(k)) later(); });
  later();

  // ----- Gartic's lobby in small, in a theme's colours (Settings › Look) -----

  // a theme's colour for one of Gartic's, as its screens get it; Gartic's own when the theme leaves it
  function painter(t) {
    const p = t ? roles({ vars: ps.themes.colours(t), theme: t }) : null;
    return {
      light: !!(p && p.light),
      page: p ? [p.deskDark, p.desk] : ['rgba(116,84,249,1)', 'rgba(115,17,176,1)'],
      paint: (colour, prop, sel = '') => { const c = p && parse(colour), r = c && paint(c, prop, sel, p); return r ? css(r[0], r[1]) : colour; },
    };
  }

  const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const at = (o) => Object.entries(o).filter(([, v]) => v != null && v !== '').map(([k, v]) => k + '="' + esc(v) + '"').join(' ');
  // a box with its own radius at each corner: top left, top right, bottom right, bottom left
  function box(x, y, w, h, radii) {
    const [a, b, c, d] = radii.map((r) => Math.min(r, w / 2, h / 2));
    const arc = (r, ex, ey) => (r ? 'A' + r + ' ' + r + ' 0 0 1 ' + ex + ' ' + ey : '');
    return 'M' + (x + a) + ' ' + y + 'H' + (x + w - b) + arc(b, x + w, y + b) + 'V' + (y + h - c) + arc(c, x + w - c, y + h)
      + 'H' + (x + d) + arc(d, x, y + h - d) + 'V' + (y + a) + arc(a, x + a, y) + 'Z';
  }
  const FONT = 'Black, Ps Atkinson, system-ui, sans-serif';
  // Gartic's lobby, 1440 x 860 on the bench: the screen's box and what's in it, in its pixels
  const VIEW = [205, 40, 1210, 790];
  let made = 0;

  function lobby(t) {
    const k = painter(t), P = k.paint;
    const id = 'gk-lobby-' + (++made) + '-';
    const defs = [], out = [];
    let n = 0;
    const grad = (from, to, [x1, y1, x2, y2], end = 1) => {
      const g = id + (n++);
      defs.push('<linearGradient ' + at({ id: g, gradientUnits: 'userSpaceOnUse', x1, y1, x2, y2 }) + '><stop offset="0" stop-color="' + from + '"/><stop offset="' + end + '" stop-color="' + to + '"/></linearGradient>');
      return 'url(#' + g + ')';
    };
    const path = (d, o) => out.push('<path ' + at({ d, ...o }) + '/>');
    // Gartic's ring of text-shadows round the words: a stroke under them, half as thick in a light theme
    const say = (x, y, size, words, fill, ring, drop, part, width) => {
      const text = esc(words.toLocaleUpperCase());
      const o = { x, 'font-size': size, 'data-fit': width, 'font-family': FONT, 'font-weight': 900, 'text-anchor': 'middle' };
      const thin = k.light ? 0.5 : 1;
      if (ring) out.push('<text ' + at({ ...o, y: y + drop * thin, fill: ring, stroke: ring, 'stroke-width': 4 * thin, 'stroke-linejoin': 'round' }) + '>' + text + '</text>');
      out.push('<text ' + at({ ...o, y, fill, 'data-part': part || '' }) + '>' + text + '</text>');
    };
    // a lavender card: the edge under it, its gradient, the light ring inside
    const card = (x, y, w, h, radii, [top, bottom], ring, edge, drop, sel, part) => {
      path(box(x, y + drop, w, h, radii), { fill: P(edge, 'box-shadow', sel) });
      path(box(x, y, w, h, radii), { fill: grad(P(top, 'background-image', sel), P(bottom, 'background-image', sel), [0, y, 0, y + h]), 'data-part': part || '' });
      path(box(x + 1, y + 1, w - 2, h - 2, radii.map((r) => Math.max(0, r - 1))), { fill: 'none', stroke: P(ring, 'box-shadow', sel), 'stroke-width': 2 });
    };

    // the page: its gradient (215deg), Gartic's texture over it
    const [vx, vy, vw, vh] = VIEW, a = (215 * Math.PI) / 180;
    const half = (Math.abs(vw * Math.sin(a)) + Math.abs(vh * Math.cos(a))) / 2, cx = vx + vw / 2, cy = vy + vh / 2;
    const page = grad(k.page[0], k.page[1], [cx - Math.sin(a) * half, cy + Math.cos(a) * half, cx + Math.sin(a) * half, cy - Math.cos(a) * half], 0.85);
    out.push('<rect ' + at({ x: vx, y: vy, width: vw, height: vh, fill: page, 'data-part': 'page' }) + '/>',
      '<image ' + at({ href: ps.modPage.texture, x: vx, y: vy, width: vw, height: vh, preserveAspectRatio: 'xMidYMid slice' }) + '/>');
    path(box(217, 50, 1186, 766, [12, 12, 12, 12]), { fill: 'none', stroke: 'rgba(29,29,27,.15)', 'stroke-width': 4 });
    out.push('<image ' + at({ href: '/images/phone.svg', x: 730, y: 80, width: 160, height: 92, preserveAspectRatio: 'xMidYMid meet', 'data-part': 'logo' }) + '/>');

    // the lobby's panels: see-through, a dark edge outside, a light one inside
    const bg = P('rgba(37,28,92,.4)', '--lobby-bg-color', '.lobby');
    const shadow = P('rgba(32,18,85,.2)', '--lobby-shadow-color', '.lobby');
    const border = P('#8952DC', '--lobby-border-color', '.lobby');
    const panel = (x, y, w, h, radii, part) => {
      path(box(x, y, w, h, radii), { fill: bg, stroke: shadow, 'stroke-width': 2, 'data-part': part || '' });
      path(box(x + 3, y + 3, w - 6, h - 6, radii.map((r) => Math.max(0, r - 3))), { fill: 'none', stroke: border, 'stroke-width': 2 });
    };

    // players: the title, how many at most, the cards
    panel(240, 206, 388, 580, [15, 15, 15, 15], 'players');
    say(434, 240, 24, ps.t('lobby.players') + ' 3/14', P('#5CFFB6', 'color', 'h4'), P('#201255', 'text-shadow', 'h4'), 1.5, 'title', 360);
    path(box(265.5, 258.5, 338, 58, [10.5, 10.5, 10.5, 10.5]), { fill: 'none', stroke: P('rgba(17,0,69,.3)', 'box-shadow', '.select'), 'stroke-width': 3 });
    path(box(268, 261, 333, 53, [8, 8, 8, 8]), { fill: 'none', stroke: P('#E7DFFF', 'border-top-color', '.select'), 'stroke-width': 2 });
    const pick = P('#E7DFFF', 'color', 'select');
    out.push('<text ' + at({ x: 281, y: 294, 'font-size': 20, 'font-family': FONT, 'font-weight': 900, fill: pick }) + '>' + esc(ps.t('lobby.playersCount', { count: 14 }).toLocaleUpperCase()) + '</text>');
    path('M572 282h16l-8 10z', { fill: pick });
    [ps.t('lobby.you'), 'Leo', 'Mia', 'Ada'].forEach((name, i) => {
      const x = 258, y = 336 + i * 82, w = 346, h = 66, round = [33, 30, 30, 33];
      path(box(x - 3, y - 3, w + 6, h + 9, round), { fill: 'none', stroke: P('rgba(27,11,77,.3)', 'border-top-color', '.user-container'), 'stroke-width': 3 });
      card(x, y, w, h, round, ['#E1D7FF', '#C8B7FA'], '#F2E9FF', '#A890E8', 3, '.user', i ? null : 'user');
      // the avatar, as Gartic draws it: its pictures aren't the theme's
      const ax = x + 33, ay = y + 33;
      defs.push('<clipPath id="' + id + 'av' + i + '"><circle cx="' + ax + '" cy="' + ay + '" r="24"/></clipPath>');
      out.push('<circle ' + at({ cx: ax, cy: ay, r: 25, fill: '#EAF1FD', stroke: '#012442', 'stroke-width': 2 }) + '/>',
        '<g clip-path="url(#' + id + 'av' + i + ')" fill="' + ['#8a63ff', '#ff8a5c', '#3fbf8f', '#ffb84a'][i] + '" stroke="#1b0055" stroke-width="2.5"><circle cx="' + ax + '" cy="' + (ay - 5) + '" r="10"/><ellipse cx="' + ax + '" cy="' + (ay + 22) + '" rx="17" ry="13"/></g>');
      out.push('<text ' + at({ x: x + 80, y: y + 40, 'font-size': 18, 'font-family': FONT, 'font-weight': 900, fill: P('#E9E2FF', 'text-shadow', 'span>p'), stroke: P('#E9E2FF', 'text-shadow', 'span>p'), 'stroke-width': k.light ? 2 : 4, 'stroke-linejoin': 'round' }) + '>' + esc(name.toLocaleUpperCase()) + '</text>',
        '<text ' + at({ x: x + 80, y: y + 40, 'font-size': 18, 'font-family': FONT, 'font-weight': 900, fill: P('#012342', 'color', 'span>p'), 'data-part': i ? '' : 'name' }) + '>' + esc(name.toLocaleUpperCase()) + '</text>');
      if (i) return;
      // the crown of whoever made the room
      const ox = x + w - 26, oy = ay;
      out.push('<circle ' + at({ cx: ox, cy: oy, r: 15, fill: P('#FFF', 'box-shadow', '.icon') }) + '/>',
        '<circle ' + at({ cx: ox, cy: oy, r: 13, fill: P('#6F48FF', 'background-color', '.icon'), stroke: P('#2D208E', 'border-top-color', '.icon'), 'stroke-width': 1 }) + '/>');
      path('M' + (ox - 7) + ' ' + (oy + 5) + 'l-1.5-9 5 4 3.5-6 3.5 6 5-4-1.5 9z', { fill: '#fff' });
    });

    // the games: two tabs, the cards, the picked one ringed
    path(box(650, 206, 360, 50, [15, 15, 0, 0]), { fill: bg, stroke: shadow, 'stroke-width': 2 });
    path(box(653, 209, 354, 50, [13, 13, 0, 0]), { fill: 'none', stroke: border, 'stroke-width': 2 });
    say(830, 241, 23, ps.t('lobby.games'), P('#5CFFB6', 'color', '.options-tab-item.active>span'), P('#201255', 'text-shadow', '.options-tab-item.active>span'), 1.5, 'tab', 320);
    path(box(1020, 206, 360, 46, [15, 15, 0, 0]), { fill: P('rgba(37,28,92,.3)', 'background-color', '.options-tab-item:not(.active)'), stroke: shadow, 'stroke-width': 2 });
    say(1200, 238, 21, ps.t('lobby.custom'), P('#DED8EF', 'color', '.options-tab-item>span'), null, 0, '', 320);
    path('M1012 254H1382', { stroke: border, 'stroke-width': 2 });
    panel(650, 254, 730, 460, [0, 0, 15, 15], 'games');
    const ink = P('#301A6B', 'color', '.game h4');
    const art = [['#ff6b8b', '#ffd04a'], ['#5cb8ff', '#ff8a5c'], ['#8a63ff', '#3fbf8f']];
    for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
      const x = 660 + col * 237, y = 264 + row * 148, w = 227, h = 134, on = !row && !col;
      path(box(x - 3, y - 3, w + 6, h + 9, [10, 10, 10, 10]), { fill: 'none', stroke: P('#110045', 'border-top-color', '.game-container'), 'stroke-width': 3 });
      card(x, y, w, h, [8, 8, 8, 8], on ? ['#FCFBFF', '#DFD3FF'] : ['#EBE0FF', '#D4C5FF'], '#F2E9FF', on ? '#B99EFF' : '#A890E8', 3, on ? '.game.checked' : '.game', on ? 'picked' : (row || col > 1 ? '' : 'game'));
      if (on) {
        path(box(x + 2, y + 2, w - 4, h - 1, [7, 7, 7, 7]), { fill: 'none', stroke: P('#5BFFB6', 'box-shadow', '.checked:before'), 'stroke-width': 4, 'data-part': 'ring' });
        path(box(x + 5, y + 5, w - 10, h - 7, [5, 5, 5, 5]), { fill: 'none', stroke: 'rgba(17,53,60,.5)', 'stroke-width': 2 });
      }
      // the game's picture, Gartic's own: a sheet with a drawing on it
      const [c1, c2] = art[(row + col) % 3], gx = x + w / 2, gy = y + 50;
      path(box(gx - 24, gy - 26, 40, 46, [5, 5, 5, 5]), { fill: '#fff', stroke: '#1b0055', 'stroke-width': 3, transform: 'rotate(-8 ' + gx + ' ' + gy + ')' });
      out.push('<circle ' + at({ cx: gx + 10, cy: gy - 4, r: 14, fill: c1, stroke: '#1b0055', 'stroke-width': 3 }) + '/>');
      path('M' + (gx - 16) + ' ' + (gy + 14) + 'l12-14 9 10 7-6 10 10z', { fill: c2, stroke: '#1b0055', 'stroke-width': 3, 'stroke-linejoin': 'round' });
      const bar = [110, 150, 128, 120, 176, 150, 150, 92, 140][row * 3 + col];
      path(box(gx - bar / 2, y + 98, bar, 13, [5, 5, 5, 5]), { fill: ink, 'data-part': on ? 'ink' : '' });
    }

    // Invite, the QR, Start: lavender buttons in a dark frame, their words with a white ring
    const button = (x, w, words, part) => {
      const y = 731, h = 48;
      path(box(x - 2, y - 2, w + 4, h + 8, [10, 10, 10, 10]), { fill: 'rgba(0,0,0,.25)', transform: 'translate(0 2)' });
      path(box(x - 2, y - 2, w + 4, h + 8, [10, 10, 10, 10]), { fill: P('#201255', 'border-top-color', '.content-button>span') });
      card(x, y, w, h, [8, 8, 8, 8], ['#FBF6FF', '#E7D0FF'], '#FFF', '#A890E8', 4, 'button', part);
      if (words) say(x + w / 2, y + 33, 24, words, P('#301A6B', 'color', 'button>strong'), P('rgb(255,255,255)', 'text-shadow', 'button>strong'), 0, part && part + '-word', w - 28);
      else path(box(x + 13, y + 12, 24, 24, [3, 3, 3, 3]), { fill: 'none', stroke: P('#301A6B', 'color', 'button>strong'), 'stroke-width': 3 });
    };
    button(762, 207, ps.t('lobby.invite'), 'invite');
    button(990, 50, null);
    button(1060, 209, ps.t('lobby.start'), 'start');

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    for (const [key, v] of Object.entries({ viewBox: VIEW.join(' '), role: 'img', 'aria-label': ps.t('theme.lobby'), style: 'display:block;width:100%;height:auto;aspect-ratio:' + vw + ' / ' + vh })) svg.setAttribute(key, v);
    svg.innerHTML = '<defs>' + defs.join('') + '</defs>' + out.join('');
    // the theme's logo in place of Gartic's
    const ref = t && t.logo && (t.logo.link || t.logo.file) ? t.logo : null;
    if (ref) ps.themeFx.urlOf(ref).then((url) => { if (url) svg.querySelector('[data-part=logo]').setAttribute('href', url); });
    requestAnimationFrame(() => fitWords(svg));
    if (document.fonts) document.fonts.ready.then(() => fitWords(svg));
    return svg;
  }

  // smaller where a language's words don't fit their box, measured in the font they came in (Gartic's Black on its pages)
  function fitWords(svg) {
    if (!svg.isConnected) return;
    for (const t of svg.querySelectorAll('text[data-fit]')) {
      if (!t.dataset.size) t.dataset.size = t.getAttribute('font-size');
      const size = +t.dataset.size, now = +t.getAttribute('font-size');
      const long = (t.getComputedTextLength() * size) / now, room = +t.dataset.fit;
      t.setAttribute('font-size', long > room ? +((size * room) / long).toFixed(2) : size);
    }
  }

  ps.garticPaint = {
    build, lobby,
    paint: (colour, prop, sel = '') => { const c = parse(colour), r = c && active() && paint(c, prop, sel, roles(theme())); return r ? css(r[0], r[1]) : null; },
    paintWith: (t, colour, prop, sel = '') => painter(t).paint(colour, prop, sel),
  };
})();
