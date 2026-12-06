/* Maskot pemandu bergaya game: dialog teks efek ketik, tips per section, menu klik. */
type Choice = { label: string; href?: string; run?: () => void };
type Say = { text: string; choices?: Choice[] };
type Data = {
  name: string; intro: string[]; sections: Record<string, string[]>; idle: string[];
  projects: { icon: string; title: string; desc: string; url: string; setup: string | null }[];
  contacts: { icon: string; title: string; url: string }[];
};

const dataEl = document.getElementById('guide-data');
const root = document.getElementById('guide');
const box = document.getElementById('guide-box');
const textEl = document.getElementById('guide-text');
const choicesEl = document.getElementById('guide-choices');
const btn = document.getElementById('guide-btn');

if (dataEl && root && box && textEl && choicesEl && btn) {
  const data: Data = JSON.parse(dataEl.textContent || '{}');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch {} },
  };

  let queue: Say[] = [];
  let typing = false, open = false, current: Say | null = null;
  let typeTimer = 0, closeTimer = 0, idleTimer = 0;
  let quiet = store.get('guide-quiet') === '1';
  const said = new Set<string>();

  const clearTimers = () => { clearInterval(typeTimer); clearTimeout(closeTimer); };

  function closeBox() {
    clearTimers(); typing = false; open = false; queue = []; current = null;
    root!.classList.remove('talk'); box!.classList.remove('open');
    scheduleIdle();
  }

  function finishTyping(full: string) {
    clearInterval(typeTimer); typing = false; textEl!.textContent = full;
    root!.classList.remove('talk');
    const c = current?.choices;
    choicesEl!.replaceChildren();
    if (c?.length) {
      c.forEach((ch) => {
        const el = document.createElement(ch.href ? 'a' : 'button') as HTMLElement;
        el.className = 'gchoice'; el.textContent = ch.label;
        if (ch.href) { (el as HTMLAnchorElement).href = ch.href; if (/^https?:/.test(ch.href)) { (el as HTMLAnchorElement).target = '_blank'; (el as HTMLAnchorElement).rel = 'noopener'; } }
        else el.addEventListener('click', (e) => { e.stopPropagation(); ch.run?.(); });
        choicesEl!.appendChild(el);
      });
      box!.classList.add('has-choices'); box!.classList.remove('has-next');
    } else {
      box!.classList.remove('has-choices');
      if (queue.length) box!.classList.add('has-next');
      else { box!.classList.remove('has-next'); closeTimer = window.setTimeout(closeBox, 7000); }
    }
  }

  function next() {
    clearTimers(); choicesEl!.replaceChildren();
    box!.classList.remove('has-choices', 'has-next');
    const line = queue.shift();
    if (!line) return closeBox();
    current = line; open = true; box!.classList.add('open');
    if (reduce) return finishTyping(line.text);
    typing = true; root!.classList.add('talk'); textEl!.textContent = '';
    let i = 0;
    typeTimer = window.setInterval(() => {
      i++; textEl!.textContent = line.text.slice(0, i);
      if (i >= line.text.length) finishTyping(line.text);
    }, 26);
  }

  function say(lines: (string | Say)[]) {
    clearTimeout(idleTimer);
    queue = lines.map((l) => (typeof l === 'string' ? { text: l } : l));
    next();
  }

  // klik dialog: lewati ketikan / lanjut ke kalimat berikut / tutup
  box.addEventListener('click', () => {
    if (typing && current) return finishTyping(current.text);
    if (current?.choices?.length) return;
    next();
  });

  /* ===== menu ===== */
  function menu() {
    say([{
      text: 'Mau lihat apa?',
      choices: [
        { label: '🧭 Daftar proyek', run: projects },
        { label: '📬 Kontak', run: contacts },
        { label: '🔁 Ulangi tur', run: () => say(data.intro) },
        { label: quiet ? '🔔 Aktifkan tips otomatis' : '🔕 Diam dulu', run: toggleQuiet },
        { label: '✖ Tutup', run: closeBox },
      ],
    }]);
  }
  function projects() {
    say([{
      text: 'Ini proyek-proyek OnePunya. Pilih satu:',
      choices: [
        ...data.projects.map((p) => ({ label: `${p.icon} ${p.title}`, run: () => project(p) })),
        { label: '← Kembali', run: menu },
      ],
    }]);
  }
  function project(p: Data['projects'][number]) {
    const choices: Choice[] = [{ label: 'Buka ↗', href: p.url }];
    if (p.setup) choices.push({ label: '📖 Panduan setup', href: `/setup/${p.setup}` });
    choices.push({ label: '← Kembali', run: projects });
    say([{ text: `${p.icon} ${p.title}: ${p.desc}`, choices }]);
  }
  function contacts() {
    say([{
      text: 'Pilih kanal buat hubungi OnePunya:',
      choices: [...data.contacts.map((c) => ({ label: `${c.icon} ${c.title}`, href: c.url })), { label: '← Kembali', run: menu }],
    }]);
  }
  function toggleQuiet() {
    quiet = !quiet; store.set('guide-quiet', quiet ? '1' : '0');
    root!.classList.toggle('quiet', quiet);
    say([quiet ? 'Oke, aku diam dulu. Klik aku kalau butuh bantuan.' : 'Siap! Aku bakal kasih tips lagi.']);
  }

  btn.addEventListener('click', () => { if (open && !current?.choices?.length && !typing) return next(); menu(); });

  /* ===== tips per section ===== */
  function watchSections() {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const key = (en.target as HTMLElement).dataset.guide!;
        if (said.has(key) || quiet || open || !data.sections[key]) return;
        said.add(key); say(data.sections[key]);
      });
    }, { rootMargin: '-40% 0px -40% 0px' });
    Object.keys(data.sections).forEach((key) => {
      const el = document.querySelector<HTMLElement>(key === 'hero' ? '.hero' : `#${key}`);
      if (el) { el.dataset.guide = key; io.observe(el); }
    });
  }

  /* ===== tips acak saat idle ===== */
  function scheduleIdle() {
    clearTimeout(idleTimer);
    if (quiet || !data.idle.length) return;
    idleTimer = window.setTimeout(() => {
      if (!open && !document.hidden) say([data.idle[(Math.random() * data.idle.length) | 0]]);
      else scheduleIdle();
    }, 25000);
  }
  ['scroll', 'pointerdown', 'keydown'].forEach((ev) => addEventListener(ev, () => { if (!open) scheduleIdle(); }, { passive: true }));

  /* ===== mulai setelah loader hilang ===== */
  function start() {
    root!.classList.add('ready'); root!.classList.toggle('quiet', quiet);
    if (store.get('guide-seen') !== '1') {
      store.set('guide-seen', '1');
      said.add('hero'); say(data.intro);
    }
    watchSections(); scheduleIdle();
  }
  const wait = window.setInterval(() => {
    if (!document.getElementById('loader')) { clearInterval(wait); window.setTimeout(start, 600); }
  }, 250);
}
