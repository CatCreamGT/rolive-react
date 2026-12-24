// Menandatangani status langganan milik pengguna yang login.
// Deploy dengan --no-verify-jwt: pengguna diperiksa di dalam fungsi ini.
const URL_BASE = Deno.env.get('SUPABASE_URL')!;
const PRIVATE_KEY = Deno.env.get('LICENSE_PRIVATE_KEY')!;

const bytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const b64 = (buf: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return reply(405, { message: 'Metode tidak didukung' });
  const authorization = req.headers.get('Authorization') ?? '';
  const headers = { apikey: req.headers.get('apikey') ?? '', Authorization: authorization };

  const me = await fetch(URL_BASE + '/auth/v1/user', { headers });
  if (!me.ok) return reply(401, { message: 'Sesi tidak valid' });
  const user = await me.json();

  // Dibaca dengan token pengguna, jadi tetap dibatasi RLS.
  const res = await fetch(URL_BASE + '/rest/v1/subscriptions?select=plan,expires_at&user_id=eq.' + user.id, { headers });
  if (!res.ok) return reply(502, { message: 'Gagal membaca langganan' });
  const [sub] = await res.json();

  const data = new TextEncoder().encode(JSON.stringify({
    uid: user.id,
    email: user.email,
    plan: sub ? sub.plan : '',
    expiresAt: sub ? Date.parse(sub.expires_at) : 0,
    issuedAt: Date.now(),
  }));
  const key = await crypto.subtle.importKey('pkcs8', bytes(PRIVATE_KEY), { name: 'Ed25519' }, false, ['sign']);
  const sig = await crypto.subtle.sign('Ed25519', key, data);
  return reply(200, { data: b64(data), sig: b64(sig) });
});
