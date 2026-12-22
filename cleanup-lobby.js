// Location: cleanup-lobby.js (taruh di root project, jalankan sekali lalu hapus)
'use strict';
const fs = require('fs');

function edit(file, from, to) {
  const text = fs.readFileSync(file, 'utf8');
  if (!from.test(text)) throw new Error('Pattern not found in ' + file);
  fs.writeFileSync(file, text.replace(from, to));
}

if (!fs.existsSync('lobby/css')) throw new Error('Run this from the project root (lobby/css not found)');
fs.mkdirSync('ui/src/styles', { recursive: true });
for (const f of fs.readdirSync('lobby/css')) fs.copyFileSync('lobby/css/' + f, 'ui/src/styles/' + f);
edit('ui/src/main.tsx', /\.\.\/\.\.\/lobby\/css\//g, './styles/');
edit('core/server.js', /^.*p\.startsWith\('\/lobby\/'\).*\r?\n/m, '');
edit('package.json', /^\s*"lobby\/\*\*",\r?\n/m, '');
edit('test/core.test.js', /\/lobby\//g, '/app/');
edit('README.md', /\/lobby\//g, '/app/');
fs.rmSync('lobby', { recursive: true, force: true });
console.log('Done: lobby/ removed, CSS moved to ui/src/styles/');