'use strict';
const dns = require('dns');
const net = require('net');
const { promisify } = require('util');

const lookup = promisify(dns.lookup);

const GROQ = 'https://api.groq.com/openai/v1/chat/completions';
const MAX_PENDING = 6;
const CONCURRENCY = 2;
const TIMEOUT_MS = 9000;
const MAX_RETRY = 2;
const MAX_WAIT_MS = 3000;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class AI {
  constructor(settings) {
    this.settings = settings;
    this.active = 0;
    this.waiting = [];
    this.blockedUntil = 0;
  }

  get provider() { return this.settings.get().ai.provider; }

  async validateEndpoint(parsed) {
    const host = parsed.hostname.toLowerCase();
    const explicitLoopback = host === 'localhost'
      || host === '127.0.0.1'
      || host === '::1';

    if (explicitLoopback) {
      if (!/^custom$/.test(this.provider)) throw new Error('Endpoint loopback hanya boleh untuk provider kustom');
      return;
    }

    if (parsed.protocol !== 'https:' && this.provider === 'custom') {
      throw new Error('Endpoint kustom remote harus memakai HTTPS');
    }

    let addresses;
    try {
      const result = await lookup(host, { all: true, verbatim: true });
      addresses = result.map((v) => v.address);
    } catch (e) {
      throw new Error('Host endpoint AI tidak dapat ditemukan');
    }
    if (!addresses.length) throw new Error('Host endpoint AI tidak memiliki alamat');
    if (addresses.some((ip) => this.isPrivateIp(ip))) {
      throw new Error('Endpoint AI tidak boleh mengarah ke jaringan privat');
    }
  }

  isPrivateIp(ip) {
    const kind = net.isIP(ip);
    if (kind === 4) {
      const p = ip.split('.').map(Number);
      return p[0] === 10
        || p[0] === 127
        || p[0] === 0
        || (p[0] === 169 && p[1] === 254)
        || (p[0] === 172 && p[1] >= 16 && p[1] <= 31)
        || (p[0] === 192 && p[1] === 168)
        || (p[0] === 100 && p[1] >= 64 && p[1] <= 127)
        || (p[0] === 198 && p[1] === 18)
        || (p[0] === 198 && p[1] === 19);
    }
    if (kind === 6) {
      const normalized = ip.toLowerCase();
      return normalized === '::1'
        || normalized === '::'
        || normalized.startsWith('fc')
        || normalized.startsWith('fd')
        || normalized.startsWith('fe8')
        || normalized.startsWith('fe9')
        || normalized.startsWith('fea')
        || normalized.startsWith('feb')
        || normalized.startsWith('::ffff:127.')
        || normalized.startsWith('::ffff:10.')
        || normalized.startsWith('::ffff:192.168.')
        || normalized.startsWith('::ffff:169.254.');
    }
    return true;
  }

  complete(system, user) {
    if (this.provider === 'lokal') return Promise.resolve(null);
    const left = this.blockedUntil - Date.now();
    if (left > 0) return Promise.reject(new Error('AI kena batas, coba lagi ' + Math.ceil(left / 1000) + ' dtk'));
    if (this.waiting.length >= MAX_PENDING) return Promise.reject(new Error('AI sibuk'));
    return new Promise((resolve, reject) => {
      this.waiting.push({ system, user, resolve, reject });
      this.pump();
    });
  }

  pump() {
    while (this.active < CONCURRENCY && this.waiting.length) {
      const job = this.waiting.shift();
      this.active++;
      this.call(job.system, job.user)
        .then(job.resolve, job.reject)
        .finally(() => { this.active--; this.pump(); });
    }
  }

  async call(system, user) {
    for (let attempt = 0; ; attempt++) {
      const r = await this.once(system, user);
      if (r.ok) return r.text;
      if (r.status === 429) {
        const wait = r.retryAfter ? r.retryAfter * 1000 : 1500 * (attempt + 1);
        if (attempt < MAX_RETRY && wait <= MAX_WAIT_MS) {
          await sleep(wait);
          continue;
        }
        this.blockedUntil = Date.now() + Math.min(Math.max(wait, 5000), 60000);
        throw new Error('Kena batas rate (429): ' + r.detail);
      }
      if (r.status === 401 || r.status === 403) {
        throw new Error('API key ditolak (' + r.status + '): ' + r.detail);
      }
      throw new Error('HTTP ' + r.status + ': ' + r.detail);
    }
  }

  async once(system, user) {
    const ai = this.settings.get().ai;
    const url = ai.provider === 'groq' ? GROQ : ai.endpoint;
    let parsed;
    try { parsed = new URL(url); } catch (e) { throw new Error('Endpoint AI tidak valid'); }
    if (!/^https?:$/.test(parsed.protocol) || parsed.username || parsed.password) {
      throw new Error('Endpoint AI tidak aman');
    }
    if (parsed.protocol === 'http:' && ai.provider !== 'custom') {
      throw new Error('Endpoint AI remote harus memakai HTTPS');
    }
    await this.validateEndpoint(parsed);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const headers = { 'Content-Type': 'application/json' };
      if (ai.apiKey) headers.Authorization = 'Bearer ' + ai.apiKey;
      const res = await fetch(url, {
        method: 'POST',
        headers,
        signal: ctrl.signal,
        redirect: 'manual',
        body: JSON.stringify(Object.assign({
          model: ai.model,
          temperature: 0.8,
          max_tokens: /gpt-oss|reasoning/i.test(ai.model) ? 700 : 160,
        }, /gpt-oss/i.test(ai.model) ? { reasoning_effort: 'low' } : {}, {
          messages: [
            { role: 'system', content: String(system).slice(0, 2000) },
            { role: 'user', content: String(user).slice(0, 600) },
          ],
        })),
      });
      if (res.status >= 300 && res.status < 400) {
        throw new Error('Endpoint AI tidak boleh memakai redirect');
      }
      if (!res.ok) {
        let detail = '';
        try {
          const b = await res.json();
          detail = (b && b.error && b.error.message) || '';
        } catch (e) { detail = ''; }
        return {
          ok: false,
          status: res.status,
          retryAfter: parseFloat(res.headers.get('retry-after')) || 0,
          detail: String(detail).slice(0, 300),
        };
      }
      const data = await res.json();
      const text = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
      if (!text) throw new Error('Jawaban kosong');
      return { ok: true, text: String(text).trim().slice(0, 600) };
    } catch (e) {
      throw new Error(e.name === 'AbortError' ? 'AI terlalu lama menjawab' : e.message);
    } finally {
      clearTimeout(timer);
    }
  }
}

module.exports = { AI };