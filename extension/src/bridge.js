// Isolated-world script: passes the extension's base URL (fonts) to the page, and asks GitHub
// which release is the latest (interface/update-notice.js). Here and not in the page, so that
// Gartic's own rules for its page don't get in the way. Only the version comes back.

document.documentElement.dataset.psOnGarticBase = chrome.runtime.getURL('');

(() => {
  const LATEST = 'ps-on-gartic:latest';
  const EVERY = 6 * 60 * 60 * 1000;
  try {
    const settings = JSON.parse(localStorage.getItem('ps-on-gartic:settings') || '{}');
    if (settings.updateCheck === false) return;
    const last = JSON.parse(localStorage.getItem(LATEST) || 'null');
    if (last && Date.now() - last.at < EVERY) return;
    fetch('https://api.github.com/repos/synaps3s/ps-on-gartic/releases/latest', { credentials: 'omit', headers: { Accept: 'application/vnd.github+json' } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && typeof d.tag_name === 'string') localStorage.setItem(LATEST, JSON.stringify({ tag: d.tag_name, notes: String(d.body || '').slice(0, 4000), at: Date.now() }));
      })
      .catch(() => {});
  } catch (_) { /* no storage: no check */ }
})();
