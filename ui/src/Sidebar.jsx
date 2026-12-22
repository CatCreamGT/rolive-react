/* Location: ui/src/Sidebar.jsx */
import { useState } from 'react';
import { api } from './useCore';
import { Icon } from './Icon';

const LOCKED = [['Minecraft', 'pick'], ['Roblox', 'blocks'], ['Arcade', 'user'], ['Steam', 'mon']];

export function Sidebar({ page, go, onCollapse, version, run }) {
  const [open, setOpen] = useState({ new: false, games: true });
  const item = (label, icon, target = label, extra) => (
    <button key={label} className={page === target ? 'item active' : 'item'} onClick={() => go(target)}>
      <Icon id={icon} /><span className="lbl">{label}</span>{extra}
    </button>
  );
  const group = (key, label, icon, children) => (
    <>
      <button className="item" aria-expanded={open[key]} onClick={() => setOpen({ ...open, [key]: !open[key] })}>
        <Icon id={icon} /><span className="lbl">{label}</span><svg className="i chev"><use href="#chev" /></svg>
      </button>
      <div className={open[key] ? 'sub open' : 'sub'}><div>{children}</div></div>
    </>
  );
  return (
    <aside className="side" aria-label="Navigasi utama">
      <div className="brand">
        <div className="logo"><img className="logo-mark" src="/sdk/RLogo.png" alt="" /><span>RoLive<small>.app</small></span></div>
        <button className="icon-btn" aria-label="Ciutkan sidebar" onClick={onCollapse}><Icon id="panel" /></button>
      </div>
      <nav className="nav">
        {item('Beranda', 'grid', 'Dashboard', <span className="dot" />)}
        {group('new', 'Apa yang baru', 'spark', [item('App', 'win'), item('Game', 'pad')])}
        <div className="group-label">Alat</div>
        {group('games', 'Game', 'pad', LOCKED.map(([label, icon]) => item(label, icon, label, <svg className="i lock"><use href="#lock" /></svg>)))}
        {item('Aksi & Event', 'zap')}
        {item('Gift dan aksi', 'card')}
        {item('Alert', 'bell')}
      </nav>
      <div className="foot">
        {item('Preferensi', 'gear')}
        {item('Paketku', 'card')}
        {item('Perangkat', 'dev')}
        <button className="promo" onClick={() => go('Undangan')}><Icon id="gift" /><span className="promo-text">Undang dan dapat hadiah</span></button>
        <button className="ver" onClick={() => run(() => api('POST', '/api/update/check', {}))}><span className="ver-text">v{version ?? '…'}</span><Icon id="sync" /></button>
      </div>
    </aside>
  );
}
