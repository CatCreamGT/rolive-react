/* Location: ui/src/features/dashboard/Dashboard.tsx */
import { t } from '../../core/i18n';
import { useState, type FormEvent } from 'react';
import { api } from '../../core/useCore';
import { Icon } from '../../components/Icon';
import { toast } from '../../components/Toasts';
import { Favorites } from './Favorites';
import type { AppData, FeedItem, LiveEvent, Run, Status } from '../../core/types';

function describe(e: LiveEvent): string {
  switch (e.type) {
    case 'chat': return e.message;
    case 'gift': return `${t('kirim')} ${e.giftName} x${e.count}`;
    case 'follow': return t('mulai mengikuti');
    case 'like': return `like x${e.count}`;
  }
}

export function Feed({ feed }: { feed: FeedItem[] }) {
  return (
    <section className="card feed fw">
      <div className="feed-h"><span><Icon id="live" />{t('Aktivitas live')}</span><span className="tag">{t('Terbaru di atas')}</span></div>
      {feed.length
        ? <ul className="log">{feed.map((e) => <li key={e.key}><b>{e.sender}</b> {describe(e)}</li>)}</ul>
        : <div className="empty">{t('Belum ada aktivitas. Hubungkan TikTok Live kamu untuk mulai.')}</div>}
    </section>
  );
}

interface DashboardProps {
  data: AppData; status: Status | null; feed: FeedItem[]; likes: number; run: Run;
  favorites: string[]; toggle: (id: string) => void; openGames: () => void; openGame: (id: string) => void;
}

export function Dashboard({ data, status, feed, likes, run, favorites, toggle, openGames, openGame }: DashboardProps) {
  const tk = status?.tiktok ?? {};
  const [name, setName] = useState(data.settings.tiktok.username);
  const busy = ['live', 'connecting', 'reconnecting'].includes(tk.state ?? '');
  const connect = (e: FormEvent) => {
    e.preventDefault();
    if (!busy && !name.trim()) return toast('warn', 'Isi username TikTok dulu');
    run(() => api('POST', `/api/tiktok/${busy ? 'disconnect' : 'connect'}`, busy ? {} : { username: name }));
  };
  const stats: [string, string, string | number, string][] = [
    ['Status TikTok', 'link', (({ live: 'Live', connecting: 'Menghubungkan', reconnecting: 'Menyambung ulang', error: 'Gagal' } as Record<string, string>)[tk.state ?? ''] ?? 'Terputus'), tk.detail || (tk.username ? `@${tk.username}` : 'Belum terhubung')],
    ['Viewers', 'users', tk.viewers ?? 0, 'Penonton saat ini'],
    ['Likes', 'spark', likes, 'Total sesi ini'],
  ];
  return (
    <div className="wrap">
      <div className="head">
        <div><h1>Dashboard</h1><p className="sub-h">{t('Panel kontrol untuk live kamu')}</p></div>
        <span className="chip"><Icon id="link" />{t('Pesan tanpa batas')}</span>
      </div>
      <form className="card hero" onSubmit={connect}>
        <div className="hero-i"><Icon id="live" /></div>
        <div className="hero-t"><strong>{t('Hubungkan TikTok LIVE')}</strong><span>{t('Masukkan username, lalu mulai live. Game dan alert langsung aktif.')}</span></div>
        <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="@username" />
        <button className={busy ? 'connect on' : 'connect'}><Icon id="live" /><span>{t(busy ? 'Putuskan' : 'Hubungkan')}</span></button>
      </form>
      <section className="stats">
        {stats.map(([label, icon, value, sub]) => (
          <div className="card" key={label}>
            <div className="stat-h"><span>{t(label)}</span><Icon id={icon} /></div>
            <div className="stat-v">{typeof value === 'string' ? t(value) : value}</div>
            <div className="stat-s">{t(sub)}</div>
          </div>
        ))}
      </section>
      <Favorites games={data.games} favorites={favorites} toggle={toggle} openGames={openGames} openGame={openGame} />
      <Feed feed={feed} />
    </div>
  );
}
