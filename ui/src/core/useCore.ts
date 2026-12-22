/* Location: ui/src/core/useCore.ts */
import { useCallback, useEffect, useState } from 'react';
import { CONFIG } from './config';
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
  const [error, setError] = useState('');
  const [likes, setLikes] = useState(0);

  const run = useCallback<Run>((task) => {
    setError('');
    return task().catch((e: Error) => setError(e.message));
  }, []);

  const save = useCallback<Save>((patch) => run(async () => {
    const settings = await api<AppSettings>('PUT', '/api/settings', patch);
    setData((d) => d && { ...d, settings });
  }), [run]);

  useEffect(() => {
    let ws: WebSocket;
    let timer: number | undefined;
    let closed = false;
    let seq = 0;
    const open = () => {
      ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
      ws.onopen = () => ws.send(JSON.stringify({ t: 'hello', game: '' }));
      ws.onmessage = ({ data: raw }) => {
        let m: ServerMessage;
        try { m = JSON.parse(String(raw)); } catch { return; }
        if (m.t === 'status') setStatus(m.status);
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

  return { data, status, feed, likes, error, run, save };
}
