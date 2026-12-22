/* Location: ui/src/pages.tsx */
import { t } from './i18n';
import { useState, type ChangeEvent } from 'react';
import type { AiForm, AppData, Game, Mappings, Row, Save } from './types';

interface PageProps { data: AppData; save: Save }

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

export function Games({ data, favorites, toggle }: { data: AppData; favorites: string[]; toggle: (id: string) => void }) {
  if (!data.games.length) return <p className="empty">Belum ada game.</p>;
  return <div className="game-grid">{data.games.map((g) => <GameCard key={g.id} game={g} favorite={favorites.includes(g.id)} toggle={toggle} />)}</div>;
}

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
          <input value={rows[a.id].gift} placeholder="nama gift" onChange={(e) => edit(a.id, { gift: e.target.value })} />
          <input type="number" min="0" value={rows[a.id].minDiamonds} onChange={(e) => edit(a.id, { minDiamonds: Number(e.target.value) || 0 })} />
          <input type="checkbox" checked={rows[a.id].enabled} onChange={(e) => edit(a.id, { enabled: e.target.checked })} />
        </div>
      ))}
      <button className="btn primary" onClick={() => save({ mapping: { ...mapping, [game.id]: rows } })}>Simpan</button>
    </>
  );
}

export function Mapping({ data, save }: PageProps) {
  const games = data.games.filter((g) => g.type === 'web');
  const [id, setId] = useState(games[0]?.id);
  const game = games.find((g) => g.id === id);
  if (!game) return <p>Belum ada game.</p>;
  return (
    <section className="card">
      <select value={id} onChange={(e) => setId(e.target.value)}>
        {games.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
      </select>
      <MappingForm key={id} game={game} mapping={data.settings.mapping} save={save} />
    </section>
  );
}

export function Settings({ data, save }: PageProps) {
  const [ai, setAi] = useState<AiForm>({ provider: data.settings.ai.provider, model: data.settings.ai.model, endpoint: data.settings.ai.endpoint, apiKey: '' });
  const [euler, setEuler] = useState('');
  const set = (k: keyof AiForm) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setAi({ ...ai, [k]: e.target.value });
  return (
    <section className="card settings-form">
      <h3>AI</h3>
      <select value={ai.provider} onChange={set('provider')}>
        {['lokal', 'groq', 'custom'].map((p) => <option key={p}>{p}</option>)}
      </select>
      {ai.provider !== 'lokal' && <input value={ai.model} onChange={set('model')} placeholder="model" />}
      {ai.provider === 'custom' && <input value={ai.endpoint} onChange={set('endpoint')} placeholder="endpoint" />}
      {ai.provider !== 'lokal' && <input type="password" value={ai.apiKey} onChange={set('apiKey')} placeholder={data.settings.ai.hasApiKey ? 'key tersimpan' : 'API key'} />}
      <button className="btn primary" onClick={() => save({ ai })}>Simpan AI</button>
      <h3>Euler Stream</h3>
      <input type="password" value={euler} onChange={(e) => setEuler(e.target.value)} placeholder={data.settings.tiktok.hasSignApiKey ? 'key tersimpan' : 'API key (opsional)'} />
      <button disabled={!euler} onClick={() => save({ tiktok: { signApiKey: euler } }).then(() => setEuler(''))}>Simpan key</button>
    </section>
  );
}
