/* Location: ui/src/Dashboard.jsx */
import { useState } from 'react';
import { api } from './useCore';
import { Icon } from './Icon';
import { Favorites } from './Favorites';

const describe = (e) => ({ chat: e.message, gift: `kirim ${e.giftName} x${e.count}`, follow: 'mulai mengikuti', like: `like x${e.count}` }[e.type]);

export function Feed({ feed }) {
  return (
    <section className="card feed fw">
      <div className="feed-h"><span><Icon id="live" />Aktivitas live</span><span className="tag">Terbaru di atas</span></div>
      {feed.length
        ? <ul className="log">{feed.map((e) => <li key={e.key}><b>{e.sender}</b> {describe(e)}</li>)}</ul>
        : <div className="empty">Belum ada aktivitas. Hubungkan TikTok Live kamu untuk mulai.</div>}
    </section>
  );
}

export function Dashboard({ data, status, feed, likes, run, favorites, toggle, openGames }) {
  const tk = status?.tiktok ?? {};
  const [name, setName] = useState(data.settings.tiktok.username);
  const busy = ['live', 'connecting', 'reconnecting'].includes(tk.state);
  const connect = (e) => {
    e.preventDefault();
    run(() => api('POST', `/api/tiktok/${busy ? 'disconnect' : 'connect'}`, busy ? {} : { username: name }));
  };
  const stats = [
    ['Status TikTok', 'link', ({ live: 'Live', connecting: 'Menghubungkan', reconnecting: 'Menyambung ulang', error: 'Gagal' }[tk.state] ?? 'Terputus'), tk.detail || (tk.username ? `@${tk.username}` : 'Belum terhubung')],
    ['Viewers', 'users', tk.viewers ?? 0, 'Penonton saat ini'],
    ['Likes', 'spark', likes, 'Total sesi ini'],
  ];
  return (
    <div className="wrap">
      <div className="head">
        <div><h1>Dashboard</h1><p className="sub-h">Panel kontrol untuk live kamu</p></div>
        <span className="chip"><Icon id="link" />Pesan tanpa batas</span>
      </div>
      <form className="card hero" onSubmit={connect}>
        <div className="hero-i"><Icon id="live" /></div>
        <div className="hero-t"><strong>Hubungkan TikTok LIVE</strong><span>Masukkan username, lalu mulai live. Game dan alert langsung aktif.</span></div>
        <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="@username" />
        <button className={busy ? 'connect on' : 'connect'}><Icon id="live" /><span>{busy ? 'Putuskan' : 'Hubungkan'}</span></button>
      </form>
      <section className="stats">
        {stats.map(([label, icon, value, sub]) => (
          <div className="card" key={label}>
            <div className="stat-h"><span>{label}</span><Icon id={icon} /></div>
            <div className="stat-v">{value}</div>
            <div className="stat-s">{sub}</div>
          </div>
        ))}
      </section>
      <Favorites games={data.games} favorites={favorites} toggle={toggle} openGames={openGames} />
      <Feed feed={feed} />
    </div>
  );
}
