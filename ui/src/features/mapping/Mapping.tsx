/* Location: ui/src/features/mapping/Mapping.tsx */
import { useState } from 'react';
import { t } from '../../core/i18n';
import type { AppData, Game, Mappings, Row, Save } from '../../core/types';

interface PageProps { data: AppData; save: Save }

function MappingForm({ game, mapping, save }: { game: Game; mapping: Mappings; save: Save }) {
  const [rows, setRows] = useState<Record<string, Row>>(() => Object.fromEntries(game.actions.map((a) => [a.id, {
    ...(mapping[game.id]?.[a.id] ?? { gift: a.default.gift, minDiamonds: a.default.minDiamonds, enabled: true }),
  }])));
  const edit = (id: string, patch: Partial<Row>) => setRows((r) => ({ ...r, [id]: { ...r[id], ...patch } }));
  return (
    <>
      {game.actions.map((a) => (
        <div className="row" key={a.id}>
          <span>{a.label}</span>
          <input value={rows[a.id].gift} placeholder={t('nama gift')} onChange={(e) => edit(a.id, { gift: e.target.value })} />
          <input type="number" min="0" value={rows[a.id].minDiamonds} onChange={(e) => edit(a.id, { minDiamonds: Number(e.target.value) || 0 })} />
          <input type="checkbox" checked={rows[a.id].enabled} onChange={(e) => edit(a.id, { enabled: e.target.checked })} />
        </div>
      ))}
      <button className="btn primary" onClick={() => save({ mapping: { ...mapping, [game.id]: rows } })}>{t('Simpan')}</button>
    </>
  );
}

export function Mapping({ data, save }: PageProps) {
  const games = data.games.filter((g) => g.type === 'web');
  const [id, setId] = useState(games[0]?.id);
  const game = games.find((g) => g.id === id);
  if (!game) return <p>{t('Belum ada game.')}</p>;
  return (
    <section className="card">
      <select value={id} onChange={(e) => setId(e.target.value)}>
        {games.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
      </select>
      <MappingForm key={id} game={game} mapping={data.settings.mapping} save={save} />
    </section>
  );
}
