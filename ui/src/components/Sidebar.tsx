/* Location: ui/src/components/Sidebar.tsx */
import { toast } from './Toasts';
import { useNotes } from '../features/alerts/store';
import { t } from '../core/i18n';
import { useState, type ReactNode } from 'react';
import type { Run, UpdateState } from '../core/types';
import { api } from '../core/useCore';
import { Icon } from './Icon';

const LOCKED: [string, string][] = [['Minecraft', 'pick'], ['Roblox', 'blocks'], ['Arcade', 'user'], ['Steam', 'mon']];

interface SidebarProps {
  page: string; go: (page: string) => void; onCollapse: () => void;
  version?: string; run: Run; update?: UpdateState; subscribed?: boolean;
}

function updateLabel(u: UpdateState | undefined, version: string): string {
  switch (u?.status) {
    case 'checking': return t('Memeriksa…');
    case 'downloading': return `${t('Mengunduh')} ${u.percent}%`;
    case 'ready': return `${t('Pasang')} v${u.version}`;
    case 'latest': return `${version} (${t('terbaru')})`;
    case 'error': return t('Update gagal, coba lagi');
    case 'unsupported': return `${version} (${t('update hanya di app terpasang')})`;
    default: return version;
  }
}

export function Sidebar({ page, go, onCollapse, version, run, update, subscribed }: SidebarProps) {
  const [open, setOpen] = useState({ new: false, games: true });
  const notes = useNotes().filter((n) => !n.read);
  const unread = notes.length;
  const newGames = notes.filter((n) => n.id.startsWith('game-')).length;
  const gameBadge = newGames ? <span className="badge">{newGames}</span> : null;
  const item = (label: string, icon: string, target = label, extra?: ReactNode, free?: boolean) => (
    <button key={label} data-free={free || undefined} className={page === target ? 'item active' : 'item'} onClick={() => go(target)}>
      <Icon id={icon} /><span className="lbl">{t(label)}</span>{extra}
    </button>
  );
  const group = (key: 'new' | 'games', label: string, icon: string, children: ReactNode) => (
    <>
      <button data-free className="item" aria-expanded={open[key]} onClick={() => setOpen({ ...open, [key]: !open[key] })}>
        <Icon id={icon} /><span className="lbl">{t(label)}</span>{key === 'new' && !open.new && gameBadge}<svg className="i chev"><use href="#chev" /></svg>
      </button>
      <div className={open[key] ? 'sub open' : 'sub'}><div>{children}</div></div>
    </>
  );
  return (
    <aside className="side" aria-label="Navigasi utama">
      <div className="brand">
        <div className="logo"><img className="logo-mark" src="/sdk/RLogo.png" alt="" /><span>RoLive<small>.app</small></span></div>
        <button data-free className="icon-btn" aria-label="Ciutkan sidebar" onClick={onCollapse}><Icon id="panel" /></button>
      </div>
      <nav className="nav">
        {item('Beranda', 'grid', 'Dashboard', <span className="dot" />, true)}
        {group('new', 'Apa yang baru', 'spark', [item('App', 'win'), item('Game', 'pad', 'Game', gameBadge)])}
        <div className="group-label">{t('Alat')}</div>
        {group('games', 'Game', 'pad', LOCKED.map(([label, icon]) => item(label, icon, label, subscribed ? null : <svg className="i lock"><use href="#lock" /></svg>, true)))}
        {item('Aksi & Event', 'zap')}
        {item('Suara & Tes', 'live')}
        <div id="navAlert">{item('Alert', 'bell', 'Alert', unread ? <span className="badge">{unread > 99 ? '99+' : unread}</span> : null)}</div>
      </nav>
      <div className="foot">
        {item('Preferensi', 'gear')}
        {item('Paketku', 'card')}
        {item('Perangkat', 'dev')}
        <button className="promo" onClick={() => go('Undangan')}><Icon id="gift" /><span className="promo-text">{t('Undang dan dapat hadiah')}</span></button>
        <button
          className="ver"
          title={update?.error || undefined}
          disabled={update?.status === 'checking' || update?.status === 'downloading'}
          onClick={() => run(async () => {
            if (update?.status === 'ready') return api('POST', '/api/update/install', {});
            const result = await api<UpdateState>('POST', '/api/update/check', {});
            if (result.status === 'latest') toast('info', 'Sudah versi terbaru');
            if (result.status === 'unsupported') toast('info', 'update hanya di app terpasang');
          })}
        >
          <span className="ver-text">{updateLabel(update, `v${version ?? '…'}`)}</span><Icon id="sync" />
        </button>
      </div>
    </aside>
  );
}