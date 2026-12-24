/* Location: ui/src/features/games/GameCard.tsx */
import type { KeyboardEvent } from 'react';
import { Icon } from '../../components/Icon';
import { t } from '../../core/i18n';
import type { Game } from '../../core/types';

export const subscribe = () => window.dispatchEvent(new Event('rolive:subscribe'));

export function gameUrl(g: Game): string { return g.type === 'roblox' ? g.url ?? '' : `/games/${g.id}/${g.entry}`; }

interface Props { game: Game; favorite: boolean; toggle: (id: string) => void; open?: () => void }

export function GameCard({ game: g, favorite, toggle, open }: Props) {
  const url = gameUrl(g);
  const key = (e: KeyboardEvent) => { if (open && e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(); } };
  return (
    <article className={open ? 'gcard clickable' : 'gcard'} role={open ? 'button' : undefined} tabIndex={open ? 0 : undefined} onClick={open} onKeyDown={key}>
      <div className="thumb">
        {g.locked && <span style={{ position: 'absolute', zIndex: 1, top: 10, right: 10, display: 'flex', alignItems: 'center', gap: 6, padding: '4px 10px', borderRadius: 999, background: 'rgba(0,0,0,.75)', color: '#fff', fontSize: 12, fontWeight: 600 }}><Icon id="lock" />{t('Langganan')}</span>}
        {g.thumb ? <img src={`/games/${g.id}/${g.thumb}`} alt="" /> : <span className="initial">{g.name[0]}</span>}
        <button type="button" className="star" style={g.locked ? { left: 10, right: 'auto' } : undefined} aria-label="Favorit" aria-pressed={favorite} onClick={(e) => { e.stopPropagation(); toggle(g.id); }}>★</button>
      </div>
      <div className="gbody">
        <strong>{g.name}</strong>
        <small>{t(g.description)}</small>
        {g.locked
          ? <button type="button" className="btn" style={{ width: '100%', justifyContent: 'center', borderRadius: 8, marginTop: 8 }} onClick={(e) => { e.stopPropagation(); subscribe(); }}><Icon id="lock" />{t('Berlangganan untuk main')}</button>
          : <div className="gmeta"><span>v{g.version}</span><button className="play" disabled={!url} onClick={(e) => { e.stopPropagation(); window.open(url, '_blank'); }}>{t('Mulai')}</button></div>}
      </div>
    </article>
  );
}
