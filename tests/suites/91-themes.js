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

  'a pasted code: values within the editor\'s sliders, and the sites of its links named before it is added': async (t) => {
    const g = t.page(await open());
    const wild = await g.ps(() => 'PSOG-THEME:' + btoa(JSON.stringify({
      name: 'Wild', base: 'dark', c: { bar: '#101010', panel: '#202020', desk: '#303030', text: '#eeeeee', strong: '#ff0066' },
      bg: { link: 'https://pics.example.com/a.jpg', where: 'all', fit: 'fill', dim: 500, blur: 99, see: 5 },
      fx: { top: { link: 'https://cdn.example.org/b.gif', op: 80, fit: 'cover' }, side: { link: 'https://pics.example.com/c.mp4' } },
    })));
    const plain = await g.ps(() => PsOnGartic.themes.code({ name: 'Plain', base: 'light', c: { bar: '#f0f0f0', panel: '#fafafa', desk: '#e0e0e0', text: '#111111', strong: '#3355ff' } }));
    const read = await g.ps((c) => { const d = PsOnGartic.themes.readCode(c); return { dim: d.bg.dim, blur: d.bg.blur, see: d.bg.see, sites: PsOnGartic.themes.sites(d), own: PsOnGartic.themes.own().length }; }, wild);
    t.eq(read, { dim: 80, blur: 20, see: 40, sites: ['pics.example.com', 'cdn.example.org'], own: 0 }, 'dim, blur, see-through kept within 0-80, 0-20, 40-100; its sites; nothing added just by reading it');

    await g.ps(() => PsOnGartic.themes.create('dark'));
    const own = () => g.ps(() => PsOnGartic.themes.own().map((x) => x.name));
    const paste = async (code) => {
      await g.ps(() => PsOnGartic.settingsWindow.open('look'));
      await g.page.waitForTimeout(300);
      await g.page.fill('.settings-body input[aria-label="Paste a code"]', code);
      await g.page.click('.settings-body button:has-text("Add it")');
      await g.page.waitForTimeout(300);
    };
    await paste(wild);
    const warn = g.page.locator('.window:has-text("This theme loads files from the internet")');
    t.ok(await warn.isVisible(), 'a theme with links: it asks first');
    t.eq(await g.page.locator('.window .local-list li').allInnerTexts(), ['pics.example.com', 'cdn.example.org'], 'naming the sites');
    t.eq(await own(), ['My theme'], 'not added while it asks');
    await g.page.click('.window button:has-text("Cancel")');
    await g.page.waitForTimeout(300);
    t.eq(await own(), ['My theme'], 'Cancel: not added');
    t.ok(await g.page.locator('.window .settings-body').isVisible(), 'back to the settings');
    await paste(wild);
    await g.page.click('.window .btn.main:has-text("Add it")');
    await g.page.waitForTimeout(300);
    t.eq(await own(), ['My theme', 'Wild'], 'Add it: added');
    t.eq(await g.ps(() => { const th = PsOnGartic.themes.byId(PsOnGartic.settings.get('theme')); return [th.name, th.bg.dim, th.bg.blur, th.bg.see]; }), ['Wild', 80, 20, 40], 'in use, its values within limits');
    t.ok(await g.page.locator('.window .settings-body').isVisible(), 'and the settings are back');
    await paste(plain);
    t.eq(await own(), ['My theme', 'Wild', 'Plain'], 'no links: added at once');
    t.eq(await warn.count(), 0, 'without asking');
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
