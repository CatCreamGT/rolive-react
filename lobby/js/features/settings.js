import { $ } from '../core/dom.js';
import { api } from '../core/api.js';
import { state } from '../core/state.js';
import { tr } from '../i18n/index.js';
import { toast } from '../ui/toast.js';

function syncAiFields() {
  const provider = $('aiProvider') ? $('aiProvider').value : 'lokal';
  const local = provider === 'lokal';
  const custom = provider === 'custom';
  const visibility = { aiModel: !local, aiEndpoint: custom, aiKey: !local };

  Object.keys(visibility).forEach((id) => {
    const input = $(id);
    const label = $(id + 'Label');
    if (input) input.hidden = !visibility[id];
    if (label) label.hidden = !visibility[id];
  });

  const model = $('aiModel');
  if (provider === 'groq' && model && !model.value) model.value = 'llama-3.1-8b-instant';
}

function fillHandle() {
  const handle = $('handle');
  const saved = state.settings && state.settings.tiktok && state.settings.tiktok.username;
  if (handle && saved && !handle.value) handle.value = '@' + saved;
}

export function fillSettings() {
  if (!state.settings) return;
  fillHandle();
  if (!state.settings.ai) return;
  const ai = state.settings.ai;
  if ($('aiProvider')) $('aiProvider').value = ai.provider;
  if ($('aiModel')) $('aiModel').value = ai.model;
  if ($('aiEndpoint')) $('aiEndpoint').value = ai.endpoint;
  syncAiFields();
}

function saveAi() {
  const provider = $('aiProvider').value;
  const ai = { provider };
  if (provider !== 'lokal') ai.model = $('aiModel').value.trim();
  if (provider === 'custom') ai.endpoint = $('aiEndpoint').value.trim();
  const key = $('aiKey').value.trim();
  if (provider !== 'lokal' && key) ai.apiKey = key;
  api('PUT', '/api/settings', { ai }).then((settings) => {
    state.settings = settings;
    fillSettings();
    $('aiKey').value = '';
    toast('ok', tr('saved'));
  }).catch((error) => toast('error', error.message));
}

function testAi() {
  api('POST', '/api/ai/test', {})
    .then((result) => toast('info', result.text || tr('localActive'), tr('aiTestTitle')))
    .catch((error) => toast('error', error.message));
}

function saveEuler() {
  const key = $('eulerKey').value.trim();
  if (!key) { toast('warn', tr('enterKey')); return; }
  api('PUT', '/api/settings', { tiktok: { signApiKey: key } }).then((settings) => {
    state.settings = settings;
    $('eulerKey').value = '';
    toast('ok', tr('saved'));
  }).catch((error) => toast('error', error.message));
}

export function initSettings() {
  if ($('aiProvider')) $('aiProvider').onchange = syncAiFields;
  if ($('aiSave')) $('aiSave').onclick = saveAi;
  if ($('aiTest')) $('aiTest').onclick = testAi;
  if ($('eulerSave')) $('eulerSave').onclick = saveEuler;
}