// Styles of the Gartic look (interface/gartic-look.js): Gartic's measures and colours, read from its
// page and written here our own way. Gartic's fonts ("Black", "Bold", "ico") and pictures
// (/images/...) are the ones its page already loads, from its own site. --k scales it all.

window.PsOnGartic.styles.garticLook = `
  .gk {
    --gk-desk: none;
    --gk-box: rgba(94, 24, 51, .6); --gk-edge: rgba(255, 110, 153, .3); --gk-ring: rgba(94, 24, 51, .6);
    --gk-tool-edge: #cd4e75; --gk-tool-ring: #671634; --gk-glyph: rgba(255, 142, 175, .6); --gk-glyph-hover: #ff8eaf; --gk-text: #ffffff;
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

  /* the desk: Gartic's own on the drawing page, under its texture; a theme of yours paints it */
  .ps.gk-on:not(.bg-desk):not(.bg-all) .mask {
    background: url(/images/textura.png) center / cover no-repeat fixed, linear-gradient(215deg, #991050 0%, #e74d4e 85%) fixed;
  }
  .ps.gk-on.gk-themed:not(.bg-desk):not(.bg-all) .mask { background: var(--gk-desk-colour) fixed; }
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
    border-radius: calc(var(--k) * 16px); background: #ffffff; color: #c8335a; box-shadow: 0 calc(var(--k) * 3px) 0 rgba(0, 0, 0, .2);
    font-family: var(--gk-black); font-size: calc(var(--k) * 17px);
  }
  .gk-ready-icon { display: flex; align-items: center; justify-content: center; width: calc(var(--k) * 26px); height: calc(var(--k) * 26px); border-radius: 50%; border: calc(var(--k) * 2px) solid #c8335a; }
  .gk-ready-icon .icon { width: calc(var(--k) * 16px); height: calc(var(--k) * 16px); }
  .gk-ready-icon .icon .s, .gk-ready-icon .icon .t { fill: #c8335a; }
  .gk-ready-icon .icon .ls, .gk-ready-icon .icon .lt { stroke: #c8335a; }
  .gk-sent { pointer-events: auto; }
  .gk-sent .sending { margin: 0; padding: 0; flex-direction: column; gap: calc(var(--k) * 4px); font-family: var(--gk-font); font-size: calc(var(--k) * 12px); color: rgba(255, 255, 255, .85); }
  .gk-sent .meter i { width: calc(var(--k) * 6px); height: calc(var(--k) * 12px); background: rgba(94, 24, 51, .55); }
  .gk-sent .meter i.used { background: #ffffff; }

  /* Gartic's clock: a dark round, a white pie that empties; no time limit: its padlock */
  .gk-clock { display: flex; flex-direction: column; align-items: center; }
  .gk-dial { position: relative; width: calc(var(--k) * 66px); height: calc(var(--k) * 66px); border-radius: 50%; background: rgba(0, 0, 0, .3); display: flex; align-items: center; justify-content: center; }
  .gk-pie {
    width: calc(var(--k) * 56px); height: calc(var(--k) * 56px); border-radius: 50%; border: calc(var(--k) * 3px) solid #ffffff; box-sizing: border-box;
    background: conic-gradient(#ffffff calc(var(--left, 0) * 360deg), transparent 0);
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
    border: 1px solid rgba(255, 142, 175, .6); background: transparent; color: #ff8eaf; text-transform: uppercase;
    font-size: calc(var(--k) * 11px); letter-spacing: .08em;
  }
  .gk-palettes:hover { color: #ffffff; border-color: #ffffff; }
  /* the whole palette at once: gartic-look.js works out the columns and the swatch (--sw) */
  .gk-swatches, .gk-marks {
    display: grid; grid-template-columns: repeat(var(--sw-cols, 5), var(--sw, calc(var(--k) * 19px))); justify-content: space-between; gap: var(--sw-gap, 3px);
    min-height: 0; padding: calc(var(--k) * 3px); margin: calc(var(--k) * -3px);
  }
  .gk-swatches {
    max-height: var(--sw-room, none); overflow-y: auto;
    scrollbar-width: thin; scrollbar-color: rgba(255, 142, 175, .5) transparent;
  }
  .gk-marks.hidden, .gk-colours hr.hidden { display: none; }
  .gk-swatch {
    position: relative; width: var(--sw, calc(var(--k) * 19px)); height: var(--sw, calc(var(--k) * 19px)); padding: 0;
    border: max(1px, calc(var(--k) * 1.5px)) solid rgb(67, 17, 31); border-radius: calc(var(--k) * 3px);
  }
  .gk-swatch:hover { z-index: 1; border-color: #ffffff; }
  .gk-swatch.on { z-index: 2; box-shadow: 0 0 0 calc(var(--k) * 2px) #ffffff; }
  .gk-colours hr { width: 100%; border: 0; border-top: calc(var(--k) * 2px) solid rgba(255, 142, 175, .6); margin: calc(var(--k) * 9px) 0; }
  .gk-now { height: calc(var(--k) * 52px); padding: 0; border: calc(var(--k) * 2px) solid rgb(67, 17, 31); border-radius: calc(var(--k) * 5px); box-shadow: inset 0 0 0 calc(var(--k) * 2px) rgba(255, 255, 255, .15); }
  .gk-now.open { box-shadow: 0 0 0 calc(var(--k) * 2px) #ffffff; }

  /* left, under it: the paper's view; right: Gartic's tools, then ours */
  .gk-view, .gk-tools {
    display: grid; grid-template-columns: repeat(2, auto); justify-content: space-between; gap: calc(var(--k) * 9px) 0;
    padding: calc(var(--k) * 9px) calc(var(--k) * 8px);
  }
  .gk-tool.small { height: calc(var(--k) * 40px); }
  .gk-levels {
    grid-column: 1 / -1; height: calc(var(--k) * 22px); border: 0; background: transparent; color: rgba(255, 255, 255, .7);
    font-size: calc(var(--k) * 12px); border-radius: calc(var(--k) * 5px);
  }
  .gk-levels.on { color: #ffffff; }
  .gk-levels:hover { background: rgba(216, 216, 216, .1); color: #ffffff; }
  .gk-extras { display: flex; flex-direction: column; gap: calc(var(--k) * 7px); padding: calc(var(--k) * 8px); }
  .gk-wide {
    display: flex; align-items: center; gap: calc(var(--k) * 6px); height: calc(var(--k) * 38px); padding: 0 calc(var(--k) * 7px);
    border: calc(var(--k) * 2px) solid var(--gk-tool-edge); box-shadow: 0 0 0 calc(var(--k) * 2px) var(--gk-tool-ring); border-radius: calc(var(--k) * 7px);
    background: transparent; color: #ffffff; font-size: calc(var(--k) * 12.5px); text-align: left;
  }
  .gk-wide span { flex: 1; min-width: 0; overflow: hidden; line-height: 1.1; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
  .gk-wide:hover, .gk-wide.open { border-color: #ffffff; background: rgba(216, 216, 216, .14); }
  .gk-wide .icon { width: calc(var(--k) * 20px); height: calc(var(--k) * 20px); flex: none; }
  .gk-wide .icon .s, .gk-wide .icon .t, .gk-wide .icon .k { fill: #ff8eaf; }
  .gk-wide .icon .ls, .gk-wide .icon .lt { stroke: #ff8eaf; }
  .gk-count { min-width: calc(var(--k) * 20px); height: calc(var(--k) * 20px); padding: 0 calc(var(--k) * 5px); border-radius: calc(var(--k) * 10px); background: #ffffff; color: #c8335a; font-family: var(--gk-black); font-size: calc(var(--k) * 11px); line-height: calc(var(--k) * 20px); text-align: center; }

  /* under the notebook: Gartic's sizes and opacity box, and Done */
  .gk-bottom { display: flex; align-items: center; justify-content: space-between; gap: calc(var(--k) * 18px); pointer-events: none; }
  .gk-options { flex: 0 1 calc(var(--k) * 640px); min-width: 0; height: calc(var(--k) * 52px); padding: calc(var(--k) * 5px); display: flex; gap: calc(var(--k) * 6px); border-radius: calc(var(--k) * 10px); }
  .gk-options > .gk-sizes { flex: none; gap: calc(var(--k) * 16px); }
  .gk-options > * { flex: 1; min-width: 0; display: flex; align-items: center; justify-content: space-between; padding: 0 calc(var(--k) * 14px); border: 1px solid rgba(255, 141, 174, .6); border-radius: calc(var(--k) * 7px); }
  .gk-size {
    position: relative; display: flex; align-items: center; justify-content: center; padding: 0; flex: none;
    width: calc(var(--k) * 28px); height: calc(var(--k) * 28px); box-sizing: content-box; border-radius: 50%;
    border: calc(var(--k) * 2px) solid rgba(255, 141, 174, .6); box-shadow: 0 0 0 calc(var(--k) * 2px) #671634; background: transparent;
  }
  .gk-size::before { content: ""; width: calc(var(--k) * (var(--dot) * 3.4px + 1px)); height: calc(var(--k) * (var(--dot) * 3.4px + 1px)); border-radius: 50%; background: rgba(255, 141, 174, .6); }
  .gk-size:hover { border-color: #ff8dae; }
  .gk-size:hover::before { background: #ff8dae; }
  .gk-size.on { border-color: #ffffff; background: rgba(216, 216, 216, .31); }
  .gk-size.on::before { background: #ffffff; }
  .gk-op { gap: calc(var(--k) * 10px); }
  .gk-op-lo, .gk-op-hi { flex: none; border-radius: 50%; }
  .gk-op-lo { width: calc(var(--k) * 20px); height: calc(var(--k) * 20px); background: rgba(255, 141, 174, .45); border: calc(var(--k) * 2px) solid rgba(255, 255, 255, .7); box-sizing: border-box; }
  .gk-op-hi { width: calc(var(--k) * 26px); height: calc(var(--k) * 26px); background: #ffffff; }
  .gk-opacity { flex: 1; min-width: 0; height: calc(var(--k) * 24px); margin: 0; background: transparent; -webkit-appearance: none; appearance: none; cursor: pointer; }
  .gk-opacity::-webkit-slider-runnable-track { height: calc(var(--k) * 5px); border-radius: 3px; background: #5e1833; }
  .gk-opacity::-webkit-slider-thumb { -webkit-appearance: none; width: calc(var(--k) * 22px); height: calc(var(--k) * 22px); margin-top: calc(var(--k) * -8.5px); border-radius: 50%; background: #e86d92; border: 0; }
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
  .gk-done .btn.main .icon .s, .gk-done .btn.main .icon .t, .gk-done .btn.main .icon .k { fill: #5cffb6; }
  .gk-done .btn.main .icon .ls, .gk-done .btn.main .icon .lt { stroke: #5cffb6; }
  .gk-done .btn.main.empty { opacity: .75; }
  .gk-done .btn.main.sending, .gk-done .btn.main.handed-in { background: linear-gradient(180deg, #c1a6db 0%, #b499d1 94.29%); }

  /* the window next to a button: Gartic's box, our sections inside it in Gartic's colours */
  .gk-pop {
    pointer-events: auto; z-index: 5; width: calc(var(--k) * 300px); max-height: calc(100vh - 20px); overflow-y: auto; overflow-x: hidden;
    padding: calc(var(--k) * 12px); border-radius: calc(var(--k) * 10px); background: #5e1833;
    border: calc(var(--k) * 2px) solid rgba(255, 110, 153, .55); box-shadow: 0 0 0 calc(var(--k) * 3px) rgba(94, 24, 51, .8), 0 calc(var(--k) * 10px) calc(var(--k) * 24px) rgba(0, 0, 0, .35);
    --panel: #5e1833; --bar: #4d1229; --field: #42101f; --line: #3a0c1d; --soft: rgba(255, 142, 175, .3); --hover: rgba(255, 142, 175, .16);
    --on: rgba(216, 216, 216, .31); --text: #ffffff; --muted: #ffc4d6; --faint: #ff8eaf; --strong: #ffffff; --on-strong: #5e1833;
    --track: rgba(255, 142, 175, .35); --fill: #ff8eaf; font-family: var(--gk-font);
    scrollbar-width: thin; scrollbar-color: rgba(255, 142, 175, .5) transparent;
  }
  .gk-pop > h2 { margin: 0 0 calc(var(--k) * 10px); font-family: var(--gk-black); font-size: calc(var(--k) * 15px); letter-spacing: .06em; text-transform: uppercase; color: #ff8eaf; }
  .gk-pop-body { display: flex; flex-direction: column; gap: calc(var(--k) * 12px); }
  .gk-pop section { padding: 0; border: 0; background: transparent; }
  .gk-pop section > h2 { padding: 0; margin: 0 0 calc(var(--k) * 8px); font-size: calc(var(--k) * 13px); }
  .gk-pop [data-gk="colour"] > h2 > .btn:last-child { display: none; }
  .gk-pop .brush-list { max-height: calc(var(--k) * 260px); }
  .gk-pop .layers { max-height: calc(var(--k) * 360px); overflow-y: auto; }
  .gk-pop .opts {
    position: static; height: auto; display: flex; flex-direction: column; align-items: stretch; gap: calc(var(--k) * 8px); padding: 0;
    background: transparent; border: 0; box-shadow: none; overflow: visible;
  }
  .gk-pop .opts > .cur { display: none; }
  .gk-pop .opts .opt, .gk-pop .opts .opt-group { display: flex; flex-wrap: wrap; align-items: center; gap: calc(var(--k) * 8px); padding: 0; border: 0; margin: 0; }
  .gk-pop .opts .opt-group { flex-direction: column; align-items: stretch; }
  .gk-pop .opts .opt-label { min-width: calc(var(--k) * 84px); color: var(--muted); }
  .gk-pop .opts .opt input[type=range] { flex: 1; min-width: 0; width: auto !important; }
  .gk-pop .opts .opt-hint { white-space: normal; color: var(--muted); }
  .gk-pop .opts .off { opacity: .45; }
  .gk-pop .opts.hidden { display: flex !important; }
  .gk-more { display: grid; grid-template-columns: repeat(4, auto); justify-content: space-between; gap: calc(var(--k) * 10px) 0; padding: calc(var(--k) * 3px); }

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

  /* lists opened from it, in its colours */
  .ps.gk-on .pick-list {
    --panel: #5e1833; --bar: #4d1229; --field: #42101f; --line: #3a0c1d; --soft: rgba(255, 142, 175, .3); --hover: rgba(255, 142, 175, .16);
    --on: rgba(216, 216, 216, .31); --text: #ffffff; --muted: #ffc4d6; --faint: #ff8eaf; font-family: "Bold", var(--font);
  }
`;
