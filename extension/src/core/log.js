// Log, counters and error capture behind the Debug window.

(() => {
  const ps = window.PsOnGartic;
  const KEEP = 1000;
  const started = Date.now();

  const entries = [];
  const counts = {};
  let errors = 0;

  function add(level, area, message, data) {
    const entry = { time: Date.now(), level, area, message };
    if (data instanceof Error) entry.data = data.stack || String(data);
    else if (data !== undefined) {
      try { entry.data = typeof data === 'string' ? data : JSON.stringify(data); } catch (_) { entry.data = String(data); }
    }
    entries.push(entry);
    if (entries.length > KEEP) entries.shift();
    if (level === 'error') errors++;
    ps.emit('log', entry);
    if (level === 'error') console.warn('[Ps On Gartic]', area + ':', message, data || '');
  }

  ps.log = {
    info: (area, message, data) => add('info', area, message, data),
    warn: (area, message, data) => add('warn', area, message, data),
    error: (area, message, data) => add('error', area, message, data),
    entries: () => entries.slice(),
    clear() { entries.length = 0; errors = 0; ps.emit('log', null); },
    errors: () => errors,
  };

  ps.stats = {
    add(name, by = 1) { counts[name] = (counts[name] || 0) + by; },
    max(name, value) { if (!(name in counts) || value > counts[name]) counts[name] = value; },
    set(name, value) { counts[name] = value; },
    all: () => ({ ...counts }),
    uptime: () => Date.now() - started,
    reset() { for (const k of Object.keys(counts)) delete counts[k]; },
  };

  // errors are logged, not thrown into Gartic's code
  ps.safe = (area, fn) => function (...args) {
    try { return fn.apply(this, args); } catch (e) { add('error', area, e.message, e); return undefined; }
  };

  // uncaught errors from our own files only
  const ours = (text) => typeof text === 'string' && text.includes('chrome-extension://') && /\/src\//.test(text);
  window.addEventListener('error', (e) => {
    const stack = e.error && e.error.stack;
    if (ours(stack) || ours(e.filename)) add('error', 'page', e.message, stack || e.filename);
  });
  window.addEventListener('unhandledrejection', (e) => {
    const r = e.reason;
    if (r && ours(r.stack)) add('error', 'page', r.message || String(r), r.stack);
  });

  // Read-only probe for strumenti/guarda-gartic.js (runs via AppleScript, outside the
  // page's JS world): fires 'ps-on-gartic:probe', reads the answer from data-ps-probe, which
  // is gone again after a few seconds. Private settings are already out of the log (settings.js).
  let probeTimer = 0;
  document.addEventListener('ps-on-gartic:probe', () => {
    const out = { version: ps.version, url: location.href, lang: document.documentElement.lang };
    try {
      out.screen = ps.gartic.screen();
      out.language = ps.i18n.current() + ' (setting: ' + ps.settings.get('language') + ')';
      const L = ps.lobby;
      if (L && L.here()) {
        out.lobby = {
          host: L.host(), tab: L.tab(), mode: L.mode(), store: !!L.store(), config: L.config(),
          gamesOnScreen: L.games().map((g) => [g.mode, g.name, g.on]),
          rulesOnScreen: L.rules().map((r) => [r.key, r.title, r.value]),
          catalog: ((c) => ({ games: (c.games || []).map((g) => g.mode + ' ' + g.name), rules: (c.rules || []).map((r) => r.key + ': ' + r.title + ' = ' + r.options.map((o) => o.value + ' ' + o.name).join(', ')) }))(L.catalog()),
          popup: L.popup(), link: L.link(), settingsLink: L.settingsLink(),
        };
      }
    } catch (e) { out.error = e.message + ' ' + e.stack; }
    out.log = entries.slice(-80).map((e) => new Date(e.time).toTimeString().slice(0, 8) + ' ' + e.level + ' ' + e.area + ': ' + e.message + (e.data ? ' ' + String(e.data).slice(0, 300) : ''));
    document.documentElement.setAttribute('data-ps-probe', JSON.stringify(out));
    clearTimeout(probeTimer);
    probeTimer = setTimeout(() => document.documentElement.removeAttribute('data-ps-probe'), 3000);
  });

  add('info', 'app', 'Ps On Gartic ' + ps.version + ' loaded');
})();
