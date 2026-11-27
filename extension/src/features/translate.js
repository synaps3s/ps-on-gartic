// Translates what the previous player wrote into your language.
//
// It uses the translator built into Chrome, which works on your computer:
// nothing anyone writes is sent anywhere. The first time a pair of
// languages is needed Chrome has to download it once, and Chrome only
// allows that after a click, so in that case a button asks for it.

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

  // Our own guess, for when Chrome's language detector isn't there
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

  function update(changes) {
    Object.assign(prompt, changes);
    ps.emit('prompt', { ...prompt });
  }

  async function run(text) {
    const to = ps.settings.get('translateTo');
    update({ original: text, translated: '', from: '', status: 'working' });
    if (!text || !ps.settings.get('translate')) { update({ status: 'off' }); return; }
    if (!('Translator' in self)) { update({ status: 'unavailable' }); ps.log.warn('translate', 'This Chrome has no built-in translator'); return; }
    const from = await detect(text);
    if (!from) { update({ status: 'unknown' }); ps.log.info('translate', 'Could not tell the language of "' + text + '"'); return; }
    if (from === to) { update({ from, status: 'same' }); return; }
    const pair = { sourceLanguage: from, targetLanguage: to };
    const key = from + '>' + to;
    try {
      if (!translators[key]) {
        const can = await Translator.availability(pair);
        ps.log.info('translate', key + ': ' + can);
        if (can === 'unavailable') { update({ from, status: 'unavailable' }); return; }
        if (can !== 'available') { pending = { text, pair, key }; update({ from, status: 'needs-download' }); return; }
        translators[key] = await Translator.create(pair);
      }
      const translated = await translators[key].translate(text);
      ps.stats.add('prompts translated');
      update({ from, translated, status: 'done' });
    } catch (e) {
      ps.log.error('translate', 'Translation failed', e);
      update({ from, status: 'failed' });
    }
  }

  ps.translate = {
    current: () => ({ ...prompt }),
    run,
    guess,
    // Called from a click, so Chrome lets the language pack download
    async download() {
      if (!pending) return;
      const { text, pair, key } = pending;
      pending = null;
      update({ status: 'downloading' });
      try {
        translators[key] = await Translator.create({
          ...pair,
          monitor(m) { m.addEventListener('downloadprogress', (e) => ps.log.info('translate', 'Downloading ' + key + ': ' + Math.round(e.loaded * 100) + '%')); },
        });
        ps.log.info('translate', 'Language pack ' + key + ' ready');
        await run(text);
      } catch (e) {
        ps.log.error('translate', 'Could not download ' + key, e);
        update({ status: 'failed' });
      }
    },
  };

  // What the previous player wrote comes with the start of the turn
  ps.on('turn', (turn) => {
    const p = turn && turn.previous;
    const text = typeof p === 'string' ? p : p && typeof p.data === 'string' ? p.data : p && typeof p.text === 'string' ? p.text : '';
    run(text.trim());
  });
  ps.on('settings', (k) => {
    if (k === 'translate' || k === 'translateTo') run(prompt.original);
  });
})();
