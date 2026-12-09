(() => {
  const ps = window.PsOnGartic;
  const { el } = ps.ui;
  const s = ps.settings;

  function lastLine() {
    const l = ps.pen.lastInput();
    if (!l) return ps.t('pen.last.none');
    if (!l.used) return ps.t('pen.last.flat', { type: ps.t('pen.last.' + (l.type === 'pen' ? 'pen' : 'mouse')) });
    return ps.t('pen.last.pressure', { type: ps.t('pen.last.' + (l.type === 'pen' ? 'pen' : 'mouse')), min: l.min.toFixed(2), max: l.max.toFixed(2) });
  }

  // lightest and hardest touch, as a share of the picked size, with what that is now
  function pressureRange(f, key, label) {
    const size = ps.controls.size();
    const say = (v) => v + '% (' + Math.max(1, Math.round((size * v) / 100)) + ' px ' + ps.t('pen.pAt', { size }) + ')';
    const value = el('span', { class: 'muted value' }, say(s.get(key)));
    return f.row(ps.t(label), ps.t(label + '.note'), el('span', { class: 'inline' },
      el('input', { type: 'range', min: '5', max: '100', step: '5', value: String(s.get(key)), 'aria-label': ps.t(label),
        oninput: (e) => { value.textContent = say(+e.target.value); },
        onchange: (e) => {
          const v = +e.target.value;
          s.set(key, v);
          // the lightest never above the hardest
          if (key === 'pressureMin' && v > s.get('pressureMax')) s.set('pressureMax', v);
          if (key === 'pressureMax' && v < s.get('pressureMin')) s.set('pressureMin', v);
        } }),
      value));
  }

  const choices = (f, key, values, prefix) => el('div', { class: 'choices' }, values.map((v) => f.choice(key, v, ps.t(prefix + v))));

  ps.settingsWindow.add({
    id: 'pen', icon: 'pen', title: 'settings.pen',
    build: (f) => [
      f.head(ps.t('settings.pen'), ps.t('settings.pen.note')),
      f.group(ps.t('pen.pressure'),
        f.row(ps.t('pen.pressure.use'), ps.t('pen.pressure.use.note'), f.toggle('penPressure', ps.t('pen.pressure.use'))),
        f.row(ps.t('pen.feel'), ps.t('pen.feel.note'), choices(f, 'pressureFeel', ['low', 'medium', 'high'], 'pen.pressure.')),
        pressureRange(f, 'pressureMin', 'pen.pmin'),
        pressureRange(f, 'pressureMax', 'pen.pmax'),
        f.row(ps.t('pen.last'), ps.t('pen.last.note'), el('span', { class: 'value' }, lastLine()))),
      f.group(ps.t('settings.pen.lines'),
        f.row(ps.t('pen.smoothing'), ps.t('pen.smoothing.note'), choices(f, 'smoothing', ['off', 'low', 'medium', 'high'], 'pen.smoothing.')),
        f.row(ps.t('pen.ends'), ps.t('pen.ends.note'), choices(f, 'ends', ['off', 'short', 'long'], 'pen.ends.')),
        f.row(ps.t('pen.fine'), ps.t('pen.fine.note'), choices(f, 'fineTip', ['off', '3', '2', '1'], 'pen.fine.')),
        f.row(ps.t('pen.gaps'), ps.t('pen.gaps.note'), f.toggle('penGaps', ps.t('pen.gaps')))),
      f.group(ps.t('settings.pen.shapes'),
        f.row(ps.t('tool.snap'), ps.t('pen.snap.note'), f.toggle('perfectShapes', ps.t('tool.snap'))),
        f.row(ps.t('pen.symmetry'), ps.t('pen.symmetry.note'), f.select('symmetryAxis', ['v', 'h', 'both', 'k6', 'k8'].map((v) => [v, ps.t('pen.axis.' + v)]), ps.t('pen.symmetry')))),
      f.group(ps.t('mine.title'),
        f.row(ps.t('mine.yours') + ': ' + ps.t('mine.count', { n: ps.myBrushes.own().length, max: ps.myBrushes.MAX }), ps.t('mine.settings.note'),
          el('button', { class: 'btn line', onclick: () => ps.brushWindow.open(ps.myBrushes.own()[0] ? ps.myBrushes.own()[0].id : null) }, ps.t('mine.open')))),
      f.group(ps.t('tool.ghost'),
        f.row(ps.t('pen.ghostColour'), null, choices(f, 'ghostColour', ['blue', 'pen'], 'pen.ghostColour.')),
        f.row(ps.t('pen.ghostDetail'), ps.t('pen.ghostDetail.note'), choices(f, 'ghostDetail', ['all', 'big'], 'pen.ghostDetail.'))),
      f.group(ps.t('settings.pen.how'),
        f.row(ps.t('tool.curve'), ps.t('pen.how.curve'), null),
        f.row(ps.t('tool.select'), ps.t('pen.how.copy'), null),
        f.row(ps.t('tool.ghost'), ps.t('pen.how.ghost'), null),
        f.row(ps.t('settings.pen.undo'), ps.t('pen.how.undo'), null)),
    ],
  });
})();
