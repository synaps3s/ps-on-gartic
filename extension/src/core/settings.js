(() => {
  const ps = window.PsOnGartic;
  const KEY = 'ps-on-gartic:settings';

  const defaults = {
    langFollows: false,         // 0.8.4 migration flag
    language: 'auto',           // 'auto' (Gartic's), 'en', 'it', 'es'
    mode: 'ps',                 // 'ps' or 'classic' (Gartic's own UI)
    look: 'gartic',             // 'gartic': our drawing screen dressed as Gartic's, the rest Gartic's (and other extensions'); 'studio': all ours
    lookChosen: false,          // asked once on Gartic's home page (interface/look-choice.js)
    gkSwatches: 0,              // the Gartic look's colours: steps bigger than the size that fits them all (+ and - over Palettes)
    theme: 'dark',              // 'dark', 'light', 'gartic' or one of customThemes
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
    penGaps: false,             // a line stays whole when a tablet loses the tip for an instant (1.0.5); off: 1.0.4's way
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
    drawingAt: 0,               // waiting layers under Drawing (0: Drawing at the bottom)
    sketchShown: true,
    sketchOpacity: 6,
    sketchColour: '#3d7bf0',
    sketchUnder: false,         // the Sketch under the drawing instead of over it
    // features/layers.js: the waiting layers ask before they go (by hand, or when the time runs short)
    confirmLayers: true,
    // features/perspective.js
    perspKind: 'one',           // 'one', 'two', 'threeUp', 'threeDown', 'iso'
    perspLines: 'some',         // 'few', 'some', 'many'
    perspSnap: true,            // the Line tool runs along the guides while they show
    // features/light.js
    lightHour: 'day',           // 'day', 'sunset', 'night', 'fog'
    lightSoft: false,           // three light coats of shade instead of one
    lightCast: true,            // a shadow on the ground
    lightSun: [380, 170],       // paper units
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
    chatHide: true,             // features/hidden.js: !hideme, and !hide / !unhide for the channel's moderators
    creatorFolded: false,
    introLength: 'medium',      // how much of the album's replay it takes: 'short', 'medium', 'long'
    introName: true,            // "Drawn by <you>" in the intro
    introReplay: false,         // features/album-intro.js
    hideLogo: true,
    studioLobby: true,          // interface/lobby-screen.js
    studioAlbum: true,          // interface/album-screen.js
    studioTurns: true,          // interface/turn-screen.js: first sentence, describe, scores
    studioMod: true,            // interface/mod-screen.js: the moderator's page
    palette: 'gartic',          // features/palettes.js: 'gartic', a ready-made id or one of yours
    customPalettes: [],
    customBrushes: [],          // pen/my-brushes.js, up to 5
    asciiStyle: 'mixed',        // pen/ascii.js: 'lines', 'shades', 'mixed', 'letters' or 'mine'
    asciiChars: '.:oO@',        // yours, lightest first
    customThemes: [],           // interface/themes.js; theme can also be one of their ids
    streamer: false,            // interface/album-screen.js: album pages wait until you put them on stream
    streamCover: false,         // what you get in a turn (the sentence to draw, the drawing to describe) comes covered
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
    // the other Gartic extensions (features/other-extensions.js): seen once, told about once, and how we live with them
    seenExtensions: [],
    othersTold: [],
    extStreamerPreview: false,  // Streamer Tools' preview panel over our drawing screen
    extArtistPalettes: true,    // Artist Tools' palettes in our palette list
    extArtistKeys: true,        // its keys stopped on our drawing screen (Gartic's still work)
    extArtistOverlays: true,    // its sketch layer and blockers out of sight on our drawing screen
    extAvatarsAlbum: true,      // custom avatars (Custom Avatars, Artist Tools) in our album too
    extGarticverseSkin: true,   // Garticverse's skin on our Gartic-look drawing screen too
  };

  // A saved value is used only if it's of the default's kind: one of another kind (damaged, or
  // written by something else) would stop the extension, and could only be undone by clearing
  // the site's data. Lists keep only the entries they can use.
  const kind = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);
  const isObj = (v) => kind(v) === 'object';
  const str = (v) => typeof v === 'string';
  const point = (p) => Array.isArray(p) && p.length >= 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]);
  const ITEMS = {
    customThemes: (t) => isObj(t) && str(t.id) && !!t.id && (t.c == null || isObj(t.c)) && (t.bg == null || isObj(t.bg)),
    customPalettes: (p) => isObj(p) && str(p.id) && !!p.id && Array.isArray(p.c),
    customBrushes: (b) => isObj(b) && str(b.id) && b.id.startsWith('my:'),
    layers: (l) => isObj(l) && str(l.id) && !!l.id && str(l.name),
    signature: (st) => Array.isArray(st) && st.every(point),
    toolsOrder: str, toolsHidden: str, recentColours: str, wordsAllowed: str, wordsMine: str,
    seenExtensions: str, othersTold: str,
  };
  // null and a list: no order saved yet, or yours
  const NULL_OR = { toolsOrder: 'array' };
  function usable(k, v) {
    const d = defaults[k];
    if (d === null) return v === null || kind(v) === NULL_OR[k];
    if (kind(v) !== kind(d)) return false;
    return typeof v !== 'number' || Number.isFinite(v);
  }
  // the saved value as this version can use it, or undefined
  function clean(k, v) {
    if (!usable(k, v)) return undefined;
    if (k === 'lightSun') return point(v) ? [v[0], v[1]] : undefined;
    if (Array.isArray(v) && ITEMS[k]) return v.filter(ITEMS[k]);
    if (k === 'reference') {
      const out = { ...defaults.reference };
      for (const f of Object.keys(out)) if (kind(v[f]) === kind(out[f])) out[f] = v[f];
      return out;
    }
    return v;
  }

  function read() {
    try { const v = JSON.parse(localStorage.getItem(KEY) || '{}'); return isObj(v) ? v : {}; } catch (e) {
      ps.log.warn('settings', 'Could not read saved settings, using the defaults', e);
      return {};
    }
  }
  function load(saved, quiet) {
    const out = { ...defaults };
    const off = [];
    for (const k of Object.keys(defaults)) {
      if (!(k in saved)) continue;
      const v = clean(k, saved[k]);
      if (v === undefined) off.push(k); else out[k] = v;
    }
    if (off.length && !quiet) ps.log.warn('settings', 'Saved settings of the wrong kind, back to the default: ' + off.join(', '));
    return out;
  }

  const saved = read();
  let values = load(saved);
  // changed in this tab and not saved yet: only these are written, so another tab's changes stay
  const dirty = new Set();
  // pre-0.8.4 default 'en' becomes 'auto', once
  if (!values.langFollows) { if (values.language === 'en') values.language = 'auto'; values.langFollows = true; dirty.add('language').add('langFollows'); }
  // a theme that no longer exists goes back to dark (it used to reset every theme but dark and light,
  // so the Gartic theme and yours were lost at each reload)
  if (!['dark', 'light', 'gartic'].includes(values.theme) && !values.customThemes.some((t) => t.id === values.theme)) { values.theme = 'dark'; dirty.add('theme'); }
  // saved before there was a look to choose (0.28, 0.29): theirs was Studio, and stays until they choose
  if (Object.keys(saved).length && !('look' in saved)) { values.look = 'studio'; dirty.add('look'); }

  // what's saved now, with this tab's own changes on top
  function save() {
    const now = read();
    const out = {};
    for (const k of Object.keys(defaults)) {
      const v = dirty.has(k) || !(k in now) ? undefined : clean(k, now[k]);
      out[k] = v === undefined ? values[k] : v;
    }
    try { localStorage.setItem(KEY, JSON.stringify(out)); dirty.clear(); } catch (e) { ps.log.warn('settings', 'Could not save settings', e); return; }
    // src/bridge.js copies them for the other site (the moderator's page is mod.garticphone.com)
    window.postMessage({ psSettingsSaved: true }, '*');
  }
  // saved modes are gone since 0.28.0, from the saved settings too; and what was of the wrong kind
  if (['modes', 'examplesAdded', 'activeMode'].some((k) => k in saved) || dirty.size || Object.keys(defaults).some((k) => k in saved && clean(k, saved[k]) === undefined)) save();

  // another tab of Gartic saved, or the other site (src/bridge.js): its changes come here too
  function reload(where) {
    const next = load(read(), true);
    const changed = Object.keys(defaults).filter((k) => !dirty.has(k) && JSON.stringify(values[k]) !== JSON.stringify(next[k]));
    if (!changed.length) return;
    for (const k of changed) values[k] = next[k];
    ps.log.info('settings', 'Changed ' + where + ': ' + changed.join(', '));
    for (const k of changed) ps.emit('settings', k);
  }
  window.addEventListener('storage', (e) => {
    if (e.storageArea === localStorage && (e.key === KEY || e.key === null)) reload('in another tab');
  });
  window.addEventListener('message', (e) => {
    if (e.source === window && e.data && e.data.psOnGarticBridge && e.data.psSettings === 'changed') reload('on the other site');
  });

  // what the log and the report may show: the chat's verify word and channel stay out of them
  const PRIVATE = ['verifyWord', 'twitchChannel'];
  const shown = (k, v) => (PRIVATE.includes(k) ? (v ? '(set)' : '(empty)') : v);

  ps.settings = {
    get: (k) => values[k],
    all: () => ({ ...values }),
    shown: () => Object.fromEntries(Object.entries(values).map(([k, v]) => [k, shown(k, v)])),
    set(k, v) {
      if (JSON.stringify(values[k]) === JSON.stringify(v)) return;
      values[k] = v;
      dirty.add(k);
      save();
      ps.log.info('settings', k + ' = ' + JSON.stringify(shown(k, v)));
      ps.emit('settings', k);
    },
    reset() {
      values = { ...defaults };
      for (const k of Object.keys(defaults)) dirty.add(k);
      save();
      ps.log.info('settings', 'Everything back to the defaults');
      ps.emit('settings', '*');
    },
  };
  ps.classic = () => ps.settings.get('mode') === 'classic';
  // our lobby, album, turns, popups and moderator page: off in the Gartic look, where they're Gartic's own
  ps.studio = (key) => ps.settings.get('look') !== 'gartic' && (key === 'studioMod' ? ps.settings.get(key) !== false : !!ps.settings.get(key));
})();
