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
  Berhasil: 'Success', Gagal: 'Failed', Tersimpan: 'Saved', Tutup: 'Close', 'Memuat…': 'Loading…', 'Fitur ini masih dalam pengembangan.': 'This feature is still in development.',
  'Memeriksa…': 'Checking…', Mengunduh: 'Downloading', Pasang: 'Install', terbaru: 'latest', 'Update gagal, coba lagi': 'Update failed, try again',
  'update hanya di app terpasang': 'updates need the installed app', 'mulai mengikuti': 'started following', kirim: 'sent',
  'Belum ada aktivitas. Hubungkan TikTok Live kamu untuk mulai.': 'No activity yet. Connect your TikTok Live to start.',
  'nama gift': 'gift name', Simpan: 'Save', 'Belum ada game.': 'No games yet.', 'Simpan AI': 'Save AI', 'Simpan key': 'Save key',
  'key tersimpan': 'key saved', 'API key (opsional)': 'API key (optional)',
  Perhatian: 'Heads up', 'TikTok terhubung': 'TikTok connected', 'Koneksi terputus, menyambung ulang': 'Connection lost, reconnecting',
  'TikTok gagal terhubung': 'TikTok connection failed', 'TikTok diputuskan': 'TikTok disconnected', 'Isi username TikTok dulu': 'Enter a TikTok username first',
  'Sudah versi terbaru': 'You are on the latest version', 'Mode lokal aktif.': 'Local mode is active.',
  Notifikasi: 'Notifications', 'Hapus semua': 'Clear all', 'Belum ada notifikasi.': 'No notifications yet.',
  'Update siap dipasang': 'Update ready to install', 'Update tersedia': 'Update available', 'Game baru': 'New game',
  Keluar: 'Sign out', Verifikasi: 'Verify', 'Kirim kode': 'Send code', 'Tempel kode': 'Paste code',
  'Memproses…': 'Processing…', 'Kode dari email': 'Code from email', 'Ganti email / kirim ulang': 'Change email / resend',
  'Gagal, coba lagi.': 'Something went wrong, try again.',
  'Kami hanya mengirim kode ke email kamu, bukan meminta password atau data lainnya.': 'We only send a code to your email. We never ask for your password or other data.',
  'Pengaturan game': 'Game settings', 'Kembalikan bawaan': 'Reset to defaults', 'Mulai game': 'Start game', 'Buka overlay TikTok': 'Open TikTok overlay',
  'Salin link OBS': 'Copy OBS link', 'Link overlay disalin': 'Overlay link copied', 'Gagal menyalin link': 'Could not copy the link', Games: 'Games',
  Deskripsi: 'Description', Versi: 'Version', Layar: 'Screen', 'Aksi dan gift': 'Actions and gifts', 'Game ini belum punya pengaturan.': 'This game has no settings yet.',
  'Perubahan belum disimpan': 'Unsaved changes', Aktif: 'On', 'Simpan pengaturan': 'Save settings', 'Simpan gift': 'Save gifts',
  'Pengaturan baru dipakai game yang sedang jalan setelah disimpan.': 'A running game picks up changes as soon as you save.',
};
let current: Lang = 'id';
export const setLang = (lang: Lang): void => { current = lang; };
/** Teks Indonesia menjadi kunci; yang belum diterjemahkan tampil apa adanya. */
export const t = (text: string): string => (current === 'en' ? EN[text] ?? text : text);