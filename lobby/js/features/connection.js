import { $, say } from '../core/dom.js';
import { api } from '../core/api.js';
import { state } from '../core/state.js';
import { tr, getLocale } from '../i18n/index.js';
import { toast } from '../ui/toast.js';

let previous = null;

function announce(tk) {
  const now = tk.state || 'idle';
  const before = previous;
  previous = now;
  if (before === null || before === now) return;
  const handle = tk.streamer ? '@' + (tk.streamer.uniqueId || tk.username || '') : tk.username ? '@' + tk.username : '';
  if (now === 'live') toast('ok', tr('tiktokConnected') + handle);
  else if (now === 'reconnecting' && before === 'live') toast('warn', tr('tiktokReconnect'));
  else if (now === 'error') toast('error', tk.detail || '', tr('tiktokFailed'));
  else if (now === 'idle' && before !== 'error') toast('info', tr('tiktokDisconnected'));
}

export function showStatus(status) {
  state.status = status;
  const tk = (status && status.tiktok) || {};
  announce(tk);
  const live = tk.state === 'live';
  const busy = live || tk.state === 'connecting' || tk.state === 'reconnecting';

  if ($('connect')) $('connect').classList.toggle('on', busy);
  if ($('pdot')) $('pdot').classList.toggle('live', live);
  say('pillTxt', live ? tr('live')
    : tk.state === 'connecting' ? tr('connecting')
    : tk.state === 'reconnecting' ? tr('reconnecting')
    : tr('offline'));
  say('status', live ? tr('live') : tk.state === 'error' ? tr('failed') : tr('disconnected'));
  say('statusSub', tk.streamer ? '@' + (tk.streamer.uniqueId || tk.username || '')
    : tk.username ? '@' + tk.username
    : tr('notConnected'));
  say('connectLbl', busy ? tr('disconnect') : tr('connect'));

  if (live && !state.wasLive) {
    state.likes = 0;
    say('likes', '0');
  }
  state.wasLive = live;
  if (typeof tk.viewers === 'number') say('viewers', tk.viewers.toLocaleString(getLocale()));
  else if (!live) say('viewers', '0');
}

function toggleConnection() {
  const tk = state.status && state.status.tiktok;
  const busy = !!tk && tk.state !== 'idle' && tk.state !== 'error';
  const handle = $('handle');
  const username = handle ? handle.value.trim() : '';
  if (!busy && !username) {
    toast('warn', tr('enterUsername'));
    if (handle) handle.focus();
    return;
  }
  api('POST', busy ? '/api/tiktok/disconnect' : '/api/tiktok/connect', busy ? {} : { username })
    .catch((error) => toast('error', error.message));
}

export function initConnection() {
  if ($('connect')) $('connect').addEventListener('click', toggleConnection);
  if ($('handle')) {
    $('handle').addEventListener('keydown', (event) => {
      if (event.key === 'Enter') toggleConnection();
    });
  }
}