// The window for your brushes (pen/my-brushes.js): a list on the left, the brush on the right with
// its tile and a pad to try it on, which stays on your screen. Changes wait for Save; closing the
// window keeps them, Cancel drops them.

(() => {
  const ps = window.PsOnGartic;
  const { el, icon } = ps.ui;
  const M = () => ps.myBrushes;
  const PAD = [600, 200]; // paper units
  const CELL = 10;        // the tile's squares, CSS px
  const RED = '#e5484d';

  let win = null, editing = null, newId = null, pending = null;
  const drafts = new Map();
  let note = '', noteTimer = 0;
  let padSize = 20, last = null, typical = null, typicalTimer = 0;
  let live = null; // the stroke being tried

  const say = (t) => { note = t; clearTimeout(noteTimer); noteTimer = setTimeout(() => { note = ''; if (win) win.refresh(); }, 2200); if (win) win.refresh(); };
  const current = () => drafts.get(editing) || M().byId(editing);
  const saved = (id) => !!M().byId(id);
  const changed = (id) => drafts.has(id) && JSON.stringify(drafts.get(id)) !== JSON.stringify(M().byId(id));
  const textColour = () => getComputedStyle(ps.ui.frame()).color;

  // ----- the pad and the tile: made once, kept through every refresh -----

  const pad = el('canvas', { class: 'bw-pad', width: PAD[0], height: PAD[1], 'aria-label': ps.t('mine.pad') });
  const done = document.createElement('canvas');
  done.width = PAD[0]; done.height = PAD[1];
  const tile = el('canvas', { class: 'bw-tile' });
  const cost = el('div', { class: 'note' });
  const tileNote = el('div', { class: 'note' });

  function drawPad() {
    const ctx = pad.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, PAD[0], PAD[1]);
    ctx.drawImage(done, 0, 0);
    if (live) ps.brushes.trial.show(live, ctx);
  }
  const padAt = (e) => { const r = pad.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * PAD[0], ((e.clientY - r.top) / r.height) * PAD[1]]; };
  pad.addEventListener('pointerdown', (e) => {
    const b = current();
    if (e.button !== 0 || !b) return;
    e.preventDefault();
    try { pad.setPointerCapture(e.pointerId); } catch (_) {}
    live = ps.brushes.trial.start(M().build(b), padAt(e), padSize, { w: PAD[0], h: PAD[1], colour: ps.controls.colour().toLowerCase(), op: 10 });
    live.id = e.pointerId;
    drawPad();
  });
  pad.addEventListener('pointermove', (e) => {
    if (!live || e.pointerId !== live.id) return;
    const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    for (const c of list.length ? list : [e]) ps.brushes.trial.to(live, ...padAt(c));
    drawPad();
  });
  const lift = (e) => {
    if (!live || e.pointerId !== live.id) return;
    const s = live;
    live = null;
    const list = ps.brushes.trial.pieces(s);
    paint(done.getContext('2d'), list);
    last = list.length;
    drawPad();
    showCost();
  };
  pad.addEventListener('pointerup', lift);
  pad.addEventListener('pointercancel', lift);

  function paint(ctx, list) {
    for (const [[c, op], rects] of list) {
      ctx.fillStyle = c;
      ctx.globalAlpha = op / 10;
      ctx.beginPath();
      for (let i = 0; i < rects.length; i += 5) ctx.rect(rects[i], rects[i + 1], rects[i + 2], rects[i + 3]);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // the same S on the pad every time, at the size picked: what a stroke of this brush costs
  function measure() {
    clearTimeout(typicalTimer);
    typicalTimer = setTimeout(() => {
      const b = current();
      if (!b) return;
      const path = Array.from({ length: 41 }, (_, i) => [40 + 13 * i, PAD[1] / 2 + 55 * Math.sin((i / 40) * Math.PI * 2)]);
      const s = ps.brushes.trial.start(M().build(b), path[0], padSize, { w: PAD[0], h: PAD[1], colour: '#000000', op: 10 });
      for (const [x, y] of path.slice(1)) ps.brushes.trial.to(s, x, y);
      typical = ps.brushes.trial.pieces(s).length;
      showCost();
    }, 120);
  }

  const pieces = (n) => (n === 1 ? ps.t('mine.pieces.1') : ps.t('mine.pieces', { n }));
  // the server takes about 12 new pieces every 2.6 s (gartic/socket.js)
  const wait = (n) => (n <= 4 ? ps.t('mine.cost.now') : ps.t('mine.cost.secs', { s: Math.max(1, Math.round((n * 2.6) / 12)) }));
  function showCost() {
    const n = last !== null ? last : typical;
    if (n === null) { cost.textContent = ''; return; }
    const heavy = n > 12;
    cost.className = 'note' + (heavy ? ' warn' : '');
    cost.replaceChildren(el('b', null, ps.t(last !== null ? 'mine.cost.last' : 'mine.cost.typical', { pieces: pieces(n) }) + wait(n)),
      ...(heavy ? [el('div', null, ps.t('mine.heavy'))] : []));
  }

  function drawTile() {
    const b = current();
    if (!b) return;
    const N = M().N, dpr = window.devicePixelRatio || 1, side = Math.round(N * CELL * dpr);
    if (tile.width !== side) { tile.width = side; tile.height = side; }
    const ctx = tile.getContext('2d');
    const bits = M().tileOf(b.tile);
    const own = b.texture === 'own';
    const check = M().analyse(b.tile, b.outline);
    const apart = new Set(own ? check.apart : []);
    const ink = textColour(), u = side / N;
    ctx.clearRect(0, 0, side, side);
    ctx.fillStyle = 'rgba(128,128,128,.14)';
    ctx.fillRect(0, 0, side, side);
    for (let i = 0; i < N * N; i++) {
      if (!bits[i]) continue;
      ctx.fillStyle = apart.has(i) ? RED : ink;
      ctx.fillRect((i % N) * u, Math.floor(i / N) * u, Math.ceil(u), Math.ceil(u));
    }
    ctx.strokeStyle = 'rgba(128,128,128,.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let k = 1; k < N; k++) { const v = Math.round(k * u) + 0.5; ctx.moveTo(v, 0); ctx.lineTo(v, side); ctx.moveTo(0, v); ctx.lineTo(side, v); }
    ctx.stroke();
    tile.classList.toggle('off', !own);
    tileNote.className = 'note' + (own && ['apart', 'stripes', 'empty'].includes(check.kind) ? ' warn' : '');
    tileNote.textContent = own ? ps.t('mine.tile.' + check.kind) : ps.t('mine.tile.off');
  }

  // painting the squares: the first one says whether this drag fills or empties
  let brushing = null;
  const cellAt = (e) => {
    const r = tile.getBoundingClientRect(), N = M().N;
    const x = Math.floor(((e.clientX - r.left) / r.width) * N), y = Math.floor(((e.clientY - r.top) / r.height) * N);
    return x >= 0 && y >= 0 && x < N && y < N ? y * N + x : -1;
  };
  function setCell(i) {
    const b = edit();
    const bits = M().tileOf(b.tile);
    if (i < 0 || bits[i] === brushing.value) return;
    bits[i] = brushing.value;
    b.tile = M().hexOf(bits);
    drawTile();
  }
  tile.addEventListener('pointerdown', (e) => {
    const i = cellAt(e);
    if (e.button !== 0 || i < 0 || !current()) return;
    e.preventDefault();
    try { tile.setPointerCapture(e.pointerId); } catch (_) {}
    const b = edit();
    const wasOwn = b.texture === 'own';
    b.texture = 'own';
    brushing = { id: e.pointerId, value: M().tileOf(b.tile)[i] ? 0 : 1, wasOwn };
    setCell(i);
  });
  tile.addEventListener('pointermove', (e) => { if (brushing && e.pointerId === brushing.id) setCell(cellAt(e)); });
  const tileUp = (e) => {
    if (!brushing || e.pointerId !== brushing.id) return;
    const { wasOwn } = brushing;
    brushing = null;
    measure();
    if (!wasOwn && win) win.refresh();
  };
  tile.addEventListener('pointerup', tileUp);
  tile.addEventListener('pointercancel', tileUp);

  // the draft of the one shown, made on its first change
  function edit() {
    if (!drafts.has(editing)) drafts.set(editing, { ...M().byId(editing) });
    return drafts.get(editing);
  }
  const set = (patch, refresh = true) => {
    Object.assign(edit(), patch);
    last = null;
    measure();
    if (refresh && win) win.refresh(); else drawTile();
  };

  // ----- the controls -----

  function range(min, max, step, value, label, show, put) {
    const out = el('span', { class: 'muted bw-value' }, show(value));
    return el('span', { class: 'inline bw-range' },
      el('input', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(value), 'aria-label': label,
        oninput: (e) => { out.textContent = show(+e.target.value); put(+e.target.value); } }),
      out);
  }

  function controls(b) {
    const f = ps.form;
    return f.group(null,
      f.row(ps.t('mine.tip'), null, el('div', { class: 'seg' }, M().TIPS.map((v) => el('button', { class: b.tip === v ? 'on' : '', 'aria-pressed': String(b.tip === v), onclick: () => set({ tip: v }) }, ps.t('mine.tip.' + v))))),
      f.row(ps.t('mine.size'), null, range(0.5, 4, 0.1, b.size, ps.t('mine.size'), (v) => '× ' + v.toFixed(1), (v) => set({ size: v }, false))),
      f.row(ps.t('mine.edge'), b.tip === 'round' ? null : ps.t('mine.edge.note'),
        el('div', { class: 'seg' + (b.tip === 'round' ? '' : ' locked') }, M().EDGES.map((v) => el('button', { class: b.edge === v ? 'on' : '', 'aria-pressed': String(b.edge === v), disabled: b.tip !== 'round', onclick: () => set({ edge: v }) }, ps.t('mine.edge.' + v))))),
      f.row(ps.t('mine.strength'), null, range(1, 10, 1, b.strength, ps.t('mine.strength'), (v) => v * 10 + '%', (v) => set({ strength: v }, false))),
      f.row(ps.t('mine.grain'), ps.t('mine.grain.note'), range(0, 40, 5, Math.round(b.grain * 100), ps.t('mine.grain'), (v) => v + '%', (v) => set({ grain: v / 100 }, false))));
  }

  // the texture: a ready-made one or your tile
  function textureBox(b) {
    const own = b.texture === 'own';
    const tool = (label, run) => el('button', { class: 'btn line small', onclick: run }, label);
    const flip = () => set({ texture: 'own', tile: M().hexOf(M().tileOf(b.tile).map((v) => 1 - v)) });
    return el('div', { class: 'group-box' },
      el('div', { class: 'group-title' }, ps.t('mine.texture')),
      el('div', { class: 'choices' }, M().TEXTURES.map((v) => el('button', {
        class: 'choice' + (b.texture === v ? ' on' : ''), 'aria-pressed': String(b.texture === v), onclick: () => set({ texture: v }) }, ps.t('mine.texture.' + v)))),
      el('div', { class: 'bw-outline' }, el('div', null, el('b', null, ps.t('mine.outline')), el('small', null, ps.t('mine.outline.note'))),
        el('button', {
          class: 'switch' + (b.outline ? ' on' : ''), role: 'switch', 'aria-checked': String(b.outline), 'aria-label': ps.t('mine.outline'),
          'data-off': ps.t('turns.off'), 'data-on': ps.t('turns.on'), disabled: b.texture === 'none', onclick: () => set({ outline: !b.outline }) }, el('i'))),
      el('div', { class: 'bw-tile-title' }, el('b', null, ps.t('mine.tile')), el('span', { class: 'muted bw-aside' }, ps.t('mine.tile.note'))),
      el('div', { class: 'bw-tile-wrap' }, tile,
        el('div', { class: 'bw-tile-tools' },
          el('div', { class: 'bw-tools' },
            tool(ps.t('mine.invert'), flip),
            tool(ps.t('mine.clear'), () => set({ texture: 'own', tile: '0'.repeat(64) })),
            tool(ps.t('mine.tile.grid'), () => set({ texture: 'own', tile: M().TILES.grid })),
            tool(ps.t('mine.tile.holes'), () => set({ texture: 'own', tile: M().TILES.holes }))),
          el('span', { class: 'muted bw-small' }, ps.t('mine.cell')),
          el('div', { class: 'seg' }, [1, 2, 3, 4].map((v) => el('button', { class: b.cell === v ? 'on' : '', 'aria-pressed': String(b.cell === v), disabled: !own, onclick: () => set({ cell: v }) }, ps.t('mine.cell.' + v)))))),
      tileNote);
  }

  function padBox() {
    return el('div', { class: 'group-box' },
      el('div', { class: 'group-title' }, ps.t('mine.pad'), el('span', { class: 'muted bw-aside' }, ps.t('mine.pad.note'))),
      pad,
      el('div', { class: 'bw-pad-bar' },
        el('span', { class: 'muted' }, ps.t('mine.pad.size')),
        range(2, 60, 1, padSize, ps.t('mine.pad.size'), (v) => String(v), (v) => { padSize = v; last = null; measure(); }),
        el('button', { class: 'btn line small', onclick: () => { done.getContext('2d').clearRect(0, 0, PAD[0], PAD[1]); last = null; drawPad(); showCost(); } }, ps.t('mine.pad.clear'))),
      cost);
  }

  // ----- the list -----

  function item(b) {
    const strip = el('canvas', { class: 'bw-strip', width: '240', height: '34', 'aria-hidden': 'true' });
    ps.brushes.preview(M().build(drafts.get(b.id) || b), strip, textColour());
    const replace = pending ? el('button', { class: 'btn line small', onclick: (e) => {
      e.stopPropagation();
      const next = M().save({ ...pending, id: b.id });
      drafts.delete(b.id);
      pending = null;
      editing = next.id;
      say(ps.t('mine.replaced'));
    } }, ps.t('mine.replace')) : null;
    const name = (drafts.get(b.id) || b).name;
    return el('div', { class: 'pal-item bw-item' + (b.id === editing ? ' on' : ''), role: 'button', tabindex: '0', onclick: () => { editing = b.id; last = null; win.refresh(); } },
      el('b', null, name), replace || el('small', { class: 'bw-unsaved' }, !saved(b.id) ? ps.t('mine.new.unsaved') : changed(b.id) ? ps.t('mine.unsaved') : ''), strip);
  }

  function list() {
    const own = M().own();
    const extra = newId && drafts.has(newId) && !saved(newId) ? [drafts.get(newId)] : [];
    const room = own.length + extra.length < M().MAX;
    const paste = el('input', { type: 'text', class: 'text', placeholder: 'PSOG-BRUSH:...', 'aria-label': ps.t('mine.paste'), onkeydown: (e) => e.stopPropagation() });
    return el('div', { class: 'pal-list' },
      el('div', { class: 'pick-group' }, ps.t('mine.yours') + ' · ' + ps.t('mine.count', { n: own.length, max: M().MAX })),
      own.map(item), extra.map(item),
      room ? el('button', { class: 'pal-item new', onclick: () => open(null) }, icon('plus'), el('b', null, ps.t('mine.new'))) : null,
      pending ? el('div', { class: 'note warn bw-full' }, ps.t('mine.full', { max: M().MAX, name: pending.name }),
        el('button', { class: 'btn line small', onclick: () => { pending = null; win.refresh(); } }, ps.t('mine.keep'))) : null,
      el('div', { class: 'pal-code' }, paste, el('button', { class: 'btn line small', onclick: () => {
        const b = M().fromCode(paste.value);
        if (!b) { say(ps.t('mine.paste.bad')); return; }
        if (M().own().length >= M().MAX) { pending = b; win.refresh(); return; }
        const next = M().save(b);
        editing = next.id;
        last = null;
        say(ps.t('mine.pasted'));
      } }, ps.t('mine.paste.go'))));
  }

  function body() {
    if (!current()) editing = M().own()[0] ? M().own()[0].id : null;
    if (!editing) return el('div', { class: 'bw' }, list(), el('div', { class: 'bw-main' }, el('div', { class: 'bw-scroll' }, el('p', { class: 'muted' }, ps.t('mine.empty', { max: M().MAX })))));
    const b = current();
    const name = el('input', { type: 'text', class: 'text bw-name', value: b.name, maxlength: '30', 'aria-label': ps.t('mine.name'),
      onkeydown: (e) => e.stopPropagation(), onchange: (e) => set({ name: e.target.value.trim() || b.name }) });
    const from = el('select', { 'aria-label': ps.t('mine.from'), onchange: (e) => {
      if (!e.target.value) return;
      set({ ...M().fresh(e.target.value), id: b.id, name: b.name, tile: b.tile });
    } }, el('option', { value: '' }, ps.t('mine.from.pick')), M().FROM.map((id) => el('option', { value: id }, ps.t('brush.' + id))));
    const isSaved = saved(b.id);
    const out = el('div', { class: 'bw' }, list(),
      el('div', { class: 'bw-main' },
        el('div', { class: 'bw-scroll' },
          el('div', { class: 'bw-head' }, name, el('span', { class: 'muted' }, ps.t('mine.from')), from),
          el('div', { class: 'bw-cols' },
            el('div', { class: 'bw-side' }, controls(b), padBox()),
            el('div', { class: 'bw-side' }, textureBox(b)))),
        el('div', { class: 'bw-foot' },
          el('button', { class: 'btn line danger', onclick: () => {
            drafts.delete(b.id);
            if (isSaved) M().remove(b.id);
            if (b.id === newId) newId = null;
            editing = null;
            win.refresh();
          } }, icon('trash'), ps.t('mine.delete')),
          note ? el('span', { class: 'muted bw-said' }, note) : el('span', { class: 'bw-said' }),
          el('button', { class: 'btn line', onclick: () => navigator.clipboard.writeText(M().code(b)).then(() => say(ps.t('mine.copied')), () => {}) }, icon('copy'), ps.t('mine.copy')),
          el('button', { class: 'btn line', onclick: () => {
            drafts.delete(b.id);
            if (b.id === newId) newId = null;
            ps.windows.close();
          } }, ps.t('mine.cancel')),
          el('button', { class: 'btn main', disabled: !isSaved && M().own().length >= M().MAX, onclick: () => {
            const next = M().save(b);
            if (!next) return;
            drafts.delete(b.id);
            if (b.id === newId) newId = null;
            editing = next.id;
            ps.settings.set('brush', next.id);
            say(ps.t('mine.saved'));
          } }, icon('save'), ps.t('mine.save')))));
    drawTile();
    drawPad();
    showCost();
    return out;
  }

  // id: one of yours; none: a new one (or the one you were making)
  function open(id) {
    if (id && M().byId(id)) editing = id;
    else if (M().own().length < M().MAX || (newId && drafts.has(newId))) {
      if (!newId || !drafts.has(newId)) { const b = M().fresh(); newId = b.id; drafts.set(b.id, b); }
      editing = newId;
    }
    last = null;
    typical = null;
    if (ps.controls && !win) padSize = Math.max(2, Math.min(60, ps.controls.size() || 20));
    measure();
    if (win) { win.refresh(); return; }
    win = ps.windows.show({ title: ps.t('mine.title'), iconName: 'pen', body, wide: true, onClose: () => { win = null; live = null; brushing = null; } });
  }

  ps.on('settings', (k) => { if ((k === 'customBrushes' || k === '*') && win) win.refresh(); });

  ps.brushWindow = { open, isOpen: () => !!win };
})();
