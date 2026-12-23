import { setLang, t, type Lang } from './core/i18n';
import { useCallback, useEffect, useState, type ComponentType } from 'react';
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
import { SubscribeModal, Subscription } from './features/subscription/Subscription';
import { GameNews } from './features/news/GameNews';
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

const PAGES: Record<string, ComponentType<any>> = { Dashboard, Game: GameNews, Arcade: Games, 'Aksi & Event': Feed, Preferensi: Settings, 'Suara & Tes': Tools, Alert: Alerts, Paketku: Subscription };

const HEADS: Record<string, { title: string; sub: string }> = {
  Game: { title: 'Berita game', sub: 'Game baru, peta, penyesuaian, dan perbaikan.' },
  Arcade: { title: 'Game', sub: 'Mini game web ringan yang jalan di jendelanya sendiri.' },
};

function App() {
  const core = useCore();
  useEffect(() => { if (core.data) hideSplash(); }, [core.data]);
  const games = core.data?.games;
  const update = core.data?.update;
  useEffect(() => { if (games) checkNewGames(games); }, [games]);
  useEffect(() => { if (update) notifyUpdate(update); }, [update]);
  const [page, setPage] = useState('Dashboard');
  const [focusGame, setFocusGame] = useState<string | null>(null);
  const [subscribing, setSubscribing] = useState(false);
  const closeSubscribe = useCallback(() => setSubscribing(false), []);
  const go = (next: string) => {
    if (next === 'Berlangganan') return setSubscribing(true);
    setFocusGame(null);
    setPage(next);
  };
  const openGame = (id: string) => { setFocusGame(id); setPage('Arcade'); };
  useEffect(() => { if (page === 'Game') readGames(); }, [page, games]);
  const favs = useFavorites();
  useEffect(() => {
    const open = () => setSubscribing(true);
    window.addEventListener('rolive:subscribe', open);
    return () => window.removeEventListener('rolive:subscribe', open);
  }, []);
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
  const license = core.data?.license;
  const expiring = !!license?.active && license.expiresAt - Date.now() <= 7 * 86_400_000;
  const planLabel = !license?.active ? 'Berlangganan' : expiring ? 'Perpanjang' : 'Langganan aktif';
  const onPlan = () => (license?.active && !expiring ? go('Paketku') : setSubscribing(true));
  const props = { ...core, ...favs, openGames: () => go('Arcade'), openGame, initialId: focusGame };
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
      <Sidebar page={page} go={go} onCollapse={() => setCollapsed(!collapsed)} version={core.data?.version} subscribed={core.data?.license.active} run={core.run} update={core.data?.update} />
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
            <button data-free className="ghost sub-btn hide-s" onClick={onPlan}><Icon id="spark" /><span>{t(planLabel)}</span></button>
            <Account onLogin={() => setPage('Masuk')} />
          </div>
        </header>
        <main className="content">
          {!core.data ? <p>{t('Memuat…')}</p> : page === 'Dashboard' ? <Dashboard {...props} data={core.data} /> : Page ? (
            <div className="wrap"><div className="head ruled"><div><h1>{t(HEADS[page]?.title ?? page)}</h1>{HEADS[page] && <p className="sub-h">{t(HEADS[page].sub)}</p>}</div></div><Page key={page} {...props} /></div>
          ) : (
            <div className="placeholder-card card">
              <div className="placeholder-icon"><Icon id="spark" /></div>
              <h1>{t(page)}</h1>
              <p>{t('Fitur ini masih dalam pengembangan.')}</p>
            </div>
          )}
        </main>
      </div>
      {subscribing && core.data && <SubscribeModal data={core.data} run={core.run} close={closeSubscribe} />}
      <Toasts />
    </div>
  );
}

initSplash();
createRoot(document.getElementById('root')!).render(<AuthGate><App /></AuthGate>);