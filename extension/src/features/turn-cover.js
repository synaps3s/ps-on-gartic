// Settings › Creator › Stream: what you get in a turn comes covered on this screen, the one on
// stream: the sentence to draw, the drawing under the paper (the games that keep the drawings or
// draw over a background, the frame before in Animation) and the drawing to describe. You see it
// first in your own window (interface/only-you.js), then uncover it. Covered again each turn.

(() => {
  const ps = window.PsOnGartic;
  const s = ps.settings;
  let open = false;

  const changed = () => { tick(); ps.emit('cover'); };
  const reset = () => { open = false; changed(); };
  ps.on('turn', reset);
  ps.on('game', reset);
  ps.on('settings', (k) => { if (['streamCover', '*'].includes(k)) changed(); });

  // the sentence to draw, as Gartic has it (translated or not, the top bar shows it)
  const sentence = () => (ps.translate.current().original || ps.gartic.headerText() || '').trim();
  // the canvases under the drawing's own: the background, the frame before
  function under() {
    const own = ps.gartic.canvas();
    const all = [...document.querySelectorAll('.draw .drawingContainer canvas')];
    const i = all.indexOf(own);
    return i > 0 ? all.slice(0, i) : [];
  }
  const somethingUnder = () => !!(ps.signature && ps.signature.underneath && ps.signature.underneath());
  const describing = () => { const t = ps.turnPage && ps.turnPage.state(); return t && t.page === 'write' && t.drawing ? t : null; };

  // what's covered now: 'draw', 'write' or null
  function what() {
    if (!s.get('streamCover') || open) return null;
    if (ps.gartic.screen() === 'draw' && ps.gartic.book()) return sentence() || somethingUnder() ? 'draw' : null;
    return describing() ? 'write' : null;
  }

  // ----- your window -----

  const source = {
    key: () => JSON.stringify([what(), sentence(), (describing() || {}).turn, under().length, ps.i18n.current()]),
    nodes(n, d) {
      const kind = what();
      const head = n('header', null, ps.t('album.stream.onlyYou'), n('span', null, ps.t('cover.window.covered')));
      const pic = n('div', 'pic');
      if (kind === 'write') {
        const t = describing();
        const img = d.createElement('img');
        img.src = ps.render.picture(t.drawing, { width: t.width, scale: 0.5 }).toDataURL('image/png');
        pic.append(img);
      } else {
        // what's under the paper, faint, and the sentence over it
        const below = under().filter((c) => c.width && c.height);
        if (below.length) {
          const c = d.createElement('canvas');
          c.width = below[0].width; c.height = below[0].height;
          for (const x of below) try { c.getContext('2d').drawImage(x, 0, 0, c.width, c.height); } catch (_) {}
          const img = d.createElement('img');
          img.src = c.toDataURL('image/png');
          pic.append(img);
          pic.classList.add('over');
        }
        if (sentence()) pic.append(n('b', null, sentence()));
      }
      const show = n('button', 'main', ps.t('cover.uncover'));
      show.onclick = uncover;
      return [head, n('main', null, n('div', 'what', ps.t(kind === 'write' ? 'cover.window.write' : 'cover.window.draw')), pic, n('div', 'row', show))];
    },
  };

  // ----- on screen -----

  let hiding = [];
  function tick() {
    const kind = what();
    // the drawing under the paper: out of sight while covered, as it was after
    const now = kind === 'draw' ? under() : [];
    for (const c of hiding) if (!now.includes(c)) c.style.visibility = '';
    for (const c of now) c.style.visibility = 'hidden';
    hiding = now;
    if (kind && ps.onlyYou) ps.onlyYou.use(source);
    else if (ps.onlyYou) ps.onlyYou.drop(source);
  }
  setInterval(ps.safe('cover', tick), 500);

  function uncover() {
    if (open) return;
    open = true;
    changed();
  }

  ps.turnCover = {
    // the sentence and the drawings under the paper / the drawing to describe
    covered: () => what(),
    uncover,
    window: () => ps.onlyYou.toggle(),
  };
})();
