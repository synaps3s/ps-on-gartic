// Layout: panels, paper fit, folding, resizing, Classic

const { open } = require('../lib');

const paper = (g) => g.ps(() => { const r = document.querySelector('.draw .core').getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width }; });
const box = (g, sel) => g.page.locator(sel).first().boundingBox();

module.exports = {
  'Gartic\'s own panels hide, ours show, the paper sits between them': async (t) => {
    const g = t.page(await open());
    const hidden = await g.ps(() => ['.draw .colors', '.draw .tools', '.draw .bottom'].map((s) => getComputedStyle(document.querySelector(s)).visibility));
    t.eq(hidden, ['hidden', 'hidden', 'hidden'], 'Gartic panels hidden');
    const tools = await box(g, 'nav.tools'), side = await box(g, 'aside.side'), bar = await box(g, 'header.bar');
    const p = await paper(g);
    t.ok(p.l >= tools.x + tools.width && p.r <= side.x, 'paper between the panels');
    t.ok(p.t >= bar.y + bar.height, 'paper under the top bar');
    const middle = (tools.x + tools.width + side.x) / 2;
    t.ok(Math.abs((p.l + p.r) / 2 - middle) < 4, 'paper centred (' + Math.round((p.l + p.r) / 2) + ' vs ' + Math.round(middle) + ')');
    t.ok(p.w > 1000, 'paper much bigger than Gartic makes it (' + Math.round(p.w) + ')');
  },

  'only the white paper shows: Gartic\'s notebook around it is covered': async (t) => {
    const g = t.page(await open());
    const p = await paper(g);
    const at = (x, y) => g.ps(([x, y]) => { const e = document.elementFromPoint(x, y); return e.tagName === 'PS-ON-GARTIC' ? 'ours' : 'gartic'; }, [x, y]);
    t.eq(await at((p.l + p.r) / 2, p.t - 6), 'ours', 'above the paper (Gartic\'s header)');
    t.eq(await at((p.l + p.r) / 2, p.b + 6), 'ours', 'below the paper');
    t.eq(await at(p.l - 6, (p.t + p.b) / 2), 'ours', 'left of the paper');
    t.eq(await at(p.r + 6, (p.t + p.b) / 2), 'ours', 'right of the paper');
    t.eq(await at((p.l + p.r) / 2, (p.t + p.b) / 2), 'gartic', 'the paper itself is Gartic\'s, to draw on');
  },

  'folding the panels makes the paper bigger, and they come back': async (t) => {
    const g = t.page(await open({ width: 1280, height: 1000 }));
    const before = await paper(g);
    await g.page.click('aside.side h2 .btn');
    await g.page.click('nav.tools .fold');
    await g.page.waitForTimeout(400);
    const after = await paper(g);
    t.ok(after.w > before.w + 50, 'paper grew (' + Math.round(before.w) + ' -> ' + Math.round(after.w) + ')');
    t.eq(await g.page.locator('aside.side').isVisible(), false, 'colour panel folded');
    t.eq(await g.page.locator('button.tab').count(), 2, 'two tabs to bring them back');
    await g.page.locator('button.tab.at-right').click();
    await g.page.locator('button.tab.at-left').click();
    await g.page.waitForTimeout(400);
    t.eq(await g.page.locator('aside.side').isVisible(), true, 'colour panel back');
    const back = await paper(g);
    t.ok(Math.abs(back.w - before.w) < 2, 'paper back to its size (' + Math.round(before.w) + ' -> ' + Math.round(back.w) + ')');
  },

  'dragging the edge makes the colour panel wider': async (t) => {
    const g = t.page(await open());
    const h = await box(g, 'button.handle');
    const before = (await box(g, 'aside.side')).width;
    await g.page.mouse.move(h.x + 4, h.y + 300);
    await g.page.mouse.down();
    await g.page.mouse.move(h.x - 116, h.y + 300, { steps: 6 });
    await g.page.mouse.up();
    await g.page.waitForTimeout(400);
    const after = (await box(g, 'aside.side')).width;
    t.ok(Math.abs(after - before - 120) < 4, 'wider by 120 (' + before + ' -> ' + after + ')');
    t.eq(await g.ps(() => PsOnGartic.settings.get('panelsWidth')), Math.round(after), 'remembered');
  },

  'left-handed: colours left, tools right': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ layout: 'left' }) } }));
    const tools = await box(g, 'nav.tools'), side = await box(g, 'aside.side');
    t.ok(side.x < 5 && tools.x > 1400, 'swapped sides');
    const p = await paper(g);
    t.ok(p.l >= side.x + side.width && p.r <= tools.x, 'paper still between them');
  },

  'Classic: Gartic as it comes, and back': async (t) => {
    const g = t.page(await open());
    t.eq(await g.page.locator('button.corner').isVisible(), false, 'no corner button over our screen');
    await g.page.click('.paperbar button:has-text("Classic")');
    await g.page.waitForTimeout(400);
    const classic = await g.ps(() => ({
      on: document.documentElement.classList.contains('ps-on'),
      tools: getComputedStyle(document.querySelector('.draw .tools')).visibility,
      translate: document.querySelector('.screen').style.translate,
    }));
    t.eq(classic, { on: false, tools: 'visible', translate: '' }, 'plain Gartic');
    t.eq(await g.page.locator('header.bar').isVisible(), false, 'our bar gone');
    t.eq(await g.page.locator('button.corner').innerText(), 'Ps On Gartic', 'button to come back');
    const where = await g.ps(() => {
      const box = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
      return { corner: box(document.querySelector('ps-on-gartic').shadowRoot.querySelector('.corner')), paper: box(document.querySelector('.draw .core')), tools: box(document.querySelector('.draw .tools > div')) };
    });
    const apart = (a, b) => a.r <= b.l || b.r <= a.l || a.b <= b.t || b.b <= a.t;
    t.ok(apart(where.corner, where.paper), 'not on the paper: ' + JSON.stringify(where));
    t.ok(where.corner.t > where.tools.b && Math.abs(where.corner.l - where.tools.l) < 1, 'under Gartic\'s tools');
    await g.page.click('button.corner');
    await g.page.waitForTimeout(400);
    t.eq(await g.page.locator('header.bar').isVisible(), true, 'back to Ps On Gartic');
  },

  'Classic: the Settings button covers nothing of Gartic\'s, short windows too': async (t) => {
    const where = async (width, height) => {
      const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ mode: 'classic' }) }, width, height }));
      await g.page.waitForTimeout(1200);
      return g.ps(() => {
        const box = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); };
        const sr = document.querySelector('ps-on-gartic').shadowRoot;
        const gear = box(sr.querySelector('.gear-dock')), corner = box(sr.querySelector('.corner'));
        const hit = (a, z) => a[0] < z[2] && z[0] < a[2] && a[1] < z[3] && z[1] < a[3];
        const covered = [...document.querySelectorAll('.draw button, .draw .time, .draw .core, .draw .bottom, .draw .tools > div')]
          .filter((e) => e.getBoundingClientRect().width && hit(gear, box(e))).map((e) => e.className.replace(/jsx-\w+ ?/g, '').trim());
        return { gear, corner, covered, inside: gear[0] >= 0 && gear[1] >= 0 && gear[2] <= innerWidth && gear[3] <= innerHeight };
      });
    };
    const tall = await where(1600, 900);
    t.ok(tall.gear[0] === tall.corner[0] && tall.gear[1] > tall.corner[3], 'a tall window: under our way back ' + JSON.stringify(tall));
    for (const [w, h] of [[1600, 460], [1600, 420], [1200, 420], [1600, 380]]) {
      const r = await where(w, h);
      t.ok(!r.covered.length && r.inside, w + 'x' + h + ': covers nothing, in the window ' + JSON.stringify(r));
    }
  },

  'a line drawn on the bigger paper lands under the pen': async (t) => {
    // pen extras off, so the line is Gartic's own
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ ends: 'off', smoothing: 'off', perfectShapes: false }) } }));
    const c = await g.ps(() => { const r = document.querySelector('.drawingContainer canvas').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
    const x0 = c.x + c.w * 0.25, y0 = c.y + c.h * 0.5;
    await g.page.mouse.move(x0, y0);
    await g.page.mouse.down();
    await g.page.mouse.move(x0 + 200, y0 + 40, { steps: 8 });
    await g.page.mouse.up();
    await g.page.waitForTimeout(300);
    const sent = await g.ps(() => __sent.map(([, d]) => d).filter((d) => d.startsWith('42[2,7,')).map((d) => JSON.parse(d.slice(2))[2].v));
    t.eq(sent.length, 1, 'one line sent');
    const [, , , px, py] = sent[0];
    t.ok(Math.abs(px - 1516 * 0.25) < 3 && Math.abs(py - 848 * 0.5) < 3, 'starts where the pen went down (' + px + ', ' + py + ')');
  },

  'the start of a turn: Gartic\'s countdown and lobby leaving stay out of our frame, the paper is covered till it\'s in place': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ mode: 'classic' }) } }));
    // as Gartic's screens change: draw coming in, lobby and countdown going out (fade, 800 ms)
    await g.ps(() => {
      document.querySelector('.draw').parentNode.className = 'fade-enter fade-enter-active';
      const lobby = document.createElement('div');
      lobby.className = 'fade-exit fade-exit-active';
      lobby.innerHTML = '<div class="lobby">players</div>';
      document.querySelector('.screen').append(lobby);
      const countdown = document.createElement('div');
      countdown.className = 'popup-wrapper fade-exit fade-exit-active';
      countdown.innerHTML = '<span class="lottie">3 2 1</span>';
      document.getElementById('__next').append(countdown);
    });
    // the mock can put the paper in place within a frame: what counts is that the cover came up
    const covered = await g.ps(() => new Promise((ok) => {
      const cover = [...document.querySelectorAll('*')].map((e) => e.shadowRoot).find(Boolean).querySelector('.paper-cover');
      let seen = false;
      const watch = new MutationObserver(() => { if (!cover.classList.contains('hidden')) seen = true; });
      watch.observe(cover, { attributes: true, attributeFilter: ['class'] });
      PsOnGartic.settings.set('mode', 'ps');
      requestAnimationFrame(() => { watch.disconnect(); ok(seen || !cover.classList.contains('hidden')); });
    }));
    t.ok(covered, 'the paper is covered while it moves into place');
    const look = await g.ps(() => ({
      draw: getComputedStyle(document.querySelector('.draw').parentNode).opacity,
      lobby: getComputedStyle(document.querySelector('.lobby').parentNode).visibility,
      countdown: getComputedStyle(document.querySelector('.lottie').parentNode).visibility,
    }));
    t.eq(look, { draw: '1', lobby: 'hidden', countdown: 'hidden' }, 'the draw screen still, the rest out of sight');
    await g.page.waitForTimeout(800);
    const shown = await g.ps(() => [...document.querySelectorAll('*')].map((e) => e.shadowRoot).find(Boolean).querySelector('.paper-cover').classList.contains('hidden'));
    t.ok(shown, 'then the paper itself');
  },

  'other screens: nothing of ours': async (t) => {
    const g = t.page(await open());
    await g.ps(() => document.querySelector('.draw').remove());
    await g.page.waitForTimeout(700);
    t.eq(await g.page.locator('header.bar').isVisible(), false, 'no top bar');
    t.eq(await g.page.locator('button.corner').isVisible(), false, 'no corner button');
    t.eq(await g.ps(() => document.documentElement.classList.contains('ps-on')), false, 'Gartic left alone');
  },
};

// Masterpiece and games with no time limit: Gartic has no countdown, the top bar counts up
module.exports['no time limit: the top bar shows how long the round has been going'] = async (t) => {
  const { open } = require('../lib');
  const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ language: 'en' }) } }));
  await g.ps(() => {
    let clock = document.querySelector('.draw .time');
    if (!clock) { clock = document.createElement('div'); clock.className = 'time'; document.querySelector('.draw').append(clock); }
    clock.__reactFiber$test = { memoizedProps: { className: 'time' }, return: { memoizedProps: { timeStarted: false, value: 0, elapsedTime: 0, elapsedBase: performance.now() - (62 * 60 + 5) * 1000 }, return: null } };
  });
  await g.page.waitForTimeout(800);
  const text = await g.page.locator('header.bar .clock').innerText();
  t.ok(/gone by/.test(text) && /1:02:0[5-9]/.test(text), 'an hour and two minutes gone: ' + JSON.stringify(text));
};

// Between two turns Gartic brings the new page in while the old one fades out (800 ms), and for a
// moment the game has moved on before the page has. Each of those clocks has the new turn's start
// with its own page's time: the clock read is the page on show's, as it is
module.exports['between turns the clock is the page on show\'s: not the old one on its way out, nor the old page with the new turn'] = async (t) => {
  const fs = require('fs');
  const path = require('path');
  const { getBrowser, ROOT } = require('../lib');
  const ctx = await (await getBrowser()).newContext({ viewport: { width: 1600, height: 900 } });
  // at Gartic's own addresses, as its pages are: the screen is in the path
  await ctx.route(/^https:\/\/garticphone\.com\//, (r) => {
    const p = new URL(r.request().url()).pathname;
    const f = p === '/draw' ? path.join(ROOT, 'tests/mock/page.html') : p === '/fake-gartic.js' ? path.join(ROOT, 'tests/mock/fake-gartic.js') : path.join(ROOT, decodeURIComponent(p));
    if (f.startsWith(ROOT) && fs.existsSync(f)) r.fulfill({ path: f }); else r.fulfill({ status: 404, body: '' });
  });
  try {
    const page = await ctx.newPage();
    await page.addInitScript(() => localStorage.setItem('ps-on-gartic:settings', JSON.stringify({ look: 'studio', language: 'en' })));
    await page.goto('https://garticphone.com/draw');
    await page.waitForTimeout(700);
    const left = () => page.evaluate(() => { const x = PsOnGartic.gartic.time(); return x && Math.round(x.total / 1000); });
    // what Gartic's clock gets: from the game the screen and when it began, from its page the time
    const clock = (sel, value, screen) => page.evaluate(([sel, value, screen]) => {
      document.querySelector(sel).__reactFiber$test = { memoizedProps: { className: 'time' }, return: { memoizedProps: { timeStarted: true, value, elapsedTime: performance.now(), elapsedBase: performance.now(), speed: 2, screen, turnNum: 1, turnMax: 4, reduced: false }, return: null } };
    }, [sel, value, screen]);
    await clock('.draw .time', 150000, 5);
    t.eq(await left(), 150, 'the drawing: its 2:30');
    await clock('.draw .time', 150000, 11);
    t.eq(await left(), null, 'the drawing is over, the check (11) not on show yet: no time, rather than 2:30 again');
    await page.evaluate(() => {
      history.replaceState(null, '', '/mod');
      document.querySelector('.draw').parentElement.classList.add('fade-exit', 'fade-exit-active');
      const m = document.createElement('div');
      m.className = 'mod';
      m.innerHTML = '<div class="time"></div>';
      document.querySelector('#content').append(m);
    });
    await clock('.mod .time', 18000, 11);
    t.eq(await left(), 18, 'the check comes in: its 18 s, not the drawing\'s 2:30 fading out');
    // the next drawing: the game is on it (5), its page not in yet, the check's still there
    await page.evaluate(() => {
      history.replaceState(null, '', '/draw');
      document.querySelector('.draw').parentElement.classList.remove('fade-exit', 'fade-exit-active');
      document.querySelector('.draw').classList.replace('draw', 'gone');
    });
    await clock('.mod .time', 18000, 5);
    t.eq(await left(), null, 'the drawing not in yet: no time, rather than the check\'s 18 s');
  } finally { await ctx.close(); }
};

// A resize of the window reaches everyone, other extensions too (they place their pieces with it);
// Gartic's own scale, which the resize resets, is ours again before the next paint
module.exports['a resize of the window: other extensions hear it, and the paper never shows at Gartic\'s own size'] = async (t) => {
  const { open } = require('../lib');
  const g = t.page(await open({ before: () => {
    // as another extension's script, after ours: what it hears, and the paper as it will be painted
    // (its animation frame comes after ours)
    window.addEventListener('DOMContentLoaded', () => {
      window.__heard = [0, 0];
      window.__widths = [];
      const look = () => __widths.push(document.querySelector('.draw .core').getBoundingClientRect().width);
      window.addEventListener('resize', (e) => { if (!e.isTrusted) return; __heard[0]++; requestAnimationFrame(() => { look(); requestAnimationFrame(look); }); });
      window.addEventListener('resize', (e) => { if (e.isTrusted) __heard[1]++; }, true);
    });
  } }));
  await g.page.setViewportSize({ width: 1500, height: 850 });
  await g.page.waitForTimeout(400);
  await g.page.setViewportSize({ width: 1400, height: 820 });
  await g.page.waitForTimeout(400);
  const r = await g.ps(() => {
    const core = document.querySelector('.draw .core');
    // Gartic's own: min((innerWidth - 180) / 1150, innerHeight / 766), on its unscaled paper
    const own = (w, h) => core.offsetWidth * Math.min((w - 180) / 1150, h / 766);
    return { heard: __heard, widths: __widths.map(Math.round), gartics: [own(1500, 850), own(1400, 820)].map(Math.round), now: core.getBoundingClientRect().width, target: PsOnGartic.fit.target().width };
  });
  t.ok(r.heard[0] >= 2 && r.heard[1] >= 2, 'the other extension heard both resizes: ' + r.heard);
  t.ok(r.widths.length >= 4 && !r.widths.some((w) => r.gartics.includes(w)), 'no frame painted at Gartic\'s own size (' + r.widths + '; Gartic\'s ' + r.gartics + ')');
  t.ok(Math.abs(r.now - r.target) < 3, 'ours at the end (' + Math.round(r.now) + ')');
};

// pages/draw stacks a background (some games) and the frame before (Animation) under the drawing's
// canvas, and the line being drawn over it: the paper is the drawing's own canvas
module.exports['the paper is the drawing\'s own canvas, with a background and the frame before under it'] = async (t) => {
  const { open } = require('../lib');
  const g = t.page(await open());
  const r = await g.ps(() => {
    const box = document.querySelector('.draw .drawingContainer');
    const mine = box.querySelector('canvas');
    const alone = PsOnGartic.gartic.canvas() === mine;
    const fiber = (props) => ({ memoizedProps: {}, return: { memoizedProps: props, return: null } });
    const under = (props) => { const c = document.createElement('canvas'); c.__reactFiber$t = fiber(props); return c; };
    mine.__reactFiber$t = fiber({ data: [], hidden: false, eraserAlpha: true, cache: true });
    box.prepend(under({ data: [], background: true }), under({ data: [], opacity: 0.25, eraserAlpha: true }));
    mine.after(under({ data: [], notes: true }));
    return { alone, stacked: PsOnGartic.gartic.canvas() === mine };
  });
  t.ok(r.alone, 'the only canvas');
  t.ok(r.stacked, 'the drawing\'s canvas, not the background or the frame before');
};
