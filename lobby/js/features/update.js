import { api } from '../core/api.js';
import { notify } from './notify.js';
import { tr } from '../i18n/index.js';
import { toast } from '../ui/toast.js';

let current = { status: 'unsupported', version: '', percent: 0, notes: '', error: '' };
let appVersion = '';

export function refreshUpdate() { render(); }

function render() {
  const text = document.querySelector('.ver-text');
  const button = document.querySelector('.ver');
  if (!text || !button) return;
  const s = current.status;
  let label = appVersion;
  if (s === 'checking') label = tr('checking');
  else if (s === 'downloading') label = tr('downloading') + ' ' + current.percent + '%';
  else if (s === 'ready') label = tr('installV') + ' v' + current.version;
  else if (s === 'latest') label = appVersion + ' (' + tr('latest') + ')';
  else if (s === 'error') label = tr('updErr');
  text.textContent = label;
  button.title = s === 'error' ? current.error : s === 'unsupported' ? tr('updOnlyApp') : '';
  button.disabled = s === 'checking' || s === 'downloading';
}

export function setVersion(version) { appVersion = version ? 'v' + version : ''; render(); }

export function showUpdate(update) {
  if (update) current = update;
  if (current.version && (current.status === 'downloading' || current.status === 'ready')) {
    notify({
      id: 'update-' + current.version,
      type: 'update',
      title: tr(current.status === 'ready' ? 'updReady' : 'updAvail') + current.version,
      text: current.notes,
    });
  }
  render();
}

export function initUpdate() {
  document.querySelector('.ver')?.addEventListener('click', async () => {
    try {
      if (current.status === 'ready') await api('POST', '/api/update/install', {});
      else {
        const result = await api('POST', '/api/update/check', {});
        showUpdate(result);
        if (result.status === 'latest') toast('info', tr('latestNow'));
        else if (result.status === 'unsupported') toast('info', tr('updOnlyApp'));
      }
    } catch (e) {
      showUpdate({ status: 'error', error: e.message, version: '', percent: 0, notes: '' });
      toast('error', e.message, tr('updErr'));
    }
  });
}