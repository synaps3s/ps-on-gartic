// pen/brushes.js: textures that stay one piece per stroke

const { open } = require('../lib');

const fakeReact = () => {
  const props = {
    data: [],
    setData(fn) { props.data = fn(props.data); },
    emit(d, v) { const ws = new EventTarget(); Object.setPrototypeOf(ws, WebSocket.prototype); Object.defineProperty(ws, 'readyState', { value: 1 }); ws.send('42[2,7,' + JSON.stringify({ t: 0, d, v }) + ']'); },
  };
  document.querySelector('.drawingContainer canvas').__reactFiber$test = { memoizedProps: props, return: null };
  window.__props = props;
};


// one stroke with a brush: the fill pieces it made and how many pixels they cover
async function strokeWith(t, brush) {
  const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ brush, ends: 'off', smoothing: 'off' }) } }));
  await g.ps((s) => new Function('return ' + s)()(), fakeReact.toString());
  await g.ps(() => PsOnGartic.controls.setSize(20));
  const p = await g.ps(() => { const pp = PsOnGartic.pen.paper(); return { l: pp.rect.left, t: pp.rect.top, u: pp.unit }; });
  await g.page.mouse.move(p.l + 200 * p.u, p.t + 300 * p.u);
  await g.page.mouse.down();
  for (let i = 1; i <= 20; i++) await g.page.mouse.move(p.l + (200 + i * 30) * p.u, p.t + (300 + Math.sin(i / 3) * 80) * p.u);
  await g.page.mouse.up();
  await g.page.waitForTimeout(1500);
  const r = await g.ps(() => {
    const fills = __props.data.filter((x) => x[0] === 8);
    let px = 0;
    for (const f of fills) for (let i = 3; i < f.length; i += 5) px += f[i + 2];
    return { pieces: fills.length, px, ops: [...new Set(fills.map((f) => f[2][1]))] };
  });
  await g.close();
  return r;
}

module.exports = {
  'manga brushes: lines apart are pieces apart, the mesh and the screentone one piece, speed lines five, no veil': async (t) => {
    const r = {};
    for (const b of ['marker', 'mangaHatch', 'mesh', 'tone', 'speed']) r[b] = await strokeWith(t, b);
    t.ok(r.mangaHatch.pieces > 5, 'hatching: each line its own piece (' + r.mangaHatch.pieces + ')');
    t.ok(r.mangaHatch.px < r.marker.px * 2.6 / 1.6 * 0.5, 'hatching: lines only, no edge (' + r.mangaHatch.px + ' px)');
    t.ok(r.mesh.pieces <= 2 && r.tone.pieces <= 2, 'mesh and screentone: one or two pieces (' + r.mesh.pieces + ', ' + r.tone.pieces + ')');
    t.eq(r.speed.pieces, 5, 'speed lines: five');
    for (const b of ['mangaHatch', 'mesh', 'speed']) t.eq(r[b].ops, [10], b + ': one opacity, no veil under it');
  },

  'Sumi: a full body in one piece, at most a dozen dry streaks besides': async (t) => {
    const r = await strokeWith(t, 'sumi');
    t.ok(r.pieces >= 1 && r.pieces <= 13, 'pieces: ' + r.pieces);
    t.eq(r.ops, [10], 'full ink, no veil');
  },

  'the veil under pencil, charcoal and dry brush: Gartic\'s lowest opacity': async (t) => {
    for (const b of ['pencil', 'charcoal', 'bristle']) {
      const r = await strokeWith(t, b);
      t.ok(r.ops.includes(1), b + ': its veil at 10% (' + r.ops.join(', ') + ')');
    }
  },

  'hatching, cross-hatching and dot screen: one piece a stroke, with holes in it': async (t) => {
    const results = {};
    for (const brush of ['marker', 'hatch', 'cross', 'dots']) {
      const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ brush, ends: 'off', smoothing: 'off' }) } }));
      await g.ps((s) => new Function('return ' + s)()(), fakeReact.toString());
      await g.ps(() => PsOnGartic.controls.setSize(20));
      const p = await g.ps(() => { const pp = PsOnGartic.pen.paper(); return { l: pp.rect.left, t: pp.rect.top, u: pp.unit }; });
      await g.page.mouse.move(p.l + 200 * p.u, p.t + 300 * p.u);
      await g.page.mouse.down();
      for (let i = 1; i <= 20; i++) await g.page.mouse.move(p.l + (200 + i * 30) * p.u, p.t + (300 + Math.sin(i / 3) * 80) * p.u);
      await g.page.mouse.up();
      await g.page.waitForTimeout(1500);
      results[brush] = await g.ps(() => {
        const fills = __props.data.filter((x) => x[0] === 8);
        let px = 0;
        for (const f of fills) for (let i = 3; i < f.length; i += 5) px += f[i + 2];
        return { pieces: fills.length, px };
      });
      await g.close();
    }
    for (const b of ['hatch', 'cross', 'dots']) {
      t.ok(results[b].pieces <= 2, b + ': one or two pieces (' + results[b].pieces + ')');
      // the marker is 1.6 times the size, these 2.6: as solid, they'd cover about 2.6 / 1.6 as much
      const solid = results.marker.px * 2.6 / 1.6;
      t.ok(results[b].px < solid * 0.85 && results[b].px > solid * 0.2, b + ': holes in it (' + results[b].px + ' of about ' + Math.round(solid) + ' px)');
    }
  },
};
