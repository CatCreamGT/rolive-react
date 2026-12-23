/* Location: ui/src/features/dashboard/Favorites.tsx */
import { t } from '../../core/i18n';
import { useRef } from 'react';
import { Icon } from '../../components/Icon';
import { GameCard } from '../games/GameCard';
import type { Game } from '../../core/types';

interface FavoritesProps { games: Game[]; favorites: string[]; toggle: (id: string) => void; openGames: () => void; openGame: (id: string) => void }

export function Favorites({ games, favorites, toggle, openGames, openGame }: FavoritesProps) {
  const rail = useRef<HTMLDivElement>(null);
  const scroll = (dir: number) => rail.current?.scrollBy({ left: dir * 480, behavior: 'smooth' });
  return (
    <section className="fav">
      <div className="sec-h">
        <div className="sec-l"><h2>{t('Game favorit')}</h2><span className="tag">{t('Sering dimainkan')}</span></div>
        <div className="arrows">
          <button className="arr" id="prev" aria-label="Sebelumnya" onClick={() => scroll(-1)}><Icon id="chev" /></button>
          <button className="arr" id="next" aria-label="Berikutnya" onClick={() => scroll(1)}><Icon id="chev" /></button>
        </div>
      </div>
      <div className="gcards" id="gcards" ref={rail}>
        {games.filter((g) => favorites.includes(g.id)).map((g) => <GameCard key={g.id} game={g} favorite toggle={toggle} open={() => openGame(g.id)} />)}
        <button className="gcard gadd" onClick={openGames}><Icon id="spark" /><strong>{t('Tambah favorit')}</strong><small>{t('Pilih dari daftar game')}</small></button>
      </div>
    </section>
  );
}
