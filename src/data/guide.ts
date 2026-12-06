import { site } from './site';

// ============ UBAH DIALOG MASKOT DI SINI ============
export const guide = {
  name: 'Bolt',
  // dialog pembuka (hanya muncul pertama kali berkunjung)
  intro: [
    'Halo, pengunjung! Aku Bolt, robot pemandu di OnePunya Hub. 🤖',
    'Tenang, aku standby di pojok layar. Kalau bingung, tinggal klik aku.',
    'Scroll aja pelan-pelan, nanti aku kasih tahu tiap area. Yuk mulai!',
  ],
  // dialog tiap section (kunci = id section, "hero" = bagian paling atas)
  sections: {
    hero: ['Ini markas OnePunya: tempat web, API, bot, dan game dibuat.'],
    tentang: ['Area ini ngejelasin apa yang dikerjain OnePunya. Source code semuanya ada di Code Hub.'],
    developer: ['Ini profil developernya. Mau intip kode-kodenya? Klik tombol GitHub.'],
    kontak: ['Sampai di area kontak! Mau tanya atau kolaborasi? Pilih salah satu kanal di bawah.'],
  } as Record<string, string[]>,
  // tips acak kalau pengunjung diam lama
  idle: [
    'Psst… klik aku kalau mau lihat daftar proyek.',
    'Tahu nggak? Lumina Vale bisa dimainkan langsung dari HP.',
    'Web API di sini gratis dipakai, lho.',
    'Butuh bantuan? Aku standby di sini. 👀',
  ],
  projects: site.projects.map(({ icon, title, desc, url, setup }) => ({ icon, title, desc, url, setup })),
  contacts: site.contacts.map(({ icon, title, url }) => ({ icon, title, url })),
};
