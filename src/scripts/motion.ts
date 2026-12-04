import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initParticles } from './particles';
import { rebuild } from './reveal';

gsap.registerPlugin(ScrollTrigger);

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canHover = matchMedia('(hover: hover)').matches;
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s);

initParticles(reduce);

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

/* efek teks acak (scramble) */
const GLYPH = '█▓▒░#@%&01';
function scramble(el: HTMLElement) {
  const final = el.dataset.final ?? (el.dataset.final = el.textContent ?? '');
  const o = { p: 0 };
  gsap.to(o, {
    p: 1, duration: 0.9, ease: 'none',
    onUpdate: () => {
      const n = Math.floor(o.p * final.length);
      el.textContent = final.slice(0, n) + [...final.slice(n)].map((c) => (c === ' ' ? ' ' : GLYPH[(Math.random() * GLYPH.length) | 0])).join('');
    },
    onComplete: () => (el.textContent = final),
  });
}

function intro() {
  const tl = gsap.timeline();
  tl.from('.hud > *', { y: 14, opacity: 0, stagger: 0.08, duration: 0.5 }, 0.1)
    .from('.hero .typed, .hero .cta, .scroll', { y: 24, opacity: 0, duration: 0.7, stagger: 0.12 }, 1.1)
    .add(startTyped, 1.2);
  const h1 = $('.hero h1');
  if (h1) rebuild(h1, { tiles: 80 });
}

if (reduce) {
  $('#loader')?.remove();
  startTyped();
  document.querySelectorAll<HTMLElement>('[data-count]').forEach((e) => (e.textContent = e.dataset.count ?? '0'));
} else {
  const h1 = $('.hero h1');
  if (h1) h1.style.clipPath = "path('M0 0z')";

  /* preloader: hitung 0 → 100, lalu layar terangkat */
  const num = document.getElementById('lnum')!, fill = document.getElementById('lfill')!;
  const o = { v: 0 };
  gsap.to(o, {
    v: 100, duration: 1.6, ease: 'power2.inOut',
    onUpdate: () => { num.textContent = String(Math.round(o.v)); fill.style.width = o.v + '%'; },
    onComplete: () => gsap.to('#loader', {
      clipPath: 'inset(0 0 100% 0)', duration: 0.9, ease: 'power4.inOut', delay: 0.2,
      onStart: () => void gsap.delayedCall(0.4, intro), onComplete: () => $('#loader')?.remove(),
    }),
  });

  /* scroll halus (Lenis) + progress bar */
  const lenis = new Lenis({ lerp: 0.1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  gsap.to('#prog', { scaleX: 1, ease: 'none', scrollTrigger: { scrub: 0.2, start: 0, end: 'max' } });

  /* parallax hero */
  gsap.to('.hero', { '--py': '140px', ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  /* muncul saat scroll: kartu dibuka dengan clip-path, judul di-scramble */
  const items = gsap.utils.toArray<HTMLElement>('[data-reveal]');
  gsap.set(items, { autoAlpha: 0, y: 40 });
  ScrollTrigger.batch(items, {
    start: 'top 90%', once: true,
    onEnter: (els) => {
      const built = els.filter((e) => e.matches('.card,.repo'));
      const plain = els.filter((e) => !e.matches('.card,.repo'));
      gsap.to(plain, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.12, ease: 'power3.out', overwrite: true });
      built.forEach((e) => {
        gsap.set(e, { autoAlpha: 1, y: 0 });
        rebuild(e, { tiles: 28 });
      });
      els.forEach((e) => {
        e.querySelectorAll<HTMLElement>('[data-scramble]').forEach(scramble);
        if (e.matches('.card')) e.querySelectorAll<HTMLElement>('.host').forEach(scramble);
      });
    },
  });

  /* hitung naik (statistik) */
  document.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
    const end = Number(el.dataset.count || 0), c = { n: 0 };
    ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true,
      onEnter: () => gsap.to(c, { n: end, duration: 1.4, ease: 'power2.out', onUpdate: () => (el.textContent = String(Math.round(c.n))) }) });
  });

  /* marquee, makin kencang saat di-scroll */
  const marq = $('.marq-inner');
  if (marq) {
    const tween = gsap.to(marq, { xPercent: -50, repeat: -1, ease: 'none', duration: 28 });
    ScrollTrigger.create({ onUpdate: (self) => {
      gsap.to(tween, { timeScale: 1 + Math.min(Math.abs(self.getVelocity()) / 300, 5), duration: 0.2, overwrite: true });
      gsap.to(tween, { timeScale: 1, duration: 1, delay: 0.2 });
    } });
  }

  /* nav aktif sesuai bagian */
  document.querySelectorAll<HTMLAnchorElement>('nav li a').forEach((a) => {
    const t = document.querySelector(a.hash);
    if (t) ScrollTrigger.create({ trigger: t, start: 'top 45%', end: 'bottom 45%', toggleClass: { targets: a, className: 'on' } });
  });

  if (canHover) {
    /* kursor kustom */
    const cur = $('#cur')!;
    const cx = gsap.quickTo(cur, 'x', { duration: 0.25, ease: 'power3' });
    const cy = gsap.quickTo(cur, 'y', { duration: 0.25, ease: 'power3' });
    addEventListener('pointermove', (e) => { cx(e.clientX); cy(e.clientY); });
    document.querySelectorAll('a,.btn,.card').forEach((el) => {
      el.addEventListener('pointerenter', () => cur.classList.add('big'));
      el.addEventListener('pointerleave', () => cur.classList.remove('big'));
    });

    /* sorotan mengikuti kursor + kartu miring */
    document.querySelectorAll<HTMLElement>('.card,.repo').forEach((el) => {
      const tilt = el.classList.contains('tilt');
      const rx = tilt ? gsap.quickTo(el, 'rotationX', { duration: 0.4, ease: 'power3' }) : null;
      const ry = tilt ? gsap.quickTo(el, 'rotationY', { duration: 0.4, ease: 'power3' }) : null;
      if (tilt) gsap.set(el, { transformPerspective: 800 });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', e.clientX - r.left + 'px');
        el.style.setProperty('--my', e.clientY - r.top + 'px');
        ry?.(((e.clientX - r.left) / r.width - 0.5) * 10);
        rx?.(-((e.clientY - r.top) / r.height - 0.5) * 10);
      });
      el.addEventListener('pointerleave', () => { rx?.(0); ry?.(0); });
    });

    /* tombol magnetis */
    document.querySelectorAll<HTMLElement>('.btn').forEach((b) => {
      const x = gsap.quickTo(b, 'x', { duration: 0.4, ease: 'power3' });
      const y = gsap.quickTo(b, 'y', { duration: 0.4, ease: 'power3' });
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        x((e.clientX - (r.left + r.width / 2)) * 0.25);
        y((e.clientY - (r.top + r.height / 2)) * 0.25);
      });
      b.addEventListener('pointerleave', () => { x(0); y(0); });
    });
  }
}
