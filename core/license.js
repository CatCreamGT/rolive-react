// Location: core/license.js
'use strict';
const fs = require('fs');
const path = require('path');
const auth = require('./auth.json');
const plans = require('./plans.json');

const REFRESH_MS = 10 * 60 * 1000;

class License {
  constructor(file, crypto, onChange) {
    this.file = file;
    this.crypto = crypto || null;
    this.onChange = onChange || (() => { });
    this.token = '';
    this.access = '';
    this.email = '';
    this.plan = '';
    this.expiresAt = 0;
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
    this.refresh().catch(() => { });
    this.timer = setInterval(() => this.refresh().catch(() => { }), REFRESH_MS);
    this.timer.unref();
  }

  stop() { clearInterval(this.timer); }

  active() { return this.expiresAt > Date.now(); }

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
    this.token = this.access = this.email = this.plan = '';
    this.expiresAt = 0;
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
    let rows;
    try {
      rows = await this.call('/rest/v1/subscriptions?select=plan,expires_at', { method: 'GET' });
    } catch (e) {
      console.warn('[License] gagal membaca langganan:', e.message);
      return;
    }
    this.plan = rows[0] ? rows[0].plan : '';
    this.expiresAt = rows[0] ? Date.parse(rows[0].expires_at) : 0;
  }

  refresh() {
    return this.run(() => this.sync()).finally(() => this.onChange());
  }

  setSession(token) {
    if (typeof token !== 'string' || !token || token.length > 500) return Promise.reject(new Error('Sesi tidak valid'));
    return this.run(() => { this.token = token; return this.sync(); }).finally(() => this.onChange());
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
