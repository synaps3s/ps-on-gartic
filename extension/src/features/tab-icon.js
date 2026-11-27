// Our icon on Gartic's browser tab, so you can see Ps On Gartic is on.

(() => {
  const ps = window.PsOnGartic;
  let watching = null;

  function ours() {
    let link = document.querySelector('link#ps-on-gartic-icon');
    if (!link) {
      link = document.createElement('link');
      link.id = 'ps-on-gartic-icon';
      link.rel = 'icon';
      link.type = 'image/png';
    }
    link.href = ps.favicon;
    return link;
  }

  function apply() {
    const on = ps.settings.get('tabIcon');
    const head = document.head;
    if (!head) return;
    if (watching) { watching.disconnect(); watching = null; }
    const mine = document.querySelector('link#ps-on-gartic-icon');
    if (!on) { if (mine) mine.remove(); return; }
    // the last icon in the page wins, and Gartic may add its own again later
    const put = () => { const link = ours(); if (head.lastElementChild !== link) head.append(link); };
    put();
    watching = new MutationObserver(put);
    watching.observe(head, { childList: true });
  }

  ps.on('settings', (k) => { if (k === 'tabIcon' || k === '*') apply(); });
  ps.on('start', apply);
})();
