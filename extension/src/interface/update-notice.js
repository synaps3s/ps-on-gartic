// A newer version on GitHub: src/bridge.js asks which release is the latest (every few hours,
// nothing about you sent) and leaves it in localStorage; here a small button in the lobby says
// so, and Settings › About always shows where you are.

(() => {
  const ps = window.PsOnGartic;
  const s = ps.settings;
  const LATEST = 'ps-on-gartic:latest';
  const SKIPPED = 'ps-on-gartic:update-skipped';
  const ZIP = 'https://github.com/synaps3s/ps-on-gartic/releases/latest/download/ps-on-gartic.zip';
  const HOW = 'https://github.com/synaps3s/ps-on-gartic#to-update';
  const PAGE = 'https://github.com/synaps3s/ps-on-gartic/releases/latest';

  const parts = (v) => String(v || '').replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0);
  const newer = (a, b) => { const x = parts(a), y = parts(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };

  function latest() {
    try {
      const l = JSON.parse(localStorage.getItem(LATEST) || 'null');
      return l && typeof l.tag === 'string' ? l : null;
    } catch (_) { return null; }
  }
  const fromStore = () => document.documentElement.dataset.psOnGarticStore === '1';
  // the newer version, if there is one (from the Web Store, Chrome brings it by itself)
  function available() {
    const l = latest();
    return !fromStore() && s.get('updateCheck') && l && newer(l.tag, ps.version) ? { version: l.tag.replace(/^v/, ''), notes: l.notes || '' } : null;
  }

  // the release's "- " lines, as plain text
  const changes = (notes) => notes.split('\n').filter((x) => /^\s*[-*] /.test(x)).map((x) => x.replace(/^\s*[-*] /, '').replace(/\*\*|`/g, '').trim()).slice(0, 8);

  function show() {
    const a = available();
    if (!a) return;
    const { el, icon } = ps.ui;
    const list = changes(a.notes);
    ps.windows.show({
      title: ps.t('update.title', { version: a.version }), iconName: 'save',
      body: () => [
        el('p', { class: 'explain' }, ps.t('update.note', { mine: ps.version, version: a.version })),
        list.length ? el('ul', { class: 'local-list update-list' }, list.map((c) => el('li', null, c))) : null,
        el('p', { class: 'explain' }, ps.t('update.how')),
        el('div', { class: 'inline done-actions' },
          el('button', { class: 'btn line', onclick: () => { localStorage.setItem(SKIPPED, a.version); ps.windows.close(); refresh(); } }, ps.t('update.later')),
          el('button', { class: 'btn line', onclick: () => window.open(HOW, '_blank', 'noopener') }, ps.t('update.steps')),
          el('button', { class: 'btn main', onclick: () => window.open(ZIP, '_blank', 'noopener') }, icon('save'), ps.t('update.download'))),
      ],
    });
  }

  // the lobby's button: until you say Later for that version
  const pills = new Set();
  function pill() {
    const b = ps.ui.el('button', { class: 'btn line small update-pill hidden', onclick: show });
    pills.add(b);
    refresh();
    return b;
  }
  function refresh() {
    const a = available();
    const on = !!a && localStorage.getItem(SKIPPED) !== a.version;
    for (const b of [...pills]) {
      if (!b.isConnected && b.dataset.seen) { pills.delete(b); continue; }
      if (b.isConnected) b.dataset.seen = '1';
      b.classList.toggle('hidden', !on);
      b.textContent = on ? ps.t('update.pill', { version: a.version }) : '';
    }
  }

  // for Settings › About
  function status() {
    if (fromStore()) return { text: ps.t('update.store'), action: null };
    if (!s.get('updateCheck')) return { text: ps.t('update.off'), action: null };
    const a = available();
    if (a) return { text: ps.t('update.there', { version: a.version }), action: show };
    const l = latest();
    return { text: l ? ps.t('update.fine') : ps.t('update.notYet'), action: null };
  }

  setInterval(ps.safe('update', refresh), 30000);
  ps.on('settings', (k) => { if (k === 'updateCheck' || k === '*') refresh(); });
  ps.on('language', () => setTimeout(refresh, 0));

  ps.updates = { pill, show, status, available, newer, fromStore, PAGE };
})();
