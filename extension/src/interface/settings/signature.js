(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;
  const s = ps.settings;

  let draft = null; // pad strokes, saved or not

  function line(ctx, st) {
    ctx.beginPath();
    ctx.moveTo(st[0][0], st[0][1]);
    for (let i = 1; i < st.length - 1; i++) {
      const [x, y] = st[i], [nx, ny] = st[i + 1];
      ctx.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
    }
    ctx.lineTo(st[st.length - 1][0], st[st.length - 1][1]);
    ctx.stroke();
  }

  function pad(onChange) {
    const { w, h } = ps.signature.PAD;
    const c = el('canvas', { class: 'sign-pad', width: String(w), height: String(h), 'aria-label': ps.t('sign.pad') });
    const ctx = c.getContext('2d');
    const paint = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = '#d8d8d8';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 8]);
      ctx.beginPath(); ctx.moveTo(40, h * 0.78); ctx.lineTo(w - 40, h * 0.78); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = '#1a1a1a';
      ctx.lineWidth = 6;
      ctx.lineCap = ctx.lineJoin = 'round';
      for (const st of draft) if (st.length > 1) line(ctx, st);
    };
    const at = (e) => { const r = c.getBoundingClientRect(); return [Math.round((e.clientX - r.left) * w / r.width), Math.round((e.clientY - r.top) * h / r.height)]; };
    let drawing = false;
    c.addEventListener('pointerdown', (e) => { c.setPointerCapture(e.pointerId); drawing = true; draft.push([at(e)]); paint(); });
    c.addEventListener('pointermove', (e) => {
      if (!drawing) return;
      const st = draft[draft.length - 1], p = at(e), q = st[st.length - 1];
      if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= 4) { st.push(p); paint(); }
    });
    const end = () => { if (!drawing) return; drawing = false; draft = draft.filter((st) => st.length > 1); paint(); onChange(); };
    c.addEventListener('pointerup', end);
    c.addEventListener('pointercancel', end);
    paint();
    c.repaint = paint;
    return c;
  }

  function preview() {
    const W = 1516, H = 848, k = 0.22;
    const c = el('canvas', { class: 'sign-preview', width: String(Math.round(W * k)), height: String(Math.round(H * k)), 'aria-label': ps.t('sign.preview') });
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
    if (!ps.signature.has()) return c;
    const { lines } = ps.signature.place(s.get('signCorner'), s.get('signSize'));
    const ink = { black: '#1a1a1a', white: '#ffffff', pen: ps.controls.colour(), auto: '#1a1a1a' }[s.get('signColour')];
    if (ink === '#ffffff') { ctx.fillStyle = '#5f5f5f'; ctx.fillRect(0, 0, c.width, c.height); }
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const it of ps.signature.styled(lines, ps.signature.LINE[s.get('signSize')], ink, s.get('signOpacity'))) {
      ctx.strokeStyle = it.color;
      ctx.globalAlpha = it.op / 10;
      ctx.lineWidth = Math.max(1, it.size * k);
      line(ctx, it.pts.map(([x, y]) => [x * k, y * k]));
    }
    return c;
  }

  ps.settingsWindow.add({
    id: 'signature', icon: 'sign', title: 'settings.signature',
    build: (f) => {
      // every line is kept as soon as it's drawn
      draft = (s.get('signature') || []).map((st) => st.slice());
      const info = () => (draft.length ? ps.t('sign.lines', { n: ps.signature.linesToSend(), s: Math.max(1, Math.ceil(ps.signature.linesToSend() / 4.5)) }) : ps.t('sign.none'));
      const status = el('span', { class: 'muted' }, info());
      // the window is built again on every change: the preview and the count with it
      const keep = () => s.set('signature', draft.map((st) => st.slice()));
      const box = pad(keep);
      const opacity = el('span', { class: 'value' }, s.get('signOpacity') * 10 + '%');
      return [
        f.head(ps.t('settings.signature'), ps.t('settings.signature.note')),
        f.group(ps.t('sign.title'),
          el('div', { class: 'sign-box' }, box),
          el('div', { class: 'choices sign-actions' },
            el('button', { class: 'btn line', onclick: () => { draft.pop(); box.repaint(); keep(); } }, icon('undo'), ps.t('sign.undo')),
            el('button', { class: 'btn line', onclick: () => { draft = []; box.repaint(); keep(); } }, icon('trash'), ps.t('sign.clear')),
            status)),
        f.group(ps.t('sign.style'),
          el('div', { class: 'choices sign-styles' }, ps.signature.STYLES.map((v) => {
            const b = f.choice('signStyle', v, ps.t('sign.style.' + v));
            b.title = ps.t('sign.style.' + v + '.note');
            return b;
          }))),
        f.group(ps.t('sign.where'),
          el('div', { class: 'sign-where' }, preview(),
            el('div', { class: 'sign-options' },
              f.row(ps.t('sign.every'), ps.t('sign.every.note'), f.toggle('signEvery', ps.t('sign.every'))),
              f.row(ps.t('sign.corner'), null, el('div', { class: 'choices' }, ['tl', 'tr', 'bl', 'br'].map((v) => f.choice('signCorner', v, ps.t('sign.corner.' + v))))),
              f.row(ps.t('sign.size'), null, el('div', { class: 'choices' }, ['XS', 'S', 'M', 'L'].map((v) => f.choice('signSize', v, v)))),
              f.row(ps.t('sign.opacity'), null, el('div', { class: 'inline' },
                el('input', { type: 'range', min: '1', max: '10', value: String(s.get('signOpacity')), 'aria-label': ps.t('sign.opacity'),
                  style: { '--v': (s.get('signOpacity') - 1) / 9 },
                  oninput: (e) => { opacity.textContent = e.target.value * 10 + '%'; e.target.style.setProperty('--v', (e.target.value - 1) / 9); },
                  onchange: (e) => s.set('signOpacity', +e.target.value) }),
                opacity)),
              f.row(ps.t('sign.colour'), s.get('signColour') === 'auto' ? ps.t('sign.colour.auto.note') : null,
                el('div', { class: 'choices' }, ['auto', 'black', 'white', 'pen'].map((v) => f.choice('signColour', v, ps.t('sign.colour.' + v)))))))),
        f.group(ps.t('sign.intro'),
          f.row(ps.t('sign.intro.mine'), ps.t('sign.intro.mine.note'), f.toggle('introMine', ps.t('sign.intro.mine'))),
          s.get('introMine') ? f.row(ps.t('sign.intro.name'), ps.t('sign.intro.name.note', { text: ps.signature.nameText() || ps.t('intro.by', { name: '…' }) }), f.toggle('introName', ps.t('sign.intro.name'))) : null,
          s.get('introMine') ? f.row(ps.t('sign.intro.length'), ps.t('sign.intro.length.note'),
            el('div', { class: 'choices' }, ['short', 'medium', 'long'].map((v) => f.choice('introLength', v, ps.t('sign.intro.length.' + v))))) : null,
          f.row(ps.t('sign.intro.replay'), ps.t('sign.intro.replay.note'), f.toggle('introReplay', ps.t('sign.intro.replay')))),
      ];
    },
  });
})();
