// features/album-movie.js: the album as a video or a GIF, or Gartic's own file

const { open } = require('../lib');
const { fakeBook, LINE } = require('./97-album');

const ALBUM = [
  { id: 0, user: { id: 1, nick: 'sad', avatar: 3 }, type: 2, active: true, data: 'a cat riding a motorbike' },
  { id: 1, user: { id: 2, nick: 'esprit', avatar: 5 }, type: 1, active: true, data: null },
  { id: 2, user: { id: 3, nick: 'bot', avatar: 7 }, type: 2, active: true, data: 'a dog on a scooter, very fast' },
];
async function album(g, ended) {
  await g.ps((a) => new Function('return ' + a[0])()(a[1]), [fakeBook.toString(), {}]);
  await g.page.waitForTimeout(700);
  await g.ps(([pages, line, end]) => {
    Object.assign(__data, { bookNum: 0, bookAutomatic: true, bookAuthor: { id: 1, nick: 'sad' } });
    for (const p of pages) { __page({ ...p, load: true }); __page({ ...p, data: p.type === 1 ? [line, [1, 8, ['#d5475b', 30, 10], 600, 300, 80, 40, 80, -40, 60, 30]] : p.data }); }
    if (end) __page({});
  }, [ALBUM, LINE, ended]);
  await g.page.waitForTimeout(800);
}

module.exports = {
  'the album read: sentences and drawings, who made them, in order': async (t) => {
    const g = t.page(await open());
    await album(g, true);
    const a = await g.ps(() => { const d = PsOnGartic.albumMovie.album(); return { n: d.pages.length, kinds: d.pages.map((p) => (p.pieces ? 'drawing' : 'text')), who: d.pages.map((p) => p.nick), ended: d.ended, seconds: PsOnGartic.albumMovie.timeline(d.pages).length }; });
    t.eq(a, { n: 3, kinds: ['text', 'drawing', 'text'], who: ['sad', 'esprit', 'bot'], ended: true, seconds: 9.6 }, 'three pages, about ten seconds');
  },

  'a GIF: Chrome reads it back, many frames, the album\'s length': async (t) => {
    const g = t.page(await open());
    await album(g, true);
    const r = await g.ps(async () => {
      const blob = await PsOnGartic.albumMovie.gif(PsOnGartic.albumMovie.album());
      const dec = new ImageDecoder({ data: await blob.arrayBuffer(), type: 'image/gif' });
      await dec.tracks.ready;
      const n = dec.tracks.selectedTrack.frameCount;
      const first = await dec.decode({ frameIndex: 0 });
      const mid = await dec.decode({ frameIndex: Math.floor(n / 2) });
      let ms = 0;
      for (let i = 0; i < n; i++) ms += (await dec.decode({ frameIndex: i })).image.duration / 1000;
      // the first frame: the violet desk in the corner, the white card in the middle
      const c = new OffscreenCanvas(640, 360), x = c.getContext('2d');
      x.drawImage(first.image, 0, 0);
      const corner = [...x.getImageData(4, 350, 1, 1).data].slice(0, 3), card = [...x.getImageData(320, 300, 1, 1).data].slice(0, 3);
      return { type: blob.type, kb: Math.round(blob.size / 1024), n, w: first.image.displayWidth, h: first.image.displayHeight, ms: Math.round(ms), corner, card, midW: mid.image.displayWidth };
    });
    t.eq([r.type, r.w, r.h, r.midW], ['image/gif', 640, 360, 640], 'a 640 x 360 GIF');
    t.ok(r.n > 10, r.n + ' frames, ' + r.kb + ' KB');
    t.ok(Math.abs(r.ms - 9600) < 400, 'as long as the album: ' + r.ms + ' ms');
    t.ok(r.corner[2] > r.corner[1] + 40, 'the violet desk: ' + r.corner);
    t.ok(r.card.every((v) => v > 230), 'the white card: ' + r.card);
  },

  'a video: recorded as the album plays': async (t) => {
    const g = t.page(await open());
    await album(g, true);
    const r = await g.ps(async () => {
      const blob = await PsOnGartic.albumMovie.video(PsOnGartic.albumMovie.album());
      return { type: blob.type, kb: Math.round(blob.size / 1024), wanted: PsOnGartic.albumMovie.videoType() };
    });
    t.ok(/^video\/(mp4|webm)$/.test(r.type), 'a video: ' + r.type + ' (' + r.wanted + ')');
    t.ok(r.kb > 20, r.kb + ' KB');
  },

  'Save the album: video, GIF, and Gartic\'s own file once the album is over': async (t) => {
    const g = t.page(await open());
    await album(g, false);
    await g.page.click('.al-opts .btn:has-text("Save the album")');
    await g.page.waitForTimeout(300);
    t.eq(await g.page.locator('.window .movie-choice').count(), 3, 'three ways');
    t.ok(await g.page.locator('.window .movie-choice:has-text("Gartic\'s file")').isDisabled(), 'Gartic\'s file: not before the end');
    t.ok((await g.page.locator('.window').innerText()).includes('shown so far'), 'the pages so far');
    await g.page.keyboard.press('Escape');
    await g.ps(() => __page({}));
    await g.page.waitForTimeout(600);
    await g.page.click('.al-opts .btn:has-text("Save the album")');
    await g.page.waitForTimeout(300);
    t.ok(await g.page.locator('.window .movie-choice:has-text("Gartic\'s file")').isEnabled(), 'at the end: Gartic\'s file too');
  },
};
