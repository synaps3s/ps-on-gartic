// Loads the extension on the fake Gartic (mock/) in headless Chrome, in manifest.json order.

const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');

const ROOT = path.join(__dirname, '..');
const MOCK = path.join(__dirname, 'mock');
const OUT = path.join(__dirname, 'output');

function writePage() {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'extension', 'manifest.json'), 'utf8'));
  const main = manifest.content_scripts.find((c) => c.world === 'MAIN');
  // stands in for src/bridge.js
  const bridge = '<script>document.documentElement.dataset.psOnGarticBase = "../../extension/";</script>';
  const tags = bridge + main.js.map((f) => '<script src="../../extension/' + f + '"></script>').join('\n');
  const html = fs.readFileSync(path.join(MOCK, 'gartic.html'), 'utf8').replace('<!-- extension -->', tags);
  fs.writeFileSync(path.join(MOCK, 'page.html'), html);
}

let browser = null;
async function getBrowser() {
  if (!browser) browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--allow-file-access-from-files'] });
  return browser;
}
async function closeBrowser() {
  if (browser) await browser.close();
  browser = null;
}

async function open({ storage = {}, before = null, width = 1600, height = 900, scale = 1 } = {}) {
  const b = await getBrowser();
  const ctx = await b.newContext({ viewport: { width, height }, deviceScaleFactor: scale });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // the Gartic look is the default (1.0.2): the tests written for the Studio look still get it
  const st = { ...storage };
  const saved = st['ps-on-gartic:settings'] ? JSON.parse(st['ps-on-gartic:settings']) : {};
  if (!('look' in saved)) st['ps-on-gartic:settings'] = JSON.stringify({ look: 'studio', ...saved });
  await page.addInitScript(([s2]) => { for (const k in s2) localStorage.setItem(k, s2[k]); }, [st]);
  if (before) await page.addInitScript(before);
  await page.goto('file://' + path.join(MOCK, 'page.html'));
  await page.waitForTimeout(700);
  const ps = (fn, arg) => page.evaluate(fn, arg);
  const shadow = (sel) => 'ps-on-gartic >> ' + sel;
  return { page, ctx, errors, ps, shadow, close: () => ctx.close() };
}

module.exports = { writePage, open, getBrowser, closeBrowser, ROOT, OUT };
