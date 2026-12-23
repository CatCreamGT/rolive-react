/* Location: ui/src/core/useCore.ts */
import { useCallback, useEffect, useState } from 'react';
import { CONFIG } from './config';
import { t } from './i18n';
import { toast } from '../components/Toasts';
import type { AppData, AppSettings, FeedItem, Run, Save, ServerMessage, Status } from './types';

export async function api<T = unknown>(method: 'GET' | 'POST' | 'PUT', url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Permintaan gagal');
  return json as T;
}

export function useCore() {
  const [data, setData] = useState<AppData | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [likes, setLikes] = useState(0);

  const run = useCallback<Run>((task) => {
    return task().catch((e: Error) => toast('error', e.message));
  }, []);

  const save = useCallback<Save>((patch) => run(async () => {
    const settings = await api<AppSettings>('PUT', '/api/settings', patch);
    setData((d) => d && { ...d, settings });
    toast('ok', 'Tersimpan');
  }), [run]);

  useEffect(() => {
    let ws: WebSocket;
    let timer: number | undefined;
    let closed = false;
    let seq = 0;
    let before: string | undefined;
    const announce = (tk: Status['tiktok']) => {
      const now = tk?.state;
      if (before !== undefined && now !== before) {
        if (now === 'live') toast('ok', `${t('TikTok terhubung')}${tk?.username ? ` @${tk.username}` : ''}`);
        else if (now === 'reconnecting' && before === 'live') toast('warn', 'Koneksi terputus, menyambung ulang');
        else if (now === 'error') toast('error', tk?.detail ?? '', 'TikTok gagal terhubung');
        else if (now === 'idle' && before !== 'error') toast('info', 'TikTok diputuskan');
      }
      before = now;
    };
    const open = () => {
      ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
      ws.onopen = () => ws.send(JSON.stringify({ t: 'hello', game: '' }));
      ws.onmessage = ({ data: raw }) => {
        let m: ServerMessage;
        try { m = JSON.parse(String(raw)); } catch { return; }
        if (m.t === 'status') { announce(m.status.tiktok); setStatus(m.status); }
        if (m.t === 'license') run(async () => setData(await api<AppData>('GET', '/api/state')));
        if (m.t === 'update') {
          const patch = m.update;
          setData((d) => d && { ...d, update: { ...d.update, ...patch } });
        }
        if (m.t === 'event') {
          const ev = m.ev;
          if (ev.type === 'like') setLikes((n) => n + ev.count);
          setFeed((f) => [{ ...ev, key: ++seq }, ...f].slice(0, CONFIG.feedLimit));
        }
      };
      ws.onclose = () => { if (!closed) timer = window.setTimeout(open, CONFIG.reconnectMs); };
    };
    run(async () => setData(await api<AppData>('GET', '/api/state')));
    open();
    return () => { closed = true; clearTimeout(timer); ws.close(); };
  }, [run]);

  return { data, status, feed, likes, run, save };
}
