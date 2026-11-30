// Players hidden from the stream: by you (their row in the lobby or the album), by the channel's
// moderators, or by themselves, with !hideme in the Twitch chat (features/creator.js). Their album
// pages are skipped in streamer mode and covered otherwise, a click shows one. Only this screen
// changes: Gartic and the other players see everything as always. Kept for this tab.

(() => {
  const ps = window.PsOnGartic;
  const KEPT = 'ps-on-gartic:hidden';

  // names compared without case, spaces or signs: "Kura_Pika" = "kura pika"
  const norm = (x) => String(x || '').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '');

  let list = new Map(); // norm -> { name, by: 'you' | 'chat' | 'self' }
  try { list = new Map(JSON.parse(sessionStorage.getItem(KEPT) || '[]')); } catch (_) {}

  function changed() {
    try { sessionStorage.setItem(KEPT, JSON.stringify([...list])); } catch (_) {}
    ps.emit('hidden');
  }

  const has = (nick) => !!norm(nick) && list.has(norm(nick));
  function add(nick, by = 'you') {
    const k = norm(nick);
    if (!k || list.has(k)) return false;
    list.set(k, { name: String(nick).trim().slice(0, 40), by });
    changed();
    return true;
  }
  function remove(nick) {
    if (!list.delete(norm(nick))) return false;
    changed();
    return true;
  }

  ps.hidden = {
    norm, has, add, remove,
    by: (nick) => (list.get(norm(nick)) || {}).by || null,
    toggle: (nick) => (has(nick) ? remove(nick) : add(nick)),
    list: () => [...list.values()],
    clear() { if (!list.size) return; list = new Map(); changed(); },
  };
})();
