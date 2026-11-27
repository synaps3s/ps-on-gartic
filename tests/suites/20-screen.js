// The layout: panels, the paper filling the space, folding, resizing, Classic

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
    await g.page.click('button.corner');
    await g.page.waitForTimeout(400);
    const classic = await g.ps(() => ({
      on: document.documentElement.classList.contains('ps-on'),
      tools: getComputedStyle(document.querySelector('.draw .tools')).visibility,
      translate: document.querySelector('.screen').style.translate,
    }));
    t.eq(classic, { on: false, tools: 'visible', translate: '' }, 'plain Gartic');
    t.eq(await g.page.locator('header.bar').isVisible(), false, 'our bar gone');
    t.eq(await g.page.locator('button.corner').innerText(), 'Ps On Gartic', 'button to come back');
    await g.page.click('button.corner');
    await g.page.waitForTimeout(400);
    t.eq(await g.page.locator('header.bar').isVisible(), true, 'back to Ps On Gartic');
  },

  'a line drawn on the bigger paper lands under the pen': async (t) => {
    const g = t.page(await open());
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

  'other screens: nothing of ours': async (t) => {
    const g = t.page(await open());
    await g.ps(() => document.querySelector('.draw').remove());
    await g.page.waitForTimeout(700);
    t.eq(await g.page.locator('header.bar').isVisible(), false, 'no top bar');
    t.eq(await g.page.locator('button.corner').isVisible(), false, 'no corner button');
    t.eq(await g.ps(() => document.documentElement.classList.contains('ps-on')), false, 'Gartic left alone');
  },
};
