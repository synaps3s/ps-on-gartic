// Send rate limit, album check, Debug window

const fs = require('fs');
const path = require('path');
const { open, ROOT } = require('../lib');

const VERSION = JSON.parse(fs.readFileSync(path.join(ROOT, 'extension', 'manifest.json'), 'utf8')).version;
const openSettings = async (g, section) => {
  await g.page.click('header.bar button[aria-label="Settings"]');
  if (section) await g.page.click('.nav-item:has-text("' + section + '")');
  await g.page.waitForTimeout(150);
};

module.exports = {
  'pieces go out under the server\'s limit, in order, Done last': async (t) => {
    const g = t.page(await open());
    const out = await g.ps(async () => {
      const ws = Object.create(WebSocket.prototype);
      Object.defineProperty(ws, 'readyState', { value: 1 });
      __sent.length = 0;
      const t0 = performance.now();
      for (let i = 0; i < 20; i++) ws.send('42[2,7,{"t":0,"d":' + (i % 2 ? 3 : 1) + ',"v":[1,' + i + ']}]');
      for (let i = 20; i < 40; i++) ws.send('42[2,7,{"t":0,"d":1,"v":[8,' + i + ']}]');
      ws.send('3');
      ws.send('42[2,15,true]');
      await new Promise((r) => setTimeout(r, 9500));
      return __sent.map(([at, d]) => [Math.round(at - t0), d]);
    });
    const draws = out.filter(([, d]) => d.startsWith('42[2,7,'));
    t.eq(draws.length, 40, 'all sent');
    t.eq(draws.map(([, d]) => +d.match(/,(\d+)\]\}\]$/)[1]), Array.from({ length: 40 }, (_, i) => i), 'in order');
    const starts = draws.filter(([, d]) => d.includes('"d":1,')).map(([at]) => at);
    const most = (w) => Math.max(...starts.map((a) => starts.filter((b) => b >= a && b < a + w).length));
    t.ok(most(2000) <= 12, 'at most 12 new pieces in any 2 s (' + most(2000) + ')');
    t.ok(out.find(([, d]) => d === '3')[0] < 50, 'pings never wait');
    t.eq(out[out.length - 1][1], '42[2,15,true]', 'Done after the pieces');
  },

  'the album check counts what made it': async (t) => {
    const g = t.page(await open());
    const stats = await g.ps(async () => {
      const ws = new EventTarget();
      Object.setPrototypeOf(ws, WebSocket.prototype);
      Object.defineProperty(ws, 'readyState', { value: 1 });
      const pieces = [1, 2, 3, 4].map((id) => [1, id, ['#000000', 12, 10], 10 * id, 10, 5, 5]);
      for (const v of pieces) ws.send('42[2,7,' + JSON.stringify({ t: 7, d: 3, v }) + ']');
      await new Promise((r) => setTimeout(r, 1200));
      const page = { id: 0, user: { nick: 'someone' }, data: pieces.slice(0, 3) };
      ws.dispatchEvent(new MessageEvent('message', { data: '42[2,9,' + JSON.stringify(page) + ']' }));
      return PsOnGartic.stats.all();
    });
    t.eq(stats['album: last check'], '3 / 4', 'three of four made it');
    t.eq(stats['album: pieces missing'], 1, 'one missing');
    t.ok(await g.ps(() => PsOnGartic.log.entries().some((e) => e.level === 'warn' && e.message.includes('1 of 4'))), 'written in the log');
  },

  'debug, inside the settings: log, numbers, report': async (t) => {
    const g = t.page(await open());
    await g.ps(() => PsOnGartic.log.error('test', 'Something broke on purpose', new Error('boom')));
    await openSettings(g, 'Debug');
    t.ok((await g.page.locator('.window .log').innerText()).includes('Something broke on purpose'), 'log shows it');
    await g.page.click('.window .choice:has-text("Errors only")');
    t.eq(await g.page.locator('.window .log > div').count(), 1, 'only the error');
    await g.page.click('.window .choice:has-text("Numbers")');
    t.ok((await g.page.locator('.window table').first().innerText()).length > 0, 'numbers');
    await g.page.click('.window .choice:has-text("Report")');
    const report = await g.page.locator('.window textarea').inputValue();
    t.ok(report.startsWith('Ps On Gartic ' + VERSION + ' report'), 'report header');
    t.ok(report.includes('[settings]') && report.includes('boom'), 'report has settings and the error');
    await g.page.click('.window button:has-text("Copy report")');
    await g.page.waitForTimeout(200);
    t.eq(await g.page.evaluate(() => navigator.clipboard.readText()), report, 'copied');
    const download = g.page.waitForEvent('download');
    await g.page.click('.window button:has-text("Save as a text file")');
    t.ok((await download).suggestedFilename().startsWith('ps-on-gartic-report-'), 'saved as a file');
    await g.page.keyboard.press('Escape');
    t.eq(await g.page.locator('.window').count(), 0, 'Esc closes it');
  },

  'settings: a wide window with sections': async (t) => {
    const g = t.page(await open());
    await openSettings(g);
    const box = await g.page.locator('.window').boundingBox();
    t.ok(box.width > box.height, 'wider than tall (' + Math.round(box.width) + ' x ' + Math.round(box.height) + ')');
    const sections = await g.page.locator('.nav-item').allInnerTexts();
    t.eq(sections, ['Look', 'Pen', 'Signature', 'Layout', 'Tools and keys', 'Gartic', 'Creator', 'Words', 'Translation', 'Language', 'Debug', 'What\'s new', 'About'], 'sections');
    await g.page.click('.window .theme-card:has-text("Light")');
    t.eq(await g.ps(() => PsOnGartic.settings.get('theme')), 'light', 'theme picked');
    await g.page.click('.window .choice:has-text("XL")');
    t.eq(await g.ps(() => PsOnGartic.settings.get('size')), 'XL', 'size picked');
    await g.page.click('.nav-item:has-text("Layout")');
    await g.page.click('.window .theme-card:has-text("Colours left")');
    t.eq(await g.ps(() => PsOnGartic.settings.get('layout')), 'left', 'layout picked');
    await g.page.click('.nav-item:has-text("Gartic")');
    await g.page.click('.window .row:has-text("Hide the Gartic logo") .switch');
    t.eq(await g.ps(() => PsOnGartic.settings.get('hideLogo')), false, 'switch');
    await g.page.click('.nav-item:has-text("About")');
    t.ok((await g.page.locator('.window').innerText()).includes('Made by synaps3s'), 'credits');
    await g.page.click('.window button:has-text("Reset")');
    t.eq(await g.ps(() => [PsOnGartic.settings.get('theme'), PsOnGartic.settings.get('size'), PsOnGartic.settings.get('layout')]), ['dark', 'M', 'right'], 'reset');
    await g.page.click('.nav-item:has-text("What")');
    const text = await g.page.locator('.window').innerText();
    t.ok(text.includes(VERSION) && text.includes('you have this one'), 'changelog');
  },

  'translation: try it in the settings': async (t) => {
    const g = t.page(await open({
      before: { content: 'Object.defineProperty(window, "Translator", { configurable: true, value: { availability: async () => "available", create: async () => ({ translate: async (s) => "IT: " + s }) } });' },
      storage: { 'ps-on-gartic:settings': JSON.stringify({ translateTo: 'it' }) },
    }));
    await openSettings(g, 'Translation');
    await g.page.fill('.window input.text', 'the dog is on the moon');
    await g.page.click('.window button:has-text("Translate")');
    for (let i = 0; i < 40 && !(await g.page.locator('.try-result').innerText()).includes('IT:'); i++) await g.page.waitForTimeout(100);
    t.ok((await g.page.locator('.try-result').innerText()).includes('IT: the dog is on the moon'), 'translated');
    t.eq(await g.ps(() => PsOnGartic.translate.current().status), 'none', 'the prompt in the top bar left alone');
  },
};
