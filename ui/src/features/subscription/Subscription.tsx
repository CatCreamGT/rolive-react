/* Location: ui/src/features/subscription/Subscription.tsx */
import { useEffect, useState, type FormEvent } from 'react';
import { FaDiscord, FaPaypal, FaQrcode } from 'react-icons/fa6';
import plans from '../../../../core/plans.json';
import { toast } from '../../components/Toasts';
import { t } from '../../core/i18n';
import { api } from '../../core/useCore';
import type { AppData, Run } from '../../core/types';

const OPTIONS = [
    { id: 'monthly', name: 'Bulanan', period: '30 hari', note: 'Fleksibel, bayar per bulan' },
    { id: 'yearly', name: 'Tahunan', period: '365 hari', note: 'Hemat 25%' },
] as const;

const QRIS = Object.values(import.meta.glob('../../assets/qris.png', { eager: true, query: '?url', import: 'default' }))[0] as string | undefined;

interface Props { data: AppData; run: Run }

const LINK = { background: 'none', border: 0, color: 'inherit', textDecoration: 'underline', cursor: 'pointer' } as const;

function RedeemForm({ run }: { run: Run }) {
    const [code, setCode] = useState('');
    const [busy, setBusy] = useState(false);

    const redeem = (e: FormEvent) => {
        e.preventDefault();
        setBusy(true);
        run(async () => {
            await api('POST', '/api/license/redeem', { code });
            setCode('');
            toast('ok', t('Langganan aktif'));
        }).finally(() => setBusy(false));
    };

    return (
        <form onSubmit={redeem} style={{ display: 'grid', gap: 8 }}>
            <div style={{ display: 'flex', gap: 8 }}>
                <input className="field" style={{ flex: 1, minWidth: 0 }} aria-label={t('Kode voucher')} value={code} maxLength={15} placeholder="RL-XXXXXXXXXXXX" onChange={(e) => setCode(e.target.value.toUpperCase())} />
                <button className="btn primary" disabled={busy || !code.trim()}>{t(busy ? 'Memproses…' : 'Aktifkan')}</button>
            </div>
            <small>{t('Sisa masa aktif ditambahkan ke paket baru.')}</small>
        </form>
    );
}

const ACCENT = 'var(--accent)';
const MUTED = { opacity: 0.65, fontSize: 12 } as const;
const BOX = { display: 'flex', gap: 12, alignItems: 'flex-start', padding: 16, borderRadius: 12, border: '1px solid var(--line)', cursor: 'pointer', fontSize: 14, lineHeight: 1.5 } as const;
const CARDS = [
    { ...OPTIONS[1], icon: '∞', tagline: 'Paling hemat', unit: '/thn', best: true },
    { ...OPTIONS[0], icon: '★', tagline: 'Fleksibel, bayar per bulan', unit: '/bln', best: false },
];
const OLD_PRICE = { idr: 'Rp600.000', usd: 'US$48' };
const FEATURES = ['Termasuk game baru', 'Tanpa perpanjangan otomatis', 'Sisa hari tidak hangus'];

export function SubscribeModal({ data, run, close }: Props & { close: () => void }) {
    const [refund, setRefund] = useState(false);
    const [terms, setTerms] = useState(false);
    const [voucher, setVoucher] = useState(false);
    const lang = data.settings.voice.lang;
    const currency = lang === 'en' ? 'usd' : 'idr';
    const { paypal, discord } = plans.contacts;
    const agreed = refund && terms;
    const [qris, setQris] = useState<(typeof CARDS)[number] | null>(null);

    useEffect(() => {
        const key = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
        window.addEventListener('keydown', key);
        return () => window.removeEventListener('keydown', key);
    }, [close]);

    const pay = { display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center', cursor: agreed ? 'pointer' : 'not-allowed', opacity: agreed ? 1 : 0.55 } as const;

    return (
        <div style={{ position: 'fixed', inset: 0, zIndex: 40, display: 'grid', placeItems: 'center', background: 'rgba(0,0,0,.75)' }} onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
            <div className="card" role="dialog" aria-modal="true" aria-label={t('Berlangganan')} style={{ position: 'relative', width: 'min(672px, 94vw)', maxHeight: '94vh', overflowY: 'auto', scrollbarWidth: 'thin', scrollbarColor: 'var(--line) transparent', padding: 24, borderRadius: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <button data-free type="button" aria-label={t('Tutup')} onClick={close} style={{ position: 'absolute', top: 14, right: 18, background: 'none', border: 0, color: 'inherit', fontSize: 24, cursor: 'pointer' }}>×</button>
                <div aria-hidden="true" style={{ alignSelf: 'center', width: 48, height: 48, borderRadius: 12, display: 'grid', placeItems: 'center', background: 'var(--accent-bg)', color: ACCENT, fontSize: 24 }}>✦</div>
                <div style={{ textAlign: 'center', marginBottom: 12 }}>
                    <h2>{t('Aktifkan akses kamu')}</h2>
                    <p style={{ opacity: 0.7 }}>{t('Semua game terbuka selama langganan aktif.')}</p>
                </div>
                <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
                    {CARDS.map((o) => (
                        <section key={o.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, textAlign: 'center', padding: 20, borderRadius: 14, border: o.best ? `2px solid ${ACCENT}` : '1px solid var(--line)', background: o.best ? 'var(--panel)' : 'transparent' }}>
                            <div aria-hidden="true" style={{ width: 40, height: 40, borderRadius: 10, display: 'grid', placeItems: 'center', fontSize: 20, background: 'var(--accent-bg)', color: ACCENT }}>{o.icon}</div>
                            <strong>{t(o.name)}</strong>
                            <span style={{ ...MUTED, ...(o.best && { color: ACCENT, opacity: 1, fontWeight: 700 }) }}>{t(o.tagline)}</span>
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, margin: '8px 0' }}>
                                {o.best && <s style={MUTED}>{OLD_PRICE[currency]}</s>}
                                <span style={{ fontSize: 26, fontWeight: 800 }}>{plans.prices[o.id][currency]}</span>
                                <span style={MUTED}>{t(o.unit)}</span>
                            </div>
                            <div style={{ alignSelf: 'stretch', textAlign: 'left', display: 'grid', gap: 6, fontSize: 13 }}>
                                <span style={MUTED}>{t('Yang termasuk')}</span>
                                <span style={{ padding: '6px 8px', borderRadius: 8, background: 'var(--accent-bg)', color: ACCENT, fontWeight: 700 }}>🎮 {t('Semua game')}</span>
                                {FEATURES.map((f) => <span key={f}><span style={{ color: ACCENT }}>✓</span> {t(f)}</span>)}
                            </div>
                            <span style={{ ...MUTED, margin: '16px 0 4px' }}>{t('Bayar lewat PayPal, kirim bukti di Discord, lalu dapat kode.')}</span>
                            <div style={{ alignSelf: 'stretch', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                                {QRIS && lang !== 'en' && <button className="btn" type="button" disabled={!agreed} style={{ ...pay, gridColumn: '1 / -1' }} onClick={() => setQris(o)}><FaQrcode aria-hidden="true" />QRIS {plans.prices[o.id].idr}</button>}
                                <button className="btn primary" type="button" disabled={!agreed} style={pay} onClick={() => window.open(`${paypal}/${plans.prices[o.id].paypal}`, '_blank')}><FaPaypal aria-hidden="true" />PayPal {plans.prices[o.id].usd}</button>
                                <button className="btn" type="button" disabled={!agreed} style={pay} onClick={() => window.open(discord, '_blank')}><FaDiscord aria-hidden="true" />Discord</button>
                            </div>
                        </section>
                    ))}
                </div>
                <label style={BOX}>
                    <input type="checkbox" style={{ accentColor: ACCENT }} checked={refund} onChange={(e) => setRefund(e.target.checked)} />
                    <span>{t('Saya mau akses langsung dan setuju tidak bisa refund setelah kode dipakai.')}</span>
                </label>
                <label style={BOX}>
                    <input type="checkbox" style={{ accentColor: ACCENT }} checked={terms} onChange={(e) => setTerms(e.target.checked)} />
                    <span>{t('Saya paham ini produk digital. Sebagian game bisa membuat TikTok membatasi LIVE saya, dan itu bukan alasan refund.')}</span>
                </label>
                {!agreed && <p role="status" style={{ textAlign: 'center', color: '#f59e0b', fontSize: 13 }}>{t('Setujui ketentuan untuk lanjut')}</p>}
                <div style={{ display: 'flex', justifyContent: 'center', gap: 16 }}>
                    <button type="button" style={LINK} aria-expanded={voucher} onClick={() => setVoucher(!voucher)}>{t('Punya kode voucher?')}</button>
                </div>
                {voucher && <RedeemForm run={run} />}
                {qris && QRIS && (
                    <div role="dialog" aria-label="QRIS" style={{ position: 'fixed', inset: 0, zIndex: 41, display: 'grid', placeItems: 'center', background: 'rgba(0,0,0,.8)' }} onClick={(e) => { if (e.target === e.currentTarget) setQris(null); }}>
                        <div className="card" style={{ width: 'min(360px, 92vw)', maxHeight: '94vh', overflowY: 'auto', padding: 20, borderRadius: 16, display: 'grid', gap: 12, textAlign: 'center' }}>
                            <strong>{t(qris.name)} · {plans.prices[qris.id].idr}</strong>
                            <img src={QRIS} alt="QRIS" style={{ width: '100%', maxHeight: '55vh', objectFit: 'contain', background: '#fff', borderRadius: 12 }} />
                            <small>{t('Scan, bayar sesuai nominal, lalu kirim bukti di Discord.')}</small>
                            <button className="btn primary" type="button" style={pay} onClick={() => window.open(discord, '_blank')}><FaDiscord aria-hidden="true" />Discord</button>
                            <button className="btn" type="button" style={{ justifyContent: 'center' }} onClick={() => setQris(null)}>{t('Tutup')}</button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export function Subscription({ data, run }: Props) {
    const { license } = data;
    const locale = data.settings.voice.lang === 'en' ? 'en-US' : 'id-ID';
    const daysLeft = Math.max(0, Math.ceil((license.expiresAt - Date.now()) / 86_400_000));

    return (
        <section className="card gd-card" style={{ display: 'grid', gap: 12 }}>
            <p>{license.active
                ? `${t(license.plan === 'yearly' ? 'Tahunan' : 'Bulanan')} · ${t('aktif sampai')} ${new Date(license.expiresAt).toLocaleDateString(locale, { dateStyle: 'long' })}`
                : t('Gratis')}</p>
            {license.active && (
                <p style={{ fontSize: 26, fontWeight: 800, color: daysLeft <= 7 ? '#f59e0b' : 'var(--accent)' }}>
                    {daysLeft} <span style={{ fontSize: 14, fontWeight: 600 }}>{t('hari tersisa')}</span>
                </p>
            )}
            {license.active && daysLeft <= 7 && <p role="status">{t('Langganan hampir habis. Perpanjang supaya game tetap terbuka.')}</p>}
            <div className="gd-actions">
                <button className="btn primary" onClick={() => window.dispatchEvent(new Event('rolive:subscribe'))}>{t('Lihat paket')}</button>
            </div>
            <RedeemForm run={run} />
        </section>
    );
}