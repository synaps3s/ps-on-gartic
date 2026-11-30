// Shared namespace; every file extends it, in manifest.json order.

(() => {
  if (window.PsOnGartic) return;

  const listeners = {};

  window.PsOnGartic = {
    name: 'Ps On Gartic',
    version: '0.28.1',
    author: 'synaps3s',

    on(event, fn) {
      (listeners[event] = listeners[event] || []).push(fn);
    },
    emit(event, data) {
      for (const fn of listeners[event] || []) {
        try { fn(data); } catch (e) { window.PsOnGartic.log && window.PsOnGartic.log.error('app', 'A listener of "' + event + '" failed', e); }
      }
    },

    // a key pressed in another extension's window: outside Gartic's page and outside ours. Its
    // typing can't always be seen (a closed shadow root shows only its host), so all its keys are its own
    elsewhere(e) {
      const path = e.composedPath ? e.composedPath() : [e.target];
      const t = path[0];
      if (!t || !t.nodeType || t === document.body || t === document.documentElement) return false;
      if (path.some((n) => n && n.tagName === 'PS-ON-GARTIC')) return false;
      const page = document.getElementById('__next');
      return !(page && page.contains(t));
    },
  };
})();
