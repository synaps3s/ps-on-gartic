// 24 x 24 grid. Part classes:
//   s solid, t tint, ls solid line, lt tinted line
//   k paint, kg paint in steps (fill-opacity), kl paint line, ke edge under a paint line (paint takes --ink on the active tool)

window.PsOnGartic.icons = {
  pen: `
    <g transform="rotate(45 12 12)">
      <path class="s" d="M10.7 1.5a.9.9 0 0 1 .9-.9h.8a.9.9 0 0 1 .9.9l.7 9.6H10z"/>
      <rect class="t" x="9.6" y="11" width="4.8" height="3.5" rx=".6"/>
      <path class="k" d="M9.6 14.5h4.8v1.8c0 2.9-1.1 5-2.4 6.8-1.3-1.8-2.4-3.9-2.4-6.8z"/>
    </g>`,

  ers: `
    <g transform="rotate(45 12 11)">
      <path class="s" d="M9 2.5h6a1.5 1.5 0 0 1 1.5 1.5v7.2h-9V4A1.5 1.5 0 0 1 9 2.5z"/>
      <path class="t" d="M7.5 12h9v5.6a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2z"/>
    </g>
    <path class="lt" stroke-width="1.6" stroke-linecap="round" d="M10.5 21.2h10"/>`,

  lin: `
    <path class="ke" stroke-width="4.8" d="M6.2 17.8 17.8 6.2"/>
    <path class="kl" stroke-width="2.6" d="M6.2 17.8 17.8 6.2"/>
    <rect class="s" x="2.5" y="16.5" width="5" height="5" rx="1"/>
    <rect class="s" x="16.5" y="2.5" width="5" height="5" rx="1"/>`,

  rect: `
    <rect class="k" x="3.5" y="5.5" width="17" height="13" rx="1.6"/>
    <rect class="ls" stroke-width="2" x="3.5" y="5.5" width="17" height="13" rx="1.6"/>`,

  ellipse: `
    <ellipse class="k" cx="12" cy="12" rx="8.8" ry="7"/>
    <ellipse class="ls" stroke-width="2" cx="12" cy="12" rx="8.8" ry="7"/>`,

  filled: `
    <circle class="t" cx="15.4" cy="8.6" r="5.8"/>
    <rect class="s" x="3" y="9.4" width="11.2" height="11.2" rx="1.6"/>`,

  fil: `
    <g transform="rotate(35 11 14) translate(-1 0)">
      <path class="ls" stroke-width="1.7" d="M4.6 9.2C4.6 3 17.4 3 17.4 9.2"/>
      <path class="s" d="M4.4 9.2 6.3 19.3c.2 1 .9 1.7 2 1.7h5.4c1.1 0 1.8-.7 2-1.7l1.9-10.1z"/>
      <ellipse class="k" cx="11" cy="9.2" rx="6.6" ry="2.1"/>
    </g>
    <path class="k" d="M19.6 14.6s-2.1 2.6-2.1 3.9a2.1 2.1 0 0 0 4.2 0c0-1.3-2.1-3.9-2.1-3.9z"/>`,

  // the paper tipped, with an arrow going round it
  turnLeft: `
    <rect class="t" x="8.2" y="9.2" width="10.4" height="11.6" rx="1.2" transform="rotate(-18 13.4 15)"/>
    <path class="ls" stroke-width="1.9" stroke-linecap="round" fill="none" d="M5.2 10.6A8.4 8.4 0 0 1 17.6 4.2"/>
    <path class="s" d="m2.6 7.4 2.1 5.4 4.4-3.6z"/>`,
  turnRight: `
    <g transform="matrix(-1 0 0 1 24 0)">
      <rect class="t" x="8.2" y="9.2" width="10.4" height="11.6" rx="1.2" transform="rotate(-18 13.4 15)"/>
      <path class="ls" stroke-width="1.9" stroke-linecap="round" fill="none" d="M5.2 10.6A8.4 8.4 0 0 1 17.6 4.2"/>
      <path class="s" d="m2.6 7.4 2.1 5.4 4.4-3.6z"/>
    </g>`,

  // a star with a triangle behind it
  shapes: `
    <path class="t" d="M3.2 20.6 8.6 11l5.4 9.6z"/>
    <path class="k" d="m15.4 2.6 1.9 4.1 4.4.5-3.3 3 .9 4.4-3.9-2.2-3.9 2.2.9-4.4-3.3-3 4.4-.5z"/>
    <path class="ls" stroke-width="1.6" stroke-linejoin="round" d="m15.4 2.6 1.9 4.1 4.4.5-3.3 3 .9 4.4-3.9-2.2-3.9 2.2.9-4.4-3.3-3 4.4-.5z"/>`,

  // a loop drawn by hand, filled; its rope trails off below
  lasso: `
    <path class="k" d="M12.2 3.8c4.9 0 8.6 2.5 8.6 5.8 0 3.2-3.7 5.6-8.6 5.6-4.8 0-8.8-2.3-8.8-5.5 0-3.4 4-5.9 8.8-5.9z"/>
    <path class="ls" stroke-width="1.7" stroke-dasharray="2.4 1.6" d="M12.2 3.8c4.9 0 8.6 2.5 8.6 5.8 0 3.2-3.7 5.6-8.6 5.6-4.8 0-8.8-2.3-8.8-5.5 0-3.4 4-5.9 8.8-5.9z"/>
    <path class="ls" stroke-width="1.7" stroke-linecap="round" fill="none" d="M7.6 14.2c-.9 2 .2 3.6 1.9 3.6 1.9 0 2 2.4-.3 3.6"/>`,

  // paint fading across a box
  gradient: `
    <path class="kg" d="M5.1 4.5h3.3v15H5.1a1.6 1.6 0 0 1-1.6-1.6V6.1a1.6 1.6 0 0 1 1.6-1.6z"/>
    <rect class="kg" fill-opacity=".7" x="8.4" y="4.5" width="3.4" height="15"/>
    <rect class="kg" fill-opacity=".45" x="11.8" y="4.5" width="3.4" height="15"/>
    <rect class="kg" fill-opacity=".22" x="15.2" y="4.5" width="3.4" height="15"/>
    <rect class="ls" stroke-width="2" x="3.5" y="4.5" width="17" height="15" rx="1.6"/>`,

  dropper: `
    <g transform="rotate(45 12 12)">
      <rect class="s" x="9.4" y=".6" width="5.2" height="6.8" rx="2.6"/>
      <rect class="s" x="8.3" y="7.2" width="7.4" height="2.3" rx=".8"/>
      <path class="ls" stroke-width="1.3" stroke-linejoin="round" d="M10.2 9.4v7.7l1.8 3.8 1.8-3.8V9.4"/>
      <path class="k" d="M10.85 12.6h2.3v4.4L12 19.4l-1.15-2.4z"/>
    </g>`,

  undo: `
    <path class="s" d="M2.8 9.6 8.9 4.2v10.8z"/>
    <path class="ls" stroke-width="2.4" d="M8 9.6h6.4a5.2 5.2 0 0 1 0 10.4H9.5"/>`,

  redo: `
    <g transform="matrix(-1 0 0 1 24 0)">
      <path class="s" d="M2.8 9.6 8.9 4.2v10.8z"/>
      <path class="ls" stroke-width="2.4" d="M8 9.6h6.4a5.2 5.2 0 0 1 0 10.4H9.5"/>
    </g>`,

  grid: `
    <path class="lt" stroke-width="1.4" d="M9 3.6v16.8M15 3.6v16.8M3.6 9h16.8M3.6 15h16.8"/>
    <rect class="ls" stroke-width="1.9" x="3" y="3" width="18" height="18" rx="1.6"/>`,

  picture: `
    <g transform="rotate(-6 12 13)">
      <rect class="ls" stroke-width="1.8" x="3.4" y="6.4" width="17.2" height="14" rx="1.2"/>
      <path class="t" d="M5.6 18.4 10 12.8l3 3.1 2.6-2.5 3 5z"/>
      <circle class="t" cx="16.2" cy="10.2" r="1.5"/>
    </g>
    <path class="ls" stroke-width="1.6" d="M12 7v2.6"/>
    <circle class="s" cx="12" cy="4.6" r="2.7"/>`,

  settings: `
    <path class="lt" stroke-width="2" stroke-linecap="round" d="M3 6h18M3 12h18M3 18h18"/>
    <circle class="s" cx="8" cy="6" r="2.7"/>
    <circle class="s" cx="15.6" cy="12" r="2.7"/>
    <circle class="s" cx="10.4" cy="18" r="2.7"/>`,

  theme: `
    <circle class="ls" stroke-width="1.8" cx="12" cy="12" r="8.6"/>
    <path class="s" d="M12 3.4a8.6 8.6 0 0 1 0 17.2z"/>`,

  check: `
    <path class="ls" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round" d="m4.6 12.8 4.8 4.7L19.4 7"/>`,

  close: `
    <path class="ls" stroke-width="2.4" stroke-linecap="round" d="M6.4 6.4l11.2 11.2M17.6 6.4 6.4 17.6"/>`,

  classic: `
    <path class="ls" stroke-width="3.4" stroke-linecap="round" d="M5.6 11.8C6.4 5.6 17.6 5.6 18.4 11.8"/>
    <rect class="s" x="2.4" y="10.6" width="7.4" height="5.6" rx="2.2" transform="rotate(-12 6.1 13.4)"/>
    <rect class="s" x="14.2" y="10.6" width="7.4" height="5.6" rx="2.2" transform="rotate(12 17.9 13.4)"/>`,

  fold: `
    <path class="s" d="M12.6 6.4 7 12l5.6 5.6zM18.8 6.4 13.2 12l5.6 5.6z"/>`,

  unfold: `
    <path class="s" d="M11.4 6.4 17 12l-5.6 5.6zM5.2 6.4 10.8 12l-5.6 5.6z"/>`,

  translate: `
    <path class="t" d="M3.4 3h10.2a1.6 1.6 0 0 1 1.6 1.6v6.2a1.6 1.6 0 0 1-1.6 1.6H8.2l-3.4 2.8v-2.8H3.4a1.6 1.6 0 0 1-1.6-1.6V4.6A1.6 1.6 0 0 1 3.4 3z"/>
    <path class="s" d="M10.4 8.8h10.2a1.6 1.6 0 0 1 1.6 1.6v6.2a1.6 1.6 0 0 1-1.6 1.6h-1.4V21l-3.4-2.8h-5.4a1.6 1.6 0 0 1-1.6-1.6v-6.2a1.6 1.6 0 0 1 1.6-1.6z"/>`,

  save: `
    <path class="t" d="M4 15.6h2.2v3.2h11.6v-3.2H20v4.2a1.4 1.4 0 0 1-1.4 1.4H5.4A1.4 1.4 0 0 1 4 19.8z"/>
    <path class="s" d="M10.8 3.2h2.4v8.2l2.9-2.9 1.7 1.7L12 16l-5.8-5.8 1.7-1.7 2.9 2.9z"/>`,

  copy: `
    <rect class="t" x="2.8" y="2.8" width="12.6" height="12.6" rx="1.6"/>
    <rect class="ls" stroke-width="2" x="8.6" y="8.6" width="12.4" height="12.4" rx="1.6"/>`,

  trash: `
    <path class="s" d="M9.2 3.4h5.6l.7 1.6h4a1 1 0 0 1 0 2h-15a1 1 0 0 1 0-2h4z"/>
    <path class="s" fill-rule="evenodd" d="M5.9 8.4h12.2l-1.1 11.4a1.9 1.9 0 0 1-1.9 1.7H8.9A1.9 1.9 0 0 1 7 19.8zm4.1 2.6v7.4h1.3V11zm2.7 0v7.4H14V11z"/>`,

  look: `
    <path class="s" fill-rule="evenodd" d="M12 3.2c-5 0-9 3.6-9 8.3 0 4.5 3.7 8.3 8.4 8.3 1.4 0 2.2-.8 2.2-1.9 0-.6-.3-1-.6-1.4-.4-.4-.6-.9-.6-1.4 0-1 .9-1.9 2-1.9h2.4c2.8 0 5-2.1 5-4.8C21.8 6.4 17.5 3.2 12 3.2zM7.6 8.9a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm3-3.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm4.6.3a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z"/>`,

  layout: `
    <rect class="s" x="2.6" y="3.6" width="4.4" height="16.8" rx="1.2"/>
    <rect class="t" x="8.6" y="3.6" width="7" height="16.8" rx="1.2"/>
    <rect class="s" x="17" y="3.6" width="4.4" height="16.8" rx="1.2"/>`,

  language: `
    <circle class="ls" stroke-width="1.9" cx="12" cy="12" r="8.6"/>
    <ellipse class="lt" stroke-width="1.6" cx="12" cy="12" rx="3.8" ry="8.6"/>
    <path class="ls" stroke-width="1.9" d="M3.6 12h16.8"/>`,

  debug: `
    <path class="ls" stroke-width="1.7" stroke-linecap="round" d="M7.2 11.4 3.8 9.6M6.8 15H3.2M7.6 18.2l-3 2.2M16.8 11.4l3.4-1.8M17.2 15h3.6M16.4 18.2l3 2.2M10.4 4.6 9 2.8M13.6 4.6 15 2.8"/>
    <circle class="t" cx="12" cy="6.6" r="2.8"/>
    <path class="s" d="M12 8.6c3 0 5.2 2.6 5.2 6.2S15 21.2 12 21.2s-5.2-2.8-5.2-6.4S9 8.6 12 8.6z"/>`,

  changes: `
    <rect class="ls" stroke-width="1.9" x="4.4" y="3" width="15.2" height="18" rx="1.8"/>
    <path class="ls" stroke-width="2.2" stroke-linecap="round" d="M8.4 8h7.2M8.4 12h7.2"/>
    <path class="lt" stroke-width="2.2" stroke-linecap="round" d="M8.4 16h4"/>`,

  about: `
    <path class="s" fill-rule="evenodd" d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 3.2a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM10.8 10.6v6.8h2.4v-6.8z"/>`,

  curve: `
    <path class="ke" stroke-width="4.8" d="M5 19C6.5 8.5 17.5 15.5 19 5"/>
    <path class="kl" stroke-width="2.6" d="M5 19C6.5 8.5 17.5 15.5 19 5"/>
    <rect class="s" x="2.5" y="16.5" width="5" height="5" rx="1"/>
    <rect class="s" x="16.5" y="2.5" width="5" height="5" rx="1"/>
    <circle class="t" cx="6.6" cy="7.4" r="1.6"/>
    <path class="lt" stroke-width="1.2" d="M6.6 7.4 5 19"/>`,

  select: `
    <rect class="ls" stroke-width="1.6" stroke-dasharray="2.6 1.9" x="2.8" y="2.8" width="13" height="11" rx=".8"/>
    <rect class="k" x="8.8" y="9.8" width="12.4" height="11.4" rx="1.2"/>
    <rect class="ls" stroke-width="1.8" x="8.8" y="9.8" width="12.4" height="11.4" rx="1.2"/>`,

  ghost: `
    <path class="t" transform="translate(-3.6 1.2)" d="M12 3.6c-3.5 0-5.8 2.6-5.8 6v10.2l1.9-1.5 1.95 1.5 1.95-1.5 1.95 1.5 1.95-1.5 1.9 1.5V9.6c0-3.4-2.3-6-5.8-6z"/>
    <path class="k" fill-rule="evenodd" transform="translate(2.6 0)" d="M12 3.6c-3.5 0-5.8 2.6-5.8 6v10.2l1.9-1.5 1.95 1.5 1.95-1.5 1.95 1.5 1.95-1.5 1.9 1.5V9.6c0-3.4-2.3-6-5.8-6zM10.2 8.6a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6zm3.6 0a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z"/>
    <path class="ls" stroke-width="1.6" stroke-linejoin="round" transform="translate(2.6 0)" d="M12 3.6c-3.5 0-5.8 2.6-5.8 6v10.2l1.9-1.5 1.95 1.5 1.95-1.5 1.95 1.5 1.95-1.5 1.9 1.5V9.6c0-3.4-2.3-6-5.8-6z"/>`,

  symmetry: `
    <path class="ls" stroke-width="1.5" stroke-dasharray="2.2 1.8" d="M12 1.8v20.4"/>
    <path class="s" d="M10 4.5C5.4 4.5 2.6 8.4 3 12.1c.4 3.7 3.4 6.9 7 7.4z"/>
    <path class="k" d="M14 4.5c4.6 0 7.4 3.9 7 7.6-.4 3.7-3.4 6.9-7 7.4z"/>`,

  snap: `
    <path class="lt" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" d="M5.6 18.6c1.8-4.2 3.6-8.9 6.9-13.9 2 4.8 4.2 9.6 6.2 13.8-4.4.9-8.8.6-13.1.1"/>
    <path class="ls" stroke-width="1.9" stroke-linejoin="round" d="M12 4.8 19.4 18.6H4.6z"/>
    <rect class="s" x="10" y="2.8" width="4" height="4" rx=".8"/>
    <rect class="s" x="17.4" y="16.6" width="4" height="4" rx=".8"/>
    <rect class="s" x="2.6" y="16.6" width="4" height="4" rx=".8"/>`,

  palette: `
    <path class="t" d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 2-2s-.8-1.6-.8-2.6c0-1.2 1-2 2.2-2H17a4 4 0 0 0 4-4c0-4.2-4-7.4-9-7.4z"/>
    <circle class="s" cx="7.6" cy="11" r="1.6"/><circle class="s" cx="10" cy="7" r="1.6"/><circle class="s" cx="14.6" cy="7.2" r="1.6"/>`,
  // a speech bubble with a word struck out
  words: `
    <path class="t" d="M4.4 3.6h15.2a1.6 1.6 0 0 1 1.6 1.6v10a1.6 1.6 0 0 1-1.6 1.6H10.2l-4.4 3.8v-3.8H4.4a1.6 1.6 0 0 1-1.6-1.6v-10a1.6 1.6 0 0 1 1.6-1.6z"/>
    <rect class="s" x="6.4" y="8.4" width="11.2" height="3.4" rx="1"/>`,
  ban: `
    <circle class="ls" stroke-width="2.4" cx="12" cy="12" r="8.4"/>
    <path class="ls" stroke-width="2.4" d="M6.2 6.2l11.6 11.6"/>`,
  album: `
    <rect class="t" x="2.6" y="3" width="14.4" height="11.4" rx="1.4"/>
    <rect class="ls" stroke-width="1.9" x="7" y="8" width="14.4" height="12" rx="1.4"/>
    <path class="s" d="M9.4 18.2 12.6 13.8l2.2 2.4 1.8-1.6 2.4 3.6z"/>
    <circle class="s" cx="17.4" cy="11.6" r="1.3"/>`,

  sign: `
    <path class="lt" stroke-width="1.6" stroke-linecap="round" d="M3 20.6h18"/>
    <path class="ke" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" d="M3.4 16.6c1.6-3.6 3.6-9.4 5.6-9.4 1.6 0-.6 8.4 1.4 8.4s2.6-5 4.6-5c1.4 0 .4 4 2 4 1 0 2-1 3.6-2.2"/>
    <path class="kl" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" d="M3.4 16.6c1.6-3.6 3.6-9.4 5.6-9.4 1.6 0-.6 8.4 1.4 8.4s2.6-5 4.6-5c1.4 0 .4 4 2 4 1 0 2-1 3.6-2.2"/>`,

  // Settings › Extensions and the other extensions, drawn by us (theirs can't be loaded from the page)
  puzzle: `
    <path class="t" d="M5 8h3.2a2.3 2.3 0 1 1 4.6 0H16v3.2a2.3 2.3 0 1 1 0 4.6V19h-3.2a2.3 2.3 0 1 0-4.6 0H5v-3.2a2.3 2.3 0 1 0 0-4.6z"/>
    <path class="ls" fill="none" stroke-width="1.8" stroke-linejoin="round" d="M5 8h3.2a2.3 2.3 0 1 1 4.6 0H16v3.2a2.3 2.3 0 1 1 0 4.6V19h-3.2a2.3 2.3 0 1 0-4.6 0H5v-3.2a2.3 2.3 0 1 0 0-4.6z"/>`,
  xStreamer: `
    <circle class="s" cx="12" cy="12" r="2.6"/>
    <path class="ls" fill="none" stroke-width="2" stroke-linecap="round" d="M8.2 8.2a5.4 5.4 0 0 0 0 7.6M15.8 8.2a5.4 5.4 0 0 1 0 7.6M5.3 5.3a9.5 9.5 0 0 0 0 13.4M18.7 5.3a9.5 9.5 0 0 1 0 13.4"/>`,
  xArtist: `
    <path class="t" d="M12 3.5c-4.9 0-8.6 3.6-8.6 8.2 0 4.4 3.5 7.9 7.6 7.9 1.3 0 1.9-.8 1.9-1.7 0-1.3-1-1.6-1-2.7 0-1 .8-1.6 1.9-1.6h2.3c2.7 0 4.5-1.8 4.5-4.2 0-3.4-3.8-5.9-8.6-5.9z"/>
    <path class="ls" fill="none" stroke-width="1.7" stroke-linejoin="round" d="M12 3.5c-4.9 0-8.6 3.6-8.6 8.2 0 4.4 3.5 7.9 7.6 7.9 1.3 0 1.9-.8 1.9-1.7 0-1.3-1-1.6-1-2.7 0-1 .8-1.6 1.9-1.6h2.3c2.7 0 4.5-1.8 4.5-4.2 0-3.4-3.8-5.9-8.6-5.9z"/>
    <circle class="s" cx="8" cy="10.4" r="1.3"/><circle class="s" cx="10.9" cy="7.1" r="1.3"/><circle class="s" cx="15" cy="7.4" r="1.3"/><circle class="s" cx="17.4" cy="10.4" r="1.3"/>`,
  xAvatars: `
    <circle class="t" cx="12" cy="12" r="8.6"/>
    <circle class="ls" fill="none" stroke-width="1.8" cx="12" cy="12" r="8.6"/>
    <circle class="s" cx="9.2" cy="10.4" r="1.2"/><circle class="s" cx="14.8" cy="10.4" r="1.2"/>
    <path class="ls" fill="none" stroke-width="1.7" stroke-linecap="round" d="M8.8 14.3c1.7 2 4.7 2 6.4 0"/>`,
  xGarticverse: `
    <circle class="t" cx="12" cy="12" r="5.6"/>
    <circle class="ls" fill="none" stroke-width="1.8" cx="12" cy="12" r="5.6"/>
    <ellipse class="ls" fill="none" stroke-width="1.6" cx="12" cy="12" rx="10" ry="3.6" transform="rotate(-20 12 12)"/>`,
  xNata: `
    <path class="t" d="M4 5.5h6.5c.9 0 1.5.6 1.5 1.5v12c0-.8-.6-1.4-1.5-1.4H4zM20 5.5h-6.5c-.9 0-1.5.6-1.5 1.5v12c0-.8.6-1.4 1.5-1.4H20z"/>
    <path class="ls" fill="none" stroke-width="1.7" stroke-linejoin="round" d="M4 5.5h6.5c.9 0 1.5.6 1.5 1.5v12c0-.8-.6-1.4-1.5-1.4H4zM20 5.5h-6.5c-.9 0-1.5.6-1.5 1.5v12c0-.8.6-1.4 1.5-1.4H20z"/>`,

  // Gartic's notes (Animation games): a note with lines on it
  note: `
    <path class="t" d="M4 3.5h12.6l3.9 3.9v13.1H4z"/>
    <path class="ls" fill="none" stroke-width="1.8" stroke-linejoin="round" d="M4 3.5h12.6l3.9 3.9v13.1H4z"/>
    <path class="ls" fill="none" stroke-width="1.8" stroke-linecap="round" d="M7.6 10.2h8.8M7.6 13.6h8.8M7.6 17h5.2"/>`,

  eye: `
    <path class="ls" stroke-width="2" d="M2.4 12C5 7.6 8.3 5.6 12 5.6s7 2 9.6 6.4c-2.6 4.4-5.9 6.4-9.6 6.4S5 16.4 2.4 12z"/>
    <circle class="s" cx="12" cy="12" r="3.3"/>`,

  eyeOff: `
    <path class="lt" stroke-width="2" d="M2.4 12C5 7.6 8.3 5.6 12 5.6s7 2 9.6 6.4c-2.6 4.4-5.9 6.4-9.6 6.4S5 16.4 2.4 12z"/>
    <circle class="t" cx="12" cy="12" r="3.3"/>
    <path class="ls" stroke-width="1.9" stroke-linecap="round" d="M4.2 19.8 19.8 4.2"/>`,

  zoomIn: `
    <circle class="ls" stroke-width="2" cx="10.4" cy="10.4" r="6.6"/>
    <path class="s" d="M15.2 16.8l1.6-1.6 4.6 4.6a1.13 1.13 0 0 1-1.6 1.6z"/>
    <path class="ls" stroke-width="2" d="M7.4 10.4h6M10.4 7.4v6"/>`,

  zoomOut: `
    <circle class="ls" stroke-width="2" cx="10.4" cy="10.4" r="6.6"/>
    <path class="s" d="M15.2 16.8l1.6-1.6 4.6 4.6a1.13 1.13 0 0 1-1.6 1.6z"/>
    <path class="ls" stroke-width="2" d="M7.4 10.4h6"/>`,

  move: `
    <path class="lt" stroke-width="1.8" d="M12 5.5v13M5.5 12h13"/>
    <path class="s" d="M12 1.8 15.2 5.6H8.8zM12 22.2l-3.2-3.8h6.4zM1.8 12l3.8-3.2v6.4zM22.2 12l-3.8 3.2V8.8z"/>`,

  play: `<path class="s" d="M7 4.6v14.8a1 1 0 0 0 1.5.86l12.3-7.4a1 1 0 0 0 0-1.72L8.5 3.74A1 1 0 0 0 7 4.6z"/>`,
  link: `<path class="ls" stroke-width="2.2" stroke-linecap="round" d="M10.2 13.8a4 4 0 0 0 5.6 0l3-3a4 4 0 0 0-5.6-5.6l-1 1M13.8 10.2a4 4 0 0 0-5.6 0l-3 3a4 4 0 0 0 5.6 5.6l1-1"/>`,
  qr: `<rect class="ls" stroke-width="2" x="3.5" y="3.5" width="6.5" height="6.5" rx="1"/><rect class="ls" stroke-width="2" x="14" y="3.5" width="6.5" height="6.5" rx="1"/><rect class="ls" stroke-width="2" x="3.5" y="14" width="6.5" height="6.5" rx="1"/>
    <rect class="s" x="5.75" y="5.75" width="2" height="2"/><rect class="s" x="16.25" y="5.75" width="2" height="2"/><rect class="s" x="5.75" y="16.25" width="2" height="2"/>
    <path class="s" d="M14 14h2.6v2.6H14zM17.9 17.9h2.6v2.6h-2.6zM14 17.9h2.6v2.6H14zM17.9 14h2.6v2.6h-2.6z"/>`,
  ticket: `<path class="ls" stroke-width="2" stroke-linejoin="round" d="M3.5 7.5a1 1 0 0 1 1-1h15a1 1 0 0 1 1 1v2.6a2 2 0 0 0 0 3.8v2.6a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1v-2.6a2 2 0 0 0 0-3.8z"/><path class="lt" stroke-width="1.8" stroke-dasharray="1.6 1.8" d="M9 7.5v9"/>`,
  crown: `<path class="s" d="M3 8.2 7.6 12 12 5.4l4.4 6.6L21 8.2l-1.9 9.3H4.9z"/><rect class="s" x="4.9" y="18.6" width="14.2" height="2" rx=".8"/>`,
  // a black page with a name line and a signature: the intro before your drawing
  intro: `<rect class="s" x="2.5" y="4" width="19" height="16" rx="2"/><path style="fill:var(--bar)" d="M7 7.6h10v2H7z"/><path fill="none" stroke="var(--bar)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" d="M6.4 16.2c1.3-2.6 2.2-3.2 2.7-2.2s.2 2.4 1.2 1.6 1.4-2.3 2.3-1.7.4 1.8 1.4 1.5 1.5-.9 3.6-.9"/>`,
  // a speech bubble with a play sign: the stream's chat (Settings › Creator)
  stream: `<path class="ls" stroke-width="2" stroke-linejoin="round" d="M4.6 4h14.8a1.6 1.6 0 0 1 1.6 1.6v9.8a1.6 1.6 0 0 1-1.6 1.6H11l-4.6 3.6V17H4.6A1.6 1.6 0 0 1 3 15.4V5.6A1.6 1.6 0 0 1 4.6 4z"/><path class="s" d="M10.2 7.6v5.8a.6.6 0 0 0 .9.5l4.6-2.9a.6.6 0 0 0 0-1l-4.6-2.9a.6.6 0 0 0-.9.5z"/>`,
  // the drawing before, the one after (the big view of a kept drawing)
  prev: `<path class="ls" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M14.8 5 7.8 12l7 7"/>`,
  next: `<path class="ls" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M9.2 5l7 7-7 7"/>`,
  back: `<path class="s" d="M3 12 9 6.6v10.8z"/><path class="ls" stroke-width="2.4" d="M8 12h12.5"/>`,
  // a screen of drawings, some crossed out and some ticked: the moderator's check
  moderate: `<rect class="ls" stroke-width="2" x="2.5" y="3" width="19" height="13.5" rx="2"/><path class="t" d="M5 5.6h6.2v4.3H5zM12.8 5.6H19v4.3h-6.2zM5 11.4h6.2v2.9H5zM12.8 11.4H19v2.9h-6.2z"/><path class="ls" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" d="M7.1 6.7l2 2M9.1 6.7l-2 2M14.6 8l1.1 1 2-2.1"/><rect class="s" x="9" y="18.5" width="6" height="2.2" rx="1.1"/>`,
  soundOff: `<path class="s" d="M3.5 9h3.8L12 5v14l-4.7-4H3.5a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1z"/><path class="ls" stroke-width="2" stroke-linecap="round" d="M15.5 9.5l5 5M20.5 9.5l-5 5"/>`,
  sound: `<path class="s" d="M3.5 9h3.8L12 5v14l-4.7-4H3.5a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1z"/><path class="ls" stroke-width="2" stroke-linecap="round" d="M15.2 9.2a4 4 0 0 1 0 5.6M17.8 6.6a7.6 7.6 0 0 1 0 10.8"/>`,
  plus: `<path class="ls" stroke-width="2.6" stroke-linecap="round" d="M12 5v14M5 12h14"/>`,
  minus: `<path class="ls" stroke-width="2.6" stroke-linecap="round" d="M5 12h14"/>`,
  shift: `<path class="s" d="M3.6 2.4v14.8l3.7-3.6 2.5 5.7 2.5-1.1-2.5-5.6h5.1z"/><path class="lt" stroke-width="1.5" d="M18.6 15v7.2M15 18.6h7.2"/><path class="s" d="M18.6 12.6l1.8 2.1h-3.6zM18.6 24.6l-1.8-2.1h3.6zM12.6 18.6l2.1-1.8v3.6zM24.6 18.6l-2.1 1.8v-3.6z"/>`,
  pause: `<rect class="s" x="6" y="4.6" width="4.2" height="14.8" rx="1.2"/><rect class="s" x="13.8" y="4.6" width="4.2" height="14.8" rx="1.2"/>`,
  replay: `<path class="ls" stroke-width="2.4" stroke-linecap="round" d="M5.4 13.2a6.8 6.8 0 1 0 2.2-6"/><path class="s" d="M4 3.6v6.6h6.6z"/>`,
  prevAlbum: `<rect class="s" x="4.2" y="5" width="2.8" height="14" rx="1"/><path class="s" d="M19.6 5.9v12.2a1 1 0 0 1-1.55.83L9.2 12.83a1 1 0 0 1 0-1.66l8.85-6.1a1 1 0 0 1 1.55.83z"/>`,
  nextAlbum: `<g transform="matrix(-1 0 0 1 24 0)"><rect class="s" x="4.2" y="5" width="2.8" height="14" rx="1"/><path class="s" d="M19.6 5.9v12.2a1 1 0 0 1-1.55.83L9.2 12.83a1 1 0 0 1 0-1.66l8.85-6.1a1 1 0 0 1 1.55.83z"/></g>`,
  pageNext: `<rect class="t" x="2.8" y="2.6" width="12.6" height="16.8" rx="1.6"/><path class="s" d="M11.4 9.4v11a.9.9 0 0 0 1.38.76l8.3-5.5a.9.9 0 0 0 0-1.52l-8.3-5.5a.9.9 0 0 0-1.38.76z"/>`,
  wait: `<path class="ls" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" d="M6.6 3.4h10.8M6.6 20.6h10.8M8 3.4v2.8a4 4 0 0 0 1.8 3.3L12 11l2.2-1.5A4 4 0 0 0 16 6.2V3.4M8 20.6v-2.8a4 4 0 0 1 1.8-3.3L12 13l2.2 1.5a4 4 0 0 1 1.8 3.3v2.8"/><path class="s" d="M9.5 19.2h5v-1.1c0-.9-.5-1.7-1.2-2.2L12 15l-1.3.9c-.7.5-1.2 1.3-1.2 2.2z"/>`,
  podium: `<rect class="s" x="9" y="5.6" width="6" height="15.4" rx=".8"/><rect class="t" x="2.6" y="10.8" width="6.4" height="10.2" rx=".8"/><rect class="t" x="15" y="13.4" width="6.4" height="7.6" rx=".8"/>`,
  merge: `<path class="s" d="M12 2.8a1.2 1.2 0 0 1 1.2 1.2v6.6l2-2a1.2 1.2 0 1 1 1.7 1.7l-4 4a1.2 1.2 0 0 1-1.7 0l-4-4a1.2 1.2 0 1 1 1.7-1.7l2 2V4A1.2 1.2 0 0 1 12 2.8z"/><rect class="t" x="3.5" y="15.6" width="17" height="5.4" rx="1.4"/>`,
  grip: `<circle class="t" cx="9" cy="6" r="1.8"/><circle class="t" cx="15" cy="6" r="1.8"/><circle class="t" cx="9" cy="12" r="1.8"/><circle class="t" cx="15" cy="12" r="1.8"/><circle class="t" cx="9" cy="18" r="1.8"/><circle class="t" cx="15" cy="18" r="1.8"/>`,
  // sheets on top of each other
  layers: `<path class="t" d="M12 3.2 21 7.8l-9 4.6-9-4.6z"/><path class="ls" stroke-width="1.9" fill="none" stroke-linecap="round" stroke-linejoin="round" d="M3.8 12 12 16.2l8.2-4.2M3.8 16.2 12 20.4l8.2-4.2"/>`,
  // a small keyboard
  keys: `<rect class="ls" stroke-width="1.8" x="2.4" y="5.4" width="19.2" height="13.2" rx="2.2"/><path class="s" d="M5.4 8.2h2.4v2.4H5.4zM9.2 8.2h2.4v2.4H9.2zM13 8.2h2.4v2.4H13zM16.8 8.2h2.4v2.4h-2.4zM7.2 11.6h2.4V14H7.2zM11 11.6h2.4V14H11zM14.8 11.6h2.4V14h-2.4z"/><rect class="t" x="7.4" y="15" width="9.2" height="1.6" rx=".6"/>`,

  more: `
    <path class="s" d="M6.6 9.6h10.8L12 15.4z"/>`,

  // the view mirrored: a shape and its reflection across the middle, the arrow going both ways
  mirror: `
    <path class="ls" stroke-width="1.4" stroke-dasharray="2 1.7" d="M12 7v15"/>
    <path class="s" d="M10 8.6v12.2H3.4z"/>
    <path class="lt" stroke-width="1.6" stroke-linejoin="round" d="M14 8.6v12.2h6.6z"/>
    <path class="ls" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" d="M5.6 3.8h12.8M7.4 2.1 5.6 3.8l1.8 1.7M16.6 2.1l1.8 1.7-1.8 1.7"/>`,

  // a horizon with its vanishing point, the ground running to it
  perspective: `
    <path class="t" d="M12 9.6 21.5 20.6h-19z"/>
    <path class="lt" stroke-width="1.3" stroke-linecap="round" d="M12 9.6 2.5 15.4M12 9.6l9.5 5.8"/>
    <path class="ls" stroke-width="1.5" stroke-linecap="round" d="M12 9.6 2.5 20.6M12 9.6l9.5 11"/>
    <path class="ls" stroke-width="1.9" stroke-linecap="round" d="M1.8 9.6h20.4"/>
    <circle class="s" cx="12" cy="9.6" r="2.3"/>`,

  // a screen with a film's frame on it
  flipnote: `<path class="ls" stroke-width="1.7" stroke-linecap="round" d="M5 19.2h14M6.6 21.6h10.8"/>
    <rect class="t" x="3.4" y="2.6" width="17.2" height="14" rx="1.6"/>
    <rect class="ls" stroke-width="1.9" x="3.4" y="2.6" width="17.2" height="14" rx="1.6"/>
    <circle class="k" cx="14.6" cy="9.6" r="2.7"/>
    <path class="ls" stroke-width="1.6" stroke-linecap="round" d="M6.8 8.4h3.2M7.8 11h2.2"/>`,
  // the sun, half of it in shade
  light: `
    <g class="s">
      <rect x="11" y="1.4" width="2" height="4.2" rx="1"/>
      <rect x="11" y="1.4" width="2" height="4.2" rx="1" transform="rotate(45 12 12)"/>
      <rect x="11" y="1.4" width="2" height="4.2" rx="1" transform="rotate(90 12 12)"/>
      <rect x="11" y="1.4" width="2" height="4.2" rx="1" transform="rotate(135 12 12)"/>
      <rect x="11" y="1.4" width="2" height="4.2" rx="1" transform="rotate(180 12 12)"/>
      <rect x="11" y="1.4" width="2" height="4.2" rx="1" transform="rotate(225 12 12)"/>
      <rect x="11" y="1.4" width="2" height="4.2" rx="1" transform="rotate(270 12 12)"/>
      <rect x="11" y="1.4" width="2" height="4.2" rx="1" transform="rotate(315 12 12)"/>
    </g>
    <circle class="k" cx="12" cy="12" r="5.2"/>
    <path class="s" d="M12 6.8a5.2 5.2 0 0 1 0 10.4z"/>`,

  // the Sketch (dashed) over the drawing, or under it
  sketchOver: `
    <path class="t" d="M12 11.4 21.4 15.9 12 20.4 2.6 15.9z"/>
    <path class="ls" stroke-width="1.6" stroke-dasharray="2.2 1.6" stroke-linejoin="round" d="M12 3.6 21.4 8.1 12 12.6 2.6 8.1z"/>`,
  sketchUnder: `
    <path class="ls" stroke-width="1.6" stroke-dasharray="2.2 1.6" stroke-linejoin="round" d="M12 11.4 21.4 15.9 12 20.4 2.6 15.9z"/>
    <path class="t" d="M12 3.6 21.4 8.1 12 12.6 2.6 8.1z"/>`,
};
