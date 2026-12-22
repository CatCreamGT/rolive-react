/* Location: ui/src/features/alerts/Alerts.tsx */
import { useEffect } from 'react';
import { t } from '../../core/i18n';
import { clearNotes, setViewing, useNotes } from './store';

export function Alerts() {
  const notes = useNotes();
  useEffect(() => { setViewing(true); return () => setViewing(false); }, []);
  return (
    <div className="tool-page">
      <div className="alert-head"><h2>{t('Notifikasi')}</h2><button className="alert-clear" onClick={clearNotes}>{t('Hapus semua')}</button></div>
      {!notes.length ? <p className="alert-empty">{t('Belum ada notifikasi.')}</p> : (
        <div className="alert-list">
          {notes.map((n) => (
            <div key={n.id} className={n.read ? 'alert-card' : 'alert-card unread'}>
              <strong>{n.title}</strong>
              {n.text && <p className="alert-text">{n.text}</p>}
              <small>{new Date(n.time).toLocaleString()}</small>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
