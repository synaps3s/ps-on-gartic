// Your choices, remembered between games (in this browser only).

(() => {
  const ps = window.PsOnGartic;
  const KEY = 'ps-on-gartic:settings';

  const defaults = {
    language: 'en',
    mode: 'ps',                 // 'ps': our screen, 'classic': Gartic as it comes
    theme: 'dark',              // 'dark', 'light', 'gartic'
    accent: '#7c5cff',
    size: 'M',                  // buttons and text: 'S', 'M', 'L', 'XL'
    layout: 'right',            // panels on the 'right' (tools left), or 'left' for left-handed
    toolsOpen: true,
    panelsOpen: true,
    panelsWidth: 320,
    filledShapes: false,
    hideLogo: true,
    tabIcon: true,
    translate: true,
    translateTo: (navigator.language || 'en').slice(0, 2).toLowerCase(),
    showOriginal: true,
    grid: false,
    gridStep: 1,
    reference: { open: false, x: 40, y: 90, w: 320 },
    recentColours: [],
  };

  let values = { ...defaults };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    for (const k of Object.keys(defaults)) if (k in saved) values[k] = saved[k];
  } catch (e) {
    ps.log.warn('settings', 'Could not read saved settings, using the defaults', e);
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(values)); } catch (e) { ps.log.warn('settings', 'Could not save settings', e); }
  }

  ps.settings = {
    get: (k) => values[k],
    all: () => ({ ...values }),
    set(k, v) {
      if (JSON.stringify(values[k]) === JSON.stringify(v)) return;
      values[k] = v;
      save();
      ps.log.info('settings', k + ' = ' + JSON.stringify(v));
      ps.emit('settings', k);
    },
    reset() {
      values = { ...defaults };
      save();
      ps.log.info('settings', 'Everything back to the defaults');
      ps.emit('settings', '*');
    },
  };
})();
