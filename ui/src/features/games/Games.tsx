/* Location: ui/src/features/games/Games.tsx */
import { useState } from 'react';
import { t } from '../../core/i18n';
import type { AppData, Save } from '../../core/types';
import { GameCard } from './GameCard';
import { GameDetail } from './GameDetail';

interface Props { data: AppData; favorites: string[]; toggle: (id: string) => void; save: Save; initialId?: string | null }

export function Games({ data, favorites, toggle, save, initialId }: Props) {
  const [openId, setOpenId] = useState<string | null>(initialId ?? null);
  const open = data.games.find((g) => g.id === openId);
  if (open) return <GameDetail game={open} data={data} favorite={favorites.includes(open.id)} toggle={toggle} save={save} back={() => setOpenId(null)} />;
  if (!data.games.length) return <p className="empty">{t('Belum ada game.')}</p>;
  return <div className="game-grid">{data.games.map((g) => <GameCard key={g.id} game={g} favorite={favorites.includes(g.id)} toggle={toggle} open={() => setOpenId(g.id)} />)}</div>;
}
