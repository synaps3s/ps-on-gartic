(() => {
  const ps = window.PsOnGartic;

  // the moderator's page: only our panel over it
  function startMod() {
    ps.i18n.use(ps.settings.get('language'));
    ps.ui.mount();
    ps.ui.frame().append(ps.modScreen.build());
    ps.emit('mod-start');
    ps.log.info('app', 'Ready, moderator\'s page');
  }

  function start() {
    if (ps.modPage.site()) { startMod(); return; }
    ps.i18n.use(ps.settings.get('language'));
    ps.layout.build();
    ps.emit('start');
    ps.log.info('app', 'Ready');

    // Gartic Big Canvas fights over the canvas size
    setTimeout(() => {
      if (document.querySelector('#gbc-menu-btn, #gbc-ui, #gbc-overlay')) {
        ps.log.warn('app', 'Gartic Big Canvas is also on: turn one of them off in chrome://extensions');
      }
    }, 3000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ps.safe('app', start));
  else ps.safe('app', start)();
})();
