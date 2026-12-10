// Solo games (every frame is yours): the animation so far, the frame being drawn included,
// and how much of the frame before shows on the paper. Only on this screen, nothing is sent.

(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;
  const s = ps.settings;
  const FPS = [12, 8, 6, 2.4, 0.5];
  // configs.first 9 = solo drawing, animate 1 = on; shape 1 wide, 2 square, 3 photo
  const SOLO_DRAWING = 9, ANIMATE_ON = 1;
  const WIDTH = { 1: 1516, 2: 848, 3: 1272 };
  const THUMB = 0.25;

  let section = null, player = null, badge = null, playButton = null, speeds = null, strip = null, onionSeg = null, count = null;
  let playing = true, showing = 0, timer = 0, stripKey = '';
  const cache = new Map(); // turn -> { key, canvas }

  function game() {
    const draw = document.querySelector('.draw');
    const st = draw && ps.lobby.propsOf(draw, (x) => x.value && x.value.data && x.value.data.configs, 80);
    if (!st) return null;
    const d = st.value.data, c = d.configs;
    if (+c.first !== SOLO_DRAWING || +c.animate !== ANIMATE_ON) return null;
    return { turn: +d.turnNum || 0, total: Math.max(+d.turnMax || 0, (+d.turnNum || 0) + 1), width: WIDTH[c.shape] || 1516 };
  }

  // what's on the paper now, waiting layers included (they go out at Done)
  function piecesOf(turn, now) {
    const sent = ps.socket.mine(turn);
    if (turn !== now) return sent;
    return sent.concat(ps.layers.held(true));
  }

  function frame(turn, now, width) {
    const pieces = piecesOf(turn, now);
    const last = pieces[pieces.length - 1];
    const key = pieces.length + ':' + (last ? JSON.stringify(last).length + ':' + last[1] : '') + ':' + width;
    const had = cache.get(turn);
    if (had && had.key === key) return had.canvas;
    const canvas = ps.render.picture(pieces, { width, scale: THUMB });
    cache.set(turn, { key, canvas });
    return canvas;
  }

  function paint(target, source) {
    const r = target.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
    if (target.width !== w || target.height !== h) { target.width = w; target.height = h; }
    const ctx = target.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    if (source) ctx.drawImage(source, 0, 0, w, h);
  }

  function showFrame() {
    const g = game();
    if (!g || !player) return;
    if (showing > g.turn) showing = 0;
    paint(player, frame(showing, g.turn, g.width));
    const now = showing === g.turn;
    badge.textContent = now ? ps.t('anim.now', { n: g.turn + 1 }) : ps.t('anim.frame', { n: showing + 1 });
    badge.classList.toggle('now', now);
    for (const b of strip.querySelectorAll('[data-frame]')) b.classList.toggle('showing', +b.dataset.frame === showing);
  }

  function restart() {
    clearInterval(timer);
    timer = 0;
    if (!playing || !section || section.classList.contains('hidden')) return;
    timer = setInterval(ps.safe('animation', () => {
      const g = game();
      if (!g) return;
      showing = showing >= g.turn ? 0 : showing + 1;
      showFrame();
    }), 1000 / s.get('animFps'));
  }

  function drawControls(g) {
    playButton.replaceChildren(icon(playing ? 'pause' : 'play'));
    playButton.title = playing ? ps.t('anim.pause') : ps.t('anim.play');
    playButton.setAttribute('aria-label', playButton.title);
    speeds.replaceChildren(...FPS.map((v) => el('button', { class: s.get('animFps') === v ? 'on' : null, onclick: () => s.set('animFps', v) }, String(v))));
    onionSeg.replaceChildren(...[[0, ps.t('anim.onion.off')], [0.25, '25%'], [0.5, '50%']].map(([v, label]) =>
      el('button', { class: s.get('onion') === v ? 'on' : null, title: v === 0.25 ? ps.t('anim.onion.gartic') : null, onclick: () => s.set('onion', v) }, label)));
    count.textContent = ps.t('anim.count', { n: g.turn + 1, total: g.total });
  }

  function drawStrip(g) {
    const key = g.turn + '/' + g.total;
    if (key !== stripKey) {
      stripKey = key;
      strip.style.setProperty('--n', g.total);
      strip.replaceChildren(...Array.from({ length: g.total }, (_, i) => (i > g.turn
        ? el('div', { class: 'frame later' }, el('div', { class: 'pic' }), el('span', null, String(i + 1)))
        : el('button', { class: 'frame' + (i === g.turn ? ' now' : ''), 'data-frame': i, title: i === g.turn ? ps.t('anim.nowNote') : ps.t('anim.frame', { n: i + 1 }),
          onclick: () => { playing = false; showing = i; restart(); drawControls(game() || g); showFrame(); } },
        el('canvas', { class: 'pic' }), el('span', null, i === g.turn ? ps.t('anim.nowShort') : String(i + 1))))));
    }
    for (const c of strip.querySelectorAll('button.frame canvas')) paint(c, frame(+c.parentNode.dataset.frame, g.turn, g.width));
  }

  // Gartic draws the frame before on its own canvas at opacity .25 (pages/draw)
  function onionCanvas() {
    let found = document.querySelector('.draw .drawingContainer canvas[data-ps-onion]');
    if (found) return found;
    found = [...document.querySelectorAll('.draw .drawingContainer canvas')].find((c) => !c.style.opacity && getComputedStyle(c).opacity === '0.25');
    if (found) found.dataset.psOnion = '';
    return found || null;
  }
  // another extension may show or hide the frame before itself: left alone then. Free again when
  // it's as we left it or as Gartic has it ('0.25' is what Artist Tools writes back, pages/draw.js)
  function applyOnion(on) {
    const c = onionCanvas();
    if (!c) return;
    const v = s.get('onion');
    const want = on && v !== 0.25 ? String(v) : '';
    const now = c.style.opacity;
    if (now !== (c.dataset.psOnion || '') && now !== '' && now !== '0.25') return;
    if (now !== want) c.style.opacity = want;
    c.dataset.psOnion = want;
  }

  function tick() {
    if (!section) return;
    const g = ps.gartic.screen() === 'draw' && !ps.classic() ? game() : null;
    const was = !section.classList.contains('hidden');
    section.classList.toggle('hidden', !g);
    applyOnion(!!g);
    if (!g) { if (was) { clearInterval(timer); timer = 0; cache.clear(); stripKey = ''; } return; }
    for (const t of cache.keys()) if (t > g.turn) cache.delete(t);
    if (!was) { showing = g.turn; restart(); }
    drawControls(g);
    drawStrip(g);
    if (!playing) showFrame();
  }

  function build() {
    stripKey = '';
    player = el('canvas', { class: 'anim-player', title: ps.t('anim.click'), onclick: () => { playing = !playing; restart(); const g = game(); if (g) drawControls(g); } });
    badge = el('span', { class: 'anim-badge' });
    playButton = el('button', { class: 'btn square small', onclick: () => { playing = !playing; restart(); const g = game(); if (g) drawControls(g); } });
    speeds = el('div', { class: 'seg', title: ps.t('anim.speed.note') });
    strip = el('div', { class: 'anim-strip' });
    onionSeg = el('div', { class: 'seg' });
    count = el('span', { class: 'aside' });
    section = el('section', { class: 'anim-section hidden', 'aria-label': ps.t('anim.title') },
      el('h2', null, ps.t('anim.title'), count),
      el('div', { class: 'anim-box' }, player, badge),
      el('div', { class: 'anim-row' }, playButton, speeds, el('span', { class: 'muted' }, ps.t('anim.perSecond'))),
      strip,
      el('div', { class: 'anim-row' }, el('span', { class: 'muted' }, ps.t('anim.onion')), onionSeg),
      el('p', { class: 'anim-note' }, ps.t('anim.note')));
    return section;
  }

  setInterval(ps.safe('animation', tick), 300);
  ps.on('settings', (k) => { if (k === 'animFps' || k === '*') restart(); if (['animFps', 'onion', 'mode', '*'].includes(k)) tick(); });
  ps.on('turn', () => { cache.clear(); stripKey = ''; });

  ps.animationPanel = { build, tick, game };
})();
