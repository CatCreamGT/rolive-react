/* Location: ui/src/features/auth/AuthGate.tsx */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Icon } from '../../components/Icon';
import { t } from '../../core/i18n';
import { api } from '../../core/useCore';
import type { AppData } from '../../core/types';
import auth from '../../../../core/auth.json';
import '../../styles/account.css';

const STORE = 'rolive.auth';
const LENGTH = 8;

const digits = (value: string) => value.replace(/\D/g, '').slice(0, LENGTH);

async function call(path: string, body: object) {
    const res = await fetch(`${auth.url}/auth/v1/${path}`, {
        method: 'POST',
        headers: { apikey: auth.anonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.msg || data.error_description || t('Gagal, coba lagi.'));
    return data;
}

const Session = createContext({ email: '', logout: () => { } });

const storedEmail = (): string => {
    try {
        return JSON.parse(localStorage.getItem(STORE) || '{}').email ?? '';
    } catch {
        return '';
    }
};

export function Account({ onLogin }: { onLogin: () => void }) {
    const { email, logout } = useContext(Session);
    const [open, setOpen] = useState(false);
    const [days, setDays] = useState(0);

    if (!email) return <button className="ghost" onClick={onLogin}><Icon id="login" /><span>{t('Masuk')}</span></button>;

    const name = email.split('@')[0];
    const avatar = <span className="acc-avatar">{email[0].toUpperCase()}</span>;

    const toggle = () => {
        setOpen(!open);
        if (open) return;
        api<AppData>('GET', '/api/state')
            .then(({ license }) => setDays(license.active ? Math.ceil((license.expiresAt - Date.now()) / 86_400_000) : 0))
            .catch(() => { });
    };

    return (
        <div className="menu" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
            <button className="ghost acc-chip" aria-expanded={open} onClick={toggle}>
                {avatar}
                <span className="hide-s">{name}</span>
                <svg className="acc-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
            </button>
            <div className={open ? 'pop open acc-pop' : 'pop acc-pop'} role="menu">
                <div className="acc-head">
                    {avatar}
                    <div>
                        <span><strong>{name}</strong></span>
                        <span><small>{email}</small></span>
                    </div>
                </div>
                <button className="acc-item acc-sub" role="menuitem" onClick={() => { setOpen(false); window.dispatchEvent(new Event('rolive:subscribe')); }}>
                    <Icon id="spark" />
                    {t(days > 0 ? 'Langganan aktif' : 'Berlangganan')}
                    <small>{days > 0 ? `${days} ${t('hari tersisa')}` : t('Buka semua game')}</small>
                </button>
                <div className="acc-line" />
                <button className="acc-item acc-out" role="menuitem" onClick={() => { setOpen(false); logout(); }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                        <path d="M16 17l5-5-5-5" />
                        <path d="M21 12H9" />
                    </svg>
                    {t('Keluar')}
                </button>
            </div>
        </div>
    );
}

export function AuthGate({ children }: { children: ReactNode }) {
    const [user, setUser] = useState(storedEmail);
    const authed = !!user;
    const [open, setOpen] = useState(false);
    const [sent, setSent] = useState(false);
    const [email, setEmail] = useState('');
    const [code, setCode] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        const sync = async () => {
            let saved: { email?: string; refresh?: string };
            try { saved = JSON.parse(localStorage.getItem(STORE) || '{}'); } catch { return; }
            if (!saved.email) return;
            if (saved.refresh) {
                localStorage.setItem(STORE, JSON.stringify({ email: saved.email }));
                await api('POST', '/api/license/session', { refreshToken: saved.refresh }).catch(() => { });
            }
            const { license } = await api<AppData>('GET', '/api/state');
            if (!license.signedIn) {
                localStorage.removeItem(STORE);
                setUser('');
            }
        };
        sync().catch(() => { });
    }, []);

    const run = async (task: () => Promise<void>) => {
        setBusy(true);
        setError('');
        try {
            await task();
        } catch (e) {
            setError((e as Error).message);
        }
        setBusy(false);
    };

    const send = () => run(async () => {
        await call('otp', { email: email.trim(), create_user: true });
        setSent(true);
    });

    const verify = () => run(async () => {
        const data = await call('verify', { type: 'email', email: email.trim(), token: code });
        await api('POST', '/api/license/session', { refreshToken: data.refresh_token });
        localStorage.setItem(STORE, JSON.stringify({ email: data.user.email }));
        setUser(data.user.email);
        setOpen(false);
    });

    const paste = () => run(async () => {
        setCode(digits(await navigator.clipboard.readText()));
    });

    const reset = () => {
        setSent(false);
        setCode('');
        setError('');
    };

    const logout = () => {
        localStorage.removeItem(STORE);
        api('POST', '/api/license/logout', {}).catch(() => { });
        setUser('');
        setEmail('');
        reset();
    };

    const ready = sent ? code.length === LENGTH : !!email.trim();

    return (
        <Session.Provider value={{ email: user, logout }}>
            <div
                style={{ display: 'contents' }}
                onClickCapture={(e) => {
                    if (authed || (e.target as Element).closest('[data-free]')) return;
                    e.preventDefault();
                    e.stopPropagation();
                    setOpen(true);
                }}
            >
                {children}
            </div>
            {open && !authed && (
                <div
                    style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'grid', placeItems: 'center', background: 'rgba(0,0,0,.6)' }}
                    onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}
                >
                    <div className="card" role="dialog" aria-modal="true" style={{ position: 'relative', width: 'min(360px, 90vw)', padding: 24, display: 'grid', gap: 12 }}>
                        <button type="button" aria-label={t('Tutup')} onClick={() => setOpen(false)} style={{ position: 'absolute', top: 12, right: 14, background: 'none', border: 0, color: 'inherit', fontSize: 22, cursor: 'pointer' }}>×</button>
                        <h2>{t('Masuk')}</h2>
                        <p>{t('Kami hanya mengirim kode ke email kamu, bukan meminta password atau data lainnya.')}</p>
                        <input type="email" placeholder="Email" value={email} disabled={sent} onChange={(e) => setEmail(e.target.value)} />
                        {sent && (
                            <>
                                <label style={{ position: 'relative', display: 'flex', gap: 6, justifyContent: 'center' }}>
                                    {Array.from({ length: LENGTH }, (_, i) => (
                                        <span key={i} style={{ width: 30, height: 40, display: 'grid', placeItems: 'center', borderRadius: 6, border: '1px solid currentColor', fontFamily: 'monospace', fontSize: 22 }}>{code[i] ?? ''}</span>
                                    ))}
                                    <input aria-label={t('Kode dari email')} autoFocus inputMode="numeric" value={code} onChange={(e) => setCode(digits(e.target.value))} style={{ position: 'absolute', inset: 0, width: '100%', opacity: 0 }} />
                                </label>
                                <button className="ghost" type="button" disabled={busy} onClick={paste}>{t('Tempel kode')}</button>
                            </>
                        )}
                        {error && <p role="alert">{error}</p>}
                        <button type="button" disabled={busy || !ready} onClick={sent ? verify : send} style={{ background: '#16a34a', color: '#fff', border: 0, borderRadius: 8, padding: '10px 16px', fontWeight: 700, cursor: 'pointer', opacity: busy || !ready ? 0.5 : 1 }}>
                            {t(busy ? 'Memproses…' : sent ? 'Verifikasi' : 'Kirim kode')}
                        </button>
                        {sent && <button className="ghost" type="button" disabled={busy} onClick={reset}>{t('Ganti email / kirim ulang')}</button>}
                    </div>
                </div>
            )}
        </Session.Provider>
    );
}