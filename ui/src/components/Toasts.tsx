/* Location: ui/src/components/Toasts.tsx */
import { useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import { t } from '../core/i18n';
import { CONFIG } from '../core/config';

type Kind = 'ok' | 'info' | 'error' | 'warn' | 'bell';
interface ToastItem { id: number; kind: Kind; text: string; title?: string }

const TITLE: Record<Kind, string> = { ok: 'Berhasil', info: 'Info', error: 'Gagal', warn: 'Perhatian', bell: 'Notifikasi' };
const line = { fill: 'none', stroke: '#fff', strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const ICON: Record<Kind, ReactNode> = {
  ok: <><circle cx="12" cy="12" r="11" fill="#22c55e" /><path d="M7 12.5l3.2 3.2L17 8.8" {...line} /></>,
  info: <><circle cx="12" cy="12" r="11" fill="#2f7bff" /><path d="M12 11v6" {...line} /><circle cx="12" cy="7.6" r="1.4" fill="#fff" /></>,
  warn: <><path d="M12 2.8l9.6 17.2H2.4z" fill="#f5b21b" stroke="#f5b21b" strokeWidth="2" strokeLinejoin="round" /><path d="M12 9.6v4.6" {...line} /><circle cx="12" cy="17.2" r="1.25" fill="#fff" /></>,
  bell: <><path d="M12 2.5a6 6 0 00-6 6c0 5-2 6.5-2 7.5h16c0-1-2-2.5-2-7.5a6 6 0 00-6-6z" fill="#8b5cf6" /><path d="M9.8 18.4a2.4 2.4 0 004.4 0z" fill="#8b5cf6" /></>,
  error: <><circle cx="12" cy="12" r="11" fill="#ef4444" /><path d="M8.5 8.5l7 7M15.5 8.5l-7 7" {...line} /></>,
};

let items: ToastItem[] = [];
let seq = 0;
const listeners = new Set<() => void>();
const set = (next: ToastItem[]) => { items = next; listeners.forEach((l) => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** Menampilkan toast; toast lama dengan isi yang sama diganti. */
export function toast(kind: Kind, text: string, title?: string): void {
  const rest = items.filter((i) => i.kind !== kind || i.text !== text);
  set([...rest, { id: ++seq, kind, text: text.slice(0, 220), title }].slice(-CONFIG.toastLimit));
}

function Toast({ item }: { item: ToastItem }) {
  const [leaving, setLeaving] = useState(false);
  const style = { '--life': `${CONFIG.toastLife[item.kind]}ms` } as CSSProperties;
  return (
    <div
      className={`toast t-${item.kind}${leaving ? ' leaving' : ''}`}
      role={item.kind === 'error' ? 'alert' : 'status'}
      style={style}
      onAnimationEnd={(e) => { if (e.animationName === 't-out') set(items.filter((i) => i.id !== item.id)); }}
    >
      <span className="t-ic"><svg viewBox="0 0 24 24" aria-hidden="true">{ICON[item.kind]}</svg></span>
      <span className="t-sep" />
      <div className="t-body"><strong>{t(item.title ?? TITLE[item.kind])}</strong><p>{t(item.text)}</p></div>
      <button type="button" className="t-x" aria-label={t('Tutup')} onClick={() => setLeaving(true)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
      {/* Bar waktu: berhenti saat di-hover, habis berarti toast ditutup. */}
      <i className="t-time" onAnimationEnd={(e) => { e.stopPropagation(); setLeaving(true); }} />
    </div>
  );
}

export function Toasts() {
  const list = useSyncExternalStore(subscribe, () => items);
  return <div id="toasts" aria-live="polite">{list.map((i) => <Toast key={i.id} item={i} />)}</div>;
}
