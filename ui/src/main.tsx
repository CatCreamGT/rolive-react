import { setLang, t, type Lang } from './core/i18n';
import { useEffect, useState, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import { useCore } from './core/useCore';
import { Icon } from './components/Icon';
import { Sidebar } from './components/Sidebar';
import { useFavorites } from './features/dashboard/useFavorites';
import { Dashboard, Feed } from './features/dashboard/Dashboard';
import { Games } from './features/games/Games';
import { Settings } from './features/settings/Settings';
import { Tools } from './features/tools/Tools';
import { Account, AuthGate } from './features/auth/AuthGate';
import { Toasts } from './components/Toasts';
import './styles/toast.css';
import { hideSplash, initSplash } from './core/splash';
import './styles/splash.css';
import { Alerts } from './features/alerts/Alerts';
import { checkNewGames, notifyUpdate, readGames } from './features/alerts/store';
import sprite from './assets/sprite.svg?raw';
import './styles/tokens.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/dashboard.css';
import './styles/pages.css';
import './styles/responsive.css';
import './styles/extra.css';

const PAGES: Record<string, ComponentType<any>> = { Dashboard, Game: Games, 'Aksi & Event': Feed, Preferensi: Settings, 'Suara & Tes': Tools, Alert: Alerts };

function App() {
  const core = useCore();
  useEffect(() => { if (core.data) hideSplash(); }, [core.data]);
  const games = core.data?.games;
  const update = core.data?.update;
  useEffect(() => { if (games) checkNewGames(games); }, [games]);
  useEffect(() => { if (update) notifyUpdate(update); }, [update]);
  const [page, setPage] = useState('Dashboard');
  const [focusGame, setFocusGame] = useState<string | null>(null);
  const go = (next: string) => { setFocusGame(null); setPage(next); };
  const openGame = (id: string) => { setFocusGame(id); setPage('Game'); };
  useEffect(() => { if (page === 'Game') readGames(); }, [page, games]);
  const favs = useFavorites();
  const [collapsed, setCollapsed] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('rolive.theme') || 'dark');
  const Page = PAGES[page];
  const lang = core.data?.settings.voice.lang ?? 'id';
  setLang(lang);
  const [langOpen, setLangOpen] = useState(false);
  const pickLang = (next: Lang) => {
    setLangOpen(false);
    core.save({ voice: { ...core.data?.settings.voice, lang: next } });
  };
  const props = { ...core, ...favs, openGames: () => go('Game'), openGame, initialId: focusGame };
  const live = core.status?.tiktok?.state === 'live';
  document.documentElement.dataset.theme = theme;
  const flip = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('rolive.theme', next);
    setTheme(next);
  };
  return (
    <div className={collapsed ? 'app collapsed' : 'app'}>
      <div dangerouslySetInnerHTML={{ __html: sprite }} hidden={false} style={{ position: 'absolute' }} />
      <Sidebar page={page} go={setPage} onCollapse={() => setCollapsed(!collapsed)} version={core.data?.version} run={core.run} update={core.data?.update} />
      <div className="main">
        <header className="top">
          <div className="pill"><span className={live ? 'pdot live' : 'pdot'} /><span>{live ? 'Live' : 'Offline'}</span></div>
          <div className="top-r">
            <button data-free className="icon-btn" aria-label="Ganti tema" onClick={flip}><Icon id={theme === 'dark' ? 'sun' : 'moon'} /></button>
            <div data-free className="menu">
              <button className="icon-btn" aria-label="Bahasa" aria-expanded={langOpen} onClick={() => setLangOpen(!langOpen)}><span className="flag" data-flag={lang} /></button>
              <div className={langOpen ? 'pop open' : 'pop'} role="menu">
                {([['id', 'Indonesia'], ['en', 'English']] as const).map(([id, label]) => (
                  <button key={id} role="menuitemradio" aria-checked={lang === id} onClick={() => pickLang(id)}>{label}<span>{lang === id ? '✓' : ''}</span></button>
                ))}
              </div>
            </div>
            <button data-free className="ghost sub-btn hide-s" onClick={() => setPage('Berlangganan')}><Icon id="spark" /><span>{t('Berlangganan')}</span></button>
            <Account onLogin={() => setPage('Masuk')} />
          </div>
        </header>
        <main className="content">
          {!core.data ? <p>{t('Memuat…')}</p> : page === 'Dashboard' ? <Dashboard {...props} data={core.data} /> : Page ? (
            <div className="wrap"><div className="head"><h1>{t(page)}</h1></div><Page {...props} /></div>
          ) : (
            <div className="placeholder-card card">
              <div className="placeholder-icon"><Icon id="spark" /></div>
              <h1>{t(page)}</h1>
              <p>{t('Fitur ini masih dalam pengembangan.')}</p>
            </div>
          )}
        </main>
      </div>
      <Toasts />
    </div>
  );
}

initSplash();
createRoot(document.getElementById('root')!).render(<AuthGate><App /></AuthGate>);