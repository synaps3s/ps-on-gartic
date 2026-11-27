// Every word the extension shows comes from a language file in
// src/locales/. To translate Ps On Gartic, copy en.js, rename it (it.js,
// es.js...), translate the right-hand side and add it to manifest.json.

(() => {
  const ps = window.PsOnGartic;
  const languages = {};
  let current = 'en';

  ps.i18n = {
    add(code, name, strings) { languages[code] = { name, strings }; },
    list: () => Object.entries(languages).map(([code, l]) => ({ code, name: l.name })),
    use(code) { if (languages[code]) { current = code; ps.emit('language', code); } },
    current: () => current,
  };

  // t('settings.title') -> "Settings"; t('debug.pieces', { n: 3 }) fills in {n}.
  // A missing translation falls back to English, then to the key itself.
  ps.t = (key, values) => {
    const lang = languages[current] || languages.en;
    let text = (lang && lang.strings[key]) || (languages.en && languages.en.strings[key]) || key;
    if (values) for (const [k, v] of Object.entries(values)) text = text.split('{' + k + '}').join(v);
    return text;
  };
})();
