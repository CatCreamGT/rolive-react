'use strict';
const path = require('path');
const { app, BrowserWindow, Menu, shell, safeStorage, session } = require('electron');
const { createCore } = require('../core');
const { createUpdater } = require('./updater');

const appRoot = path.join(__dirname, '..');
const gamesBuiltin = app.isPackaged ? path.join(process.resourcesPath, 'games') : path.join(appRoot, 'games');
const ICON = path.join(appRoot, 'build', 'icon.png');
const BYE_MS = 1000;

let core = null;
let lobby = null;
let origin = '';
let quitting = false;
let leaving = false;

async function makeCrypto() {
  let ok = false;
  try { ok = await safeStorage.isAsyncEncryptionAvailable(); } catch (e) { ok = false; }
  if (!ok) return null;
  return {
    encrypt: async (s) => (await safeStorage.encryptStringAsync(s)).toString('base64'),
    decrypt: async (s) => {
      const r = await safeStorage.decryptStringAsync(Buffer.from(s, 'base64'));
      if (r.isTemporarilyUnavailable) throw new Error('safeStorage sementara tidak tersedia');
      return r.result;
    },
  };
}

const PREFS = { contextIsolation: true, nodeIntegration: false, sandbox: true, autoplayPolicy: 'no-user-gesture-required' };

function lock(win) {
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith(origin + '/games/')) {
      return { action: 'allow', overrideBrowserWindowOptions: { width: 540, height: 960, autoHideMenuBar: true, title: 'RoLive', icon: ICON, backgroundColor: '#10131c', webPreferences: PREFS } };
    }
    if (/^(https:\/\/|mailto:)/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(origin)) e.preventDefault(); });
  win.webContents.on('did-create-window', lock);
}

function leaveWithAnimation() {
  leaving = true;
  if (lobby.isMinimized()) lobby.restore();
  BrowserWindow.getAllWindows().forEach((w) => { if (w !== lobby) w.hide(); });
  lobby.webContents.executeJavaScript('window.RoLiveBye && window.RoLiveBye()').catch(() => { });
  setTimeout(() => app.quit(), BYE_MS);
}

async function boot() {
  const dataDir = app.getPath('userData');
  const crypto = await makeCrypto();
  const updater = createUpdater();
  core = createCore({
    appRoot,
    dataDir,
    crypto,
    updater,
    gameDirs: [gamesBuiltin, path.join(dataDir, 'games')],
  });
  origin = await core.start(17870);
  setTimeout(() => updater.check(), 5000);

  session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => cb(perm === 'clipboard-read' && !!lobby && wc === lobby.webContents));

  Menu.setApplicationMenu(null);
  lobby = new BrowserWindow({
    width: 1100, height: 760, minWidth: 720, minHeight: 520, title: 'RoLive', show: false,
    icon: ICON, backgroundColor: '#0d1024', autoHideMenuBar: true, webPreferences: PREFS,
  });
  lock(lobby);
  const reveal = () => { if (lobby && !lobby.isDestroyed() && !lobby.isVisible()) lobby.show(); };
  lobby.once('ready-to-show', reveal);
  lobby.webContents.on('did-fail-load', reveal);
  setTimeout(reveal, 8000);
  lobby.on('close', (e) => {
    if (quitting || leaving) return;
    e.preventDefault();
    leaveWithAnimation();
  });
  lobby.on('closed', () => { lobby = null; });
  lobby.loadURL(origin + '/app/');
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (lobby && !leaving) {
      if (lobby.isMinimized()) lobby.restore();
      lobby.focus();
    }
  });
  app.whenReady().then(boot).catch((e) => { console.error(e); app.quit(); });
}

app.on('window-all-closed', () => app.quit());

app.on('before-quit', (e) => {
  if (quitting || !core) return;
  e.preventDefault();
  quitting = true;
  core.stop().catch(() => { }).finally(() => { core = null; app.quit(); });
});