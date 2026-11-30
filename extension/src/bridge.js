// Isolated-world script: passes the extension's base URL (fonts) to the page, and asks GitHub
// which release is the latest (interface/update-notice.js). Here and not in the page, so that
// Gartic's own rules for its page don't get in the way. Only the version comes back.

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
