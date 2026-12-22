/* Location: ui/src/useCore.js */
import { useCallback, useEffect, useState } from 'react';
import { CONFIG } from './config';

export async function api(method, url, body) {
  const res = await fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Permintaan gagal');
  return json;
}

export function useCore() {
  const [data, setData] = useState(null);
  const [status, setStatus] = useState(null);
  const [feed, setFeed] = useState([]);
  const [error, setError] = useState('');
  const [likes, setLikes] = useState(0);

  const run = useCallback((task) => {
    setError('');
    return task().catch((e) => setError(e.message));
  }, []);

  const save = useCallback((patch) => run(async () => {
    const settings = await api('PUT', '/api/settings', patch);
    setData((d) => ({ ...d, settings }));
  }), [run]);

  useEffect(() => {
    let ws;
    let timer;
    let closed = false;
    let seq = 0;
    const open = () => {
      ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
      ws.onopen = () => ws.send(JSON.stringify({ t: 'hello', game: '' }));
      ws.onmessage = ({ data: raw }) => {
        let m;
        try { m = JSON.parse(raw); } catch { return; }
        if (m.t === 'status') setStatus(m.status);
        if (m.t === 'event') {
          if (m.ev.type === 'like') setLikes((n) => n + m.ev.count);
          setFeed((f) => [{ ...m.ev, key: ++seq }, ...f].slice(0, CONFIG.feedLimit));
        }
      };
      ws.onclose = () => { if (!closed) timer = setTimeout(open, CONFIG.reconnectMs); };
    };
    run(async () => setData(await api('GET', '/api/state')));
    open();
    return () => { closed = true; clearTimeout(timer); ws.close(); };
  }, [run]);

  return { data, status, feed, likes, error, run, save };
}
