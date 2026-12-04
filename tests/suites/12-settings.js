// Saved settings: of the wrong kind, from another tab, and what stays private

const path = require('path');
const { open, getBrowser, ROOT } = require('../lib');

const KEY = 'ps-on-gartic:settings';
const theme = { id: 'tX', name: 'Mine', base: 'dark', c: { bar: '#111111', panel: '#222222', desk: '#333333', text: '#eeeeee', strong: '#ff0000' }, bg: null };
const palette = { id: 'pX', name: 'Mine', c: ['#112233'] };

module.exports = {
  'saved settings of the wrong kind: the defaults instead, and the extension comes up': async (t) => {
    const bad = {
      theme: 'tX', customThemes: { tX: theme }, layers: null, reference: null, recentColours: {}, keys: 'B', toolsHidden: 5,
      customPalettes: [null, palette, { id: 'pY' }], signature: [[[1, 2], [3, 4]], 'x', [[1, 'a']]], toolsOrder: 'pen', panelsWidth: '320', grid: 'yes',
    };
    const g = t.page(await open({ storage: { [KEY]: JSON.stringify(bad) } }));
    const got = await g.ps(() => {
      const s = PsOnGartic.settings;
      return {
        up: !!document.querySelector('ps-on-gartic').shadowRoot.querySelectorAll('nav.tools .tool').length,
        values: ['theme', 'customThemes', 'layers', 'reference', 'recentColours', 'keys', 'toolsHidden', 'customPalettes', 'signature', 'toolsOrder', 'panelsWidth', 'grid'].map((k) => s.get(k)),
        saved: JSON.parse(localStorage.getItem('ps-on-gartic:settings')).layers,
        warned: PsOnGartic.log.entries().some((e) => e.level === 'warn' && e.area === 'settings' && e.message.includes('layers')),
      };
    });
    t.eq(got.up, true, 'our screen is there');
    t.eq(got.values, ['dark', [], [], { open: false, x: 40, y: 90, w: 320 }, [], {}, [], [palette], [[[1, 2], [3, 4]]], null, 320, false], 'each wrong one back to its default, the lists keep what they can use');
    t.eq(got.saved, [], 'and saved that way');
    t.ok(got.warned, 'the log says which');
    // a list with a good entry among bad ones keeps it, and the theme with it
    const h = t.page(await open({ storage: { [KEY]: JSON.stringify({ theme: 'tX', customThemes: [null, theme, { id: 5 }] }) } }));
    t.eq(await h.ps(() => [PsOnGartic.settings.get('theme'), PsOnGartic.settings.get('customThemes').length]), ['tX', 1], 'your theme stays');
    // a damaged reference keeps the parts it can
    const r = t.page(await open({ storage: { [KEY]: JSON.stringify({ reference: { open: true, x: 'a', y: 120 } }) } }));
    t.eq(await r.ps(() => PsOnGartic.settings.get('reference')), { open: true, x: 40, y: 120, w: 320 }, 'the reference window');
  },

  'saved before there was a look to choose: Studio until asked; a new install, the Gartic look': async (t) => {
    // lib.js gives every test a look: taken off again before the extension reads it
    const noLook = () => { const k = 'ps-on-gartic:settings'; const v = JSON.parse(localStorage.getItem(k)); delete v.look; localStorage.setItem(k, JSON.stringify(v)); };
    const nothing = () => localStorage.removeItem('ps-on-gartic:settings');
    const g = t.page(await open({ storage: { [KEY]: JSON.stringify({ theme: 'light', langFollows: true }) }, before: noLook }));
    t.eq(await g.ps(() => [PsOnGartic.settings.get('look'), PsOnGartic.settings.get('lookChosen'), JSON.parse(localStorage.getItem('ps-on-gartic:settings')).look]), ['studio', false, 'studio'], 'Studio, kept, still to be asked');
    const h = t.page(await open({ before: nothing }));
    t.eq(await h.ps(() => PsOnGartic.settings.get('look')), 'gartic', 'nothing saved: the Gartic look');
  },

  'with saved layers of the wrong kind Gartic\'s own Done still gets the press': async (t) => {
    const g = t.page(await open({ storage: { [KEY]: JSON.stringify({ mode: 'classic', layers: null, confirmDone: 'always' }) } }));
    await g.ps(() => {
      const b = document.createElement('div');
      b.className = 'content-button';
      b.innerHTML = '<span><button style="width:150px;height:40px">DONE</button></span>';
      b.querySelector('button').addEventListener('click', () => { window.__done = (window.__done || 0) + 1; });
      document.querySelector('.draw .bottom .donebtn').replaceWith(b);
    });
    await g.page.click('.draw .bottom .content-button button');
    await g.page.click('.window .done-actions .btn.main');
    await g.page.waitForTimeout(500);
    t.eq(await g.ps(() => window.__done || 0), 1, 'pressed');
  },

  'two tabs: each keeps what the other saved, and hears it': async (t) => {
    const b = await getBrowser();
    const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
    const url = 'file://' + path.join(ROOT, 'tests/mock/page.html');
    try {
      const A = await ctx.newPage(); await A.goto(url);
      const B = await ctx.newPage(); await B.goto(url);
      await A.waitForTimeout(800);
      await B.evaluate(() => { window.__heard = []; PsOnGartic.on('settings', (k) => __heard.push(k)); });
      const made = await A.evaluate(() => { const th = PsOnGartic.themes.create('dark'); PsOnGartic.palettes.create(null); return th.id; });
      await B.waitForTimeout(300);
      // the other tab, opened before: a colour picked there
      await B.evaluate(() => PsOnGartic.controls.setColour('#123456'));
      await B.waitForTimeout(300);
      const saved = await A.evaluate(() => { const s = JSON.parse(localStorage.getItem('ps-on-gartic:settings')); return [s.customThemes.length, s.customPalettes.length, s.theme, s.recentColours[0]]; });
      t.eq(saved, [1, 1, made, '#123456'], 'the theme, the palette and the colour, all saved');
      const seen = await B.evaluate(() => [PsOnGartic.settings.get('customThemes').length, PsOnGartic.settings.get('theme'), __heard.includes('customThemes'), __heard.includes('theme')]);
      t.eq(seen, [1, made, true, true], 'the other tab has the new theme on, and was told');
      await B.evaluate(() => PsOnGartic.settings.set('theme', 'light'));
      await A.waitForTimeout(300);
      t.eq(await A.evaluate(() => PsOnGartic.settings.get('theme')), 'light', 'and back the other way');
    } finally { await ctx.close(); }
  },

  'private settings stay out of the log and the report; the probe\'s answer goes away': async (t) => {
    const g = t.page(await open());
    const got = await g.ps(() => {
      PsOnGartic.settings.set('verifyWord', 'secret-word');
      PsOnGartic.settings.set('twitchChannel', 'my-channel');
      document.dispatchEvent(new Event('ps-on-gartic:probe'));
      const answer = document.documentElement.getAttribute('data-ps-probe') || '';
      return { answer: !!answer, inAnswer: /secret-word|my-channel/.test(answer), inLog: PsOnGartic.log.entries().some((e) => /secret-word|my-channel/.test(e.message + (e.data || ''))), inReport: /secret-word|my-channel/.test(PsOnGartic.debug.report()), kept: PsOnGartic.settings.get('verifyWord') };
    });
    t.eq(got, { answer: true, inAnswer: false, inLog: false, inReport: false, kept: 'secret-word' }, 'kept, but not shown');
    await g.page.waitForTimeout(3300);
    t.eq(await g.ps(() => document.documentElement.hasAttribute('data-ps-probe')), false, 'the answer gone after a few seconds');
  },
};
