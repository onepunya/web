---
title: "ONEPUNYA API v4 - Next.js"
desc: "REST API gratis berbasis plugin dengan tampilan comic 3D, downloader, scraper wibu, akun/kuota, dan global chat."
---

# ONEPUNYA API v4 — Next.js

REST API gratis dengan **sistem plugin** dan tampilan **comic 3D**.

- **Downloader** (aktif): YouTube, TikTok, Douyin, Instagram, Facebook, SnackVideo
- **Search** (dimatikan sementara, kodenya tetap ada): YouTube, YouTube Music, Pixiv non-R18 — aktifkan lagi dengan menghapus baris `enabled: false` di `src/plugins/search/*.js`
- **Wibu / HidoriStream** (aktif): home, search, detail, episodes, stream — path `/api/wibu/hidori/*`
- **Wibu / Donghua (Anichin)** (aktif): home, search, detail, episodes, stream — path `/api/wibu/donghua/*`
- **Downloader ytmp3pc** (aktif): YouTube → MP3/MP4 — `/api/download/ytmp3pc`
- **Wrapper page** (`/wrapper`): client multi-bahasa siap pakai (`one.api(path)`) — JS, TS, Python, PHP, Go, cURL
- **Akun**: daftar/login email + verifikasi, guest key (10 request), kuota bulanan per plan, pembayaran QRIS (Midtrans)
- **Admin panel** (`/admin`): user, kuota, blob storage, pengaturan situs & endpoint, dan tab **Teks Halaman** untuk mengedit semua teks di situs

> Fitur AI (chat, image, TTS, VITS, VoiceVox, upscale, remove-bg), NSFW, dan Hololive **sudah dihapus**. Nanti tinggal dibuat lagi sebagai plugin.

## Tambah endpoint baru (1 file)

```bash
npm run new download/pinterest     # bikin src/plugins/download/pinterest.js dari template
```

Isi `run()`, simpan, selesai. Endpoint langsung ada di `/api/download/pinterest`, `/api/list`, dan Playground. Tidak perlu membuat route, mendaftar di daftar API, atau mengedit halaman.

```js
// src/plugins/download/pinterest.js  →  POST /api/download/pinterest
import { HttpError } from '@/lib/errorHandler'

export default {
  name: 'PINTEREST_DOWNLOAD',
  category: 'DOWNLOADER',
  method: 'POST',                      // 'GET' | 'POST' | ['GET', 'POST']
  description: 'Download gambar/video Pinterest.',
  params: {
    url: { type: 'string', required: true, example: 'https://pin.it/xxx', description: 'Link pin' },
  },
  async run({ input /*, req, user */ }) {
    if (!input.url.includes('pin')) throw new HttpError(400, 'URL_INVALID')
    return { media: '...' }            // → { status: true, creator, result: {...} }
  },
}
```

| Field | Keterangan |
| --- | --- |
| `path` | Opsional. Default dari lokasi file (`/api/download/pinterest`). |
| `params.*` | `type` (`string`/`number`/`boolean`/`json`), `required`, `default`, `example`, `aliases`, `description`. Divalidasi otomatis (400 kalau kurang). |
| `fieldOptions` | Opsional. Tombol pilihan di Playground (lihat `download/youtube.js`). |
| `enabled: false` | Matikan plugin sementara. Admin panel juga bisa menonaktifkan endpoint tanpa deploy. |

Helper: `@/lib/media` → `mirrorMedia()` (salin ke Vercel Blob, otomatis kembali ke link asli kalau gagal), `absUrl()`, `UA_DESKTOP`, `UA_MOBILE`.
File berawalan `_` diabaikan. `src/plugins/_index.js` dibuat otomatis oleh `npm run plugins` (jalan sendiri saat `dev` dan `build`) — jangan diedit manual.

## Edit teks halaman (tanpa deploy)

Admin → tab **Teks Halaman**: semua teks di beranda, pricing, playground, modal login, dashboard, dan verifikasi email bisa diubah. Kolom kosong = teks bawaan. `*kata*` untuk menebalkan/mewarnai, Enter untuk baris baru. Info situs (judul tab, deskripsi, footer, banner pengumuman) ada di tab **Settings → SITE**.
Teks baru yang ingin bisa diedit: tambah satu baris di `src/lib/siteContent.js` lalu pakai `t('kunci')` di halaman.

## Global Chat (`/chat`)

Semua user yang sudah login (bukan guest) bisa ngobrol di satu ruang bersama: kirim teks, gambar, dan stiker, serta edit profil sendiri (nama + foto). Di samping nama tampil **emblem** sesuai plan (Free / Basic / Pro; admin punya emblem sendiri). Plan berbayar yang sudah kedaluwarsa otomatis tampil sebagai Free.

- **Tidak memakai kuota API.** Chat memakai auth sendiri (`src/lib/chatAuth.js`) yang tidak menambah hitungan request.
- **Realtime = polling** (3,5 dtk saat ramai, 10 dtk saat sepi, berhenti saat tab di background). Vercel serverless tidak mendukung WebSocket; kalau nanti ramai, ganti ke Pusher/Ably/SSE tanpa mengubah model data.
- **Upload gambar/foto/stiker butuh `BLOB_READ_WRITE_TOKEN`.** Tanpa token, teks & stiker bawaan tetap jalan, upload mengembalikan error 503. Foto dikecilkan di browser sebelum upload (batas server: avatar 2 MB, gambar 4 MB, stiker 1 MB).
- **Keamanan:** isi file dicek lewat magic bytes (JPG/PNG/WebP/GIF saja, SVG ditolak); URL gambar di pesan/profil hanya diterima kalau file itu milik user yang sama (nama file memuat id user); batas kirim 1 pesan / 1,2 dtk dan 20 pesan / menit; teks dirender sebagai teks biasa.
- **Moderasi:** admin bisa menghapus pesan siapa pun (tombol ✕ di pesan). User yang disuspend dari admin langsung tidak bisa chat.
- Semua teks halaman chat & modal profil bisa diedit di Admin → **Teks Halaman** (grup *Halaman Global Chat* dan *Modal Edit Profil*).
- Koleksi MongoDB: `chat_messages` (dibuat otomatis).

| Endpoint | Fungsi |
| --- | --- |
| `GET /api/chat/messages[?after=ID]` | pesan terbaru / hanya yang lebih baru dari `ID` |
| `POST /api/chat/messages` | kirim `{type:'text'\|'image'\|'sticker', ...}` |
| `DELETE /api/chat/messages/:id` | hapus (pemilik / admin) |
| `POST /api/chat/upload` | multipart `file` + `kind` (`avatar`\|`image`\|`sticker`) |
| `PATCH /api/user/profile` | ubah `{name?, image?}` |

Tambah stiker bawaan: tambah satu objek di `STICKERS` pada `src/lib/chatConfig.js`.

## Struktur

```text
src/plugins/<folder>/*.js   ← endpoint (1 file = 1 endpoint)
src/app/api/[...slug]/      pintu tunggal semua plugin: auth key, kuota, validasi, error
src/lib/plugins.js          registry + validasi parameter
src/lib/apiAuth.js          validasi API key & kuota (atomik)
src/app/api/{auth,admin,payment,user,list,site,og}   route khusus
src/app/*                   halaman (beranda, playground, pricing, chat, user-info, admin)
src/lib/siteContent.js      daftar teks yang bisa diedit dari admin (+ nilai bawaan)
src/components, globals.css komponen bersama + design system comic
```

## Menjalankan

```bash
cp .env.example .env.local   # isi nilainya
npm install
npm run dev                  # http://localhost:3000
```

Deploy: push ke GitHub → import di Vercel (Next.js terdeteksi otomatis) → isi Environment Variables sesuai `.env.example`.

## Environment

Wajib: `MONGODB_URI`, `APP_DOMAIN`. Untuk email verifikasi: `SMTP_EMAIL`, `SMTP_PASSWORD`. Untuk pembayaran: `MIDTRANS_*`. Opsional: `BLOB_READ_WRITE_TOKEN` (tanpa ini downloader mengembalikan link asli, bukan link blob).

## API

Header `x-api-key: KEY`. Daftar endpoint publik: `GET /api/list`.

```bash
curl "https://DOMAIN/api/search/youtube?query=kokoronashi" -H "x-api-key: KEY"
```