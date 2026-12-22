'use strict';
// Location: core/tts.js
const { MsEdgeTTS, OUTPUT_FORMAT } = require('msedge-tts');
const { speakable } = require('../sdk/speech');
const { PRESETS } = require('./voices');

const VOICES = new Set(['id-ID-ArdiNeural', 'id-ID-GadisNeural', 'en-US-GuyNeural', 'en-US-JennyNeural']);
const FORMAT = OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3;
const DEFAULTS = { maxText: 220, maxCache: 60, maxActive: 1, queueMs: 6000, timeoutMs: 6500, retries: 0, backoffMs: 300, minGapMs: 1500 };
const pct = (v) => (typeof v === 'string' && /^[+-]\d{1,2}%$/.test(v) ? v : '+0%');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const xmlText = (v) => String(v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
class TTS {
    constructor(opts) {
        this.cfg = Object.assign({}, DEFAULTS, opts || {});
        this.cache = new Map();
        this.inflight = new Map();
        this.active = 0;
        this.waiters = [];
        this.failures = 0;
        this.cooldownUntil = 0;
        this.lastStart = 0;
    }

    acquire() {
        if (this.active < this.cfg.maxActive) {
            this.active++;
            return Promise.resolve();
        }
        return new Promise((resolve, reject) => {
            const w = { resolve };
            w.timer = setTimeout(() => {
                this.waiters = this.waiters.filter((x) => x !== w);
                const e = new Error('TTS sibuk (antrean penuh)');
                e.busy = true;
                reject(e);
            }, this.cfg.queueMs);
            this.waiters.push(w);
        });
    }

    release() {
        const w = this.waiters.shift();
        if (w) {
            clearTimeout(w.timer);
            w.resolve();
        } else {
            this.active--;
        }
    }

    synthPreset(text, presetId) {
        const p = PRESETS[presetId];
        if (!p) return Promise.reject(new Error('Suara tidak dikenal'));
        return this.synth(text, p.voice, p.rate, p.pitch);
    }

    async synth(text, voice, rate, pitch) {
        const t = speakable(text, String(voice).slice(0, 3) === 'en-' ? 'en' : 'id').slice(0, this.cfg.maxText);
        if (!t) throw new Error('Teks kosong');
        if (!VOICES.has(voice)) throw new Error('Suara tidak dikenal');
        const r = pct(rate), p = pct(pitch);
        const key = [voice, r, p, t].join('|');

        if (this.cache.has(key)) {
            const hit = this.cache.get(key);
            this.cache.delete(key);
            this.cache.set(key, hit);
            return hit;
        }
        if (Date.now() < this.cooldownUntil) throw new Error('Edge TTS sedang istirahat sementara');
        if (this.inflight.has(key)) return this.inflight.get(key);

        const job = this.fetchWithRetry(t, voice, r, p)
            .then((buf) => {
                this.failures = 0;
                this.cooldownUntil = 0;
                this.cache.set(key, buf);
                while (this.cache.size > this.cfg.maxCache) this.cache.delete(this.cache.keys().next().value);
                return buf;
            })
            .finally(() => this.inflight.delete(key));
        this.inflight.set(key, job);
        return job;
    }

    async attempt(text, voice, rate, pitch) {
        await this.acquire();
        try {
            const wait = this.lastStart + this.cfg.minGapMs - Date.now();
            if (wait > 0) await sleep(wait);
            this.lastStart = Date.now();
            const buf = await this.run(text, voice, rate, pitch);
            if (!buf.length) throw new Error('Audio kosong');
            return buf;
        } finally {
            this.release();
        }
    }

    async fetchWithRetry(text, voice, rate, pitch) {
        const max = this.cfg.retries + 1;
        let lastErr;
        for (let i = 0; i < max; i++) {
            try {
                return await this.attempt(text, voice, rate, pitch);
            } catch (e) {
                lastErr = e;
                if (!e.busy) {
                    this.failures++;
                    if (this.failures >= 3) this.cooldownUntil = Date.now() + 15000;
                }
                console.warn('[TTS] gagal (' + (i + 1) + '/' + max + '):', e && e.message, '| teks:', JSON.stringify(text.slice(0, 90)), '| ' + voice + ' ' + rate + '/' + pitch + ' | aktif:', this.active);
                if (i < max - 1) await sleep(this.cfg.backoffMs * (i + 1) + Math.random() * 200);
            }
        }
        throw lastErr;
    }

    async run(text, voice, rate, pitch) {
        const tts = new MsEdgeTTS({
            connectionTimeoutMs: 5000,
            synthesisTimeoutMs: 8000,
        });
        const t0 = Date.now();
        let stage = 'connect';
        let timer;
        const safeText = xmlText(text);
        const work = (async () => {
            await tts.setMetadata(voice, FORMAT);
            stage = 'synth (connect ' + (Date.now() - t0) + 'ms)';
            const { audioStream } = tts.toStream(safeText, { rate, pitch });
            return await new Promise((resolve, reject) => {
                const parts = [];
                let ended = false;
                audioStream.on('data', (c) => parts.push(c));
                audioStream.on('end', () => { ended = true; resolve(Buffer.concat(parts)); });
                audioStream.on('close', () => { if (!ended) reject(new Error('Koneksi Edge TTS terputus')); });
                audioStream.on('error', reject);
            });
        })();
        work.catch(() => { });
        const limit = new Promise((_, reject) => {
            timer = setTimeout(() => reject(new Error('Edge TTS timeout di tahap ' + stage)), this.cfg.timeoutMs);
        });
        try {
            return await Promise.race([work, limit]);
        } finally {
            clearTimeout(timer);
            try { tts.close(); } catch (e) { /* sudah tertutup */ }
        }
    }
}

module.exports = { TTS, VOICES };