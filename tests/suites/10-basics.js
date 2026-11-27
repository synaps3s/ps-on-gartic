// Loading, words, settings, language guessing

const fs = require('fs');
const path = require('path');
const { open, ROOT } = require('../lib');

module.exports = {
  'loads on the drawing screen with no errors': async (t) => {
    const g = t.page(await open());
    const got = await g.ps(() => ({
      version: PsOnGartic.version,
      screen: PsOnGartic.gartic.screen(),
      on: document.documentElement.classList.contains('ps-on'),
      errors: PsOnGartic.log.errors(),
    }));
    const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'extension', 'manifest.json'), 'utf8'));
    t.eq(got, { version: manifest.version, screen: 'draw', on: true, errors: 0 }, 'started');
  },

  'every word on screen comes from the language file': async (t) => {
    const src = path.join(ROOT, 'extension', 'src');
    const used = new Set();
    const walk = (d) => {
      for (const f of fs.readdirSync(d)) {
        const p = path.join(d, f);
        if (fs.statSync(p).isDirectory()) walk(p);
        else for (const m of fs.readFileSync(p, 'utf8').matchAll(/ps\.t\('([\w.]+)'/g)) if (!m[1].endsWith('.')) used.add(m[1]);
      }
    };
    walk(src);
    const g = t.page(await open());
    const missing = await g.ps((keys) => keys.filter((k) => PsOnGartic.t(k) === k), [...used]);
    t.ok(used.size > 50, 'found the words in the code (' + used.size + ')');
    t.eq(missing, [], 'words missing from en.js');
    // the ones put together from pieces
    const built = await g.ps(() => [
      ...['all', 'warn', 'error'].map((l) => 'debug.level.' + l), ...['log', 'numbers', 'report'].map((x) => 'debug.tab.' + x),
      ...['dark', 'light', 'gartic'].map((x) => 'settings.theme.' + x), ...Object.keys(PsOnGartic.gartic.TOOLS).map((x) => 'tool.' + x),
    ].filter((k) => PsOnGartic.t(k) === k));
    t.eq(built, [], 'built-up words missing from en.js');
  },

  'versions match: manifest, code and changelog': async (t) => {
    const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'extension', 'manifest.json'), 'utf8'));
    const g = t.page(await open());
    const v = await g.ps(() => [PsOnGartic.version, PsOnGartic.changelog[0].version]);
    t.eq(v, [manifest.version, manifest.version], 'same version everywhere');
    const md = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
    t.ok(md.includes('## ' + manifest.version), 'CHANGELOG.md has this version');
  },

  'settings are remembered': async (t) => {
    const g = t.page(await open());
    await g.ps(() => { PsOnGartic.settings.set('theme', 'light'); PsOnGartic.settings.set('size', 'XL'); });
    const saved = await g.ps(() => JSON.parse(localStorage.getItem('ps-on-gartic:settings')));
    t.eq([saved.theme, saved.size], ['light', 'XL'], 'saved');
    const g2 = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ theme: 'gartic' }) } }));
    t.eq(await g2.ps(() => PsOnGartic.settings.get('theme')), 'gartic', 'read back');
    const bg = await g2.ps(() => document.querySelector('ps-on-gartic').shadowRoot.querySelector('.ps').style.getPropertyValue('--panel'));
    t.eq(bg, '#3a1f6e', 'theme colours applied');
  },

  'guesses the language of a prompt': async (t) => {
    const g = t.page(await open());
    const got = await g.ps(() => [
      'a cat riding a motorbike on the moon', 'un gatto che guida una moto', 'un perro con una guitarra en la playa',
      'le chat mange une pomme avec du pain', 'der Hund spielt mit dem Ball', 'o gato com um chapéu na praia',
      '猫がピアノを弾いている', 'собака играет на пианино', 'xkcd',
    ].map((s) => PsOnGartic.translate.guess(s)));
    t.eq(got, ['en', 'it', 'es', 'fr', 'de', 'pt', 'ja', 'ru', ''], 'languages');
  },
};
