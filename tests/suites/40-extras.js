// Translation, reference window, grid, logo

const path = require('path');
const { open, ROOT } = require('../lib');

// fake Chrome Translator, state 'available' or 'downloadable'
const fakeTranslator = (state) => ({ content: '(' + ((first) => {
  Object.defineProperty(window, 'Translator', { configurable: true, value: {
    availability: async () => window.__translatorState || first,
    create: async () => { window.__translatorState = 'available'; return { translate: async (s) => 'IT: ' + s }; },
  } });
}).toString() + ')(' + JSON.stringify(state) + ')' });
const until = async (g, fn, ms = 4000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn()) return; await g.page.waitForTimeout(50); } };
const turn = (g, text) => g.ps((s) => PsOnGartic.emit('turn', { turnNum: 1, previous: { data: s } }), text);

module.exports = {
  'the prompt is translated, with the original above': async (t) => {
    const g = t.page(await open({ before: fakeTranslator('available'), storage: { 'ps-on-gartic:settings': JSON.stringify({ translateTo: 'it' }) } }));
    await turn(g, 'a cat riding a motorbike');
    await until(g, async () => (await g.page.locator('header.bar .prompt-main').innerText()).startsWith('IT:'));
    t.eq(await g.page.locator('header.bar .prompt-main').innerText(), 'IT: a cat riding a motorbike', 'translated');
    t.eq(await g.page.locator('header.bar .prompt-sub').innerText(), 'a cat riding a motorbike', 'original above');
    await g.page.click('header.bar .prompt button');
    await g.page.waitForTimeout(200);
    t.eq(await g.page.locator('header.bar .prompt-sub').count(), 0, 'original hidden on request');
  },

  'a prompt already in your language is left alone': async (t) => {
    const g = t.page(await open({ before: fakeTranslator('available'), storage: { 'ps-on-gartic:settings': JSON.stringify({ translateTo: 'it' }) } }));
    await turn(g, 'un gatto che guida una moto');
    await g.page.waitForTimeout(300);
    t.eq(await g.page.locator('header.bar .prompt-main').innerText(), 'un gatto che guida una moto', 'as written');
  },

  'first time for a language: one click to download it': async (t) => {
    const g = t.page(await open({ before: fakeTranslator('downloadable'), storage: { 'ps-on-gartic:settings': JSON.stringify({ translateTo: 'it' }) } }));
    await turn(g, 'a dog playing the piano');
    await until(g, () => g.page.locator('header.bar .prompt button').count());
    const btn = g.page.locator('header.bar .prompt button');
    t.ok((await btn.innerText()).includes('EN'), 'asks to download English');
    await btn.click();
    await until(g, async () => (await g.page.locator('header.bar .prompt-main').innerText()).startsWith('IT:'));
    t.eq(await g.page.locator('header.bar .prompt-main').innerText(), 'IT: a dog playing the piano', 'translated after the click');
  },

  'Chrome\'s download never answers: the percentage shows, and once the language is there it translates anyway': async (t) => {
    const before = { content: '(' + (() => {
      let state = 'downloadable';
      Object.defineProperty(window, 'Translator', { configurable: true, value: {
        availability: async () => state,
        create: (o) => {
          if (state === 'available') return Promise.resolve({ translate: async (s) => 'IT: ' + s });
          // reports some progress, then never resolves; the language turns up a little later
          const ev = new Event('downloadprogress'); ev.loaded = 0.4;
          const m = new EventTarget(); if (o && o.monitor) o.monitor(m);
          setTimeout(() => m.dispatchEvent(ev), 100);
          setTimeout(() => { state = 'available'; }, 1500);
          return new Promise(() => {});
        },
      } });
    }).toString() + ')()' };
    const g = t.page(await open({ before, storage: { 'ps-on-gartic:settings': JSON.stringify({ translateTo: 'it' }) } }));
    await turn(g, 'a dog playing the piano');
    await until(g, () => g.page.locator('header.bar .prompt button').count());
    await g.page.click('header.bar .prompt button');
    await until(g, async () => (await g.page.locator('header.bar .prompt').innerText()).includes('40%'));
    t.ok((await g.page.locator('header.bar .prompt').innerText()).includes('40%'), 'how far it has got');
    await until(g, async () => (await g.page.locator('header.bar .prompt-main').innerText()).startsWith('IT:'), 8000);
    t.eq(await g.page.locator('header.bar .prompt-main').innerText(), 'IT: a dog playing the piano', 'translated without Chrome\'s answer');
  },

  'Chrome refuses the download: it says so, and Try again works': async (t) => {
    const before = { content: '(' + (() => {
      let tries = 0, state = 'downloadable';
      Object.defineProperty(window, 'Translator', { configurable: true, value: {
        availability: async () => state,
        create: async () => {
          tries++;
          if (tries === 1) { const e = new Error('no'); e.name = 'NotAllowedError'; throw e; }
          state = 'available';
          return { translate: async (s) => 'IT: ' + s };
        },
      } });
    }).toString() + ')()' };
    const g = t.page(await open({ before, storage: { 'ps-on-gartic:settings': JSON.stringify({ translateTo: 'it' }) } }));
    await turn(g, 'a dog playing the piano');
    await until(g, () => g.page.locator('header.bar .prompt button').count());
    await g.page.click('header.bar .prompt button');
    await until(g, async () => (await g.page.locator('header.bar .prompt').innerText()).includes('Not translated'));
    t.ok((await g.page.locator('header.bar .prompt').innerText()).includes('Not translated'), 'says it didn\'t work');
    await g.page.click('header.bar .prompt button:has-text("Try again")');
    await until(g, async () => (await g.page.locator('header.bar .prompt-main').innerText()).startsWith('IT:'));
    t.eq(await g.page.locator('header.bar .prompt-main').innerText(), 'IT: a dog playing the piano', 'the second time it does');
  },

  'a download that never answers, asked for again and again: one watch for it, not one each time': async (t) => {
    const before = { content: '(' + (() => {
      // the translation's watches: the intervals that ask Chrome whether the language is there
      window.__watches = new Set();
      const si = window.setInterval, ci = window.clearInterval;
      window.setInterval = (f, ms, ...a) => { const id = si(f, ms, ...a); if (String(f).includes('availability')) window.__watches.add(id); return id; };
      window.clearInterval = (id) => { window.__watches.delete(id); return ci(id); };
      let state = 'downloadable';
      window.__arrive = () => { state = 'available'; };
      Object.defineProperty(window, 'Translator', { configurable: true, value: {
        availability: async () => state,
        create: () => (state === 'available' ? Promise.resolve({ translate: async (s) => 'IT: ' + s }) : new Promise(() => {})),
      } });
    }).toString() + ')()' };
    const g = t.page(await open({ before, storage: { 'ps-on-gartic:settings': JSON.stringify({ translateTo: 'it' }) } }));
    for (const text of ['a dog playing the piano', 'a cat riding a motorbike', 'a fish in the rain']) {
      await turn(g, text);
      await until(g, () => g.page.locator('header.bar .prompt button').count());
      await g.page.click('header.bar .prompt button');
      await g.page.waitForTimeout(300);
    }
    t.eq(await g.ps(() => window.__watches.size), 1, 'three downloads asked, one watch');
    await g.ps(() => window.__arrive());
    await until(g, async () => (await g.page.locator('header.bar .prompt-main').innerText()).startsWith('IT:'), 8000);
    t.eq(await g.page.locator('header.bar .prompt-main').innerText(), 'IT: a fish in the rain', 'once the language is there, the text of now');
    await g.page.waitForTimeout(300);
    t.eq(await g.ps(() => window.__watches.size), 0, 'and no watch left');
  },

  'Chrome\'s language detector is made once, for every text': async (t) => {
    const before = { content: '(' + (() => {
      window.__made = 0;
      Object.defineProperty(window, 'LanguageDetector', { configurable: true, value: {
        availability: async () => 'available',
        create: async () => { window.__made++; return { detect: async () => [{ detectedLanguage: 'en', confidence: 0.9 }] }; },
      } });
      Object.defineProperty(window, 'Translator', { configurable: true, value: {
        availability: async () => 'available',
        create: async () => ({ translate: async (s) => 'IT: ' + s }),
      } });
    }).toString() + ')()' };
    const g = t.page(await open({ before, storage: { 'ps-on-gartic:settings': JSON.stringify({ translateTo: 'it' }) } }));
    for (const text of ['a dog playing the piano', 'a cat riding a motorbike', 'a fish in the rain']) {
      await turn(g, text);
      await until(g, async () => (await g.page.locator('header.bar .prompt-main').innerText()) === 'IT: ' + text);
    }
    t.eq(await g.page.locator('header.bar .prompt-main').innerText(), 'IT: a fish in the rain', 'every text translated');
    t.eq(await g.ps(() => window.__made), 1, 'one detector');
  },

  'reference: only a window to look at, to move, resize and close': async (t) => {
    const g = t.page(await open());
    t.eq(await g.page.locator('.float').isVisible(), false, 'closed at first');
    await g.page.click('.paperbar button:has-text("Reference")');
    await g.page.waitForTimeout(200);
    t.eq(await g.page.locator('.float').isVisible(), true, 'opens');
    const chooser = g.page.waitForEvent('filechooser');
    await g.page.click('.float-empty button');
    await (await chooser).setFiles(path.join(ROOT, 'docs', 'images', 'icon.png'));
    await g.page.waitForTimeout(400);
    t.eq(await g.page.locator('.float img').count(), 1, 'picture shown');
    const head = await g.page.locator('.float-drag').boundingBox();
    await g.page.mouse.move(head.x + 40, head.y + 10);
    await g.page.mouse.down();
    await g.page.mouse.move(head.x + 240, head.y + 110, { steps: 5 });
    await g.page.mouse.up();
    const ref = await g.ps(() => PsOnGartic.settings.get('reference'));
    t.ok(Math.abs(ref.x - 240) < 4 && Math.abs(ref.y - 190) < 4, 'moved (' + ref.x + ', ' + ref.y + ')');
    const corner = await g.page.locator('.float-size').boundingBox();
    await g.page.mouse.move(corner.x + 10, corner.y + 10);
    await g.page.mouse.down();
    await g.page.mouse.move(corner.x + 110, corner.y + 10, { steps: 5 });
    await g.page.mouse.up();
    t.eq(await g.ps(() => PsOnGartic.settings.get('reference').w), 420, 'resized');
    const sent = await g.ps(() => __sent.filter(([, d]) => d.startsWith('42[2,7,')).length);
    t.eq(sent, 0, 'nothing sent to Gartic');
    await g.page.click('.float button[aria-label="Close"]');
    await g.page.waitForTimeout(200);
    t.eq(await g.page.locator('.float').isVisible(), false, 'closes');
  },

  'grid over the paper, three sizes': async (t) => {
    const g = t.page(await open());
    await g.page.click('.paperbar button:has-text("Grid")');
    await g.page.waitForTimeout(500);
    const r = await g.ps(() => { const c = document.querySelector('.draw .core').getBoundingClientRect(); return [Math.round(c.left), Math.round(c.width)]; });
    const lines = await g.page.locator('.gridlines').boundingBox();
    t.ok(lines && Math.abs(lines.x - r[0]) < 2 && Math.abs(lines.width - r[1]) < 2, 'covers the paper');
    await g.page.click('.paperbar button:has-text("16 × 9")');
    await g.page.waitForTimeout(400);
    t.eq(await g.page.locator('.gridlines').evaluate((e) => e.style.backgroundSize), '3.125% 5.55556%', 'finer grid');
  },

  'our icon on the tab, and Gartic\'s back when switched off': async (t) => {
    const g = t.page(await open());
    await g.ps(() => { const l = document.createElement('link'); l.rel = 'icon'; l.href = 'gartic.ico'; document.head.append(l); });
    await g.page.waitForTimeout(100);
    t.eq(await g.ps(() => document.head.lastElementChild.id), 'ps-on-gartic-icon', 'ours stays last when Gartic adds its own');
    await g.ps(() => PsOnGartic.settings.set('tabIcon', false));
    t.eq(await g.ps(() => !!document.querySelector('#ps-on-gartic-icon')), false, 'removed');
  },

  'the Gartic logo behind the paper can be hidden': async (t) => {
    const g = t.page(await open());
    t.eq(await g.ps(() => document.documentElement.classList.contains('ps-no-logo')), true, 'hidden by default');
    await g.ps(() => PsOnGartic.settings.set('hideLogo', false));
    t.eq(await g.ps(() => document.documentElement.classList.contains('ps-no-logo')), false, 'back on');
  },
};
