/* Location: ui/src/features/settings/Settings.tsx */
import { useState, type ChangeEvent } from 'react';
import { t } from '../../core/i18n';
import type { AiForm, AppData, Save } from '../../core/types';

interface PageProps { data: AppData; save: Save }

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
      {ai.provider !== 'lokal' && <input type="password" value={ai.apiKey} onChange={set('apiKey')} placeholder={data.settings.ai.hasApiKey ? t('key tersimpan') : 'API key'} />}
      <button className="btn primary" onClick={() => save({ ai })}>{t('Simpan AI')}</button>
      <h3>Euler Stream</h3>
      <input type="password" value={euler} onChange={(e) => setEuler(e.target.value)} placeholder={data.settings.tiktok.hasSignApiKey ? t('key tersimpan') : t('API key (opsional)')} />
      <button disabled={!euler} onClick={() => save({ tiktok: { signApiKey: euler } }).then(() => setEuler(''))}>{t('Simpan key')}</button>
    </section>
  );
}
