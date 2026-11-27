// Copies the icons we use from Lucide (lucide.dev, ISC licence) into
// extension/src/interface/icons.js, so the extension needs nothing else.
//   node tools/make-icons.js      (after npm install)

const fs = require('fs');
const path = require('path');

// our name -> Lucide's name
const ICONS = {
  pen: 'brush', ers: 'eraser', lin: 'slash', reb: 'square', ellb: 'circle', filled: 'shapes',
  fil: 'paint-bucket', dropper: 'pipette', undo: 'undo-2', redo: 'redo-2',
  check: 'check', close: 'x', left: 'chevron-left', right: 'chevron-right',
  translate: 'languages', grid: 'grid-3x3', picture: 'image', classic: 'app-window',
  settings: 'settings', debug: 'bug', changes: 'scroll-text', about: 'info',
  copy: 'copy', save: 'download', trash: 'trash-2',
  look: 'palette', layout: 'layout-panel-left', gartic: 'gamepad-2', language: 'globe',
  sun: 'sun', moon: 'moon',
};

const dir = path.join(__dirname, '..', 'node_modules', 'lucide-static', 'icons');
const out = {};
for (const [ours, theirs] of Object.entries(ICONS)) {
  const svg = fs.readFileSync(path.join(dir, theirs + '.svg'), 'utf8');
  out[ours] = [...svg.matchAll(/<(path|circle|rect|line|polyline|polygon|ellipse)\s([^>]*?)\/>/g)].map(([, tag, attrs]) => {
    const a = {};
    for (const [, k, v] of attrs.matchAll(/([\w-]+)="([^"]*)"/g)) a[k] = v;
    return [tag, a];
  });
}

const lines = Object.entries(out).map(([k, parts]) => '  ' + (/^\w+$/.test(k) ? k : JSON.stringify(k)) + ': ' + JSON.stringify(parts) + ',');
fs.writeFileSync(path.join(__dirname, '..', 'extension', 'src', 'interface', 'icons.js'),
  '// The icons, from Lucide (https://lucide.dev, ISC licence).\n' +
  '// Made by tools/make-icons.js: to add one, put it in that list and run it again.\n\n' +
  'window.PsOnGartic.icons = {\n' + lines.join('\n') + '\n};\n');
console.log(Object.keys(out).length + ' icons written');
