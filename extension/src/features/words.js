// Banned words: found in what's shown on this screen (the one on stream), covered there, and
// blocked for everyone from the moderator's page. Lists in features/word-lists.js.

(() => {
  const ps = window.PsOnGartic;
  const s = ps.settings;
  const LEET = { 4: 'a', '@': 'a', 3: 'e', 1: 'i', '!': 'i', 0: 'o', 5: 's', $: 's', 7: 't', 8: 'b' };
  const MASK = '█';

  // lower case, no accents; ñ is a letter of its own in Spanish (coño is not cono)
  const norm = (t) => String(t || '').toLowerCase().replace(/ñ/g, '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(//g, 'ñ');
  const unleet = (t) => t.replace(/[4@31!05$78]/g, (c) => LEET[c]);
  const escape = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  const language = () => (ps.i18n.gartic && ps.i18n.gartic()) || ps.i18n.current() || 'en';
  const languages = () => Object.keys(ps.wordLists);
  // a list is on if chosen, else only the one of the language you play in
  function listOn(lang) {
    const chosen = s.get('wordsLists') || {};
    return lang in chosen ? !!chosen[lang] : lang === language();
  }

  let compiled = { key: '', tests: [] };
  function tests() {
    const allowed = new Set((s.get('wordsAllowed') || []).map(norm));
    const lists = languages().filter(listOn);
    const key = JSON.stringify([lists, [...allowed], s.get('wordsMine'), s.get('wordsInside')]);
    if (key === compiled.key) return compiled.tests;
    const words = new Set();
    for (const l of lists) for (const w of ps.wordLists[l]) if (!allowed.has(norm(w))) words.add(norm(w));
    for (const w of s.get('wordsMine') || []) if (norm(w).trim()) words.add(norm(w).trim());
    const inside = s.get('wordsInside');
    compiled = {
      key,
      tests: [...words].map((w) => ({ word: w, re: new RegExp((inside ? '' : '(^|[^\\p{L}])') + escape(w).replace(/ +/g, '[^\\p{L}]+') + (inside ? '' : '(?=$|[^\\p{L}])'), 'u') })),
    };
    return compiled.tests;
  }

  // the text as written, and as it reads once the tricks are undone:
  // s7up1d, stuuupid (stretched letters), s.t.u.p.i.d or s t u p i d (letters set apart)
  function forms(text) {
    const base = norm(text);
    if (!s.get('wordsTricks')) return [base];
    const plain = unleet(base);
    const out = new Set([base, plain, plain.replace(/(\p{L})\1{2,}/gu, '$1'), plain.replace(/(\p{L})\1{2,}/gu, '$1$1')]);
    const tokens = plain.split(/[^\p{L}]+/u).filter(Boolean);
    const joined = [];
    for (let i = 0; i < tokens.length;) {
      let j = i;
      while (j < tokens.length && tokens[j].length === 1) j++;
      if (j - i >= 3) { joined.push(tokens.slice(i, j).join('')); i = j; } else { joined.push(tokens[i]); i++; }
    }
    out.add(joined.join(' '));
    return [...out];
  }

  // the banned word found in a text, or null
  function find(text) {
    if (!s.get('wordsOn') || !text) return null;
    const list = tests();
    if (!list.length) return null;
    for (const f of forms(text)) for (const t of list) if (t.re.test(f)) return t.word;
    return null;
  }

  // what this screen shows instead: the word under a bar, or the whole text.
  // original: the text before translation, checked too when asked
  function cover(text, original) {
    const shown = String(text || '');
    const hit = find(shown) || (original && s.get('wordsTranslations') ? find(original) : null);
    if (!hit) return { text: shown, hit: null };
    const all = { text: MASK.repeat(Math.max(3, Math.min(shown.length, 16))), hit };
    if (s.get('wordsCover') === 'all') return all;
    const masked = shown.replace(/[\p{L}\p{N}@$!]+/gu, (w) => (find(w) ? MASK.repeat(w.length) : w));
    return find(masked) || masked === shown ? all : { text: masked, hit };
  }

  ps.words = {
    find, cover, listOn, language, languages, norm,
    on: () => !!s.get('wordsOn'),
    nick: (n) => cover(n).text,
    // the lists' words, for "See them"
    list: (lang) => ps.wordLists[lang] || [],
    setList(lang, on) { s.set('wordsLists', { ...(s.get('wordsLists') || {}), [lang]: !!on }); },
  };
})();
