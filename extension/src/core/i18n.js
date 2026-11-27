// Strings live in src/locales/; a new language is a copy of en.js listed in manifest.json.

(() => {
  const ps = window.PsOnGartic;
  const languages = {};
  let current = 'en';

  ps.i18n = {
    add(code, name, strings) { languages[code] = { name, strings }; },
    list: () => Object.entries(languages).map(([code, l]) => ({ code, name: l.name })),
    use(code) {
      if (code === 'auto') code = ps.i18n.gartic();
      if (languages[code]) { current = code; ps.emit('language', code); }
    },
    gartic() {
      const lang = (document.documentElement.lang || '').slice(0, 2).toLowerCase();
      return languages[lang] ? lang : 'en';
    },
    current: () => current,
  };

  // t('debug.pieces', { n: 3 }) fills in {n}
  ps.t = (key, values) => {
    const lang = languages[current] || languages.en;
    let text = (lang && lang.strings[key]) || (languages.en && languages.en.strings[key]) || key;
    if (values) for (const [k, v] of Object.entries(values)) text = text.split('{' + k + '}').join(v);
    return text;
  };
})();
