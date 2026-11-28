// Shared namespace; every file extends it, in manifest.json order.

(() => {
  if (window.PsOnGartic) return;

  const listeners = {};

  window.PsOnGartic = {
    name: 'Ps On Gartic',
    version: '0.25.0',
    author: 'synaps3s',

    on(event, fn) {
      (listeners[event] = listeners[event] || []).push(fn);
    },
    emit(event, data) {
      for (const fn of listeners[event] || []) {
        try { fn(data); } catch (e) { window.PsOnGartic.log && window.PsOnGartic.log.error('app', 'A listener of "' + event + '" failed', e); }
      }
    },
  };
})();
