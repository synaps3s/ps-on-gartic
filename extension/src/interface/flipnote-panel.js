// Flip note's frames (features/flipnote.js): Studio's section in place of the layers, the Gartic
// look's box in place of Layers and This game. Play shows the film over the paper at 0.1, on
// this screen only.

(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;
  const s = ps.settings;
  const F = () => ps.flipnote;
  const ONION = [0, 0.25, 0.5];

  const views = new Map(); // look -> the last one built

  const num = (x) => (Math.round(x * 10) / 10).toLocaleString(ps.i18n.current(), { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  function build(look = 'studio') {
    const gartic = look === 'gartic';
    const sq = (ic, key, go, shortcut) => el('button', {
      class: gartic ? 'gk-tool small' : 'btn square small', title: ps.t(key) + (shortcut ? ' (' + shortcut + ')' : ''), 'aria-label': ps.t(key), onclick: go,
    }, icon(ic));
    const v = { look, playKey: '' };
    v.count = el('b', { class: 'flip-count' });
    v.prev = sq('prev', 'flip.prev', () => F().prev(), ',');
    v.next = sq('next', 'flip.next', () => F().next(), '.');
    v.add = sq('plus', 'flip.add', () => F().add());
    v.copy = sq('copy', 'flip.copy', () => F().copy());
    v.remove = sq('trash', 'flip.remove', () => F().remove({ ask: true }));
    v.onion = el('div', { class: gartic ? 'flip-onion' : 'seg flip-onion' }, ONION.map((x) => el('button', { class: gartic ? 'gk-tool small' : null, 'data-v': String(x), onclick: () => s.set('onion', x) },
      x ? Math.round(x * 100) + '%' : ps.t('flip.onion.off'))));
    v.play = el('button', { class: gartic ? 'gk-wide flip-play-button' : 'btn line small flip-play-button', onclick: () => (playing() ? stopPlay() : play()) });
    v.each = el('span', { class: 'muted flip-each' });
    v.sending = el('span', { class: gartic ? 'flip-sending' : 'aside flip-sending' });
    v.node = gartic
      ? el('div', { class: 'flip-box', role: 'group', 'aria-label': ps.t('tool.flipnote') },
        el('div', { class: 'flip-title' }, ps.t('tool.flipnote')),
        el('div', { class: 'flip-nav' }, v.prev, v.count, v.next),
        el('div', { class: 'flip-edit' }, v.add, v.copy, v.remove),
        el('div', { class: 'flip-small' }, ps.t('flip.onion')), v.onion,
        v.play, v.each, v.sending)
      : el('section', { class: 'grow flip-section hidden', 'aria-label': ps.t('tool.flipnote') },
        el('h2', null, ps.t('tool.flipnote'), v.sending),
        el('div', { class: 'anim-row flip-nav' }, v.prev, v.count, v.next, el('span', { class: 'flip-gap' }), v.add, v.copy, v.remove),
        el('div', { class: 'anim-row' }, el('span', { class: 'muted' }, ps.t('flip.onion')), v.onion),
        el('div', { class: 'anim-row' }, v.play, v.each));
    views.set(look, v);
    draw(v);
    return v.node;
  }

  function draw(v) {
    const f = F(), on = f.on();
    if (v.look === 'studio') v.node.classList.toggle('hidden', !on);
    if (!on) return;
    const going = f.sending(), n = f.count(), at = f.at();
    v.count.textContent = ps.t('flip.count', { n: at + 1, total: n });
    v.prev.disabled = going || at === 0;
    v.next.disabled = going || at >= n - 1;
    v.add.disabled = v.copy.disabled = v.remove.disabled = v.play.disabled = going;
    for (const b of v.onion.children) b.classList.toggle('on', +b.dataset.v === s.get('onion'));
    // only when it changes: a button made again under the pointer loses the click
    const key = playing() ? 'flip.stop' : 'flip.play';
    if (v.playKey !== key) { v.playKey = key; v.play.replaceChildren(icon(playing() ? 'pause' : 'play'), el('span', null, ps.t(key))); }
    const t = f.timing();
    v.each.textContent = t.pieces ? ps.t('flip.each', { s: num(t.frameS) }) : ps.t('flip.empty');
    v.sending.textContent = t.pieces ? ps.t('flip.sending', { t: Math.ceil(t.sendS) }) : '';
  }

  const update = () => { for (const v of views.values()) draw(v); };

  // ----- Play: the film over the paper, at 0.1 -----

  let film = null; // { canvas, player }
  const playing = () => !!film;

  function place() {
    const p = ps.pen.paper();
    if (!film || !p) return;
    Object.assign(film.canvas.style, { left: p.rect.left + 'px', top: p.rect.top + 'px', width: p.rect.width + 'px', height: p.rect.height + 'px', transform: ps.rotate.css() });
  }

  function play() {
    const f = F(), p = ps.pen.paper();
    if (film || !f.on() || f.sending() || !p) return;
    const dpr = window.devicePixelRatio || 1;
    const canvas = el('canvas', { class: 'flip-play', title: ps.t('flip.stop'), onclick: stopPlay });
    canvas.width = Math.round(p.rect.width * dpr);
    canvas.height = Math.round(p.rect.height * dpr);
    ps.ui.frame().append(canvas);
    film = { canvas, player: ps.render.player(canvas, f.film(), { speed: () => 0.1, onEnd: stopPlay }) };
    place();
    window.addEventListener('keydown', escape, true);
    film.player.play();
    update();
  }

  function stopPlay() {
    if (!film) return;
    film.player.stop();
    film.canvas.remove();
    film = null;
    window.removeEventListener('keydown', escape, true);
    update();
  }

  function escape(e) {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    stopPlay();
  }

  setInterval(ps.safe('flipnote', () => { if (F().on()) update(); place(); }), 500);
  ps.on('flipnote', () => { if (!F().on()) stopPlay(); update(); });
  ps.on('turn', stopPlay);
  ps.on('settings', (k) => { if (k === 'onion' || k === '*') update(); });

  Object.assign(ps.flipnote, { play, stopPlay, playing });
  ps.flipnotePanel = { build, update };
})();
