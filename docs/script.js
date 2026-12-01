'use strict';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// The same icons as the extension (src/interface/icons.js)
const icons = {
  pen: '<g transform="rotate(45 12 12)"><path class="s" d="M10.7 1.5a.9.9 0 0 1 .9-.9h.8a.9.9 0 0 1 .9.9l.7 9.6H10z"/><rect class="t" x="9.6" y="11" width="4.8" height="3.5" rx=".6"/><path class="k" d="M9.6 14.5h4.8v1.8c0 2.9-1.1 5-2.4 6.8-1.3-1.8-2.4-3.9-2.4-6.8z"/></g>',
  ers: '<g transform="rotate(45 12 11)"><path class="s" d="M9 2.5h6a1.5 1.5 0 0 1 1.5 1.5v7.2h-9V4A1.5 1.5 0 0 1 9 2.5z"/><path class="t" d="M7.5 12h9v5.6a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2z"/></g><path class="lt" stroke-width="1.6" stroke-linecap="round" d="M10.5 21.2h10"/>',
  pointer: '<path class="s" d="M5 2 20 15 13 15 10 22Z"/>',
};
$$('[data-icon]').forEach((el) => {
  el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[el.dataset.icon]}</svg>`;
});


// Story: the classic screen fades out and screen-dark.png comes in as five pieces.
// Coordinates are on screen-dark.png scaled to 1000 x 571.
const parts = [
  ['paper', 53, 101, 730, 408],
  ['top', 0, 0, 1000, 68],
  ['left', 0, 68, 36, 474],
  ['right', 800, 68, 200, 474],
  ['bottom', 0, 542, 1000, 29],
];
const slices = {};
for (const [name, x, y, w, h] of parts) {
  const div = document.createElement('div');
  div.className = 'slice piece-' + name;
  Object.assign(div.style, {
    left: x / 10 + '%', top: (y / 571) * 100 + '%',
    width: w / 10 + '%', height: (h / 571) * 100 + '%',
  });
  const img = document.createElement('img');
  img.src = 'images/screen-dark.png';
  img.alt = '';
  Object.assign(img.style, {
    width: (1000 / w) * 100 + '%', height: (571 / h) * 100 + '%',
    left: (-x / w) * 100 + '%', top: (-y / h) * 100 + '%',
  });
  div.append(img);
  $('#pieces').append(div);
  slices[name] = div;
}

const lines = [
  ['01 / The notebook', 'A little cramped?', 'Here’s the actual game, before the studio opens.'],
  ['02 / Unfold the paper', 'Make some room.', 'The drawing stays where it is, the panels slide in around it.'],
  ['03 / The studio', 'Much better.', 'Same cat. Bigger paper. A whole new workspace.'],
];
const story = $('#story');
const scrub = $('#scrub');
let manual = false, raf = 0, lastPhase = -1;

function render(p) {
  p = clamp(p);
  const c = smooth((p - 0.12) / 0.28);
  $('#classic').style.opacity = 1 - c;
  $('#classic').style.transform = `scale(${1 - 0.12 * c})`;

  const paper = smooth((p - 0.14) / 0.3);
  slices.paper.style.opacity = paper;
  slices.paper.style.transform = `translate(${(1 - paper) * 12}%, ${(1 - paper) * 7}%) scale(${0.78 + 0.22 * paper})`;

  for (const [name, start, dx, dy] of [['top', 0.31, 0, -100], ['left', 0.42, -150, 0], ['right', 0.52, 110, 0], ['bottom', 0.66, 0, 160]]) {
    const a = smooth((p - start) / 0.25);
    slices[name].style.opacity = a;
    slices[name].style.transform = `translate(${dx * (1 - a)}%, ${dy * (1 - a)}%)`;
  }

  const phase = p < 0.25 ? 0 : p < 0.65 ? 1 : 2;
  if (phase !== lastPhase) {
    lastPhase = phase;
    [$('#stageKicker').textContent, $('#stageTitle').textContent, $('#stageText').textContent] = lines[phase];
  }
  scrub.value = Math.round(p * 1000);
}

function onScroll() {
  if (raf || manual || reduced) return;
  raf = requestAnimationFrame(() => {
    raf = 0;
    const rect = story.getBoundingClientRect();
    render(-rect.top / Math.max(1, story.offsetHeight - innerHeight));
  });
}
addEventListener('scroll', () => { manual = false; onScroll(); }, { passive: true });
addEventListener('resize', onScroll);
scrub.addEventListener('input', () => { manual = true; render(scrub.value / 1000); });
$('#replay').addEventListener('click', () => {
  manual = true;
  const start = performance.now();
  const tick = (t) => {
    const p = clamp((t - start) / 2400);
    render(p);
    if (p < 1 && manual) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
});
render(reduced ? 1 : 0);
onScroll();


// Looks. The Gartic tab only shows up once images/screen-gartic.png exists.
const captions = {
  dark: 'Dark, the one it starts with.',
  light: 'Light, with the grid on.',
  folded: 'Folded: both panels tucked away, all paper.',
  gartic: 'The Gartic look: Gartic’s own screen, with every tool inside. The first visit asks which one you want.',
};
const probe = new Image();
probe.onload = () => { $('[data-theme=gartic]').hidden = false; };
probe.src = 'images/screen-gartic.png';

$$('.theme-tabs button').forEach((b) => b.addEventListener('click', () => {
  const name = b.dataset.theme;
  $$('.theme-tabs button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  $('#themeMat').dataset.theme = name;
  $('#themeImage').src = `images/screen-${name}.png`;
  $('#themeImage').alt = name === 'gartic' ? 'Ps On Gartic in the Gartic look' : `Ps On Gartic, ${name} theme`;
  $('#themeCaption').textContent = captions[name];
}));


// The two canvases on the page are plain local drawing, not the extension.
function setupCanvas(canvas, opts) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  let active = false, last = null, history = [], hue = 0;

  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const old = document.createElement('canvas');
    old.width = canvas.width;
    old.height = canvas.height;
    old.getContext('2d').drawImage(canvas, 0, 0);
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(r.width * ratio);
    canvas.height = Math.round(r.height * ratio);
    ctx.drawImage(old, 0, 0, canvas.width, canvas.height);
    history = [];
  }
  new ResizeObserver(resize).observe(canvas);

  function pos(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) * canvas.width) / r.width,
      y: ((e.clientY - r.top) * canvas.height) / r.height,
      p: e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : 1,
    };
  }

  function remember() {
    if (!opts.history) return;
    history.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
    if (history.length > 18) history.shift();
  }

  function segment(a, b) {
    const style = opts.style();
    const scale = canvas.width / canvas.getBoundingClientRect().width;
    const width = style.size * scale * (0.35 + 0.65 * b.p);
    ctx.save();
    ctx.globalCompositeOperation = style.mode === 'ers' ? 'destination-out' : 'source-over';
    ctx.strokeStyle = style.mode === 'rainbow' ? `hsl(${(hue = (hue + 5) % 360)} 90% 50%)` : style.color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (style.mode === 'marker') ctx.globalAlpha = 0.35;
    if (style.mode === 'neon') { ctx.shadowColor = style.color; ctx.shadowBlur = width * 1.6; }
    const line = (x1, x2) => {
      ctx.beginPath();
      ctx.moveTo(x1, a.y);
      // a dot needs a line with some length
      ctx.lineTo(x2 + (x1 === x2 && a.y === b.y ? 0.05 : 0), b.y);
      ctx.stroke();
    };
    line(a.x, b.x);
    if (style.mirror) line(canvas.width - a.x, canvas.width - b.x);
    ctx.restore();
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !opts.enabled()) return;
    e.preventDefault();
    remember();
    active = true;
    canvas.setPointerCapture(e.pointerId);
    last = pos(e);
    segment(last, last);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!active) return;
    const events = e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e];
    for (const ev of events) {
      const next = pos(ev);
      segment(last, next);
      last = next;
    }
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, () => { active = false; last = null; });
  }

  return {
    undo() { if (history.length) ctx.putImageData(history.pop(), 0, 0); },
    clear() { remember(); ctx.clearRect(0, 0, canvas.width, canvas.height); },
    save() {
      const out = document.createElement('canvas');
      out.width = canvas.width;
      out.height = canvas.height;
      const c = out.getContext('2d');
      c.fillStyle = 'white';
      c.fillRect(0, 0, out.width, out.height);
      c.drawImage(canvas, 0, 0);
      const a = document.createElement('a');
      a.download = 'my-gartic-doodle.png';
      a.href = out.toDataURL();
      a.click();
    },
  };
}


// Doodling on the hero
let heroMode = 'off', heroColor = '#a72bdb';
setupCanvas($('#heroCanvas'), {
  enabled: () => heroMode !== 'off',
  style: () => ({ mode: heroMode, color: heroColor, size: heroMode === 'ers' ? 32 : 7 }),
});
function heroTool(mode) {
  heroMode = mode;
  $('#hero').classList.toggle('draw-mode', mode !== 'off');
  $$('[data-hero-tool]').forEach((b) => b.classList.toggle('active', b.dataset.heroTool === mode));
}
$$('[data-hero-tool]').forEach((b) => b.addEventListener('click', () => {
  heroTool(b.dataset.heroTool === heroMode ? 'off' : b.dataset.heroTool);
}));
$$('[data-color]').forEach((b) => b.addEventListener('click', () => {
  heroColor = b.dataset.color;
  $$('[data-color]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  heroTool('pen');
}));
addEventListener('keydown', (e) => { if (e.key === 'Escape') heroTool('off'); });


// Sketchbook
let brush = 'pen', mirror = false;
const play = setupCanvas($('#playCanvas'), {
  enabled: () => true,
  history: true,
  style: () => ({ mode: brush, color: $('#playColor').value, size: +$('#playSize').value, mirror }),
});
$$('[data-brush]').forEach((b) => b.addEventListener('click', () => {
  brush = b.dataset.brush;
  $$('[data-brush]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
}));
$('#mirror').addEventListener('click', () => {
  mirror = !mirror;
  $('#mirror').setAttribute('aria-pressed', String(mirror));
  $('#axis').hidden = !mirror;
});
$('#undo').addEventListener('click', () => play.undo());
$('#clear').addEventListener('click', () => play.clear());
$('#save').addEventListener('click', () => play.save());


// Fade the text blocks in as they scroll into view
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('visible');
    observer.unobserve(e.target);
  }), { threshold: 0.12 });
  $$('.reveal').forEach((el) => observer.observe(el));
} else {
  $$('.reveal').forEach((el) => el.classList.add('visible'));
}
