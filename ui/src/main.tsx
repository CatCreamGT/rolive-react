/* Location: ui/src/main.tsx */
import { setLang, t, type Lang } from './core/i18n';
import { useState, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import { useCore } from './core/useCore';
import { Icon } from './components/Icon';
import { Sidebar } from './components/Sidebar';
import { useFavorites } from './features/dashboard/useFavorites';
import { Dashboard, Feed } from './features/dashboard/Dashboard';
import { Games } from './features/games/Games';
import { Mapping } from './features/mapping/Mapping';
import { Settings } from './features/settings/Settings';
import { Tools } from './features/tools/Tools';
import sprite from './assets/sprite.svg?raw';
import '../../lobby/css/tokens.css';
import '../../lobby/css/layout.css';
import '../../lobby/css/components.css';
import '../../lobby/css/dashboard.css';
import '../../lobby/css/pages.css';
import '../../lobby/css/responsive.css';
import './styles/extra.css';

const PAGES: Record<string, ComponentType<any>> = { Dashboard, Game: Games, 'Aksi & Event': Feed, 'Gift dan aksi': Mapping, Preferensi: Settings, 'Suara & Tes': Tools };

function App() {
  const core = useCore();
  const [page, setPage] = useState('Dashboard');
  const favs = useFavorites();
  const [collapsed, setCollapsed] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('rolive.theme') || 'dark');
  const Page = PAGES[page];
  const lang = core.data?.settings.voice.lang ?? 'id';
  setLang(lang);
  const [langOpen, setLangOpen] = useState(false);
  // Disimpan ke core supaya suara, AI, dan game ikut bahasa yang sama.
  const pickLang = (next: Lang) => {
    setLangOpen(false);
    core.save({ voice: { ...core.data?.settings.voice, lang: next } });
  };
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
            <div className="menu">
              <button className="icon-btn" aria-label="Bahasa" aria-expanded={langOpen} onClick={() => setLangOpen(!langOpen)}><span className="flag" data-flag={lang} /></button>
              <div className={langOpen ? 'pop open' : 'pop'} role="menu">
                {([['id', 'Indonesia'], ['en', 'English']] as const).map(([id, label]) => (
                  <button key={id} role="menuitemradio" aria-checked={lang === id} onClick={() => pickLang(id)}>{label}<span>{lang === id ? '✓' : ''}</span></button>
                ))}
              </div>
            </div>
            <button className="ghost sub-btn hide-s" onClick={() => setPage('Berlangganan')}><Icon id="spark" /><span>{t('Berlangganan')}</span></button>
            <button className="ghost" onClick={() => setPage('Masuk')}><Icon id="login" /><span>{t('Masuk')}</span></button>
          </div>
        </header>
        <main className="content">
          {core.error && <p role="alert">{core.error}</p>}
          {!core.data ? <p>Memuat…</p> : page === 'Dashboard' ? <Dashboard {...props} data={core.data} /> : Page ? (
            <div className="wrap"><div className="head"><h1>{t(page)}</h1></div><Page {...props} /></div>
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
