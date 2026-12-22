/* Location: ui/src/features/games/GameCard.tsx */
import { t } from '../../core/i18n';
import type { Game } from '../../core/types';

export function GameCard({ game: g, favorite, toggle }: { game: Game; favorite: boolean; toggle: (id: string) => void }) {
  const url = g.type === 'roblox' ? g.url : `/games/${g.id}/${g.entry}`;
  return (
    <article className="gcard">
      <div className="thumb">
        {g.thumb ? <img src={`/games/${g.id}/${g.thumb}`} alt="" /> : <span className="initial">{g.name[0]}</span>}
        <button type="button" className="star" aria-label="Favorit" aria-pressed={favorite} onClick={() => toggle(g.id)}>★</button>
      </div>
      <div className="gbody">
        <strong>{g.name}</strong>
        <small>{g.description}</small>
        <div className="gmeta"><span>v{g.version}</span><button className="play" disabled={!url} onClick={() => window.open(url, '_blank')}>{t('Mulai')}</button></div>
      </div>
    </article>
  );
}
