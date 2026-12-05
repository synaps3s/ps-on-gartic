// The Gartic look with a theme of yours on Gartic's own screens (interface/gartic-paint.js): its
// stylesheets written again in the theme's colours, the texture kept, the theme's logo in place of Gartic's

const { open } = require('../lib');

const DARK = { bar: '#123456', panel: '#1f4d3a', desk: '#2b2b80', text: '#f4f0e0', strong: '#ffb000' };
const LIGHT = { bar: '#dfe7ef', panel: '#f2f2f2', desk: '#c8d8e8', text: '#1d1d1d', strong: '#3366ff' };
const settings = (look, theme) => ({ storage: { 'ps-on-gartic:settings': JSON.stringify({ look, theme: theme ? 'tP' : 'gartic', customThemes: theme ? [{ id: 'tP', name: 'P', base: theme === LIGHT ? 'light' : 'dark', c: theme, bg: null }] : [] }) } });

// a page of Gartic's: its styled-jsx tag (lobby and _app rules, build 7ZN9U) and the parts they dress
const lobby = () => {
  const st = document.createElement('style');
  st.id = '__jsx-lobbytest';
  st.textContent = [
    'body{background:linear-gradient(200deg,rgba(92,9,190,1)0%,rgba(207,48,93,1)100%)}',
    '#__next{background-image:url(/images/textura.png);background-size:cover}',
    '.title-page.jsx-1{color:#5CFFB6;text-shadow:#201255 2px 1.5px 0px}',
    '.box.jsx-1{background-color:rgba(37,28,92,.4);border:2px solid #6f6ad5;color:#e7dfff}',
    'button.jsx-1{background:linear-gradient(180deg,#FBF6FF 0%,#E7D0FF 94.29%);box-shadow:0 4px 0 #A890E8}',
    'button.jsx-1>strong.jsx-1{color:#301a6b}',
    '.icon.jsx-1{fill:#fff}',
    '.ok.jsx-1{background-color:#37c491}',
    '.user.jsx-1{background:linear-gradient(180deg,rgba(200,183,250,1) 0%,rgba(225,215,255,1) 100%)}',
    '.user.jsx-1>span.jsx-1{color:#012342}',
    '.user.jsx-1.empty.jsx-1{background:rgba(76,46,171,.7);border:2px solid #634AC9}',
    'figure.jsx-2{width:160px;height:92px;background-image:url(/images/phone.svg);background-size:contain}',
  ].join('');
  document.head.append(st);
  const div = document.createElement('div');
  div.id = 'lobbytest';
  div.innerHTML = '<h1 class="jsx-1 title-page">Lobby</h1><div class="jsx-1 box">players</div><button class="jsx-1"><strong class="jsx-1">START</strong></button>'
    + '<svg class="jsx-1 icon"></svg><i class="jsx-1 ok"></i><figure class="jsx-2 logo-garticphone"></figure><div class="jsx-1 user"><span class="jsx-1">NAME</span></div><div class="jsx-1 user empty"></div>';
  document.getElementById('__next').append(div);
  // Gartic sets each screen's own gradient on body
  document.body.style.backgroundImage = 'linear-gradient(215deg, rgba(116,84,249,1) 0%, rgba(115,17,176,1) 85%)';
};
const look = (g) => g.ps(() => {
  const cs = (q, pseudo) => getComputedStyle(document.querySelector(q), pseudo);
  return {
    title: cs('.title-page').color, outline: cs('.title-page').textShadow,
    box: cs('.box').backgroundColor, boxText: cs('.box').color, boxEdge: cs('.box').borderTopColor,
    button: cs('button.jsx-1').backgroundImage, buttonEdge: cs('button.jsx-1').boxShadow, word: cs('button.jsx-1 > strong').color,
    icon: cs('.icon').fill, ok: cs('.ok').backgroundColor, card: cs('.user').backgroundImage, cardText: cs('.user > span').color,
    empty: [cs('.user.empty').backgroundImage, cs('.user.empty').backgroundColor],
    body: cs('body').backgroundImage, texture: cs('#__next').backgroundImage, logo: cs('figure.logo-garticphone').backgroundImage,
    tag: !!document.getElementById('ps-gartic-paint'),
  };
});
const rgb = (h) => 'rgb(' + [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(', ') + ')';
// lightness of every rgb() in a computed value, 0..1
const lights = (v) => [...v.matchAll(/rgba?\((\d+), (\d+), (\d+)/g)].map((m) => (Math.max(+m[1], +m[2], +m[3]) + Math.min(+m[1], +m[2], +m[3])) / 510);

module.exports = {
  'a theme of yours colours Gartic\'s own screens: titles, boxes, buttons, words; the texture stays': async (t) => {
    const g = t.page(await open(settings('gartic', DARK)));
    await g.ps((f) => new Function('return (' + f + ')()')(), lobby.toString());
    await g.page.waitForTimeout(300);
    const v = await look(g);
    t.ok(v.tag, 'the sheet is there');
    t.eq(v.title, rgb(DARK.strong), 'Gartic\'s mint titles take the strong colour');
    t.eq(v.boxText, rgb(DARK.text), 'its light inks the text');
    t.eq(v.icon, rgb(DARK.text), 'white icons the text');
    t.ok(!/37, 28, 92/.test(v.box) && /, 0\.4\)$/.test(v.box), 'its boxes the panel\'s shade, still see-through: ' + v.box);
    t.ok(!/251, 246, 255|231, 208, 255/.test(v.button) && v.button.includes(rgb(DARK.strong)), 'the lavender buttons the strong colour: ' + v.button);
    t.eq(v.word, await g.ps(() => PsOnGartic.themes.resolve('tP').vars['on-strong']).then(rgb), 'their words the colour that reads on it');
    t.eq(v.ok, 'rgb(55, 196, 145)', 'green still says right');
    t.ok(lights(v.card).every((l) => l > 0.7) && v.cardText === rgb(DARK.panel), 'the light cards stay light, the panel on them: ' + v.card + ' / ' + v.cardText);
    t.ok(v.empty[0] === 'none' && lights(v.empty[1])[0] < 0.5, 'an empty seat stays a dark see-through slot, not a card: ' + v.empty.join(' / '));
    t.ok(v.body.includes(rgb(DARK.desk)) && !/116, 84, 249/.test(v.body), 'the page\'s gradient is the desk, over Gartic\'s own for the screen: ' + v.body);
    t.ok(/textura\.png/.test(v.texture), 'Gartic\'s texture over it');
  },

  'a light theme: dark text where Gartic\'s is white, light cards with the text on them, a thin light outline on the titles': async (t) => {
    const g = t.page(await open(settings('gartic', LIGHT)));
    await g.ps((f) => new Function('return (' + f + ')()')(), lobby.toString());
    await g.page.waitForTimeout(300);
    const v = await look(g);
    t.eq(v.boxText, rgb(LIGHT.text), 'the inks are the dark text');
    t.eq(v.icon, rgb(LIGHT.text), 'the icons too');
    t.ok(lights(v.card).every((l) => l > 0.7), 'the cards stay light: ' + v.card);
    t.eq(v.cardText, rgb(LIGHT.text), 'with the dark text on them');
    t.ok(lights(v.outline).every((l) => l > 0.8) && /1px 0\.75px/.test(v.outline), 'the title\'s outline light and half as thick: ' + v.outline);
  },

  'Gartic\'s own colours with its themes, and in the Studio look: nothing written again': async (t) => {
    for (const [lk, th, what] of [['gartic', null, 'the Gartic theme'], ['studio', DARK, 'the Studio look']]) {
      const g = t.page(await open(settings(lk, th)));
      await g.ps((f) => new Function('return (' + f + ')()')(), lobby.toString());
      await g.page.waitForTimeout(300);
      const v = await look(g);
      t.ok(!v.tag && v.title === 'rgb(92, 255, 182)', what + ': Gartic\'s mint, no sheet');
    }
  },

  'rules Gartic adds later, and a change of theme: written again at once': async (t) => {
    const g = t.page(await open(settings('gartic', DARK)));
    await g.ps((f) => new Function('return (' + f + ')()')(), lobby.toString());
    await g.page.waitForTimeout(300);
    // styled-jsx adds a screen's rules to its tag with insertRule; on the live site its tags are <style data-styled-jsx>
    await g.ps(() => {
      document.getElementById('__jsx-lobbytest').sheet.insertRule('.later.jsx-3{color:#5CFFB6}', 0);
      const st = document.createElement('style'); st.setAttribute('data-styled-jsx', ''); document.head.append(st);
      st.sheet.insertRule('.live.jsx-4{color:#e7dfff}', 0);
      for (const c of ['later jsx-3', 'live jsx-4']) { const d = document.createElement('p'); d.className = c; document.body.append(d); }
    });
    await g.page.waitForTimeout(1200);
    t.eq(await g.ps(() => getComputedStyle(document.querySelector('.later')).color), rgb(DARK.strong), 'a rule added afterwards');
    t.eq(await g.ps(() => getComputedStyle(document.querySelector('.live')).color), rgb(DARK.text), 'and one in a tag of the live site\'s');
    await g.ps((c) => { const th = PsOnGartic.themes.byId('tP'); PsOnGartic.themes.save({ ...th, c: { ...th.c, strong: c } }); }, '#00c0ff');
    await g.page.waitForTimeout(300);
    t.eq((await look(g)).title, rgb('#00c0ff'), 'the new strong colour');
    await g.ps(() => PsOnGartic.settings.set('theme', 'gartic'));
    await g.page.waitForTimeout(300);
    t.eq((await look(g)).title, 'rgb(92, 255, 182)', 'back to Gartic\'s theme: its mint again');
  },

  'a theme\'s logo in place of Gartic\'s: from a file, kept in this browser, or a link in its code': async (t) => {
    const g = t.page(await open(settings('gartic', DARK)));
    await g.ps((f) => new Function('return (' + f + ')()')(), lobby.toString());
    const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==';
    await g.ps(async (data) => {
      const blob = await fetch('data:image/png;base64,' + data).then((r) => r.blob());
      return PsOnGartic.themes.setLogoFile('tP', new File([blob], 'logo.png', { type: 'image/png' }));
    }, png);
    await g.page.waitForTimeout(600);
    t.ok(/^url\("blob:/.test((await look(g)).logo), 'a file: Gartic\'s logo is yours');
    t.eq(await g.ps(() => PsOnGartic.themes.localFiles(PsOnGartic.themes.byId('tP'))), ['logo'], 'and it stays on this computer');
    await g.ps(() => PsOnGartic.themes.setLogoLink('tP', 'https://example.com/me.png'));
    await g.page.waitForTimeout(400);
    t.ok((await look(g)).logo.includes('https://example.com/me.png'), 'a link');
    const code = await g.ps(() => PsOnGartic.themes.code(PsOnGartic.themes.byId('tP')));
    t.eq(await g.ps((c) => { const d = PsOnGartic.themes.readCode(c); return d.logo && d.logo.link; }, code), 'https://example.com/me.png', 'the link travels in the code');
    t.ok(await g.ps((c) => PsOnGartic.themes.sites(PsOnGartic.themes.readCode(c)).includes('example.com'), code), 'its site is named before a pasted code is added');
    await g.ps(() => PsOnGartic.themes.dropLogo('tP'));
    await g.page.waitForTimeout(400);
    t.ok(/phone\.svg/.test((await look(g)).logo), 'removed: Gartic\'s again');
  },

  'the moderator\'s page (CSS modules, build EMfMudoFpUSPEDWgf41P0): the theme\'s logo, the badge\'s word white on its purple picture, the players\' icon seen on light cards': async (t) => {
    const modPage = () => {
      const st = document.createElement('style');
      st.setAttribute('data-n-href', '/_next/static/css/modtest.css');
      st.textContent = 'p{color:#FFF}.Header_logo__h1sXA{background-image:url(/images/phone.svg);background-size:contain}'
        + '.Header_moderationMode__JO_LB{background-image:url(/images/moderationMode.svg)}.Rate_option__MfFJr{background-color:#8F68E8;border:2px solid #23036c}'
        + '.Rate_option__MfFJr section:after{content:"";display:flex;width:18px;height:18px;background-image:url(/images/icoUser.svg)}';
      document.head.append(st);
      const d = document.createElement('div');
      d.innerHTML = '<div class="moderationMode Header_moderationMode__JO_LB"><p>MODERATION</p></div><a class="Header_logo__h1sXA"></a>'
        + '<div class="optionRate Rate_option__MfFJr"><section><p>Ada</p></section></div>';
      document.getElementById('__next').append(d);
    };
    const seen = (g) => g.ps(() => ({
      logo: getComputedStyle(document.querySelector('.Header_logo__h1sXA')).backgroundImage,
      badge: getComputedStyle(document.querySelector('.moderationMode p')).color,
      card: getComputedStyle(document.querySelector('.optionRate')).backgroundColor,
      icon: getComputedStyle(document.querySelector('.optionRate section'), '::after').filter,
    }));
    for (const [c, light] of [[LIGHT, true], [DARK, false]]) {
      const g = t.page(await open(settings('gartic', c)));
      await g.ps(() => PsOnGartic.themes.setLogoLink('tP', 'https://example.com/me.png'));
      await g.ps((f) => new Function('return (' + f + ')()')(), modPage.toString());
      await g.page.waitForTimeout(500);
      const v = await seen(g);
      const w = light ? 'light' : 'dark';
      t.ok(v.logo.includes('https://example.com/me.png'), w + ': the theme\'s logo in place of Gartic\'s: ' + v.logo);
      t.eq(v.badge, 'rgb(255, 255, 255)', w + ': the badge\'s word stays white on its purple picture');
      t.ok(light ? lights(v.card)[0] > 0.7 && v.icon !== 'none' : v.icon === 'none', w + ': the players\' white icon ' + (light ? 'darkened on the light card' : 'as it is') + ': ' + v.card + ' / ' + v.icon);
      await g.close();
    }
  },

  'Settings › Look: the logo next to the picture, open in the Gartic look': async (t) => {
    const g = t.page(await open(settings('gartic', DARK)));
    await g.ps(() => PsOnGartic.settingsWindow.open('look'));
    await g.page.waitForTimeout(300);
    const row = g.page.locator('.window .row:has-text("Logo")').first();
    t.ok(await row.isVisible(), 'a Logo row');
    t.eq(await row.evaluate((r) => !!r.closest('.gk-locked')), false, 'not locked in the Gartic look');
  },

  'Settings › Look: Gartic\'s lobby in small, in the theme\'s colours as its screens get them, the logo in it; not in Studio': async (t) => {
    const mini = (g) => g.ps(() => {
      const sr = document.querySelector('ps-on-gartic').shadowRoot;
      const svg = sr.querySelector('.window .gk-lobby svg');
      if (!svg) return null;
      const part = (k) => svg.querySelector('[data-part="' + k + '"]');
      const fill = (k) => getComputedStyle(part(k)).fill;
      // a gradient's stops, top first
      const stops = (k) => [...svg.querySelector(part(k).getAttribute('fill').replace(/^url\(|\)$/g, '')).children].map((s) => getComputedStyle(s).stopColor);
      return {
        title: fill('title'), ring: part('title').previousElementSibling.getAttribute('stroke-width'), name: fill('name'), ink: fill('ink'),
        picked: getComputedStyle(part('ring')).stroke, card: stops('user'), page: stops('page'), button: stops('start'),
        logo: part('logo').getAttribute('href'), wide: svg.getBoundingClientRect().width, tall: svg.getBoundingClientRect().height,
        real: PsOnGartic.garticPaint.paint('#C8B7FA', 'background-image', '.user'), mine: PsOnGartic.garticPaint.paintWith(PsOnGartic.themes.byId('tP'), '#C8B7FA', 'background-image', '.user'),
      };
    });
    const g = t.page(await open(settings('gartic', DARK)));
    await g.ps(() => PsOnGartic.settingsWindow.open('look'));
    await g.page.waitForTimeout(300);
    let v = await mini(g);
    t.ok(v, 'there in the Gartic look');
    t.eq(v.title, rgb(DARK.strong), 'the mint titles: the strong colour');
    t.eq(v.ring, '4', 'with Gartic\'s thick ring');
    t.eq(v.name, rgb(DARK.panel), 'the names on the light cards: the panel');
    t.eq(v.ink, rgb(DARK.panel), 'the games\' names too');
    t.eq(v.picked, rgb(DARK.strong), 'the picked game ringed in the strong colour');
    t.eq(v.page[1], rgb(DARK.desk), 'the page: the desk');
    t.eq(v.mine, v.real, 'each colour as Gartic\'s own screens get it');
    t.ok(v.card.every((c) => lights(c)[0] > 0.75), 'the cards light: ' + v.card.join(' '));
    t.ok(/phone\.svg$/.test(v.logo), 'no logo of yours: Gartic\'s');
    t.ok(v.wide > 100 && Math.abs(v.wide / v.tall - 1210 / 790) < 0.02, 'Gartic\'s proportions: ' + v.wide + ' x ' + v.tall);

    // a colour changed, a logo added: the lobby follows
    await g.ps(() => { const th = PsOnGartic.themes.byId('tP'); PsOnGartic.themes.save({ ...th, c: { ...th.c, strong: '#00aaff' } }); });
    await g.page.waitForTimeout(300);
    v = await mini(g);
    t.eq(v.title, rgb('#00aaff'), 'the new strong colour');
    t.ok(lights(v.button[0])[0] > 0.3 && v.button[0] !== v.button[1], 'the buttons from it: ' + v.button.join(' '));
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#f00"/></svg>';
    await g.ps((x) => PsOnGartic.themes.setLogoFile('tP', new File([x], 'logo.svg', { type: 'image/svg+xml' })), svg);
    await g.page.waitForTimeout(500);
    v = await mini(g);
    t.ok(v.logo && !/phone\.svg$/.test(v.logo), 'the logo of yours: ' + String(v.logo).slice(0, 40));

    // a light theme: the thin light ring, dark words
    const l = t.page(await open(settings('gartic', LIGHT)));
    await l.ps(() => PsOnGartic.settingsWindow.open('look'));
    await l.page.waitForTimeout(300);
    v = await mini(l);
    t.eq(v.ring, '2', 'a light theme: half the ring');
    t.eq(v.name, rgb(LIGHT.text), 'the names: the text');
    t.eq(v.mine, v.real, 'as on Gartic\'s screens');

    const st = t.page(await open(settings('studio', DARK)));
    await st.ps(() => PsOnGartic.settingsWindow.open('look'));
    await st.page.waitForTimeout(300);
    t.eq(await mini(st), null, 'not in Studio: Gartic\'s screens are ours there');
  },

  'our drawing screen under a theme of yours: Gartic\'s texture on the window by the tools and round a picture that doesn\'t cover the desk, the Done in its colours': async (t) => {
    const bg = { link: 'https://example.invalid/none.png', kind: 'image', where: 'desk', fit: 'fit', dim: 0, blur: 0, see: 85 };
    const st = settings('gartic', DARK);
    const saved = JSON.parse(st.storage['ps-on-gartic:settings']);
    saved.customThemes[0].bg = bg;
    st.storage['ps-on-gartic:settings'] = JSON.stringify(saved);
    const g = t.page(await open(st));
    await g.page.waitForTimeout(300);
    await g.page.click('.gk-tool[data-tool="ers"]');
    await g.page.waitForTimeout(300);
    const got = await g.ps(() => {
      const sr = document.querySelector('ps-on-gartic').shadowRoot;
      const bgOf = (q) => { const e = sr.querySelector(q); return e ? getComputedStyle(e).backgroundImage : ''; };
      return { pop: bgOf('.gk-pop'), desk: bgOf('.mask'), done: bgOf('.gk-done .btn.main') };
    });
    t.ok(got.done.includes(rgb(DARK.strong)), 'and the Done in the strong colour: ' + got.done.slice(0, 80));
    t.ok(/textura\.png/.test(got.pop), 'the window by the tools: ' + got.pop.slice(0, 80));
    t.ok(/textura\.png/.test(got.desk) && /gradient/.test(got.desk), 'the desk round the picture: ' + got.desk.slice(0, 120));
  },
};
