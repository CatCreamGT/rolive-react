/* Location: ui/src/features/games/GameCard.tsx */
import type { KeyboardEvent } from 'react';
import { t } from '../../core/i18n';
import type { Game } from '../../core/types';

export function gameUrl(g: Game): string { return g.type === 'roblox' ? g.url ?? '' : `/games/${g.id}/${g.entry}`; }

interface Props { game: Game; favorite: boolean; toggle: (id: string) => void; open?: () => void }

export function GameCard({ game: g, favorite, toggle, open }: Props) {
  const url = gameUrl(g);
  const key = (e: KeyboardEvent) => { if (open && e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(); } };
  return (
    <article className={open ? 'gcard clickable' : 'gcard'} role={open ? 'button' : undefined} tabIndex={open ? 0 : undefined} onClick={open} onKeyDown={key}>
      <div className="thumb">
        {g.thumb ? <img src={`/games/${g.id}/${g.thumb}`} alt="" /> : <span className="initial">{g.name[0]}</span>}
        <button type="button" className="star" aria-label="Favorit" aria-pressed={favorite} onClick={(e) => { e.stopPropagation(); toggle(g.id); }}>★</button>
      </div>
      <div className="gbody">
        <strong>{g.name}</strong>
        <small>{g.description}</small>
        <div className="gmeta"><span>v{g.version}</span><button className="play" disabled={!url} onClick={(e) => { e.stopPropagation(); window.open(url, '_blank'); }}>{t('Mulai')}</button></div>
      </div>
    </article>
  );
}
