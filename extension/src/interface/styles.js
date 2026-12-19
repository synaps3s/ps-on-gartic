// Styles for the shadow root; "page" holds the few rules for Gartic's own page.

window.PsOnGartic.styles = {
  themes: {
    dark: {
      desk: '#5f5f5f', bar: '#2c2c2c', panel: '#383838', field: '#262626', line: '#1f1f1f', soft: '#474747',
      hover: '#444444', on: '#5b5b5b', text: '#f1f1f1', muted: '#b3b3b3', faint: '#8c8c8c',
      strong: '#f1f1f1', 'on-strong': '#161616', track: '#4d4d4d', fill: '#d9d9d9', shade: 'rgba(0, 0, 0, .55)',
    },
    light: {
      desk: '#a9a9a9', bar: '#e4e4e4', panel: '#efefef', field: '#ffffff', line: '#c2c2c2', soft: '#d4d4d4',
      hover: '#dddddd', on: '#cbcbcb', text: '#1d1d1d', muted: '#555555', faint: '#7d7d7d',
      strong: '#1d1d1d', 'on-strong': '#ffffff', track: '#c6c6c6', fill: '#3a3a3a', shade: 'rgba(0, 0, 0, .35)',
    },
    // Gartic's own colours (its bundle): ink #201255, violets, mint #5cffb6, lavender buttons
    gartic: {
      desk: '#7a1fa8', bar: '#2a1063', panel: '#341a78', field: '#22104f', line: '#170a3d', soft: '#4f3496',
      hover: '#432a8a', on: '#5d43ad', text: '#ffffff', muted: '#d0c2e2', faint: '#9f8fd0',
      strong: '#5cffb6', 'on-strong': '#201255', track: '#4f3496', fill: '#a890e8', shade: 'rgba(16, 6, 43, .6)',
    },
  },
  // behind the paper in the Gartic theme: Gartic's violet to red, with rays of our own
  garticDesk: 'repeating-conic-gradient(from 0deg at 50% 120%, rgba(255,255,255,.045) 0 5deg, transparent 5deg 10deg), linear-gradient(200deg, #5c09be 0%, #cf305d 100%)',
  sizes: { S: 0.9, M: 1, L: 1.12, XL: 1.3 },

  // base: the extension's root URL
  fonts: (base) => `
    @font-face { font-family: "Ps Atkinson"; font-weight: 200 800; font-display: swap; src: url("${base}fonts/atkinson-next-latin.woff2") format("woff2"); unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD; }
    @font-face { font-family: "Ps Atkinson"; font-weight: 200 800; font-display: swap; src: url("${base}fonts/atkinson-next-latin-ext.woff2") format("woff2"); unicode-range: U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF; }
  `,

  page: `
    html.ps-on.ps-no-logo .draw .core.watermark { background-image: none !important; }
    html:not(.ps-on) .ps-pen-layer { display: none !important; }
    html.ps-on .draw .colors, html.ps-on .draw .tools, html.ps-on .draw .bottom,
    html.ps-on .draw .step { visibility: hidden !important; }
    /* still "visible" to other extensions that place things by Gartic's clock */
    html.ps-on .draw .time { opacity: 0 !important; pointer-events: none !important; }
    html.ps-on .draw .core { border-radius: 0 !important; }
    /* Gartic's side column (z-index 999) sat over the bigger paper */
    html.ps-on:has(.draw) #__next > .side { display: none !important; }
    /* not over Streamer Tools' Safe Mode cover: its own cursor */
    html.ps-layer-move-on .draw .core, html.ps-layer-move-on .draw .core :not(#drawingCensorOverlay) { cursor: move !important; }
    /* over the selection's handles (features/layers.js) */
    html.ps-layer-move-on[data-ps-handle=nwse] .draw .core, html.ps-layer-move-on[data-ps-handle=nwse] .draw .core :not(#drawingCensorOverlay) { cursor: nwse-resize !important; }
    html.ps-layer-move-on[data-ps-handle=nesw] .draw .core, html.ps-layer-move-on[data-ps-handle=nesw] .draw .core :not(#drawingCensorOverlay) { cursor: nesw-resize !important; }
    html.ps-layer-move-on[data-ps-handle=ns] .draw .core, html.ps-layer-move-on[data-ps-handle=ns] .draw .core :not(#drawingCensorOverlay) { cursor: ns-resize !important; }
    html.ps-layer-move-on[data-ps-handle=ew] .draw .core, html.ps-layer-move-on[data-ps-handle=ew] .draw .core :not(#drawingCensorOverlay) { cursor: ew-resize !important; }
    html.ps-layer-move-on[data-ps-handle=turn] .draw .core, html.ps-layer-move-on[data-ps-handle=turn] .draw .core :not(#drawingCensorOverlay) { cursor: url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24'%3E%3Cg fill='none' stroke-linecap='round'%3E%3Cpath d='M17.5 8.5A7 7 0 1 0 19 13' stroke='%23fff' stroke-width='4.5'/%3E%3Cpath d='M17.5 8.5A7 7 0 1 0 19 13' stroke='%23000' stroke-width='1.7'/%3E%3C/g%3E%3Cpath d='M20.5 4v6.5H14z' fill='%23000' stroke='%23fff' stroke-width='1.2' stroke-linejoin='round'/%3E%3C/svg%3E\") 12 12, crosshair !important; }
    /* a turned paper reaches up under Gartic's header; our top bar already shows the prompt */
    html.ps-on.ps-turned .draw .header { visibility: hidden !important; }
    html.ps-lasso-on .draw .core, html.ps-lasso-on .draw .core :not(#drawingCensorOverlay), html.ps-gradient-on .draw .core, html.ps-gradient-on .draw .core :not(#drawingCensorOverlay) { cursor: crosshair !important; }
    /* the perspective's points (features/perspective.js) */
    html.ps-persp-on .draw .core, html.ps-persp-on .draw .core :not(#drawingCensorOverlay) { cursor: crosshair !important; }
    html.ps-persp-on[data-ps-persp=grab] .draw .core, html.ps-persp-on[data-ps-persp=grab] .draw .core :not(#drawingCensorOverlay) { cursor: grab !important; }
    html.ps-persp-on[data-ps-persp=grabbing] .draw .core, html.ps-persp-on[data-ps-persp=grabbing] .draw .core :not(#drawingCensorOverlay) { cursor: grabbing !important; }
    html.ps-light-on .draw .core, html.ps-light-on .draw .core :not(#drawingCensorOverlay) { cursor: crosshair !important; }
    html.ps-light-on[data-ps-light=grab] .draw .core, html.ps-light-on[data-ps-light=grab] .draw .core :not(#drawingCensorOverlay) { cursor: grab !important; }
    html.ps-light-on[data-ps-light=grabbing] .draw .core, html.ps-light-on[data-ps-light=grabbing] .draw .core :not(#drawingCensorOverlay) { cursor: grabbing !important; }

    /* screen changes (countdown, lobby, next screen) stay out of our frame; the draw screen doesn't animate */
    html.ps-on .fade-enter:has(.draw), html.ps-on .fade-enter-active:has(.draw), html.ps-on .fade-exit:has(.draw) { opacity: 1 !important; transition: none !important; }
    html.ps-on .fade-enter .draw *, html.ps-on .fade-enter-active .draw *, html.ps-on .fade-exit .draw * { animation: none !important; }
    html.ps-on .fade-enter .draw .book, html.ps-on .fade-enter .draw .core, html.ps-on .fade-enter .draw .header { opacity: 1 !important; transform: none !important; }
    html.ps-on .fade-exit:not(:has(.draw)), html.ps-on .fade-enter:not(:has(.draw)):not(.popup-wrapper) { visibility: hidden !important; }

    /* lobby: Gartic's stays underneath, its popups still show. Its own page is see-through rather
       than hidden, so its text can still be read (innerText skips hidden text): other extensions
       find their way in it by text. Mouse and keyboard can't reach it (inert, lobby-screen.js). */
    html.ps-lobby #content { visibility: hidden !important; }
    html.ps-lobby #content .lobby { visibility: visible !important; opacity: 0 !important; pointer-events: none !important; }
    html.ps-lobby #content .popup-wrapper { visibility: visible !important; }
    html.ps-lobby #__next > .side { display: none !important; }
    html.ps-album #content { visibility: hidden !important; }
    html.ps-album #content .popup-wrapper { visibility: visible !important; }
    html.ps-album #__next > .side { display: none !important; }
    html.ps-turns #content { visibility: hidden !important; }
    /* the moderator's page: its popups are #__next's children too, next to its page (_app) */
    html.ps-mod #__next > :not(.popup-wrapper) { visibility: hidden !important; }
    html.ps-gk-mod #__next { background-image: url(https://garticphone.com/images/textura.png); background-repeat: no-repeat; background-size: cover; background-position: center; }
    /* Gartic's own moderator page: a card blocked for a banned word says which (mod-screen.js) */
    .optionRate[class*="Rate_block"] section[data-ps-why]::before {
      content: attr(data-ps-why); position: absolute; left: 8px; top: 10px; z-index: 1; max-width: calc(100% - 56px);
      padding: 5px 10px; border-radius: 13px; background: #e5484d; color: #fff; font: 13px/1.2 Bold, system-ui, sans-serif;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis; box-shadow: 0 2px 0 rgba(0, 0, 0, .25);
    }
    html.ps-turns #content .popup-wrapper { visibility: visible !important; }
    html.ps-turns #__next > .side { display: none !important; }

    /* Other extensions' pieces over our screens, placed where they cover nothing of ours (positions
       from interface/layout.js). At the end of our second bar: Garticverse's gear, its menu under it,
       NataDeGallery's version badge. Garticverse's naming card on the desk, above our bottom bar. */
    /* other extensions on our drawing screen (features/other-extensions.js): Streamer Tools' preview
       panel would sit on the paper; Artist Tools' sketch layer and blockers have no off button here */
    html.ps-on:not(.ps-x-preview) #bookingLayer { display: none !important; }
    html.ps-on.ps-x-preview #bookingLayer { z-index: 2147483600 !important; }
    html.ps-on.ps-x-artist-hide :is(.sketch-layer, .animation-preview-blocker-overlay, .onion-layer-transform-overlay) { display: none !important; }
    html.ps-on.ps-x-artist-hide .draw canvas[data-ps-own] { opacity: 1 !important; }
    :is(html.ps-on, html.ps-lobby, html.ps-album, html.ps-turns) #natadegallery-installed-indicator {
      top: var(--ps-badge-top, 70px) !important; right: var(--ps-badge-right, 12px) !important; left: auto !important; bottom: auto !important;
    }
    :is(html.ps-on, html.ps-lobby, html.ps-album, html.ps-turns) button.gp-icon-btn {
      top: var(--ps-gear-top, 62px) !important; right: var(--ps-gear-right, 12px) !important; left: auto !important; bottom: auto !important;
    }
    :is(html.ps-on, html.ps-lobby, html.ps-album, html.ps-turns) .gp-panel.gp-gear-menu {
      top: var(--ps-gear-menu-top, 112px) !important; right: var(--ps-gear-right, 12px) !important;
    }
    :is(html.ps-lobby, html.ps-album, html.ps-turns) .gp-panel.gp-naming {
      left: var(--ps-naming-left, 316px) !important; bottom: var(--ps-naming-bottom, 62px) !important;
    }
    /* every other extension's piece under our windows (Settings and the others) while one is open: what
       they put in the page, and the ones we know that sit deeper */
    html.ps-window :is(body > :not(#__next), html > :not(head, body, ps-on-gartic), #natadegallery-installed-indicator, #natade-toggle-btn, #natade-ingame-hud, button.gp-icon-btn, .gp-panel) { z-index: 2147482000 !important; }
    html.ps-window.ps-x-preview #bookingLayer { z-index: 2147482000 !important; }
    /* its animated backgrounds can't be seen under our screens: still, while they're on */
    :is(html.ps-on, html.ps-lobby, html.ps-album, html.ps-turns) #gv-fx { display: none !important; }
    :is(html.ps-on, html.ps-lobby, html.ps-album, html.ps-turns) body { animation: none !important; }

    /* popups and countdown redrawn by interface/popups.js */
    html .popup-wrapper[data-ps-studio], html.ps-lobby #content .popup-wrapper[data-ps-studio], html.ps-album #content .popup-wrapper[data-ps-studio], html.ps-turns #content .popup-wrapper[data-ps-studio] { visibility: hidden !important; }
  `,

  shadow: `
    :host { all: initial; }
    * { box-sizing: border-box; }
    .ps {
      position: fixed; inset: 0; pointer-events: none; z-index: 2147483000;
      font: calc(var(--s) * 15px) / 1.35 var(--font, "Ps Atkinson", "Atkinson Hyperlegible Next", system-ui, -apple-system, "Segoe UI", sans-serif);
      color: var(--text); -webkit-font-smoothing: antialiased;
    }
    .ps > * { pointer-events: auto; }
    .hidden { display: none !important; }
    /* thin scrollbars with no track, in the theme's text colour */
    * { scrollbar-width: thin; scrollbar-color: color-mix(in srgb, var(--text) 30%, transparent) transparent; }
    button { font: inherit; color: inherit; cursor: pointer; }
    .value, .number, output, .clock b, .hex { font-variant-numeric: tabular-nums; }

    /* icons */
    svg.icon { display: block; width: calc(var(--s) * 22px); height: calc(var(--s) * 22px); flex: none; }
    .icon .s { fill: currentColor; }
    .icon .t { fill: currentColor; opacity: .38; }
    .icon .ls { fill: none; stroke: currentColor; }
    .icon .lt { fill: none; stroke: currentColor; opacity: .38; }
    .icon .k { fill: currentColor; opacity: .38; }
    .icon .kl { fill: none; stroke: currentColor; opacity: .38; }
    .icon .kg { fill: currentColor; }
    .icon .ke { fill: none; stroke: transparent; }
    .dipped .icon .k { fill: var(--ink); opacity: 1; stroke: var(--ink-edge); stroke-width: 1; paint-order: stroke; }
    .dipped .icon .kl { stroke: var(--ink); opacity: 1; }
    .dipped .icon .kg { fill: var(--ink); }
    .dipped .icon .ke { stroke: var(--ink-edge); }

    .mask { position: absolute; background: var(--desk); }
    /* a theme's picture: one picture across the desk pieces (fixed), the paper itself never covered */
    /* the Gartic theme: its desk, its chunky buttons with the dark outline, mint titles, its Nunito (loaded by Gartic's page) */
    .theme-gartic .mask, .theme-gartic .lb-desk, .theme-gartic .cd-desk { background: var(--gartic-desk) fixed; }
    .theme-gartic .btn.main { background: linear-gradient(180deg, #fbf6ff 0%, #e7d0ff 94%); color: #201255; border: 2px solid #201255; border-radius: 10px; box-shadow: 0 2px 0 rgba(0,0,0,.35); font-family: "Black", "Ps Atkinson", sans-serif; letter-spacing: .02em; text-transform: uppercase; }
    .theme-gartic .btn.main:hover { background: linear-gradient(180deg, #ffffff 0%, #efe0ff 94%); }
    .theme-gartic .btn.line, .theme-gartic .pick { border-radius: 8px; }
    .theme-gartic h2, .theme-gartic .lb-title, .theme-gartic .window-head h1 { color: #5cffb6; font-family: "Black", "Ps Atkinson", sans-serif; letter-spacing: .02em; text-shadow: 0 2px 0 #201255; }
    .theme-gartic .prompt-main { font-family: "Black", "Ps Atkinson", sans-serif; text-transform: uppercase; letter-spacing: .02em; text-shadow: 0 2px 0 #201255; }
    .theme-gartic .swatch.on { box-shadow: 0 0 0 2px var(--panel), 0 0 0 3.5px #5cffb6; }
    .bg-desk .mask, .bg-all .mask, .bg-desk .lb-desk, .bg-all .lb-desk { background: var(--desk) var(--theme-image) center / var(--theme-size) var(--theme-repeat) fixed; }
    .bg-all .bar, .bg-all .opts, .bg-all .tools, .bg-all .tab, .bg-all .paperbar, .bg-all .lb-under {
      background: linear-gradient(var(--bar), var(--bar)), var(--theme-image) center / var(--theme-size) var(--theme-repeat) fixed; }
    /* windows, popups and menus stay solid over a see-through theme */
    .bg-all .window, .bg-all .pop, .bg-all .pick-list, .bg-all .health { --bar: var(--bar-solid); --panel: var(--panel-solid); }
    .bg-all .side, .bg-all .lb-left, .bg-all .lb-right {
      background: linear-gradient(var(--panel), var(--panel)), var(--theme-image) center / var(--theme-size) var(--theme-repeat) fixed; }
    .paper-edge { position: absolute; pointer-events: none !important; box-shadow: 0 0 0 1px rgba(0,0,0,.28), 0 14px 30px -14px rgba(0,0,0,.6); }
    .paper-cover { position: absolute; background: #fff; }
    .turn-desk { clip-path: polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, var(--t1x, 0) var(--t1y, 0), var(--t2x, 0) var(--t2y, 0), var(--t3x, 0) var(--t3y, 0), var(--t4x, 0) var(--t4y, 0), var(--t1x, 0) var(--t1y, 0)); }
    .pop-root { position: absolute; inset: 0; z-index: 20; pointer-events: none !important; }
    .pop-root > * { pointer-events: auto; }
    .pop-layer { position: absolute; inset: 0; background: var(--shade); display: flex; align-items: center; justify-content: center; }
    .pop { width: min(440px, calc(100vw - 40px)); background: var(--panel); border: 1px solid var(--line); border-radius: 8px; box-shadow: 0 24px 60px -12px rgba(0,0,0,.6); overflow: hidden; }
    .pop-head { display: flex; align-items: center; gap: 8px; min-height: calc(var(--s) * 50px); padding: 0 8px 0 18px; border-bottom: 1px solid var(--line); background: var(--bar); }
    .pop-head h2 { flex: 1; height: auto; font-size: calc(var(--s) * 16px); }
    .pop-body { padding: 16px 18px 6px; }
    .pop-body p { margin: 0 0 10px; font-size: calc(var(--s) * 14.5px); line-height: 1.45; color: var(--text); }
    .pop-actions { display: flex; justify-content: flex-end; gap: 8px; padding: 10px 18px 16px; }
    .pop-actions .btn { min-width: calc(var(--s) * 110px); justify-content: center; }
    .countdown { position: absolute; inset: 0 var(--room-r, 0px) 0 var(--room-l, 0px); display: grid; grid-template-rows: calc(var(--s) * 58px) minmax(0, 1fr); background: var(--bar); }
    .countdown > .bar { position: static; }
    .cd-desk { background: var(--desk); display: flex; align-items: center; justify-content: center; padding: 40px; }
    /* a message, not a drawing: in the theme's colours (the paper stays white only for drawings and sentences) */
    .cd-paper { width: min(100%, calc((100vh - 140px) * 1516 / 848)); aspect-ratio: 1516 / 848; background: var(--panel); color: var(--text); box-shadow: 0 0 0 1px var(--line), 0 14px 30px -14px rgba(0,0,0,.6); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; }
    .cd-num { font-size: clamp(90px, 20vh, 220px); font-weight: 700; line-height: 1; font-variant-numeric: tabular-nums; }
    .cd-num.go { font-size: clamp(48px, 9vh, 110px); }
    .cd-note { font-size: calc(var(--s) * 18px); color: var(--muted); }
    .cd-bar { width: min(320px, 40%); height: 6px; border-radius: 3px; background: var(--soft); overflow: hidden; }
    .cd-bar i { display: block; height: 100%; width: 0; background: var(--text); }
    .theme-gartic .cd-num { font-family: "Black", "Ps Atkinson", sans-serif; color: #5cffb6; text-shadow: 0 4px 0 #201255; }
    /* creator panel (interface/creator-dock.js): over the screens, under the windows */
    .cr-dock { position: absolute; right: calc(var(--room-r, 0px) + 16px); bottom: calc(var(--s) * 70px); z-index: 18; width: min(340px, calc(100vw - 32px)); max-height: min(520px, calc(100vh - 120px)); display: flex; flex-direction: column; background: var(--panel); border: 1px solid var(--line); border-radius: 8px; box-shadow: 0 18px 40px -12px rgba(0,0,0,.7); overflow: hidden; }
    .cr-dock.folded { width: auto; }
    .cr-head { display: flex; align-items: center; gap: 8px; padding: 8px 8px 8px 12px; background: var(--bar); border-bottom: 1px solid var(--line); }
    .cr-dock.folded .cr-head { border-bottom: 0; }
    .cr-head b { flex: 1; font-size: calc(var(--s) * 14px); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .cr-dot { width: 9px; height: 9px; border-radius: 5px; background: #8a8a8a; flex: none; }
    .cr-dot.joined { background: #3fbf6f; box-shadow: 0 0 0 3px rgba(63,191,111,.25); }
    .cr-dot.connecting, .cr-dot.lost { background: #d9a400; }
    .cr-body { padding: 10px 12px 12px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; }
    .cr-note { margin: 0; color: var(--muted); font-size: calc(var(--s) * 13px); }
    .cr-big { display: flex; align-items: baseline; gap: 10px; }
    .cr-big b { font-size: calc(var(--s) * 40px); line-height: 1; font-variant-numeric: tabular-nums; }
    .cr-list { display: flex; flex-direction: column; gap: 4px; margin: 0; padding: 0; list-style: none; }
    .cr-list li { display: flex; align-items: center; gap: 8px; min-height: calc(var(--s) * 30px); }
    .cr-list li > span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    .cr-list small { color: var(--muted); }
    .cr-n { font-variant-numeric: tabular-nums; font-weight: 700; min-width: 2.2em; }
    .cr-bar { height: 6px; border-radius: 3px; background: var(--soft); overflow: hidden; flex: none; width: 70px; }
    .cr-bar i { display: block; height: 100%; background: var(--text); }
    .cr-ranking { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 14px; }
    .cr-place { display: flex; flex-direction: column; gap: 6px; padding: 8px; border: 1px solid var(--line); border-radius: 6px; background: var(--bar); }
    .cr-place canvas { width: 100%; aspect-ratio: 1516 / 848; background: #fff; border-radius: 2px; display: block; }
    .cr-place.first { box-shadow: 0 0 0 2px #d9a400; }
    .lb-player.verified { box-shadow: inset 3px 0 0 #3fbf6f; }
    .lb-tag.verified { color: #6fdc97; border-color: rgba(63, 191, 111, .6); }
    .lb-player.unverified { background: rgba(229, 72, 77, .13); box-shadow: inset 3px 0 0 #e5484d; }
    .lb-tag.unverified { color: #ff8f93; border-color: rgba(229, 72, 77, .6); }
    .health { position: absolute; right: calc(var(--room-r, 0px) + 16px); bottom: calc(var(--s) * 60px); z-index: 30; width: min(420px, calc(100vw - 32px)); padding: 12px 14px; border-radius: 8px; background: var(--panel); color: var(--text); border: 1px solid var(--line); box-shadow: 0 0 0 2px #d9a400, 0 18px 40px -12px rgba(0,0,0,.7); }
    .health-head { display: flex; align-items: center; gap: 8px; }
    .health-head b { flex: 1; font-size: calc(var(--s) * 15px); }
    .health ul { margin: 8px 0 0; padding-left: 18px; font-size: calc(var(--s) * 13.5px); }
    .health li { margin: 4px 0; color: var(--muted); }
    .health li b { color: var(--text); }
    .health p { margin: 8px 0 10px; font-size: calc(var(--s) * 13.5px); color: var(--muted); }
    .health-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    .health-table td { padding: 4px 12px 4px 0; }
    .health-table td.bad { color: #ff8a65; font-weight: 600; }
    /* the waiting layers about to go out (features/layers.js) */
    .health.layers-ask { width: min(360px, calc(100vw - 32px)); box-shadow: 0 0 0 2px var(--strong), 0 18px 40px -12px rgba(0,0,0,.7); }
    .layers-ask .ask-icon { display: flex; color: var(--strong); }
    .layers-ask .health-actions { justify-content: flex-end; }
    .layers-ask .health-actions.hidden { display: none; }
    .gridlines { position: absolute; pointer-events: none !important; }

    /* buttons */
    .btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 7px; flex: none;
      min-height: calc(var(--s) * 38px); min-width: calc(var(--s) * 38px); padding: 0 10px;
      border: 0; border-radius: var(--r-btn, 6px); background: transparent; color: var(--text); font-size: calc(var(--s) * 14px);
    }
    .btn:hover { background: var(--hover); }
    .btn.on { background: var(--on); }
    .btn.line { border: 1px solid var(--soft); background: var(--field); }
    .btn.line:hover { border-color: var(--faint); }
    .btn.square { padding: 0; }
    .btn.small { min-height: calc(var(--s) * 30px); min-width: calc(var(--s) * 30px); padding: 0 8px; font-size: calc(var(--s) * 13.5px); color: var(--muted); }
    .btn.small svg.icon { width: calc(var(--s) * 18px); height: calc(var(--s) * 18px); }
    .btn.main {
      min-height: calc(var(--s) * 40px); padding: 0 18px 0 14px; background: var(--strong); color: var(--on-strong);
      font-weight: 700; font-size: calc(var(--s) * 15px);
    }
    .btn.main:hover { background: var(--strong); filter: brightness(1.08); }
    .btn:focus-visible, input:focus-visible, select:focus-visible, .swatch:focus-visible, .sv:focus-visible, .hue:focus-visible { outline: 2px solid var(--text); outline-offset: 1px; }

    /* theme looks and animations (theme-fx.js) */
    .fx-host { isolation: isolate; }
    .fx-host:not(.bar):not(.opts):not(.tools):not(.side):not(.paperbar) { position: relative; overflow: hidden; }
    .fx { position: absolute; inset: 0; z-index: -1; pointer-events: none; width: 100%; height: 100%; display: block; background-position: center; }
    /* the panels scroll: the layer follows (theme-fx.js sets these) */
    .side.fx-host > .fx, .tools.fx-host > .fx { inset: auto 0 auto 0; top: var(--fx-top, 0px); height: var(--fx-h, 100%); }
    .fx-desk { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none !important; background-position: center; background-attachment: fixed;
      clip-path: polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, var(--paper-l, 0) var(--paper-t, 0), var(--paper-r, 0) var(--paper-t, 0), var(--paper-r, 0) var(--paper-b, 0), var(--paper-l, 0) var(--paper-b, 0), var(--paper-l, 0) var(--paper-t, 0)); }
    .fx-desk.hidden { display: none; }
    .pick-outline .tool.on:not(.mode) { background: transparent; box-shadow: inset 0 0 0 2px var(--text); }
    .pick-glow .tool.on:not(.mode) { background: transparent; box-shadow: inset 0 0 0 1.5px var(--glow), 0 0 10px 1px var(--glow); color: var(--glow); }
    .glow-main .tool.on:not(.mode), .glow-main header.bar .btn.main, .glow-all .tool.on:not(.mode), .glow-all .btn.main { box-shadow: 0 0 0 1.5px var(--glow), 0 0 14px 2px var(--glow); }
    .glow-all .btn:not(.main):hover, .glow-all .tool:not(.on):hover { box-shadow: 0 0 0 1px var(--glow), 0 0 10px 0 var(--glow); }
    .glow-pulse .tool.on:not(.mode), .glow-pulse header.bar .btn.main { animation: ps-glow 2.2s ease-in-out infinite; }
    @keyframes ps-glow { 50% { box-shadow: 0 0 0 1px var(--glow), 0 0 4px 0 var(--glow); } }
    .no-lines > .bar, .no-lines > .opts, .no-lines > .tools, .no-lines > .side, .no-lines > .paperbar, .no-lines > .tab, .no-lines > .side > section { border-color: transparent !important; }
    .no-lines .tools hr, .no-lines .opt { border-color: transparent; }
    .shadows > .bar, .shadows > .opts { box-shadow: 0 6px 18px -6px rgba(0,0,0,.55); }
    .shadows > .tools, .shadows > .side, .shadows > .paperbar { box-shadow: 0 0 18px -4px rgba(0,0,0,.55); }
    .theme-editor .row > div { min-width: 38%; }
    .theme-editor .group-box + .group-box { margin-top: 18px; }
    .theme-editor .row .seg { flex-wrap: wrap; }

    /* top bar */
    .bar {
      position: absolute; left: var(--room-l, 0px); right: var(--room-r, 0px); top: 0; height: calc(var(--s) * 58px);
      display: flex; align-items: center; gap: calc(var(--s) * 16px); padding: 0 12px 0 14px;
      background: var(--bar); border-bottom: 1px solid var(--line); white-space: nowrap;
    }
    .brand { display: flex; align-items: center; gap: 10px; font-weight: 700; font-size: calc(var(--s) * 16px); letter-spacing: -.01em; }
    .logo { width: calc(var(--s) * 30px); height: calc(var(--s) * 30px); display: block; }
    .divider { width: 1px; align-self: stretch; margin: calc(var(--s) * 12px) 0; background: var(--soft); flex: none; }
    .prompt { flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; }
    .prompt-text { min-width: 0; }
    .prompt-main { font-size: calc(var(--s) * 19px); font-weight: 600; overflow: hidden; text-overflow: ellipsis; }
    .prompt-main.covered { color: var(--muted); font-weight: 400; }
    .prompt-sub { font-size: calc(var(--s) * 13.5px); color: var(--muted); overflow: hidden; text-overflow: ellipsis; }
    .clock { display: flex; align-items: center; gap: 10px; }
    .clock span { font-size: calc(var(--s) * 14px); color: var(--muted); margin-right: 6px; }
    .clock svg { width: calc(var(--s) * 30px); height: calc(var(--s) * 30px); display: block; flex: none; }
    /* a fixed box for the time: the font's digits aren't all as wide, and the ring moved with them */
    .clock b { font-size: calc(var(--s) * 21px); font-weight: 600; width: 3.1em; flex: none; text-align: left; }
    .clock .gone + b { width: 4.3em; }
    .clock .ready-count { display: flex; align-items: center; gap: 4px; margin-right: 8px; color: var(--muted); }
    .clock .ready-count svg.icon { width: calc(var(--s) * 18px); height: calc(var(--s) * 18px); }
    .clock .ready-count b { width: auto; font-size: calc(var(--s) * 17px); color: var(--text); }
    header.bar .btn.main.empty { background: transparent; color: var(--muted); box-shadow: inset 0 0 0 1.5px var(--soft); }
    header.bar .btn.main.handed-in { background: var(--field); color: var(--text); box-shadow: inset 0 0 0 1px var(--soft); }
    header.bar .btn.main.sending { background: var(--field); color: var(--muted); box-shadow: inset 0 0 0 1px var(--soft); cursor: progress; }
    .glow-pulse header.bar .btn.main.sending { animation: none; }
    .bar .btn:not(.main):not(.small) { color: var(--muted); }
    .bar .btn:not(.main):not(.small):hover { color: var(--text); }
    .muted { color: var(--muted); }

    /* options bar */
    .opts {
      position: absolute; left: var(--room-l, 0px); right: var(--room-r, 0px); top: calc(var(--s) * 58px); height: calc(var(--s) * 50px);
      display: flex; align-items: center; padding: 0 calc(12px + var(--guest-end, 0px)) 0 9px; white-space: nowrap; overflow-x: auto; overflow-y: hidden; scrollbar-width: none;
      background: var(--bar); border-bottom: 1px solid var(--line);
    }
    .cur { width: calc(var(--s) * 40px); display: flex; justify-content: center; flex: none; }
    .opt { display: flex; align-items: center; gap: 10px; padding: 0 14px; height: calc(var(--s) * 32px); border-left: 1px solid var(--soft); flex: none; }
    .opt-label { color: var(--muted); font-size: calc(var(--s) * 14px); }
    .presets { display: flex; gap: 2px; }
    .preset { width: calc(var(--s) * 30px); height: calc(var(--s) * 30px); border: 0; border-radius: var(--r-btn, 5px); padding: 0; background: transparent; color: var(--text); display: flex; align-items: center; justify-content: center; }
    .preset:hover { background: var(--hover); }
    .preset.on { background: var(--on); }
    .dot { display: block; border-radius: 50%; background: currentColor; }
    .number {
      width: calc(var(--s) * 54px); height: calc(var(--s) * 30px); padding: 0 8px; text-align: right; font: inherit; font-size: calc(var(--s) * 14px);
      color: var(--text); background: var(--field); border: 1px solid var(--soft); border-radius: 5px;
    }
    .number { -moz-appearance: textfield; }
    .number::-webkit-inner-spin-button, .number::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
    .opts .value { min-width: calc(var(--s) * 44px); text-align: right; font-size: calc(var(--s) * 14px); }
    .opts .light-cost { min-width: 26ch; text-align: left; white-space: nowrap; font-variant-numeric: tabular-nums; }
    .opts .light-cost.warn { color: #e0b341; }
    .opts .ascii-chars { width: calc(var(--s) * 120px); text-align: left; font-family: ui-monospace, Menlo, Consolas, monospace; }
    .opts.narrow .opt { gap: 6px; padding: 0 8px; }
    .opts.narrow input[type=range] { width: calc(var(--s) * 80px); }
    .opt-hint { padding: 0 14px; border-left: 1px solid var(--soft); font-size: calc(var(--s) * 14px); color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }

    .pick {
      height: calc(var(--s) * 30px); padding: 0 6px 0 10px; border-radius: 5px; border: 1px solid var(--soft); background: var(--field);
      display: inline-flex; align-items: center; gap: 6px; font-size: calc(var(--s) * 14px); color: var(--text); flex: none;
    }
    .pick:hover { border-color: var(--faint); }
    .pick-name.steady { display: inline-grid; }
    .pick-name.steady > * { grid-area: 1 / 1; }
    .pick-ghost { visibility: hidden; }
    .pick svg.icon { width: calc(var(--s) * 16px); height: calc(var(--s) * 16px); color: var(--faint); }
    .pick:disabled, .opt.off .pick { opacity: .4; pointer-events: none; }
    .pick-list {
      position: absolute; z-index: 5; display: flex; flex-direction: column; padding: 4px; min-width: 180px; max-width: 320px;
      background: var(--panel); border: 1px solid var(--line); border-radius: 6px; box-shadow: 0 14px 30px -10px rgba(0,0,0,.6);
    }
    .pick-item {
      display: flex; flex-direction: column; align-items: flex-start; gap: 1px; padding: 7px 12px; border: 0; border-radius: 4px;
      background: transparent; text-align: left; font-size: calc(var(--s) * 14px);
    }
    .pick-item small { font-size: calc(var(--s) * 13px); color: var(--muted); }
    .pick-item:hover { background: var(--hover); }
    .pick-item.on { background: var(--on); font-weight: 600; }
    .pick-item .pal-strip { align-self: stretch; margin-top: 4px; }
    .pick-group { padding: 8px 12px 2px; font-size: calc(var(--s) * 12px); font-weight: 700; color: var(--faint); }
    .pick-list:has(.pal-strip) { max-height: min(70vh, 640px); overflow-y: auto; width: calc(var(--s) * 300px); max-width: none; }
    .pal-strip { display: flex; height: 10px; border-radius: 3px; overflow: hidden; width: 100%; }
    .pal-strip i { flex: 1; }
    .pal-head { display: flex; align-items: center; gap: 8px; margin-top: 12px; }
    .pal-head .small-name { margin: 0; }
    .pal-pick { flex: 1; min-width: 0; display: flex; align-items: center; gap: 8px; }
    .pal-pick b { flex: 1; min-width: 0; text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-weight: 600; }
    .pal-pick small { color: var(--muted); }
    /* the room for the picked swatch's ring (3.5px), which the scrolling would cut */
    .side .swatches { max-height: calc(var(--s) * 200px); overflow-y: auto; padding: 4px; margin-left: -4px; margin-right: -4px; margin-top: 10px; }
    .side .swatches.recent { margin-top: 2px; }
    .pal-credit { font-size: calc(var(--s) * 12px); color: var(--faint); margin-top: 4px; }
    .pal-credit:empty { display: none; }
    .pal-window { display: grid; grid-template-columns: calc(var(--s) * 270px) minmax(0, 1fr); min-height: min(70vh, 620px); }
    .pal-list { background: var(--bar); border-right: 1px solid var(--line); padding: 8px; overflow: auto; max-height: min(76vh, 680px); }
    .pal-item { display: grid; grid-template-columns: 1fr auto; gap: 3px 10px; align-items: center; width: 100%; padding: 7px 8px; border: 0; border-radius: 6px; background: transparent; text-align: left; }
    .pal-item:hover { background: var(--hover); }
    .pal-item.on { background: var(--on); }
    .pal-item b { font-size: calc(var(--s) * 13.5px); font-weight: 600; }
    .pal-item small { color: var(--muted); font-size: calc(var(--s) * 12px); }
    .pal-item .pal-strip { grid-column: 1 / -1; }
    .pal-item.new { grid-template-columns: auto 1fr; color: var(--muted); }
    .pal-code { display: flex; gap: 6px; padding: 6px 4px 2px; }
    .pal-code input { min-width: 0; height: calc(var(--s) * 30px); }
    .pal-body { padding: 18px 22px; overflow: auto; max-height: min(76vh, 680px); }
    .pal-title { margin: 0 0 4px; font-size: calc(var(--s) * 20px); }
    .pal-grid { display: grid; grid-template-columns: repeat(auto-fill, calc(var(--s) * 42px)); gap: 6px; padding: 12px 0; }
    .pal-cell { position: relative; width: calc(var(--s) * 42px); height: calc(var(--s) * 42px); border-radius: 6px; box-shadow: inset 0 0 0 1px rgba(255,255,255,.14); padding: 0; border: 0; }
    .pal-cell input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; pointer-events: auto; }
    .pal-cell .pal-x { position: absolute; right: -6px; top: -6px; width: 20px; height: 20px; border-radius: 10px; border: 0; padding: 0; background: #1b1b1b; color: #fff; display: none; align-items: center; justify-content: center; z-index: 2; }
    .pal-cell .pal-x svg.icon { width: 12px; height: 12px; }
    .pal-cell:hover .pal-x { display: flex; }
    .pal-cell.add { display: flex; align-items: center; justify-content: center; background: transparent; border: 1.5px dashed var(--soft); box-shadow: none; color: var(--muted); }
    .pal-count { font-size: calc(var(--s) * 13px); padding-bottom: 10px; }
    .pal-paste-row { display: flex; flex-direction: column; align-items: stretch; gap: 8px; padding: 12px 16px; border-top: 1px solid var(--soft); }
    .pal-paste-row b { display: block; }
    .pal-paste-row small { display: block; color: var(--muted); font-size: calc(var(--s) * 12.5px); }
    .pal-paste-row .inline { align-items: flex-end; }
    .pal-paste { min-height: 60px; flex: 1; width: 100%; }
    /* your brushes (interface/brush-window.js): the list, the controls, the pad and the tile, the buttons at the bottom */
    .bw { display: grid; grid-template-columns: calc(var(--s) * 250px) minmax(0, 1fr); height: 100%; min-height: 0; }
    .bw .pal-list { max-height: none; min-height: 0; }
    .bw-item { cursor: pointer; }
    .bw-item small { color: #e0b341; }
    .bw-strip { grid-column: 1 / -1; display: block; width: 100%; height: calc(var(--s) * 26px); }
    .bw-full { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; margin: 6px 4px; }
    .note.warn { color: var(--text); box-shadow: inset 3px 0 0 #e0b341; }
    .note.warn div { color: var(--muted); margin-top: 4px; }
    .bw-main { display: flex; flex-direction: column; min-height: 0; min-width: 0; }
    .bw-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 14px 22px 14px; display: flex; flex-direction: column; gap: 14px; }
    .bw-head { display: flex; align-items: center; gap: 10px; }
    .bw-name { flex: 1; min-width: 0; font-size: calc(var(--s) * 17px); font-weight: 700; height: calc(var(--s) * 36px); }
    .bw-aside { font-weight: 400; margin-left: 8px; font-size: calc(var(--s) * 13px); }
    .bw-cols { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); gap: 20px; align-items: start; }
    .bw-side { display: flex; flex-direction: column; gap: 12px; }
    .bw-side .row { padding: 6px 0; gap: 10px; }
    .bw-side .row > div:first-child { min-width: 0; }
    .bw-side .choice { min-height: calc(var(--s) * 30px); padding: 0 10px; font-size: calc(var(--s) * 13px); }
    .bw-side .seg button { padding: 0 6px; font-size: calc(var(--s) * 12.5px); }
    .bw-outline { display: flex; align-items: center; gap: 10px; font-size: calc(var(--s) * 14px); }
    .bw-outline > div { flex: 1; }
    .bw-outline small { display: block; color: var(--muted); font-size: calc(var(--s) * 13px); }
    .bw-tile-title { margin-top: 4px; font-size: calc(var(--s) * 14px); }
    .bw-tile-title .bw-aside { display: block; margin: 2px 0 0; }
    .bw-side .row .bw-range input[type=range] { width: calc(var(--s) * 120px); }
    .bw-value { min-width: calc(var(--s) * 38px); text-align: right; font-variant-numeric: tabular-nums; }
    .bw-small { margin: 0; font-size: calc(var(--s) * 13px); }
    .bw-pad { display: block; width: 100%; aspect-ratio: 4 / 1; height: auto; background: #fff; border-radius: 6px; box-shadow: inset 0 0 0 1px var(--line); touch-action: none; cursor: crosshair; }
    .bw-pad-bar { display: flex; align-items: center; gap: 10px; }
    .bw-pad-bar .bw-range { flex: 1; }
    .bw-pad-bar .bw-range input[type=range] { flex: 1; width: auto; }
    .bw-tile-wrap { display: flex; gap: 14px; align-items: flex-start; }
    .bw-tile { flex: none; width: calc(var(--s) * 160px); height: calc(var(--s) * 160px); border-radius: 4px; touch-action: none; cursor: pointer; }
    .bw-tile.off { opacity: .5; }
    .bw-tile-tools { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 8px; }
    .bw-tools { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
    .bw-tile-tools .seg button { padding: 0 4px; font-size: calc(var(--s) * 12.5px); }
    .bw-foot { flex: none; display: flex; align-items: center; gap: 8px; padding: 12px 22px; border-top: 1px solid var(--line); background: var(--bar); }
    .bw-said { flex: 1; text-align: right; font-size: calc(var(--s) * 13.5px); }
    .bw-side .choice, .bw-side .seg button { font-weight: 600; }
    .bw-steady { display: grid; }
    .bw-steady > * { grid-area: 1 / 1; }
    .bw-steady > .note:empty, .bw-ghost { visibility: hidden; }
    .brush-mine { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 2px; }
    .brush-edit { color: var(--muted); }
    .brush-new { width: 100%; height: calc(var(--s) * 36px); border: 0; border-radius: var(--r-btn, 5px); background: transparent; padding: 0 6px; display: flex; align-items: center; gap: 8px; color: var(--muted); font-size: calc(var(--s) * 13.5px); }
    .brush-new:hover { background: var(--hover); color: var(--text); }
    .chip { display: inline-block; width: 16px; height: 16px; border-radius: 4px; box-shadow: 0 0 0 1px rgba(0,0,0,.4); }
    .opt.off .opt-label, .opt.off output, .opt.off .value { opacity: .45; }
    .opt.off input, .opt.off .preset { opacity: .45; pointer-events: none; }
    input[type=range] { -webkit-appearance: none; appearance: none; background: transparent; height: 20px; margin: 0; width: calc(var(--s) * 130px); }
    input[type=range]::-webkit-slider-runnable-track { height: 4px; border-radius: 2px; background: linear-gradient(to right, var(--fill) calc(var(--v, .5) * 100%), var(--track) 0); }
    input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 14px; height: 14px; border-radius: 50%; margin-top: -5px; background: #fff; box-shadow: 0 0 0 1px rgba(0,0,0,.5); }
    input[type=color] { position: absolute; opacity: 0; width: 1px; height: 1px; pointer-events: none; }

    /* tools */
    .tools, .side { position: absolute; top: calc(var(--s) * 108px); bottom: 0; display: flex; flex-direction: column; background: var(--bar); overflow-y: auto; overflow-x: hidden; isolation: isolate; }
    /* isolation: the picked swatch (z-index 1) stayed above the windows */
    .tools { width: calc(var(--s) * 58px); align-items: center; gap: 2px; padding: 8px 0 6px; }
    .tools.at-left { left: var(--room-l, 0px); border-right: 1px solid var(--line); }
    .tools.at-right { right: var(--room-r, 0px); border-left: 1px solid var(--line); }
    .tools hr { width: calc(var(--s) * 30px); border: 0; height: 1px; background: var(--soft); margin: 6px 0; flex: none; }
    .tool { width: calc(var(--s) * 44px); height: calc(var(--s) * 42px); border: 0; border-radius: var(--r-tool, 6px); padding: 0; background: transparent; display: flex; align-items: center; justify-content: center; color: var(--text); flex: none; opacity: .86; }
    .tool svg.icon { width: calc(var(--s) * 24px); height: calc(var(--s) * 24px); }
    .tool:hover { background: var(--hover); opacity: 1; }
    .tool.on { background: var(--on); opacity: 1; }
    .tool.mode.on { background: transparent; box-shadow: inset 0 0 0 1.5px var(--faint); }
    .tools .grow { flex: 1; min-height: 8px; }
    .tools .tgroup { display: grid; grid-template-columns: repeat(var(--cols, 1), auto); gap: 2px; flex: none; }
    .tools.two { width: calc(var(--s) * 100px); --cols: 2; }
    .tools.two hr { width: calc(var(--s) * 74px); }
    /* Compact: a tight grid of tools, the colours in their own column (colour-column.js). Tight: the
       same buttons when the column wouldn't fit the window otherwise (tools-panel.js fit) */
    .tools:is(.compact, .tight) { gap: 0; padding: 6px 0 4px; }
    .tools.two:is(.compact, .tight) { width: calc(var(--s) * 90px); }
    .tools:is(.compact, .tight) .tgroup { gap: 1px; }
    .tools:is(.compact, .tight) .tool { width: calc(var(--s) * 40px); height: calc(var(--s) * 38px); }
    .tools.tight:not(.two, .compact) .tool { height: calc(var(--s) * 36px); }
    .tools:is(.compact, .tight) hr { margin: 2px 0; }
    .tools.two:is(.compact, .tight) hr { width: calc(var(--s) * 66px); }
    .tools.compact .colour-now { display: none; }
    .colours { position: absolute; top: calc(var(--s) * 108px); bottom: 0; width: calc(var(--s) * 86px); display: flex; flex-direction: column; align-items: center; gap: 6px;
      padding: 8px 0 6px; background: var(--bar); overflow-y: auto; overflow-x: hidden; isolation: isolate; scrollbar-width: none; }
    .colours.at-left { left: var(--room-l, 0px); border-right: 1px solid var(--line); }
    .colours.at-right { right: var(--room-r, 0px); border-left: 1px solid var(--line); }
    .cc-head { display: flex; flex-direction: column; align-items: center; gap: 2px; flex: none; }
    .cc-now { width: calc(var(--s) * 68px); height: calc(var(--s) * 30px); border: 0; padding: 0; border-radius: var(--r-tool, 6px); box-shadow: 0 0 0 1px rgba(0,0,0,.55), inset 0 0 0 1px rgba(255,255,255,.18); }
    .cc-swatches { display: grid; grid-template-columns: repeat(var(--cc-cols, 2), var(--cc-sw, calc(var(--s) * 32px))); gap: var(--cc-gap, 4px);
      justify-content: center; align-content: start; width: calc(100% - 12px); flex: none; padding: 3px; }
    /* the palette takes the height that's left: colour-column.js fits every swatch in it */
    .cc-swatches:not(.recent) { flex: 1 1 auto; min-height: 0; overflow-y: auto; scrollbar-width: thin; scrollbar-color: var(--soft) transparent; }
    .cc-swatches .swatch { width: 100%; }
    .colours hr { width: calc(var(--s) * 60px); border: 0; height: 1px; background: var(--soft); margin: 2px 0; flex: none; }
    .cc-more { margin-top: auto; flex: none; }
    .tool { position: relative; }
    .tool .key { position: absolute; right: 3px; bottom: 2px; font-size: calc(var(--s) * 9.5px); font-weight: 700; line-height: 1; color: var(--muted); pointer-events: none; }
    .colour-now { width: calc(var(--s) * 34px); height: calc(var(--s) * 34px); border: 0; padding: 0; border-radius: var(--r-tool, 6px); margin: 8px 0 4px; flex: none; box-shadow: 0 0 0 1px rgba(0,0,0,.55), inset 0 0 0 1px rgba(255,255,255,.18); }
    .fold { width: calc(var(--s) * 44px); height: calc(var(--s) * 30px); border: 0; border-radius: var(--r-tool, 6px); padding: 0; background: transparent; color: var(--faint); display: flex; align-items: center; justify-content: center; flex: none; }
    .fold:hover { background: var(--hover); color: var(--text); }
    .fold svg.icon { width: calc(var(--s) * 18px); height: calc(var(--s) * 18px); }

    .tab { position: absolute; top: calc(var(--s) * 108px); bottom: 0; width: 22px; padding: 0; border: 0; background: var(--bar); color: var(--faint); display: flex; align-items: center; justify-content: center; }
    .tab:hover { color: var(--text); }
    .tab.at-left { left: var(--room-l, 0px); border-right: 1px solid var(--line); }
    .tab.at-right { right: var(--room-r, 0px); border-left: 1px solid var(--line); }
    .tab svg.icon { width: 16px; height: 16px; }
    .handle { position: absolute; top: calc(var(--s) * 108px); bottom: 0; width: 8px; cursor: col-resize; border: 0; padding: 0; background: transparent; touch-action: none; }
    .handle:hover, .handle.dragging { background: var(--faint); opacity: .4; }

    /* side panels */
    .side { background: var(--panel); }
    .side.at-right { right: var(--room-r, 0px); border-left: 1px solid var(--line); }
    .side.at-left { left: var(--room-l, 0px); border-right: 1px solid var(--line); }
    section { padding: 0 14px 14px; border-bottom: 1px solid var(--line); display: flex; flex-direction: column; }
    h2 { margin: 0; height: calc(var(--s) * 40px); display: flex; align-items: center; gap: 8px; font-size: calc(var(--s) * 14px); font-weight: 700; flex: none; }
    h2 .aside { margin-left: auto; display: flex; align-items: center; gap: 8px; font-weight: 400; color: var(--muted); }
    h2 .btn.small { margin-right: -6px; }
    .chip { width: calc(var(--s) * 20px); height: calc(var(--s) * 20px); border: 0; padding: 0; border-radius: 4px; box-shadow: 0 0 0 1px rgba(0,0,0,.5), inset 0 0 0 1px rgba(255,255,255,.15); flex: none; }
    .hex { font-size: calc(var(--s) * 14px); color: var(--muted); }
    .sv {
      position: relative; height: calc(var(--s) * 132px); border-radius: 4px; cursor: crosshair; touch-action: none; flex: none;
      background: linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(var(--hue, 0) 100% 50%));
    }
    .sv::after {
      content: ""; position: absolute; width: 12px; height: 12px; border-radius: 50%; pointer-events: none;
      left: calc(var(--sx, 1) * 100%); top: calc(var(--vy, 0) * 100%); transform: translate(-50%, -50%);
      box-shadow: 0 0 0 2px #fff, 0 0 0 3px rgba(0,0,0,.5);
    }
    .hue { position: relative; height: 12px; border-radius: 6px; margin-top: 12px; cursor: pointer; touch-action: none; flex: none; background: linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00); }
    .hue::after {
      content: ""; position: absolute; top: 50%; left: calc(var(--hx, 0) * 100%); width: 6px; height: 18px; pointer-events: none;
      transform: translate(-50%, -50%); border-radius: 2px; box-shadow: 0 0 0 2px #fff, 0 0 0 3px rgba(0,0,0,.5);
    }
    .swatches { display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: 3px; margin-top: 14px; }
    .swatch { aspect-ratio: 1; border: 0; border-radius: 3px; padding: 0; box-shadow: inset 0 0 0 1px rgba(127,127,127,.25); }
    .swatch.on { box-shadow: 0 0 0 2px var(--panel), 0 0 0 3.5px var(--text); position: relative; z-index: 1; }
    .small-name { font-size: calc(var(--s) * 13.5px); color: var(--muted); margin-top: 14px; }
    .swatches.recent { margin-top: 6px; }

    /* brushes: a list to scroll, by kind, each with its stroke as Gartic will show it */
    /* brushes and layers share what's left under the colour, each list scrolls on its own */
    .side > section { flex: none; }
    .side > section.grow { flex: 1 1 0; min-height: calc(var(--s) * 190px); }
    .anim-box { position: relative; }
    .anim-player { display: block; width: 100%; aspect-ratio: 1516 / 848; border-radius: 3px; background: #fff; box-shadow: 0 0 0 1px rgba(0,0,0,.5); cursor: pointer; }
    .anim-badge { position: absolute; left: 6px; bottom: 6px; padding: 1px 8px; border-radius: 10px; background: rgba(20,20,20,.78); color: #fff; font-size: calc(var(--s) * 12px); font-weight: 600; pointer-events: none; }
    .anim-badge.now { background: var(--ink); color: var(--ink-text, #fff); box-shadow: 0 0 0 1px var(--ink-edge); }
    .anim-row { display: flex; align-items: center; gap: 8px; margin-top: 8px; font-size: calc(var(--s) * 13.5px); }
    .anim-row .seg { flex: 1; }
    .anim-row .seg button { padding: 0 4px; }
    .anim-strip { display: grid; grid-template-columns: repeat(var(--n, 5), minmax(0, 1fr)); gap: 4px; margin-top: 10px; }
    .anim-strip .frame { padding: 0; border: 0; background: transparent; display: flex; flex-direction: column; gap: 3px; color: var(--muted); font-size: calc(var(--s) * 12px); text-align: center; min-width: 0; }
    .anim-strip .pic { display: block; width: 100%; aspect-ratio: 1516 / 848; border-radius: 2px; background: #fff; box-shadow: 0 0 0 1px rgba(0,0,0,.5); }
    .anim-strip .frame.showing .pic { box-shadow: 0 0 0 1px rgba(0,0,0,.5), 0 0 0 2.5px var(--text); }
    .anim-strip .frame.now span { color: var(--text); font-weight: 600; }
    .anim-strip .frame.later .pic { background: transparent; box-shadow: none; border: 1.5px dashed var(--soft); }
    .anim-note { margin: 10px 0 0; font-size: calc(var(--s) * 12.5px); color: var(--faint); }
    .flip-nav { gap: 4px; }
    .flip-count { flex: none; width: 4.6em; text-align: center; font-variant-numeric: tabular-nums; }
    .flip-gap { flex: 1; }
    .flip-section .btn:disabled { opacity: .35; cursor: default; }
    .flip-each { flex: 1; min-width: 0; font-size: calc(var(--s) * 12.5px); }
    .flip-sending { font-variant-numeric: tabular-nums; }
    .flip-play { position: absolute; pointer-events: auto; cursor: pointer; background: #fff; transform-origin: 50% 50%; }
    .brush-list { flex: 1 1 auto; min-height: 0; overflow-y: auto; margin: 0 -14px; padding: 0 8px; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); background: var(--field); }
    .brush-list.idle .brush { opacity: .55; }
    .brush-list.idle .brush:hover { opacity: 1; }
    .brush-group h3 { margin: 0; padding: 10px 6px 4px; font-size: calc(var(--s) * 12.5px); font-weight: 600; color: var(--faint); }
    .brush { width: 100%; height: calc(var(--s) * 40px); border: 0; border-radius: var(--r-btn, 5px); background: transparent; padding: 0 6px; display: grid; grid-template-columns: calc(var(--s) * 104px) minmax(0, 1fr); align-items: center; gap: 8px; text-align: left; }
    .brush:hover { background: var(--hover); }
    .brush.on { background: var(--on); }
    .brush .name { font-size: calc(var(--s) * 13.5px); line-height: 1.15; color: var(--muted); overflow: hidden; overflow-wrap: anywhere; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
    .brush.on .name { color: var(--text); font-weight: 600; }
    .brush .stroke { display: block; width: 100%; height: calc(var(--s) * 30px); }
    .brush-group:last-child { padding-bottom: 6px; }
    .replay { margin-top: 8px; font-size: calc(var(--s) * 13.5px); color: var(--muted); }
    .layers { position: relative; flex: 1 1 auto; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; margin: 0 -14px; background: var(--field); border-bottom: 1px solid var(--line); }
    .layers > .layer { flex: none; }
    .layer { position: relative; display: flex; align-items: center; gap: 6px; min-height: calc(var(--s) * 42px); padding: 0 6px; border-top: 1px solid var(--line); cursor: pointer; background: var(--panel); }
    .layer:last-child { border-bottom: 1px solid var(--line); }
    .layers .layer:first-child { border-top: 0; }
    .layer.on { background: var(--on); }
    .layer .eye { width: 32px; height: 32px; border: 0; border-radius: 5px; background: transparent; display: flex; align-items: center; justify-content: center; color: var(--text); flex: none; }
    .layer button.eye:hover { background: var(--hover); }
    .layer .eye.still { opacity: .5; }
    .layer .name { flex: 1; min-width: 0; padding-left: 4px; }
    .layer .name b { display: block; font-weight: 600; font-size: calc(var(--s) * 14.5px); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .layer .name small { display: block; color: var(--muted); font-size: calc(var(--s) * 12.5px); }
    .layer .btn.small:disabled { opacity: .35; cursor: default; background: transparent; }
    .layer.hidden-layer .name { opacity: .6; }
    .layer.sent-under { cursor: default; }
    .layer .grip { width: 20px; height: 32px; display: flex; align-items: center; justify-content: center; color: var(--muted); cursor: grab; touch-action: none; flex: none; }
    .layer .grip svg.icon { width: 18px; height: 18px; }
    .layer .grip-gap { width: 20px; flex: none; }
    .layer .name b svg.icon { display: inline-block; width: 14px; height: 14px; vertical-align: -2px; margin-right: 4px; }
    .layer.dragging { z-index: 2; box-shadow: 0 8px 20px -6px rgba(0,0,0,.6); cursor: grabbing; }
    .layer.drop-above { box-shadow: inset 0 2px 0 var(--text); }
    .layer.drop-below { box-shadow: inset 0 -2px 0 var(--text); }
    .layer input.rename { width: 100%; height: calc(var(--s) * 26px); padding: 0 6px; border: 1px solid var(--faint); border-radius: 4px; background: var(--field); color: var(--text); font: inherit; font-weight: 600; font-size: calc(var(--s) * 14px); }

    /* paper bar */
    .paperbar {
      position: absolute; bottom: 0; height: calc(var(--s) * 46px); display: flex; align-items: center; gap: 4px;
      padding: 0 10px; background: var(--bar); border-top: 1px solid var(--line); white-space: nowrap; overflow: hidden;
    }
    /* a narrow bar: the buttons keep only their icons (the name is on hover) */
    .paperbar:not(.lb-under) { container-type: inline-size; }
    @container (max-width: 1000px) { .paperbar .lbl { display: none; } }
    .paperbar .btn { color: var(--text); opacity: .86; }
    .paperbar .btn:hover, .paperbar .btn.on { opacity: 1; }
    .paperbar .btn.small { opacity: 1; }
    .paperbar .btn.main { color: var(--on-strong); opacity: 1; }
    .paperbar .sep { width: 1px; height: 22px; background: var(--soft); margin: 0 6px; flex: none; }
    .paperbar.narrow { gap: 1px; padding: 0 6px; }
    .paperbar.narrow .sep { margin: 0 3px; }
    .paperbar.narrow .sending { gap: 6px; padding-left: 6px; }
    .paperbar .btn:disabled { opacity: .35; pointer-events: none; }
    .tools .tool:disabled { opacity: .35; cursor: default; }
    .btn.theme-flip.off { opacity: .4; cursor: default; }
    .btn.theme-flip.off:hover { background: transparent; }
    .zoom-level { min-width: calc(var(--s) * 52px); }
    .sending { margin-left: auto; display: flex; align-items: center; gap: 12px; font-size: calc(var(--s) * 14px); color: var(--muted); padding-left: 12px; }
    .sending { min-width: 0; }
    .sending span { overflow: hidden; text-overflow: ellipsis; min-width: 0; }
    .meter { display: flex; gap: 3px; flex: none; }
    .meter i { width: calc(var(--s) * 7px); height: calc(var(--s) * 16px); border-radius: 1.5px; background: var(--soft); }
    .meter i.used { background: var(--text); }

    .album-back, .mod-back {
      position: absolute; display: flex; align-items: center; gap: 7px; height: 34px; padding: 0 12px 0 10px;
      border: 0; border-radius: 6px; font-size: 14px; font-weight: 600; background: rgba(44, 44, 44, .9); color: #f1f1f1;
    }
    .album-back:hover, .mod-back:hover { background: rgba(44, 44, 44, 1); }
    .album-back svg.icon, .mod-back svg.icon { width: 18px; height: 18px; }
    /* Classic: in the colours of Gartic's tools box, under it (interface/layout.js) */
    .corner {
      position: absolute; display: flex; align-items: center; justify-content: center; gap: 8px; height: 40px; padding: 0 10px;
      border: 2px solid rgba(255, 110, 153, .3); border-radius: 9px; background: rgba(94, 24, 51, .6); box-shadow: 0 0 0 3px rgba(94, 24, 51, .6);
      color: #fff; font-family: "Bold", var(--font); font-size: 14px; font-weight: 600; white-space: nowrap;
    }
    .corner:hover { border-color: #ff8eaf; background: rgba(94, 24, 51, .8); }
    .corner.tight { padding: 0; }
    .corner .logo { width: 22px; height: 22px; border-radius: 5px; flex: none; }
    .album-back, .mod-back { left: 50%; bottom: 8px; transform: translateX(-50%); }

    /* Settings › Extensions (settings/extensions.js) */
    .x-cards { display: flex; flex-direction: column; gap: 12px; }
    .x-card { padding: 12px 14px; border: 1px solid var(--line); border-radius: 8px; background: var(--bar); }
    .x-card[data-state="never"] { opacity: .6; }
    .x-card-head { display: flex; align-items: center; gap: 12px; }
    .x-name { flex: 1; display: flex; flex-direction: column; }
    .x-name small, .x-what { color: var(--muted); }
    .x-what { margin: 8px 0 4px; font-size: calc(var(--s) * 13px); line-height: 1.4; }
    .x-state { font-size: calc(var(--s) * 12px); padding: 3px 9px; border-radius: 10px; background: var(--soft); white-space: nowrap; }
    .x-card[data-state="here"] .x-state { background: var(--on); }
    .x-card .row { padding-left: 0; padding-right: 0; }
    .x-icon { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; flex: none; border-radius: 7px; background: #301a6b; color: #5cffb6; }
    .x-icon img { width: 100%; height: 100%; border-radius: 7px; object-fit: cover; }
    .x-icon .icon { width: 20px; height: 20px; }

    /* Settings where no screen of ours has its button (layout.js placeGear) */
    .gear-dock {
      position: absolute; left: 16px; bottom: 16px; height: 46px; display: flex; align-items: center; gap: 7px; padding: 0 11px;
      background: var(--bar); color: var(--text); border: 1px solid var(--line); border-radius: 8px; box-shadow: 0 12px 30px -12px rgba(0,0,0,.6);
    }
    .gear-dock .logo { width: 24px; height: 24px; border-radius: 5px; }
    .gear-dock .icon { width: 20px; height: 20px; }
    .gear-dock:hover { border-color: var(--text); }
    /* Classic: dressed like the way back above it */
    .gear-dock.by-corner {
      height: 40px; padding: 0; justify-content: center; color: #fff;
      border: 2px solid rgba(255, 110, 153, .3); border-radius: 9px; background: rgba(94, 24, 51, .6); box-shadow: 0 0 0 3px rgba(94, 24, 51, .6);
    }
    .gear-dock.by-corner:hover { border-color: #ff8eaf; background: rgba(94, 24, 51, .8); }
    .gear-dock.by-corner .logo { display: none; }

    /* gallery */
    .keeper {
      position: absolute; left: 16px; bottom: 16px; display: flex; align-items: center; gap: 4px; padding: 6px;
      background: var(--bar); border: 1px solid var(--line); border-radius: 8px; box-shadow: 0 12px 30px -12px rgba(0,0,0,.6);
    }
    .keeper .muted { padding: 0 6px; font-size: calc(var(--s) * 14px); }
    .gallery-head { display: flex; align-items: flex-start; gap: 16px; }
    .gallery-head .explain { margin: 0; flex: 1; }
    .gallery { display: grid; grid-template-columns: repeat(auto-fill, minmax(calc(var(--s) * 230px), 1fr)); gap: 14px; }
    .kept { display: flex; flex-direction: column; gap: 8px; padding: 8px; border: 1px solid var(--line); border-radius: 6px; background: var(--bar); }
    .kept img { display: block; width: 100%; aspect-ratio: 1516 / 848; object-fit: contain; background: #fff; border-radius: 2px; box-shadow: 0 0 0 1px rgba(0,0,0,.2); }
    .kept-text b { display: block; font-weight: 600; font-size: calc(var(--s) * 14.5px); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .kept-text small { display: block; font-size: calc(var(--s) * 13px); color: var(--muted); }
    .kept-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .kept-actions span { font-size: calc(var(--s) * 13px); color: var(--muted); }

    /* lobby */
    .lobby-screen, .album-screen, .turn-screen, .mod-screen {
      position: absolute; inset: 0 var(--room-r, 0px) 0 var(--room-l, 0px); display: grid; background: var(--bar);
      grid-template-columns: calc(var(--s) * 300px) minmax(0, 1fr) calc(var(--s) * 344px);
      grid-template-rows: calc(var(--s) * 58px) calc(var(--s) * 50px) minmax(0, 1fr) calc(var(--s) * 46px);
      grid-template-areas: "top top top" "opts opts opts" "left desk right" "under under under";
    }
    .lobby-screen > .bar, .album-screen > .bar, .turn-screen > .bar, .mod-screen > .bar { grid-area: top; position: static; }
    .lobby-screen > .opts, .album-screen > .opts, .turn-screen > .opts, .mod-screen > .opts { grid-area: opts; position: static; gap: 8px; }
    .lb-opts .sep { width: 1px; height: 22px; background: var(--soft); margin: 0 6px; }
    .lb-opts .btn.line { min-height: calc(var(--s) * 32px); }
    .lb-title { flex: 1; min-width: 0; }
    .lb-title b { display: block; font-size: calc(var(--s) * 19px); font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .lb-title span { display: block; font-size: calc(var(--s) * 13.5px); color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .lb-left { grid-area: left; background: var(--panel); border-right: 1px solid var(--line); display: flex; flex-direction: column; min-height: 0; }
    .lb-left .pick { width: 100%; justify-content: space-between; }
    .lb-players { flex: 1; min-height: 0; overflow: auto; }
    .lb-player { display: flex; align-items: center; gap: 12px; min-height: calc(var(--s) * 52px); padding: 0 14px; border-bottom: 1px solid var(--line); }
    .lb-avatar { width: calc(var(--s) * 36px); height: calc(var(--s) * 36px); border-radius: 50%; flex: none; background: #d9d9d9 center / cover no-repeat; }
    .lb-player.free .lb-avatar { background: transparent; border: 1.5px dashed var(--soft); }
    .lb-nick { flex: 1; min-width: 0; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .lb-player.free .lb-nick { color: var(--faint); font-weight: 400; }
    .lb-tag { font-size: calc(var(--s) * 12.5px); color: var(--muted); border: 1px solid var(--soft); border-radius: 4px; padding: 1px 6px; }
    /* as Gartic marks them: the moderator blocked something of theirs */
    .lb-player.blocked { background: rgba(229, 72, 77, .13); box-shadow: inset 3px 0 0 #e5484d; }
    .lb-tag.blocked { color: #ff8f93; border-color: rgba(229, 72, 77, .6); }
    .lb-crown { display: flex; }
    .lb-kick { color: var(--faint); }
    /* hidden from the stream (features/hidden.js) */
    .lb-hidebox { display: inline-flex; align-items: center; gap: 6px; flex: none; }
    .lb-hide { color: var(--faint); }
    .lb-hide.on { color: var(--text); }
    .al-tile.held { background: transparent; border: 1.5px solid currentColor; }
    .al-tile.held .t-wait { font-weight: 600; }
    .al-pass .al-count { display: inline-flex; align-items: center; justify-content: center; min-width: 22px; height: 22px; padding: 0 6px; border-radius: 11px; background: var(--on-strong); color: var(--strong); font-size: calc(var(--s) * 12.5px); font-weight: 700; margin-left: 2px; }
    .md-desk { overflow: auto; }
    .md-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(calc(var(--s) * 240px), 1fr)); gap: 12px; }
    .md-card { position: relative; display: flex; flex-direction: column; padding: 0; border: 0; border-radius: 8px; overflow: hidden; background: var(--panel); color: var(--text); text-align: left; box-shadow: 0 1px 0 rgba(0,0,0,.25); }
    .md-pic { aspect-ratio: 1516 / 848; background: #fff; color: #1b1b1b; display: flex; align-items: center; justify-content: center; text-align: center; padding: 0 8%; font-size: calc(var(--s) * 17px); font-weight: 600; overflow-wrap: anywhere; }
    .md-pic img { width: 100%; height: 100%; object-fit: contain; display: block; }
    .md-pic.text { padding: 0 8%; }
    .md-card .md-pic img { padding: 0; }
    .md-foot { display: flex; align-items: center; gap: 8px; min-height: calc(var(--s) * 40px); padding: 0 10px; font-size: calc(var(--s) * 13.5px); }
    .md-state { margin-left: auto; display: inline-flex; align-items: center; gap: 5px; font-weight: 600; color: #3ecf8e; }
    .md-state svg.icon { width: 16px; height: 16px; }
    .md-card.blocked { box-shadow: inset 0 0 0 2px #e5484d; }
    .md-card.blocked .md-pic { filter: blur(6px) saturate(.4); opacity: .5; }
    .md-card.blocked .md-state { color: #ff8a8d; }
    .md-why { position: absolute; left: 10px; top: 10px; display: inline-flex; align-items: center; gap: 6px; min-height: 26px; padding: 0 10px; border-radius: 13px; background: #e5484d; color: #fff; font-size: calc(var(--s) * 12.5px); font-weight: 600; }
    .md-why svg.icon { width: 15px; height: 15px; }
    .md-count { color: #ff9a9d; border-color: rgba(229,72,77,.5); }
    .md-wait { margin: 12% auto 0; max-width: 520px; text-align: center; display: flex; flex-direction: column; gap: 8px; }
    .md-wait b { font-size: calc(var(--s) * 20px); }
    .md-wait p { margin: 0; opacity: .85; }
    .word-chips { display: flex; flex-wrap: wrap; gap: 6px; padding: 10px 0; }
    .word-chip { display: inline-flex; align-items: center; gap: 4px; min-height: 28px; padding: 0 10px; border: 0; border-radius: 14px; background: var(--on); color: var(--text); font-size: calc(var(--s) * 13.5px); }
    .word-chip.mine { padding-right: 2px; }
    .word-chip.off { background: transparent; border: 1px dashed var(--soft); color: var(--faint); text-decoration: line-through; }
    .words-off { opacity: .45; pointer-events: none; }
    .try-box { display: flex; flex-direction: column; gap: 8px; padding: 12px 0; }
    .try-result .caught { color: #ff8a8d; font-weight: 600; }
    .try-result .clean { color: #3ecf8e; font-weight: 600; }
    .pop-steps { margin: 0 0 12px; padding-left: 20px; line-height: 1.5; }
    .pop-steps li { margin-bottom: 6px; }
    .pop-link { display: flex; align-items: center; gap: 8px; padding: 6px 6px 6px 10px; border-radius: 6px; background: var(--field); border: 1px solid var(--soft); font-size: calc(var(--s) * 13.5px); color: var(--muted); }
    .pop-link code { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: inherit; filter: blur(5px); user-select: none; }
    .pop-link.shown code { filter: none; user-select: text; }
    .pop-actions .grow { flex: 1; }
    .lb-kick:hover { color: var(--text); }
    .lb-more { padding: 12px 14px; font-size: calc(var(--s) * 13.5px); color: var(--faint); }
    .lb-desk { grid-area: desk; background: var(--desk); overflow: auto; padding: 22px 24px 28px; }
    .lb-head { height: auto; margin: 0 0 6px; font-size: calc(var(--s) * 17px); color: #f2f2f2; }
    .light .lb-head { color: #161616; }
    .lb-note { margin: 0 0 12px; color: #e6e6e6; font-size: calc(var(--s) * 14px); }
    .light .lb-note { color: #222; }
    .lb-tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(calc(var(--s) * 220px), 1fr)); grid-auto-rows: 1fr; gap: 12px; }
    .lb-tile { position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 10px; padding: 18px; min-height: calc(var(--s) * 210px); border: 0; border-radius: 8px; background: var(--panel); text-align: left; box-shadow: 0 1px 0 rgba(0,0,0,.25); }
    .lb-tile:hover:not(:disabled) { filter: brightness(1.08); }
    .lb-tile:disabled { cursor: default; }
    .lb-tile img, .lb-tile .lb-pic { width: calc(var(--s) * 80px); height: calc(var(--s) * 80px); display: block; }
    .lb-tile .lb-pic.custom { display: flex; align-items: center; justify-content: center; border-radius: 12px; background: var(--soft); color: var(--text); }
    .lb-tile .lb-pic.custom svg.icon { width: 46%; height: 46%; }
    .lb-tile b { max-width: 100%; font-size: calc(var(--s) * 18px); font-weight: 700; color: var(--text); overflow-wrap: anywhere; }
    .lb-tile > span { font-size: calc(var(--s) * 14.5px); color: var(--muted); line-height: 1.4; }
    .lb-tile > span:not([class]) { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 4; overflow: hidden; }
    .lb-tile.on { box-shadow: inset 0 0 0 2px var(--text); }
    .lb-check { position: absolute; top: 12px; right: 12px; width: 26px; height: 26px; border-radius: 50%; background: var(--text); color: var(--panel); display: none !important; align-items: center; justify-content: center; }
    .lb-tile.on .lb-check { display: flex !important; }
    .lb-check svg.icon { width: 16px; height: 16px; }
    .lb-right { grid-area: right; background: var(--panel); border-left: 1px solid var(--line); display: flex; flex-direction: column; min-height: 0; }
    .lb-rules-head { padding: 0 14px 12px; border-bottom: 1px solid var(--line); }
    .lb-rules-note { margin: -4px 0 0; font-size: calc(var(--s) * 13px); color: var(--muted); }
    .lb-rules-head .btn { margin-top: 8px; min-height: 28px; }
    .lb-rules { flex: 1; min-height: 0; overflow: auto; padding: 2px 14px 10px; }
    .lb-rule { padding: 10px 0; border-bottom: 1px solid var(--line); display: flex; flex-direction: column; gap: 4px; }
    .lb-rule:last-child { border-bottom: 0; }
    .lb-rule b { font-weight: 600; font-size: calc(var(--s) * 14.5px); }
    .lb-rule small { font-size: calc(var(--s) * 12.5px); color: var(--muted); }
    .lb-rule .pick { width: 100%; justify-content: space-between; margin-top: 4px; }
    .lb-under { grid-area: under; position: static; }
    .lb-status { flex: 1; text-align: center; color: var(--muted); font-size: calc(var(--s) * 14px); overflow: hidden; text-overflow: ellipsis; }
    .lb-textarea { min-height: 150px; resize: vertical; font: inherit; font-size: calc(var(--s) * 14px); line-height: 1.45; color: var(--text); background: var(--field); border: 1px solid var(--soft); border-radius: 6px; padding: 8px 10px; }
    .lb-actions { display: flex; align-items: center; gap: 8px; padding-top: 14px; border-top: 1px solid var(--line); }
    .lb-actions .grow { flex: 1; }

    /* album: the lobby's grid, with the page on the desk */
    .seg { display: flex; gap: 2px; padding: 2px; background: var(--field); border: 1px solid var(--soft); border-radius: 6px; }
    .seg button { flex: 1; min-height: calc(var(--s) * 28px); border: 0; border-radius: 4px; background: transparent; font-size: calc(var(--s) * 13.5px); color: var(--muted); padding: 0 8px; white-space: nowrap; }
    .seg button.on { background: var(--on); color: var(--text); font-weight: 600; }
    .seg button:disabled { cursor: default; }
    .seg.locked button:not(.on), .seg.unset button { color: var(--faint); }
    .switch:disabled { cursor: default; opacity: .55; }
    .album-screen .btn:disabled, .turn-screen .btn:disabled { opacity: .4; cursor: default; }
    .album-screen .btn:disabled:hover, .turn-screen .btn:disabled:hover { background: transparent; }
    .album-screen .btn.line:disabled:hover, .turn-screen .btn.line:disabled:hover { background: var(--field); border-color: var(--soft); }
    .turn-screen .btn.main:disabled:hover { background: var(--strong); }
    .al-opts { gap: 8px; }
    .al-opts .seg { flex: none; }
    .al-opts .seg button { min-height: calc(var(--s) * 26px); }
    .al-opts .btn.square { min-width: calc(var(--s) * 34px); min-height: calc(var(--s) * 34px); }
    .al-progress { width: calc(var(--s) * 150px); height: 8px; border-radius: 4px; background: var(--field); border: 1px solid var(--soft); overflow: hidden; flex: none; }
    .al-progress i { display: block; height: 100%; width: 0; background: var(--text); }
    .al-progress.off { opacity: .4; }
    .al-ring { display: flex; align-items: center; gap: 9px; flex: none; margin-right: 6px; }
    .al-ring svg { width: calc(var(--s) * 30px); height: calc(var(--s) * 30px); }
    .al-ring strong { font-size: calc(var(--s) * 15px); font-weight: 600; }
    .al-ring strong.time { width: 3.1em; text-align: left; font-variant-numeric: tabular-nums; }
    .al-chip { display: inline-flex; align-items: center; gap: 8px; min-height: calc(var(--s) * 38px); padding: 0 14px 0 10px; border-radius: 6px; border: 1px solid var(--soft); color: var(--muted); font-size: calc(var(--s) * 14px); flex: none; }
    .lb-player.now { background: var(--on); }
    .lb-player.late .lb-avatar { opacity: .6; }
    .al-who { flex: 1; min-width: 0; }
    .al-who b { display: block; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .al-who small { display: block; font-size: calc(var(--s) * 12.5px); color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .lb-player.now .al-who small { color: var(--text); }
    .al-sub { padding: 12px 14px 6px; }
    .al-sub b { display: block; font-size: calc(var(--s) * 13.5px); }
    .al-sub small { font-size: calc(var(--s) * 12.5px); color: var(--muted); }
    .al-keep { flex: none; padding: 0 14px 12px; border-top: 1px solid var(--line); border-bottom: 0; }
    .al-thumbs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; max-height: calc(var(--s) * 132px); overflow: auto; }
    .al-thumb { padding: 0; border: 0; border-radius: 3px; overflow: hidden; background: #fff; box-shadow: 0 0 0 1px rgba(0,0,0,.4); }
    .al-thumb.on { box-shadow: 0 0 0 1px rgba(0,0,0,.5), 0 0 0 2.5px var(--text); }
    .al-thumb { cursor: zoom-in; }
    .viewer { flex: 1; min-height: 0; display: flex; align-items: center; gap: 10px; padding: 16px 12px 0; }
    .viewer-stage { flex: 1; min-width: 0; align-self: stretch; position: relative; }
    .viewer-stage img { position: absolute; inset: 0; margin: auto; max-width: 100%; max-height: 100%; background: #fff; border-radius: 4px; box-shadow: 0 0 0 1px var(--line); }
    .viewer-go { flex: none; width: calc(var(--s) * 40px); height: calc(var(--s) * 64px); color: var(--muted); }
    .viewer-go:hover { color: var(--text); }
    .viewer-foot { flex: none; display: flex; align-items: center; gap: 10px; padding: 12px 20px 16px; }
    .viewer-foot .kept-text { flex: 1; min-width: 0; }
    .viewer-at { font-variant-numeric: tabular-nums; margin-right: 6px; }
    .kept-open { display: block; padding: 0; border: 0; background: none; cursor: zoom-in; width: 100%; }
    .kept-open img { display: block; width: 100%; }
    .al-thumb img { display: block; width: 100%; aspect-ratio: 1516 / 848; object-fit: contain; }
    .al-kept-what { margin: 9px 0 7px; font-size: calc(var(--s) * 13.5px); color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .al-kept-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
    .al-keep-note { margin: 8px 0 0; font-size: calc(var(--s) * 12.5px); color: var(--faint); }
    .al-desk { display: flex; flex-direction: column; gap: 12px; padding: 18px 24px 16px; overflow: hidden; color: #f1f1f1; }
    .light .al-desk { color: #1d1d1d; }
    .al-desk-head h1 { margin: 0 0 4px; font-size: calc(var(--s) * 17px); font-weight: 700; }
    .al-desk-head p { margin: 0; font-size: calc(var(--s) * 14px); opacity: .9; }
    .al-albums { flex: 1; min-height: 0; overflow: auto; display: grid; grid-template-columns: repeat(auto-fill, minmax(calc(var(--s) * 210px), 1fr)); gap: 12px; align-content: start; }
    .al-album { min-width: 0; display: flex; flex-direction: column; gap: 8px; padding: 16px; border-radius: 8px; background: var(--panel); color: var(--text); box-shadow: 0 1px 0 rgba(0,0,0,.25); }
    .al-album .lb-avatar { width: calc(var(--s) * 52px); height: calc(var(--s) * 52px); }
    /* long nicknames with no spaces break inside the tile instead of running out of it */
    .al-album b { font-size: calc(var(--s) * 17px); overflow-wrap: anywhere; }
    .al-album > span:not([class]) { font-size: calc(var(--s) * 14px); color: var(--muted); }
    .al-pages { display: flex; flex-wrap: wrap; gap: 4px; }
    .al-pages i { font-style: normal; min-width: 24px; height: 24px; padding: 0 6px; display: inline-flex; align-items: center; justify-content: center; border-radius: 4px; background: var(--field); border: 1px solid var(--soft); font-size: calc(var(--s) * 12.5px); color: var(--muted); }
    .al-caption { min-height: calc(var(--s) * 52px); flex: none; display: flex; align-items: center; gap: 12px; }
    .al-caption .lb-avatar { width: calc(var(--s) * 40px); height: calc(var(--s) * 40px); }
    .al-gartic { display: flex; align-items: center; justify-content: center; background: var(--panel) !important; color: var(--text); }
    .al-cap-text { flex: 1; min-width: 0; }
    .al-cap-text b { font-size: calc(var(--s) * 17px); font-weight: 700; }
    .al-cap-text .pg { margin-left: 8px; font-size: calc(var(--s) * 14px); opacity: .85; }
    .al-cap-text small { display: block; font-size: calc(var(--s) * 14px); opacity: .85; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .al-badge { display: inline-flex; align-items: center; gap: 6px; min-height: calc(var(--s) * 28px); padding: 0 11px; border-radius: 14px; background: var(--panel); color: var(--text); font-size: calc(var(--s) * 13.5px); font-weight: 600; flex: none; }
    .al-badge.quiet { background: transparent; border: 1px solid currentColor; color: inherit; font-weight: 400; opacity: .85; }
    .al-badge svg.icon { width: 16px; height: 16px; }
    .al-stage { flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; }
    .al-paper { position: relative; overflow: hidden; background: #fff; color: #1b1b1b; box-shadow: 0 0 0 1px rgba(0,0,0,.28), 0 14px 30px -14px rgba(0,0,0,.6); flex: none; }
    .al-paper.draw { cursor: pointer; }
    .al-paper.text { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; padding: 0 9%; text-align: center; }
    .al-paper .said { font-size: calc(var(--s) * 34px); font-weight: 600; line-height: 1.22; overflow-wrap: anywhere; }
    .al-paper .said.quiet { font-size: calc(var(--s) * 20px); font-weight: 400; color: #666; }
    .al-paper .orig { font-size: calc(var(--s) * 17px); color: #666; }
    .al-paper .orig b { font-weight: 600; color: #8a8a8a; margin-right: 7px; }
    .al-paper.msg { background: var(--panel); color: var(--text); box-shadow: 0 0 0 1px var(--line), 0 14px 30px -14px rgba(0,0,0,.6); }
    .al-paper.msg .said.quiet, .al-paper.msg .orig, .al-paper.msg p, .al-paper.msg small { color: var(--muted); }
    .al-paper.msg svg.icon { color: var(--text); }
    .al-paper.msg .tu-check-bar { background: var(--soft); }
    /* the drawing to describe, covered (features/turn-cover.js) */
    .tu-covered { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 0 8%; text-align: center; background: var(--panel); color: var(--text); cursor: default; }
    .tu-covered b { font-size: calc(var(--s) * 20px); }
    .tu-covered small { color: var(--muted); font-size: calc(var(--s) * 14px); max-width: 46ch; }
    .tu-covered .inline { display: flex; gap: 8px; margin-top: 6px; }
    .cr-hidden { display: flex; flex-direction: column; gap: 6px; padding: 4px 0 8px; }
    .cr-hidden-row b { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    .al-paper.msg .tu-check-bar i { background: var(--text); }
    .al-art { display: block; width: 100%; height: 100%; }
    .al-intro { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; padding: 0 9%; text-align: center; background: #111; color: #fff; }
    .al-intro small { font-size: calc(var(--s) * 18px); color: #bdbdbd; }
    .al-intro b { font-size: calc(var(--s) * 34px); font-weight: 700; line-height: 1.22; }
    .al-intro span { font-size: calc(var(--s) * 15px); color: #9a9a9a; }
    /* flex-start: stretched to the stage's height, the tall picture came out squashed */
    .al-joined { width: 100%; height: 100%; overflow: auto; display: flex; justify-content: center; align-items: flex-start; }
    .al-joined img { display: block; height: auto; box-shadow: 0 0 0 1px rgba(0,0,0,.28); }
    .al-strip { height: calc(var(--s) * 112px); flex: none; display: flex; gap: 8px; }
    .al-tile { flex: 1 1 0; min-width: 0; display: grid; grid-template-rows: calc(var(--s) * 22px) minmax(0, 1fr); gap: 4px; padding: 6px; border: 0; border-radius: 6px; background: var(--panel); color: var(--text); text-align: left; }
    button.al-tile:hover { filter: brightness(1.08); }
    .al-tile.on { box-shadow: inset 0 0 0 2px var(--text); }
    .al-tile .t-head { display: flex; align-items: center; gap: 4px; min-width: 0; font-size: calc(var(--s) * 13px); font-weight: 600; white-space: nowrap; overflow: hidden; }
    .al-tile .t-head em { margin-left: auto; font-style: normal; font-size: calc(var(--s) * 11.5px); font-weight: 700; padding: 1px 6px; border-radius: 3px; background: var(--text); color: var(--panel); }
    .al-tile .t-pic { min-height: 0; border-radius: 3px; overflow: hidden; background: #fff; }
    .al-tile .t-pic img { width: 100%; height: 100%; object-fit: contain; display: block; }
    .al-tile .t-pic.text { padding: 5px 7px; color: #222; font-size: calc(var(--s) * 12.5px); line-height: 1.3; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; }
    .al-tile.later { background: transparent; border: 1.5px dashed currentColor; opacity: .7; color: inherit; }
    .al-tile .t-wait { align-self: center; justify-self: center; text-align: center; font-size: calc(var(--s) * 13px); padding: 0 4px; }
    .al-tile.extra, .al-tile.end { flex: 0 0 calc(var(--s) * 108px); }
    .al-tile.end.reached { background: var(--panel); border: 0; opacity: 1; color: var(--text); }
    .al-options, .tu-options { flex: 1; min-height: 0; overflow: auto; }

    /* sentence, describe, scores: the album's grid */
    .tu-ready { min-width: calc(var(--s) * 118px); justify-content: center; }
    .tu-ready.edit { background: transparent; color: var(--text); border: 1px solid var(--soft); font-weight: 600; }
    .tu-count { font-variant-numeric: tabular-nums; font-size: calc(var(--s) * 14px); color: var(--muted); }
    .tu-count.full { color: var(--text); font-weight: 600; }
    .tu-stage { min-height: 0; }
    .tu-write { display: flex; flex-direction: column; justify-content: center; gap: 16px; padding: 0 8%; }
    .tu-field { font: inherit; color: inherit; }
    .tu-field:focus-visible { outline: none; }
    .tu-big:focus-visible { border-bottom-color: #000; }
    .tu-big { width: 100%; border: 0; border-radius: 0; box-shadow: none; border-bottom: 3px solid #1b1b1b; background: transparent; padding: 6px 0 10px; font-size: calc(var(--s) * 38px); font-weight: 600; color: #1b1b1b; line-height: 1.2; outline: none; }
    .tu-big::placeholder { color: #a6a6a6; font-weight: 500; }
    .tu-big:disabled { color: #555; border-bottom-style: dashed; border-bottom-color: #9a9a9a; }
    .tu-field.secret { -webkit-text-security: disc; letter-spacing: .12em; }
    .tu-foot { display: flex; align-items: baseline; gap: 14px; font-size: calc(var(--s) * 15px); color: #666; }
    .tu-foot b { color: #1b1b1b; font-weight: 600; }
    .tu-foot .tu-count { margin-left: auto; color: #666; }
    .tu-foot .tu-count.full { color: #1b1b1b; }
    .tu-locked { display: inline-flex; align-items: center; gap: 7px; color: #1b1b1b; font-weight: 600; }
    .tu-answer { flex: none; display: flex; align-items: center; gap: 10px; min-height: calc(var(--s) * 64px); padding: 0 12px 0 18px; border-radius: 8px; background: var(--panel); color: var(--text); box-shadow: 0 1px 0 rgba(0,0,0,.25); }
    .tu-line { flex: 1; min-width: 0; height: calc(var(--s) * 44px); border: 0; background: transparent; font-size: calc(var(--s) * 21px); font-weight: 600; outline: none; }
    .tu-line::placeholder { color: var(--faint); font-weight: 400; }
    .tu-line:disabled { color: var(--muted); }
    .tu-yes { color: var(--text) !important; display: flex !important; align-items: center; gap: 4px; }
    .tu-yes svg.icon { width: 13px; height: 13px; }
    .tu-pts { font-size: calc(var(--s) * 17px); font-weight: 700; font-variant-numeric: tabular-nums; min-width: 26px; text-align: right; }
    .tu-row .value { font-size: calc(var(--s) * 14.5px); color: var(--muted); text-align: right; }
    .tu-steps { list-style: none; margin: 0; padding: 4px 0 10px; }
    .tu-steps li { display: flex; align-items: center; gap: 10px; min-height: calc(var(--s) * 36px); padding: 0 8px; border-radius: 6px; font-size: calc(var(--s) * 14px); color: var(--muted); }
    .tu-steps li .n { width: 22px; font-weight: 700; font-variant-numeric: tabular-nums; }
    .tu-steps li svg.icon { width: 16px; height: 16px; }
    .tu-steps li.done { color: var(--faint); }
    .tu-check { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: calc(var(--s) * 10px); padding: 0 10%; text-align: center; }
    .tu-check svg.icon { width: calc(var(--s) * 92px); height: calc(var(--s) * 92px); color: #1b1b1b; margin-bottom: 6px; }
    .tu-check h1 { margin: 0; font-size: calc(var(--s) * 28px); }
    .tu-check p { margin: 0; max-width: 34em; color: #4a4a4a; font-size: calc(var(--s) * 15.5px); line-height: 1.5; }
    .tu-check-bar { width: min(calc(var(--s) * 260px), 60%); height: 6px; margin-top: calc(var(--s) * 14px); border-radius: 3px; background: #e5e5e5; overflow: hidden; }
    .tu-check-bar i { display: block; height: 100%; background: #1b1b1b; border-radius: 3px; transform-origin: left; transition: transform 1s linear; }
    .tu-check small { color: #5e5e5e; font-size: calc(var(--s) * 13.5px); }
    .tu-steps li.now { background: var(--on); color: var(--text); font-weight: 600; }
    .tu-desk { overflow: auto; }
    .tu-podium { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; align-items: end; }
    .tu-place { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 18px 12px 16px; border-radius: 8px; background: var(--panel); color: var(--text); text-align: center; box-shadow: 0 1px 0 rgba(0,0,0,.25); min-width: 0; }
    .tu-place.p1 { padding-top: 30px; padding-bottom: 26px; }
    .tu-place .faces { display: flex; justify-content: center; gap: 6px; }
    .tu-place .lb-avatar { width: calc(var(--s) * 56px); height: calc(var(--s) * 56px); }
    .tu-place.p1 .lb-avatar { width: calc(var(--s) * 70px); height: calc(var(--s) * 70px); }
    .tu-place .pos { font-size: calc(var(--s) * 15px); font-weight: 700; color: var(--muted); }
    .tu-place b { font-size: calc(var(--s) * 17px); max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .tu-place .got { font-size: calc(var(--s) * 30px); font-weight: 700; line-height: 1; }
    .tu-place .got small, .tu-rest-row .got small { font-size: calc(var(--s) * 14px); font-weight: 400; color: var(--muted); margin-left: 4px; }
    .tu-place.empty { background: transparent; border: 1.5px dashed currentColor; opacity: .7; box-shadow: none; min-height: calc(var(--s) * 120px); justify-content: center; }
    .tu-rest { display: flex; flex-direction: column; border-radius: 8px; background: var(--panel); color: var(--text); overflow: hidden; }
    .tu-rest-row { display: flex; align-items: center; gap: 12px; min-height: calc(var(--s) * 52px); padding: 0 16px; border-bottom: 1px solid var(--line); }
    .tu-rest-row:last-child { border-bottom: 0; }
    .tu-rest-row .n { width: 34px; font-weight: 700; color: var(--muted); }
    .tu-rest-row .got { font-size: calc(var(--s) * 17px); font-weight: 700; }
    .al-set { padding: 0 14px 6px; border-bottom: 1px solid var(--line); display: block; }
    .al-set:last-child { border-bottom: 0; }
    .al-set-note { margin: -4px 0 4px; font-size: calc(var(--s) * 13px); color: var(--muted); }
    .al-row { padding: 10px 0; border-bottom: 1px solid var(--line); display: grid; grid-template-columns: 1fr auto; gap: 4px 12px; align-items: center; }
    .al-row:last-child { border-bottom: 0; }
    .al-row .name { font-weight: 600; font-size: calc(var(--s) * 14.5px); }
    .al-row .hint { grid-column: 1 / -1; font-size: calc(var(--s) * 12.5px); color: var(--muted); margin-top: -2px; }
    .al-row .control { grid-column: 1 / -1; }
    .al-row.al-inline .name { grid-column: 1; grid-row: 1; }
    .al-row.al-inline .control { grid-column: 2; grid-row: 1; }
    .al-under { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); gap: 10px; }
    .al-under-left { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .al-under-left .lb-status { text-align: left; white-space: nowrap; }
    .al-nav { display: flex; gap: 6px; }
    .al-nav .btn { min-width: calc(var(--s) * 180px); justify-content: center; }
    .al-under-right { display: flex; justify-content: flex-end; }
    .btn:disabled, .pick:disabled { opacity: .45; pointer-events: none; }
    .lb-qr { display: flex; flex-direction: column; align-items: center; gap: 12px; text-align: center; }
    .lb-qr svg { border-radius: 6px; box-shadow: 0 0 0 1px rgba(0,0,0,.3); }
    .lb-qr p { margin: 0; color: var(--muted); }
    .lb-qr code { font: inherit; font-size: calc(var(--s) * 15px); padding: 6px 10px; border-radius: 6px; background: var(--field); border: 1px solid var(--soft); user-select: all; }
    .lb-qr .lb-actions { align-self: stretch; }

    /* signature */
    .sign-box { padding: 14px 0 4px; }
    .sign-pad { display: block; width: 100%; max-width: 640px; aspect-ratio: 760 / 300; background: #fff; border-radius: 4px; touch-action: none; cursor: crosshair; box-shadow: 0 0 0 1px rgba(0,0,0,.25); }
    .sign-actions { padding: 10px 0 14px; align-items: center; }
    .sign-where { display: flex; gap: 20px; align-items: flex-start; padding: 14px 0; flex-wrap: wrap; }
    .sign-preview { display: block; width: calc(var(--s) * 300px); border-radius: 2px; box-shadow: 0 0 0 1px rgba(0,0,0,.3); flex: none; }
    .sign-options { flex: 1; min-width: 300px; }
    .sign-options .row:first-child { padding-top: 0; }

    /* album intro */
    .album-intro { position: absolute; pointer-events: none !important; background: #000; color: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; text-align: center; padding: 6%; }
    .intro-who { font-size: calc(var(--s) * 20px); color: #bdbdbd; }
    .intro-prompt { font-size: calc(var(--s) * 30px); font-weight: 700; line-height: 1.2; }
    .intro-original { font-size: calc(var(--s) * 15px); color: #9a9a9a; }

    /* reference window */
    .float { position: absolute; display: flex; flex-direction: column; background: var(--panel); border: 1px solid var(--line); border-radius: 6px; box-shadow: 0 16px 36px -10px rgba(0,0,0,.6); overflow: hidden; }
    .float-head { display: flex; align-items: center; background: var(--bar); border-bottom: 1px solid var(--line); padding-right: 4px; }
    .float-drag { flex: 1; min-width: 0; display: flex; align-items: center; gap: 8px; height: 36px; padding: 0 10px; border: 0; background: transparent; cursor: move; text-align: left; touch-action: none; font-size: calc(var(--s) * 14px); }
    .float-drag svg.icon { width: 18px; height: 18px; color: var(--muted); }
    .float-drag b { font-weight: 600; white-space: nowrap; }
    .float-drag small { font-size: calc(var(--s) * 13px); color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .float img { display: block; width: 100%; }
    .float-empty { padding: 24px 16px; display: flex; flex-direction: column; align-items: center; gap: 12px; text-align: center; color: var(--muted); font-size: calc(var(--s) * 14px); }
    .float-size { position: absolute; right: 0; bottom: 0; width: 22px; height: 22px; border: 0; padding: 0; background: transparent; color: #fff; cursor: nwse-resize; touch-action: none; text-shadow: 0 0 2px rgba(0,0,0,.6); }

    /* windows */
    .shade { position: absolute; inset: 0; z-index: 40; background: var(--shade); display: flex; align-items: center; justify-content: center; }
    .window { width: min(820px, calc(100vw - 40px)); max-height: calc(100vh - 60px); display: flex; flex-direction: column; background: var(--panel); border: 1px solid var(--line); border-radius: 8px; box-shadow: 0 24px 60px -12px rgba(0,0,0,.6); overflow: hidden; }
    .window-head { display: flex; align-items: center; gap: 10px; height: calc(var(--s) * 52px); padding: 0 8px 0 18px; background: var(--bar); border-bottom: 1px solid var(--line); flex: none; }
    .window-head > svg.icon { color: var(--muted); }
    .window-head h1 { margin: 0; font-size: calc(var(--s) * 17px); font-weight: 700; }
    .window-head .btn:last-child { margin-left: auto; color: var(--muted); }
    .window-body { padding: 18px 20px 22px; overflow-y: auto; display: flex; flex-direction: column; gap: 20px; }
    .window.wide { width: min(1080px, calc(100vw - 48px)); height: min(760px, calc(100vh - 48px)); }
    .window-body.flush { padding: 0; flex: 1; min-height: 0; overflow: hidden; }
    .done-actions { justify-content: flex-end; gap: 10px; }

    /* settings */
    .settings { display: grid; grid-template-columns: calc(var(--s) * 224px) 1fr; height: 100%; min-height: 0; }
    .settings-nav { display: flex; flex-direction: column; gap: 2px; padding: 10px; border-right: 1px solid var(--line); background: var(--bar); overflow-y: auto; }
    .nav-item { display: flex; align-items: center; gap: 12px; min-height: calc(var(--s) * 40px); padding: 0 12px; flex: none; border: 0; border-radius: 6px; background: transparent; color: var(--muted); text-align: left; font-size: calc(var(--s) * 14.5px); }
    .nav-item:hover { background: var(--hover); color: var(--text); }
    .nav-item.on { background: var(--on); color: var(--text); font-weight: 600; }
    .nav-foot { margin-top: auto; padding: 12px; font-size: calc(var(--s) * 13px); color: var(--faint); }
    .settings-body { overflow-y: auto; padding: 26px 32px 36px; display: flex; flex-direction: column; gap: 24px; }
    .section-head h2.section-title { height: auto; margin: 0; font-size: calc(var(--s) * 22px); font-weight: 700; color: var(--text); }
    .section-head p { margin: 6px 0 0; color: var(--muted); font-size: calc(var(--s) * 14.5px); max-width: 640px; }
    .group-box { display: flex; flex-direction: column; gap: 8px; }
    .words-groups { display: flex; flex-direction: column; gap: 24px; }
    .group-title { font-size: calc(var(--s) * 14px); font-weight: 700; }
    .group { border: 1px solid var(--line); border-radius: 6px; background: var(--bar); padding: 0 16px; }
    .group > .cards, .group > .choices, .group > .inline { padding: 14px 0; }
    .cards { display: flex; flex-wrap: wrap; gap: 12px; }
    .theme-card { display: flex; flex-direction: column; gap: 10px; width: calc(var(--s) * 190px); padding: 8px 8px 10px; text-align: left; border: 0; border-radius: 6px; background: transparent; font-size: calc(var(--s) * 14px); box-shadow: inset 0 0 0 1px var(--soft); }
    .theme-card:hover { background: var(--hover); }
    .theme-card.on { box-shadow: inset 0 0 0 2px var(--text); font-weight: 600; }
    .theme-look, .theme-preview { position: relative; border-radius: 4px; overflow: hidden; }
    .theme-look { height: 84px; }
    .theme-preview { aspect-ratio: 16 / 10; border-radius: 8px; box-shadow: 0 0 0 1px var(--line), 0 14px 30px -14px rgba(0,0,0,.6); }
    .tp-pic { position: absolute; inset: 0; background-position: center; }
    .tp-pic.desk { top: 16%; left: 12%; right: 26%; bottom: 8%; }
    .tp-grid { position: absolute; inset: 0; display: grid; grid-template-columns: 12% 1fr 26%; grid-template-rows: 9% 7% 1fr 8%; }
    .tp-grid i { display: flex; font-style: normal; min-width: 0; position: relative; isolation: isolate; }
    .tp-fx { position: absolute; inset: 0; width: 100%; height: 100%; z-index: -1; pointer-events: none; display: block; background-position: center; }
    .tp-top { grid-column: 1 / 4; grid-row: 1; align-items: center; gap: 8px; padding: 0 8px; font-size: calc(var(--s) * 11px); }
    .tp-opts { grid-column: 1 / 4; grid-row: 2; align-items: center; gap: 8px; padding: 0 8px; font-size: calc(var(--s) * 9.5px); }
    .tp-opts em { width: 18%; height: 50%; }
    .tp-done { margin-left: auto; padding: 1px 8px; border-radius: 3px; font-weight: 700; position: relative; isolation: isolate; overflow: hidden; }
    .tp-tools { grid-column: 1; grid-row: 3 / 5; flex-direction: column; align-items: center; gap: 6px; padding-top: 8px; }
    .tp-tools em.tp-on { position: relative; isolation: isolate; overflow: hidden; }
    .tp-desk { grid-column: 2; grid-row: 3; }
    .tp-bottom { grid-column: 2; grid-row: 4; align-items: center; gap: 6px; padding: 0 8px; }
    .tp-bottom em { width: 7%; height: 50%; }
    .tp-side { grid-column: 3; grid-row: 3 / 5; }
    .tp-pulse .tp-on, .tp-pulse .tp-lit { animation: ps-glow 2.2s ease-in-out infinite; }
    .row.fx-link, .row.fx-more { display: flex; justify-content: flex-end; padding-top: 0; }
    .row.fx-more .inline { justify-content: flex-end; }
    .row.fx-more input[type=range] { width: calc(var(--s) * 120px); }
    .grad-chip { width: calc(var(--s) * 26px); height: calc(var(--s) * 26px); }
    .grad-chip.clear { background: repeating-conic-gradient(#bbb 0 25%, #fff 0 50%) 0 0 / 10px 10px !important; }
    .movie-choices { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
    .movie-choice { display: flex; flex-direction: column; align-items: flex-start; gap: 10px; padding: 14px; text-align: left; }
    .movie-choice svg.icon { width: 26px; height: 26px; }
    .movie-choice:disabled { opacity: .5; cursor: default; }
    .movie-state { display: flex; flex-direction: column; gap: 6px; }
    .movie-state .al-progress { display: block; height: 6px; }
    .row.off { opacity: .45; }
    .opt-group { display: flex; align-items: center; flex: none; }
    .update-pill { color: var(--text) !important; border-color: var(--strong) !important; }
    .local-list { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 4px; font-weight: 600; }
    .tp-tools em { width: 55%; aspect-ratio: 1; border-radius: 3px; }
    .tp-desk { align-items: center; justify-content: center; }
    .tp-paper { display: block; width: 76%; aspect-ratio: 1516 / 848; background: #fff; box-shadow: 0 4px 12px -4px rgba(0,0,0,.6); }
    .tp-side { flex-direction: column; gap: 5px; padding: 8px; font-size: calc(var(--s) * 10px); }
    .tp-side em { height: 12px; border-radius: 2px; }
    .theme-card.new { align-items: center; justify-content: center; min-height: 120px; border: 1.5px dashed var(--soft); color: var(--muted); }
    .theme-card small { display: block; font-weight: 400; color: var(--muted); font-size: calc(var(--s) * 12px); }
    .theme-editor { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); gap: 22px; align-items: start; }
    .theme-side { position: sticky; top: 0; }
    .theme-side p { font-size: calc(var(--s) * 12.5px); }
    .colour-pick { position: relative; width: 32px; height: 32px; border-radius: 6px; border: 1px solid var(--soft); overflow: hidden; flex: none; }
    .colour-pick input { position: absolute; inset: -6px; width: 44px; height: 44px; border: 0; padding: 0; opacity: 0; cursor: pointer; pointer-events: auto; }
    .hex { min-width: 64px; font-variant-numeric: tabular-nums; font-size: calc(var(--s) * 13px); }
    /* a field (a link, a code) and its button: the field gives way, the button stays inside the box */
    .row > .inline.field-use { flex: 1 1 0; min-width: 0; justify-content: flex-end; }
    .inline.field-use > input.text { flex: 1 1 auto; min-width: 80px; }
    .inline.field-use > .btn { flex: none; }
    .group > .theme-rule { margin: 14px 0 2px; }
    .theme-rule { display: flex; gap: 8px; align-items: flex-start; padding: 10px 12px; border-radius: 6px; background: rgba(62,207,142,.12); color: #2e9e6c; font-size: calc(var(--s) * 13px); margin-bottom: 14px; }
    .theme-rule svg.icon { width: 18px; height: 18px; flex: none; }
    .inline.wrap { flex-wrap: wrap; }
    .btn.danger { color: #e5484d; }
    .mini { height: 84px; border-radius: 4px; background: var(--desk); display: flex; gap: 4px; padding: 6px; }
    .mini i { border-radius: 1px; }
    .mini-tools { width: 12%; background: var(--bar); }
    .mini-paper { flex: 1; background: #fff; margin: 8px 0; }
    .mini-side { width: 28%; background: var(--panel); }
    .mini-tools.tight { width: 10%; }
    .mini-colours { width: 8%; background: linear-gradient(#e5484d 0 20%, #ffc126 20% 40%, #11b03c 40% 60%, #26c9ff 60% 80%, #7b1dfc 80%); }
    .size-sample { padding: 2px 0 14px; }
    .inline { display: flex; align-items: center; gap: 10px; }
    .inline input[type=range] { width: calc(var(--s) * 200px); }
    input.text { flex: 1; min-width: 0; height: calc(var(--s) * 40px); padding: 0 12px; border: 1px solid var(--soft); border-radius: 6px; background: var(--field); color: var(--text); font: inherit; }
    .try-result { padding: 2px 0 14px; }
    .try-result:empty { display: none; }
    .try-result small { display: block; color: var(--muted); font-size: calc(var(--s) * 13px); }
    .explain { margin: 14px 0 4px; color: var(--muted); font-size: calc(var(--s) * 14.5px); line-height: 1.5; }
    .version { border: 1px solid var(--line); border-radius: 6px; padding: 14px 16px; background: var(--bar); }
    .version-head { display: flex; align-items: baseline; gap: 10px; margin-bottom: 8px; }
    .version-head b { font-size: calc(var(--s) * 17px); font-weight: 700; }
    .version-head span { color: var(--muted); font-size: calc(var(--s) * 13.5px); }
    .version-head em { font-style: normal; font-size: calc(var(--s) * 13px); color: var(--text); background: var(--on); padding: 1px 8px; border-radius: 4px; }
    .field { display: flex; flex-direction: column; gap: 10px; }
    .field > b { font-size: calc(var(--s) * 14px); font-weight: 700; }
    .choices { display: flex; flex-wrap: wrap; gap: 6px; }
    .choice { min-height: calc(var(--s) * 36px); padding: 0 14px; border-radius: 6px; border: 0; background: var(--field); box-shadow: inset 0 0 0 1px var(--soft); font-size: calc(var(--s) * 14px); }
    .choice:hover { box-shadow: inset 0 0 0 1px var(--faint); }
    .choice.on { background: var(--on); box-shadow: none; font-weight: 600; }
    .row { display: flex; align-items: center; gap: 14px; padding: 12px 0; border-bottom: 1px solid var(--line); font-size: calc(var(--s) * 14.5px); }
    .row:last-child { border-bottom: 0; }
    .row > div { flex: 1; }
    .row b { font-weight: 600; }
    .row small { display: block; font-size: calc(var(--s) * 13.5px); color: var(--muted); }
    /* Settings › Tools and keys */
    .group-note { margin: 0; padding: 12px 0 10px; font-size: calc(var(--s) * 13.5px); color: var(--muted); }
    .tool-list { display: flex; flex-direction: column; margin: 0 -16px; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
    .trow { position: relative; display: flex; align-items: center; gap: 10px; min-height: calc(var(--s) * 40px); padding: 0 12px 0 8px; background: var(--bar); border-top: 1px solid var(--line); font-size: calc(var(--s) * 14.5px); }
    .trow:first-child { border-top: 0; }
    .trow .name { flex: 1; min-width: 0; display: flex; align-items: center; gap: 10px; }
    .trow .name b { font-weight: 600; }
    .trow .name small { color: var(--muted); font-size: calc(var(--s) * 13px); }
    .trow .ticon { width: 24px; height: 24px; display: flex; align-items: center; justify-content: center; color: var(--text); flex: none; }
    .trow .ticon svg.icon { width: 20px; height: 20px; }
    .trow.off .ticon, .trow.off .name { opacity: .45; }
    .trow.gap { background: var(--field); min-height: calc(var(--s) * 46px); }
    .trow.sep { min-height: calc(var(--s) * 32px); color: var(--muted); }
    .trow.sep .sep-line { width: 24px; height: 1px; background: var(--soft); flex: none; }
    .trow .grip { width: 20px; height: 32px; display: flex; align-items: center; justify-content: center; color: var(--muted); cursor: grab; touch-action: none; flex: none; }
    .trow .grip svg.icon { width: 18px; height: 18px; }
    .trow .eye { width: 32px; height: 32px; border: 0; border-radius: 5px; background: transparent; display: flex; align-items: center; justify-content: center; color: var(--text); flex: none; }
    .trow .eye:hover { background: var(--hover); }
    .trow.dragging { z-index: 2; box-shadow: 0 8px 20px -6px rgba(0,0,0,.6); cursor: grabbing; }
    .trow.drop-above { box-shadow: inset 0 2px 0 var(--text); }
    .trow.drop-below { box-shadow: inset 0 -2px 0 var(--text); }
    .keycap { min-width: calc(var(--s) * 34px); height: calc(var(--s) * 28px); padding: 0 8px; display: inline-flex; align-items: center; justify-content: center; border: 1px solid var(--soft); border-bottom-width: 2px; border-radius: 5px; background: var(--field); color: var(--text); font: inherit; font-weight: 700; font-size: calc(var(--s) * 13px); white-space: nowrap; flex: none; }
    button.keycap:hover { border-color: var(--faint); }
    .keycap.none { color: var(--muted); font-weight: 400; }
    .keycap.wait { border-color: var(--text); font-weight: 400; }
    .tool-actions { display: flex; gap: 8px; padding: 12px 0 14px; }
    .tool-actions .btn svg.icon { width: 16px; height: 16px; }
    .switch { width: 40px; height: 24px; border-radius: 12px; border: 1px solid var(--soft); padding: 0; position: relative; background: var(--field); flex: none; }
    .switch i { position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 50%; background: var(--faint); transition: left .15s, background .15s; }
    .switch.on { background: var(--strong); border-color: var(--strong); }
    .switch.on i { left: 19px; background: var(--on-strong); }
    select { font: inherit; font-size: calc(var(--s) * 14px); color: var(--text); background: var(--field); border: 1px solid var(--soft); border-radius: 6px; min-height: calc(var(--s) * 38px); padding: 0 10px; max-width: 320px; }

    .log { font: 12.5px / 1.45 ui-monospace, SFMono-Regular, Menlo, monospace; display: flex; flex-direction: column; }
    .log div { padding: 3px 0; border-bottom: 1px solid var(--line); white-space: pre-wrap; word-break: break-word; }
    .log .warn { color: #e0b341; }
    .log .error { color: #f07474; }
    .log em { font-style: normal; color: var(--muted); }
    table { border-collapse: collapse; width: 100%; font-size: calc(var(--s) * 14px); }
    td { padding: 7px 0; border-bottom: 1px solid var(--line); }
    td:last-child { text-align: right; font-variant-numeric: tabular-nums; }
    textarea { width: 100%; min-height: 260px; font: 12px / 1.45 ui-monospace, Menlo, monospace; color: var(--text); background: var(--field); border: 1px solid var(--soft); border-radius: 6px; padding: 10px; }
    .version ul { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 5px; font-size: calc(var(--s) * 14.5px); }
    .about { display: flex; align-items: center; gap: 16px; }
    .about img { width: 88px; height: 88px; }
    .about b { font-size: calc(var(--s) * 20px); font-weight: 700; }
    .note { padding: 10px 12px; border-radius: 6px; background: var(--bar); color: var(--muted); font-size: calc(var(--s) * 14px); }
  `,
};
