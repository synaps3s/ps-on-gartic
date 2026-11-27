// Starts everything once Gartic's page is there.

(() => {
  const ps = window.PsOnGartic;

  function start() {
    ps.i18n.use(ps.settings.get('language'));
    ps.layout.build();
    ps.emit('start');
    ps.log.info('app', 'Ready');

    // Gartic Big Canvas does some of the same things in its own way,
    // and the two fight over the paper size
    setTimeout(() => {
      if (document.querySelector('#gbc-menu, #gbc-ui, [id^="gbc-"]')) {
        ps.log.warn('app', 'Gartic Big Canvas is also on: turn one of them off in chrome://extensions');
      }
    }, 3000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ps.safe('app', start));
  else ps.safe('app', start)();
})();
