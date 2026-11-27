// Everything the extension does is written down here, so the Debug window
// can show it, count it, and turn it into a report you can send me when
// something goes wrong.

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

  // Numbers for the Debug window: pieces sent, bytes, turns...
  ps.stats = {
    add(name, by = 1) { counts[name] = (counts[name] || 0) + by; },
    max(name, value) { if (!(name in counts) || value > counts[name]) counts[name] = value; },
    set(name, value) { counts[name] = value; },
    all: () => ({ ...counts }),
    uptime: () => Date.now() - started,
    reset() { for (const k of Object.keys(counts)) delete counts[k]; },
  };

  // Runs fn, and if it breaks, writes it down instead of breaking Gartic.
  ps.safe = (area, fn) => function (...args) {
    try { return fn.apply(this, args); } catch (e) { add('error', area, e.message, e); return undefined; }
  };

  // Errors that come from our own files, even ones nobody caught.
  const ours = (text) => typeof text === 'string' && text.includes('chrome-extension://') && /\/src\//.test(text);
  window.addEventListener('error', (e) => {
    const stack = e.error && e.error.stack;
    if (ours(stack) || ours(e.filename)) add('error', 'page', e.message, stack || e.filename);
  });
  window.addEventListener('unhandledrejection', (e) => {
    const r = e.reason;
    if (r && ours(r.stack)) add('error', 'page', r.message || String(r), r.stack);
  });

  add('info', 'app', 'Ps On Gartic ' + ps.version + ' loaded');
})();
