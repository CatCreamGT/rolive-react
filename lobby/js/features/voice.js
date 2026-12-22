import { $, el } from '../core/dom.js';
import { api } from '../core/api.js';
import { state } from '../core/state.js';
import { tr, getLanguage } from '../i18n/index.js';
import { toast } from '../ui/toast.js';

let audioCtx = null;
let playing = null;

function selLang() {
  return getLanguage();
}

function roleList() {
  const cat = state.voiceCatalog || { roles: [], presets: [] };
  const lang = selLang();
  const roles = cat.roles.map((r) => ({ id: r.id, label: lang === 'en' && r.labelEn ? r.labelEn : r.label }));
  const seen = new Set(roles.map((r) => r.id));
  (state.games || []).forEach((g) => {
    const list = g.capabilities && g.capabilities.voicePresets;
    (list || []).forEach((id) => { if (!seen.has(id)) { seen.add(id); roles.push({ id, label: id }); } });
  });
  return roles;
}

function currentFor(role, lang) {
  const cat = state.voiceCatalog || { roles: [], presets: [] };
  const saved = state.settings && state.settings.voice && state.settings.voice.roles;
  const def = cat.roles.find((r) => r.id === role);
  const p = saved && saved[role] && cat.presets.find((x) => x.id === saved[role]);
  if (p && p.lang === lang) return p.id;
  return (def && def.defs && def.defs[lang]) || (lang === 'en' ? 'guy' : 'ardi');
}

async function preview(preset, text, button) {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) throw new Error(tr('noAudio'));
  if (!audioCtx) audioCtx = new AC();
  if (audioCtx.state === 'suspended') await audioCtx.resume();
  if (button) button.disabled = true;
  try {
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, preset }),
    });
    if (!res.ok) {
      let msg = tr('voiceFailed');
      try { msg = (await res.json()).error || msg; } catch (e) { /* bukan JSON */ }
      throw new Error(msg);
    }
    const buf = await audioCtx.decodeAudioData(await res.arrayBuffer());
    if (playing) { try { playing.stop(); } catch (e) { /* sudah berhenti */ } }
    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    src.connect(audioCtx.destination);
    src.onended = () => { if (playing === src) playing = null; };
    playing = src;
    src.start();
  } finally {
    if (button) button.disabled = false;
  }
}

export function fillVoice() {
  const box = $('voiceRoles');
  if (!box || !state.voiceCatalog) return;
  box.textContent = '';
  const lang = selLang();
  const presets = state.voiceCatalog.presets.filter((p) => p.lang === lang);
  roleList().forEach((role) => {
    const label = el('label', null, role.label);
    label.htmlFor = 'voiceRole-' + role.id;
    const select = el('select');
    select.id = 'voiceRole-' + role.id;
    select.dataset.role = role.id;
    presets.forEach((p) => select.appendChild(new Option(p.label, p.id)));
    select.value = currentFor(role.id, lang);
    const test = el('button', 'btn', tr('voiceTest'));
    test.type = 'button';
    test.onclick = () => {
      const sample = lang === 'en'
        ? 'Hello, this is the voice of the ' + role.label.toLowerCase() + '.'
        : 'Halo, ini suara ' + role.label.toLowerCase() + '.';
      preview(select.value, sample, test).catch((error) => toast('error', error.message));
    };
    const row = el('div', 'row');
    row.style.margin = '4px 0 0';
    select.style.flex = '1 1 160px';
    select.style.width = 'auto';
    select.style.marginTop = '0';
    row.append(select, test);
    box.append(label, row);
  });
  const fb = $('voiceFallback');
  if (fb) fb.checked = !(state.settings && state.settings.voice && state.settings.voice.fallback === false);
}

function saveVoice() {
  const roles = {};
  document.querySelectorAll('#voiceRoles select[data-role]').forEach((s) => { roles[s.dataset.role] = s.value; });
  const fallback = $('voiceFallback') ? $('voiceFallback').checked : true;
  api('PUT', '/api/settings', { voice: { lang: selLang(), roles, fallback } }).then((settings) => {
    state.settings = settings;
    fillVoice();
    toast('ok', tr('saved'));
  }).catch((error) => toast('error', error.message));
}

export function syncCoreLanguage() {
  const lang = selLang();
  const current = state.settings && state.settings.voice && state.settings.voice.lang;
  if (current === lang) return Promise.resolve();
  return api('PUT', '/api/settings', { voice: { lang } }).then((settings) => {
    state.settings = settings;
    fillVoice();
  }).catch(() => { /* core belum siap: dicoba lagi saat bahasa diganti atau lobby dibuka */ });
}

export function initVoice() {
  if ($('voiceSave')) $('voiceSave').onclick = saveVoice;
}