'use strict';
// Jalankan sekali: node scripts/make-license-keys.js
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const file = path.join(__dirname, '..', 'core', 'license.pub');
if (fs.existsSync(file) && !process.argv.includes('--force')) {
  console.error('core/license.pub sudah ada. Membuat kunci baru mematikan kunci lama (pakai --force).');
  process.exit(1);
}
const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
fs.writeFileSync(file, publicKey.export({ type: 'spki', format: 'pem' }));
console.log('Kunci publik disimpan di core/license.pub (boleh di-commit).');
console.log('\nKunci RAHASIA, simpan di Supabase saja, jangan di-commit:\n');
console.log(privateKey.export({ type: 'pkcs8', format: 'der' }).toString('base64'));
