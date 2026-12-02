// Palettes for the Colour panel: Gartic's own, yours (up to 64 colours) and ready-made ones.
// Picking a swatch only sets the colour you draw with.
// Pixel-art palettes as published on lospec.com (checked 27/11/2026); the others from their authors.

(() => {
  const ps = window.PsOnGartic;
  const s = ps.settings;
  const MAX = 64;
  const CODE = 'PSOG-PALETTE:';
  const H = (list) => list.split(' ').map((x) => '#' + x.toUpperCase());

  const READY = [
    { group: 'pixel', list: [
      { id: 'pico8', name: 'PICO-8', by: 'Lexaloffle', c: H('000000 1d2b53 7e2553 008751 ab5236 5f574f c2c3c7 fff1e8 ff004d ffa300 ffec27 00e436 29adff 83769c ff77a8 ffccaa') },
      { id: 'sweetie16', name: 'Sweetie 16', by: 'GrafxKid', c: H('1a1c2c 5d275d b13e53 ef7d57 ffcd75 a7f070 38b764 257179 29366f 3b5dc9 41a6f6 73eff7 f4f4f4 94b0c2 566c86 333c57') },
      { id: 'db16', name: 'DawnBringer 16', by: 'DawnBringer', c: H('140c1c 442434 30346d 4e4a4e 854c30 346524 d04648 757161 597dce d27d2c 8595a1 6daa2c d2aa99 6dc2ca dad45e deeed6') },
      { id: 'endesga32', name: 'Endesga 32', by: 'Endesga', c: H('be4a2f d77643 ead4aa e4a672 b86f50 733e39 3e2731 a22633 e43b44 f77622 feae34 fee761 63c74d 3e8948 265c42 193c3e 124e89 0099db 2ce8f5 ffffff c0cbdc 8b9bb4 5a6988 3a4466 262b44 181425 ff0044 68386c b55088 f6757a e8b796 c28569') },
    ] },
    { group: 'design', list: [
      { id: 'nord', name: 'Nord', by: 'Arctic Ice Studio', c: H('2e3440 3b4252 434c5e 4c566a d8dee9 e5e9f0 eceff4 8fbcbb 88c0d0 81a1c1 5e81ac bf616a d08770 ebcb8b a3be8c b48ead') },
      { id: 'solarized', name: 'Solarized', by: 'Ethan Schoonover', c: H('002b36 073642 586e75 657b83 839496 93a1a1 eee8d5 fdf6e3 b58900 cb4b16 dc322f d33682 6c71c4 268bd2 2aa198 859900') },
      { id: 'dracula', name: 'Dracula', by: 'Zeno Rocha', c: H('282a36 44475a f8f8f2 6272a4 8be9fd 50fa7b ffb86c ff79c6 bd93f9 ff5555 f1fa8c') },
      { id: 'catppuccin', name: 'Catppuccin Mocha', by: 'Catppuccin', c: H('f5e0dc f2cdcd f5c2e7 cba6f7 f38ba8 eba0ac fab387 f9e2af a6e3a1 94e2d5 89dceb 74c7ec 89b4fa b4befe cdd6f4 1e1e2e') },
      { id: 'gruvbox', name: 'Gruvbox', by: 'Pavel Pertsev', c: H('282828 cc241d 98971a d79921 458588 b16286 689d6a a89984 928374 fb4934 b8bb26 fabd2f 83a598 d3869b 8ec07c ebdbb2') },
    ] },
    // made for Ps On Gartic
    { group: 'drawing', list: [
      { id: 'skin', name: 'skin', c: H('ffe0cc f9d1b5 f1c27d e8b48a e0ac69 d19a6a c68642 a96c3d 8d5524 744222 5c3a21 3b2219') },
      { id: 'pastel', name: 'pastel', c: H('ffd1dc ffb3ba ffdfba ffffba e2f0cb baffc9 b5ead7 bae1ff c7ceea c9c9ff e0bbe4 fce1e4') },
      { id: 'nature', name: 'nature', c: H('1b4332 2d6a4f 40916c 52b788 95d5b2 d8f3dc 5d4037 8d6e63 bcaaa4 f9a825 fdd835 4fc3f7 0288d1 01579b') },
      { id: 'greys', name: 'greys', c: H('000000 1a1a1a 333333 4d4d4d 666666 808080 999999 b3b3b3 cccccc e6e6e6 ffffff') },
    ] },
  ];
  const ready = () => READY.flatMap((g) => g.list);
  // the drawing ones have translated names
  const nameOf = (p) => (p.id === 'gartic' ? ps.t('palette.gartic') : READY[2].list.includes(p) ? ps.t('palette.ready.' + p.name) : p.name);

  const own = () => s.get('customPalettes') || [];
  const gartic = (fallback) => {
    const live = ps.controls.palette();
    return { id: 'gartic', c: live.length ? live : fallback || [] };
  };
  function byId(id, fallback) {
    if (id === 'gartic') return gartic(fallback);
    return own().find((p) => p.id === id) || ready().find((p) => p.id === id) || (id && id.startsWith('artist:') ? artist().find((p) => p.id === id) : null) || null;
  }
  const current = (fallback) => byId(s.get('palette'), fallback) || gartic(fallback);
  const isOwn = (id) => own().some((p) => p.id === id);

  const clean = (list, max = MAX) => [...new Set((list || []).map((x) => String(x).toUpperCase()).filter((x) => /^#[0-9A-F]{6}$/.test(x)))].slice(0, max);

  // Artist Tools keeps its palettes in Gartic's page memory ('palettes'): read as they are, never written
  function artist() {
    if (!s.get('extArtistPalettes') || !ps.others || !ps.others.seen().includes('artist')) return [];
    try {
      const list = JSON.parse(localStorage.getItem('palettes') || '[]');
      if (!Array.isArray(list)) return [];
      return list.filter((p) => p && typeof p.id === 'string' && Array.isArray(p.colors))
        // as they are there: its own first palette has 72 colours
        .map((p) => ({ id: 'artist:' + p.id, name: String(p.name || 'Artist Tools').slice(0, 40), by: 'Artist Tools', c: clean(p.colors, 128) }))
        .filter((p) => p.c.length);
    } catch (_) { return []; }
  }

  function save(p) {
    const list = own().slice();
    const i = list.findIndex((x) => x.id === p.id);
    const next = { ...p, c: clean(p.c) };
    if (i >= 0) list[i] = next; else list.push(next);
    s.set('customPalettes', list);
    return next;
  }
  function create(from, extra) {
    const f = from ? byId(from) : null;
    const p = save({ id: 'p' + Date.now().toString(36), name: f ? ps.t('palette.copyOf', { name: nameOf(f) }) : ps.t('palette.newName'), c: f ? f.c.slice() : [ps.controls.colour()], ...(extra || {}) });
    s.set('palette', p.id);
    return p;
  }
  function remove(id) {
    s.set('customPalettes', own().filter((p) => p.id !== id));
    if (s.get('palette') === id) s.set('palette', 'gartic');
  }
  // colours out of any text: "#ff004d, 29adff ..." as from Lospec or Coolors
  const parse = (text) => (String(text || '').match(/#?\b[0-9a-f]{6}\b/gi) || []).map((x) => '#' + x.replace('#', '').toUpperCase());

  const code = (p) => CODE + btoa(unescape(encodeURIComponent(JSON.stringify({ name: p.name, c: p.c }))));
  function fromCode(text) {
    const t = String(text || '').trim();
    if (!t.startsWith(CODE)) return null;
    try {
      const d = JSON.parse(decodeURIComponent(escape(atob(t.slice(CODE.length)))));
      const c = clean(d.c);
      if (!c.length) return null;
      return create(null, { name: String(d.name || ps.t('palette.newName')).slice(0, 40), c });
    } catch (_) { return null; }
  }

  ps.palettes = { MAX, READY, ready, own, artist, byId, current, isOwn, nameOf, save, create, remove, parse, code, fromCode };
})();
