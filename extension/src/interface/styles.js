// How everything looks. Our screen lives in its own little bubble (a
// "shadow root"), so these styles can't break Gartic and Gartic's can't
// break ours. The few rules that do touch Gartic's page are in "page".

window.PsOnGartic.styles = {
  themes: {
    dark: { bg: '#141519', panel: '#1c1d22', raised: '#24262c', well: '#111215', line: '#2e3138', text: '#eceef2', muted: '#a3a8b3', soft: '#2f2a4a', pick: '#cfc4ff' },
    light: { bg: '#eef0f4', panel: '#fbfbfc', raised: '#eef0f4', well: '#dcdfe5', line: '#d3d6dd', text: '#1b1d22', muted: '#59606c', soft: '#e9e5ff', pick: '#3d26b8' },
    gartic: { bg: '#2a1452', panel: '#3a1f6e', raised: '#4a2a86', well: '#22103f', line: '#5c3aa0', text: '#ffffff', muted: '#d6c8ff', soft: '#5d3aa3', pick: '#ffe36e' },
  },
  sizes: { S: 0.9, M: 1, L: 1.12, XL: 1.3 },

  // The fonts come with the extension (base = where its files are)
  fonts: (base) => `
    @font-face { font-family: "Ps Inter"; font-weight: 400 700; font-display: swap; src: url("${base}fonts/inter-latin.woff2") format("woff2"); unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+2074, U+20AC, U+2122, U+2190-2199, U+2212, U+2215, U+FEFF, U+FFFD; }
    @font-face { font-family: "Ps Inter"; font-weight: 400 700; font-display: swap; src: url("${base}fonts/inter-latin-ext.woff2") format("woff2"); unicode-range: U+0100-02AF, U+0304, U+0308, U+0329, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF; }
    @font-face { font-family: "Ps Grotesk"; font-weight: 500 700; font-display: swap; src: url("${base}fonts/space-grotesk-latin.woff2") format("woff2"); unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+2074, U+20AC, U+2122, U+2190-2199, U+2212, U+2215, U+FEFF, U+FFFD; }
    @font-face { font-family: "Ps Grotesk"; font-weight: 500 700; font-display: swap; src: url("${base}fonts/space-grotesk-latin-ext.woff2") format("woff2"); unicode-range: U+0100-02AF, U+0304, U+0308, U+0329, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF; }
  `,

  page: `
    html.ps-no-logo .draw .core.watermark { background-image: none !important; }
    html.ps-on .draw .colors, html.ps-on .draw .tools, html.ps-on .draw .bottom,
    html.ps-on .draw .step, html.ps-on .draw .time { visibility: hidden !important; }
    html.ps-on .draw .core { border-radius: 0 !important; }
  `,

  shadow: `
    :host { all: initial; }
    * { box-sizing: border-box; }
    .ps {
      position: fixed; inset: 0; pointer-events: none; z-index: 2147483000;
      font: calc(var(--s) * 15px) / 1.4 "Ps Inter", Inter, system-ui, -apple-system, "Segoe UI", sans-serif;
      color: var(--text); -webkit-font-smoothing: antialiased;
    }
    .ps > * { pointer-events: auto; }
    .hidden { display: none !important; }
    button { font: inherit; color: inherit; cursor: pointer; }
    svg.icon { width: calc(var(--s) * 20px); height: calc(var(--s) * 20px); flex: none; }

    .mask { position: absolute; background: var(--well); }

    /* top bar */
    .bar {
      position: absolute; left: 0; right: 0; top: 0; min-height: calc(var(--s) * 60px);
      display: flex; align-items: center; gap: calc(var(--s) * 18px); padding: 0 16px;
      background: var(--panel); border-bottom: 1px solid var(--line);
    }
    .brand { display: flex; align-items: center; gap: 10px; white-space: nowrap; font: 600 calc(var(--s) * 16px) "Ps Grotesk", "Ps Inter", sans-serif; }
    .logo { width: calc(var(--s) * 34px); height: calc(var(--s) * 34px); }
    .divider { width: 1px; height: calc(var(--s) * 32px); background: var(--line); flex: none; }
    .prompt { flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; }
    .prompt-text { min-width: 0; }
    .prompt-main { font-size: calc(var(--s) * 18px); font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .prompt-sub { font-size: calc(var(--s) * 13px); color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .clock { display: flex; align-items: baseline; gap: 8px; white-space: nowrap; }
    .clock span { font-size: calc(var(--s) * 13px); color: var(--muted); }
    .clock b { font: 600 calc(var(--s) * 22px) "Ps Grotesk", "Ps Inter", sans-serif; font-variant-numeric: tabular-nums; }
    .muted { color: var(--muted); }

    /* buttons */
    .btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      min-height: calc(var(--s) * 40px); min-width: calc(var(--s) * 40px); padding: 0 10px;
      border: 0; border-radius: 6px; background: transparent; color: var(--text); font-size: calc(var(--s) * 14px);
    }
    .btn:hover { background: var(--raised); }
    .btn.on { background: var(--soft); color: var(--pick); }
    .btn.line { border: 1px solid var(--line); }
    .btn.square { padding: 0; }
    .btn.small { min-height: calc(var(--s) * 32px); min-width: calc(var(--s) * 32px); padding: 0 8px; font-size: calc(var(--s) * 13px); color: var(--muted); }
    .btn.main { min-height: calc(var(--s) * 42px); background: var(--accent); color: #fff; font-weight: 700; font-size: calc(var(--s) * 15px); padding: 0 20px; border-radius: 8px; }
    .btn.main:hover { filter: brightness(1.08); }
    .btn:focus-visible, input:focus-visible, select:focus-visible, .swatch:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

    /* tools and side panel */
    .tools, .side {
      position: absolute; top: calc(var(--s) * 60px); bottom: 0; display: flex; flex-direction: column;
      background: var(--panel); overflow-y: auto; overflow-x: hidden;
    }
    .tools { width: calc(var(--s) * 92px); padding: 8px 8px 0; }
    .tools.at-left { left: 0; border-right: 1px solid var(--line); }
    .tools.at-right { right: 0; border-left: 1px solid var(--line); }
    .side.at-right { right: 0; border-left: 1px solid var(--line); }
    .side.at-left { left: 0; border-right: 1px solid var(--line); }
    .group-name { font-size: calc(var(--s) * 11px); font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); padding: 10px 4px 4px; }
    .tool-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 2px; }
    .tool-grid .btn { min-height: calc(var(--s) * 44px); min-width: 0; padding: 0; color: var(--muted); }
    .tool-grid .btn svg.icon { width: calc(var(--s) * 22px); height: calc(var(--s) * 22px); }
    .tool-grid .btn.on { color: var(--pick); }
    .fold { margin: auto -8px 0; min-height: 40px; border-top: 1px solid var(--line); border-radius: 0; color: var(--muted); }

    .tab {
      position: absolute; top: calc(var(--s) * 60px); bottom: 0; width: 22px; padding: 0; border: 0; border-radius: 0;
      background: var(--panel); color: var(--muted); display: flex; align-items: center; justify-content: center;
    }
    .tab.at-left { left: 0; border-right: 1px solid var(--line); }
    .tab.at-right { right: 0; border-left: 1px solid var(--line); }
    .tab svg.icon { width: 16px; height: 16px; }
    .handle { position: absolute; top: calc(var(--s) * 60px); bottom: 0; width: 8px; cursor: col-resize; border: 0; padding: 0; background: transparent; touch-action: none; }
    .handle:hover, .handle.dragging { background: var(--accent); opacity: .5; }

    section { padding: 14px 16px; border-bottom: 1px solid var(--line); display: flex; flex-direction: column; gap: 10px; }
    h2 { margin: 0; display: flex; align-items: center; gap: 8px; font-size: calc(var(--s) * 12px); font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); }
    h2 .btn { margin-left: auto; }
    .current { display: flex; align-items: center; gap: 12px; }
    .current .btn { margin-left: auto; }
    .chip { width: calc(var(--s) * 44px); height: calc(var(--s) * 44px); border: 0; padding: 0; border-radius: 6px; box-shadow: inset 0 0 0 1px rgba(255,255,255,.15); flex: none; }
    .hex { font: 600 calc(var(--s) * 16px) "Ps Grotesk", "Ps Inter", sans-serif; font-variant-numeric: tabular-nums; }
    .swatches { display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: 3px; }
    .swatch { aspect-ratio: 1; border: 0; border-radius: 3px; padding: 0; box-shadow: inset 0 0 0 1px rgba(127,127,127,.25); }
    .swatch.on { box-shadow: 0 0 0 2px var(--panel), 0 0 0 4px var(--accent); }
    .small-name { font-size: calc(var(--s) * 11px); font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); margin-top: 2px; }
    .presets { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; }
    .preset { height: calc(var(--s) * 40px); border: 0; border-radius: 6px; background: var(--raised); color: var(--text); display: flex; align-items: center; justify-content: center; }
    .preset.on { background: var(--soft); box-shadow: inset 0 0 0 2px var(--accent); color: var(--pick); }
    .dot { display: block; border-radius: 50%; background: currentColor; }
    .rows { display: grid; grid-template-columns: calc(var(--s) * 74px) 1fr calc(var(--s) * 52px); align-items: center; gap: 10px; font-size: calc(var(--s) * 14px); }
    .rows .value { text-align: right; font-variant-numeric: tabular-nums; }
    .number {
      width: 100%; height: calc(var(--s) * 32px); padding: 0 6px; text-align: right; font: inherit; font-variant-numeric: tabular-nums;
      color: var(--text); background: var(--raised); border: 1px solid var(--line); border-radius: 6px;
    }
    .number { -moz-appearance: textfield; }
    .number::-webkit-inner-spin-button, .number::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
    input[type=range] { width: 100%; accent-color: var(--accent); }
    input[type=color] { position: absolute; opacity: 0; width: 1px; height: 1px; pointer-events: none; }

    /* under the paper */
    .paperbar {
      position: absolute; bottom: 0; min-height: calc(var(--s) * 56px); display: flex; align-items: center; gap: 8px;
      padding: 8px 14px; background: var(--panel); border-top: 1px solid var(--line);
    }
    .paperbar .sep { width: 1px; height: 24px; background: var(--line); margin: 0 4px; }
    .sending { margin-left: auto; flex: 0 1 420px; display: flex; align-items: center; justify-content: flex-end; gap: 10px; font-size: calc(var(--s) * 13px); color: var(--muted); white-space: nowrap; }
    .meter { flex: 1; height: 4px; background: var(--line); }
    .meter i { display: block; height: 100%; background: var(--accent); }

    .corner {
      position: absolute; display: flex; align-items: center; gap: 6px; height: 32px; padding: 0 10px;
      border: 0; border-radius: 6px; font-size: 13px; font-weight: 600;
      background: rgba(20, 21, 25, .78); color: #fff; backdrop-filter: blur(4px);
    }
    .corner:hover { background: rgba(20, 21, 25, .92); }
    .corner svg.icon { width: 16px; height: 16px; }
    .gridlines { position: absolute; pointer-events: none !important; }

    /* reference window */
    .float {
      position: absolute; display: flex; flex-direction: column; background: var(--panel);
      border: 1px solid var(--line); border-radius: 8px; box-shadow: 0 12px 32px rgba(0,0,0,.45); overflow: hidden;
    }
    .float-head { display: flex; align-items: center; border-bottom: 1px solid var(--line); }
    .float-drag { flex: 1; min-width: 0; display: flex; align-items: center; gap: 8px; height: 36px; padding: 0 10px; border: 0; background: transparent; cursor: move; text-align: left; touch-action: none; font-size: calc(var(--s) * 13px); }
    .float-drag b { font-weight: 600; white-space: nowrap; }
    .float-drag small { font-size: 12px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .float img { display: block; width: 100%; }
    .float-empty { padding: 24px 16px; display: flex; flex-direction: column; align-items: center; gap: 12px; text-align: center; color: var(--muted); font-size: calc(var(--s) * 14px); }
    .float-size { position: absolute; right: 0; bottom: 0; width: 22px; height: 22px; border: 0; padding: 0; background: transparent; color: #fff; cursor: nwse-resize; touch-action: none; }

    /* windows */
    .shade { position: absolute; inset: 0; background: rgba(0,0,0,.5); display: flex; align-items: center; justify-content: center; }
    .window {
      width: min(820px, calc(100vw - 40px)); max-height: calc(100vh - 60px); display: flex; flex-direction: column;
      background: var(--panel); border: 1px solid var(--line); border-radius: 10px; box-shadow: 0 20px 60px rgba(0,0,0,.5);
    }
    .window-head { display: flex; align-items: center; gap: 10px; padding: 10px 10px 10px 20px; border-bottom: 1px solid var(--line); }
    .window-head h1 { margin: 0; font: 600 calc(var(--s) * 18px) "Ps Grotesk", "Ps Inter", sans-serif; }
    .window-head .btn:last-child { margin-left: auto; }
    .window-body { padding: 18px 20px 22px; overflow-y: auto; display: flex; flex-direction: column; gap: 20px; }
    .window.wide { width: min(1080px, calc(100vw - 48px)); height: min(760px, calc(100vh - 48px)); }
    .window-body.flush { padding: 0; flex: 1; min-height: 0; overflow: hidden; }

    /* settings */
    .settings { display: grid; grid-template-columns: calc(var(--s) * 232px) 1fr; height: 100%; min-height: 0; }
    .settings-nav { display: flex; flex-direction: column; gap: 2px; padding: 12px; border-right: 1px solid var(--line); background: var(--bg); overflow-y: auto; }
    .nav-item {
      display: flex; align-items: center; gap: 12px; min-height: calc(var(--s) * 42px); padding: 0 12px; flex: none;
      border: 0; border-radius: 6px; background: transparent; color: var(--muted); text-align: left; font-size: calc(var(--s) * 14px); font-weight: 500;
    }
    .nav-item:hover { background: var(--raised); color: var(--text); }
    .nav-item.on { background: var(--soft); color: var(--pick); }
    .nav-foot { margin-top: auto; padding: 12px; font-size: 12px; color: var(--muted); }
    .settings-body { overflow-y: auto; padding: 28px 32px 36px; display: flex; flex-direction: column; gap: 22px; }
    .section-head h2.section-title { margin: 0; font: 600 calc(var(--s) * 24px) "Ps Grotesk", "Ps Inter", sans-serif; color: var(--text); text-transform: none; letter-spacing: 0; }
    .section-head p { margin: 6px 0 0; color: var(--muted); font-size: calc(var(--s) * 14px); max-width: 640px; }
    .group-box { display: flex; flex-direction: column; gap: 8px; }
    .group-title { font-size: calc(var(--s) * 12px); font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); }
    .group { border: 1px solid var(--line); border-radius: 8px; background: var(--bg); padding: 0 16px; }
    .group > .cards, .group > .accents, .group > .choices, .group > .inline { padding: 14px 0; }
    .cards { display: flex; flex-wrap: wrap; gap: 12px; }
    .theme-card {
      display: flex; flex-direction: column; gap: 10px; width: calc(var(--s) * 190px); padding: 10px; text-align: left;
      border: 0; border-radius: 8px; background: var(--raised); font-size: calc(var(--s) * 14px);
    }
    .theme-card.on { background: var(--soft); box-shadow: inset 0 0 0 2px var(--accent); color: var(--pick); }
    .theme-look { height: 84px; border-radius: 6px; display: grid; grid-template-columns: 16% 1fr 26%; grid-template-rows: 16% 1fr; gap: 4px; padding: 6px; }
    .theme-look i { border-radius: 2px; }
    .mini { height: 84px; border-radius: 6px; background: var(--well); display: flex; gap: 4px; padding: 6px; }
    .mini i { border-radius: 2px; }
    .mini-tools { width: 14%; background: var(--accent); opacity: .85; }
    .mini-paper { flex: 1; background: #fff; }
    .mini-side { width: 28%; background: var(--line); }
    .accents { display: flex; flex-wrap: wrap; gap: 10px; }
    .size-sample { padding: 2px 0 14px; }
    .inline { display: flex; align-items: center; gap: 10px; }
    .inline input[type=range] { width: calc(var(--s) * 200px); }
    .text { flex: 1; min-width: 0; height: calc(var(--s) * 42px); padding: 0 12px; border: 1px solid var(--line); border-radius: 6px; background: var(--raised); color: var(--text); font: inherit; }
    .try-result { padding: 2px 0 14px; }
    .try-result:empty { display: none; }
    .try-result small { display: block; color: var(--muted); font-size: 12px; }
    .explain { margin: 14px 0 4px; color: var(--muted); font-size: calc(var(--s) * 14px); line-height: 1.5; }
    .value { font-variant-numeric: tabular-nums; }
    .version { border: 1px solid var(--line); border-radius: 8px; padding: 14px 16px; background: var(--bg); }
    .version-head { display: flex; align-items: baseline; gap: 10px; margin-bottom: 8px; }
    .version-head b { font: 600 calc(var(--s) * 17px) "Ps Grotesk", "Ps Inter", sans-serif; }
    .version-head span { color: var(--muted); font-size: 13px; }
    .version-head em { font-style: normal; font-size: 12px; color: var(--pick); background: var(--soft); padding: 2px 8px; border-radius: 4px; }
    .field { display: flex; flex-direction: column; gap: 10px; }
    .field > b { font-size: calc(var(--s) * 12px); font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); }
    .choices { display: flex; flex-wrap: wrap; gap: 8px; }
    .choice { min-height: calc(var(--s) * 40px); padding: 0 14px; border-radius: 6px; border: 0; background: var(--raised); font-size: calc(var(--s) * 14px); }
    .choice.on { background: var(--soft); box-shadow: inset 0 0 0 2px var(--accent); color: var(--pick); }
    .accent { width: calc(var(--s) * 36px); height: calc(var(--s) * 36px); border-radius: 50%; border: 0; padding: 0; }
    .accent.on { box-shadow: 0 0 0 2px var(--panel), 0 0 0 4px var(--text); }
    .row { display: flex; align-items: center; gap: 14px; padding: 10px 0; border-bottom: 1px solid var(--line); font-size: calc(var(--s) * 14px); }
    .row:last-child { border-bottom: 0; }
    .row > div { flex: 1; }
    .row b { font-weight: 600; }
    .row small { display: block; font-size: calc(var(--s) * 13px); color: var(--muted); }
    .switch { width: 48px; height: 28px; border-radius: 14px; border: 0; padding: 0; position: relative; background: #5a5f6b; flex: none; }
    .switch.on { background: var(--accent); }
    .switch i { position: absolute; top: 4px; left: 4px; width: 20px; height: 20px; border-radius: 50%; background: #fff; transition: left .15s; }
    .switch.on i { left: 24px; }
    select { font: inherit; font-size: calc(var(--s) * 14px); color: var(--text); background: var(--raised); border: 1px solid var(--line); border-radius: 6px; min-height: calc(var(--s) * 40px); padding: 0 10px; max-width: 320px; }

    .log { font: 12.5px / 1.45 ui-monospace, SFMono-Regular, Menlo, monospace; display: flex; flex-direction: column; }
    .log div { padding: 3px 0; border-bottom: 1px solid var(--line); white-space: pre-wrap; word-break: break-word; }
    .log .warn { color: #f2c94c; }
    .log .error { color: #ff7b7b; }
    .log em { font-style: normal; color: var(--muted); }
    table { border-collapse: collapse; width: 100%; font-size: calc(var(--s) * 14px); }
    td { padding: 7px 0; border-bottom: 1px solid var(--line); }
    td:last-child { text-align: right; font-variant-numeric: tabular-nums; }
    textarea { width: 100%; min-height: 260px; font: 12px / 1.45 ui-monospace, Menlo, monospace; color: var(--text); background: var(--bg); border: 1px solid var(--line); border-radius: 6px; padding: 10px; }
    .version ul { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 5px; font-size: calc(var(--s) * 14px); }
    .about { display: flex; align-items: center; gap: 16px; }
    .about img { width: 88px; height: 88px; }
    .about b { font: 600 calc(var(--s) * 20px) "Ps Grotesk", "Ps Inter", sans-serif; }
    .note { padding: 10px 12px; border-radius: 6px; background: var(--raised); color: var(--muted); font-size: calc(var(--s) * 14px); }
  `,
};
