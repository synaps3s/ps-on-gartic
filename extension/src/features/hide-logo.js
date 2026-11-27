// Hides the faded Gartic Phone logo behind the paper. It's only a
// background on your screen: it was never part of the drawing.

(() => {
  const ps = window.PsOnGartic;

  function apply() {
    document.documentElement.classList.toggle('ps-no-logo', !!ps.settings.get('hideLogo'));
  }

  ps.on('settings', (k) => { if (k === 'hideLogo' || k === '*') apply(); });
  ps.on('start', apply);
})();
