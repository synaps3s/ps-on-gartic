// The one thing every other file shares: window.PsOnGartic.
// Each file adds its own part to it, in the order manifest.json lists them.

(() => {
  if (window.PsOnGartic) return;

  const listeners = {};

  window.PsOnGartic = {
    name: 'Ps On Gartic',
    version: '0.1.2',
    author: 'synaps3s',

    // A tiny message board: one part says something happened, others react.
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
