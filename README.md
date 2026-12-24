# RoLive App

Aplikasi desktop untuk game interaktif TikTok Live: lobby berisi daftar game, koneksi TikTok, pengaturan gift, AI, langganan, dan berita game. Dikemas jadi `RoLive.exe` dengan Electron.

Aturan utama: **game tidak tahu soal TikTok, dan app tidak tahu isi game.** Keduanya hanya bicara lewat event seragam dan `manifest.json`.

## Struktur

```
rolive-react
├── .gitignore
├── README.md
├── package.json
├── package-lock.json
├── build
│   ├── icon.png
│   └── release-notes.md
├── core                    # backend Node (tanpa framework)
│   ├── ai.js               # AI: Groq, endpoint kustom, atau lokal
│   ├── auth.json           # URL dan anon key Supabase (publik by design)
│   ├── events.js           # sanitasi event
│   ├── gamesettings.js     # validasi pengaturan per game
│   ├── games.js            # scan folder game dan baca manifest
│   ├── index.js            # createCore(): merangkai semua modul
│   ├── license.js          # sesi Supabase, status langganan, voucher
│   ├── mapping.js          # gift -> aksi
│   ├── plans.json          # game gratis, harga, kontak pembayaran
│   ├── server.js           # HTTP + WebSocket, CSP, cek Origin/Host/sesi
│   ├── settings.js         # pengaturan, API key terenkripsi
│   ├── standalone.js       # menjalankan core tanpa Electron
│   ├── tiktok.js           # koneksi TikTok Live
│   ├── tts.js              # text-to-speech
│   └── voices.js           # katalog suara karakter
├── electron
│   ├── main.js
│   └── updater.js
├── ui                      # lobby (React + Vite + TypeScript)
│   ├── index.html
│   ├── vite.config.mjs
│   ├── tsconfig.json
│   └── src
│       ├── main.tsx
│       ├── core            # i18n, config, tipe, useCore
│       ├── components      # Sidebar, Toasts, Icon
│       ├── features        # auth, dashboard, games, news, subscription, alerts, tools, settings
│       ├── styles
│       └── assets
├── hud                     # sumber HUD game (React), di-build ke sdk/
│   ├── vite.config.mjs
│   ├── tsconfig.json
│   └── src                 # main.tsx, Icon.tsx, hud.css
├── sdk                     # dimuat oleh game lewat /sdk/
│   ├── rolive-sdk.js       # window.RoLive
│   ├── rolive-sdk.css
│   ├── hud.js, hud.css     # hasil build dari hud/ (ikut di-commit)
│   ├── speech.js
│   ├── city.js             # kota low-poly (gedung, mobil, lampu jalan)
│   ├── character.js
│   ├── character           # build, anim, face, hair, hats, outfit, roles, core
│   ├── vendor/three.min.js
│   └── RLogo.png, rolive-logo.png
├── games
│   ├── gerbang-kota
│   ├── penjual-pentol
│   └── warung-madura       # masing-masing: index.html, game.js, game.css, manifest.json, thumb.png
├── supabase
│   ├── subscription.sql    # tabel langganan dan voucher
│   └── news.sql            # tabel berita game
├── test
│   └── core.test.js
└── utils
    ├── gift.js
    └── profile.js
```

Folder `dist/`, `ui/dist/`, `data/`, dan `node_modules/` tidak masuk git.

## Menjalankan

```bash
npm install
npm start          # app desktop (Electron). Otomatis build UI dulu.
npm run serve      # tanpa Electron: buka http://127.0.0.1:17870/app/ di browser
npm run build:ui   # build lobby ke ui/dist
npm run build:hud  # build HUD ke sdk/hud.js dan sdk/hud.css
npm run typecheck  # cek tipe TypeScript untuk ui/
npm test           # tes core
npm run dist       # membuat installer RoLive Setup x.y.z.exe di folder dist/ (jalankan di Windows)
npm run release    # build lalu unggah installer ke GitHub Releases (lihat "Update dan rilis")
```

Catatan:

- Lobby disajikan dari `ui/dist`, jadi folder itu harus ada. `npm start`, `serve`, `dist`, dan `release` membuatnya otomatis lewat skrip `pre*`. **`npm test` tidak**: di clone baru jalankan `npm run build:ui` dulu, kalau tidak tes lobby akan gagal dengan 404.
- Lobby memakai login email (kode OTP) lewat Supabase. Konfigurasinya ada di `core/auth.json`.
- Setelah mengubah `hud/src`, jalankan `npm run build:hud` dan commit `sdk/hud.js` serta `sdk/hud.css`, karena game memuat berkas hasil build itu.

Di lobby: isi username TikTok lalu **Hubungkan**, pilih game lalu **Mulai**. Untuk live, **Salin URL OBS** dan tempel sebagai Browser Source di OBS atau TikTok LIVE Studio (URL berakhiran `?overlay=1` menyembunyikan tombol uji).

## Setup Supabase

Cukup sekali per project Supabase. Buka dashboard, pilih project, **SQL Editor**, **New query**, lalu jalankan isi file berikut satu per satu:

1. `supabase/subscription.sql`
2. `supabase/news.sql`

Hasil yang benar: `Success. No rows returned`. Jangan pernah menaruh `service_role` key di repo.

## Langganan

Pembayaran manual: pembeli membayar lewat PayPal, mengirim bukti di Discord (tiket atau DM), lalu menerima kode voucher.

| Paket | Masa aktif | IDR | USD |
|---|---|---|---|
| Bulanan | 30 hari | Rp50.000 | US$4 |
| Tahunan | 365 hari | Rp450.000 | US$30 |

Game gratis, harga, dan kontak diatur di `core/plans.json`. Isi link PayPal.Me dan undangan Discord asli sebelum rilis. Harga coret dan label "Hemat 25%" ada di `ui/src/features/subscription/Subscription.tsx`, jadi ubah juga kalau harga berubah.

### Memberi akses ke pembeli

1. Pastikan uang sudah masuk, jangan hanya percaya screenshot.
2. Buat kode di SQL Editor, pilih sesuai paket:
   ```sql
   select public.create_voucher('monthly');
   select public.create_voucher('yearly');
   ```
3. Kirim kode ke pembeli. Dia login, klik **Berlangganan**, **Punya kode voucher?**, lalu **Aktifkan**.

Satu kode hanya bisa dipakai sekali. Sisa masa aktif ditambahkan ke paket baru.

Lihat pemakaian kode:

```sql
select v.code, v.plan, v.used_at, u.email
from public.vouchers v
left join auth.users u on u.id = v.used_by
order by v.created_at desc;
```

Beri akses tanpa voucher (akun harus sudah pernah login):

```sql
insert into public.subscriptions (user_id, plan, expires_at)
select id, 'yearly', '2099-12-31' from auth.users where email = 'emailkamu@domain.com'
on conflict (user_id) do update set plan = excluded.plan, expires_at = excluded.expires_at;
```

Cabut akses:

```sql
delete from public.subscriptions
where user_id = (select id from auth.users where email = 'email@domain.com');
```

Status langganan dicek ulang saat app dibuka dan tiap 10 menit. Tanpa koneksi ke Supabase saat app dibuka, game berbayar tetap terkunci.

## Berita game

Berita tampil di **Apa yang baru > Game** (50 terbaru). Disimpan di Supabase, jadi tidak perlu rilis versi baru.

### Menambah berita

Lewat **Table Editor**, `game_news`, **Insert row**, atau lewat SQL Editor:

```sql
insert into public.game_news (title, body, title_en, body_en, game_id, image_url)
values (
  'Warung Madura: update baru',
  'Sekarang pembeli bisa antre lebih banyak.',
  'Warung Madura: new update',
  'More buyers can now queue.',
  'warung-madura',
  null
);
```

| Kolom | Isi |
|---|---|
| `title`, `body` | Judul dan isi bahasa Indonesia (`title` wajib) |
| `title_en`, `body_en` | Versi Inggris. Kalau kosong, dipakai versi Indonesia |
| `game_id` | `id` di `manifest.json`, memunculkan tombol **Lihat game**. Kosongkan untuk berita umum |
| `image_url` | Link `https` gambar. Kosongkan kalau tanpa gambar |
| `published_at` | Bawaan: sekarang. Isi tanggal mendatang untuk menjadwalkan |

Untuk gambar: **Storage**, buat bucket publik (misalnya `news`), upload, lalu salin **public URL** ke `image_url`.

Jadwalkan, ubah, dan hapus:

```sql
insert into public.game_news (title, body, published_at)
values ('Segera hadir', 'Game baru minggu depan.', '2027-01-01 09:00:00+07');

select id, title, published_at from public.game_news order by published_at desc;

update public.game_news set body = 'Isi yang benar.' where id = 1;

delete from public.game_news where id = 1;
```

Kalau muncul **Berita gagal dimuat**, jalankan ulang `supabase/news.sql` (aman diulang) dan cek koneksi internet.

## Update dan rilis

Tombol versi di bawah sidebar menampilkan versi dari `package.json` dan menjadi tombol update. App terpasang mengecek rilis baru 5 detik setelah dibuka, atau saat tombol sync diklik.

### Cara kerja

- Kode sumber ada di `CatCreamGT/rolive-react`. Installer dirilis lewat repo terpisah, `CatCreamGT/Rolive-Update` (berisi hasil rilis).
- Repo tujuan rilis diatur di `package.json` bagian `build.publish`. Jika berubah, perbarui juga bagian ini.
- Alur di app pengguna: cek otomatis, unduh otomatis, tombol berubah jadi **Pasang vX.Y.Z**, klik lalu app menutup, memasang, dan terbuka lagi. Kalau tidak diklik, update dipasang saat app ditutup.
- Update hanya aktif di app terpasang. Lewat `npm start` tombolnya menampilkan "Update hanya di app terpasang".

Status tombol: `Mengecek…`, `Mengunduh X%`, `Pasang vX.Y.Z`, `vX.Y.Z (terbaru)`, `Gagal cek update` (arahkan kursor ke tombol untuk melihat pesan error).

### Persiapan sekali saja

1. Login ke GitHub sebagai `CatCreamGT`, buka Settings, Developer settings, Personal access tokens, Fine-grained tokens, lalu Generate new token.
2. Repository access: **Only select repositories**, pilih `Rolive-Update`.
3. Repository permissions: **Contents: Read and write**. Izin lain tidak perlu.
4. Beri masa berlaku (misalnya 90 hari), salin tokennya, dan jangan simpan di file atau repo.

Alternatif: classic token dengan scope `public_repo`.

### Merilis versi baru

1. Commit semua perubahan (`git status` harus bersih).
2. Buat Release kosong dulu di GitHub supaya unggahan tidak balapan: buka `https://github.com/CatCreamGT/Rolive-Update/releases`, klik **Draft a new release**, buat tag baru (misalnya `v0.2.9`, target `main`), lalu **Publish release**.
3. Naikkan versi. Nomor harus sama dengan tag di langkah 2:
   ```powershell
   npm version patch      # 0.2.8 -> 0.2.9 (minor: 0.3.0, major: 1.0.0)
   ```
   Alternatif tanpa commit dan tag otomatis: `npm version patch --no-git-tag-version`, atau ubah `version` di `package.json` secara manual.
4. Rilis:
   ```powershell
   $env:GH_TOKEN = "token_anda"
   npm run release
   ```
5. Cek di halaman Release bahwa Assets berisi tiga file: `RoLive-Setup-x.y.z.exe`, `latest.yml`, dan `RoLive-Setup-x.y.z.exe.blockmap`. Tanpa `latest.yml`, updater tidak menemukan update.

Aturan versi: nomor harus lebih tinggi dari yang terpasang di pengguna dan tidak boleh memakai nomor yang sudah pernah dirilis.

### Menguji update

1. Pasang installer versi lama dari halaman Releases lalu buka dari Start Menu (bukan `npm start`).
2. Rilis versi yang lebih tinggi dengan langkah di atas.
3. Buka app lama. Tombol harus berubah jadi `Mengunduh…` lalu `Pasang vX.Y.Z`. Klik untuk memasang.

### Masalah umum

| Gejala | Penyebab dan solusi |
|---|---|
| `403 Resource not accessible by personal access token` | Token tidak punya Contents: Read and write di repo `Rolive-Update`, atau dibuat di akun yang salah. |
| `422 Published releases must have a valid tag` | Dua unggahan membuat Release bersamaan. Buat Release kosong dulu (langkah 2), lalu jalankan `npm run release` lagi. |
| Release hanya berisi `.blockmap` | Rilis berhenti di tengah. Jalankan `npm run release` lagi, file yang kurang akan ditambahkan. |
| `npm version` menolak: `Git working directory not clean` | Commit dulu, atau pakai `--no-git-tag-version`. |
| Tombol `Gagal cek update` | Release belum lengkap, atau tidak ada internet. Lihat tooltip pada tombol. |
| Tombol tidak menawarkan update | Versi terpasang sama dengan atau lebih tinggi dari rilis terbaru. |

Pengguna yang masih memakai build sebelum fitur update ada harus memasang installer baru secara manual sekali.

## Menambah game

Game baru otomatis berbayar. Untuk menggratiskannya, tambahkan `id` game ke `freeGames` di `core/plans.json`. Game tampil di **Game > Arcade**.

Buat folder `games/nama-game/` (atau di folder `games` dalam data pengguna, tanpa mengubah app) berisi `manifest.json`:

```json
{
  "id": "nama-game",
  "name": "Nama Game",
  "description": "Satu atau dua kalimat.",
  "version": "1.0.0",
  "type": "web",
  "entry": "index.html",
  "aspect": "9:16",
  "tags": ["chat", "3D"],
  "events": ["chat", "gift", "follow"],
  "capabilities": { "ai": true, "tts": true, "voicePresets": ["seller"] },
  "actions": [
    { "id": "boost", "label": "Boost", "default": { "gift": "Rose", "minDiamonds": 1 } }
  ],
  "settings": [
    { "id": "modal", "label": "Modal awal (Rp)", "type": "number", "default": 1000000, "min": 50000, "max": 1000000000, "step": 50000 }
  ]
}
```

- `actions` adalah aksi yang bisa dipicu gift. Streamer memetakannya di tab **Gift dan aksi**.
- `settings` membuat pengaturan per game muncul di lobby. Nilainya divalidasi (tipe, `min`, `max`) dan disimpan oleh core, lalu dikirim ke game.
- `capabilities` menyatakan game memakai AI dan TTS, serta preset suara karakter yang tersedia (lihat `core/voices.js`).
- Lobby otomatis menampilkan game baru. `type: "roblox"` dengan `url` dipakai untuk mendaftarkan game Roblox di daftar yang sama.

Di halaman game, muat SDK lalu pakai `window.RoLive`:

```html
<link rel="stylesheet" href="/sdk/rolive-sdk.css">
<script src="/sdk/rolive-sdk.js"></script>
```

Game 3D juga memuat `/sdk/vendor/three.min.js`, `/sdk/character.js`, `/sdk/city.js`, `/sdk/speech.js`, dan `/sdk/hud.js` (beserta `/sdk/hud.css`). Lihat `games/warung-madura/index.html` sebagai contoh urutan muatnya.

```js
RoLive.on('chat',   e => ...)          // { senderUid, sender, message, avatar }
RoLive.on('follow', e => ...)
RoLive.on('action', a => ...)          // { id, user, name, ev }  id = aksi dari manifest
RoLive.on('status', s => ...)          // status TikTok dan AI
RoLive.ai.decide({ system, user })     // teks jawaban, atau null jika AI = lokal
RoLive.ui.stampDoc({ title, name, line, kind: 'ok' | 'bad', text })   // dokumen + cap
RoLive.ui.hud                          // pengatur panel HUD (tab tampil/sembunyi)
RoLive.simulate(ev)                    // event uji, melewati mapping yang sama
```

Panel HUD game (kelas `.hud.top`, `.hud.log`, `.hud.dock`) otomatis mendapat tab tampil/sembunyi. Parameter URL: `?overlay=1` (mode OBS, tanpa tab), `?tabs=0` (sembunyikan tab), `?hud=0` (mulai dengan semua panel tersembunyi). Tekan `H` untuk menyembunyikan atau menampilkan semua panel.

Gift diubah jadi aksi oleh core: cocok jika nama gift sama atau nilai diamond mencapai batas; nama yang sama didahulukan. Streamer mengubahnya di tab **Gift dan aksi**, tanpa menyentuh kode.

## Game bawaan

### Warung Madura

- Penonton jadi pembeli dan menulis alasan mau beli apa. Bang Madura menjual, menolak dengan lemparan tabung gas, atau menendang maling.
- Ada modal dan biaya operasional per menit. Modal habis berarti bangkrut.
- Aksi gift: `kaya`, `stok`, `gempa`, `maling`, `modal`, `bangkrut`.
- Pengaturan di lobby: modal awal, biaya operasional, suntikan modal, tagihan, cooldown, dan mulai ulang otomatis.

### Gerbang Kota

- MASUK: pintu terbuka, penonton lewat.
- TOLAK: penjaga menendang penonton keluar.
- PENJARA: penonton yang mengaku penjahat ditangkap polisi, diborgol, lalu dimasukkan ke sel.
- Aksi gift: `vip`, `permit`, `meteor`. Gift Lion (meteor) menghantam antrean: yang dekat terpental lalu bangun lagi, yang lain panik berlari lalu kembali ke antrean.
- Ucapan penjaga datang dari AI (Groq atau endpoint kustom) jika diatur di Pengaturan. Tanpa itu dipakai aturan kata lokal.
- Profil streamer (nama, avatar) tampil di lobby dan di game saat terhubung. Avatar dan nama penonton dari TikTok tampil di label mereka.

### Penjual Pentol

- Penonton antre di gerobak Pak Udin. Alasan chat menentukan hasil: JUAL, HUTANG, LUNAS, GRATIS, atau TOLAK.
- Buku hutang tersimpan per penonton di penyimpanan lokal dan ikut dibaca AI (batas hutang Rp30.000).
- Aksi gift: `traktir` (pentol gratis dan maju), `lunasi` (hapus semua hutang di buku), `borong` (traktir seluruh antrean, hujan pentol).
- Kamera dan kota memakai `sdk/city.js` (gedung berjendela, mobil, lampu jalan). Game baru bisa memakainya juga.
- Kamera diam di belakang pelanggan. Geser layar untuk melihat sekitar, lalu kembali sendiri.

## Keamanan

- Server hanya mendengarkan `127.0.0.1`. Permintaan dengan header `Host` asing ditolak (anti DNS rebinding).
- WebSocket dan API menolak `Origin` selain app sendiri, jadi halaman web lain tidak bisa memerintah app. API hanya menerima JSON.
- Semua permintaan yang mengubah data (`PUT` dan `POST`) juga butuh cookie sesi acak yang dibuat setiap kali core dijalankan. Membaca `/api/state` tidak butuh cookie.
- Berkas game disajikan dengan pengecekan path (tidak bisa keluar dari folder game) dan CSP `script-src 'self'`.
- API key (AI dan Eulerstream) hanya ada di core dan disimpan terenkripsi. Game meminta AI lewat app, dan API tidak pernah mengembalikan key.
- Semua event dibersihkan sebelum sampai ke game. Prompt AI memperlakukan chat sebagai data, bukan perintah.
- Game berbayar dikunci di `core` (server menjawab 403), bukan hanya di UI. Karena app berjalan di PC pengguna dan file game ikut di installer, kunci ini masih bisa dibobol orang yang mengubah file app.
- Login memakai Supabase. `core/auth.json` hanya berisi URL dan **anon key**, yang memang publik. Keamanan datanya bergantung pada Row Level Security di sisi Supabase. Jangan pernah menaruh `service_role` key di repo ini.
- Game pihak ketiga berjalan di origin yang sama dengan lobby. Pasang hanya game yang kamu percaya.
- Update: installer diunduh dari repo publik dan diverifikasi lewat hash SHA-512 di `latest.yml`. Siapa pun yang memegang token rilis bisa menerbitkan update ke semua pengguna, jadi batasi token ke satu repo, beri masa berlaku, aktifkan 2FA, dan jangan commit token.
- Installer dan isinya publik. File di dalam `app.asar` dan folder `games/` bisa dibaca siapa saja yang mengunduh installer. Jangan menaruh API key, token, atau rahasia lain di kode.
- Build belum ditandatangani (code signing), jadi Windows SmartScreen mungkin menampilkan peringatan.

## Pengujian

`npm test` menjalankan `test/core.test.js` (31 tes): pembacaan manifest, mapping gift, validasi pengaturan, sanitasi event, keamanan server (Origin, Host, sesi, path traversal), enkripsi API key, TTS, dan normalisasi data TikTok. Jalankan `npm run build:ui` dulu di clone baru.

### Yang belum teruji otomatis

Hal ini perlu dicoba manual di komputer dengan layar dan akun TikTok:

1. Jendela Electron dan `npm run dist` (build installer perlu Windows).
2. Koneksi ke siaran TikTok Live yang sungguhan. Pemetaan data sudah dites dengan data tiruan, tapi nama field asli bisa berbeda antar versi library.
3. Pemutaran suara dan TTS di dalam jendela Electron.
4. Alur login Supabase (kode OTP lewat email).
5. Voucher, status langganan, dan berita game dengan Supabase asli.
6. Alur update otomatis dari versi lama ke versi baru dan pemasangan lewat tombol **Pasang** (perlu app terpasang dan rilis sungguhan di GitHub).