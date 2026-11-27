// Themes: Ps On Gartic's (dark, light) and your own, made of five colours and a picture.
// The picture goes behind Ps On Gartic's screens only, never on the paper: it isn't part of
// the drawing and isn't sent. A picture from your computer stays in this browser (localStorage,
// made smaller); one from a link travels with the theme's code.
//   { id, name, base: 'dark' | 'light', c: { bar, panel, desk, text, strong },
//     bg: { link?, where: 'desk' | 'all', fit: 'fill' | 'fit' | 'tile', dim, blur, see } | null }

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
    return { id: t.id, light: t.base === 'light', vars: colours(t), bg: t.bg && (t.bg.link || localStorage.getItem(PICTURE + t.id)) ? t.bg : null, theme: t };
  }

  // the picture, already darker and blurred: drawn once, kept while the theme stays the same
  const cache = new Map();
  function source(theme) {
    if (!theme.bg) return null;
    return theme.bg.link || localStorage.getItem(PICTURE + theme.id);
  }
  function picture(theme) {
    const src = source(theme);
    if (!src) return Promise.resolve(null);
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

  // a picture from your computer, made smaller so it fits in this browser
  function setFile(id, file) {
    return new Promise((done) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * k);
        c.height = Math.round(img.naturalHeight * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        try {
          localStorage.setItem(PICTURE + id, c.toDataURL('image/jpeg', 0.85));
        } catch (_) {
          ps.log.warn('themes', 'The picture is too big to keep in this browser');
          done(false);
          return;
        }
        const t = byId(id);
        if (t) save({ ...t, bg: { where: 'desk', fit: 'fill', dim: 20, blur: 0, see: 85, ...(t.bg || {}), link: null } });
        done(true);
      };
      img.onerror = () => { URL.revokeObjectURL(url); done(false); };
      img.src = url;
    });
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
      c: f ? { ...f.c } : baseColours(from), bg: f && f.bg ? { ...f.bg } : null, ...(extra || {}),
    };
    const pic = f && localStorage.getItem(PICTURE + f.id);
    if (pic && !t.bg.link) { try { localStorage.setItem(PICTURE + t.id, pic); } catch (_) { t.bg = null; } }
    save(t);
    s.set('theme', t.id);
    return t;
  }

  function remove(id) {
    s.set('customThemes', own().filter((t) => t.id !== id));
    localStorage.removeItem(PICTURE + id);
    if (s.get('theme') === id) s.set('theme', 'dark');
  }

  function dropPicture(id) {
    localStorage.removeItem(PICTURE + id);
    const t = byId(id);
    if (t) save({ ...t, bg: null });
  }

  // the code to share: colours, and the picture only if it comes from a link
  function code(theme) {
    const bg = theme.bg && theme.bg.link ? theme.bg : null;
    const data = { name: theme.name, base: theme.base, c: theme.c, bg };
    return CODE + btoa(unescape(encodeURIComponent(JSON.stringify(data))));
  }
  function fromCode(text) {
    const t = String(text || '').trim();
    if (!t.startsWith(CODE)) return null;
    try {
      const d = JSON.parse(decodeURIComponent(escape(atob(t.slice(CODE.length)))));
      if (!d || !d.c || !['bar', 'panel', 'desk', 'text', 'strong'].every((k) => valid(d.c[k]))) return null;
      const bg = d.bg && typeof d.bg.link === 'string' && /^https?:\/\//.test(d.bg.link) ? { where: 'desk', fit: 'fill', dim: 20, blur: 0, see: 85, ...d.bg } : null;
      return create(d.base === 'light' ? 'light' : 'dark', { name: String(d.name || ps.t('theme.newName')).slice(0, 40), base: d.base === 'light' ? 'light' : 'dark', c: d.c, bg });
    } catch (_) { return null; }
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

  ps.themes = { button, own, byId, builtIn, colours, resolve, picture, setFile, save, create, remove, dropPicture, code, fromCode, flip, isLight: () => resolve(s.get('theme')).light };
})();
