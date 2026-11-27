// Gartic's popups and countdown, redrawn in Studio

const { open } = require('../lib');

// a popup as Gartic's _app draws it
const popup = (inner) => {
  const w = document.createElement('div');
  w.className = 'popup-wrapper';
  w.innerHTML = '<div class="content"><div class="popup-content"><div class="content-inner">' + inner + '</div></div></div>';
  w.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { window.__pressed = b.textContent; }));
  document.getElementById('__next').append(w);
};
const QUESTION = '<div class="alert"><div class="title-popup"><h2>ARE YOU SURE?</h2></div><div class="middle-popup"><figure><svg></svg></figure><p>Do you want to leave the room?</p></div>'
  + '<span class="action-popup"><div class="button-popup"><span><button><strong>NO</strong></button></span></div><div class="button-popup"><span><button><strong>YES</strong></button></span></div></span></div>';

// Gartic's moderation popup (_app component iz): its props carry modCode
const MODERATION = '<div class="moderation"><span class="close"></span><div class="title-popup"><h2>MODERATION ENABLED</h2></div>'
  + '<div class="middle middle-popup"><figure><svg></svg></figure><p>1- Click the button below and paste the link in a private tab. Whoever opens it is a moderator, so keep it safe</p>'
  + '<p>2- Check the interactions before they are shown to the other players</p></div>'
  + '<div class="action action-popup"><div class="button-popup"><span><button><strong>COPY LINK</strong></button></span></div></div></div>';

module.exports = {
  'moderation: Gartic\'s steps, the moderator link blurred till asked, copied by Gartic\'s button': async (t) => {
    const g = t.page(await open());
    await g.ps((s) => new Function('return ' + s[0])()(s[1]), [popup.toString(), MODERATION]);
    await g.ps(() => { document.querySelector('.moderation').__reactFiber$test = { memoizedProps: { className: 'moderation' }, return: { memoizedProps: { modCode: 'k3f9x2', setPopup() {} }, return: null } }; });
    await g.page.waitForTimeout(400);
    t.eq(await g.page.locator('.pop .pop-steps li').count(), 2, 'its two steps, numbered by us');
    t.ok((await g.page.locator('.pop .pop-steps').innerText()).startsWith('Click the button below'), 'without Gartic\'s "1- "');
    const lang = await g.ps(() => (window.__NEXT_DATA__ && window.__NEXT_DATA__.props && window.__NEXT_DATA__.props.pageProps.texts && window.__NEXT_DATA__.props.pageProps.texts.app.code) || document.documentElement.lang || 'en');
    t.eq(await g.page.locator('.pop .pop-link code').innerText(), 'https://mod.garticphone.com/' + lang + '/k3f9x2', 'the link, as Gartic builds it');
    t.eq(await g.page.locator('.pop .pop-link.shown').count(), 0, 'blurred');
    await g.page.click('.pop .pop-link button');
    await g.page.waitForTimeout(300);
    t.eq(await g.page.locator('.pop .pop-link.shown').count(), 1, 'shown when asked');
    await g.page.click('.pop-actions button:has-text("Copy link")');
    t.eq(await g.ps(() => window.__pressed), 'COPY LINK', 'Gartic\'s own button copies it');
  },

  'a question from Gartic, in Studio: its words, and our buttons press Gartic\'s': async (t) => {
    const g = t.page(await open());
    await g.ps((s) => new Function('return ' + s[0])()(s[1]), [popup.toString(), QUESTION]);
    await g.page.waitForTimeout(400);
    t.ok(await g.page.locator('.pop').isVisible(), 'our dialog');
    t.eq(await g.page.locator('.pop h2').innerText(), 'Are you sure?', 'Gartic\'s title, not shouted');
    t.ok((await g.page.locator('.pop-body').innerText()).includes('leave the room'), 'its text');
    t.eq(await g.ps(() => getComputedStyle(document.querySelector('.popup-wrapper')).visibility), 'hidden', 'Gartic\'s own hidden underneath');
    await g.page.click('.pop-actions button:has-text("Yes")');
    t.eq(await g.ps(() => window.__pressed), 'YES', 'Gartic\'s button pressed');
    await g.ps(() => document.querySelector('.popup-wrapper').remove());
    await g.page.waitForTimeout(400);
    t.eq(await g.page.locator('.pop').isVisible(), false, 'gone with Gartic\'s');
  },

  'a popup with fields is left to Gartic': async (t) => {
    const g = t.page(await open());
    await g.ps((s) => new Function('return ' + s[0])()(s[1]), [popup.toString(), '<div class="title-popup"><h2>CONTACT</h2></div><input type="text"><span class="action-popup"><div class="button-popup"><span><button><strong>SEND</strong></button></span></div></span>']);
    await g.page.waitForTimeout(400);
    t.eq(await g.page.locator('.pop').isVisible(), false, 'not ours');
    t.eq(await g.ps(() => getComputedStyle(document.querySelector('.popup-wrapper')).visibility), 'visible', 'Gartic\'s, as it comes');
    t.eq(await g.ps(() => PsOnGartic.popups.foreign()), true, 'so our screens step aside');
  },

  'the countdown before the game, in Studio: 3, 2, 1 on the white paper': async (t) => {
    const g = t.page(await open());
    await g.ps(() => { const w = document.createElement('div'); w.className = 'popup-wrapper'; w.innerHTML = '<span class="lottie"></span>'; document.getElementById('__next').append(w); });
    await g.page.waitForTimeout(400);
    t.ok(await g.page.locator('.countdown').isVisible(), 'our countdown');
    t.eq(await g.page.locator('.countdown .cd-num').innerText(), '3', 'from 3');
    await g.page.waitForTimeout(1100);
    t.eq(await g.page.locator('.countdown .cd-num').innerText(), '2', 'a second later, 2');
    t.eq(await g.ps(() => getComputedStyle(document.querySelector('.popup-wrapper')).visibility), 'hidden', 'Gartic\'s hidden');
    await g.ps(() => document.querySelector('.popup-wrapper').remove());
    await g.page.waitForTimeout(400);
    t.eq(await g.page.locator('.countdown').isVisible(), false, 'gone when Gartic\'s is');
  },
};
