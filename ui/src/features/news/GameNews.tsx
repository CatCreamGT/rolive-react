/* Location: ui/src/features/news/GameNews.tsx */
import { useEffect, useState } from 'react';
import auth from '../../../../core/auth.json';
import { t } from '../../core/i18n';
import type { AppData } from '../../core/types';
import '../../styles/news.css';

interface NewsItem {
    id: number; title: string; body: string; title_en: string | null; body_en: string | null;
    image_url: string | null; game_id: string | null; published_at: string;
}

interface Props { data: AppData; openGame: (id: string) => void }

export function GameNews({ data, openGame }: Props) {
    const [items, setItems] = useState<NewsItem[] | null>(null);
    const [failed, setFailed] = useState(false);
    const en = data.settings.voice.lang === 'en';

    useEffect(() => {
        const abort = new AbortController();
        fetch(`${auth.url}/rest/v1/game_news?select=*&order=published_at.desc&limit=50`, { headers: { apikey: auth.anonKey }, signal: abort.signal })
            .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
            .then(setItems)
            .catch(() => { if (!abort.signal.aborted) setFailed(true); });
        return () => abort.abort();
    }, []);

    if (failed) return <p className="empty" role="alert">{t('Berita gagal dimuat.')}</p>;
    if (!items) return <p className="empty">{t('Memuat…')}</p>;
    if (!items.length) return <p className="empty">{t('Belum ada berita.')}</p>;

    const day = (value: string) => new Date(value).toLocaleDateString(en ? 'en-US' : 'id-ID', { dateStyle: 'long' });
    const days = [...new Set(items.map((n) => day(n.published_at)))];

    return (
        <div className="news">
            {days.map((d) => (
                <section key={d}>
                    <h2 className="news-day">{d}</h2>
                    {items.filter((n) => day(n.published_at) === d).map((n) => {
                        const gameId = data.games.find((g) => g.id === n.game_id)?.id;
                        return (
                            <article key={n.id} className="card news-item">
                                {n.image_url && <img src={n.image_url} alt="" />}
                                <div>
                                    <strong>{(en && n.title_en) || n.title}</strong>
                                    <p>{(en && n.body_en) || n.body}</p>
                                    {gameId && <button type="button" className="btn" onClick={() => openGame(gameId)}>{t('Lihat game')}</button>}
                                </div>
                            </article>
                        );
                    })}
                </section>
            ))}
        </div>
    );
}
