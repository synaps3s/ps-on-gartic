// interface/theme-fx.js: a theme's looks, its animations in the bars and on buttons, its layout

const fs = require('fs');
const path = require('path');
const { open, getBrowser } = require('../lib');

const MOCK = path.join(__dirname, '..', 'mock');

const GIF = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'stripes.gif')).toString('base64');
const MP4 = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'clip.mp4')).toString('base64');

const root = (g, fn, arg) => g.ps(([f, a]) => {
  const sr = document.querySelector('ps-on-gartic').shadowRoot;
  return new Function('sr', 'a', 'return (' + f + ')(sr, a)')(sr, a);
}, [fn.toString(), arg]);
// a file from the computer, kept in this browser, set on a place of the theme
const putFile = (g, id, slot, b64, type) => g.ps(async ([themeId, place, data, mime]) => {
  const blob = await fetch('data:' + mime + ';base64,' + data).then((r) => r.blob());
  const file = new File([blob], 'x', { type: mime });
  if (place === 'desk') return PsOnGartic.themes.setFile(themeId, file);
  const ref = await PsOnGartic.themeFx.keep(file);
  const th = PsOnGartic.themes.byId(themeId);
  PsOnGartic.themes.save({ ...th, fx: { ...(th.fx || {}), [place]: { ...ref, op: 80, fit: 'cover' } } });
  return true;
}, [id, slot, b64, type]);
// the clock some minutes on: files kept just now are left alone a little while
const later = (g, minutes) => g.ps((m) => { const real = Date.now; Date.now = () => real() + m * 60000; }, minutes);
const stored = (g) => g.ps(() => new Promise((done) => {
  const req = indexedDB.open('ps-on-gartic', 1);
  req.onsuccess = () => { const k = req.result.transaction('media').objectStore('media').getAllKeys(); k.onsuccess = () => done(k.result.length); };
}));

module.exports = {
  'looks: corners, the picked tool, a glowing edge, lines, shadows, font': async (t) => {
    const g = t.page(await open());
    const id = await g.ps(() => PsOnGartic.themes.create('dark').id);
    await g.ps((i) => { const th = PsOnGartic.themes.byId(i); PsOnGartic.themes.save({ ...th, style: { corners: 'pill', pick: 'glow', glow: 'main', glowColour: '#00ffcc', pulse: true, lines: false, shadow: true, font: 'mono' } }); }, id);
    await g.page.waitForTimeout(300);
    const got = await root(g, (sr) => {
      const f = sr.querySelector('.ps');
      const tool = sr.querySelector('nav.tools .tool.on');
      const done = sr.querySelector('header.bar .btn.main');
      return {
        classes: ['pick-glow', 'glow-main', 'glow-pulse', 'no-lines', 'shadows'].filter((c) => f.classList.contains(c)),
        glow: f.style.getPropertyValue('--glow'),
        toolRadius: getComputedStyle(tool).borderTopLeftRadius,
        doneShadow: getComputedStyle(done).boxShadow.includes('rgb(0, 255, 204)'),
        doneAnimated: getComputedStyle(done).animationName,
        barLine: getComputedStyle(sr.querySelector('header.bar')).borderBottomColor,
        font: getComputedStyle(f).fontFamily,
      };
    });
    t.eq(got.classes, ['pick-glow', 'glow-main', 'glow-pulse', 'no-lines', 'shadows'], 'every look on');
    t.eq(got.glow, '#00ffcc', 'its light colour');
    t.eq(got.toolRadius, '999px', 'round corners');
    t.ok(got.doneShadow, 'Done glows');
    t.eq(got.doneAnimated, 'ps-glow', 'and pulses');
    t.eq(got.barLine, 'rgba(0, 0, 0, 0)', 'no line under the top bar');
    t.ok(/monospace|Menlo/.test(got.font), 'mono font: ' + got.font);
    await g.ps(() => PsOnGartic.settings.set('theme', 'dark'));
    await g.page.waitForTimeout(200);
    t.eq(await root(g, (sr) => getComputedStyle(sr.querySelector('nav.tools .tool.on')).borderTopLeftRadius), '6px', 'Ps On Gartic\'s own themes as before');
  },

  'animations: a GIF in a bar and on Done and the picked tool, a video in the side panel; they stand still while you draw': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ ends: 'off' }) } }));
    const id = await g.ps(() => PsOnGartic.themes.create('dark').id);
    await putFile(g, id, 'top', GIF, 'image/gif');
    await putFile(g, id, 'done', GIF, 'image/gif');
    await putFile(g, id, 'tool', GIF, 'image/gif');
    await putFile(g, id, 'side', MP4, 'video/mp4');
    await g.page.waitForTimeout(1200);
    const got = await root(g, (sr) => {
      const fx = (sel) => sr.querySelector(sel + ' > .fx');
      const v = fx('aside.side');
      return {
        top: !!fx('header.bar') && fx('header.bar').style.backgroundImage.startsWith('url("blob:'),
        topOp: fx('header.bar') && fx('header.bar').style.opacity,
        done: !!fx('header.bar .btn.main'),
        tool: !!fx('nav.tools .tool.on:not(.mode)'),
        video: v && v.tagName, playing: v && !v.paused,
        behind: getComputedStyle(fx('header.bar')).zIndex,
      };
    });
    t.eq(got, { top: true, topOp: '0.8', done: true, tool: true, video: 'VIDEO', playing: true, behind: '-1' }, 'in place, behind the content');
    t.eq(await g.ps(() => __g.data.length), 0, 'nothing drawn');

    // another tool: the layer goes with it
    await g.page.click('nav.tools .tool[aria-label="Eraser"]');
    await g.page.waitForTimeout(800);
    t.eq(await root(g, (sr) => sr.querySelectorAll('nav.tools .tool > .fx').length + ':' + !!sr.querySelector('nav.tools .tool.on:not(.mode) > .fx')), '1:true', 'on the newly picked tool only');

    const p = await g.ps(() => { const r = document.querySelector('.draw .core').getBoundingClientRect(); return { x: r.left + 200, y: r.top + 150 }; });
    await g.page.mouse.move(p.x, p.y);
    await g.page.mouse.down();
    await g.page.mouse.move(p.x + 80, p.y + 20, { steps: 4 });
    t.eq(await root(g, (sr) => sr.querySelector('aside.side > video.fx').paused), true, 'still while drawing');
    await g.page.mouse.up();
    await g.page.waitForTimeout(700);
    t.eq(await root(g, (sr) => sr.querySelector('aside.side > video.fx').paused), false, 'moving again after');
  },

  'a video behind the paper: around it, never over it': async (t) => {
    const g = t.page(await open());
    const id = await g.ps(() => PsOnGartic.themes.create('dark').id);
    t.eq(await putFile(g, id, 'desk', MP4, 'video/mp4'), true, 'kept');
    await g.page.waitForTimeout(1200);
    const got = await g.ps(() => {
      const sr = document.querySelector('ps-on-gartic').shadowRoot;
      const d = sr.querySelector('.fx-desk');
      const r = document.querySelector('.draw .core').getBoundingClientRect();
      const f = sr.querySelector('.ps');
      return { tag: d && d.tagName, playing: d && !d.paused, hole: parseFloat(f.style.getPropertyValue('--paper-l')) === r.left, clip: d && getComputedStyle(d).clipPath.startsWith('polygon(evenodd') };
    });
    t.eq(got, { tag: 'VIDEO', playing: true, hole: true, clip: true }, 'a video with a hole where the paper is');
  },

  'shared: links go in the code, files stay here and Copy says so; files no theme uses are thrown away': async (t) => {
    const g = t.page(await open());
    const id = await g.ps(() => PsOnGartic.themes.create('dark').id);
    await putFile(g, id, 'top', GIF, 'image/gif');
    await g.ps((i) => {
      const th = PsOnGartic.themes.byId(i);
      PsOnGartic.themes.save({ ...th, style: { corners: 'soft', glow: 'all', font: 'serif', bad: 'x' }, fx: { ...th.fx, side: { link: 'https://example.com/rain.mp4', kind: 'video', op: 60, fit: 'cover' } } });
    }, id);
    const back = await g.ps((i) => {
      const th = PsOnGartic.themes.byId(i);
      const b = PsOnGartic.themes.fromCode(PsOnGartic.themes.code(th));
      return { local: PsOnGartic.themes.localFiles(th), fx: b.fx, style: b.style };
    }, id);
    t.eq(back.local, ['top'], 'the GIF is a file of this computer');
    t.eq(back.fx, { side: { link: 'https://example.com/rain.mp4', kind: 'video', op: 60, fit: 'cover' } }, 'only the link went');
    t.eq(back.style, { corners: 'soft', glow: 'all', font: 'serif' }, 'the looks, known values only');

    await g.ps((i) => PsOnGartic.settings.set('theme', i), id);
    await g.ps(() => PsOnGartic.settingsWindow.open('look'));
    await g.page.waitForTimeout(400);
    await g.page.click('.window .btn:has-text("Copy the code")');
    await g.page.waitForTimeout(300);
    t.ok(await g.page.locator('.window:has-text("Some files stay here")').isVisible(), 'Copy warns first');
    t.ok((await g.page.locator('.local-list').innerText()).includes('Top bar'), 'naming the place');

    t.eq(await stored(g), 1, 'one file kept');
    await g.ps(() => PsOnGartic.themes.remove(PsOnGartic.settings.get('theme')));
    await g.page.waitForTimeout(400);
    t.eq(await stored(g), 1, 'kept a few minutes: another tab may be about to use it');
    await later(g, 11);
    await g.ps(() => PsOnGartic.themeFx.tidy());
    t.eq(await stored(g), 0, 'then gone with its theme');
  },

  'two Gartic tabs: one throwing away unused files leaves the other\'s new ones': async (t) => {
    const b = await getBrowser();
    const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
    const pages = [];
    for (let i = 0; i < 2; i++) {
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto('file://' + path.join(MOCK, 'page.html'));
      pages.push(t.page({ page, errors, ps: (fn, arg) => page.evaluate(fn, arg), close: async () => {} }));
    }
    t.page({ errors: [], close: () => ctx.close() });
    const [A, B] = pages;
    await A.page.waitForTimeout(800);
    // A: a GIF on a theme of its own, saved; B was open before and doesn't know that theme
    const id = await A.ps(() => PsOnGartic.themes.create('dark').id);
    await putFile(A, id, 'top', GIF, 'image/gif');
    // B as it was before hearing of it: none of its own themes uses that GIF
    await B.ps(() => { PsOnGartic.themes.own = () => []; });
    // B: a file of its own nobody uses, and its own clean-up, long after both were kept
    await B.ps(async () => { const blob = await fetch('data:image/gif;base64,R0lGODlhAQABAAAAACw=').then((r) => r.blob()); await PsOnGartic.themeFx.keep(new File([blob], 'y', { type: 'image/gif' })); });
    t.eq(await stored(B), 2, 'two files kept');
    await later(B, 11);
    await B.ps(() => PsOnGartic.themeFx.tidy());
    t.eq(await stored(B), 1, 'B\'s unused one gone, A\'s still there');
    t.eq(await A.ps((i) => PsOnGartic.themeFx.urlOf(PsOnGartic.themes.byId(i).fx.top).then((u) => !!u), id), true, 'A\'s theme still has its GIF');
  },

  'a theme with its layout puts it back when picked': async (t) => {
    const g = t.page(await open());
    const id = await g.ps(() => PsOnGartic.themes.create('dark').id);
    await g.ps(() => { PsOnGartic.settings.set('layout', 'left'); PsOnGartic.settings.set('toolsColumns', 2); });
    await g.ps((i) => { const th = PsOnGartic.themes.byId(i); PsOnGartic.themes.save({ ...th, layout: PsOnGartic.themeFx.layoutNow() }); }, id);
    await g.ps(() => { PsOnGartic.settings.set('theme', 'dark'); PsOnGartic.settings.set('layout', 'right'); PsOnGartic.settings.set('toolsColumns', 1); });
    await g.ps((i) => PsOnGartic.settings.set('theme', i), id);
    await g.page.waitForTimeout(200);
    t.eq(await g.ps(() => [PsOnGartic.settings.get('layout'), PsOnGartic.settings.get('toolsColumns')]), ['left', 2], 'its layout');
  },

  'Settings › Look: the editor has looks, animations and layout, and the preview shows them': async (t) => {
    const g = t.page(await open());
    const id = await g.ps(() => PsOnGartic.themes.create('dark').id);
    await putFile(g, id, 'top', GIF, 'image/gif');
    await g.ps(() => PsOnGartic.settingsWindow.open('look'));
    await g.page.waitForTimeout(500);
    for (const text of ['Buttons and details', 'Animations', 'Layout', 'Top bar', 'Picked tool', 'Stop them while you draw']) {
      t.ok(await g.page.locator('.window :text("' + text + '")').first().isVisible(), text);
    }
    await g.page.click('.window .seg button:has-text("Pill")');
    await g.page.waitForTimeout(300);
    t.eq(await g.ps((i) => PsOnGartic.themes.byId(i).style.corners, id), 'pill', 'picked in the editor');
    t.ok(await g.page.locator('.theme-preview .tp-top > .tp-fx').count() === 1, 'the GIF in the preview\'s top bar');
    t.ok(await g.page.locator('.theme-preview .tp-opts').count() === 1 && await g.page.locator('.theme-preview .tp-bottom').count() === 1, 'every bar in the preview');
  },
};
