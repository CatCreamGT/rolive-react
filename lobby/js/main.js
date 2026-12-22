import { api } from './core/api.js';
import { state } from './core/state.js';
import { applyLanguage, onLanguageChange } from './i18n/index.js';
import { initSplash, hideSplash } from './ui/splash.js';
import { initTheme } from './ui/theme.js';
import { initSidebar } from './ui/sidebar.js';
import { initRouter } from './ui/router.js';
import { initLanguageMenu } from './ui/langmenu.js';
import { initGames, renderGames } from './features/games.js';
import { initConnection, showStatus } from './features/connection.js';
import { feedAdd } from './features/feed.js';
import { initMapping, fillMapping } from './features/mapping.js';
import { initSettings, fillSettings } from './features/settings.js';
import { initVoice, fillVoice, syncCoreLanguage } from './features/voice.js';
import { initSimulate } from './features/simulate.js';
import { initUpdate, setVersion, showUpdate, refreshUpdate } from './features/update.js';
import { initNotify, checkNewGames, refreshNotify } from './features/notify.js';
import { connectSocket } from './socket.js';

initSplash();
applyLanguage();
initTheme();
initSidebar();
initRouter();
initLanguageMenu();
initGames();
initConnection();
initMapping();
initSettings();
initVoice();
initSimulate();
initNotify();
initUpdate();

onLanguageChange(() => {
  showStatus(state.status);
  renderGames();
  fillVoice();
  refreshNotify();
  refreshUpdate();
  syncCoreLanguage();
});

api('GET', '/api/state').then((data) => {
  state.games = data.games || [];
  state.settings = data.settings;
  state.voiceCatalog = data.voiceCatalog;
  setVersion(data.version);
  showUpdate(data.update);
  checkNewGames(state.games);
  showStatus(data.status);
  fillSettings();
  renderGames();
  fillMapping();
  fillVoice();
  syncCoreLanguage();
  hideSplash();
}).catch(() => {
  renderGames();
  hideSplash();
});

connectSocket((message) => {
  if (message.t === 'status') showStatus(message.status);
  else if (message.t === 'event' && message.ev) feedAdd(message.ev);
  else if (message.t === 'update') showUpdate(message.update);
});