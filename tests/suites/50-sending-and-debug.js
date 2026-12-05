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
  'pieces go out under the server\'s limit, all in the order given, Done after every piece': async (t) => {
    const g = t.page(await open());
    const out = await g.ps(async () => {
      const ws = Object.create(WebSocket.prototype);
      Object.defineProperty(ws, 'readyState', { value: 1 });
      __sent.length = 0;
      const given = [];
      const send = (d) => { given.push(d); ws.send(d); };
      const t0 = performance.now();
      // pen lines as Gartic sends them: new at the press, updated at the release
      for (let i = 0; i < 10; i++) { send('42[2,7,{"t":0,"d":1,"v":[1,' + i + ']}]'); send('42[2,7,{"t":0,"d":3,"v":[1,' + i + ',5,5]}]'); }
      ws.send('3');
      for (let i = 10; i < 30; i++) send('42[2,7,{"t":0,"d":1,"v":[8,' + i + ']}]');
      send('42[2,7,{"t":0,"d":2,"v":29}]');
      send('42[2,15,true]');
      send('42[2,37]');
      await new Promise((r) => setTimeout(r, 9000));
      return { given, sent: __sent.map(([at, d]) => [Math.round(at - t0), d]) };
    });
    const sent = out.sent.filter(([, d]) => d !== '3');
    // 29 was undone while it waited: neither it nor its undo goes out (more in 51-queue-turns)
    const kept = out.given.filter((d) => !d.includes('[8,29]') && d !== '42[2,7,{"t":0,"d":2,"v":29}]');
    t.eq(sent.map(([, d]) => d), kept, 'every message, in the order given, but the piece undone while it waited');
    const starts = sent.filter(([, d]) => d.includes('"d":1,')).map(([at]) => at);
    const most = (w) => Math.max(...starts.map((a) => starts.filter((b) => b >= a && b < a + w).length));
    t.ok(most(2000) <= 12, 'at most 12 new pieces in any 2 s (' + most(2000) + ')');
    t.ok(most(700) <= 4, 'at most 4 in any 0.7 s (' + most(700) + ')');
    const done = sent.findIndex(([, d]) => d === '42[2,15,true]');
    const pieces = sent.filter(([, d]) => d.startsWith('42[2,7,'));
    t.ok(sent.slice(done).every(([, d]) => !d.startsWith('42[2,7,')), 'Done after every piece');
    t.ok(sent[done][0] >= pieces[pieces.length - 1][0], 'not sooner than the last');
    t.ok(out.sent.find(([, d]) => d === '3')[0] < 50, 'pings never wait');
  },

  'the album check counts what made it': async (t) => {
    const g = t.page(await open());
    const r = await g.ps(async () => {
      const lost = [];
      PsOnGartic.on('pieces-lost', (x) => lost.push(x));
      const ws = new EventTarget();
      Object.setPrototypeOf(ws, WebSocket.prototype);
      Object.defineProperty(ws, 'readyState', { value: 1 });
      const pieces = [1, 2, 3, 4].map((id) => [1, id, ['#000000', 12, 10], 10 * id, 10, 5, 5]);
      for (const v of pieces) ws.send('42[2,7,' + JSON.stringify({ t: 7, d: 3, v }) + ']');
      await new Promise((res) => setTimeout(res, 1200));
      const page = { id: 0, user: { nick: 'someone' }, data: pieces.slice(0, 3) };
      ws.dispatchEvent(new MessageEvent('message', { data: '42[2,9,' + JSON.stringify(page) + ']' }));
      return { stats: PsOnGartic.stats.all(), losses: PsOnGartic.socket.losses(), lost };
    });
    t.eq(r.stats['album: last check'], '3 / 4', 'three of four made it');
    t.eq(r.stats['album: pieces missing'], 1, 'one missing');
    t.ok(await g.ps(() => PsOnGartic.log.entries().some((e) => e.level === 'warn' && e.message.includes('1 of 4'))), 'written in the log');
    t.eq([r.losses.dropped, r.losses.missing, r.losses.last > 0], [0, 1, true], 'counted in the losses');
    t.eq(r.lost, [{ dropped: 0, late: 0, missing: 1 }], 'and told');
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
    t.eq(sections, ['Look', 'Pen', 'Signature', 'Layout', 'Tools and keys', 'Gartic', 'Extensions', 'Creator', 'Words', 'Translation', 'Language', 'Debug', 'What\'s new', 'About'], 'sections');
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
