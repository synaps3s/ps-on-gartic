// Gartic's moderator page (mod.garticphone.com/<language>/<modCode>, build EMfMudoFpUSPEDWgf41P0),
// recorded in the lab (recordings/2026-11-27-20-40-38-mod-host). Each turn the server sends
// 7,38 {turnNum, list: [{id, user, type (2 sentence, 1 drawing), data}]}; the page shows a card
// per item (div.optionRate, its onClick blocks or lets it through, class Rate_block when blocked)
// and Confirm sends 7 [turnNum, blocked ids]. Unconfirmed, the server goes on after 12 s and 1.5 s
// a card (the others' clock), and about 2 s more.

(() => {
  const ps = window.PsOnGartic;
  const $ = (q) => document.querySelector(q);
  const TYPE = { drawing: 1, text: 2 };

  const site = () => /^mod\./.test(location.hostname);
  // Gartic's texture isn't on the moderator's site: there it comes from garticphone.com
  const texture = site() ? 'https://garticphone.com/images/textura.png' : '/images/textura.png';
  const rate = () => $('[class*="Rate_rate"]');

  // the page component's props: { lang, socket, data: { turnNum, list } }
  function props() {
    const r = rate();
    return r ? ps.lobby.propsOf(r, (x) => x.data && Array.isArray(x.data.list), 8) : null;
  }

  // cards are drawn in list order, sentences and drawings only
  function cards() {
    const p = props();
    if (!p) return [];
    const items = p.data.list.filter((x) => x.type === TYPE.text || x.type === TYPE.drawing);
    const els = [...document.querySelectorAll('.optionRate')];
    return items.map((item, i) => ({
      item,
      el: els[i] || null,
      blocked: !!els[i] && [...els[i].classList].some((c) => c.includes('Rate_block')),
    }));
  }

  function state() {
    const p = props();
    if (!p) return null;
    return { turnNum: p.data.turnNum, cards: cards() };
  }

  // Gartic's page as lines of text, a line per block. Read from the text itself: innerText skips
  // what's hidden, and our screen hides Gartic's page. Its popups are left out, they show anyway.
  function lines() {
    const root = $('#__next');
    if (!root) return [];
    const blockOf = (e) => { for (; e && e !== root; e = e.parentElement) if (!getComputedStyle(e).display.startsWith('inline')) return e; return root; };
    const out = [];
    let last = null;
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const e = n.parentElement;
      const text = n.data.replace(/\s+/g, ' ').trim();
      if (!text || !e || e.closest('script, style, noscript, template, .popup-wrapper') || !e.getClientRects().length) continue;
      const block = blockOf(e);
      if (block === last) out[out.length - 1] += ' ' + text;
      else { out.push(text); last = block; }
    }
    return out.filter((x) => !/^gartic phone mod$/i.test(x));
  }

  // what Gartic's page says when there's nothing to check (waiting, album, ended)
  const message = () => lines().slice(0, 4);

  // can our screen stand in for Gartic's: its cards read through their props, or no cards at all.
  // Cards we can't read mean Gartic has changed them: its own page stays.
  const readable = () => !!props() || !(rate() || $('.optionRate'));

  function toggle(id) {
    const c = cards().find((x) => x.item.id === id);
    if (!c || !c.el) return false;
    c.el.click();
    return true;
  }

  function confirm() {
    const b = $('[class*="Rate_bottom"] button');
    if (!b) return false;
    b.click();
    return true;
  }

  ps.modPage = { TYPE, site, texture, here: () => !!rate() || site(), rating: () => !!props(), state, toggle, confirm, message, readable };
})();
