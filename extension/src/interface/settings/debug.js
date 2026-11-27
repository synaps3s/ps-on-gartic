// Settings › Debug: for the curious, and for when something goes wrong.
//
//   Log      everything Ps On Gartic did, newest at the bottom
//   Numbers  pieces sent, bytes, waits, album checks, your settings
//   Report   all of the above as text, to copy or save and send to me

(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;

  let tab = 'log';
  let level = 'all';
  let follow = null;
  let refresh = null;

  const pad = (n, w = 2) => String(n).padStart(w, '0');
  const clock = (t) => { const d = new Date(t); return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()) + '.' + pad(d.getMilliseconds(), 3); };
  const duration = (ms) => { const m = Math.floor(ms / 60000); return m ? m + ' min ' + Math.floor(ms / 1000 % 60) + ' s' : Math.floor(ms / 1000) + ' s'; };
  const line = (e) => clock(e.time) + '  ' + e.level.toUpperCase().padEnd(5) + ' ' + e.area.padEnd(10) + ' ' + e.message + (e.data ? '\n      ' + e.data : '');

  function environment() {
    return {
      [ps.t('debug.env.version')]: ps.version,
      [ps.t('debug.env.browser')]: (navigator.userAgent.match(/Chrome\/[\d.]+/) || [navigator.userAgent])[0],
      [ps.t('debug.env.window')]: window.outerWidth + ' × ' + window.outerHeight,
      [ps.t('debug.env.screen')]: ps.gartic.screen(),
      [ps.t('debug.env.mode')]: ps.settings.get('mode'),
      [ps.t('debug.env.uptime')]: duration(ps.stats.uptime()),
      [ps.t('debug.env.errors')]: ps.log.errors(),
      [ps.t('debug.env.translator')]: 'Translator' in self ? ps.t('common.yes') : ps.t('common.no'),
    };
  }

  function report() {
    const out = [];
    out.push('Ps On Gartic ' + ps.version + ' report, ' + new Date().toISOString(), '');
    out.push('[environment]');
    for (const [k, v] of Object.entries(environment())) out.push(k + ': ' + v);
    out.push('', '[numbers]');
    for (const [k, v] of Object.entries(ps.stats.all())) out.push(k + ': ' + v);
    out.push('', '[settings]', JSON.stringify({ ...ps.settings.all(), recentColours: undefined }, null, 1));
    out.push('', '[log]');
    for (const e of ps.log.entries()) out.push(line(e));
    return out.join('\n');
  }

  function logTab() {
    const shown = ps.log.entries().filter((e) => level === 'all' || e.level === level || (level === 'warn' && e.level === 'error'));
    const list = el('div', { class: 'log', role: 'log' }, shown.slice(-400).map((e) =>
      el('div', { class: e.level }, el('em', null, clock(e.time) + '  ' + e.area + '  '), e.message, e.data ? el('em', null, '\n' + e.data) : null)));
    return [
      el('div', { class: 'choices' },
        ['all', 'warn', 'error'].map((l) => el('button', { class: 'choice' + (level === l ? ' on' : ''), onclick: () => { level = l; refresh(); } }, ps.t('debug.level.' + l))),
        el('span', { class: 'muted', style: { alignSelf: 'center', marginLeft: 'auto' } }, ps.t('debug.shown', { n: shown.length }))),
      shown.length ? list : el('div', { class: 'note' }, ps.t('debug.empty')),
    ];
  }

  function numbersTab() {
    const table = (rows) => el('table', null, Object.entries(rows).map(([k, v]) => el('tr', null, el('td', null, k), el('td', null, String(v)))));
    const stats = ps.stats.all();
    return [
      el('div', { class: 'field' }, el('b', null, ps.t('debug.numbers.sent')), Object.keys(stats).length ? table(stats) : el('div', { class: 'note' }, ps.t('debug.numbers.none'))),
      el('div', { class: 'field' }, el('b', null, ps.t('debug.numbers.env')), table(environment())),
      el('div', { class: 'note' }, ps.t('debug.numbers.album')),
    ];
  }

  function reportTab() {
    const text = report();
    return [
      el('div', { class: 'note' }, ps.t('debug.report.note')),
      el('div', { class: 'choices' },
        el('button', { class: 'btn line', onclick: (e) => {
          const label = e.currentTarget.lastChild;
          navigator.clipboard.writeText(text).then(() => { label.textContent = ps.t('debug.report.copied'); }, () => ps.log.warn('debug', 'Could not copy the report'));
        } }, icon('copy'), el('span', null, ps.t('debug.report.copy'))),
        el('button', { class: 'btn line', onclick: () => {
          const a = el('a', { href: URL.createObjectURL(new Blob([text], { type: 'text/plain' })), download: 'ps-on-gartic-report-' + Date.now() + '.txt' });
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        } }, icon('save'), ps.t('debug.report.save')),
        el('button', { class: 'btn line', onclick: () => { ps.log.clear(); ps.stats.reset(); refresh(); } }, icon('trash'), ps.t('debug.report.clear'))),
      el('textarea', { readonly: true, 'aria-label': ps.t('debug.report.title') }, text),
    ];
  }

  ps.debug = { report };

  ps.settingsWindow.add({
    id: 'debug', icon: 'debug', title: 'debug.title',
    build: (f, again) => {
      refresh = again;
      clearInterval(follow);
      follow = setInterval(() => {
        if (!ps.settingsWindow.isOpen() || ps.settingsWindow.section() !== 'debug') { clearInterval(follow); return; }
        if (tab !== 'report') refresh();
      }, 1500);
      const tabs = el('div', { class: 'choices' }, ['log', 'numbers', 'report'].map((t) =>
        el('button', { class: 'choice' + (tab === t ? ' on' : ''), 'aria-pressed': String(tab === t), onclick: () => { tab = t; refresh(); } }, ps.t('debug.tab.' + t))));
      const content = tab === 'log' ? logTab() : tab === 'numbers' ? numbersTab() : reportTab();
      return [f.head(ps.t('debug.title'), ps.t('debug.note')), tabs, ...content];
    },
  });
})();
