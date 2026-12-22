/* Location: ui/src/main.tsx */
import { useState, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import { useCore } from './useCore';
import { Icon } from './Icon';
import { Sidebar } from './Sidebar';
import { useFavorites } from './useFavorites';
import { Dashboard, Feed } from './Dashboard';
import { Games, Mapping, Settings } from './pages';
import sprite from './sprite.svg?raw';
import '../../lobby/css/tokens.css';
import '../../lobby/css/layout.css';
import '../../lobby/css/components.css';
import '../../lobby/css/dashboard.css';
import '../../lobby/css/pages.css';
import '../../lobby/css/responsive.css';
import './extra.css';

const PAGES: Record<string, ComponentType<any>> = { Dashboard, Game: Games, 'Aksi & Event': Feed, 'Gift dan aksi': Mapping, Preferensi: Settings };

function App() {
  const core = useCore();
  const [page, setPage] = useState('Dashboard');
  const favs = useFavorites();
  const [collapsed, setCollapsed] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('rolive.theme') || 'dark');
  const Page = PAGES[page];
  const props = { ...core, ...favs, openGames: () => setPage('Game') };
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
            <button className="icon-btn" aria-label="Ganti tema" onClick={flip}><Icon id={theme === 'dark' ? 'sun' : 'moon'} /></button>
            <button className="ghost sub-btn hide-s" onClick={() => setPage('Berlangganan')}><Icon id="spark" /><span>Berlangganan</span></button>
            <button className="ghost" onClick={() => setPage('Masuk')}><Icon id="login" /><span>Masuk</span></button>
          </div>
        </header>
        <main className="content">
          {core.error && <p role="alert">{core.error}</p>}
          {!core.data ? <p>Memuat…</p> : page === 'Dashboard' ? <Dashboard {...props} data={core.data} /> : Page ? (
            <div className="wrap"><div className="head"><h1>{page}</h1></div><Page {...props} /></div>
          ) : (
            <div className="placeholder-card card">
              <div className="placeholder-icon"><Icon id="spark" /></div>
              <h1>{page}</h1>
              <p>Fitur ini masih dalam pengembangan.</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
