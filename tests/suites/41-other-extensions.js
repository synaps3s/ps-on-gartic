// features/other-extensions.js: the most used Gartic extensions, recognised by what each one leaves on
// Gartic's page (no Chrome permission), remembered once seen

const { open } = require('../lib');

// what the real ones add (seen on the bench, prove-convivenza/impronte.js)
const put = (g, id) => g.page.evaluate((x) => { const d = document.createElement('div'); d.id = x; document.body.append(d); }, id);
const drop = (g, id) => g.page.evaluate((x) => document.getElementById(x).remove(), id);
const cls = (g, c) => g.page.evaluate((x) => document.documentElement.classList.contains(x), c);


// the fake Gartic's drawing, as React holds it (tests/suites/34-fill.js)
const fakeReact = () => {
  const props = {
    data: [],
    setData(fn) { props.data = fn(props.data); },
    emit(d, v) { const ws = new EventTarget(); Object.setPrototypeOf(ws, WebSocket.prototype); Object.defineProperty(ws, 'readyState', { value: 1 }); ws.send('42[2,7,' + JSON.stringify({ t: 0, d, v }) + ']'); },
  };
  document.querySelector('.drawingContainer canvas').__reactFiber$test = { memoizedProps: props, return: null };
  window.__props = props;
};
const at = async (g, x, y) => { const p = await g.ps(() => { const pp = PsOnGartic.pen.paper(); return { l: pp.rect.left, t: pp.rect.top, u: pp.unit }; }); return [p.l + x * p.u, p.t + y * p.u]; };
const style = (g, sel, prop) => g.page.evaluate(([q, k]) => getComputedStyle(document.querySelector(q))[k], [sel, prop]);

module.exports = {
  'each one recognised by its own elements, remembered once seen': async (t) => {
    const g = t.page(await open());
    t.eq(await g.ps(() => PsOnGartic.others.LIST.map((x) => x.id)), ['streamer', 'artist', 'avatars', 'garticverse', 'nata'], 'the five, in this order');
    t.eq(await g.ps(() => PsOnGartic.others.seen()), [], 'none seen yet');
    await put(g, 'natadegallery-installed-indicator');
    await put(g, 'preview-pane');
    await g.page.waitForTimeout(1800);
    t.eq(await g.ps(() => ['streamer', 'artist', 'nata'].map((x) => PsOnGartic.others.here(x))), [true, false, true], 'Streamer Tools and NataDeGallery here, Artist Tools not');
    t.eq(await g.ps(() => PsOnGartic.others.seen()), ['streamer', 'nata'], 'remembered, in the list\'s order');
    t.eq(await g.ps(() => PsOnGartic.settings.get('seenExtensions')), ['streamer', 'nata'], 'saved in the settings');
    t.ok(await cls(g, 'ps-x-streamer') && !(await cls(g, 'ps-x-artist')), 'a class on the page for each one here');
    await drop(g, 'preview-pane');
    await g.page.waitForTimeout(1800);
    t.eq(await g.ps(() => PsOnGartic.others.here('streamer')), false, 'gone from the page');
    t.eq(await cls(g, 'ps-x-streamer'), false, 'its class too');
    t.eq(await g.ps(() => PsOnGartic.others.seen()), ['streamer', 'nata'], 'still remembered');
  },

  'the Gartic look is the default': async (t) => {
    const g = t.page(await open());
    t.eq(await g.ps(() => { PsOnGartic.settings.reset(); return PsOnGartic.settings.get('look'); }), 'gartic', 'after a reset, as for a new install');
  },

  'first visit: Gartic first and recommended, the extensions found listed as they come': async (t) => {
    const g = t.page(await open());
    await put(g, 'preview-pane');
    await g.page.waitForTimeout(1800);
    await g.ps(() => PsOnGartic.lookChoice.show());
    await g.page.waitForTimeout(200);
    t.eq(await g.page.locator('.lc-pick').first().getAttribute('data-look'), 'gartic', 'Gartic first');
    t.ok(await g.page.locator('.lc-pick[data-look="gartic"] .lc-rec').isVisible(), 'marked as recommended');
    t.ok((await g.page.locator('.lc-found').innerText()).includes('Streamer Tools'), 'Streamer Tools listed');
    await put(g, 'natadegallery-installed-indicator');
    await g.page.waitForTimeout(1800);
    t.ok((await g.page.locator('.lc-found').innerText()).includes('NataDeGallery'), 'one that came later too');
    t.eq(await g.page.locator('.lc-found .x-icon').count(), 2, 'each with its icon');
    await g.page.click('.lc-pick[data-look="gartic"]');
    t.eq(await g.ps(() => PsOnGartic.settings.get('othersTold')), ['streamer', 'nata'], 'those it listed count as told');
  },

  'no other extension: the window has no list': async (t) => {
    const g = t.page(await open());
    await g.ps(() => PsOnGartic.lookChoice.show());
    await g.page.waitForTimeout(200);
    t.eq(await g.page.locator('.lc-found').isVisible(), false, 'nothing about others');
  },

  'already chose: a new one is told once, in a small notice': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ look: 'gartic', lookChosen: true }) } }));
    await put(g, 'new-settings-btn');
    await g.page.waitForTimeout(1800);
    t.ok((await g.page.locator('.others-notice').innerText()).includes('Artist Tools'), 'the notice names it');
    await g.page.click('.others-notice .btn.main');
    await g.page.waitForTimeout(300);
    t.ok(await g.page.locator('.settings').isVisible(), 'its button opens Settings');
    t.eq(await g.ps(() => PsOnGartic.settingsWindow.section()), 'extensions', 'on Extensions');
    t.eq(await g.ps(() => PsOnGartic.settings.get('othersTold')), ['artist'], 'told');
    await g.ps(() => PsOnGartic.windows.close());
    await drop(g, 'new-settings-btn');
    await g.page.waitForTimeout(1800);
    await put(g, 'new-settings-btn');
    await g.page.waitForTimeout(1800);
    t.eq(await g.page.locator('.others-notice').isVisible(), false, 'not again');
  },

  'Settings › Extensions: the five, how each one is now, its choices': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ look: 'studio', lookChosen: true, seenExtensions: ['nata'], othersTold: ['nata', 'artist'] }) } }));
    await put(g, 'new-settings-btn');
    await g.page.waitForTimeout(1800);
    await g.ps(() => PsOnGartic.settingsWindow.open('extensions'));
    await g.page.waitForTimeout(300);
    t.eq(await g.page.locator('.x-card').count(), 5, 'a card each');
    const state = (id) => g.page.locator('.x-card[data-x="' + id + '"]').getAttribute('data-state');
    t.eq([await state('artist'), await state('nata'), await state('avatars')], ['here', 'seen', 'never'], 'here, seen before, never seen');
    t.eq(await g.page.locator('.x-card[data-x="artist"] .switch').count(), 3, 'Artist Tools: three choices');
    t.eq(await g.page.locator('.x-card[data-x="streamer"] .switch').count(), 1, 'Streamer Tools: one');
    t.eq(await g.page.locator('.x-card[data-x="garticverse"] .switch').count(), 1, 'Garticverse: its skin on our drawing screen');
    t.eq(await g.page.locator('.x-card[data-x="nata"] .switch').count(), 0, 'NataDeGallery: what we do, nothing to choose');
    await g.page.click('.x-card[data-x="artist"] .switch >> nth=0');
    t.eq(await g.ps(() => PsOnGartic.settings.get('extArtistPalettes')), false, 'its palettes off');
  },

  'NataDeGallery\'s logo is asked for only once it has been seen': async (t) => {
    // each address an img is given, before the extension runs
    const spy = () => {
      window.__asked = [];
      const set = Element.prototype.setAttribute;
      Element.prototype.setAttribute = function (k, v) { if (this.tagName === 'IMG' && k === 'src') window.__asked.push(String(v)); return set.call(this, k, v); };
    };
    const nata = () => g.ps(() => window.__asked.filter((u) => u.startsWith('chrome-extension://midhbhoccbgfdhennnnnljidhadgndlb/')).length);
    let g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ look: 'studio', lookChosen: true }) }, before: spy }));
    await g.ps(() => PsOnGartic.settingsWindow.open('extensions'));
    await g.page.waitForTimeout(300);
    t.eq(await g.page.locator('.x-card[data-x="nata"] .x-icon .icon').count(), 1, 'never seen: our own icon');
    t.eq(await nata(), 0, 'never seen: its logo not asked for');
    g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ look: 'studio', lookChosen: true, seenExtensions: ['nata'] }) }, before: spy }));
    await g.ps(() => PsOnGartic.settingsWindow.open('extensions'));
    await g.page.waitForTimeout(300);
    t.eq(await nata(), 1, 'seen once: asked for');
  },

  'Streamer Tools: its preview panel off our drawing screen unless asked, then over it': async (t) => {
    const g = t.page(await open());
    await g.page.evaluate(() => { const l = document.createElement('div'); l.id = 'bookingLayer'; l.style.position = 'absolute'; l.innerHTML = '<div id="preview-pane">Preview Panel</div>'; document.body.append(l); });
    await g.page.waitForTimeout(1800);
    t.eq(await style(g, '#bookingLayer', 'display'), 'none', 'out of sight on our drawing screen');
    await g.ps(() => PsOnGartic.settings.set('extStreamerPreview', true));
    await g.page.waitForTimeout(300);
    t.ok(await style(g, '#bookingLayer', 'display') !== 'none' && +(await style(g, '#bookingLayer', 'zIndex')) > 2147483000, 'asked for: over our screen');
    await g.ps(() => { PsOnGartic.settings.set('extStreamerPreview', false); PsOnGartic.settings.set('mode', 'classic'); });
    await g.page.waitForTimeout(500);
    t.ok(await style(g, '#bookingLayer', 'display') !== 'none', 'Classic: where Streamer Tools puts it');
  },

  'Streamer Tools\' Safe Mode cover: our bucket and pen leave it alone, its click reaches it': async (t) => {
    const g = t.page(await open());
    await g.ps((f) => new Function('return ' + f)()(), fakeReact.toString());
    await g.page.evaluate(() => {
      const o = document.createElement('div');
      o.id = 'drawingCensorOverlay';
      Object.assign(o.style, { position: 'absolute', inset: '0', zIndex: '10', background: '#123' });
      window.__uncovered = 0;
      o.addEventListener('click', () => { window.__uncovered++; });
      const core = document.querySelector('.draw .core');
      core.style.position = 'relative';
      core.append(o);
    });
    t.eq(await g.ps(() => [PsOnGartic.gartic.onPaper(document.getElementById('drawingCensorOverlay')), PsOnGartic.gartic.onPaper(document.querySelector('.draw .core canvas'))]), [false, true], 'the cover is not the paper');
    const [x0, y0] = await at(g, 300, 300), [x1, y1] = await at(g, 900, 500);
    await g.page.mouse.move(x0, y0);
    await g.page.mouse.down();
    for (let i = 1; i <= 8; i++) await g.page.mouse.move(x0 + (x1 - x0) * i / 8, y0 + (y1 - y0) * i / 8);
    await g.page.mouse.up();
    await g.page.waitForTimeout(800);
    t.eq(await g.ps(() => __props.data.length), 0, 'no line under the cover');
    t.ok(await g.ps(() => window.__uncovered) >= 1, 'the click reached Streamer Tools');
  },

  'Streamer Tools\' Safe Mode cover keeps its own cursor under our tools\'': async (t) => {
    const g = t.page(await open());
    // as it puts it (silly/streamer-tools pages/draw/drawCensor.js): in .core, its cursor inline
    await g.page.evaluate(() => {
      const o = document.createElement('div');
      o.id = 'drawingCensorOverlay';
      o.style.cssText = 'position: absolute; inset: 0; z-index: 10; cursor: pointer';
      document.querySelector('.draw .core').append(o);
    });
    const cursors = await g.ps(() => {
      const html = document.documentElement, o = document.getElementById('drawingCensorOverlay');
      const out = {};
      for (const cls of ['ps-layer-move-on', 'ps-lasso-on', 'ps-gradient-on', 'ps-pen-copy-on', 'ps-pen-ghost-on']) {
        html.classList.add(cls);
        for (const h of cls === 'ps-layer-move-on' ? ['', 'nwse', 'turn'] : ['']) {
          if (h) html.dataset.psHandle = h; else delete html.dataset.psHandle;
          out[cls + (h ? ':' + h : '')] = getComputedStyle(o).cursor;
        }
        html.classList.remove(cls);
      }
      delete html.dataset.psHandle;
      return out;
    });
    t.ok(Object.values(cursors).every((c) => c === 'pointer'), 'its pointer under each: ' + JSON.stringify(cursors));
    t.eq(await g.ps(() => { document.documentElement.classList.add('ps-layer-move-on'); return getComputedStyle(document.querySelector('.draw .core canvas')).cursor; }), 'move', 'the paper still gets ours');
  },

  'Artist Tools\' keys: Cmd/Ctrl with a letter and [ ] stop at our drawing screen, Gartic\'s still pass, H once': async (t) => {
    const g = t.page(await open());
    await put(g, 'new-settings-btn');
    await g.page.waitForTimeout(1800);
    await g.page.evaluate(() => {
      window.__body = []; window.__doc = []; window.__hide = 0;
      const key = (e) => (/^(Control|Meta|Shift|Alt)$/.test(e.key) ? null : (e.ctrlKey || e.metaKey ? '^' : '') + e.key);
      document.body.addEventListener('keydown', (e) => { if (key(e)) window.__body.push(key(e)); });
      document.addEventListener('keydown', (e) => { if (key(e)) window.__doc.push(key(e)); });
      const b = document.createElement('button');
      b.className = 'jsx-t1 tool hide';
      b.addEventListener('click', () => { window.__hide++; });
      document.querySelector('.draw .tools > div').append(b);
    });
    // Ctrl+Z is our own undo here, before anyone else's
    for (const k of ['Control+c', 'Control+f', 'BracketLeft', 'u']) await g.page.keyboard.press(k);
    await g.page.waitForTimeout(200);
    const r = await g.ps(() => ({ body: window.__body, doc: window.__doc }));
    t.eq(r.body, ['u'], 'Artist Tools (on body) gets only U, which Gartic takes too');
    t.eq(r.doc, ['u'], 'Gartic (on document) gets its own');
    await g.page.keyboard.press('h');
    await g.page.waitForTimeout(400);
    t.eq(await g.ps(() => [window.__hide, window.__body.length]), [1, 1], 'H: Gartic\'s eye pressed once, Artist Tools not told');
    await g.ps(() => PsOnGartic.settings.set('extArtistKeys', false));
    await g.page.keyboard.press('Control+c');
    await g.page.waitForTimeout(200);
    t.eq(await g.ps(() => window.__body.slice(-1)), ['^c'], 'the choice off: it gets them again');
  },

  'Artist Tools\' sketch layer and blockers out of sight on our drawing screen, not in Classic': async (t) => {
    const g = t.page(await open());
    await put(g, 'new-settings-btn');
    await g.page.evaluate(() => { const d = document.createElement('div'); d.className = 'sketch-layer'; document.querySelector('.draw .drawingContainer').append(d); });
    await g.page.waitForTimeout(1800);
    t.eq(await style(g, '.sketch-layer', 'display'), 'none', 'hidden on ours');
    await g.page.evaluate(() => { PsOnGartic.gartic.canvas().style.opacity = '0'; });
    await g.page.waitForTimeout(400);
    t.eq(await g.page.evaluate(() => getComputedStyle(PsOnGartic.gartic.canvas()).opacity), '1', 'Gartic\'s drawing never left hidden by it');
    await g.ps(() => PsOnGartic.settings.set('extArtistOverlays', false));
    await g.page.waitForTimeout(300);
    t.ok(await style(g, '.sketch-layer', 'display') !== 'none', 'the choice off: shown');
    await g.ps(() => { PsOnGartic.settings.set('extArtistOverlays', true); PsOnGartic.settings.set('mode', 'classic'); });
    await g.page.waitForTimeout(500);
    t.ok(await style(g, '.sketch-layer', 'display') !== 'none', 'Classic: theirs');
  },

  'Artist Tools\' palettes among ours, read from where it keeps them': async (t) => {
    const g = t.page(await open({ storage: { palettes: JSON.stringify([{ id: 'p1', name: 'Mine', colors: ['#112233', '#445566'], selected: true }, { id: 'bad' }]) } }));
    t.eq(await g.ps(() => PsOnGartic.palettes.artist().length), 0, 'none before Artist Tools is seen');
    await put(g, 'new-settings-btn');
    await g.page.waitForTimeout(1800);
    t.eq(await g.ps(() => PsOnGartic.palettes.artist().map((p) => [p.id, p.name, p.c])), [['artist:p1', 'Mine', ['#112233', '#445566']]], 'its palette, the broken one left out');
    await g.ps(() => PsOnGartic.settings.set('palette', 'artist:p1'));
    t.eq(await g.ps(() => PsOnGartic.palettes.current().c.length), 2, 'picked like ours');
    await g.ps(() => PsOnGartic.settings.set('extArtistPalettes', false));
    t.eq(await g.ps(() => PsOnGartic.palettes.artist().length), 0, 'the choice off: gone');
  },

  'custom avatars from Gartic\'s lobby in our album too': async (t) => {
    const g = t.page(await open());
    await g.page.evaluate(() => {
      const l = document.createElement('div');
      l.className = 'lobby';
      l.innerHTML = '<div class="players"><div class="user"><div class="avatar"><span style="background-image: url(&quot;https://example.invalid/esprit.png&quot;)"></span></div><div><span class="nick">esprit</span></div></div></div>';
      document.body.append(l);
    });
    await g.ps(() => PsOnGartic.lobby.players());
    t.eq(await g.ps(() => PsOnGartic.lobby.customAvatar('Esprit')), 'https://example.invalid/esprit.png', 'noted from the lobby');
    const users = await g.ps(() => {
      const data = { bookNum: -1, timeline: [], user: { id: 1, owner: true }, users: [{ id: 1, nick: 'sad', avatar: 3 }, { id: 2, nick: 'esprit', avatar: 5 }], configs: {} };
      document.querySelector('.draw').closest('.screen').innerHTML = '<div><div class="book"><div class="center"><div class="timeline"></div></div></div></div>';
      document.querySelector('.book').__reactFiber$test = { memoizedProps: { className: 'book' }, return: { memoizedProps: { value: { data } }, return: null } };
      return PsOnGartic.book.state().users.map((u) => u.avatar.replace(location.origin, ''));
    });
    t.eq(users, ['/images/avatar/3.svg', 'https://example.invalid/esprit.png'], 'in the album\'s players');
    await g.ps(() => PsOnGartic.settings.set('extAvatarsAlbum', false));
    t.eq(await g.ps(() => PsOnGartic.book.state().users[1].avatar.replace(location.origin, '')), '/images/avatar/5.svg', 'the choice off: Gartic\'s');
  },

  'with Artist Tools here and the colour keys off, Shift+[ ] still turn the paper': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ look: 'studio', colourKeys: false }) } }));
    await put(g, 'new-settings-btn');
    await g.page.waitForTimeout(1800);
    await g.page.keyboard.press('Shift+BracketRight');
    await g.page.waitForTimeout(300);
    t.eq(await g.ps(() => PsOnGartic.rotate.angle()), 15, 'turned');
  },

  'an Artist Tools palette of 72 colours comes whole': async (t) => {
    const colours = Array.from({ length: 72 }, (_, i) => '#' + (0x100000 + i * 0x020304).toString(16).slice(-6));
    const g = t.page(await open({ storage: { palettes: JSON.stringify([{ id: 'big', name: 'Big', colors: colours }]) } }));
    await put(g, 'new-settings-btn');
    await g.page.waitForTimeout(1800);
    t.eq(await g.ps(() => PsOnGartic.palettes.artist()[0].c.length), 72, 'all 72');
  },

  'Garticverse\'s skin dresses our Gartic drawing screen too, unless turned off': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ look: 'gartic' }) } }));
    // a skin as Garticverse writes it: its <style id="gp-skin"> over Gartic's own boxes and page
    await g.page.evaluate(() => {
      const b = document.createElement('button'); b.className = 'gp-icon-btn'; document.body.append(b);
      const st = document.createElement('style'); st.id = 'gp-skin';
      st.textContent = '.draw .tools > div { background-color: rgb(10, 20, 30) !important; border-color: rgb(200, 0, 0) !important; } .draw .book { background-color: rgb(1, 2, 3) !important; } body { background: rgb(4, 5, 6) !important; }';
      document.head.append(st);
    });
    await g.page.waitForTimeout(2200);
    const look = () => g.page.evaluate(() => {
      const sr = document.querySelector('ps-on-gartic').shadowRoot;
      const gk = getComputedStyle(sr.querySelector('.gk'));
      return { box: gk.getPropertyValue('--gk-box').trim(), edge: gk.getPropertyValue('--gk-edge').trim(), book: gk.getPropertyValue('--gk-book').trim(), desk: getComputedStyle(sr.querySelector('.mask')).backgroundColor };
    });
    t.eq(await look(), { box: 'rgb(10, 20, 30)', edge: 'rgb(200, 0, 0)', book: 'rgb(1, 2, 3)', desk: 'rgb(4, 5, 6)' }, 'its colours on our boxes, notebook and desk');
    await g.ps(() => PsOnGartic.settings.set('extGarticverseSkin', false));
    await g.page.waitForTimeout(500);
    t.eq((await look()).box, 'rgba(94, 24, 51, .6)', 'turned off: Gartic\'s own again');
  },
};

