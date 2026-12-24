// Location: core/license.js
'use strict';
const fs = require('fs');
const path = require('path');
const { verify } = require('crypto');
const auth = require('./auth.json');
const plans = require('./plans.json');

const REFRESH_MS = 10 * 60 * 1000;
/* Batas pakai tanpa internet sejak status terakhir ditandatangani server. */
const DAY_MS = 24 * 60 * 60 * 1000;
const OFFLINE_MS = 7 * DAY_MS;

function readPublicKey() {
  try { return fs.readFileSync(path.join(__dirname, 'license.pub'), 'utf8'); } catch (e) { return ''; }
}

class License {
  constructor(file, crypto, onChange, publicKey) {
    this.file = file;
    this.publicKey = publicKey || readPublicKey();
    this.crypto = crypto || null;
    this.onChange = onChange || (() => { });
    this.token = '';
    this.access = '';
    this.email = '';
    this.plan = '';
    this.expiresAt = 0;
    this.issuedAt = 0;
    this.queue = Promise.resolve();
    this.timer = null;
  }

  async init() {
    try {
      const raw = fs.readFileSync(this.file, 'utf8');
      this.token = raw.startsWith('enc:')
        ? (this.crypto ? await this.crypto.decrypt(raw.slice(4)) : '')
        : raw.replace(/^plain:/, '');
    } catch (e) { this.token = ''; }
    await this.loadCache();
    this.refresh().catch(() => { });
    this.timer = setInterval(() => this.refresh().catch(() => { }), REFRESH_MS);
    this.timer.unref();
  }

  stop() { clearInterval(this.timer); }

  active() {
    const now = Date.now();
    /* Toleransi 1 hari untuk jam komputer yang kurang pas; lebih mundur dari itu dianggap dimundurkan. */
    return this.expiresAt > now && now > this.issuedAt - DAY_MS && now - this.issuedAt < OFFLINE_MS;
  }

  /* Hanya status bertanda tangan server yang dipakai, jadi berkasnya tidak bisa dipalsukan. */
  apply(signed) {
    const data = Buffer.from(String(signed && signed.data || ''), 'base64');
    const sig = Buffer.from(String(signed && signed.sig || ''), 'base64');
    if (!this.publicKey || !verify(null, data, this.publicKey, sig)) throw new Error('Tanda tangan lisensi tidak valid');
    const c = JSON.parse(data.toString('utf8'));
    this.email = String(c.email || '');
    this.plan = String(c.plan || '');
    this.expiresAt = Number(c.expiresAt) || 0;
    this.issuedAt = Number(c.issuedAt) || 0;
  }

  async loadCache() {
    if (!this.token) return;
    try { this.apply(JSON.parse(await fs.promises.readFile(this.file + '.cache', 'utf8'))); }
    catch (e) { /* belum ada atau tidak sah */ }
  }

  reset() {
    this.access = this.email = this.plan = '';
    this.expiresAt = this.issuedAt = 0;
    fs.rmSync(this.file + '.cache', { force: true });
  }

  allows(gameId) { return plans.freeGames.includes(gameId) || this.active(); }

  view() {
    return { signedIn: !!this.token, email: this.email, active: this.active(), plan: this.plan, expiresAt: this.expiresAt };
  }

  run(task) {
    const next = this.queue.then(task);
    this.queue = next.catch(() => { });
    return next;
  }

  async call(url, options) {
    const res = await fetch(auth.url + url, {
      ...options,
      headers: {
        apikey: auth.anonKey,
        'Content-Type': 'application/json',
        ...(this.access ? { Authorization: 'Bearer ' + this.access } : {}),
      },
      signal: AbortSignal.timeout(8000),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const error = new Error((data && (data.message || data.msg || data.error_description)) || 'HTTP ' + res.status);
      error.status = res.status;
      throw error;
    }
    return data;
  }

  async store() {
    let out = 'plain:' + this.token;
    if (this.crypto) {
      try { out = 'enc:' + await this.crypto.encrypt(this.token); } catch (e) { }
    }
    await fs.promises.mkdir(path.dirname(this.file), { recursive: true });
    await fs.promises.writeFile(this.file, out, { mode: 0o600 });
  }

  clear() {
    this.token = '';
    this.reset();
    fs.rmSync(this.file, { force: true });
  }

  async sync() {
    if (!this.token) return;
    this.access = '';
    let session;
    try {
      session = await this.call('/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        body: JSON.stringify({ refresh_token: this.token }),
      });
    } catch (e) {
      if (e.status >= 400 && e.status < 500 && e.status !== 429) this.clear();
      throw e;
    }
    this.token = session.refresh_token;
    this.access = session.access_token;
    this.email = session.user.email;
    await this.store();
    try {
      const signed = await this.call('/functions/v1/license', { method: 'POST', body: '{}' });
      this.apply(signed);
      await fs.promises.writeFile(this.file + '.cache', JSON.stringify(signed), { mode: 0o600 });
    } catch (e) {
      console.warn('[License] gagal membaca langganan:', e.message);
    }
  }

  refresh() {
    return this.run(() => this.sync()).finally(() => this.onChange());
  }

  setSession(token) {
    if (typeof token !== 'string' || !token || token.length > 500) return Promise.reject(new Error('Sesi tidak valid'));
    return this.run(() => { this.reset(); this.token = token; return this.sync(); }).finally(() => this.onChange());
  }

  logout() {
    return this.run(() => this.clear()).finally(() => this.onChange());
  }

  async redeem(code) {
    const clean = String(code || '').trim().toUpperCase();
    if (!/^RL-[A-F0-9]{12}$/.test(clean)) throw new Error('Format kode tidak valid');
    await this.refresh();
    if (!this.access) throw new Error('Sesi habis. Klik Keluar lalu masuk lagi.');
    await this.run(() => this.call('/rest/v1/rpc/redeem_voucher', { method: 'POST', body: JSON.stringify({ p_code: clean }) }));
    await this.refresh();
    return this.view();
  }
}

module.exports = { License };
