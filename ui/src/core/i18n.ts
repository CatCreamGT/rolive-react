/* Location: ui/src/core/i18n.ts */
export type Lang = 'id' | 'en';
const EN: Record<string, string> = {
  'Apa yang baru': "What's new", Alat: 'Tools', 'Aksi & Event': 'Actions & Events', 'Gift dan aksi': 'Gifts & actions',
  'Suara & Tes': 'Voice & Test', Preferensi: 'Preferences', Paketku: 'My plan', Perangkat: 'Devices',
  'Undang dan dapat hadiah': 'Invite and get rewards', Berlangganan: 'Subscribe', Masuk: 'Sign in',
  'Panel kontrol untuk live kamu': 'Control panel for your live', 'Pesan tanpa batas': 'Unlimited messages',
  'Hubungkan TikTok LIVE': 'Connect TikTok LIVE', 'Masukkan username, lalu mulai live. Game dan alert langsung aktif.': 'Enter your username, then go live. Games and alerts start right away.',
  Hubungkan: 'Connect', Putuskan: 'Disconnect', 'Status TikTok': 'TikTok status', Penonton: 'Viewers', Viewers: 'Viewers',
  Terputus: 'Disconnected', 'Belum terhubung': 'Not connected', 'Penonton saat ini': 'Watching now', 'Total sesi ini': 'This session',
  'Game favorit': 'Favorite games', 'Sering dimainkan': 'Played often', 'Tambah favorit': 'Add favorite', 'Pilih dari daftar game': 'Pick from the game list',
  'Aktivitas live': 'Live activity', 'Terbaru di atas': 'Newest first', Mulai: 'Play',
  'Suara karakter': 'Character voices', Coba: 'Try', 'Simpan suara': 'Save voices', 'Pakai suara cadangan kalau gagal': 'Use a backup voice on failure',
  'Tes AI': 'AI test', 'Tes sekarang': 'Run test', Simulasi: 'Simulation', 'Kirim chat': 'Send chat', 'Kirim gift': 'Send gift',
};
let current: Lang = 'id';
export const setLang = (lang: Lang): void => { current = lang; };
/** Teks Indonesia menjadi kunci; yang belum diterjemahkan tampil apa adanya. */
export const t = (text: string): string => (current === 'en' ? EN[text] ?? text : text);
