// Settings and theme files shared with the moderator's page (src/bridge.js): garticphone.com and
// mod.garticphone.com are two sites to Chrome, each with its own site data. Both are served here
// from the repo; chrome.storage.local is a stand-in shared by the two, as in one Chrome profile.

const fs = require('fs');
const path = require('path');
const { getBrowser, ROOT } = require('../lib');

const KEY = 'ps-on-gartic:settings';
const MAIN = 'https://garticphone.com/tests/mock/page.html';
const MOD = 'https://mod.garticphone.com/tests/mock/page.html';
const bridge = fs.readFileSync(path.join(ROOT, 'extension', 'src', 'bridge.js'), 'utf8');

async function profile() {
  const b = await getBrowser();
  const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
  const store = {};
  await ctx.route(/^https:\/\/(mod\.)?garticphone\.com\//, (r) => {
    const f = path.join(ROOT, decodeURIComponent(new URL(r.request().url()).pathname));
    if (f.startsWith(ROOT) && fs.existsSync(f) && fs.statSync(f).isFile()) r.fulfill({ path: f });
    else r.fulfill({ status: 404, body: '' });
  });
  await ctx.exposeBinding('__psStore', (src, op, arg) => {
    if (op === 'keys') return Object.keys(store);
    if (op === 'get') return Object.fromEntries((arg == null ? Object.keys(store) : [].concat(arg)).filter((k) => k in store).map((k) => [k, store[k]]));
    if (op === 'remove') { for (const k of [].concat(arg)) delete store[k]; return null; }
    const changes = {};
    for (const [k, v] of Object.entries(arg)) if (JSON.stringify(store[k]) !== JSON.stringify(v)) { changes[k] = { oldValue: store[k], newValue: v }; store[k] = v; }
    if (Object.keys(changes).length) for (const p of ctx.pages()) p.evaluate((c) => window.__psChanged && window.__psChanged(c), changes).catch(() => {});
    return null;
  });
  await ctx.addInitScript(() => {
    const listeners = [];
    window.__psChanged = (c) => listeners.forEach((f) => f(c, 'local'));
    window.chrome = {
      runtime: { getURL: () => '', getManifest: () => ({ update_url: 'store' }) },
      storage: {
        local: { get: (k) => __psStore('get', k === undefined ? null : k), set: (o) => __psStore('set', o), remove: (k) => __psStore('remove', k), getKeys: () => __psStore('keys') },
        onChanged: { addListener: (f) => listeners.push(f) },
      },
    };
  });
  // at document_start, as Chrome runs it: <html> is there already
  await ctx.addInitScript((code) => {
    const go = () => (0, eval)(code);
    if (document.documentElement) go();
    else new MutationObserver((_, o) => { if (document.documentElement) { o.disconnect(); go(); } }).observe(document, { childList: true });
  }, bridge);
  const open = async (url, saved) => {
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message + ' @ ' + String(e.stack).split('\n').slice(1, 3).join(' ')));
    if (saved) await page.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, [KEY, JSON.stringify(saved)]);
    await page.goto(url);
    await page.waitForTimeout(900);
    return { page, errors, ps: (fn, arg) => page.evaluate(fn, arg), close: async () => {} };
  };
  return { ctx, store, open, close: () => ctx.close() };
}

const theme = { id: 'tS', name: 'Shared', base: 'dark', c: { bar: '#123456', panel: '#1f4d3a', desk: '#2b2b80', text: '#f4f0e0', strong: '#ffb000' }, bg: null };
const logo = () => new Promise((done) => {
  const c = document.createElement('canvas');
  c.width = 40; c.height = 20;
  c.getContext('2d').fillRect(0, 0, 40, 20);
  c.toBlob((b) => done(new File([b], 'logo.png', { type: 'image/png' })), 'image/png');
});

module.exports = {
  'the moderator\'s page gets garticphone.com\'s settings and theme files, and its changes go back': async (t) => {
    const P = await profile();
    try {
      const main = t.page(await P.open(MAIN, { look: 'gartic', lookChosen: true, langFollows: true, wordsMine: ['pineapple'], customThemes: [theme] }));
      t.eq(JSON.parse(P.store.settings || '{}').wordsMine, ['pineapple'], 'the first copy comes from garticphone.com');
      const size = await main.ps(async (f) => {
        const file = await new Function('return ' + f)()();
        await PsOnGartic.themes.setLogoFile('tS', file);
        PsOnGartic.settings.set('theme', 'tS');
        return file.size;
      }, logo.toString());
      await main.page.waitForTimeout(500);
      const id = await main.ps(() => PsOnGartic.themes.byId('tS').logo.file);
      t.ok(typeof P.store['file:' + id] === 'string' && P.store['file:' + id].startsWith('data:image/png;base64,'), 'the logo copied too');

      const mod = t.page(await P.open(MOD));
      t.eq(await mod.ps(() => ['look', 'theme', 'wordsMine'].map((k) => PsOnGartic.settings.get(k))), ['gartic', 'tS', ['pineapple']], 'the moderator\'s page has them');
      const got = await mod.ps(async (ref) => {
        const url = await PsOnGartic.themeFx.urlOf(ref);
        return url && (await (await fetch(url)).blob()).size;
      }, { file: id });
      t.eq(got, size, 'and the logo from the computer');

      await mod.ps(() => PsOnGartic.settings.set('wordsMine', ['pineapple', 'kiwi']));
      await main.page.waitForTimeout(600);
      t.eq(await main.ps(() => PsOnGartic.settings.get('wordsMine')), ['pineapple', 'kiwi'], 'a word added on the moderator\'s page is on garticphone.com at once');
    } finally { await P.close(); }
  },

  'opened first, the moderator\'s page doesn\'t start the shared copy: garticphone.com\'s settings would be lost': async (t) => {
    const P = await profile();
    try {
      const mod = t.page(await P.open(MOD));
      await mod.ps(() => PsOnGartic.settings.set('wordsMine', ['only-here']));
      await mod.page.waitForTimeout(400);
      t.eq('settings' in P.store, false, 'nothing shared yet');
      t.page(await P.open(MAIN, { look: 'studio', lookChosen: true, langFollows: true, wordsMine: ['mine'] }));
      t.eq(JSON.parse(P.store.settings).wordsMine, ['mine'], 'garticphone.com\'s are the shared ones');
      await mod.page.waitForTimeout(600);
      t.eq(await mod.ps(() => [PsOnGartic.settings.get('wordsMine'), PsOnGartic.settings.get('look')]), [['mine'], 'studio'], 'and reach the moderator\'s page already open');
    } finally { await P.close(); }
  },

  'whatever changes on garticphone.com, the moderator\'s page (only its own screen there) takes it without errors': async (t) => {
    const P = await profile();
    try {
      const mod = t.page(await P.open(MOD));
      await mod.ps(() => { for (const k of [...Object.keys(PsOnGartic.settings.all()), '*']) PsOnGartic.emit('settings', k); });
      await mod.page.waitForTimeout(600);
      t.eq(await mod.ps(() => PsOnGartic.log.entries().filter((e) => e.level === 'error').map((e) => e.area + ': ' + e.message)), [], 'nothing in the log either');
    } finally { await P.close(); }
  },
};

module.exports['in the Gartic look, Settings on the moderator\'s page are dressed as Gartic\'s, in your theme\'s colours, with Gartic\'s texture'] = async (t) => {
  const P = await profile();
  try {
    t.page(await P.open(MAIN, { look: 'gartic', lookChosen: true, langFollows: true, theme: 'tS', customThemes: [theme] }));
    const mod = t.page(await P.open(MOD));
    await mod.ps(() => PsOnGartic.settingsWindow.open());
    await mod.page.waitForTimeout(400);
    const look = () => mod.ps(() => {
      const f = document.querySelector('ps-on-gartic').shadowRoot.querySelector('.ps');
      const w = f.querySelector('.window');
      // the moderator's site hasn't Gartic's texture: garticphone.com's
      const from = (n) => (/url\("([^"]*textura[^"]*)"\)/.exec(getComputedStyle(n).backgroundImage) || [])[1] || null;
      return { gartic: f.classList.contains('gk-look'), title: getComputedStyle(w).getPropertyValue('--w-title').trim(), texture: from(w), page: from(document.querySelector('#__next')) };
    });
    const T = 'https://garticphone.com/images/textura.png';
    t.eq(await look(), { gartic: true, title: '#ffb000', texture: T, page: T }, 'Gartic\'s window, the theme\'s gold for its titles, Gartic\'s texture on it and on the page');
    await mod.ps(() => PsOnGartic.settings.set('look', 'studio'));
    await mod.page.waitForTimeout(300);
    t.eq(await look(), { gartic: false, title: '', texture: null, page: null }, 'Studio: ours again, Gartic\'s page as it is');
  } finally { await P.close(); }
};

// saves a moment apart: an older one's copy coming back must not undo a newer one (a layer added
// this way disappeared, with what was drawn on it)
module.exports['the copy of a save coming back from the shared store does not undo a newer one'] = async (t) => {
  const P = await profile();
  try {
    const g = t.page(await P.open(MAIN, { lookChosen: true, langFollows: true }));
    const seen = await g.ps(async () => {
      const s = PsOnGartic.settings;
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      // the next task after the bridge has given the save to the shared store, long before it comes back
      const after = () => new Promise((r) => {
        const k = Math.random();
        const f = (e) => { if (e.data && e.data.after === k) { removeEventListener('message', f); r(); } };
        addEventListener('message', f);
        postMessage({ after: k }, '*');
      });
      const out = [];
      for (let n = 1; n <= 6; n++) {
        s.set('layers', [...s.get('layers'), { id: 'w' + n, name: 'Layer ' + n, shown: true }]);
        await after();
        s.set('layer', 'w' + n);
        for (let i = 0; i < 25; i++) { out.push([s.get('layers').length, s.get('layer') === 'w' + n ? 1 : 0]); await sleep(2); }
      }
      return out;
    });
    const counts = seen.map((x) => x[0]), picked = seen.map((x) => x[1]);
    t.ok(counts.every((n, i) => i === 0 || n >= counts[i - 1]), 'no layer ever gone (' + counts.join('') + ')');
    t.ok(picked.every(Boolean), 'the layer picked never went back to the one before (' + picked.join('') + ')');
    t.eq(counts[counts.length - 1], 6, 'all six there');
    await g.page.waitForTimeout(300);
    t.eq(await g.ps(() => [JSON.parse(localStorage.getItem('ps-on-gartic:settings')).layers.length, PsOnGartic.settings.get('layer')]), [6, 'w6'], 'and saved');
    t.eq(JSON.parse(P.store.settings).layers.length, 6, 'and shared');
  } finally { await P.close(); }
};
