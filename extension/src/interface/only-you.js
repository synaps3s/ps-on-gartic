// A small window only you see (Document Picture-in-Picture, else a popup): capturing the tab or
// Chrome's window for the stream leaves it out. The screen on show fills it: the album the next
// page waiting in streamer mode (album-screen.js), a turn what you got while it's covered
// (features/turn-cover.js). One at a time: Chrome gives a page one such window.

(() => {
  const ps = window.PsOnGartic;
  let win = null, box = null, drawn = null, source = null;

  const css = (light) => `
    body { margin: 0; font: 15px/1.4 "Atkinson Hyperlegible Next", system-ui, sans-serif; background: ${light ? '#fafafa' : '#383838'}; color: ${light ? '#1b1b1b' : '#f1f1f1'}; }
    header { display: flex; align-items: center; gap: 8px; height: 38px; padding: 0 12px; background: ${light ? '#f0f0f0' : '#2c2c2c'}; font-weight: 700; font-size: 14px; }
    header span { margin-left: auto; font-weight: 400; opacity: .7; }
    main { padding: 10px 12px 12px; display: flex; flex-direction: column; gap: 8px; }
    .what { font-size: 13.5px; opacity: .8; }
    .pic { position: relative; width: 100%; aspect-ratio: 1516 / 848; background: #fff; border-radius: 3px; display: flex; align-items: center; justify-content: center; overflow: hidden; color: #1b1b1b; font-size: 18px; font-weight: 600; text-align: center; padding: 0 6%; box-sizing: border-box; }
    .pic img { width: 100%; height: 100%; object-fit: contain; display: block; }
    .pic.over img { position: absolute; inset: 0; opacity: .35; }
    .pic.over b { position: relative; }
    .row { display: flex; gap: 6px; }
    button { flex: 1; height: 34px; border-radius: 6px; font: inherit; font-size: 14px; cursor: pointer; border: 1px solid ${light ? '#bcbcbc' : '#474747'}; background: ${light ? '#fff' : '#262626'}; color: inherit; }
    button.main { background: ${light ? '#1b1b1b' : '#f1f1f1'}; color: ${light ? '#fff' : '#161616'}; border: 0; font-weight: 700; }
    button.quiet { flex: none; height: 30px; border: 0; background: none; text-decoration: underline; opacity: .8; font-size: 13px; }
    .empty { padding: 16px 12px; font-size: 13.5px; opacity: .8; }`;

  async function open() {
    if (win) return;
    try {
      win = window.documentPictureInPicture ? await window.documentPictureInPicture.requestWindow({ width: 420, height: 390 }) : window.open('', 'ps-on-gartic-stream', 'width=420,height=390');
    } catch (e) { ps.log.warn('only-you', 'Could not open the streamer window: ' + e.message); win = null; }
    if (!win) return;
    const d = win.document;
    d.title = ps.t('album.stream.window.title');
    const style = d.createElement('style');
    style.textContent = css(ps.themes.isLight());
    d.head.append(style);
    box = d.createElement('div');
    d.body.replaceChildren(box);
    win.addEventListener('pagehide', () => { win = null; box = null; ps.emit('only-you', false); });
    drawn = null;
    draw();
    ps.emit('only-you', true);
  }
  function close() {
    if (!win) return;
    const w = win;
    win = null; box = null;
    w.close();
    ps.emit('only-you', false);
  }

  // source: { key() -> what's in it as a string, nodes(n, doc) -> its parts }
  function draw() {
    if (!box) return;
    const key = source ? source.key() : '';
    if (key === drawn) return;
    drawn = key;
    const d = box.ownerDocument;
    const n = (tag, cls, ...kids) => { const x = d.createElement(tag); if (cls) x.className = cls; x.append(...kids.filter((k) => k !== null && k !== undefined)); return x; };
    box.replaceChildren(...(source ? source.nodes(n, d) : [n('header', null, ps.t('album.stream.onlyYou')), n('div', 'empty', ps.t('onlyYou.nothing'))]));
  }

  ps.onlyYou = {
    open, close, draw,
    toggle: () => (win ? close() : open()),
    isOpen: () => !!win,
    use(src) { if (source !== src) { source = src; drawn = null; } draw(); },
    drop(src) { if (source === src) { source = null; drawn = null; draw(); } },
  };
})();
