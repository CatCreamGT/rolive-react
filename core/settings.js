// Location: core/settings.js
'use strict';
const fs = require('fs');
const path = require('path');

const ID = /^[a-z0-9-]{1,40}$/;
const { PRESETS, LANGS } = require('./voices');
const { cleanValues, cleanLoose } = require('./gamesettings');
const PROVIDERS = ['lokal', 'groq', 'custom'];

const DEFAULTS = {
  tiktok: { username: '', signApiKey: '', streamer: null, gifts: [] },
  ai: { provider: 'lokal', model: 'llama-3.1-8b-instant', endpoint: 'http://localhost:11434/v1/chat/completions', apiKey: '' },
  voice: { lang: 'id', roles: {}, fallback: true },
  mapping: {},
  gameSettings: {},
};

function str(v, max) {
  return typeof v === 'string' ? v.trim().slice(0, max) : undefined;
}

const isPlain = (s) => typeof s === 'string' && s.startsWith('plain:') && s.length > 6;

class Settings {
  constructor(file, crypto) {
    this.file = file;
    this.crypto = crypto || null;
    this.data = JSON.parse(JSON.stringify(DEFAULTS));
    this.queue = Promise.resolve();
    this.locked = {};
  }

  async seal(s) {
    if (!s) return '';
    if (this.crypto) {
      try { return 'enc:' + await this.crypto.encrypt(s); } catch (e) { return 'plain:' + s; }
    }
    return 'plain:' + s;
  }

  async open(s) {
    if (typeof s !== 'string' || !s) return '';
    if (s.startsWith('enc:')) {
      if (!this.crypto) return null;
      try { return await this.crypto.decrypt(s.slice(4)); } catch (e) { return null; }
    }
    if (s.startsWith('plain:')) return s.slice(6);
    return '';
  }

  async init() {
    let raw;
    try { raw = JSON.parse(fs.readFileSync(this.file, 'utf8')); } catch (e) { return; }
    if (!raw || typeof raw !== 'object') return;
    const d = this.data;
    let upgrade = false;
    if (raw.tiktok) {
      d.tiktok.username = str(raw.tiktok.username, 24) || '';
      d.tiktok.streamer = this.cleanStreamer(raw.tiktok.streamer);
      d.tiktok.gifts = this.cleanGifts(raw.tiktok.gifts);
      const k = await this.open(raw.tiktok.signApiKey);
      if (k === null) this.locked.tiktok = raw.tiktok.signApiKey; else d.tiktok.signApiKey = k;
      if (isPlain(raw.tiktok.signApiKey)) upgrade = true;
    }
    if (raw.ai) {
      if (PROVIDERS.includes(raw.ai.provider)) d.ai.provider = raw.ai.provider;
      d.ai.model = str(raw.ai.model, 80) || d.ai.model;
      d.ai.endpoint = str(raw.ai.endpoint, 300) || d.ai.endpoint;
      const k = await this.open(raw.ai.apiKey);
      if (k === null) this.locked.ai = raw.ai.apiKey; else d.ai.apiKey = k;
      if (isPlain(raw.ai.apiKey)) upgrade = true;
    }
    if (raw.mapping) d.mapping = this.cleanMapping(raw.mapping);
    if (raw.gameSettings) d.gameSettings = cleanLoose(raw.gameSettings);
    if (raw.voice) d.voice = this.cleanVoice(raw.voice, false);
    if (upgrade && this.crypto) this.save();
  }

  cleanMapping(m) {
    const out = {};
    if (!m || typeof m !== 'object') return out;
    for (const gid of Object.keys(m)) {
      if (!ID.test(gid) || typeof m[gid] !== 'object' || !m[gid]) continue;
      out[gid] = {};
      for (const aid of Object.keys(m[gid])) {
        const a = m[gid][aid];
        if (!ID.test(aid) || !a || typeof a !== 'object') continue;
        out[gid][aid] = {
          gift: str(a.gift, 40) || '',
          minDiamonds: Math.max(0, Math.min(1e6, parseInt(a.minDiamonds, 10) || 0)),
          enabled: a.enabled !== false,
        };
      }
    }
    return out;
  }

  cleanVoice(v, strict) {
    const out = { lang: 'id', roles: {}, fallback: true };
    if (!v || typeof v !== 'object') return out;
    if (v.lang !== undefined) {
      if (LANGS.includes(v.lang)) out.lang = v.lang;
      else if (strict) throw new Error('Bahasa tidak dikenal');
    }
    if (v.fallback === false) out.fallback = false;
    const roles = v.roles && typeof v.roles === 'object' ? v.roles : {};
    for (const role of Object.keys(roles)) {
      if (!ID.test(role)) { if (strict) throw new Error('Nama karakter tidak valid'); continue; }
      const preset = roles[role];
      if (preset === '' || preset === null) continue; // kosong = kembali ke suara bawaan karakter
      if (typeof preset !== 'string' || !PRESETS[preset]) { if (strict) throw new Error('Suara tidak dikenal: ' + String(preset).slice(0, 30)); continue; }
      out.roles[role] = preset;
    }
    return out;
  }

  cleanStreamer(s) {
    if (!s || typeof s !== 'object') return null;
    const uniqueId = str(s.uniqueId, 24) || '';
    if (!uniqueId) return null;
    return {
      uniqueId,
      nickname: str(s.nickname, 40) || uniqueId,
      avatar: typeof s.avatar === 'string' && /^https:\/\//i.test(s.avatar) ? s.avatar.slice(0, 500) : '',
    };
  }

  cleanGifts(gifts) {
    if (!Array.isArray(gifts)) return [];
    const out = [];
    const seen = new Set();
    for (const gift of gifts.slice(-200)) {
      if (!gift || typeof gift !== 'object') continue;
      const id = str(gift.id, 40) || str(gift.name, 40) || '';
      const name = str(gift.name, 40) || '';
      if (!id || !name || seen.has(id)) continue;
      seen.add(id);
      out.push({
        id,
        name,
        image: typeof gift.image === 'string' && /^https:\/\/[^\s]+$/i.test(gift.image) ? gift.image.slice(0, 500) : '',
        diamonds: Math.max(0, Math.min(1e8, parseInt(gift.diamonds, 10) || 0)),
      });
    }
    return out;
  }

  cacheGift(gift) {
    if (!gift || typeof gift !== 'object') return this.queue;
    const clean = this.cleanGifts([gift])[0];
    if (!clean) return this.queue;
    const gifts = this.data.tiktok.gifts.filter((item) => item.id !== clean.id && item.name.toLowerCase() !== clean.name.toLowerCase());
    gifts.push(clean);
    this.data.tiktok.gifts = this.cleanGifts(gifts);
    return this.save();
  }

  async write(snap) {
    const tk = snap.locked.tiktok && !snap.tiktok.signApiKey ? snap.locked.tiktok : await this.seal(snap.tiktok.signApiKey);
    const ak = snap.locked.ai && !snap.ai.apiKey ? snap.locked.ai : await this.seal(snap.ai.apiKey);
    const out = {
      tiktok: { username: snap.tiktok.username, signApiKey: tk, streamer: snap.tiktok.streamer, gifts: snap.tiktok.gifts },
      ai: { provider: snap.ai.provider, model: snap.ai.model, endpoint: snap.ai.endpoint, apiKey: ak },
      voice: snap.voice,
      mapping: snap.mapping,
      gameSettings: snap.gameSettings,
    };
    await fs.promises.mkdir(path.dirname(this.file), { recursive: true });
    const tmp = this.file + '.tmp';
    await fs.promises.writeFile(tmp, JSON.stringify(out, null, 2), { mode: 0o600 });
    await fs.promises.rename(tmp, this.file);
  }

  /* Penyimpanan diantrekan agar urutan tulis terjaga. Mengembalikan Promise yang selesai saat berkas tertulis. */
  save() {
    const d = this.data;
    const snap = {
      tiktok: { username: d.tiktok.username, signApiKey: d.tiktok.signApiKey, streamer: d.tiktok.streamer, gifts: d.tiktok.gifts },
      ai: { provider: d.ai.provider, model: d.ai.model, endpoint: d.ai.endpoint, apiKey: d.ai.apiKey },
      voice: { lang: d.voice.lang, roles: Object.assign({}, d.voice.roles), fallback: d.voice.fallback },
      mapping: JSON.parse(JSON.stringify(d.mapping)),
      gameSettings: JSON.parse(JSON.stringify(d.gameSettings)),
      locked: Object.assign({}, this.locked),
    };
    this.queue = this.queue
      .then(() => this.write(snap))
      .catch((e) => { console.warn('[Settings] gagal menyimpan:', e && e.message); });
    return this.queue;
  }

  flush() { return this.queue; }

  cacheStreamer(profile) {
    this.data.tiktok.streamer = this.cleanStreamer(profile);
    return this.save();
  }

  get() { return this.data; }

  publicView() {
    const d = this.data;
    return {
      tiktok: { username: d.tiktok.username, hasSignApiKey: !!d.tiktok.signApiKey || !!this.locked.tiktok, streamer: d.tiktok.streamer, gifts: d.tiktok.gifts },
      ai: { provider: d.ai.provider, model: d.ai.model, endpoint: d.ai.endpoint, hasApiKey: !!d.ai.apiKey || !!this.locked.ai },
      voice: { lang: d.voice.lang, roles: Object.assign({}, d.voice.roles), fallback: d.voice.fallback },
      mapping: d.mapping,
      gameSettings: JSON.parse(JSON.stringify(d.gameSettings)),
    };
  }

  update(patch, defsOf) {
    if (!patch || typeof patch !== 'object') throw new Error('Data tidak valid');
    const d = this.data;
    if (patch.tiktok && typeof patch.tiktok === 'object') {
      const u = str(patch.tiktok.username, 24);
      if (u !== undefined) {
        const name = u.replace(/^@/, '');
        if (name && !/^[A-Za-z0-9_.]{2,24}$/.test(name)) throw new Error('Username TikTok tidak valid');
        d.tiktok.username = name;
      }
      const k = str(patch.tiktok.signApiKey, 200);
      if (k) { d.tiktok.signApiKey = k; delete this.locked.tiktok; }
      if (patch.tiktok.clearSignApiKey === true) { d.tiktok.signApiKey = ''; delete this.locked.tiktok; }
    }
    if (patch.ai && typeof patch.ai === 'object') {
      if (patch.ai.provider !== undefined) {
        if (!PROVIDERS.includes(patch.ai.provider)) throw new Error('Penyedia AI tidak dikenal');
        d.ai.provider = patch.ai.provider;
        if (patch.ai.provider === 'lokal') {
          d.ai.apiKey = '';
          d.ai.endpoint = '';
          d.ai.model = '';
        } else if (patch.ai.provider === 'groq') {
          d.ai.endpoint = '';
        } else if (patch.ai.provider === 'custom') {
          if (!d.ai.endpoint) d.ai.endpoint = 'http://localhost:11434/v1/chat/completions';
        }
      }
      const model = str(patch.ai.model, 80);
      if (model) d.ai.model = model;
      const ep = str(patch.ai.endpoint, 300);
      if (ep) {
        let u;
        try { u = new URL(ep); } catch (e) { throw new Error('Endpoint AI tidak valid'); }
        if (!/^https?:$/i.test(u.protocol)) throw new Error('Endpoint harus diawali http:// atau https://');
        if (u.username || u.password) throw new Error('Endpoint AI tidak boleh memuat kredensial');
        if (!u.hostname) throw new Error('Endpoint AI tidak memiliki host');
        d.ai.endpoint = ep;
      }
      const key = str(patch.ai.apiKey, 300);
      if (key) { d.ai.apiKey = key; delete this.locked.ai; }
      if (patch.ai.clearApiKey === true) { d.ai.apiKey = ''; delete this.locked.ai; }
    }
    if (patch.voice && typeof patch.voice === 'object') {
      const roles = Object.assign({}, d.voice.roles, patch.voice.roles && typeof patch.voice.roles === 'object' ? patch.voice.roles : {});
      const fallback = patch.voice.fallback === undefined ? d.voice.fallback : patch.voice.fallback !== false;
      const lang = patch.voice.lang === undefined ? d.voice.lang : patch.voice.lang;
      d.voice = this.cleanVoice({ lang, roles, fallback }, true);
    }
    if (patch.mapping !== undefined) d.mapping = this.cleanMapping(patch.mapping);
    if (patch.gameSettings && typeof patch.gameSettings === 'object' && typeof defsOf === 'function') {
      for (const gid of Object.keys(patch.gameSettings).slice(0, 60)) {
        const defs = defsOf(gid);
        if (!defs || !defs.length) continue;
        d.gameSettings[gid] = cleanValues(defs, Object.assign({}, d.gameSettings[gid], patch.gameSettings[gid]));
      }
    }
    this.save();
    return this.publicView();
  }
}

module.exports = { Settings, DEFAULTS };