// A theme's looks beyond its colours (interface/themes.js): corners, how the picked tool shows,
// glow, lines, shadows, font, and pictures, GIFs or videos in the bars and on some buttons.
// Files from your computer are copied into this browser (IndexedDB of garticphone.com): they
// never leave it, and a theme's code only carries links. Animations stop while you draw.
//   theme.style = { corners, pick, glow, glowColour, pulse, lines, shadow, font }
//   theme.fx = { [slot]: { file | link, kind: 'image' | 'video', op, fit } }

(() => {
  const ps = window.PsOnGartic;
  const s = ps.settings;
  const MAX_BYTES = 30 * 1024 * 1024;

  // where an animation can go: the frame's own bars, and two buttons (pictures and GIFs only)
  const SLOTS = {
    top: { at: ':scope > header.bar' },
    options: { at: ':scope > .opts' },
    tools: { at: ':scope > nav.tools' },
    side: { at: ':scope > aside.side' },
    bottom: { at: ':scope > .paperbar' },
    done: { at: ':scope > header.bar .btn.main', still: true },
    tool: { at: ':scope > nav.tools .tool.on:not(.mode)', still: true },
  };

  const STYLE = { corners: 'round', pick: 'fill', glow: 'off', glowColour: null, pulse: false, lines: true, shadow: false, font: 'atkinson' };
  const RADII = { square: [2, 2], round: [6, 6], soft: [11, 13], pill: [999, 999] };
  const FONTS = {
    atkinson: '"Ps Atkinson", "Atkinson Hyperlegible Next", system-ui, sans-serif',
    system: 'system-ui, -apple-system, "Segoe UI", sans-serif',
    rounded: 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Varela Round", system-ui, sans-serif',
    serif: 'ui-serif, Georgia, "Times New Roman", serif',
    mono: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
  };

  // ----- files, kept in this browser -----

  let dbJob = null;
  function db() {
    if (!dbJob) {
      dbJob = new Promise((done, fail) => {
        const req = indexedDB.open('ps-on-gartic', 1);
        req.onupgradeneeded = () => req.result.createObjectStore('media');
        req.onsuccess = () => done(req.result);
        req.onerror = () => fail(req.error);
      });
    }
    return dbJob;
  }
  const run = (mode, fn) => db().then((d) => new Promise((done, fail) => {
    const tx = d.transaction('media', mode);
    const req = fn(tx.objectStore('media'));
    tx.oncomplete = () => done(req && req.result);
    tx.onerror = () => fail(tx.error);
  }));

  const kindOf = (type) => (/^video\//.test(type) ? 'video' : 'image');
  const linkKind = (url) => (/\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(url) ? 'video' : 'image');

  // resolves to { file, kind } or null (not a picture or video, or too big)
  async function keep(file) {
    if (!file || !/^(image|video)\//.test(file.type)) return null;
    if (file.size > MAX_BYTES) return { tooBig: true };
    const id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    await run('readwrite', (st) => st.put(file, id));
    share(id, file);
    return { file: id, kind: kindOf(file.type) };
  }

  // the moderator's page is another site, with an IndexedDB of its own: src/bridge.js keeps a
  // copy of each file (up to 2 MB) and hands it over there
  const share = (id, blob) => window.postMessage({ psFileKeep: { id, blob } }, '*');
  function shared(id) {
    return new Promise((done) => {
      const on = (e) => {
        const f = e.source === window && e.data && e.data.psOnGarticBridge && e.data.psFile;
        if (!f || f.id !== id) return;
        end(f.blob instanceof Blob ? f.blob : null);
      };
      const end = (blob) => { window.removeEventListener('message', on); clearTimeout(wait); done(blob); };
      const wait = setTimeout(() => end(null), 3000);
      window.addEventListener('message', on);
      window.postMessage({ psFileAsk: id }, '*');
    });
  }
  const urls = new Map();
  function urlOf(ref) {
    if (!ref) return Promise.resolve(null);
    if (ref.link) return Promise.resolve(ref.link);
    if (!ref.file) return Promise.resolve(null);
    if (!urls.has(ref.file)) {
      const id = ref.file;
      urls.set(id, run('readonly', (st) => st.get(id)).catch(() => null)
        .then((blob) => blob || shared(id).then((b) => { if (b) run('readwrite', (st) => st.put(b, id)).catch(() => {}); return b; }))
        .then((blob) => (blob ? URL.createObjectURL(blob) : null)).catch(() => null));
    }
    return urls.get(ref.file);
  }

  // files no theme uses any more. Another Gartic tab shares these files: what it saved counts
  // too, and a file kept in the last few minutes may be one it hasn't saved a theme with yet
  const FRESH = 10 * 60 * 1000;
  const keptAt = (id) => parseInt(String(id).slice(1, 9), 36); // 'm' + Date.now() in base 36 + 4 random
  function savedThemes() {
    try {
      const list = JSON.parse(localStorage.getItem('ps-on-gartic:settings') || '{}').customThemes;
      return Array.isArray(list) ? list : [];
    } catch (_) { return []; }
  }
  function inUse(themes) {
    const used = new Set();
    for (const t of themes) {
      if (!t || typeof t !== 'object') continue;
      for (const ref of Object.values(t.fx || {})) if (ref && ref.file) used.add(ref.file);
      if (t.bg && t.bg.file) used.add(t.bg.file);
      if (t.logo && t.logo.file) used.add(t.logo.file);
    }
    return used;
  }
  // kept before they were shared (1.0.9 and older): the bridge takes those it hasn't got
  function shareAll() {
    for (const id of inUse(ps.themes.own())) run('readonly', (st) => st.get(id)).then((blob) => { if (blob) share(id, blob); }).catch(() => {});
  }
  async function tidy() {
    const used = inUse([...ps.themes.own(), ...savedThemes()]);
    const keys = await run('readonly', (st) => st.getAllKeys()).catch(() => []);
    for (const k of keys || []) {
      if (used.has(k) || Date.now() - keptAt(k) < FRESH) continue;
      await run('readwrite', (st) => st.delete(k)).catch(() => {});
      const url = urls.get(k);
      urls.delete(k);
      if (url) url.then((u) => { if (u) { URL.revokeObjectURL(u); frames.delete(u); } });
    }
  }

  // ----- on screen -----

  let still = false; // drawing right now

  const style = (t) => ({ ...STYLE, ...((t && t.style) || {}) });

  function applyStyle() {
    const frame = ps.ui.frame && ps.ui.frame();
    if (!frame) return;
    const r = ps.themes.resolve(s.get('theme'));
    const st = style(r.theme);
    const [btn, tool] = RADII[st.corners] || RADII.round;
    frame.style.setProperty('--r-btn', btn + 'px');
    frame.style.setProperty('--r-tool', tool + 'px');
    frame.style.setProperty('--font', FONTS[st.font] || FONTS.atkinson);
    frame.style.setProperty('--glow', st.glowColour || r.vars.strong);
    for (const p of ['fill', 'outline', 'glow']) frame.classList.toggle('pick-' + p, st.pick === p);
    frame.classList.toggle('glow-main', st.glow === 'main');
    frame.classList.toggle('glow-all', st.glow === 'all');
    frame.classList.toggle('glow-pulse', st.glow !== 'off' && st.pulse);
    frame.classList.toggle('no-lines', !st.lines);
    frame.classList.toggle('shadows', !!st.shadow);
  }

  // one layer per place: an element behind the place's content, or a <video>
  function layerFor(host, ref, url, slot) {
    let fx = host.querySelector(':scope > .fx');
    const key = url + '|' + ref.kind + '|' + ref.fit + '|' + ref.op;
    if (fx && fx.dataset.key === key) return fx;
    if (fx) fx.remove();
    const video = ref.kind === 'video' && !SLOTS[slot].still;
    fx = document.createElement(video ? 'video' : 'i');
    fx.className = 'fx';
    fx.dataset.key = key;
    fx.setAttribute('aria-hidden', 'true');
    fx.style.opacity = String((ref.op != null ? ref.op : 100) / 100);
    if (video) {
      Object.assign(fx, { src: url, muted: true, loop: true, autoplay: true, playsInline: true });
      fx.style.objectFit = ref.fit === 'contain' ? 'contain' : 'cover';
      if (!still) fx.play().catch(() => {});
    } else {
      fx.style.backgroundImage = 'url("' + url + '")';
      fx.style.backgroundSize = ref.fit === 'contain' ? 'contain' : ref.fit === 'tile' ? 'auto 100%' : 'cover';
      fx.style.backgroundRepeat = ref.fit === 'tile' ? 'repeat' : 'no-repeat';
      still && freeze(fx, url);
    }
    host.prepend(fx);
    if (slot === 'side' || slot === 'tools') follow(host);
    return fx;
  }

  // a panel that scrolls: its layer stays in view
  function follow(host) {
    const place = () => { host.style.setProperty('--fx-top', host.scrollTop + 'px'); host.style.setProperty('--fx-h', host.clientHeight + 'px'); };
    if (!host.dataset.fxFollow) { host.dataset.fxFollow = '1'; host.addEventListener('scroll', place, { passive: true }); }
    place();
  }

  // a GIF can't be paused: while you draw it's swapped for its first frame
  const frames = new Map();
  function firstFrame(url) {
    if (!frames.has(url)) {
      frames.set(url, new Promise((done) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          try {
            const c = document.createElement('canvas');
            c.width = img.naturalWidth; c.height = img.naturalHeight;
            c.getContext('2d').drawImage(img, 0, 0);
            done(c.toDataURL());
          } catch (_) { done(null); }
        };
        img.onerror = () => done(null);
        img.src = url;
      }));
    }
    return frames.get(url);
  }
  function freeze(fx, url) {
    firstFrame(url).then((f) => { if (f && still && fx.isConnected) fx.style.backgroundImage = 'url("' + f + '")'; });
  }

  let applying = 0;
  async function applyFx() {
    const frame = ps.ui.frame && ps.ui.frame();
    if (!frame) return;
    const job = ++applying;
    const t = ps.themes.resolve(s.get('theme')).theme;
    const fx = (t && t.fx) || {};
    for (const [slot, spec] of Object.entries(SLOTS)) {
      const hosts = [...frame.querySelectorAll(spec.at)];
      // the picked tool moves: its layer goes with it
      for (const old of frame.querySelectorAll('.fx-host')) if (!hosts.includes(old) && old.dataset.fxSlot === slot) { old.classList.remove('fx-host'); const f = old.querySelector(':scope > .fx'); if (f) f.remove(); }
      const ref = fx[slot];
      const url = ref ? await urlOf(ref) : null;
      if (job !== applying) return;
      for (const host of hosts) {
        if (!url) { const f = host.querySelector(':scope > .fx'); if (f) f.remove(); host.classList.remove('fx-host'); continue; }
        host.classList.add('fx-host');
        host.dataset.fxSlot = slot;
        layerFor(host, ref, url, slot);
      }
    }
    await applyDesk(frame, t, job);
  }

  // the desk around the paper: GIFs and videos go on a layer with a hole for the paper
  let desk = null;
  async function applyDesk(frame, t, job) {
    const bg = t && t.bg;
    const moving = bg && (bg.kind === 'video' || bg.animated);
    const url = moving ? await urlOf(bg) : null;
    if (job !== applying) return;
    if (!url) { if (desk) { desk.remove(); desk = null; } frame.classList.remove('desk-fx'); return; }
    const key = [url, bg.kind, bg.fit, bg.dim, bg.blur].join('|');
    if (!desk || desk.dataset.key !== key || !desk.isConnected) {
      if (desk) desk.remove();
      const video = bg.kind === 'video';
      desk = document.createElement(video ? 'video' : 'i');
      desk.className = 'fx-desk';
      desk.dataset.key = key;
      desk.setAttribute('aria-hidden', 'true');
      desk.style.filter = 'blur(' + (bg.blur || 0) + 'px) brightness(' + (1 - (bg.dim || 0) / 100) + ')';
      if (video) {
        Object.assign(desk, { src: url, muted: true, loop: true, autoplay: true, playsInline: true });
        desk.style.objectFit = bg.fit === 'fit' ? 'contain' : 'cover';
        if (!still) desk.play().catch(() => {});
      } else {
        desk.style.backgroundImage = 'url("' + url + '")';
        desk.style.backgroundSize = bg.fit === 'fit' ? 'contain' : bg.fit === 'tile' ? 'calc(var(--s) * 360px) auto' : 'cover';
        desk.style.backgroundRepeat = bg.fit === 'tile' ? 'repeat' : 'no-repeat';
        desk.dataset.url = url;
      }
      // over the masks, under everything else
      const masks = frame.querySelectorAll(':scope > .mask');
      const last = masks[masks.length - 1];
      if (last) last.after(desk); else frame.prepend(desk);
    }
    frame.classList.add('desk-fx');
  }

  // with the masks: only on our drawing screen
  setInterval(ps.safe('theme-fx', () => {
    const frame = ps.ui.frame && ps.ui.frame();
    if (!frame) return;
    if (desk) {
      const mask = frame.querySelector(':scope > .mask');
      desk.classList.toggle('hidden', !mask || mask.classList.contains('hidden'));
    }
    for (const h of frame.querySelectorAll('[data-fx-follow]')) if (h.querySelector(':scope > .fx')) h.style.setProperty('--fx-h', h.clientHeight + 'px');
    applyFx();
  }), 500);

  function setStill(on) {
    if (on === still) return;
    still = on;
    const frame = ps.ui.frame && ps.ui.frame();
    if (!frame) return;
    for (const v of frame.querySelectorAll('video.fx, video.fx-desk')) { if (on) v.pause(); else v.play().catch(() => {}); }
    for (const fx of frame.querySelectorAll('i.fx, i.fx-desk')) {
      const url = fx.dataset.url || (fx.dataset.key || '').split('|')[0];
      if (on) freeze(fx, url); else fx.style.backgroundImage = 'url("' + url + '")';
    }
  }
  const onPaper = (e) => ps.gartic.onPaper(e.target);
  window.addEventListener('pointerdown', (e) => { if (s.get('fxStill') && onPaper(e)) setStill(true); }, true);
  for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, () => { if (still) setTimeout(() => setStill(false), 400); }, true);

  // the theme's layout, when it has one and you pick the theme
  const LAYOUT = ['layout', 'compact', 'toolsColumns', 'toolsOrder', 'toolsHidden', 'panelsWidth', 'toolsOpen', 'panelsOpen'];
  const layoutNow = () => LAYOUT.reduce((o, k) => ({ ...o, [k]: s.get(k) }), {});
  function applyLayout(t) {
    if (!t || !t.layout) return;
    for (const k of LAYOUT) if (k in t.layout && JSON.stringify(s.get(k)) !== JSON.stringify(t.layout[k])) s.set(k, t.layout[k]);
  }

  let lastTheme = s.get('theme');
  ps.on('settings', (k) => {
    if (['theme', 'customThemes', '*'].includes(k)) { applyStyle(); applyFx(); }
    if (k === 'theme' && s.get('theme') !== lastTheme) { lastTheme = s.get('theme'); applyLayout(ps.themes.byId(lastTheme)); }
  });
  ps.on('start', () => { applyStyle(); applyFx(); setTimeout(shareAll, 5000); setTimeout(() => tidy().catch(() => {}), 30000); });
  ps.on('language', () => setTimeout(() => { applyStyle(); applyFx(); }, 0));
  ps.on('gartic-changed', () => applyFx());

  ps.themeFx = { SLOTS: Object.keys(SLOTS), STYLE, FONTS: Object.keys(FONTS), keep, urlOf, linkKind, tidy, style, layoutNow, applyLayout, LAYOUT, firstFrame, still: () => still };
})();
