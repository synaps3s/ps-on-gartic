// Translates the previous player's text with Chrome's on-device Translator.
// A new language pair must be downloaded once, and Chrome allows that only from a click.

(() => {
  const ps = window.PsOnGartic;

  const prompt = { original: '', translated: '', from: '', status: 'none' };
  const translators = {};
  let pending = null;

  const SCRIPTS = [
    [/[぀-ヿ]/, 'ja'], [/[가-힯]/, 'ko'], [/[一-鿿]/, 'zh'], [/[Ѐ-ӿ]/, 'ru'],
    [/[؀-ۿ]/, 'ar'], [/[Ͱ-Ͽ]/, 'el'], [/[֐-׿]/, 'he'], [/[฀-๿]/, 'th'],
  ];
  const WORDS = {
    en: 'the a an is are on of and with in to at his her it this that who what',
    it: 'il lo la i gli le un una che di con e del della nel sul sono non per',
    es: 'el la los las un una que de con y en es del al por para su',
    pt: 'o a os as um uma que de com e em do da no na para seu sua',
    fr: 'le la les un une que de avec et en est du des au sur pour dans',
    de: 'der die das ein eine und mit ist auf im zu den dem von nicht',
  };
  const HINTS = [[/ñ/, 'es'], [/[ãõç]/, 'pt'], [/[ßäöü]/, 'de'], [/[èòàù]/, 'it'], [/[êâîôû]/, 'fr']];

  // fallback when Chrome's LanguageDetector is missing
  function guess(text) {
    for (const [re, code] of SCRIPTS) if (re.test(text)) return code;
    const words = text.toLowerCase().split(/[^a-zà-ÿ']+/).filter(Boolean);
    const score = {};
    for (const [code, list] of Object.entries(WORDS)) {
      const set = new Set(list.split(' '));
      score[code] = words.filter((w) => set.has(w)).length;
    }
    for (const [re, code] of HINTS) if (re.test(text)) score[code] = (score[code] || 0) + 1.5;
    const best = Object.entries(score).sort((a, b) => b[1] - a[1])[0];
    return best && best[1] > 0 ? best[0] : '';
  }

  async function detect(text) {
    try {
      if ('LanguageDetector' in self && (await LanguageDetector.availability()) === 'available') {
        const [top] = await (await LanguageDetector.create()).detect(text);
        if (top && top.confidence > 0.6) return top.detectedLanguage;
      }
    } catch (e) { ps.log.warn('translate', 'Chrome\'s language detector failed, guessing instead', e); }
    return guess(text);
  }

  // -> { status, from, translated }; status: 'done', 'same', 'needs-download', 'unknown', 'unavailable', 'failed'
  async function text(original) {
    const to = ps.settings.get('translateTo');
    if (!('Translator' in self)) return { status: 'unavailable' };
    const from = await detect(original);
    if (!from) return { status: 'unknown' };
    if (from === to) return { status: 'same', from };
    const pair = { sourceLanguage: from, targetLanguage: to };
    const key = from + '>' + to;
    try {
      if (!translators[key]) {
        const can = await Translator.availability(pair);
        ps.log.info('translate', key + ': ' + can);
        if (can === 'unavailable') return { status: 'unavailable', from };
        if (can !== 'available') return { status: 'needs-download', from, pair, key, text: original };
        translators[key] = await Translator.create(pair);
      }
      const translated = await translators[key].translate(original);
      ps.stats.add('texts translated');
      return { status: 'done', from, translated };
    } catch (e) {
      ps.log.error('translate', 'Translation failed', e);
      return { status: 'failed', from };
    }
  }

  function update(changes) {
    Object.assign(prompt, changes);
    ps.emit('prompt', { ...prompt });
  }

  async function run(original) {
    update({ original, translated: '', from: '', status: 'working' });
    if (!original || !ps.settings.get('translate')) { update({ status: 'off' }); return; }
    const r = await text(original);
    if (r.status === 'needs-download') pending = r;
    if (r.status === 'unknown') ps.log.info('translate', 'Could not tell the language of "' + original + '"');
    update({ from: r.from || '', translated: r.translated || '', status: r.status });
  }

  // must run from a click; which: a text() result (default: the prompt's)
  async function download(which) {
    const need = which || pending;
    if (!need || !need.pair) return;
    if (!which) { pending = null; update({ status: 'downloading' }); }
    try {
      translators[need.key] = await Translator.create({
        ...need.pair,
        monitor(m) { m.addEventListener('downloadprogress', (e) => ps.log.info('translate', 'Downloading ' + need.key + ': ' + Math.round(e.loaded * 100) + '%')); },
      });
      ps.log.info('translate', 'Language pack ' + need.key + ' ready');
      if (!which) await run(need.text);
    } catch (e) {
      ps.log.error('translate', 'Could not download ' + need.key, e);
      if (!which) update({ status: 'failed' });
    }
  }

  ps.translate = { current: () => ({ ...prompt }), run, text, download, guess };

  // the previous player's text arrives with the turn
  ps.on('turn', (turn) => {
    const p = turn && turn.previous;
    const t = typeof p === 'string' ? p : p && typeof p.data === 'string' ? p.data : p && typeof p.text === 'string' ? p.text : '';
    run(t.trim());
  });
  ps.on('settings', (k) => {
    if (k === 'translate' || k === 'translateTo') run(prompt.original);
  });
})();
