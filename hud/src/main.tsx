import { useState, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { Icon, type IconName } from './Icon';
import './hud.css';

type Chip = { id: string; label: string; icon: IconName; value?: string | number; tone?: string };
type Button = { id: string; label: string; icon: IconName; color?: 'red' | 'green' | 'purple' | 'orange'; on?: boolean; image?: string; onClick: () => void };
type Note = { key: number; kind: string; head: string; text?: string };
type Streamer = { name: string; avatar?: string } | null;
type Config = { chips: Chip[]; buttons: Button[]; placeholder: string; onSubmit: (text: string) => void };
type State = { chips: Chip[]; buttons: Button[]; notes: Note[]; streamer: Streamer };

function create(cfg: Config) {
  let state: State = { chips: cfg.chips, buttons: cfg.buttons, notes: [], streamer: null };
  let seq = 0;
  const subs = new Set<() => void>();
  const patch = (p: Partial<State>) => { state = { ...state, ...p }; subs.forEach((f) => f()); };
  const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

  function Hud() {
    const s = useSyncExternalStore(subscribe, () => state);
    const [text, setText] = useState('');
    return (
      <>
        <div className="hud top">
          <div className="chips">
            {s.chips.map((c) => (
              <span key={c.id} className={`chip ${c.tone ?? ''}`}><Icon name={c.icon} />{c.label}<b>{c.value}</b></span>
            ))}
            {s.streamer && (
              <span className="chip">
                {s.streamer.avatar && <img src={s.streamer.avatar} alt="" referrerPolicy="no-referrer" />}
                {s.streamer.name}
              </span>
            )}
          </div>
        </div>
        <div className="hud log">
          <ul aria-live="polite">
            {s.notes.map((n) => (
              <li key={n.key} className={n.kind}><span className="tagc">{n.head}</span>{n.text && <q>{n.text}</q>}</li>
            ))}
          </ul>
        </div>
        <div className="hud dock">
          <div className="row">
            {s.buttons.map((b) => (
              <button key={b.id} type="button" aria-pressed={b.on} onClick={b.onClick}
                className={`btn ${b.color ? 'c-' + b.color : ''} ${b.on ? 'on' : ''}`}>
                {b.image
                  ? <img className="hi" src={b.image} alt="" referrerPolicy="no-referrer" onError={() => patch({ buttons: state.buttons.map((x) => (x.id === b.id ? { ...x, image: undefined } : x)) })} />
                  : <Icon name={b.icon} />}{b.label}
              </button>
            ))}
          </div>
          <form className="row" autoComplete="off" onSubmit={(e) => {
            e.preventDefault();
            const v = text.trim();
            if (v) { cfg.onSubmit(v); setText(''); }
          }}>
            <input className="field" maxLength={120} placeholder={cfg.placeholder} value={text} onChange={(e) => setText(e.target.value)} />
            <button className="btn" type="submit">Kirim</button>
          </form>
        </div>
      </>
    );
  }

  const host = document.createElement('div');
  host.style.display = 'contents';
  const app = document.getElementById('app')!;
  app.appendChild(host);
  document.body.classList.add('rl-hud');
  flushSync(() => createRoot(host).render(<Hud />));

  return {
    set(id: string, value: string | number, tone = '') {
      const old = state.chips.find((c) => c.id === id);
      if (!old || (old.value === value && old.tone === tone)) return;
      patch({ chips: state.chips.map((c) => (c.id === id ? { ...c, value, tone } : c)) });
    },
    button(id: string, p: Partial<Button>) {
      patch({ buttons: state.buttons.map((b) => (b.id === id ? { ...b, ...p } : b)) });
    },
    notify(kind: string, head: string, text?: string) {
      patch({ notes: [{ key: ++seq, kind, head, text }, ...state.notes].slice(0, 5) });
    },
    streamer(streamer: Streamer) { patch({ streamer }); },
    gifts(list: { name: string; image?: string }[] = []) {
      patch({ buttons: state.buttons.map((b) => {
        const g = list.find((x) => `gift ${x.name}`.toLowerCase() === b.label.toLowerCase());
        return g?.image ? { ...b, image: g.image } : b;
      }) });
    },
    dockRow: () => host.querySelector('.dock .row') as HTMLElement,
    top: () => host.querySelector('.hud.top') as HTMLElement,
    log: () => host.querySelector('.hud.log') as HTMLElement,
  };
}
(window as unknown as { RoLiveHUD: { create: typeof create } }).RoLiveHUD = { create };
