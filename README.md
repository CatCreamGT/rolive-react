# RoLive App

Aplikasi desktop untuk game interaktif TikTok Live: lobby berisi daftar game, koneksi TikTok, pengaturan gift, dan AI. Dikemas jadi `RoLive.exe` dengan Electron.

Aturan utama: **game tidak tahu soal TikTok, dan app tidak tahu isi game.** Keduanya hanya bicara lewat event seragam dan `manifest.json`.

## Struktur

```
rolive-interactive
├── .gitignore
├── README.md
├── package-lock.json
├── package.json
├── struktur.txt
├── test-tts.js
├── build
│   └── icon.png
├── core
│   ├── ai.js
│   ├── events.js
│   ├── games.js
│   ├── index.js
│   ├── mapping.js
│   ├── server.js
│   ├── settings.js
│   ├── standalone.js
│   ├── tiktok.js
│   ├── tts.js
│   └── voices.js
├── electron
│   ├── main.js
│   └── updater.js
├── games
│   ├── gerbang-kota
│   │   ├── game.css
│   │   ├── game.js
│   │   ├── index.html
│   │   ├── manifest.json
│   │   └── thumb.png
│   └── penjual-pentol
│       ├── game.css
│       ├── game.js
│       ├── index.html
│       ├── manifest.json
│       └── thumb.png
├── lobby
│   ├── README.md
│   ├── css
│   │   ├── components.css
│   │   ├── dashboard.css
│   │   ├── layout.css
│   │   ├── pages.css
│   │   ├── responsive.css
│   │   └── tokens.css
│   ├── index.html
│   └── js
│       ├── core
│       │   ├── api.js
│       │   ├── dom.js
│       │   ├── state.js
│       │   └── storage.js
│       ├── features
│       │   ├── connection.js
│       │   ├── feed.js
│       │   ├── games.js
│       │   ├── mapping.js
│       │   ├── settings.js
│       │   ├── simulate.js
│       │   ├── update.js
│       │   └── voice.js
│       ├── i18n
│       │   ├── en.js
│       │   ├── id.js
│       │   └── index.js
│       ├── main.js
│       ├── socket.js
│       └── ui
│           ├── langmenu.js
│           ├── router.js
│           ├── sidebar.js
│           └── theme.js
├── scripts
│   └── build-preview.js
├── sdk
│   ├── RLogo.png
│   ├── city.js
│   ├── rolive-logo-small.png
│   ├── rolive-logo.png
│   ├── rolive-sdk.css
│   ├── rolive-sdk.js
│   ├── speech.js
│   └── vendor
│       └── three.min.js
├── test
│   ├── core.test.js
│   └── dashboard-preview.html
└── utils
    ├── debug.js
    ├── gift.js
    └── profile.js
```

Folder `dist/` (hasil build) dan `node_modules/` tidak masuk git.

## Menjalankan

```bash
npm install
npm start          # app desktop (Electron)
npm run serve      # tanpa Electron: buka http://127.0.0.1:17870/lobby/ di browser
npm test           # tes core
npm run dist       # membuat installer RoLive Setup x.y.z.exe di folder dist/ (jalankan di Windows)
npm run release    # build lalu unggah installer ke GitHub Releases (lihat "Update dan rilis")
```

Di lobby: isi username TikTok lalu **Hubungkan**, pilih game lalu **Mulai**. Untuk live, **Salin URL OBS** dan tempel sebagai Browser Source di OBS atau TikTok LIVE Studio (URL berakhiran `?overlay=1` menyembunyikan tombol uji).

## Update dan rilis

Tombol versi di bawah sidebar menampilkan versi dari `package.json` dan menjadi tombol update. App terpasang mengecek rilis baru 5 detik setelah dibuka, atau saat tombol sync diklik.

### Cara kerja

- Kode sumber ada di repo private. Installer ditaruh di repo publik terpisah: `CatCreams/Rolive-App` (hanya berisi README, LICENSE, dan hasil rilis).
- Pengaturan repo tujuan ada di `package.json` bagian `build.publish`.
- Alur di app pengguna: cek otomatis, unduh otomatis, tombol berubah jadi **Pasang vX.Y.Z**, klik lalu app menutup, memasang, dan terbuka lagi. Kalau tidak diklik, update dipasang saat app ditutup.
- Update hanya aktif di app terpasang. Lewat `npm start` tombolnya menampilkan "Update hanya di app terpasang".

Status tombol: `Mengecek…`, `Mengunduh X%`, `Pasang vX.Y.Z`, `vX.Y.Z (terbaru)`, `Gagal cek update` (arahkan kursor ke tombol untuk melihat pesan error).

### Persiapan sekali saja

1. Login ke GitHub sebagai `CatCreams`, buka Settings, Developer settings, Personal access tokens, Fine-grained tokens, lalu Generate new token.
2. Repository access: **Only select repositories**, pilih `Rolive-App`.
3. Repository permissions: **Contents: Read and write**. Izin lain tidak perlu.
4. Beri masa berlaku (misalnya 90 hari), salin tokennya, dan jangan simpan di file atau repo.

Alternatif: classic token dengan scope `public_repo`.

### Merilis versi baru

1. Commit semua perubahan (`git status` harus bersih).
2. Buat Release kosong dulu di GitHub supaya unggahan tidak balapan: buka `https://github.com/CatCreams/Rolive-App/releases`, klik **Draft a new release**, buat tag baru (misalnya `v0.2.2`, target `main`), lalu **Publish release**.
3. Naikkan versi. Nomor harus sama dengan tag di langkah 2:
   ```powershell
   npm version patch      # 0.2.1 -> 0.2.2 (minor: 0.3.0, major: 1.0.0)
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
| `403 Resource not accessible by personal access token` | Token tidak punya Contents: Read and write di repo `Rolive-App`, atau dibuat di akun yang salah. |
| `422 Published releases must have a valid tag` | Dua unggahan membuat Release bersamaan. Buat Release kosong dulu (langkah 2), lalu jalankan `npm run release` lagi. |
| Release hanya berisi `.blockmap` | Rilis berhenti di tengah. Jalankan `npm run release` lagi, file yang kurang akan ditambahkan. |
| `npm version` menolak: `Git working directory not clean` | Commit dulu, atau pakai `--no-git-tag-version`. |
| Tombol `Gagal cek update` | Release belum lengkap, atau tidak ada internet. Lihat tooltip pada tombol. |
| Tombol tidak menawarkan update | Versi terpasang sama dengan atau lebih tinggi dari rilis terbaru. |

Pengguna yang masih memakai build sebelum fitur update ada harus memasang installer baru secara manual sekali.

## Menambah game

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
  "events": ["chat", "gift", "follow"],
  "actions": [
    { "id": "boost", "label": "Boost", "default": { "gift": "Rose", "minDiamonds": 1 } }
  ]
}
```

Lobby otomatis menampilkannya. `type: "roblox"` dengan `url` dipakai untuk mendaftarkan game Roblox di daftar yang sama.

Di halaman game, muat SDK lalu pakai `window.RoLive`:

```html
<link rel="stylesheet" href="/sdk/rolive-sdk.css">
<script src="/sdk/rolive-sdk.js"></script>
```

```js
RoLive.on('chat',   e => ...)          // { senderUid, sender, message, avatar }
RoLive.on('follow', e => ...)
RoLive.on('action', a => ...)          // { id, user, name, ev }  id = aksi dari manifest
RoLive.on('status', s => ...)          // status TikTok dan AI
RoLive.ai.decide({ system, user })     // teks jawaban, atau null jika AI = lokal
RoLive.ui.stampDoc({ title, name, line, kind: 'ok' | 'bad', text })   // dokumen + cap
RoLive.simulate(ev)                    // event uji, melewati mapping yang sama
```

Gift diubah jadi aksi oleh core: cocok jika nama gift sama atau nilai diamond mencapai batas; nama yang sama didahulukan. Streamer mengubahnya di tab **Gift dan aksi**, tanpa menyentuh kode.

## Keamanan

- Server hanya mendengarkan `127.0.0.1`. WebSocket dan API menolak `Origin` selain app sendiri, jadi halaman web lain tidak bisa memerintah app. API hanya menerima JSON.
- Berkas game disajikan dengan pengecekan path (tidak bisa keluar dari folder game) dan CSP `script-src 'self'`.
- API key (AI dan Eulerstream) hanya ada di core. Game meminta AI lewat app, dan API tidak pernah mengembalikan key.
- Semua event dibersihkan sebelum sampai ke game. Prompt AI memperlakukan chat sebagai data, bukan perintah.
- Game pihak ketiga berjalan di origin yang sama dengan lobby. Pasang hanya game yang kamu percaya.
- Update: installer diunduh dari repo publik dan diverifikasi lewat hash SHA-512 di `latest.yml`. Siapa pun yang memegang token rilis bisa menerbitkan update ke semua pengguna, jadi batasi token ke satu repo, beri masa berlaku, aktifkan 2FA, dan jangan commit token.
- Installer dan isinya publik. File di dalam `app.asar` dan folder `games/` bisa dibaca siapa saja yang mengunduh installer. Jangan menaruh API key, token, atau rahasia lain di kode.
- Build belum ditandatangani (code signing), jadi Windows SmartScreen mungkin menampilkan peringatan.

## Yang belum teruji di sini

Core, SDK, game, dan lobby diuji (tes otomatis dan render di Chrome). Hal ini belum bisa diuji di lingkungan tanpa layar dan tanpa akun TikTok:

1. Jendela Electron dan `npm run dist` (build installer perlu Windows).
2. Koneksi ke siaran TikTok Live yang sungguhan. Pemetaan data sudah dites dengan data tiruan, tapi nama field asli bisa berbeda antar versi library.
3. Pemutaran suara stempel di dalam jendela Electron.
4. Alur update otomatis dari versi lama ke versi baru dan pemasangan lewat tombol **Pasang** (perlu app terpasang dan rilis sungguhan di GitHub).


## Gerbang Kota: keputusan penjaga

- MASUK: pintu terbuka, penonton lewat.
- TOLAK: penjaga menendang penonton keluar.
- PENJARA: penonton yang mengaku penjahat ditangkap polisi, diborgol, lalu dimasukkan ke sel.
- Gift Lion (meteor) menghantam antrean: yang dekat terpental lalu bangun lagi, yang lain panik berlari lalu kembali ke antrean.
- Ucapan penjaga datang dari AI (Groq atau endpoint kustom) jika diatur di Pengaturan. Tanpa itu dipakai aturan kata lokal.
- Profil streamer (nama, avatar) tampil di lobby dan di game saat terhubung. Avatar dan nama penonton dari TikTok tampil di label mereka.


## Game kedua: Penjual Pentol

- Penonton antre di gerobak Pak Udin. Alasan chat menentukan hasil: JUAL, HUTANG, LUNAS, GRATIS, atau TOLAK.
- Buku hutang tersimpan per penonton di penyimpanan lokal dan ikut dibaca AI (batas hutang Rp30.000).
- Gift: traktir (pentol gratis dan maju), lunasi (hapus semua hutang di buku), borong (traktir seluruh antrean, hujan pentol).
- Kamera dan kota memakai `sdk/city.js` (gedung berjendela, mobil, lampu jalan). Game baru bisa memakainya juga.
- Kamera diam di belakang pelanggan. Geser layar untuk melihat sekitar, lalu kembali sendiri.