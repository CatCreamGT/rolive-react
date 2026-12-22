/* Location: ui/src/features/games/Games.tsx */
import { t } from '../../core/i18n';
import type { AppData } from '../../core/types';
import { GameCard } from './GameCard';

export function Games({ data, favorites, toggle }: { data: AppData; favorites: string[]; toggle: (id: string) => void }) {
  if (!data.games.length) return <p className="empty">{t('Belum ada game.')}</p>;
  return <div className="game-grid">{data.games.map((g) => <GameCard key={g.id} game={g} favorite={favorites.includes(g.id)} toggle={toggle} />)}</div>;
}
