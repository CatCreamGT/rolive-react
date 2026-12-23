// Location: core/gamesettings.js
'use strict';

/* Pengaturan per game. Game mendeklarasikan "settings" di manifest.json,
   app menggambar formnya dan menyimpan nilainya, game membacanya lewat RoLive.settings. */

const KEY = /^[a-z][a-zA-Z0-9]{0,29}$/;
const TYPES = ['number', 'boolean', 'select'];

function str(v, max) { return typeof v === 'string' ? v.trim().slice(0, max) : ''; }
function num(v) { const n = typeof v === 'string' && v.trim() === '' ? NaN : Number(v); return Number.isFinite(n) ? n : null; }

function cleanDefs(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const d of list.slice(0, 20)) {
    if (!d || typeof d !== 'object' || !KEY.test(d.id || '') || seen.has(d.id)) continue;
    const type = TYPES.includes(d.type) ? d.type : 'number';
    const def = { id: d.id, label: str(d.label, 60) || d.id, hint: str(d.hint, 120), type, default: null };
    if (type === 'number') {
      def.min = num(d.min) === null ? 0 : num(d.min);
      def.max = num(d.max) === null ? 1e12 : num(d.max);
      if (def.max < def.min) def.max = def.min;
      def.step = num(d.step) > 0 ? num(d.step) : 1;
      const dv = num(d.default);
      def.default = Math.min(def.max, Math.max(def.min, dv === null ? def.min : dv));
    } else if (type === 'boolean') {
      def.default = d.default === true;
    } else {
      def.options = (Array.isArray(d.options) ? d.options : []).slice(0, 10)
        .map((o) => ({ value: str(o && o.value, 40), label: str(o && o.label, 40) }))
        .filter((o) => o.value);
      if (!def.options.length) continue;
      const dv = str(d.default, 40);
      def.default = def.options.some((o) => o.value === dv) ? dv : def.options[0].value;
    }
    seen.add(d.id);
    out.push(def);
  }
  return out;
}

function coerce(def, v) {
  if (def.type === 'boolean') return typeof v === 'boolean' ? v : def.default;
  if (def.type === 'select') return typeof v === 'string' && def.options.some((o) => o.value === v) ? v : def.default;
  const n = num(v);
  return n === null ? def.default : Math.min(def.max, Math.max(def.min, n));
}

/* Nilai lengkap: setiap pengaturan yang dideklarasikan, terisi bawaan bila belum ada. */
function cleanValues(defs, raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const out = {};
  for (const d of defs || []) out[d.id] = coerce(d, src[d.id]);
  return out;
}

/* Pembacaan dari berkas saat game belum dikenali: hanya tipe sederhana, kunci aman. */
function cleanLoose(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const gid of Object.keys(raw).slice(0, 60)) {
    if (!/^[a-z0-9-]{1,40}$/.test(gid) || !raw[gid] || typeof raw[gid] !== 'object') continue;
    const vals = {};
    for (const k of Object.keys(raw[gid]).slice(0, 20)) {
      const v = raw[gid][k];
      if (!KEY.test(k)) continue;
      if (typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v))) vals[k] = v;
      else if (typeof v === 'string') vals[k] = v.slice(0, 40);
    }
    out[gid] = vals;
  }
  return out;
}

module.exports = { cleanDefs, cleanValues, cleanLoose, KEY };
