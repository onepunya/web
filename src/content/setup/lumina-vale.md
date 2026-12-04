---
title: "Lumina Vale - Game RPG Web"
desc: "Game RPG berbasis web dengan peta sentuh, cerita bab, quest, skill & job, musik, dan chat online. Dibuat dengan HTML, CSS, dan JavaScript murni."
---

# Lumina Vale

Game RPG berbasis web yang bisa dimainkan langsung di browser HP maupun desktop. Tanpa instalasi dan tanpa proses build.

**Main sekarang:** [luminavale-game.onepunya.my.id](https://luminavale-game.onepunya.my.id)

## Fitur

- 🗺️ **Peta sentuh** - tap node untuk berpindah antar area
- 📖 **Cerita** - prolog, 5 bab, epilog, dan 2 ending
- 📜 **Quest** - quest utama dan bounty berulang
- ⚔️ **Battle turn-based** - termasuk boss di Lumina Tower
- ✨ **Skill & Job** - 4 class, skill tree, dan job advancement di Lv.10
- 🏅 **Rank** - E sampai SS, profil pemain, pencapaian, dan ranking online
- 💬 **Chat** - global dan pribadi secara real-time (mode online)
- 🎵 **Musik & SFX** - dibuat langsung oleh browser, bisa dimatikan
- 📱 **Layar penuh & landscape** - nyaman di HP

## Mode Main

- **Tamu** - tanpa login, progres disimpan di perangkat, chat hanya baca
- **Akun** - login dengan username dan password, progres tersimpan di cloud

## Tech Stack

- HTML, CSS, JavaScript murni (tanpa framework)
- [Supabase](https://supabase.com) untuk login, cloud save, dan chat real-time (opsional)
- Hosting statis di [Vercel](https://vercel.com)

## Setup

1. Unduh atau clone proyek, lalu jalankan secara lokal:

```bash
npx serve .
```

2. Deploy ke Vercel dengan `npx vercel`. Root directory adalah folder proyek, tanpa build step.

3. Untuk mengaktifkan login dan chat online:
   - Buat project di Supabase, lalu jalankan `supabase/schema.sql` di SQL Editor
   - Di Authentication → Providers → Email, matikan **Confirm email**
   - Isi `js/config.js` dengan Project URL dan **publishable/anon key**

> Jangan pernah memasang secret key atau `service_role` di `config.js`.

## Author

Dibuat oleh [onepunya](https://onepunya.my.id).
