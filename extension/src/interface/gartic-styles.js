// Styles of the Gartic look (interface/gartic-look.js): Gartic's measures and colours, read from its
// page and written here our own way. Gartic's fonts ("Black", "Bold", "ico") and pictures
// (/images/...) are the ones its page already loads, from its own site; the moderator's site hasn't
// the texture, there it comes from garticphone.com (gartic/mod.js). --k scales it all.

(() => {
  const texture = 'url(' + window.PsOnGartic.modPage.texture + ')';
  window.PsOnGartic.styles.garticLook = `
  .gk {
    --gk-desk: none;
    --gk-box: rgba(94, 24, 51, .6); --gk-edge: rgba(255, 110, 153, .3); --gk-ring: rgba(94, 24, 51, .6);
    --gk-tool-edge: #cd4e75; --gk-tool-ring: #671634; --gk-glyph: rgba(255, 142, 175, .6); --gk-glyph-hover: #ff8eaf; --gk-text: #ffffff;
    --gk-accent: #ff8eaf; --gk-accent-soft: rgba(255, 141, 174, .6); --gk-ring2: #671634;
    --gk-book: #301a6b; --gk-book-edge: #170557; --gk-head: #5322a0; --gk-head-edge: #683dd1; --gk-prompt: #5bffb6; --gk-stroke: #1b0055;
    --gk-font: "Bold", "Nunito", var(--font);
    --gk-black: "Black", "Nunito", var(--font);
    position: absolute; inset: 0; pointer-events: none !important; font-family: var(--gk-font); color: var(--gk-text);
  }
  .gk > * { position: absolute; }
  .gk button { font-family: inherit; color: inherit; cursor: pointer; }
  .gk .hidden { display: none !important; }
  .gk .icon { width: calc(var(--k) * 24px); height: calc(var(--k) * 24px); }
  .gk.themed { --gk-tool-edge: var(--gk-edge); --gk-tool-ring: var(--gk-ring); --gk-glyph-hover: var(--gk-text); --gk-book-edge: var(--gk-stroke); }

  /* the desk: Gartic's own on the drawing page, under its texture; a theme of yours colours it, texture and all */
  .ps.gk-on:not(.bg-desk):not(.bg-all) .mask {
    background: ${texture} center / cover no-repeat fixed, linear-gradient(215deg, #991050 0%, #e74d4e 85%) fixed;
  }
  .ps.gk-on.gk-themed:not(.bg-desk):not(.bg-all) .mask {
    background: ${texture} center / cover no-repeat fixed, linear-gradient(215deg, var(--gk-desk-dark) 0%, var(--gk-desk-colour) 85%) fixed;
  }
  /* a theme's picture that doesn't cover the desk (fit, tile, a video, a link that didn't load): Gartic's desk and texture round it */
  .ps.gk-on.bg-desk .mask, .ps.gk-on.bg-all .mask {
    background: var(--theme-image) center / var(--theme-size) var(--theme-repeat) fixed, ${texture} center / cover no-repeat fixed,
      linear-gradient(215deg, var(--gk-desk-dark, var(--desk)) 0%, var(--gk-desk-colour, var(--desk)) 85%) fixed;
  }
  /* Garticverse's skin (interface/gartic-look.js skin()) */
  .ps.gk-on.gk-skinned:not(.bg-desk):not(.bg-all) .mask {
    background-color: var(--gk-skin-colour); background-image: var(--gk-skin-image); background-size: cover; background-position: center; background-repeat: no-repeat; background-attachment: fixed;
  }
  .gk.skinned { --gk-glyph-hover: var(--gk-text); --gk-book-edge: var(--gk-stroke); --gk-tool-ring: var(--gk-ring); }
  .gk.themed, .gk.skinned { --gk-accent: var(--gk-glyph); --gk-accent-soft: var(--gk-edge); --gk-ring2: var(--gk-ring); }
  .ps.gk-on .mask.turn-desk { background: var(--gk-inside, #301a6b) !important; }
  .ps.gk-on .paper-edge { box-shadow: none; }
  .gk-frame {
    border: calc(var(--k) * 4px) solid rgba(29, 29, 27, .15); border-radius: calc(var(--k) * 12px);
    box-shadow: inset 0 calc(var(--k) * 2px) 0 rgba(255, 255, 255, .15), 0 calc(var(--k) * 3px) 0 rgba(255, 255, 255, .15);
  }

  /* boxes as Gartic's: palette, tools, the row under the notebook */
  .gk-box {
    pointer-events: auto; border-radius: calc(var(--k) * 9px); background: var(--gk-box);
    border: calc(var(--k) * 2px) solid var(--gk-edge); box-shadow: 0 0 0 calc(var(--k) * 3px) var(--gk-ring);
  }
  .gk-col { display: flex; flex-direction: column; align-items: stretch; justify-content: flex-start; gap: calc(var(--k) * 22px); }
  .gk-col > .gk-box { flex: none; }

  /* a tool, as Gartic draws them: its border, its ring, a lighter inside when picked */
  .gk-tool {
    position: relative; display: flex; align-items: center; justify-content: center; padding: 0;
    width: calc(var(--k) * 46px); height: calc(var(--k) * 50px); box-sizing: content-box; background: transparent;
    border: calc(var(--k) * 2px) solid var(--gk-tool-edge); box-shadow: 0 0 0 calc(var(--k) * 2px) var(--gk-tool-ring); border-radius: calc(var(--k) * 7px);
    color: var(--gk-glyph);
  }
  .gk-tool::before { content: ""; position: absolute; inset: calc(var(--k) * 2px); border-radius: calc(var(--k) * 4px); }
  .gk-tool:hover { border-color: var(--gk-glyph-hover); color: var(--gk-glyph-hover); }
  .gk-tool:hover::before { background: rgba(216, 216, 216, .1); }
  .gk-tool.on, .gk-tool.open, .gk-tool:active { border-color: #ffffff; color: #ffffff; }
  .gk-tool.on::before, .gk-tool.open::before, .gk-tool:active::before { background: rgba(216, 216, 216, .31); }
  .gk-tool:disabled { opacity: .5; cursor: default; }
  .gk-tool:disabled:hover { border-color: var(--gk-tool-edge); color: var(--gk-glyph); }
  .gk-tool:disabled::before { background: none; }
  .gk-tool > * { position: relative; }
  .gk-tool .icon { width: calc(var(--k) * 26px); height: calc(var(--k) * 26px); }
  .gk-tool .icon .s, .gk-tool .icon .t, .gk-tool .icon .k { fill: currentColor; }
  .gk-tool .icon .t { opacity: .55; }
  .gk-tool .icon .ls, .gk-tool .icon .lt, .gk-tool .icon .kl { stroke: currentColor; }
  .gk-glyph { font-family: ico; font-style: normal; font-size: calc(var(--k) * 27px); line-height: 1; speak: never; }
  .gk-key {
    position: absolute !important; top: calc(var(--k) * -7px); right: calc(var(--k) * -7px); min-width: calc(var(--k) * 15px); height: calc(var(--k) * 15px);
    padding: 0 calc(var(--k) * 3px); border-radius: calc(var(--k) * 8px); background: #ffffff; color: #201255;
    font-family: var(--gk-black); font-size: calc(var(--k) * 10px); line-height: calc(var(--k) * 15px); text-align: center;
  }

  /* the turn, who has finished, what's being sent */
  .gk-counter { display: flex; flex-direction: column; align-items: center; gap: calc(var(--k) * 6px); }
  .gk-step { font-family: var(--gk-black); font-size: calc(var(--k) * 46px); line-height: 1; color: #ffffff; text-shadow: 0 calc(var(--k) * 3px) 0 rgba(0, 0, 0, .25); }
  .gk-ready {
    display: flex; align-items: center; gap: calc(var(--k) * 8px); height: calc(var(--k) * 32px); padding: 0 calc(var(--k) * 16px) 0 calc(var(--k) * 4px);
    border-radius: calc(var(--k) * 16px); background: #ffffff; color: var(--gkp-ink, #c8335a); box-shadow: 0 calc(var(--k) * 3px) 0 rgba(0, 0, 0, .2);
    font-family: var(--gk-black); font-size: calc(var(--k) * 17px);
  }
  .gk-ready-icon { display: flex; align-items: center; justify-content: center; width: calc(var(--k) * 26px); height: calc(var(--k) * 26px); border-radius: 50%; border: calc(var(--k) * 2px) solid var(--gkp-ink, #c8335a); }
  .gk-ready-icon .icon { width: calc(var(--k) * 16px); height: calc(var(--k) * 16px); }
  .gk-ready-icon .icon .s, .gk-ready-icon .icon .t { fill: var(--gkp-ink, #c8335a); }
  .gk-ready-icon .icon .ls, .gk-ready-icon .icon .lt { stroke: var(--gkp-ink, #c8335a); }
  .gk-sent { pointer-events: auto; }
  .gk-sent .sending { margin: 0; padding: 0; flex-direction: column; gap: calc(var(--k) * 4px); font-family: var(--gk-font); font-size: calc(var(--k) * 12px); color: rgba(255, 255, 255, .85); }
  .gk-sent .meter i { width: calc(var(--k) * 6px); height: calc(var(--k) * 12px); background: var(--gk-ring); }
  .gk-sent .meter i.used { background: #ffffff; }

  /* Gartic's clock: a dark round, a pie that empties, green to red; no time limit: its padlock */
  .gk-clock { display: flex; flex-direction: column; align-items: center; }
  .gk-dial { position: relative; width: calc(var(--k) * 66px); height: calc(var(--k) * 66px); border-radius: 50%; background: rgba(0, 0, 0, .3); display: flex; align-items: center; justify-content: center; }
  .gk-pie {
    width: calc(var(--k) * 56px); height: calc(var(--k) * 56px); border-radius: 50%; border: calc(var(--k) * 3px) solid #ffffff; box-sizing: border-box;
    background: conic-gradient(var(--tint, #ffffff) calc(var(--left, 0) * 360deg), transparent 0);
  }
  .gk-clock.lock .gk-pie { background: url(/images/padlock_time.svg) center / auto calc(var(--k) * 28px) no-repeat; }
  .gk-time { margin: calc(var(--k) * 6px) 0 0; font-family: var(--gk-black); font-size: calc(var(--k) * 18px); color: #ffffff; }

  /* the notebook round the paper: Gartic's frame, header and rings; the paper itself is Gartic's */
  .gk-book {
    border-radius: calc(var(--k) * 14px); border: calc(var(--k) * 2px) solid var(--gk-book-edge); box-sizing: border-box;
    background: var(--gk-book); box-shadow: inset 0 0 0 calc(var(--k) * 2px) var(--gk-head), 0 calc(var(--k) * 6px) 0 rgba(0, 0, 0, .25);
    -webkit-mask: linear-gradient(#000 0 0) top / 100% calc(var(--k) * 86px) no-repeat,
      linear-gradient(#000 0 0) left / calc(var(--k) * 8px) 100% no-repeat, linear-gradient(#000 0 0) right / calc(var(--k) * 8px) 100% no-repeat,
      linear-gradient(#000 0 0) bottom / 100% calc(var(--k) * 26px) no-repeat;
    -webkit-mask-composite: source-over;
  }
  .gk-head {
    position: absolute; left: 0; right: 0; top: 0; height: calc(var(--k) * 84px); pointer-events: auto;
    display: flex; align-items: flex-end; gap: calc(var(--k) * 10px); padding: 0 calc(var(--k) * 14px) calc(var(--k) * 9px);
    background: var(--gk-head); border-radius: calc(var(--k) * 12px) calc(var(--k) * 12px) 0 0;
    box-shadow: inset 0 0 0 calc(var(--k) * 2px) var(--gk-head-edge); border-bottom: calc(var(--k) * 4px) solid rgba(22, 8, 57, .5);
  }
  .gk-pages {
    position: absolute; left: calc(var(--k) * 8px); right: calc(var(--k) * 8px); top: calc(var(--k) * 84px + var(--paper-h, 0px)); height: calc(var(--k) * 18px);
    border-radius: 0 0 calc(var(--k) * 12px) calc(var(--k) * 12px); border-bottom: calc(var(--k) * 2px) solid #160c30;
    background: repeating-linear-gradient(to bottom, #ffffff 0 calc(var(--k) * 2px), #c4c4c4 calc(var(--k) * 2px) calc(var(--k) * 4px));
  }
  .gk-rings {
    pointer-events: none;
    background: url(/images/ringLeft.png) left center / contain no-repeat, url(/images/ringRight.png) right center / contain no-repeat;
  }
  .gk-head-side { display: flex; align-items: center; gap: calc(var(--k) * 4px); flex: none; min-width: calc(var(--k) * 90px); }
  .gk-head-side.right { justify-content: flex-end; padding-left: var(--guest-end, 0px); }
  .gk-icon, .gk-head-side .btn {
    display: flex; align-items: center; justify-content: center; width: calc(var(--k) * 38px); height: calc(var(--k) * 38px); padding: 0;
    border: 0; border-radius: calc(var(--k) * 8px); background: transparent; color: #ffffff;
  }
  .gk-icon:hover, .gk-head-side .btn:hover { background: rgba(255, 255, 255, .12); }
  .gk-head-side .btn:disabled { opacity: .4; }
  .gk-icon .icon, .gk-head-side .btn .icon { width: calc(var(--k) * 26px); height: calc(var(--k) * 26px); }
  .gk-icon .icon .s, .gk-icon .icon .t, .gk-icon .icon .k, .gk-head-side .icon .s, .gk-head-side .icon .t, .gk-head-side .icon .k { fill: #ffffff; }
  .gk-icon .icon .ls, .gk-icon .icon .lt, .gk-head-side .icon .ls, .gk-head-side .icon .lt { stroke: #ffffff; }
  .gk-center { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; gap: calc(var(--k) * 2px); }
  .gk-title, .gk-head .prompt-main {
    text-shadow: var(--gk-stroke) 2px 0 0, var(--gk-stroke) 1.76px .96px 0, var(--gk-stroke) 1.08px 1.68px 0, var(--gk-stroke) .14px 2px 0,
      var(--gk-stroke) -.83px 1.82px 0, var(--gk-stroke) -1.6px 1.2px 0, var(--gk-stroke) -1.98px .28px 0, var(--gk-stroke) -1.87px -.7px 0,
      var(--gk-stroke) -1.31px -1.51px 0, var(--gk-stroke) -.42px -1.96px 0, var(--gk-stroke) .57px -1.92px 0, var(--gk-stroke) 1.42px -1.41px 0, var(--gk-stroke) 1.92px -.56px 0;
  }
  .gk-title { font-family: var(--gk-black); font-size: calc(var(--k) * 16px); letter-spacing: .1em; text-transform: uppercase; color: var(--gk-prompt); max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .gk-head.two .prompt-main { color: #ffffff; font-size: calc(var(--k) * 22px); letter-spacing: .02em; -webkit-line-clamp: 1; }
  .gk-prompt { align-self: stretch; min-width: 0; display: flex; justify-content: center; }
  .gk-prompt .prompt { flex: 1; min-width: 0; justify-content: center; gap: calc(var(--k) * 8px); padding: 0; }
  .gk-prompt .prompt-text { min-width: 0; text-align: center; }
  .gk-prompt .prompt-main {
    font-family: var(--gk-black); font-size: calc(var(--k) * 19px); letter-spacing: .1em; text-transform: uppercase; color: var(--gk-prompt);
    display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; line-height: 1.25;
  }
  .gk-prompt .prompt-main.covered { color: #ffffff; }
  .gk-prompt .prompt-sub { color: rgba(255, 255, 255, .8); font-family: var(--gk-font); font-size: calc(var(--k) * 13px); }
  .gk-prompt .muted { color: rgba(255, 255, 255, .75); }
  .gk-prompt .btn { color: #ffffff; border-color: rgba(255, 255, 255, .5); background: rgba(22, 8, 57, .35); }

  /* left: Gartic's palette box */
  .gk-colours { display: flex; flex-direction: column; align-items: stretch; padding: calc(var(--k) * 10px) calc(var(--k) * 8px); min-height: 0; }
  .gk-palettes {
    height: calc(var(--k) * 26px); margin-bottom: calc(var(--k) * 9px); border-radius: calc(var(--k) * 4px);
    border: 1px solid var(--gk-accent-soft); background: transparent; color: var(--gk-accent); text-transform: uppercase;
    font-size: calc(var(--k) * 11px); letter-spacing: .08em;
  }
  .gk-palettes:hover { color: #ffffff; border-color: #ffffff; }
  .gk-sw-sizes { display: grid; grid-template-columns: 1fr 1fr; gap: calc(var(--k) * 6px); margin-bottom: calc(var(--k) * 6px); }
  .gk-sw-size {
    display: flex; align-items: center; justify-content: center; height: calc(var(--k) * 22px); padding: 0;
    border: 1px solid var(--gk-accent-soft); border-radius: calc(var(--k) * 4px); background: transparent;
  }
  .gk-sw-size .icon { width: calc(var(--k) * 15px); height: calc(var(--k) * 15px); }
  .gk-sw-size .icon .ls { stroke: var(--gk-accent); }
  .gk-sw-size:hover:not(:disabled) { border-color: #ffffff; }
  .gk-sw-size:hover:not(:disabled) .icon .ls { stroke: #ffffff; }
  .gk-sw-size:disabled { opacity: .35; cursor: default; }
  /* the whole palette at once: gartic-look.js works out the columns and the swatch (--sw) */
  .gk-swatches, .gk-marks {
    display: grid; grid-template-columns: repeat(var(--sw-cols, 5), var(--sw, calc(var(--k) * 19px))); justify-content: space-between; gap: var(--sw-gap, 3px);
    min-height: 0; padding: calc(var(--k) * 3px); margin: calc(var(--k) * -3px);
  }
  .gk-swatches {
    max-height: var(--sw-room, none); overflow-y: auto;
    scrollbar-width: thin; scrollbar-color: var(--gk-accent-soft) transparent;
  }
  .gk-marks.hidden, .gk-colours hr.hidden { display: none; }
  .gk-swatch {
    position: relative; width: var(--sw, calc(var(--k) * 19px)); height: var(--sw, calc(var(--k) * 19px)); padding: 0;
    border: max(1px, calc(var(--k) * 1.5px)) solid rgb(67, 17, 31); border-radius: calc(var(--k) * 3px);
  }
  .gk-swatch:hover { z-index: 1; border-color: #ffffff; }
  .gk-swatch.on { z-index: 2; box-shadow: 0 0 0 calc(var(--k) * 2px) #ffffff; }
  .gk-colours hr { width: 100%; border: 0; border-top: calc(var(--k) * 2px) solid var(--gk-accent-soft); margin: calc(var(--k) * 9px) 0; }
  .gk-now { height: calc(var(--k) * 52px); padding: 0; border: calc(var(--k) * 2px) solid var(--gkp-line, rgb(67, 17, 31)); border-radius: calc(var(--k) * 5px); box-shadow: inset 0 0 0 calc(var(--k) * 2px) rgba(255, 255, 255, .15); }
  .gk-now.open { box-shadow: 0 0 0 calc(var(--k) * 2px) #ffffff; }

  /* left, under it: the paper's view; right: Gartic's tools, then ours */
  .gk-view, .gk-tools {
    display: grid; grid-template-columns: repeat(2, auto); justify-content: space-between; gap: calc(var(--k) * 16px) 0;
    padding: calc(var(--k) * 13px) calc(var(--k) * 13px);
  }
  .gk-tool.small { height: calc(var(--k) * 40px); }
  .gk-levels {
    grid-column: 1 / -1; height: calc(var(--k) * 22px); border: 0; background: transparent; color: rgba(255, 255, 255, .7);
    font-size: calc(var(--k) * 12px); border-radius: calc(var(--k) * 5px);
  }
  .gk-levels.on { color: #ffffff; }
  .gk-levels:hover { background: rgba(216, 216, 216, .1); color: #ffffff; }
  .gk-extras { display: flex; flex-direction: column; gap: calc(var(--k) * 11px); padding: calc(var(--k) * 11px); }
  /* Flip note's frames, in place of Layers (interface/flipnote-panel.js) */
  .gk-flip { padding: calc(var(--k) * 8px); }
  .gk-flip .flip-box { display: flex; flex-direction: column; gap: calc(var(--k) * 6px); }
  .gk-flip .flip-title { font-family: var(--gk-black); font-size: calc(var(--k) * 12px); letter-spacing: .06em; text-transform: uppercase; text-align: center; color: var(--faint); }
  .gk-flip .flip-nav { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: calc(var(--k) * 4px); }
  .gk-flip .flip-edit, .gk-flip .flip-onion { display: grid; grid-template-columns: repeat(3, 1fr); gap: calc(var(--k) * 4px); }
  .gk-flip .flip-nav .gk-tool, .gk-flip .flip-edit .gk-tool, .gk-flip .flip-onion .gk-tool { width: auto; min-width: 0; height: calc(var(--k) * 30px); }
  .gk-flip .flip-onion .gk-tool { height: calc(var(--k) * 24px); font-size: calc(var(--k) * 11px); color: #ffffff; }
  .gk-flip .flip-play-button { height: calc(var(--k) * 32px); }
  .gk-flip .flip-count { width: 3.8em; color: #ffffff; font-family: var(--gk-black); font-size: calc(var(--k) * 14px); }
  .gk-flip .flip-small, .gk-flip .flip-each, .gk-flip .flip-sending { font-size: calc(var(--k) * 11px); line-height: 1.25; color: rgba(255, 255, 255, .8); text-align: center; }
  .gk-wide {
    display: flex; align-items: center; gap: calc(var(--k) * 6px); height: calc(var(--k) * 38px); padding: 0 calc(var(--k) * 7px);
    border: calc(var(--k) * 2px) solid var(--gk-tool-edge); box-shadow: 0 0 0 calc(var(--k) * 2px) var(--gk-tool-ring); border-radius: calc(var(--k) * 7px);
    background: transparent; color: #ffffff; font-size: calc(var(--k) * 12.5px); text-align: left;
  }
  .gk-wide span { flex: 1; min-width: 0; overflow: hidden; line-height: 1.1; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
  .gk-wide:hover, .gk-wide.open { border-color: #ffffff; background: rgba(216, 216, 216, .14); }
  .gk-wide .icon { width: calc(var(--k) * 20px); height: calc(var(--k) * 20px); flex: none; }
  .gk-wide .icon .s, .gk-wide .icon .t, .gk-wide .icon .k { fill: var(--gk-accent); }
  .gk-wide .icon .ls, .gk-wide .icon .lt { stroke: var(--gk-accent); }
  .gk-count { min-width: calc(var(--k) * 20px); height: calc(var(--k) * 20px); padding: 0 calc(var(--k) * 5px); border-radius: calc(var(--k) * 10px); background: #ffffff; color: var(--gkp-ink, #c8335a); font-family: var(--gk-black); font-size: calc(var(--k) * 11px); line-height: calc(var(--k) * 20px); text-align: center; }

  /* under the notebook: Gartic's sizes and opacity box, and Done */
  .gk-bottom { display: flex; align-items: center; justify-content: space-between; gap: calc(var(--k) * 18px); pointer-events: none; }
  .gk-options { flex: 0 1 calc(var(--k) * 640px); min-width: 0; height: calc(var(--k) * 52px); padding: calc(var(--k) * 5px); display: flex; gap: calc(var(--k) * 6px); border-radius: calc(var(--k) * 10px); }
  .gk-options > .gk-sizes { flex: none; gap: calc(var(--k) * 16px); }
  .gk-options > * { flex: 1; min-width: 0; display: flex; align-items: center; justify-content: space-between; padding: 0 calc(var(--k) * 14px); border: 1px solid var(--gk-accent-soft); border-radius: calc(var(--k) * 7px); }
  .gk-size {
    position: relative; display: flex; align-items: center; justify-content: center; padding: 0; flex: none;
    width: calc(var(--k) * 28px); height: calc(var(--k) * 28px); box-sizing: content-box; border-radius: 50%;
    border: calc(var(--k) * 2px) solid var(--gk-accent-soft); box-shadow: 0 0 0 calc(var(--k) * 2px) var(--gk-ring2); background: transparent;
  }
  .gk-size::before { content: ""; width: calc(var(--k) * (var(--dot) * 3.4px + 1px)); height: calc(var(--k) * (var(--dot) * 3.4px + 1px)); border-radius: 50%; background: var(--gk-accent-soft); }
  .gk-size:hover { border-color: var(--gk-glyph-hover); }
  .gk-size:hover::before { background: var(--gk-glyph-hover); }
  .gk-size.on { border-color: #ffffff; background: rgba(216, 216, 216, .31); }
  .gk-size.on::before { background: #ffffff; }
  .gk-op { gap: calc(var(--k) * 10px); }
  .gk-op-lo, .gk-op-hi { flex: none; border-radius: 50%; }
  .gk-op-lo { width: calc(var(--k) * 20px); height: calc(var(--k) * 20px); background: var(--gk-accent-soft); border: calc(var(--k) * 2px) solid rgba(255, 255, 255, .7); box-sizing: border-box; }
  .gk-op-hi { width: calc(var(--k) * 26px); height: calc(var(--k) * 26px); background: #ffffff; }
  .gk-opacity { flex: 1; min-width: 0; height: calc(var(--k) * 24px); margin: 0; background: transparent; -webkit-appearance: none; appearance: none; cursor: pointer; }
  .gk-opacity::-webkit-slider-runnable-track { height: calc(var(--k) * 5px); border-radius: 3px; background: var(--gkp-panel, #5e1833); }
  .gk-opacity::-webkit-slider-thumb { -webkit-appearance: none; width: calc(var(--k) * 22px); height: calc(var(--k) * 22px); margin-top: calc(var(--k) * -8.5px); border-radius: 50%; background: var(--gkp-thumb, #e86d92); border: 0; }
  .gk-opacity:disabled { opacity: .4; cursor: default; }
  .gk-done { pointer-events: auto; flex: none; display: flex; align-items: center; padding: calc(var(--k) * 2px); border-radius: calc(var(--k) * 10px); border: calc(var(--k) * 2px) solid #201255; box-shadow: 0 calc(var(--k) * 2px) 0 rgba(0, 0, 0, .25); background: #201255; }
  .gk-done .btn.main {
    height: calc(var(--k) * 48px); min-width: calc(var(--k) * 210px); margin: 0 0 calc(var(--k) * 4px); padding: 0 calc(var(--k) * 18px); gap: calc(var(--k) * 14px);
    justify-content: center; border: 0; border-radius: calc(var(--k) * 8px); color: #301a6b;
    background: linear-gradient(180deg, #fbf6ff 0%, #e7d0ff 94.29%); box-shadow: inset 0 0 0 calc(var(--k) * 2px) #ffffff, 0 calc(var(--k) * 4px) 0 #a890e8;
    font-family: var(--gk-black); font-size: calc(var(--k) * 22px); letter-spacing: .02em; text-transform: uppercase;
  }
  .gk-done .btn.main:hover { background: linear-gradient(180deg, #ffffff 0%, #efe0ff 94.29%); }
  .gk-done .btn.main:active { margin-bottom: calc(var(--k) * 2px); transform: translateY(calc(var(--k) * 2px)); background: linear-gradient(180deg, #dbc6f2 0%, #c4b1d9 94.29%); box-shadow: inset 0 0 0 calc(var(--k) * 2px) #ffffff, 0 calc(var(--k) * 2px) 0 #a890e8; }
  .gk-done .btn.main .gk-their-icon { width: calc(var(--k) * 34px); height: calc(var(--k) * 34px); flex: none; }
  .gk-done .btn.main .icon { width: calc(var(--k) * 32px); height: calc(var(--k) * 32px); padding: calc(var(--k) * 4px); border-radius: 50%; background: #201255; box-sizing: border-box; }
  /* a theme of yours: the Done in its strong colour, as the main buttons in Settings (--gkw-main-*, gartic-look.js colours()) */
  .ps.gk-themed .gk-done, .ps.gk-themed .gk-done .btn.main .icon { border-color: var(--gkw-title-edge); background: var(--gkw-title-edge); }
  .ps.gk-themed .gk-done .btn.main {
    color: var(--gkw-main-ink); background: linear-gradient(180deg, var(--gkw-main-top) 0%, var(--gkw-main-bottom) 94.29%);
    box-shadow: inset 0 0 0 calc(var(--k) * 2px) var(--gkw-main-hover-top), 0 calc(var(--k) * 4px) 0 var(--gkw-main-edge);
  }
  .ps.gk-themed .gk-done .btn.main:hover { background: linear-gradient(180deg, var(--gkw-main-hover-top) 0%, var(--gkw-main-hover-bottom) 94.29%); }
  .ps.gk-themed .gk-done .btn.main:active { background: linear-gradient(180deg, var(--gkw-main-bottom) 0%, var(--gkw-main-edge) 94.29%); box-shadow: inset 0 0 0 calc(var(--k) * 2px) var(--gkw-main-hover-top), 0 calc(var(--k) * 2px) 0 var(--gkw-main-edge); }
  .gk-done .btn.main .icon .s, .gk-done .btn.main .icon .t, .gk-done .btn.main .icon .k { fill: #5cffb6; }
  .gk-done .btn.main .icon .ls, .gk-done .btn.main .icon .lt { stroke: #5cffb6; }
  .gk-done .btn.main.empty { opacity: .75; }
  .gk-done .btn.main.sending, .gk-done .btn.main.handed-in { background: linear-gradient(180deg, #c1a6db 0%, #b499d1 94.29%); }

  /* the window next to a button: Gartic's box, our sections inside it in Gartic's colours, or the
     theme's or the skin's (--gkp-*, from interface/gartic-look.js colours()). Those sections keep the
     interface's size (--s) on a short screen too: the window never gets narrower than they are */
  .gk-pop {
    --pk: max(var(--k), var(--s, 1));
    pointer-events: auto; z-index: 5; width: calc(var(--pk) * 300px); max-height: calc(100vh - 20px); overflow-y: auto; overflow-x: hidden;
    padding: calc(var(--pk) * 12px); border-radius: calc(var(--pk) * 10px); background: ${texture} center / cover no-repeat fixed, var(--panel);
    border: calc(var(--k) * 2px) solid var(--gkp-edge, rgba(255, 110, 153, .55)); box-shadow: 0 0 0 calc(var(--k) * 3px) var(--gkp-ring, rgba(94, 24, 51, .8)), 0 calc(var(--k) * 10px) calc(var(--k) * 24px) rgba(0, 0, 0, .35);
    --panel: var(--gkp-panel, #5e1833); --bar: var(--gkp-bar, #4d1229); --field: var(--gkp-field, #42101f); --line: var(--gkp-line, #3a0c1d);
    --soft: var(--gkp-soft, rgba(255, 142, 175, .3)); --hover: var(--gkp-hover, rgba(255, 142, 175, .16)); --on: var(--gkp-on, rgba(216, 216, 216, .31));
    --text: var(--gkp-text, #ffffff); --muted: var(--gkp-muted, #ffc4d6); --faint: var(--gkp-faint, #ff8eaf); --strong: var(--gkp-strong, #ffffff);
    --on-strong: var(--gkp-on-strong, #5e1833); --track: var(--gkp-track, rgba(255, 142, 175, .35)); --fill: var(--gkp-fill, #ff8eaf); font-family: var(--gk-font);
    scrollbar-width: thin; scrollbar-color: var(--gk-accent-soft) transparent;
  }
  .gk-pop > h2 { margin: 0 0 calc(var(--pk) * 10px); font-family: var(--gk-black); font-size: calc(var(--pk) * 15px); letter-spacing: .06em; text-transform: uppercase; color: var(--faint); }
  .gk-pop-body { display: flex; flex-direction: column; gap: calc(var(--pk) * 12px); }
  .gk-pop section { padding: 0; border: 0; background: transparent; }
  .gk-pop section > h2 { padding: 0; margin: 0 0 calc(var(--pk) * 8px); font-size: calc(var(--pk) * 13px); }
  .gk-pop [data-gk="colour"] > h2 > .btn:last-child { display: none; }
  .gk-pop .brush-list { max-height: calc(var(--k) * 260px); }
  .gk-pop .layers { max-height: calc(var(--k) * 360px); overflow-y: auto; }
  .gk-pop .opts {
    position: static; height: auto; display: flex; flex-direction: column; align-items: stretch; gap: calc(var(--pk) * 8px); padding: 0;
    background: transparent; border: 0; box-shadow: none; overflow: visible;
  }
  .gk-pop .opts > .cur { display: none; }
  .gk-pop .opts .opt, .gk-pop .opts .opt-group { display: flex; flex-wrap: wrap; align-items: center; gap: calc(var(--pk) * 8px); padding: 0; border: 0; margin: 0; }
  .gk-pop .opts .opt-group { flex-direction: column; align-items: stretch; }
  .gk-pop .opts .opt-label { min-width: calc(var(--pk) * 84px); color: var(--muted); }
  .gk-pop .opts .opt input[type=range] { flex: 1; min-width: 0; width: auto !important; }
  .gk-pop .opts .opt-hint { white-space: normal; color: var(--muted); }
  .gk-pop .opts .off { opacity: .45; }
  /* the window is already called Light: the cost takes the label's room, Remove at the end */
  .gk-pop .opts .light-row { flex-wrap: nowrap; }
  .gk-pop .opts .light-row > .opt-label { display: none; }
  .gk-pop .opts .light-cost { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .gk-pop .opts.hidden { display: flex !important; }
  .gk-more { display: grid; grid-template-columns: repeat(4, auto); justify-content: space-between; gap: calc(var(--k) * 15px) calc(var(--k) * 12px); padding: calc(var(--k) * 4px); }

  /* Settings › Gartic: the look's switch, Gartic Phone's logo on Gartic's colours */
  .gk-card {
    display: flex; align-items: center; gap: 18px; width: 100%; margin: 4px 0 18px; padding: 16px 20px; text-align: left;
    border: 2px solid transparent; border-radius: 12px; color: #ffffff; font-family: "Bold", var(--font);
    background: linear-gradient(200deg, #5c09be 0%, #cf305d 100%); box-shadow: inset 0 0 0 2px rgba(255, 255, 255, .15);
  }
  .gk-card:hover { filter: brightness(1.06); }
  .gk-card.on { border-color: #5cffb6; box-shadow: 0 0 0 3px rgba(92, 255, 182, .35); }
  .gk-card-logo { width: 150px; height: auto; flex: none; filter: drop-shadow(0 3px 0 rgba(0, 0, 0, .25)); }
  .gk-card-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
  .gk-card-text b { font-family: "Black", var(--font); font-size: 20px; letter-spacing: .03em; text-transform: uppercase; color: #5cffb6; text-shadow: 0 2px 0 #201255; }
  .gk-card-text small { font-size: 13.5px; line-height: 1.4; color: rgba(255, 255, 255, .92); }
  .gk-card-state { flex: none; padding: 6px 14px; border-radius: 16px; background: rgba(32, 18, 85, .55); font-family: "Black", var(--font); font-size: 13px; text-transform: uppercase; letter-spacing: .05em; }
  .gk-card.on .gk-card-state { background: #5cffb6; color: #201255; }

  /* settings the Gartic look keeps as Gartic's */
  .gk-locked { opacity: .45; }
  .gk-lock { margin: 6px 0 14px; }

  /* the first time on Gartic's home page: which look (interface/look-choice.js), as Gartic's own popups */
  .lc-wrap { position: fixed; inset: 0; z-index: 30; display: flex; align-items: center; justify-content: center; background: rgba(0, 0, 0, .8); pointer-events: auto; }
  .lc-popup { width: min(780px, 94vw); border-radius: 16px; border: 3px solid #301a6b; background: #ffffff; font-family: "Bold", var(--font); color: #444444; }
  .lc-title {
    position: relative; height: 60px; display: flex; align-items: center; justify-content: center; padding: 0 70px;
    background: #692cdd; border-radius: 13px 13px 0 0; border: 2px solid #8b64f4; border-bottom: 0;
    box-shadow: inset 0 -2px 0 #4610af, 0 2px 0 rgba(70, 16, 175, .4);
  }
  .lc-title::before {
    content: ""; position: absolute; left: 60px; right: 60px; top: -18px; height: 50px; pointer-events: none;
    background: url(/images/ringLeftPopup.png) left center / contain no-repeat, url(/images/ringRightPopup.png) right center / contain no-repeat;
  }
  .lc-title h2 {
    margin: 0; font-family: "Black", var(--font); font-size: 24px; line-height: 29px; color: #ffffff; text-transform: uppercase; text-align: center;
    text-shadow: #39079a 2px 0 0, #39079a 1.76px .96px 0, #39079a 1.08px 1.68px 0, #39079a .14px 2px 0, #39079a -.83px 1.82px 0, #39079a -1.6px 1.2px 0,
      #39079a -1.98px .28px 0, #39079a -1.87px -.7px 0, #39079a -1.31px -1.51px 0, #39079a -.42px -1.96px 0, #39079a .57px -1.92px 0, #39079a 1.42px -1.41px 0, #39079a 1.92px -.56px 0;
  }
  .lc-body {
    padding: 24px 26px 20px; border-radius: 0 0 12px 12px; background: #ffffff;
    box-shadow: 0 2px 0 #c4c4c4, 0 4px 0 #ffffff, 0 6px 0 #c4c4c4, 0 8px 0 #ffffff, 0 10px 0 #c4c4c4, 0 12px 0 #ffffff, 0 14px 0 #c4c4c4;
  }
  .lc-picks { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
  .lc-pick {
    display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 18px 16px 20px; text-align: center; cursor: pointer;
    border: 2px solid #26146d; border-radius: 12px; background: linear-gradient(180deg, #fbf6ff 0%, #e7d0ff 94.29%);
    box-shadow: inset 0 0 0 2px #ffffff, 0 4px 0 #a890e8; font-family: inherit;
  }
  .lc-pick:hover { background: linear-gradient(180deg, #ffffff 0%, #efe0ff 94.29%); }
  .lc-pick:active { transform: translateY(2px); box-shadow: inset 0 0 0 2px #ffffff, 0 2px 0 #a890e8; }
  .lc-logo { display: flex; align-items: center; justify-content: center; height: 150px; width: 100%; }
  .lc-logo img { max-height: 150px; max-width: 90%; object-fit: contain; }
  /* ours has room round it in its picture: as big as Gartic's on screen */
  .lc-pick[data-look="studio"] .lc-logo img { height: 192px; max-height: none; margin: -30px 0 -12px; }
  .lc-badge {
    display: inline-flex; align-items: center; gap: 7px; margin-top: -4px; padding: 4px 12px 4px 5px; border-radius: 16px;
    background: #301a6b; color: #5cffb6; font-family: "Black", var(--font); font-size: 13px; letter-spacing: .02em; text-transform: uppercase;
  }
  .lc-badge img { width: 24px; height: 24px; border-radius: 6px; }
  .lc-pick b { font-family: "Black", var(--font); font-size: 22px; color: #301a6b; text-transform: uppercase; letter-spacing: .02em; }
  .lc-pick small { font-size: 15px; line-height: 1.4; color: #444444; }
  .lc-later { margin: 18px 0 0; text-align: center; font-size: 15px; color: #6b5a8e; }
  .lc-pick { position: relative; }
  .lc-rec {
    position: absolute; top: -13px; left: 50%; transform: translateX(-50%); padding: 4px 14px; border-radius: 14px; white-space: nowrap;
    background: #5cffb6; color: #201255; border: 2px solid #201255; font-family: "Black", var(--font); font-size: 13px; letter-spacing: .04em; text-transform: uppercase;
  }
  /* the other extensions found (features/other-extensions.js) */
  .lc-found { margin: 18px 0 0; padding: 12px 16px; border-radius: 12px; border: 2px dashed #a890e8; background: #f6efff; }
  .lc-found.hidden { display: none; }
  .lc-found-list { display: flex; flex-wrap: wrap; gap: 8px 16px; justify-content: center; }
  .lc-found-item { display: inline-flex; align-items: center; gap: 7px; font-family: "Black", var(--font); font-size: 15px; color: #301a6b; }
  .lc-found p { margin: 8px 0 0; text-align: center; font-size: 14px; line-height: 1.4; color: #444444; }
  /* an extension seen for the first time, for whoever already chose */
  .others-notice {
    position: fixed; left: 16px; bottom: 74px; z-index: 31; display: flex; align-items: center; gap: 12px; max-width: min(560px, 92vw);
    padding: 10px 10px 10px 12px; border-radius: 12px; border: 3px solid #301a6b; background: #ffffff; color: #444444; pointer-events: auto;
    font-family: "Bold", var(--font); box-shadow: 0 4px 0 #a890e8, 0 14px 30px -12px rgba(0, 0, 0, .6);
  }
  .others-notice .on-icons { display: flex; gap: 4px; }
  .others-notice .on-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .others-notice b { font-family: "Black", var(--font); color: #301a6b; font-size: 15px; }
  .others-notice small { font-size: 13px; }
  .others-notice .btn.main { color: #301a6b; border: 2px solid #26146d; border-radius: 8px; background: linear-gradient(180deg, #fbf6ff 0%, #e7d0ff 94.29%); box-shadow: inset 0 0 0 2px #ffffff, 0 3px 0 #a890e8; font-family: "Black", var(--font); text-transform: uppercase; }
  .others-notice .btn.square { color: #301a6b; background: transparent; border: 0; }

  /* Settings and the other windows in the Gartic look: dressed as Gartic's lobby (its panels, mint titles
     with their outline, lavender Black labels, two-way switches, outlined menus), measured on its pages
     (banco-gartic/tools/misure-gartic.js); the Studio parts inside follow its colours */
  .ps.gk-look .shade { background: rgba(0, 0, 0, .8); }
  .ps.gk-look .window {
    /* Gartic's purple, or a theme's colours (--gkw-*, from interface/gartic-look.js colours()) */
    --w-top: var(--gkw-top, #7454f9); --w-bottom: var(--gkw-bottom, #7311b0); --w-line: var(--gkw-line, #8952dc); --w-well: var(--gkw-well, rgba(37, 28, 92, .4));
    --w-ink: var(--gkw-ink, #e7dfff); --w-ink-soft: var(--gkw-ink-soft, #ded8ef); --w-title: var(--gkw-title, #5cffb6); --w-title-edge: var(--gkw-title-edge, rgb(32, 18, 85));
    --w-on-ink: var(--gkw-on-ink, #3e2288); --w-lit-edge: var(--gkw-lit-edge, #fefeff); --w-ink-hi: var(--gkw-ink-hi, #ffffff); --w-chip: var(--gkw-chip, rgba(231, 223, 255, .2));
    --w-halo: var(--gkw-halo, rgba(17, 0, 69, .3)); --w-hover: var(--gkw-hover, rgba(241, 236, 255, .25)); --w-hover-soft: var(--gkw-hover-soft2, rgba(241, 236, 255, .12)); --w-option: var(--gkw-option, #ffffff);
    --w-main-top: var(--gkw-main-top, #fbf6ff); --w-main-bottom: var(--gkw-main-bottom, #e7d0ff); --w-main-ink: var(--gkw-main-ink, #301a6b); --w-main-edge: var(--gkw-main-edge, #a890e8);
    --w-main-hover-top: var(--gkw-main-hover-top, #ffffff); --w-main-hover-bottom: var(--gkw-main-hover-bottom, #efe0ff);
    --w-arrow: var(--gkw-arrow, url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 14 10'%3E%3Cpath d='M1 1l6 7 6-7' fill='none' stroke='%23E7DFFF' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E"));
    --panel: var(--gkw-panel, #4b2299); --bar: var(--w-well); --field: var(--gkw-field, rgba(37, 28, 92, .45)); --line: var(--w-line); --soft: var(--gkw-soft, rgba(231, 223, 255, .35));
    --hover: var(--gkw-hover-soft, rgba(241, 236, 255, .14)); --on: var(--gkw-on, rgba(231, 223, 255, .22)); --text: var(--gkw-text, #e7e0ff); --muted: var(--gkw-muted, #cfc4f2);
    --faint: var(--gkw-faint, #b9aae8); --strong: var(--w-title); --on-strong: var(--gkw-on-strong, #201255);
    font-family: "Bold", var(--font); color: var(--text);
    background: ${texture} center / cover, linear-gradient(215deg, var(--w-top) 0%, var(--w-bottom) 85%);
    border: 4px solid rgba(29, 29, 27, .15); border-radius: 12px;
    box-shadow: inset 0 2px 0 rgba(255, 255, 255, .15), 0 3px 0 rgba(255, 255, 255, .15), 0 24px 60px -20px rgba(0, 0, 0, .7);
  }
  .ps.gk-look .window-head { height: 64px; padding: 0 12px 0 20px; background: transparent; border-bottom: 2px solid var(--w-line); }
  .ps.gk-look .window-head > svg.icon { color: var(--w-title); }
  .ps.gk-look .window-head h1, .ps.gk-look .section-head h2.section-title {
    font-family: "Black", var(--font); font-weight: 400; font-size: 24px; color: var(--w-title); text-transform: uppercase; letter-spacing: .02em;
    text-shadow: var(--w-title-edge) 2px 1.5px 0, var(--w-title-edge) 1.76px 2.46px 0, var(--w-title-edge) 1.08px 3.18px 0, var(--w-title-edge) 0.14px 3.49px 0, var(--w-title-edge) -0.83px 3.32px 0, var(--w-title-edge) -1.6px 2.7px 0, var(--w-title-edge) -1.98px 1.78px 0, var(--w-title-edge) -1.87px 0.8px 0, var(--w-title-edge) -1.31px -0.01px 0, var(--w-title-edge) -0.42px -0.46px 0, var(--w-title-edge) 0.57px -0.42px 0, var(--w-title-edge) 1.42px 0.09px 0, var(--w-title-edge) 1.92px 0.94px 0;
  }
  .ps.gk-look .window-head .btn:last-child { width: 40px; height: 40px; color: var(--w-ink); border: 2px solid var(--w-ink); border-radius: 8px; box-shadow: 0 0 0 3px var(--w-halo); }
  .ps.gk-look .window-head .btn:last-child:hover { background: var(--w-hover); }
  /* the sections, as Gartic's tabs on their side */
  .ps.gk-look .settings-nav { padding: 12px; gap: 6px; background: var(--w-well); border-right: 2px solid var(--w-line); }
  .ps.gk-look .nav-item {
    min-height: 42px; border-radius: 8px; color: var(--w-ink-soft); font-family: "Black", var(--font); font-weight: 400; font-size: 14px;
    text-transform: uppercase; letter-spacing: .02em; transition: all .1s ease-in-out;
  }
  .ps.gk-look .nav-item:hover { background: var(--w-hover); color: var(--w-ink-hi); }
  .ps.gk-look .nav-item.on { background: var(--w-ink); color: var(--w-on-ink); box-shadow: inset 0 0 0 2px var(--w-lit-edge); }
  .ps.gk-look .nav-foot { color: var(--faint); }
  .ps.gk-look .section-head p, .ps.gk-look .row small, .ps.gk-look .x-what { font-family: "Regular", var(--font); color: var(--text); }
  .ps.gk-look .group-title { font-family: "Black", var(--font); font-weight: 400; font-size: 17px; color: var(--text); text-transform: uppercase; }
  .ps.gk-look .group, .ps.gk-look .x-card { background: var(--w-well); border: 2px solid var(--w-line); border-radius: 15px; }
  .ps.gk-look .row b, .ps.gk-look .x-name b { font-family: "Black", var(--font); font-weight: 400; font-size: 16px; color: var(--text); text-transform: uppercase; }
  .ps.gk-look .x-state { background: var(--w-chip); color: var(--text); font-family: "Black", var(--font); text-transform: uppercase; font-size: 11px; }
  .ps.gk-look .x-card[data-state="here"] .x-state { background: var(--w-title); color: var(--on-strong); }
  /* Gartic's two-way switch (its album settings): OFF and ON, the one picked lit */
  .ps.gk-look .window .switch {
    width: auto; min-width: 150px; height: 42px; display: grid; grid-template-columns: 1fr 1fr; align-items: stretch; padding: 0; position: relative; flex: none;
    border: 2px solid var(--w-ink); border-radius: 8px; background: transparent; box-shadow: 0 0 0 3px var(--w-halo);
    font-family: "Black", var(--font); font-size: 15px; text-transform: uppercase;
  }
  .ps.gk-look .window .switch::before, .ps.gk-look .window .switch::after { position: relative; z-index: 1; display: flex; align-items: center; justify-content: center; padding: 0 12px; white-space: nowrap; color: var(--w-ink-soft); transition: color .1s ease-in-out; }
  .ps.gk-look .window .switch::before { content: attr(data-off); }
  .ps.gk-look .window .switch::after { content: attr(data-on); }
  .ps.gk-look .window .switch:not(.on)::before, .ps.gk-look .window .switch.on::after { color: var(--w-on-ink); }
  .ps.gk-look .window .switch i { top: 2px; bottom: 2px; left: 2px; width: calc(50% - 4px); height: auto; border-radius: 5px; background: var(--w-ink); box-shadow: inset 0 0 0 2px var(--w-lit-edge); transition: left .1s ease-in-out; }
  .ps.gk-look .window .switch.on i { left: calc(50% + 2px); background: var(--w-ink); }
  .ps.gk-look .window .switch.on { background: transparent; border-color: var(--w-ink); }
  .ps.gk-look .window .switch:hover:not(:disabled) { background: var(--w-hover-soft); }
  /* its outlined menus and choices */
  .ps.gk-look .window select {
    -webkit-appearance: none; appearance: none; height: 46px; padding: 0 34px 0 12px; border: 2px solid var(--w-ink); border-radius: 8px;
    box-shadow: 0 0 0 3px var(--w-halo); color: var(--w-ink); font-family: "Black", var(--font); font-size: 15px; text-transform: uppercase;
    background: transparent var(--w-arrow) right 12px center / 14px 10px no-repeat;
  }
  .ps.gk-look .window select option { color: var(--w-on-ink); background: var(--w-option); }
  .ps.gk-look .window .choice { border: 2px solid var(--w-ink); border-radius: 8px; background: transparent; color: var(--w-ink-soft); font-family: "Black", var(--font); text-transform: uppercase; box-shadow: 0 0 0 3px var(--w-halo); }
  .ps.gk-look .window .choice:hover { background: var(--w-hover); }
  .ps.gk-look .window .choice.on { background: var(--w-ink); color: var(--w-on-ink); box-shadow: inset 0 0 0 2px var(--w-lit-edge), 0 0 0 3px var(--w-halo); }
  /* its white buttons, and outlined ones */
  .ps.gk-look .window .btn.main {
    background: linear-gradient(180deg, var(--w-main-top) 0%, var(--w-main-bottom) 94.29%); color: var(--w-main-ink); border: 0; border-radius: 8px;
    box-shadow: inset 0 0 0 2px var(--w-main-hover-top), 0 4px 0 var(--w-main-edge); font-family: "Black", var(--font); text-transform: uppercase;
  }
  .ps.gk-look .window .btn.main:hover { background: linear-gradient(180deg, var(--w-main-hover-top) 0%, var(--w-main-hover-bottom) 94.29%); filter: none; }
  .ps.gk-look .window .btn.line { border: 2px solid var(--w-ink); border-radius: 8px; background: transparent; color: var(--w-ink); box-shadow: 0 0 0 3px var(--w-halo); }
  .ps.gk-look .window .btn.line:hover { background: var(--w-hover); }
  .ps.gk-look .window input[type=text], .ps.gk-look .window input[type=number], .ps.gk-look .window textarea {
    background: var(--field); border: 2px solid var(--w-ink); border-radius: 8px; color: var(--w-ink);
  }

  /* Gartic's texture over our boxes too, as through its own: lists, the reference, Health, the Settings button, This game */
  .ps.gk-look .pick-list, .ps.gk-look .float, .ps.gk-look .health { background: ${texture} center / cover no-repeat fixed, var(--panel); }
  /* over the paper's corner, above Done (gartic-look.js place()) */
  .ps.gk-on .health { right: var(--gk-card-r, 16px); bottom: var(--gk-card-b, calc(var(--s) * 60px)); }
  .ps.gk-look .float-head, .ps.gk-look .gear-dock:not(.by-corner), .ps.gk-look .keeper { background: ${texture} center / cover no-repeat fixed, var(--bar); }

  /* lists opened from it, in its colours */
  .ps.gk-on .pick-list, .ps.gk-look .pick-list {
    --panel: var(--gkp-panel, #5e1833); --bar: var(--gkp-bar, #4d1229); --field: var(--gkp-field, #42101f); --line: var(--gkp-line, #3a0c1d);
    --soft: var(--gkp-soft, rgba(255, 142, 175, .3)); --hover: var(--gkp-hover, rgba(255, 142, 175, .16)); --on: var(--gkp-on, rgba(216, 216, 216, .31));
    --text: var(--gkp-text, #ffffff); --muted: var(--gkp-muted, #ffc4d6); --faint: var(--gkp-faint, #ff8eaf); --strong: var(--gkp-strong, #ffffff);
    --on-strong: var(--gkp-on-strong, #5e1833); --track: var(--gkp-track, rgba(255, 142, 175, .35)); --fill: var(--gkp-fill, #ff8eaf); font-family: "Bold", var(--font);
  }
`;
})();
