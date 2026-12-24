/* Location: ui/src/features/games/GameDetail.tsx */
import { useState } from 'react';
import { t } from '../../core/i18n';
import { toast } from '../../components/Toasts';
import { Icon } from '../../components/Icon';
import type { AppData, Game, GameSetting, GameValues, Mappings, Row, Save } from '../../core/types';
import { gameUrl, subscribe } from './GameCard';
import '../../styles/gamedetail.css';

interface Props { game: Game; data: AppData; favorite: boolean; toggle: (id: string) => void; save: Save; back: () => void }

const initial = (defs: GameSetting[], saved?: GameValues): GameValues =>
  Object.fromEntries(defs.map((d) => [d.id, saved?.[d.id] ?? d.default]));

function Field({ def, value, set }: { def: GameSetting; value: number | boolean | string; set: (v: number | boolean | string) => void }) {
  const id = `gs-${def.id}`;
  if (def.type === 'boolean') {
    return (
      <div className="gs-row">
        <label htmlFor={id}>{t(def.label)}</label>
        <input id={id} type="checkbox" role="switch" checked={value === true} onChange={(e) => set(e.target.checked)} />
      </div>
    );
  }
  return (
    <div className="gs-field">
      <label htmlFor={id}>{t(def.label)}</label>
      {def.type === 'select' ? (
        <select id={id} value={String(value)} onChange={(e) => set(e.target.value)}>
          {def.options?.map((o) => <option key={o.value} value={o.value}>{t(o.label)}</option>)}
        </select>
      ) : (
        <input id={id} type="number" min={def.min} max={def.max} step={def.step} value={Number(value)} onChange={(e) => set(e.target.value === '' ? def.default : Number(e.target.value))} />
      )}
      {def.hint && <small>{t(def.hint)}</small>}
    </div>
  );
}

function SettingsCard({ game, saved, save }: { game: Game; saved?: GameValues; save: Save }) {
  const defs = game.settings ?? [];
  const [vals, setVals] = useState<GameValues>(() => initial(defs, saved));
  const base = initial(defs, saved);
  const dirty = defs.some((d) => vals[d.id] !== base[d.id]);
  return (
    <section className="card gd-card">
      <h2><Icon id="gear" />{t('Pengaturan game')}</h2>
      <div className="gs-grid">
        {defs.map((d) => <Field key={d.id} def={d} value={vals[d.id]} set={(v) => setVals((x) => ({ ...x, [d.id]: v }))} />)}
      </div>
      <div className="gd-actions">
        <button className="btn primary" onClick={() => save({ gameSettings: { [game.id]: vals } })}>{t('Simpan pengaturan')}</button>
        <button className="btn" onClick={() => setVals(initial(defs))}>{t('Kembalikan bawaan')}</button>
        {dirty && <small className="gd-dirty">{t('Perubahan belum disimpan')}</small>}
      </div>
      <small className="gd-note">{t('Pengaturan baru dipakai game yang sedang jalan setelah disimpan.')}</small>
    </section>
  );
}

function GiftsCard({ game, mapping, save }: { game: Game; mapping: Mappings; save: Save }) {
  const [rows, setRows] = useState<Record<string, Row>>(() => Object.fromEntries(game.actions.map((a) => [a.id, {
    ...(mapping[game.id]?.[a.id] ?? { gift: a.default.gift, minDiamonds: a.default.minDiamonds, enabled: true }),
  }])));
  const edit = (id: string, patch: Partial<Row>) => setRows((r) => ({ ...r, [id]: { ...r[id], ...patch } }));
  return (
    <section className="card gd-card">
      <h2><Icon id="gift" />{t('Aksi dan gift')}</h2>
      {game.actions.map((a) => (
        <div className="gd-gift" key={a.id}>
          <span className="gd-gift-name">{t(a.label)}</span>
          <input aria-label={`${t(a.label)}: ${t('nama gift')}`} value={rows[a.id].gift} placeholder={t('nama gift')} onChange={(e) => edit(a.id, { gift: e.target.value })} />
          <input aria-label={`${t(a.label)}: diamond`} type="number" min="0" value={rows[a.id].minDiamonds} onChange={(e) => edit(a.id, { minDiamonds: Number(e.target.value) || 0 })} />
          <input aria-label={`${t(a.label)}: ${t('Aktif')}`} type="checkbox" role="switch" checked={rows[a.id].enabled} onChange={(e) => edit(a.id, { enabled: e.target.checked })} />
        </div>
      ))}
      <div className="gd-actions"><button className="btn primary" onClick={() => save({ mapping: { ...mapping, [game.id]: rows } })}>{t('Simpan gift')}</button></div>
    </section>
  );
}

export function GameDetail({ game: g, data, favorite, toggle, save, back }: Props) {
  const url = gameUrl(g);
  const overlay = g.type === 'web' ? `${location.origin}${url}?overlay=1` : '';
  const copy = () => navigator.clipboard.writeText(overlay).then(() => toast('ok', t('Link overlay disalin')), () => toast('error', t('Gagal menyalin link')));
  return (
    <div className="gd">
      <nav className="gd-crumb" aria-label="breadcrumb">
        <button className="gd-back" onClick={back}><Icon id="chev" />{t('Games')}</button><span>/</span><strong>{g.name}</strong>
      </nav>
      <section className="card gd-hero">
        <div className="gd-banner">
          {g.thumb ? <img src={`/games/${g.id}/${g.thumb}`} alt="" /> : <span className="initial">{g.name[0]}</span>}
          <button type="button" className="star" aria-label="Favorit" aria-pressed={favorite} onClick={() => toggle(g.id)}>★</button>
        </div>
        <div className="gd-info">
          <h2>{g.name}</h2>
          <p className="gd-sub">{t('Versi')} {g.version}{g.aspect ? ` · ${t('Layar')} ${g.aspect}` : ''}</p>
          {!!g.tags?.length && <div className="gd-tags">{g.tags.map((x) => <span key={x}>{t(x)}</span>)}</div>}
          <p className="gd-desc">{t(g.description)}</p>
          {g.locked ? (
            <div className="gd-actions"><button className="btn primary" onClick={subscribe}><Icon id="lock" />{t('Berlangganan untuk main')}</button></div>
          ) : (
            <div className="gd-actions">
              <button className="btn primary" disabled={!url} onClick={() => window.open(url, '_blank')}>{t('Mulai game')}</button>
              {overlay && <button className="btn" onClick={() => window.open(`${url}?overlay=1`, '_blank')}>{t('Buka overlay TikTok')}</button>}
              {overlay && <button className="btn" onClick={copy}><Icon id="link" />{t('Salin link OBS')}</button>}
            </div>
          )}
        </div>
      </section>
      {!!g.settings?.length && <SettingsCard key={`${g.id}:${JSON.stringify(data.settings.gameSettings?.[g.id] ?? {})}`} game={g} saved={data.settings.gameSettings?.[g.id]} save={save} />}
      {g.type === 'web' && !!g.actions.length && <GiftsCard game={g} mapping={data.settings.mapping} save={save} />}
    </div>
  );
}
