/* Location: ui/src/features/tools/Tools.tsx */
import { toast } from '../../components/Toasts';
import { t } from '../../core/i18n';
import { useState, type FormEvent } from 'react';
import { api } from '../../core/useCore';
import type { AppData, Run, Save } from '../../core/types';

let audio: AudioContext | null = null;
let playing: AudioBufferSourceNode | null = null;

/** Memutar contoh suara; suara sebelumnya dihentikan. */
async function preview(preset: string, text: string): Promise<void> {
  audio ??= new AudioContext();
  await audio.resume();
  const res = await fetch('/api/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ preset, text }) });
  if (!res.ok) throw new Error((await res.json()).error ?? 'Suara gagal dibuat');
  const buffer = await audio.decodeAudioData(await res.arrayBuffer());
  playing?.stop();
  playing = audio.createBufferSource();
  playing.buffer = buffer;
  playing.connect(audio.destination);
  playing.start();
}

function Voice({ data, save, run }: { data: AppData; save: Save; run: Run }) {
  const { voice } = data.settings;
  const lang = voice.lang ?? 'id';
  const [roles, setRoles] = useState<Record<string, string>>(voice.roles ?? {});
  const [fallback, setFallback] = useState(voice.fallback !== false);
  const presets = data.voiceCatalog.presets.filter((p) => p.lang === lang);
  // Peran bawaan ditambah peran khusus yang diminta game.
  const list = [...data.voiceCatalog.roles];
  data.games.flatMap((g) => g.capabilities?.voicePresets ?? []).forEach((id) => {
    if (!list.some((r) => r.id === id)) list.push({ id, label: id, defs: {} });
  });
  const chosen = list.map((r) => {
    const saved = presets.find((p) => p.id === roles[r.id]);
    return { ...r, preset: saved?.id ?? r.defs[lang] ?? (lang === 'en' ? 'guy' : 'ardi') };
  });
  return (
    <section className="card tool">
      <h3>{t('Suara karakter')}</h3>
      {chosen.map((r) => {
        const label = (lang === 'en' && r.labelEn) || r.label;
        return (
          <div className="voice-row" key={r.id}>
            <span>{label}</span>
            <select aria-label={label} value={r.preset} onChange={(e) => setRoles({ ...roles, [r.id]: e.target.value })}>
              {presets.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
            <button type="button" className="btn" onClick={() => run(() => preview(r.preset, lang === 'en' ? `Hello, this is the voice of the ${label}.` : `Halo, ini suara ${label}.`))}>{t('Coba')}</button>
          </div>
        );
      })}
      <label><input type="checkbox" checked={fallback} onChange={(e) => setFallback(e.target.checked)} /> Pakai suara cadangan kalau gagal</label>
      <button className="btn primary" onClick={() => save({ voice: { lang, fallback, roles: Object.fromEntries(chosen.map((r) => [r.id, r.preset])) } })}>{t('Simpan suara')}</button>
    </section>
  );
}

function Simulate({ run }: { run: Run }) {
  const [user, setUser] = useState('penonton1');
  const [message, setMessage] = useState('');
  const [gift, setGift] = useState('Rose');
  const [diamonds, setDiamonds] = useState(1);
  const send = (event: object) => run(() => api('POST', '/api/simulate', { senderUid: user, sender: user, ...event }));
  const chat = (e: FormEvent) => {
    e.preventDefault();
    if (message.trim()) send({ type: 'chat', message }).then(() => setMessage(''));
  };
  return (
    <section className="card tool">
      <h3>{t('Simulasi')}</h3>
      <input aria-label="Nama penonton" value={user} onChange={(e) => setUser(e.target.value)} />
      <form className="row" onSubmit={chat}>
        <input value={message} onChange={(e) => setMessage(e.target.value)} placeholder="pesan chat" />
        <button className="btn">{t('Kirim chat')}</button>
      </form>
      <div className="row">
        <input aria-label="Nama gift" value={gift} onChange={(e) => setGift(e.target.value)} />
        <input aria-label="Diamond" type="number" min="1" value={diamonds} onChange={(e) => setDiamonds(Number(e.target.value) || 1)} />
        <button type="button" className="btn" onClick={() => send({ type: 'gift', giftName: gift, diamonds, count: 1, isFinal: true })}>{t('Kirim gift')}</button>
      </div>
    </section>
  );
}

export function Tools({ data, save, run }: { data: AppData; save: Save; run: Run }) {
  const [reply, setReply] = useState('');
  const testAi = () => {
    setReply('Menunggu AI…');
    run(async () => {
      try {
        const r = await api<{ text: string }>('POST', '/api/ai/test', {});
        setReply(r.text || 'Mode lokal aktif.');
        toast('info', r.text || 'Mode lokal aktif.', 'Tes AI');
      } catch (e) {
        setReply('');
        throw e;
      }
    });
  };
  return (
    <div className="tools">
      <Voice data={data} save={save} run={run} />
      <section className="card tool">
        <h3>{t('Tes AI')}</h3>
        <button className="btn" onClick={testAi}>{t('Tes sekarang')}</button>
        {reply && <p role="status">{reply}</p>}
      </section>
      <Simulate run={run} />
    </div>
  );
}
