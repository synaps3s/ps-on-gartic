// Themes: Ps On Gartic's (dark, light) and your own, made of five colours and a picture, plus
// the looks, animations and layout of interface/theme-fx.js.
// The picture goes behind Ps On Gartic's screens only, never on the paper: it isn't part of
// the drawing and isn't sent. A picture or video from your computer stays in this browser
// (IndexedDB; older ones in localStorage); one from a link travels with the theme's code.
//   { id, name, base: 'dark' | 'light', c: { bar, panel, desk, text, strong },
//     bg: { link? | file?, kind: 'image' | 'video', animated, where: 'desk' | 'all', fit: 'fill' | 'fit' | 'tile', dim, blur, see } | null,
//     logo: { link? | file? } | null (in place of Gartic's, interface/gartic-paint.js), style, fx, layout }

(() => {
  const ps = window.PsOnGartic;
  const s = ps.settings;
  const PICTURE = 'ps-on-gartic:theme-picture:';
  const CODE = 'PSOG-THEME:';
  const MAX_SIDE = 1920;

  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const toHex = (rgb) => '#' + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const x = hex(a), y = hex(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); };
  const light = (h) => { const [r, g, b] = hex(h); return 0.299 * r + 0.587 * g + 0.114 * b > 150; };
  const alpha = (h, pct) => h + Math.round(Math.max(0, Math.min(100, pct)) * 2.55).toString(16).padStart(2, '0');
  const valid = (h) => /^#[0-9a-f]{6}$/i.test(String(h));

  const own = () => s.get('customThemes') || [];
  const byId = (id) => own().find((t) => t.id === id) || null;
  const builtIn = (id) => id === 'dark' || id === 'light' || id === 'gartic';

  function baseColours(base) {
    const t = ps.styles.themes[base === 'light' ? 'light' : base === 'gartic' ? 'gartic' : 'dark'];
    return { bar: t.bar, panel: t.panel, desk: t.desk, text: t.text, strong: t.strong };
  }

  // the whole table, worked out from the five colours
  function colours(theme) {
    const base = ps.styles.themes[theme.base === 'light' ? 'light' : 'dark'];
    const c = { ...baseColours(theme.base), ...theme.c };
    const toward = theme.base === 'light' ? '#ffffff' : '#000000';
    const out = {
      ...base,
      bar: c.bar, panel: c.panel, desk: c.desk, text: c.text, strong: c.strong,
      field: mix(c.panel, toward, 0.3), line: mix(c.bar, '#000000', 0.3), soft: mix(c.panel, c.text, 0.16),
      hover: mix(c.panel, c.text, 0.08), on: mix(c.panel, c.text, 0.2), muted: mix(c.text, c.panel, 0.32), faint: mix(c.text, c.panel, 0.5),
      'on-strong': light(c.strong) ? '#161616' : '#ffffff', track: mix(c.panel, c.text, 0.22), fill: mix(c.text, c.panel, 0.15),
    };
    // whole screen: bars and panels see-through over the picture
    out['bar-solid'] = c.bar;
    out['panel-solid'] = c.panel;
    if (theme.bg && theme.bg.where === 'all') {
      const see = theme.bg.see != null ? theme.bg.see : 85;
      out.bar = alpha(c.bar, see);
      out.panel = alpha(c.panel, see);
    }
    return out;
  }

  // what the frame needs for the theme in use
  function resolve(id) {
    if (builtIn(id) || !byId(id)) {
      const name = id === 'light' || id === 'gartic' ? id : 'dark';
      return { id: name, light: name === 'light', vars: ps.styles.themes[name], bg: null, special: name === 'gartic' ? 'gartic' : null };
    }
    const t = byId(id);
    return { id: t.id, light: t.base === 'light', vars: colours(t), bg: t.bg && (t.bg.link || t.bg.file || localStorage.getItem(PICTURE + t.id)) ? t.bg : null, theme: t };
  }

  // the picture, already darker and blurred: drawn once, kept while the theme stays the same
  const cache = new Map();
  function source(theme) {
    if (!theme.bg) return Promise.resolve(null);
    if (theme.bg.link || theme.bg.file) return ps.themeFx.urlOf(theme.bg);
    return Promise.resolve(localStorage.getItem(PICTURE + theme.id));
  }
  // a video has no still picture here: the desk shows its colour where the video can't play
  function picture(theme) {
    if (!theme.bg || theme.bg.kind === 'video') return Promise.resolve(null);
    return source(theme).then((src) => (src ? still(theme, src) : null));
  }
  function still(theme, src) {
    const key = [theme.id, src.length, src.slice(-40), theme.bg.dim || 0, theme.bg.blur || 0].join('|');
    if (cache.has(key)) return cache.get(key);
    const job = new Promise((done) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const k = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(img.naturalWidth * k));
          c.height = Math.max(1, Math.round(img.naturalHeight * k));
          const ctx = c.getContext('2d');
          ctx.filter = 'blur(' + (theme.bg.blur || 0) + 'px) brightness(' + (1 - (theme.bg.dim || 0) / 100) + ')';
          ctx.drawImage(img, 0, 0, c.width, c.height);
          done(c.toDataURL('image/jpeg', 0.86));
        } catch (_) {
          // a link that doesn't allow it: the picture as it is
          done(src);
        }
      };
      img.onerror = () => { ps.log.warn('themes', 'The picture of "' + theme.name + '" did not load'); done(null); };
      img.src = src;
    });
    cache.set(key, job);
    return job;
  }

  const animatedType = (type) => /^image\/(gif|webp|apng)$/.test(type);
  const BG = { where: 'desk', fit: 'fill', dim: 20, blur: 0, see: 85 };

  // a picture or video from your computer, kept in this browser; false if it's too big
  async function setFile(id, file) {
    const ref = await ps.themeFx.keep(file).catch(() => null);
    if (!ref || ref.tooBig) { if (ref) ps.log.warn('themes', 'The file is too big to keep in this browser'); return false; }
    localStorage.removeItem(PICTURE + id);
    const t = byId(id);
    if (t) save({ ...t, bg: { ...BG, ...(t.bg || {}), link: null, file: ref.file, kind: ref.kind, animated: animatedType(file.type) } });
    ps.themeFx.tidy();
    return true;
  }
  function setLink(id, url) {
    const t = byId(id);
    if (!t || !/^https?:\/\//.test(url)) return;
    localStorage.removeItem(PICTURE + id);
    save({ ...t, bg: { ...BG, ...(t.bg || {}), file: null, link: url, kind: ps.themeFx.linkKind(url), animated: /\.(gif|webp|apng)(\?|#|$)/i.test(url) } });
    ps.themeFx.tidy();
  }

  function save(theme) {
    const list = own().slice();
    const i = list.findIndex((t) => t.id === theme.id);
    if (i >= 0) list[i] = theme; else list.push(theme);
    s.set('customThemes', list);
    return theme;
  }

  function create(from, extra) {
    const f = byId(from);
    const t = {
      // from the Gartic theme: its colours, on the dark base
      id: 't' + Date.now().toString(36), name: ps.t('theme.newName'), base: f ? f.base : from === 'light' ? 'light' : 'dark',
      c: f ? { ...f.c } : baseColours(from), bg: f && f.bg ? { ...f.bg } : null, logo: f && f.logo ? { ...f.logo } : null,
      style: f && f.style ? { ...f.style } : null, fx: f && f.fx ? JSON.parse(JSON.stringify(f.fx)) : null, layout: f && f.layout ? { ...f.layout } : null,
      ...(extra || {}),
    };
    const pic = f && localStorage.getItem(PICTURE + f.id);
    if (pic && t.bg && !t.bg.link && !t.bg.file) { try { localStorage.setItem(PICTURE + t.id, pic); } catch (_) { t.bg = null; } }
    save(t);
    s.set('theme', t.id);
    return t;
  }

  function remove(id) {
    s.set('customThemes', own().filter((t) => t.id !== id));
    localStorage.removeItem(PICTURE + id);
    if (s.get('theme') === id) s.set('theme', 'dark');
    ps.themeFx.tidy();
  }

  function dropPicture(id) {
    localStorage.removeItem(PICTURE + id);
    const t = byId(id);
    if (t) save({ ...t, bg: null });
    ps.themeFx.tidy();
  }

  // a logo from your computer, kept in this browser; false if it isn't a picture or is too big
  async function setLogoFile(id, file) {
    if (!file || !/^image\//.test(file.type)) return false;
    const ref = await ps.themeFx.keep(file).catch(() => null);
    if (!ref || ref.tooBig) return false;
    const t = byId(id);
    if (t) save({ ...t, logo: { file: ref.file } });
    ps.themeFx.tidy();
    return true;
  }
  function setLogoLink(id, url) {
    const t = byId(id);
    if (!t || !/^https?:\/\//.test(url)) return;
    save({ ...t, logo: { link: url } });
    ps.themeFx.tidy();
  }
  function dropLogo(id) {
    const t = byId(id);
    if (t) save({ ...t, logo: null });
    ps.themeFx.tidy();
  }

  // what of a theme stays on this computer: files can't go in its code
  function localFiles(theme) {
    const out = [];
    if (theme.bg && !theme.bg.link) out.push('desk');
    if (theme.logo && theme.logo.file) out.push('logo');
    for (const [slot, ref] of Object.entries(theme.fx || {})) if (ref && ref.file) out.push(slot);
    return out;
  }

  // the code to share: colours, looks, layout, and pictures only if they come from a link
  function code(theme) {
    const bg = theme.bg && theme.bg.link ? { ...theme.bg, file: undefined } : null;
    const fx = {};
    for (const [slot, ref] of Object.entries(theme.fx || {})) if (ref && ref.link) fx[slot] = ref;
    const logo = theme.logo && theme.logo.link ? { link: theme.logo.link } : null;
    const data = { name: theme.name, base: theme.base, c: theme.c, bg, logo, style: theme.style || null, fx, layout: theme.layout || null };
    return CODE + btoa(unescape(encodeURIComponent(JSON.stringify(data))));
  }

  // what a code may bring: known values only
  function cleanStyle(st) {
    if (!st || typeof st !== 'object') return null;
    const out = {};
    const one = (k, list) => { if (list.includes(st[k])) out[k] = st[k]; };
    one('corners', ['square', 'round', 'soft', 'pill']);
    one('pick', ['fill', 'outline', 'glow']);
    one('glow', ['off', 'main', 'all']);
    one('font', ps.themeFx.FONTS);
    if (valid(st.glowColour)) out.glowColour = st.glowColour;
    for (const k of ['pulse', 'lines', 'shadow']) if (typeof st[k] === 'boolean') out[k] = st[k];
    return out;
  }
  function cleanFx(fx) {
    const out = {};
    for (const slot of ps.themeFx.SLOTS) {
      const r = fx && fx[slot];
      if (!r || typeof r.link !== 'string' || !/^https?:\/\//.test(r.link)) continue;
      out[slot] = { link: r.link, kind: ps.themeFx.linkKind(r.link), op: Math.max(10, Math.min(100, +r.op || 100)), fit: ['cover', 'contain', 'tile'].includes(r.fit) ? r.fit : 'cover' };
    }
    return out;
  }
  function cleanLayout(l) {
    if (!l || typeof l !== 'object') return null;
    const out = {};
    if (['left', 'right'].includes(l.layout)) out.layout = l.layout;
    if (typeof l.compact === 'boolean') out.compact = l.compact;
    if ([1, 2].includes(l.toolsColumns)) out.toolsColumns = l.toolsColumns;
    if (l.toolsOrder === null || (Array.isArray(l.toolsOrder) && l.toolsOrder.every((x) => typeof x === 'string'))) out.toolsOrder = l.toolsOrder;
    if (Array.isArray(l.toolsHidden) && l.toolsHidden.every((x) => typeof x === 'string')) out.toolsHidden = l.toolsHidden;
    if (typeof l.panelsWidth === 'number') out.panelsWidth = Math.max(240, Math.min(520, l.panelsWidth));
    for (const k of ['toolsOpen', 'panelsOpen']) if (typeof l[k] === 'boolean') out[k] = l[k];
    return Object.keys(out).length ? out : null;
  }
  // within the editor's sliders (settings/look.js)
  const within = (v, min, max) => Math.max(min, Math.min(max, v));
  // the theme a code brings, not added yet; null if it isn't one
  function readCode(text) {
    const t = String(text || '').trim();
    if (!t.startsWith(CODE)) return null;
    try {
      const d = JSON.parse(decodeURIComponent(escape(atob(t.slice(CODE.length)))));
      if (!d || !d.c || !['bar', 'panel', 'desk', 'text', 'strong'].every((k) => valid(d.c[k]))) return null;
      const link = d.bg && typeof d.bg.link === 'string' && /^https?:\/\//.test(d.bg.link) ? d.bg.link : null;
      const bg = link ? { ...BG, where: d.bg.where === 'all' ? 'all' : 'desk', fit: ['fill', 'fit', 'tile'].includes(d.bg.fit) ? d.bg.fit : 'fill',
        dim: within(+d.bg.dim || 0, 0, 80), blur: within(+d.bg.blur || 0, 0, 20), see: within(+d.bg.see || 85, 40, 100),
        link, kind: ps.themeFx.linkKind(link), animated: /\.(gif|webp|apng)(\?|#|$)/i.test(link) } : null;
      const logo = d.logo && typeof d.logo.link === 'string' && /^https?:\/\//.test(d.logo.link) ? { link: d.logo.link } : null;
      return { name: String(d.name || ps.t('theme.newName')).slice(0, 40), base: d.base === 'light' ? 'light' : 'dark', c: d.c, bg, logo,
        style: cleanStyle(d.style), fx: cleanFx(d.fx), layout: cleanLayout(d.layout) };
    } catch (_) { return null; }
  }
  function fromCode(text) {
    const d = readCode(text);
    return d ? create(d.base, d) : null;
  }

  // the sites a theme loads pictures or videos from: they see who uses it, and when
  function sites(theme) {
    const links = [theme && theme.bg && theme.bg.link, theme && theme.logo && theme.logo.link, ...Object.values((theme && theme.fx) || {}).map((r) => r && r.link)];
    const out = new Set();
    for (const l of links) { try { if (l) out.add(new URL(l).hostname); } catch (_) {} }
    return [...out];
  }

  // the light/dark button: between Ps On Gartic's two, from a theme of yours to the other side of its base
  function flip() {
    const r = resolve(s.get('theme'));
    s.set('theme', r.light ? 'dark' : 'light');
  }

  // the light/dark button of every screen: only between dark and light, so a Gartic theme or one of
  // yours isn't swapped away by it (aria-disabled: a disabled button shows no tooltip)
  const plain = () => { const id = s.get('theme'); return id === 'dark' || id === 'light' || (id !== 'gartic' && !byId(id)); };
  function sync(b) {
    const on = plain();
    b.setAttribute('aria-disabled', String(!on));
    b.classList.toggle('off', !on);
    b.title = on ? ps.t(resolve(s.get('theme')).light ? 'bar.dark' : 'bar.light') : ps.t('bar.themeOnly');
    b.setAttribute('aria-label', b.title);
  }
  function button() {
    const b = ps.ui.el('button', { class: 'btn square theme-flip', onclick: () => { if (plain()) flip(); } }, ps.ui.icon('theme'));
    sync(b);
    return b;
  }
  ps.on('settings', () => { const f = ps.ui.frame && ps.ui.frame(); if (f) f.querySelectorAll('.theme-flip').forEach(sync); });

  ps.themes = { button, own, byId, builtIn, colours, resolve, picture, setFile, setLink, save, create, remove, dropPicture, setLogoFile, setLogoLink, dropLogo, code, readCode, fromCode, sites, localFiles, flip, isLight: () => resolve(s.get('theme')).light };
})();
