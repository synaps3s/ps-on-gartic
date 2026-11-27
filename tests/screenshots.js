// Takes the pictures for the README (docs/images/screen-*.png), on the
// fake Gartic, in a hidden Chrome.   npm run screenshots

const path = require('path');
const { writePage, open, closeBrowser, ROOT } = require('./lib');

const OUT = path.join(ROOT, 'docs', 'images');
const translator = { content: '(' + (() => {
  Object.defineProperty(window, 'Translator', { configurable: true, value: {
    availability: async () => 'available',
    create: async () => ({ translate: async () => 'un gatto che fa surf su una pizza gigante' }),
  } });
}).toString() + ')()' };

// A little drawing on the fake paper, so the pictures aren't empty
async function doodle(g) {
  await g.ps(() => {
    const add = (size, colour, pts) => __addPiece('pen', size, colour, 10, pts);
    add(36, '#26c9ff', [[80, 640], [400, 600], [760, 660], [1100, 610], [1440, 650]]);
    add(28, '#ffc126', [[470, 560], [600, 540], [760, 545], [900, 565]]);
    add(12, '#000000', [[560, 540], [560, 430], [620, 380], [700, 380], [740, 430], [740, 540]]);
    add(12, '#000000', [[600, 390], [610, 330], [640, 385]]);
    add(12, '#000000', [[680, 385], [710, 330], [720, 395]]);
    add(20, '#000000', [[625, 450], [626, 452]]);
    add(20, '#000000', [[690, 450], [691, 452]]);
    add(36, '#ffc126', [[1250, 160], [1252, 162]]);
  });
  await g.page.waitForTimeout(300);
}
const prompt = (g) => g.ps(() => PsOnGartic.emit('turn', { turnNum: 1, previous: { data: 'a cat surfing on a giant pizza' } }));
const shot = (g, name) => g.page.screenshot({ path: path.join(OUT, name + '.png') });

(async () => {
  writePage();
  const settings = (o) => ({ 'ps-on-gartic:settings': JSON.stringify({ translateTo: 'it', ...o }) });

  let g = await open({ before: translator, storage: settings({}), width: 1440, height: 860 });
  await doodle(g); await prompt(g); await g.page.waitForTimeout(800);
  await shot(g, 'screen-dark');
  await g.close();

  g = await open({ before: translator, storage: settings({ theme: 'light', grid: true, reference: { open: true, x: 120, y: 110, w: 300 } }), width: 1440, height: 860 });
  await doodle(g); await prompt(g);
  const chooser = g.page.waitForEvent('filechooser');
  await g.page.click('.float-empty button');
  await (await chooser).setFiles(path.join(ROOT, 'docs', 'images', 'icon.png'));
  await g.page.waitForTimeout(800);
  await shot(g, 'screen-light');
  await g.close();

  g = await open({ before: translator, storage: settings({ toolsOpen: false, panelsOpen: false }), width: 1440, height: 860 });
  await doodle(g); await prompt(g); await g.page.waitForTimeout(800);
  await shot(g, 'screen-folded');
  await g.close();

  g = await open({ storage: settings({}), width: 1440, height: 860 });
  await doodle(g);
  await g.page.click('button.corner'); await g.page.waitForTimeout(600);
  await shot(g, 'screen-classic');
  await g.close();

  g = await open({ before: translator, storage: settings({}), width: 1440, height: 860 });
  await doodle(g); await prompt(g); await g.page.waitForTimeout(500);
  await g.page.click('header.bar button[aria-label="Settings"]'); await g.page.waitForTimeout(300);
  await shot(g, 'window-settings');
  await g.page.click('.nav-item:has-text("Translation")'); await g.page.waitForTimeout(200);
  await shot(g, 'window-translation');
  await g.page.click('.nav-item:has-text("Debug")'); await g.page.waitForTimeout(300);
  await shot(g, 'window-debug');
  await g.close();

  await closeBrowser();
  console.log('saved in docs/images');
})();
