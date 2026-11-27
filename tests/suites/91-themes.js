// interface/themes.js and Settings › Look: themes of your own, with a picture behind (never on the paper)

const { open } = require('../lib');

const frameVar = (g, name) => g.ps((n) => { const sr = [...document.querySelectorAll('*')].map((e) => e.shadowRoot).find(Boolean); const f = sr.querySelector('.frame') || sr.firstElementChild; return [...sr.querySelectorAll('*')].map((e) => e.style.getPropertyValue(n)).find(Boolean) || ''; }, name);
const frameHas = (g, cls) => g.ps((c) => { const sr = [...document.querySelectorAll('*')].map((e) => e.shadowRoot).find(Boolean); return !!sr.querySelector('.' + c); }, cls);
// a small picture made here, as a file from the computer
const addPicture = (g, id) => g.ps(async (themeId) => {
  const c = document.createElement('canvas');
  c.width = 200; c.height = 120;
  const x = c.getContext('2d');
  x.fillStyle = '#d5475b'; x.fillRect(0, 0, 200, 120);
  x.fillStyle = '#ffd27a'; x.beginPath(); x.arc(140, 70, 30, 0, 7); x.fill();
  const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
  return PsOnGartic.themes.setFile(themeId, new File([blob], 'sunset.png', { type: 'image/png' }));
}, id);

module.exports = {
  'a theme of your own: made from the one in use, its colours on everything, light or dark': async (t) => {
    const g = t.page(await open());
    const id = await g.ps(() => PsOnGartic.themes.create('dark').id);
    t.eq(await g.ps(() => PsOnGartic.settings.get('theme')), id, 'in use as it is made');
    await g.ps((i) => { const th = PsOnGartic.themes.byId(i); PsOnGartic.themes.save({ ...th, c: { ...th.c, bar: '#24123b', strong: '#ffd27a' } }); }, id);
    await g.page.waitForTimeout(200);
    t.eq(await frameVar(g, '--bar'), '#24123b', 'its bars');
    t.eq(await frameVar(g, '--on-strong'), '#161616', 'dark text on a light main button');
    await g.ps((i) => { const th = PsOnGartic.themes.byId(i); PsOnGartic.themes.save({ ...th, base: 'light', c: { ...th.c, panel: '#fbecf1' } }); }, id);
    await g.page.waitForTimeout(200);
    t.eq(await frameHas(g, 'light'), true, 'a light theme reads as light');
    await g.ps(() => PsOnGartic.themes.flip());
    t.eq(await g.ps(() => PsOnGartic.settings.get('theme')), 'dark', 'the light/dark button goes to the other side');
  },

  'a picture behind the paper, or behind everything; never on the paper': async (t) => {
    const g = t.page(await open());
    const id = await g.ps(() => PsOnGartic.themes.create('dark').id);
    t.eq(await addPicture(g, id), true, 'a picture from the computer, kept');
    await g.page.waitForTimeout(800);
    t.eq(await frameHas(g, 'bg-desk'), true, 'behind the paper');
    t.ok((await frameVar(g, '--theme-image')).startsWith('url("data:image/jpeg'), 'made smaller, darker as asked');
    const onPaper = await g.ps(() => {
      const sr = [...document.querySelectorAll('*')].map((e) => e.shadowRoot).find(Boolean);
      const r = document.querySelector('.draw .core').getBoundingClientRect();
      return sr.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2).filter((e) => getComputedStyle(e).backgroundImage.includes('url(')).length;
    });
    t.eq(onPaper, 0, 'nothing with the picture over the paper');
    await g.ps((i) => { const th = PsOnGartic.themes.byId(i); PsOnGartic.themes.save({ ...th, bg: { ...th.bg, where: 'all', see: 70 } }); }, id);
    await g.page.waitForTimeout(300);
    t.eq(await frameHas(g, 'bg-all'), true, 'behind everything');
    t.ok(/^#[0-9a-f]{6}b3$/i.test(await frameVar(g, '--bar')), 'bars see-through (' + await frameVar(g, '--bar') + ')');
    await g.ps((i) => PsOnGartic.themes.dropPicture(i), id);
    await g.page.waitForTimeout(200);
    t.eq(await frameHas(g, 'bg-all') || await frameHas(g, 'bg-desk'), false, 'removed');
  },

  'shared as a code: colours and a picture from a link; a wrong code is refused': async (t) => {
    const g = t.page(await open());
    const res = await g.ps(() => {
      const th = PsOnGartic.themes.create('light', { name: 'Sakura', c: { bar: '#f4d9e3', panel: '#fbecf1', desk: '#e6b9c9', text: '#3b1f2b', strong: '#b0325f' }, bg: { link: 'https://example.com/sakura.jpg', where: 'desk', fit: 'fill', dim: 10, blur: 2, see: 85 } });
      const code = PsOnGartic.themes.code(th);
      const back = PsOnGartic.themes.fromCode(code);
      return { code: code.slice(0, 11), name: back.name, base: back.base, bar: back.c.bar, link: back.bg.link, other: back.id !== th.id, bad: PsOnGartic.themes.fromCode('hello') };
    });
    t.eq(res, { code: 'PSOG-THEME:', name: 'Sakura', base: 'light', bar: '#f4d9e3', link: 'https://example.com/sakura.jpg', other: true, bad: null }, 'the same theme, as a new one of yours');
  },

  'Settings › Look: the cards, New theme, and the editor of yours': async (t) => {
    const g = t.page(await open());
    await g.ps(() => PsOnGartic.settingsWindow.open('look'));
    await g.page.waitForTimeout(300);
    t.ok((await g.page.locator('.settings-body').innerText()).includes("can't be changed"), 'Ps On Gartic\'s own: not editable');
    await g.page.click('.settings-body .theme-card.new');
    await g.page.waitForTimeout(300);
    t.eq(await g.page.locator('.settings-body .theme-card').count(), 5, 'dark, light, Gartic, yours and New theme');
    const body = await g.page.locator('.settings-body').innerText();
    t.ok(body.includes('Behind the paper') && body.includes('never on the paper') && body.includes('Copy the code'), 'the editor, the rule, sharing');
    t.eq(await g.page.locator('.settings-body .theme-preview').count(), 1, 'the preview');
  },

  'the Gartic theme: Gartic\'s colours and its desk, and back to dark or light with the button': async (t) => {
    const g = t.page(await open());
    await g.ps(() => PsOnGartic.settings.set('theme', 'gartic'));
    await g.page.waitForTimeout(300);
    const r = await g.ps(() => {
      const sr = [...document.querySelectorAll('*')].map((e) => e.shadowRoot).find(Boolean);
      const f = sr.querySelector('.theme-gartic');
      if (!f) return { cls: false };
      const st = getComputedStyle(f);
      return { cls: f.classList.contains('theme-gartic'), strong: st.getPropertyValue('--strong').trim(), desk: !!st.getPropertyValue('--gartic-desk').trim() };
    });
    t.eq(r, { cls: true, strong: '#5cffb6', desk: true }, 'its mint, its desk');
    await g.ps(() => PsOnGartic.themes.flip());
    t.eq(await g.ps(() => PsOnGartic.settings.get('theme')), 'light', 'the light/dark button goes to light');
  },

  'the light/dark button: only between dark and light, a Gartic theme or one of yours stays and the button says why': async (t) => {
    const g = t.page(await open());
    const btn = { click: () => g.ps(() => [...document.querySelectorAll('*')].map((e) => e.shadowRoot).find(Boolean).querySelector('.theme-flip').click()),
      getAttribute: (a) => g.ps((x) => [...document.querySelectorAll('*')].map((e) => e.shadowRoot).find(Boolean).querySelector('.theme-flip').getAttribute(x), a) };
    await btn.click();
    t.eq(await g.ps(() => PsOnGartic.settings.get('theme')), 'light', 'dark to light');
    await g.ps(() => PsOnGartic.settings.set('theme', 'gartic'));
    await g.page.waitForTimeout(200);
    t.eq(await btn.getAttribute('aria-disabled'), 'true', 'off with the Gartic theme');
    t.ok((await btn.getAttribute('title')).includes('Only for the dark and light themes'), 'and says why');
    await btn.click();
    t.eq(await g.ps(() => PsOnGartic.settings.get('theme')), 'gartic', 'the Gartic theme stays');
    const mine = await g.ps(() => PsOnGartic.themes.create('dark').id);
    await g.page.waitForTimeout(200);
    await btn.click();
    t.eq(await g.ps(() => PsOnGartic.settings.get('theme')), mine, 'one of yours stays too');
  },
};
