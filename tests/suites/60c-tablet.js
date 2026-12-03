// pen/engine.js with the streams cheap tablets send: the tip lost for an instant mid-line,
// moves with no button between pen down and up

const { open } = require('../lib');

const paper = (g) => g.ps(() => { const r = document.querySelector('.draw .core').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
// Gartic's pieces so far: tool, size, points on screen
const pieces = (g) => g.ps(() => __g.data.map((d) => ({ tool: d[0], size: d[1], pts: d.slice(2) })));

// a pen through Chrome's own input. flicker: every nth point the tip is lost and back a few ms later;
// zero: every nth move comes with no button; touch: each pressed event followed by a touch at the
// tip, as Chrome sends a pen on a Windows touch screen
async function pen(g, pts, { flicker = 0, zero = 0, touch = false } = {}) {
  const cdp = await g.page.context().newCDPSession(g.page);
  const TOUCH = { mousePressed: 'touchStart', mouseMoved: 'touchMove', mouseReleased: 'touchEnd' };
  const send = async (type, [x, y], o = {}) => {
    const e = { type, x, y, button: 'left', buttons: 1, clickCount: 1, force: 0.5, pointerType: 'pen', ...o };
    await cdp.send('Input.dispatchMouseEvent', e);
    if (touch && (e.buttons || type === 'mouseReleased')) {
      await cdp.send('Input.dispatchTouchEvent', { type: TOUCH[type], touchPoints: type === 'mouseReleased' ? [] : [{ x, y, radiusX: 0.5, radiusY: 0.5, id: 1 }] });
    }
  };
  await send('mouseMoved', pts[0], { button: 'none', buttons: 0, force: 0 });
  await send('mousePressed', pts[0]);
  for (let i = 1; i < pts.length; i++) {
    if (flicker && i % flicker === 0) {
      await send('mouseReleased', pts[i], { buttons: 0, force: 0 });
      await send('mousePressed', pts[i]);
    } else if (zero && i % zero === 0) await send('mouseMoved', pts[i], { button: 'none', buttons: 0 });
    else await send('mouseMoved', pts[i]);
    await g.page.waitForTimeout(12);
  }
  await send('mouseReleased', pts[pts.length - 1], { buttons: 0, force: 0 });
  await cdp.detach();
}

// half a circle, left to right over the top
const arc = (p, cx, cy, r, n = 48) => Array.from({ length: n + 1 }, (_, i) => [p.x + cx - r * Math.cos(Math.PI * i / n), p.y + cy - r * Math.sin(Math.PI * i / n)]);

// Settings › Pen › whole lines through the pen's gaps: on for these; off (the first setting) is 1.0.4's way
const NO_PRESSURE = { 'ps-on-gartic:settings': JSON.stringify({ penPressure: false, penGaps: true }) };
const AS_FIRST = { 'ps-on-gartic:settings': JSON.stringify({ penPressure: false }) };

module.exports = {
  'a tablet that loses the tip for an instant mid-curve still draws one line, tapered only at its two ends': async (t) => {
    const g = t.page(await open({ storage: NO_PRESSURE }));
    const p = await paper(g);
    await pen(g, arc(p, 300, 380, 200));
    await g.page.waitForTimeout(1500);
    const clean = (await pieces(g)).length;
    await pen(g, arc(p, 800, 380, 200), { flicker: 5 });
    await g.page.waitForTimeout(2500);
    const all = await pieces(g);
    const flick = all.slice(clean);
    const sizes = flick.map((x) => x.size);
    t.ok(clean >= 3, 'the clean curve has its tapered ends (' + clean + ' pieces)');
    t.ok(flick.length <= clean + 1, 'the curve with the gaps is as many pieces as the clean one (' + flick.length + ' against ' + clean + ': ' + sizes.join(' ') + ')');
    t.ok(sizes.filter((s) => s === 12).length === 1, 'one stretch at full size in the middle, not one per gap: ' + sizes.join(' '));
  },

  'pen moves that come with no button between pen down and up keep the line going': async (t) => {
    const g = t.page(await open({ storage: NO_PRESSURE }));
    const p = await paper(g);
    const pts = arc(p, 500, 380, 220);
    await pen(g, pts, { zero: 4 });
    await g.page.waitForTimeout(2500);
    const xs = (await pieces(g)).flatMap((x) => x.pts.map((q) => q[0]));
    const end = pts[pts.length - 1][0];
    t.ok(xs.length && Math.max(...xs) >= end - 20, 'the line reaches the end of the curve (x ' + Math.round(Math.max(...xs, 0) - p.x) + ' of ' + Math.round(end - p.x) + ')');
  },

  'a real lift still ends the line: hovering draws nothing, and a touch far away starts its own line': async (t) => {
    const g = t.page(await open({ storage: NO_PRESSURE }));
    const p = await paper(g);
    const cdp = await g.page.context().newCDPSession(g.page);
    const send = (type, x, y, o = {}) => cdp.send('Input.dispatchMouseEvent',
      { type, x: p.x + x, y: p.y + y, button: 'left', buttons: 1, clickCount: 1, force: 0.5, pointerType: 'pen', ...o });
    const hover = (x, y) => send('mouseMoved', x, y, { button: 'none', buttons: 0, force: 0 });
    // a line, up, hovering down the paper, then a pause and a new line
    await hover(100, 100);
    await send('mousePressed', 100, 100);
    for (let x = 130; x <= 400; x += 30) { await send('mouseMoved', x, 100); await g.page.waitForTimeout(12); }
    await send('mouseReleased', 400, 100, { buttons: 0, force: 0 });
    for (let y = 120; y <= 300; y += 20) { await hover(400, y); await g.page.waitForTimeout(12); }
    await g.page.waitForTimeout(150);
    await send('mousePressed', 400, 300);
    for (let x = 430; x <= 700; x += 30) { await send('mouseMoved', x, 300); await g.page.waitForTimeout(12); }
    await send('mouseReleased', 700, 300, { buttons: 0, force: 0 });
    // a line, and at once a touch 250 px further on
    await hover(100, 500);
    await send('mousePressed', 100, 500);
    for (let x = 130; x <= 300; x += 30) { await send('mouseMoved', x, 500); await g.page.waitForTimeout(12); }
    await send('mouseReleased', 300, 500, { buttons: 0, force: 0 });
    await send('mousePressed', 550, 500);
    for (let x = 580; x <= 800; x += 30) { await send('mouseMoved', x, 500); await g.page.waitForTimeout(12); }
    await send('mouseReleased', 800, 500, { buttons: 0, force: 0 });
    await cdp.detach();
    await g.page.waitForTimeout(3000);
    const pts = (await pieces(g)).flatMap((x) => x.pts.map((q) => [q[0] - p.x, q[1] - p.y]));
    t.ok(pts.some((q) => q[1] > 250 && q[1] < 350) && pts.some((q) => q[0] > 700 && q[1] > 450), 'all four lines are there');
    t.ok(!pts.some((q) => q[1] > 130 && q[1] < 270), 'nothing drawn where the pen only hovered');
    t.ok(!pts.some((q) => q[1] > 450 && q[0] > 330 && q[0] < 520), 'nothing between the two quick lines far apart');
  },

  'quick strokes one after the other stay separate, even a few ms apart: back the other way, or beside': async (t) => {
    const g = t.page(await open({ storage: NO_PRESSURE }));
    const p = await paper(g);
    const cdp = await g.page.context().newCDPSession(g.page);
    const send = (type, x, y, o = {}) => cdp.send('Input.dispatchMouseEvent',
      { type, x: p.x + x, y: p.y + y, button: 'left', buttons: 1, clickCount: 1, force: 0.5, pointerType: 'pen', ...o });
    const stroke = async (x0, x1, y) => {
      await send('mousePressed', x0, y);
      const step = x1 > x0 ? 20 : -20;
      for (let x = x0 + step; step > 0 ? x <= x1 : x >= x1; x += step) { await send('mouseMoved', x, y); await g.page.waitForTimeout(10); }
      await send('mouseReleased', x1, y, { buttons: 0, force: 0 });
    };
    await send('mouseMoved', 150, 200, { button: 'none', buttons: 0, force: 0 });
    // hatching: right, then at once back left 25 px lower
    await stroke(150, 450, 200);
    await stroke(450, 150, 225);
    // side by side, all left to right: the next one starts back and lower
    await stroke(150, 300, 400);
    await stroke(270, 420, 420);
    await cdp.detach();
    await g.page.waitForTimeout(3000);
    const all = await pieces(g);
    const spans = (a, b) => all.some((x) => x.pts.some((q) => Math.abs(q[1] - p.y - a) < 6) && x.pts.some((q) => Math.abs(q[1] - p.y - b) < 6));
    t.ok(all.some((x) => x.pts.some((q) => Math.abs(q[1] - p.y - 225) < 6)), 'the strokes are there');
    t.ok(!spans(200, 225), 'no line from one hatching stroke to the next');
    t.ok(!spans(400, 420), 'nor between two strokes side by side');
  },

  'a special pen (brushes) through the same gaps is one stroke too': async (t) => {
    const g = t.page(await open({ storage: NO_PRESSURE }));
    await g.ps(() => { PsOnGartic.settings.set('brush', 'neon'); PsOnGartic.controls.setSize(12); });
    const p = await paper(g);
    await pen(g, arc(p, 300, 380, 200));
    await g.page.waitForTimeout(3000);
    const clean = (await pieces(g)).length;
    await pen(g, arc(p, 800, 380, 200), { flicker: 5 });
    await g.page.waitForTimeout(4000);
    const flick = (await pieces(g)).length - clean;
    t.ok(clean >= 2 && flick <= clean + 1, 'neon with the gaps: ' + flick + ' pieces, clean: ' + clean);
  },

  'a pen whose button stays missing is let go: the line ends, and hovering after it draws nothing': async (t) => {
    const g = t.page(await open({ storage: NO_PRESSURE }));
    const p = await paper(g);
    const cdp = await g.page.context().newCDPSession(g.page);
    const send = (type, x, y, o = {}) => cdp.send('Input.dispatchMouseEvent',
      { type, x: p.x + x, y: p.y + y, button: 'left', buttons: 1, clickCount: 1, force: 0.5, pointerType: 'pen', ...o });
    await send('mouseMoved', 100, 150, { button: 'none', buttons: 0, force: 0 });
    await send('mousePressed', 100, 150);
    for (let x = 130; x <= 400; x += 30) { await send('mouseMoved', x, 150); await g.page.waitForTimeout(12); }
    // no pen up ever comes: only moves with no button, down the paper
    for (let y = 170; y <= 500; y += 15) { await send('mouseMoved', 400, y, { button: 'none', buttons: 0, force: 0 }); await g.page.waitForTimeout(20); }
    await g.page.waitForTimeout(2000);
    const pts = (await pieces(g)).flatMap((x) => x.pts.map((q) => [q[0] - p.x, q[1] - p.y]));
    t.ok(pts.some((q) => q[0] > 380), 'the line is there');
    t.ok(!pts.some((q) => q[1] > 190), 'nothing drawn after the button went missing: ' + JSON.stringify(pts.filter((q) => q[1] > 190).slice(0, 3)));
    // the next line draws as usual
    const before = (await pieces(g)).length;
    await send('mousePressed', 600, 600);
    for (let x = 630; x <= 900; x += 30) { await send('mouseMoved', x, 600); await g.page.waitForTimeout(12); }
    await send('mouseReleased', 900, 600, { buttons: 0, force: 0 });
    await cdp.detach();
    await g.page.waitForTimeout(2000);
    const next = (await pieces(g)).slice(before).flatMap((x) => x.pts.map((q) => q[0] - p.x));
    t.ok(next.length && Math.max(...next) > 880, 'the next line draws as usual');
  },

  'the debug report says what the pen sends: touches by kind, tips lost and back, moves with no button': async (t) => {
    const g = t.page(await open({ storage: NO_PRESSURE }));
    const p = await paper(g);
    await pen(g, arc(p, 300, 380, 200), { flicker: 5 });
    await pen(g, arc(p, 800, 380, 200), { zero: 4 });
    await g.page.waitForTimeout(2500);
    const report = await g.ps(() => PsOnGartic.debug.report());
    const part = report.slice(report.indexOf('[pen]'));
    const n = (label) => +((part.match(new RegExp(label + ': (\\d+)')) || [])[1] || 0);
    t.ok(report.includes('[pen]'), 'a [pen] part');
    t.ok(/touches on the paper: pen \d+/.test(part), 'touches by kind: ' + (part.match(/touches on the paper: .*/) || [''])[0]);
    t.ok(n('tip lost and back') >= 5, 'tips lost and back: ' + n('tip lost and back'));
    t.ok(n('moves with no button') >= 5, 'moves with no button: ' + n('moves with no button'));
    t.ok(/last line: pen/.test(part), 'the last line\'s input');
  },

  'off at first, as in 1.0.4: every gap ends the line, and a move with no button too': async (t) => {
    const g = t.page(await open({ storage: AS_FIRST }));
    t.eq(await g.ps(() => PsOnGartic.settings.get('penGaps')), false, 'off at first');
    const p = await paper(g);
    await pen(g, arc(p, 300, 380, 200));
    await g.page.waitForTimeout(1500);
    const clean = (await pieces(g)).length;
    await pen(g, arc(p, 800, 380, 200), { flicker: 5 });
    await g.page.waitForTimeout(3000);
    const flick = (await pieces(g)).length - clean;
    t.ok(flick > clean * 3, 'each touch its own line, ends and all: ' + flick + ' pieces against ' + clean);
    const before = (await pieces(g)).length;
    const pts = arc(p, 500, 600, 150);
    await pen(g, pts, { zero: 4 });
    await g.page.waitForTimeout(2000);
    const xs = (await pieces(g)).slice(before).flatMap((x) => x.pts.map((q) => q[0]));
    t.ok(xs.length && Math.max(...xs) < pts[pts.length - 1][0] - 100, 'the line stops at the first move with no button');
  },

  'Settings › Pen has the switch': async (t) => {
    const g = t.page(await open({ storage: AS_FIRST }));
    await g.page.click('header.bar button[aria-label="Settings"]');
    await g.page.click('.nav-item:has-text("Pen")');
    const label = await g.ps(() => PsOnGartic.t('pen.gaps'));
    const sw = g.page.locator('.window .switch[aria-label="' + label + '"]');
    t.eq(await sw.getAttribute('aria-checked'), 'false', 'off');
    await sw.click();
    await g.page.waitForTimeout(200);
    t.eq(await g.ps(() => PsOnGartic.settings.get('penGaps')), true, 'on after a click');
  },

  'in Classic a pen that loses the tip is Gartic\'s: every touch still draws': async (t) => {
    const g = t.page(await open({ storage: { 'ps-on-gartic:settings': JSON.stringify({ mode: 'classic' }) } }));
    const p = await paper(g);
    const pts = arc(p, 500, 380, 220);
    await pen(g, pts, { flicker: 6 });
    await g.page.waitForTimeout(1500);
    const all = await pieces(g);
    const xs = all.flatMap((x) => x.pts.map((q) => q[0]));
    t.ok(all.length >= 7, 'one plain line per touch, as Gartic draws them (' + all.length + ')');
    t.ok(xs.length && Math.max(...xs) >= pts[pts.length - 1][0] - 20, 'to the end of the curve');
  },

  'a pen Chrome also sends as touches (Windows touch screens: Cintiq Pro, 2-in-1s) draws only our line': async (t) => {
    const g = t.page(await open({ storage: AS_FIRST }));
    const p = await paper(g);
    const a = arc(p, 300, 380, 200);
    await pen(g, a);
    await g.page.waitForTimeout(1500);
    const clean = (await pieces(g)).length;
    const b = arc(p, 800, 380, 200);
    await pen(g, b, { touch: true });
    await g.page.waitForTimeout(2500);
    const after = (await pieces(g)).slice(clean);
    // every point on the curve: none ahead of the smoothing, no line of Gartic's own from the touches
    const off = (list, cx) => Math.max(...list.flatMap((x) => x.pts).map((q) => Math.abs(Math.hypot(q[0] - (p.x + cx), q[1] - (p.y + 380)) - 200)));
    const was = off((await pieces(g)).slice(0, clean), 300), now = off(after, 800);
    t.ok(after.length === clean, 'as many pieces as without touches: ' + after.length + ' against ' + clean);
    t.ok(now <= was + 3, 'as close to the curve as without touches (' + Math.round(now) + ' px off, ' + Math.round(was) + ' without)');
    t.ok(await g.ps(() => PsOnGartic.penTouch.kept()) > 20, 'its touches kept from Gartic');
    t.ok(/touch events from the pen, kept from Gartic: [1-9]/.test(await g.ps(() => PsOnGartic.debug.report())), 'the report counts them');
  },

  'a finger still draws, as Gartic draws it': async (t) => {
    const g = t.page(await open({ storage: AS_FIRST }));
    const p = await paper(g);
    const cdp = await g.page.context().newCDPSession(g.page);
    const touch = (type, at) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [{ x: at[0], y: at[1], radiusX: 25, radiusY: 25, id: 1 }] : [] });
    const pts = arc(p, 500, 380, 200, 24);
    await touch('touchStart', pts[0]);
    for (const q of pts.slice(1)) { await touch('touchMove', q); await g.page.waitForTimeout(12); }
    await touch('touchEnd');
    await cdp.detach();
    await g.page.waitForTimeout(1000);
    const all = await pieces(g);
    const xs = all.flatMap((x) => x.pts.map((q) => q[0]));
    t.ok(all.length === 1 && Math.max(...xs) >= pts[pts.length - 1][0] - 5, 'one line to the end (' + all.length + ')');
    t.eq(await g.ps(() => PsOnGartic.penTouch.kept()), 0, 'nothing kept from Gartic');
  },
};
