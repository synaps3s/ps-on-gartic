// Isolated-world script: passes the extension's base URL (fonts) to the page, shares the settings
// with the moderator's page, and asks GitHub which release is the latest (interface/update-notice.js).
// Here and not in the page, so that Gartic's own rules for its page don't get in the way.

document.documentElement.dataset.psOnGarticBase = chrome.runtime.getURL('');

(() => {
  const LATEST = 'ps-on-gartic:latest';
  const EVERY = 6 * 60 * 60 * 1000;
  // from the Chrome Web Store (Chrome adds update_url to its manifest): Chrome updates it, GitHub isn't asked
  if (chrome.runtime.getManifest().update_url) { document.documentElement.dataset.psOnGarticStore = '1'; return; }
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

// The moderator's page is mod.garticphone.com: another site to Chrome, with its own site data.
// The page keeps the settings in its localStorage (core/settings.js reads them at once, as it
// loads) and its theme files in IndexedDB (interface/theme-fx.js); a copy of both stays in the
// extension's own storage, and each site takes it from there. The moderator's page never starts
// that copy: garticphone.com's settings would be lost under its defaults.
(() => {
  const KEY = 'ps-on-gartic:settings';
  const FILE_MAX = 2 * 1024 * 1024;
  const store = chrome.storage && chrome.storage.local;
  if (!store) return;
  const mod = /^mod\./.test(location.hostname);
  const tell = (msg) => window.postMessage({ psOnGarticBridge: true, ...msg }, '/');
  const local = () => { try { return localStorage.getItem(KEY); } catch (_) { return null; } };
  let ready = false, shared = false;
  // What this page gave the shared copy just now. Each comes back (storage.onChanged), and an
  // older one coming back after a newer save undid it: a layer just added, or picked, was gone
  const gave = new Map(); // value -> when
  const ECHO_MS = 3000;
  const mine = (v) => {
    const now = Date.now();
    for (const [k, at] of gave) if (now - at > ECHO_MS) gave.delete(k);
    return gave.has(v);
  };

  function take(v) {
    if (typeof v !== 'string' || v === local() || mine(v)) return;
    try { localStorage.setItem(KEY, v); } catch (_) { return; }
    tell({ psSettings: 'changed' });
  }
  function give() {
    const v = local();
    if (!ready || !v || (mod && !shared)) return;
    gave.set(v, Date.now());
    store.set({ settings: v }).then(() => { shared = true; }).catch(() => {});
  }

  const keys = () => (store.getKeys ? store.getKeys() : store.get(null).then(Object.keys));
  const fileId = (id) => typeof id === 'string' && /^m[0-9a-z]{6,20}$/.test(id);
  function keep(id, blob) {
    if (!fileId(id) || !(blob instanceof Blob) || blob.size > FILE_MAX) return;
    keys().then((ks) => {
      if (ks.includes('file:' + id)) return;
      const r = new FileReader();
      r.onload = () => store.set({ ['file:' + id]: r.result }).catch(() => {});
      r.readAsDataURL(blob);
    }).catch(() => {});
  }
  function hand(id) {
    if (!fileId(id)) return;
    store.get('file:' + id).then((r) => {
      const m = /^data:([^;,]*);base64,(.*)$/.exec(r['file:' + id] || '');
      let blob = null;
      if (m) { const b = atob(m[2]); const a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); blob = new Blob([a], { type: m[1] }); }
      tell({ psFile: { id, blob } });
    }).catch(() => tell({ psFile: { id, blob: null } }));
  }
  // files no theme of the shared settings uses; one kept in the last few minutes may be about to be
  function tidy() {
    let used;
    try { used = JSON.stringify(JSON.parse(local() || '{}').customThemes || []); } catch (_) { return; }
    keys().then((ks) => {
      const old = ks.filter((k) => k.startsWith('file:') && !used.includes('"' + k.slice(5) + '"') && Date.now() - parseInt(k.slice(6, 14), 36) > 10 * 60 * 1000);
      if (old.length) store.remove(old);
    }).catch(() => {});
  }

  store.get('settings').then((r) => {
    ready = true;
    if (typeof r.settings === 'string') { shared = true; take(r.settings); } else give();
    if (!mod) setTimeout(tidy, 30000);
  }).catch(() => {});
  chrome.storage.onChanged.addListener((ch, area) => { if (area === 'local' && ch.settings && ready) take(ch.settings.newValue); });
  // saved here, or in another tab of this site
  window.addEventListener('storage', (e) => { if (e.key === KEY) give(); });
  window.addEventListener('message', (e) => {
    if (e.source !== window || !e.data || e.data.psOnGarticBridge) return;
    if (e.data.psSettingsSaved) give();
    else if (e.data.psFileKeep) keep(e.data.psFileKeep.id, e.data.psFileKeep.blob);
    else if (e.data.psFileAsk) hand(e.data.psFileAsk);
  });
})();

// Twitch chat for Settings › Creator (features/creator.js): read only, as an anonymous viewer
// (Twitch's "justinfan" names need no account), nothing written. The page asks with
// postMessage { psTwitch: 'join', channel } or 'leave'; each chat line comes back as
// { psTwitchChat: { login, name, text, mod } }, the state as { psTwitchState }.
(() => {
  const URL_ = 'wss://irc-ws.chat.twitch.tv:443';
  let ws = null, channel = '', wait = 2000, timer = null;
  const tell = (msg) => window.postMessage({ psOnGarticBridge: true, ...msg }, '/');
  const state = (s) => tell({ psTwitchState: { state: s, channel } });

  // "@badge-info=;display-name=Ann;... :ann!ann@ann.tmi.twitch.tv PRIVMSG #chan :hello"
  function line(raw) {
    if (raw.startsWith('PING')) { ws.send('PONG' + raw.slice(4)); return; }
    let rest = raw, tags = {};
    if (rest[0] === '@') {
      const sp = rest.indexOf(' ');
      for (const kv of rest.slice(1, sp).split(';')) { const i = kv.indexOf('='); tags[kv.slice(0, i)] = kv.slice(i + 1); }
      rest = rest.slice(sp + 1);
    }
    const m = rest.match(/^:([^!\s]+)![^\s]+ PRIVMSG #[^\s]+ :([\s\S]*)$/);
    if (m) {
      const login = m[1].toLowerCase();
      // the channel's owner or one of its moderators: Twitch's own tags, nobody in chat can set them
      const mod = login === channel || tags.mod === '1' || /(^|,)(broadcaster|moderator)\//.test(tags.badges || '');
      tell({ psTwitchChat: { login, name: tags['display-name'] || m[1], text: m[2].slice(0, 300), mod } });
      return;
    }
    if (/ 366 /.test(rest) || / ROOMSTATE /.test(rest)) { wait = 2000; state('joined'); }
  }

  function open() {
    clearTimeout(timer);
    if (!channel) return;
    state('connecting');
    const sock = new WebSocket(URL_);
    ws = sock;
    sock.onopen = () => {
      sock.send('CAP REQ :twitch.tv/tags');
      sock.send('PASS SCHMOOPIIE');
      sock.send('NICK justinfan' + (10000 + Math.floor(Math.random() * 80000)));
      sock.send('JOIN #' + channel);
    };
    sock.onmessage = (e) => { if (ws === sock) String(e.data).split('\r\n').forEach((l) => l && line(l)); };
    sock.onclose = () => {
      if (ws !== sock) return;
      ws = null;
      if (!channel) { state('off'); return; }
      state('lost');
      timer = setTimeout(open, wait);
      wait = Math.min(wait * 2, 30000);
    };
  }

  function leave() {
    channel = '';
    clearTimeout(timer);
    const sock = ws;
    ws = null;
    if (sock) try { sock.close(); } catch (_) {}
    state('off');
  }

  window.addEventListener('message', (e) => {
    if (e.source !== window || !e.data || e.data.psOnGarticBridge) return;
    if (e.data.psTwitch === 'join') {
      const c = String(e.data.channel || '').toLowerCase().replace(/^#/, '').replace(/[^a-z0-9_]/g, '').slice(0, 25);
      if (c === channel && ws) { state(ws.readyState === 1 ? 'joined' : 'connecting'); return; }
      leave();
      channel = c;
      open();
    } else if (e.data.psTwitch === 'leave') leave();
  });
})();
