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

  // Opera, Edge and the like say Chrome too
  function browser() {
    const ua = navigator.userAgent, chrome = (ua.match(/Chrome\/[\d.]+/) || [ua])[0];
    const other = ua.match(/(OPR|OPX|Edg|YaBrowser|Vivaldi)\/[\d.]+/);
    return other ? other[0].replace(/^OP[RX]/, 'Opera') + ' (' + chrome + ')' : chrome;
  }

  function environment() {
    return {
      [ps.t('debug.env.version')]: ps.version,
      [ps.t('debug.env.browser')]: browser(),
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
    out.push('', '[health]', 'gartic build: ' + (ps.health.build() || '?') + ' (checked: ' + ps.health.checkedBuild + ')');
    for (const c of ps.health.list()) out.push(c.id + ': ' + (c.state || 'not checked yet') + (c.strikes ? ' (' + c.strikes + ' failed in a row)' : ''));
    for (const [area, message] of ps.health.errors()) out.push('errors in ' + area + ': ' + message);
    out.push('', '[numbers]');
    for (const [k, v] of Object.entries(ps.stats.all())) out.push(k + ': ' + v);
    const pin = ps.pen.input(), last = ps.pen.lastInput();
    const gaps = ps.settings.get('penGaps'), off = 'not counted, Whole lines is off';
    out.push('', '[pen]',
      'touches on the paper: ' + (Object.entries(pin.kinds).map(([k, n]) => k + ' ' + n).join(', ') || 'none'),
      'tip lost and back: ' + (!gaps ? off : pin.joined + (pin.gaps.length ? ' (last: ' + pin.gaps.map(([ms, px]) => ms + ' ms ' + px + ' px off').join(', ') + ')' : '')),
      'moves with no button: ' + pin.buttonless,
      'let go with no button: ' + (gaps ? pin.lost : off),
      'cancelled by the browser: ' + pin.cancelled,
      'touch events from the pen, kept from Gartic: ' + ps.penTouch.kept(),
      'last line: ' + (last ? last.type + ', pressure ' + (last.used ? 'used' : 'not used') + ', ' + (+last.min).toFixed(2) + ' to ' + (+last.max).toFixed(2) : 'none yet'));
    out.push('', '[settings]', JSON.stringify({ ...ps.settings.shown(), recentColours: undefined }, null, 1));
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

  function healthTab() {
    const b = ps.health.build();
    const rows = ps.health.list().map((c) => el('tr', null,
      el('td', null, ps.t('health.' + c.id)),
      el('td', { class: c.state === 'broken' ? 'bad' : '' }, ps.t(c.state === 'broken' ? 'health.state.broken' : c.state === 'ok' ? 'health.state.ok' : 'health.state.none'))));
    return [
      el('div', { class: 'note' }, ps.t('health.lead')),
      el('div', { class: 'field' }, el('b', null, ps.t('health.checks')), el('table', { class: 'health-table' }, rows)),
      el('div', { class: 'field' }, el('b', null, ps.t('health.build')),
        el('div', null, b ? (b === ps.health.checkedBuild ? ps.t('health.build.same', { build: b }) : ps.t('health.build.new', { build: b, checked: ps.health.checkedBuild })) : ps.t('health.build.none'))),
      ...ps.health.errors().map(([area, message]) => el('div', { class: 'note' }, ps.t('health.errors', { area }) + ': ' + message)),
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

  ps.debug = {
    report,
    open(which) { tab = which; ps.settingsWindow.open('debug'); },
  };

  ps.settingsWindow.add({
    id: 'debug', icon: 'debug', title: 'debug.title',
    build: (f, again) => {
      refresh = again;
      clearInterval(follow);
      follow = setInterval(() => {
        if (!ps.settingsWindow.isOpen() || ps.settingsWindow.section() !== 'debug') { clearInterval(follow); return; }
        if (tab !== 'report') refresh();
      }, 1500);
      const tabs = el('div', { class: 'choices' }, ['health', 'log', 'numbers', 'report'].map((t) =>
        el('button', { class: 'choice' + (tab === t ? ' on' : ''), 'aria-pressed': String(tab === t), onclick: () => { tab = t; refresh(); } }, ps.t('debug.tab.' + t))));
      const content = tab === 'health' ? healthTab() : tab === 'log' ? logTab() : tab === 'numbers' ? numbersTab() : reportTab();
      return [f.head(ps.t('debug.title'), ps.t('debug.note')), tabs, ...content];
    },
  });
})();
