// How everything looks. Our screen lives in its own little bubble (a
// "shadow root"), so these styles can't break Gartic and Gartic's can't
// break ours. The few rules that do touch Gartic's page are in "page".

window.PsOnGartic.styles = {
  themes: {
    dark: { bg: '#141519', panel: '#1c1d22', raised: '#24262c', line: '#2e3138', text: '#eceef2', muted: '#a3a8b3', soft: '#2f2a4a', pick: '#cfc4ff' },
    light: { bg: '#eef0f4', panel: '#fbfbfc', raised: '#eef0f4', line: '#d3d6dd', text: '#1b1d22', muted: '#59606c', soft: '#e9e5ff', pick: '#3d26b8' },
    gartic: { bg: '#2a1452', panel: '#3a1f6e', raised: '#4a2a86', line: '#5c3aa0', text: '#ffffff', muted: '#d6c8ff', soft: '#5d3aa3', pick: '#ffe36e' },
  },
  sizes: { S: 0.9, M: 1, L: 1.12, XL: 1.3 },

  page: `
    html.ps-no-logo .draw .core.watermark { background-image: none !important; }
    html.ps-on .draw .colors, html.ps-on .draw .tools, html.ps-on .draw .bottom,
    html.ps-on .draw .step, html.ps-on .draw .time { visibility: hidden !important; }
  `,

  shadow: `
    :host { all: initial; }
    * { box-sizing: border-box; }
    .ps {
      position: fixed; inset: 0; pointer-events: none; z-index: 2147483000;
      font: calc(var(--s) * 15px) / 1.4 Inter, system-ui, -apple-system, "Segoe UI", sans-serif;
      color: var(--text);
    }
    .ps > * { pointer-events: auto; }
    .hidden { display: none !important; }
    button { font: inherit; color: inherit; cursor: pointer; }
    svg.icon { width: calc(var(--s) * 20px); height: calc(var(--s) * 20px); flex: none; }

    .bar {
      position: absolute; left: 0; right: 0; top: 0; height: calc(var(--s) * 60px);
      display: flex; align-items: center; gap: calc(var(--s) * 16px); padding: 0 16px;
      background: var(--panel); border-bottom: 1px solid var(--line);
    }
    .brand { display: flex; align-items: center; gap: 10px; font-weight: 600; white-space: nowrap; }
    .logo { width: calc(var(--s) * 40px); height: calc(var(--s) * 40px); }
    .about { display: flex; align-items: center; gap: 16px; }
    .about img { width: 96px; height: 96px; }
    .divider { width: 1px; align-self: stretch; margin: 14px 0; background: var(--line); }
    .prompt { flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; }
    .prompt-text { min-width: 0; }
    .prompt-main { font-size: 1.2em; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .prompt-sub { font-size: .87em; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .clock { display: flex; align-items: baseline; gap: 8px; white-space: nowrap; }
    .clock b { font-size: 1.45em; font-weight: 600; font-variant-numeric: tabular-nums; }
    .muted { color: var(--muted); }

    .btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      min-height: calc(var(--s) * 40px); min-width: calc(var(--s) * 40px); padding: 0 10px;
      border: 0; border-radius: 6px; background: transparent; color: var(--text);
    }
    .btn:hover { background: var(--raised); }
    .btn.on { background: var(--soft); color: var(--pick); }
    .btn.line { border: 1px solid var(--line); }
    .btn.small { min-height: calc(var(--s) * 32px); min-width: calc(var(--s) * 32px); padding: 0 8px; font-size: .9em; }
    .btn.main { background: var(--accent); color: #fff; font-weight: 700; padding: 0 20px; border-radius: 8px; }
    .btn.main:hover { filter: brightness(1.08); }
    .btn:focus-visible, input:focus-visible, select:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

    .tools, .side {
      position: absolute; top: calc(var(--s) * 60px); bottom: 0; display: flex; flex-direction: column;
      background: var(--panel); overflow-y: auto;
    }
    .tools { width: calc(var(--s) * 96px); padding: 8px 8px 0; }
    .tools.at-left { left: 0; border-right: 1px solid var(--line); }
    .tools.at-right { right: 0; border-left: 1px solid var(--line); }
    .side.at-right { right: 0; border-left: 1px solid var(--line); }
    .side.at-left { left: 0; border-right: 1px solid var(--line); }
    .group-name { font-size: .73em; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); padding: 10px 4px 4px; }
    .tool-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 2px; }
    .tool-grid .btn { min-height: calc(var(--s) * 44px); padding: 0; color: var(--muted); }
    .tool-grid .btn.on { color: var(--pick); }
    .fold { margin-top: auto; min-height: 40px; border-top: 1px solid var(--line); border-radius: 0; color: var(--muted); }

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
    h2 { margin: 0; display: flex; align-items: center; gap: 8px; font-size: .8em; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); }
    h2 .btn { margin-left: auto; }
    .current { display: flex; align-items: center; gap: 12px; }
    .chip { width: calc(var(--s) * 44px); height: calc(var(--s) * 44px); border-radius: 6px; box-shadow: inset 0 0 0 1px rgba(127,127,127,.35); }
    .hex { font-weight: 600; font-variant-numeric: tabular-nums; }
    .swatches { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 4px; }
    .swatch { aspect-ratio: 1; min-height: 26px; border: 0; border-radius: 4px; padding: 0; box-shadow: inset 0 0 0 1px rgba(127,127,127,.3); }
    .swatch.on { box-shadow: 0 0 0 2px var(--panel), 0 0 0 4px var(--accent); }
    .recent { display: flex; gap: 4px; flex-wrap: wrap; }
    .recent .swatch { width: calc(var(--s) * 26px); }
    .sizes { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 4px; }
    .sizes .btn { min-height: calc(var(--s) * 40px); padding: 0; background: var(--raised); }
    .sizes .btn.on { background: var(--soft); box-shadow: inset 0 0 0 2px var(--accent); }
    .dot { border-radius: 50%; background: currentColor; }
    .slider { display: grid; grid-template-columns: 1fr calc(var(--s) * 48px); align-items: center; gap: 10px; }
    .slider span { text-align: right; font-variant-numeric: tabular-nums; }
    input[type=range] { width: 100%; accent-color: var(--accent); }
    input[type=color] { position: absolute; opacity: 0; width: 1px; height: 1px; pointer-events: none; }

    .paperbar {
      position: absolute; bottom: 0; height: calc(var(--s) * 52px); display: flex; align-items: center; gap: 6px;
      padding: 0 12px; background: var(--panel); border-top: 1px solid var(--line);
    }
    .paperbar .sep { width: 1px; height: 24px; background: var(--line); margin: 0 4px; }
    .sending { margin-left: auto; display: flex; align-items: center; gap: 10px; font-size: .87em; color: var(--muted); white-space: nowrap; }
    .meter { width: 120px; height: 4px; background: var(--line); }
    .meter i { display: block; height: 100%; background: var(--accent); }

    .corner {
      position: absolute; display: flex; align-items: center; gap: 6px; height: 32px; padding: 0 10px;
      border: 0; border-radius: 6px; font-size: 13px; font-weight: 600;
      background: rgba(20, 21, 25, .78); color: #fff; backdrop-filter: blur(4px);
    }
    .corner:hover { background: rgba(20, 21, 25, .92); }
    .corner svg.icon { width: 16px; height: 16px; }

    .gridlines { position: absolute; pointer-events: none !important; }

    .float {
      position: absolute; display: flex; flex-direction: column; background: var(--panel);
      border: 1px solid var(--line); border-radius: 8px; box-shadow: 0 12px 32px rgba(0,0,0,.45); overflow: hidden;
    }
    .float-head { display: flex; align-items: center; border-bottom: 1px solid var(--line); }
    .float-drag { flex: 1; display: flex; align-items: center; gap: 8px; height: 36px; padding: 0 10px; border: 0; background: transparent; cursor: move; text-align: left; touch-action: none; }
    .float-drag { min-width: 0; }
    .float-drag b, .float-drag small { white-space: nowrap; }
    .float-drag small { color: var(--muted); overflow: hidden; text-overflow: ellipsis; }
    .float img { display: block; width: 100%; }
    .float-empty { padding: 24px 16px; display: flex; flex-direction: column; align-items: center; gap: 10px; text-align: center; color: var(--muted); }
    .float-size { position: absolute; right: 0; bottom: 0; width: 22px; height: 22px; border: 0; padding: 0; background: transparent; color: var(--muted); cursor: nwse-resize; touch-action: none; }

    .shade { position: absolute; inset: 0; background: rgba(0,0,0,.45); display: flex; align-items: center; justify-content: center; }
    .window {
      width: min(860px, calc(100vw - 40px)); max-height: calc(100vh - 60px); display: flex; flex-direction: column;
      background: var(--panel); border: 1px solid var(--line); border-radius: 10px; box-shadow: 0 20px 60px rgba(0,0,0,.5);
    }
    .window-head { display: flex; align-items: center; gap: 10px; padding: 12px 12px 12px 20px; border-bottom: 1px solid var(--line); }
    .window-head h1 { margin: 0; font-size: 1.2em; font-weight: 600; }
    .window-head .btn:last-child { margin-left: auto; }
    .window-body { padding: 18px 20px; overflow-y: auto; display: flex; flex-direction: column; gap: 18px; }
    .tabs { display: flex; gap: 4px; padding: 0 20px; border-bottom: 1px solid var(--line); }
    .tabs .btn { border-radius: 0; border-bottom: 2px solid transparent; }
    .tabs .btn.on { background: transparent; color: var(--text); border-bottom-color: var(--accent); }

    .field { display: flex; flex-direction: column; gap: 8px; }
    .field > b { font-size: .95em; }
    .choices { display: flex; flex-wrap: wrap; gap: 8px; }
    .choice { min-height: calc(var(--s) * 44px); padding: 0 14px; border-radius: 6px; border: 1px solid var(--line); background: var(--raised); }
    .choice.on { border-color: var(--accent); box-shadow: inset 0 0 0 1px var(--accent); background: var(--soft); }
    .theme-card { display: flex; flex-direction: column; gap: 8px; padding: 10px; width: 150px; align-items: stretch; text-align: left; }
    .theme-look { height: 54px; border-radius: 4px; display: flex; gap: 4px; padding: 6px; }
    .theme-look i { border-radius: 2px; }
    .accent { width: calc(var(--s) * 40px); height: calc(var(--s) * 40px); border-radius: 50%; border: 0; padding: 0; }
    .accent.on { box-shadow: 0 0 0 2px var(--panel), 0 0 0 4px var(--text); }
    .row { display: flex; align-items: center; gap: 14px; padding: 10px 0; border-bottom: 1px solid var(--line); }
    .row > div { flex: 1; }
    .row small { display: block; color: var(--muted); }
    .switch { width: 48px; height: 28px; border-radius: 14px; border: 0; padding: 0; position: relative; background: #5a5f6b; flex: none; }
    .switch.on { background: var(--accent); }
    .switch i { position: absolute; top: 4px; left: 4px; width: 20px; height: 20px; border-radius: 50%; background: #fff; transition: left .15s; }
    .switch.on i { left: 24px; }
    select { font: inherit; color: var(--text); background: var(--raised); border: 1px solid var(--line); border-radius: 6px; min-height: calc(var(--s) * 40px); padding: 0 10px; }

    .log { font: 12.5px / 1.45 ui-monospace, SFMono-Regular, Menlo, monospace; display: flex; flex-direction: column; }
    .log div { padding: 3px 0; border-bottom: 1px solid var(--line); white-space: pre-wrap; word-break: break-word; }
    .log .warn { color: #f2c94c; }
    .log .error { color: #ff7b7b; }
    .log em { font-style: normal; color: var(--muted); }
    table { border-collapse: collapse; width: 100%; }
    td { padding: 6px 0; border-bottom: 1px solid var(--line); }
    td:last-child { text-align: right; font-variant-numeric: tabular-nums; }
    textarea { width: 100%; min-height: 260px; font: 12px / 1.45 ui-monospace, Menlo, monospace; color: var(--text); background: var(--bg); border: 1px solid var(--line); border-radius: 6px; padding: 10px; }
    .version { display: flex; flex-direction: column; gap: 6px; }
    .version ul { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 4px; }
    .note { padding: 10px 12px; border-radius: 6px; background: var(--raised); color: var(--muted); }
  `,
};
