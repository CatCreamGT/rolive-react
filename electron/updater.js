// Location: electron/updater.js
'use strict';
const { EventEmitter } = require('events');
const { app } = require('electron');

function notesOf(info) {
  const n = info && info.releaseNotes;
  if (!n) return '';
  if (typeof n === 'string') return n.slice(0, 4000);
  if (Array.isArray(n)) return n.map((x) => (x && x.note ? x.note : '')).filter(Boolean).join('\n\n').slice(0, 4000);
  return '';
}

function createUpdater() {
  const bus = new EventEmitter();
  let state = { status: 'idle', version: '', percent: 0, notes: '', error: '' };
  const set = (patch) => { state = Object.assign({}, state, patch); bus.emit('change', state); };
  const api = { state: () => state, on: bus.on.bind(bus) };

  if (!app.isPackaged) {
    state = { status: 'unsupported', version: '', percent: 0, notes: '', error: '' };
    return Object.assign(api, { check: async () => state, install: () => {} });
  }

  const { autoUpdater } = require('electron-updater');
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('checking-for-update', () => set({ status: 'checking', error: '' }));
  autoUpdater.on('update-available', (i) => set({ status: 'downloading', version: i.version, percent: 0, notes: notesOf(i) }));
  autoUpdater.on('update-not-available', () => set({ status: 'latest' }));
  autoUpdater.on('download-progress', (p) => set({ status: 'downloading', percent: Math.round(p.percent) }));
  autoUpdater.on('update-downloaded', (i) => set({ status: 'ready', version: i.version, percent: 100, notes: notesOf(i) }));
  autoUpdater.on('error', (e) => set({ status: 'error', error: String((e && e.message) || e).slice(0, 200) }));

  return Object.assign(api, {
    async check() {
      if (state.status === 'checking' || state.status === 'downloading') return state;
      try { await autoUpdater.checkForUpdates(); } catch (e) { /* sudah ditangani event 'error' */ }
      return state;
    },
    install() { if (state.status === 'ready') autoUpdater.quitAndInstall(); },
  });
}

module.exports = { createUpdater };