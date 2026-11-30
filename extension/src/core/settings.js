(() => {
  const ps = window.PsOnGartic;
  const KEY = 'ps-on-gartic:settings';

  const defaults = {
    langFollows: false,         // 0.8.4 migration flag
    language: 'auto',           // 'auto' (Gartic's), 'en', 'it', 'es'
    mode: 'ps',                 // 'ps' or 'classic' (Gartic's own UI)
    theme: 'dark',              // 'dark' or 'light'
    size: 'M',                  // UI scale: 'S', 'M', 'L', 'XL'
    layout: 'right',            // panels side: 'right' or 'left'
    toolsOpen: true,
    panelsOpen: true,
    panelsWidth: 320,
    filledShapes: false,
    // interface/tools-panel.js, Settings › Tools and keys
    toolsOrder: null,           // null: the default; tool ids, '|' a divider, '~' where the bottom group starts
    toolsHidden: [],
    toolsColumns: 1,            // 1 or 2
    toolKeysShown: false,       // the key's letter in the corner of each tool
    confirmDone: 'host',        // ask before Done: 'host' (only when you're the host), 'always', 'never'
    compact: false,             // Compact layout: tools on the chosen side, colours on the other, as in Gartic
    updateCheck: true,          // ask GitHub every few hours which version is the latest (src/bridge.js)
    fillGaps: 'small',          // the bucket closes gaps up to: 'off' (Gartic's own bucket), 'small', 'medium', 'large'
    colourKeys: true,           // Q, Shift + 1-8, [ and ] pick colours (core/keys.js)
    shapeKind: 'star',          // the Shapes tool: triangle, diamond, star, polygon, heart, arrow (features/shapes.js)
    shapeSides: 6,              // the polygon's sides
    gradientTo: '#ffffff',      // the gradient tool: from the colour in use to this one
    gradientFade: false,        // or to clear
    gradientSteps: 'some',      // bands: 'few', 'some', 'many' (features/shape-fill.js)
    fxStill: true,              // theme animations stand still while you draw (theme-fx.js)
    keys: {},                   // core/keys.js: tool id -> letter, '' for none; unset: the default
    // pen/engine.js
    penPressure: true,
    pressureFeel: 'medium',     // pressure curve: 'low', 'medium', 'high'
    pressureMin: 20,            // with pressure: the lightest touch draws this % of the picked size
    pressureMax: 100,           // and the hardest this %
    smoothing: 'medium',        // 'off', 'low', 'medium', 'high'
    ends: 'short',              // taper: 'off', 'short', 'long'
    symmetryAxis: 'v',          // 'v', 'h', 'both', 'k6', 'k8'
    perfectShapes: true,
    fineTip: 'off',             // smallest size override: 'off', '3', '2', '1'
    ghostColour: 'blue',        // 'blue' or 'pen'
    ghostDetail: 'all',         // 'all' or 'big'
    // pen/brushes.js, sketch layer
    brush: 'pen',               // an id in pen/brushes.js
    layer: 'drawing',           // 'drawing' (sent), 'sketch' (local only) or a waiting layer's id
    layers: [],                 // features/layers.js, bottom to top: { id, name, shown }
    sketchShown: true,
    sketchOpacity: 6,
    sketchColour: '#3d7bf0',
    // interface/animation-panel.js (Solo games)
    animFps: 8,                 // drawings a second, Gartic's album choices: 12, 8, 6, 2.4, 0.5
    onion: 0.25,                // the frame before, on the paper: 0, 0.25 (Gartic's) or 0.5
    // features/signature.js: strokes of [x, y] in a 760x300 box
    signature: [],
    signEvery: true,
    signCorner: 'bl',           // 'tl', 'tr', 'bl', 'br'
    signSize: 'S',              // 'XS', 'S', 'M', 'L'
    signOpacity: 6,             // 1-10, Gartic's opacity scale
    signColour: 'auto',         // 'auto', 'black', 'white', 'pen'
    signStyle: 'pen',           // features/signature.js STYLES
    introMine: false,           // signature intro at turn start
    // features/creator.js: the stream's Twitch chat
    creator: false,
    twitchChannel: '',
    verifyOn: false,
    verifyWord: '',
    chatVotes: true,
    chatPhrases: true,
    creatorFolded: false,
    introLength: 'medium',
    introName: true,            // "Drawn by <you>" in the intro      // how much of the album's replay it takes: 'short', 'medium', 'long'
    introReplay: false,         // features/album-intro.js
    hideLogo: true,
    studioLobby: true,          // interface/lobby-screen.js
    studioAlbum: true,          // interface/album-screen.js
    studioTurns: true,          // interface/turn-screen.js: first sentence, describe, scores
    palette: 'gartic',          // features/palettes.js: 'gartic', a ready-made id or one of yours
    customPalettes: [],
    customThemes: [],           // interface/themes.js; theme can also be one of their ids
    streamer: false,            // interface/album-screen.js: album pages wait until you put them on stream
    // features/words.js, Settings › Words
    wordsOn: true,
    wordsLists: {},             // language -> on; unset: only the language Gartic is in
    wordsAllowed: [],           // words of the ready-made lists turned off one by one
    wordsMine: [],
    wordsTricks: true,
    wordsInside: false,
    wordsTranslations: true,
    wordsCover: 'word',         // 'word' or 'all'
    wordsAlbumSkip: true,       // streamer mode: pages with a banned word are skipped
    wordsModAuto: true,         // moderator's page: blocked as they arrive
    wordsWarn: true,
    studioPopups: true,         // interface/popups.js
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
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    for (const k of Object.keys(defaults)) if (k in saved) values[k] = saved[k];
  } catch (e) {
    ps.log.warn('settings', 'Could not read saved settings, using the defaults', e);
  }
  // pre-0.8.4 default 'en' becomes 'auto', once
  if (!values.langFollows) { if (values.language === 'en') values.language = 'auto'; values.langFollows = true; }
  // a theme that no longer exists goes back to dark (it used to reset every theme but dark and light,
  // so the Gartic theme and yours were lost at each reload)
  if (!['dark', 'light', 'gartic'].includes(values.theme) && !(values.customThemes || []).some((t) => t && t.id === values.theme)) values.theme = 'dark';

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(values)); } catch (e) { ps.log.warn('settings', 'Could not save settings', e); }
  }
  // saved modes are gone since 0.28.0, from the saved settings too
  if (['modes', 'examplesAdded', 'activeMode'].some((k) => k in saved)) save();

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
  ps.classic = () => ps.settings.get('mode') === 'classic';
})();
