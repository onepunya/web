import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initWorld } from './world';

gsap.registerPlugin(ScrollTrigger);

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s);
const wait = (ms: number) => new Promise<void>((k) => setTimeout(k, ms));

initWorld(reduce);

/* teks mengetik */
function startTyped() {
  const el = document.getElementById('typed');
  if (!el) return;
  const words: string[] = JSON.parse(el.dataset.words || '[]');
  if (reduce || !words.length) return void (el.textContent = words[0] ?? '');
  let w = 0, i = 0, del = false;
  const tick = () => {
    const word = words[w];
    el.textContent = word.slice(0, i);
    if (!del && i === word.length) { del = true; return void setTimeout(tick, 1300); }
    if (del && i === 0) { del = false; w = (w + 1) % words.length; }
    i += del ? -1 : 1;
    setTimeout(tick, del ? 35 : 70);
  };
  tick();
}

const root = document.documentElement;
const intro = $('#intro');

/* tirai pembuka: angka naik 0 → 100, bar terisi, blok terbuka */
if (reduce) {
  root.classList.remove('intro', 'open');
  intro?.remove();
  startTyped();
  document.querySelectorAll<HTMLElement>('[data-count]').forEach((e) => (e.textContent = e.dataset.count ?? '0'));
} else if (intro) {
  const num = document.getElementById('lnum');
  const t0 = performance.now();
  const tick = (now: number) => {
    const k = Math.min(1, (now - t0) / 1400);
    if (num) num.textContent = String(Math.round(k * 100));
    if (k < 1) requestAnimationFrame(tick);
    else {
      root.classList.add('open');
      setTimeout(startTyped, 900);
      setTimeout(() => { root.classList.remove('intro', 'open'); intro.remove(); }, 1000);
    }
  };
  requestAnimationFrame(tick);
} else {
  root.classList.remove('intro');
  startTyped();
}

/* scroll halus + progress bar */
const lenis = reduce ? null : new Lenis({ lerp: 0.1 });
if (lenis) {
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  gsap.to('#prog', { scaleX: 1, ease: 'none', scrollTrigger: { scrub: 0.2, start: 0, end: 'max' } });
}

/* hitung naik (statistik) */
document.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
  const end = Number(el.dataset.count || 0), c = { n: 0 };
  ScrollTrigger.create({
    trigger: el, start: 'top 92%',
    onEnter: () => gsap.to(c, { n: end, duration: 1.2, ease: 'power2.out', overwrite: true, onUpdate: () => (el.textContent = String(Math.round(c.n))) }),
  });
});

/* transisi blok piksel saat pindah bagian */
const wipe = $('#wipe');
let busy = false;
if (wipe && !reduce) {
  document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', async (e) => {
      const id = a.getAttribute('href');
      if (!id || id === '#') return;
      const target = document.querySelector<HTMLElement>(id);
      if (!target) return;
      e.preventDefault();
      if (busy) return;
      busy = true;
      wipe.classList.add('on');
      await wait(450);
      if (lenis) lenis.scrollTo(target, { immediate: true });
      else target.scrollIntoView();
      await wait(60);
      wipe.classList.remove('on');
      await wait(460);
      busy = false;
    });
  });
}

/* elemen yang muncul saat digulir, diulang tiap kali terlihat */
const reveals = [...document.querySelectorAll<HTMLElement>('[data-reveal]')];
reveals.forEach((el) => el.classList.add('rv'));
document.querySelectorAll<HTMLElement>('.info-grid').forEach((g) => {
  [...g.children].forEach((c, i) => {
    const el = c as HTMLElement;
    el.classList.add(['kiri', 'zoom', 'kanan'][i % 3]);
    el.style.setProperty('--w', `${i * 0.12}s`);
  });
});
document.querySelectorAll<HTMLElement>('.grid').forEach((g) => {
  [...g.children].forEach((c, i) => {
    const el = c as HTMLElement;
    el.classList.add(i % 2 ? 'kanan' : 'kiri');
    el.style.setProperty('--w', `${i * 0.1}s`);
  });
});
$('.dev-panel')?.classList.add('zoom');

/* kalimat yang menyala kata demi kata saat digulir */
const wordEls = [...document.querySelectorAll<HTMLElement>('[data-words]')];
const wordSpans = wordEls.map((el) => {
  const words = (el.textContent || '').trim().split(/\s+/);
  el.textContent = '';
  return words.map((w) => {
    const s = document.createElement('span');
    s.className = 'w';
    s.textContent = w;
    el.append(s, ' ');
    return s;
  });
});

const hero = $('.hero');
const title = $('.hero h1');
const sides = [...document.querySelectorAll<HTMLElement>('.hero .typed,.hero .cta,.hero .scroll')];

const top = (e: HTMLElement) => {
  let t = 0;
  let n: HTMLElement | null = e;
  while (n) {
    t += n.offsetTop;
    n = n.offsetParent as HTMLElement | null;
  }
  return t;
};

let due = 0;
const draw = () => {
  due = 0;
  if (reduce) return;
  const vh = innerHeight, q = scrollY, max = root.scrollHeight - vh;

  /* hero: nama bergeser kiri, tombol bergeser kanan saat digulir */
  if (hero) {
    const p = Math.min(1, Math.max(0, q / hero.offsetHeight));
    if (title) {
      title.style.transform = `translateX(${-p * 110}%)`;
      title.style.opacity = String(1 - p * 0.9);
    }
    sides.forEach((el) => {
      el.style.transform = `translateX(${p * 110}%)`;
      el.style.opacity = String(1 - p * 0.9);
    });
  }

  /* tiap bagian masuk lagi setiap kali terlihat */
  for (const e of reveals) {
    const t = top(e);
    const w = (t > q + vh * 0.88 && q < max - 4) || t + e.offsetHeight < q;
    const was = e.classList.contains('wait');
    if (was !== w) e.classList.toggle('wait', w);
  }

  /* kata menyala */
  for (let i = 0; i < wordEls.length; i++) {
    const el = wordEls[i];
    const k = (q + vh * 0.92 - top(el)) / (vh * 0.45);
    const ws = wordSpans[i];
    for (let j = 0; j < ws.length; j++) ws[j].classList.toggle('lit', k * ws.length > j || q >= max - 4);
  }
};
const ask = () => {
  if (!due) due = requestAnimationFrame(draw);
};
addEventListener('scroll', ask, { passive: true });
addEventListener('resize', ask);
ask();
