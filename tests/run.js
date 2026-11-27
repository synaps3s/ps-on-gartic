// Runs every test in tests/suites/, in a hidden Chrome, on the fake Gartic.
//   npm test             everything
//   npm test -- colour   only tests whose name has "colour" in it

const fs = require('fs');
const path = require('path');
const { writePage, closeBrowser } = require('./lib');

const filter = (process.argv[2] || '').toLowerCase();

(async () => {
  writePage();
  const dir = path.join(__dirname, 'suites');
  let passed = 0, failed = 0;
  const t0 = Date.now();
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.js')).sort()) {
    const suite = require(path.join(dir, file));
    for (const [name, fn] of Object.entries(suite)) {
      const full = file.replace(/\.js$/, '') + ' / ' + name;
      if (filter && !full.toLowerCase().includes(filter)) continue;
      const problems = [];
      const pages = [];
      const t = {
        ok: (cond, what) => { if (!cond) problems.push(what); },
        eq: (got, want, what) => { if (JSON.stringify(got) !== JSON.stringify(want)) problems.push(what + ': got ' + JSON.stringify(got) + ', expected ' + JSON.stringify(want)); },
        page: (p) => { pages.push(p); return p; },
      };
      const start = Date.now();
      try { await fn(t); } catch (e) { problems.push('crashed: ' + (e.stack || e).toString().split('\n').slice(0, 3).join(' | ')); }
      for (const p of pages) {
        if (p.errors.length) problems.push('page errors: ' + p.errors.join(' | '));
        await p.close().catch(() => {});
      }
      const secs = ((Date.now() - start) / 1000).toFixed(1);
      if (problems.length) { failed++; console.log('FAIL ' + full + ' (' + secs + 's)'); for (const p of problems) console.log('     - ' + p); }
      else { passed++; console.log('ok   ' + full + ' (' + secs + 's)'); }
    }
  }
  await closeBrowser();
  console.log('\n' + passed + ' passed, ' + failed + ' failed in ' + Math.round((Date.now() - t0) / 1000) + 's');
  process.exit(failed ? 1 : 0);
})();
