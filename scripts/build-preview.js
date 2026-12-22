'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const rd = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const id = process.argv[2];
const out = process.argv[3];
if (!id || !out) { console.error('pakai: node scripts/build-preview.js <id-game> <file-keluaran>'); process.exit(1); }

const META = {
  'gerbang-kota': ['Gerbang Kota Live', 'Game 3D interaktif untuk live TikTok. Kamera pertama dari belakang pelanggan menghadap penjaga gerbang di kota berjendela. Penonton menulis alasan, penjaga memutuskan masuk, ditendang, atau dipenjara polisi. Ada simulasi chat dan gift, stempel, meteor, watermark RoLive.'],
  'penjual-pentol': ['Penjual Pentol Live', 'Game 3D interaktif untuk live TikTok. Penonton antre di gerobak pentol Pak Udin dan menulis alasan: mau beli, hutang, minta traktir, bayar hutang. Ada buku hutang, stempel TERJUAL, HUTANG, LUNAS, GRATIS, DITOLAK, tombol simulasi chat dan gift, watermark RoLive.'],
};
const [title, desc] = META[id] || [id, id];
const dir = 'games/' + id + '/';
const html = rd(dir + 'index.html');
const body = html.slice(html.indexOf('<div id="app">'), html.indexOf('<script src="/sdk/vendor'));
const logo = 'data:image/png;base64,' + fs.readFileSync(path.join(root, 'sdk/rolive-logo-small.png')).toString('base64');
const manifest = rd(dir + 'manifest.json');
const safe = (s) => s.replace(/<\/script/gi, '<\\/script');

const page = `<title>${title}</title>
<meta name="claude:search" content="${desc}">
<meta name="claude:viewport-fit-sides" content="cover">
<style>
${rd('sdk/rolive-sdk.css')}
${rd(dir + 'game.css')}
</style>
${body}
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
<script>window.__ROLIVE_LOGO__=${JSON.stringify(logo)};window.__ROLIVE_MANIFEST__=${manifest};</script>
<script>${safe(rd('sdk/city.js'))}</script>
<script>${safe(rd('sdk/rolive-sdk.js'))}</script>
<script>${safe(rd(dir + 'game.js'))}</script>
`;
fs.writeFileSync(out, page);
console.log('ok', id, Math.round(page.length / 1024) + ' KB');
