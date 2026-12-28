/* Dunia piksel di hero + mini game lompat bug.
   Warna diambil dari CSS variables situs (--bg, --panel, --ink, --acc, --mute)
   jadi palet tidak berubah. */

type Sprite = string[];
type Bug = { x: number; ok?: number };

export function initWorld(reduce: boolean) {
  const hero = document.querySelector<HTMLElement>('.hero');
  const sky = document.getElementById('sky') as HTMLCanvasElement | null;
  const run = document.getElementById('run') as HTMLCanvasElement | null;
  const msg = document.getElementById('gmsg');
  const btn = document.getElementById('jump') as HTMLButtonElement | null;
  if (!hero || !sky || !run || !msg || !btn) return;
  const a = sky.getContext('2d');
  const b = run.getContext('2d');
  if (!a || !b) return;

  const cs = getComputedStyle(document.documentElement);
  const v = (name: string, fallback: string) => (cs.getPropertyValue(name).trim() || fallback);
  const C = {
    bg: v('--bg', '#e9e9e6'),
    panel: v('--panel', '#f6f6f3'),
    ink: v('--ink', '#161616'),
    acc: v('--acc', '#fff200'),
    mute: v('--mute', '#6b6b68'),
    gold: '#c9bf00',
  };
  const inkA = (alpha: number) => `rgba(22,22,22,${alpha})`;

  // sprite piksel: H rambut, S kulit, K mata, C baju, W kaki, V sepatu
  const SP: Sprite = ['..HHHH..', '.HHHHHH.', '.HHSSSS.', '.HSSKSK.', '..SSSS..', '.CCCCCC.', 'SCCCCCCS', '.CCCCCC.', '..WWWW..'];
  const LG: Sprite[] = [
    ['.WW..WW.', 'VV....VV'],
    ['..WWWW..', '..VVVV..'],
    ['.WWWWW..', 'VV..VV..'],
  ];
  const BUG: Sprite = ['M.....M..', '.M...M...', '..MMMMM..', '.MWKMWKM.', 'MMMMMMMMM', '.M.M.M.M.'];
  const PAL: Record<string, string> = { H: C.ink, S: C.panel, K: C.ink, C: C.acc, W: C.panel, V: C.ink, M: C.ink };
  const spr = (g: CanvasRenderingContext2D, m: Sprite, x: number, y: number) =>
    m.forEach((l, j) =>
      [...l].forEach((c, i) => {
        if (c === '.') return;
        g.fillStyle = c === 'W' && m === BUG ? C.acc : PAL[c];
        g.fillRect((x + i) | 0, (y + j) | 0, 1, 1);
      })
    );

  const mk = (w: number, h: number) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };
  let W = 0, H = 0, S = 4, layers: [HTMLCanvasElement, number][] = [], stars: number[][] = [], clouds: number[][] = [], gy = 0;
  const LW = 640;

  // lapisan gunung yang menyambung ujung ke ujung
  const range = (base: number, amp: number, k: number, col: string, lit: string | null, pine = false) => {
    const c = mk(LW, H);
    const g = c.getContext('2d')!;
    const y = (x: number) => {
      const t = (x / LW) * 2 * Math.PI;
      return Math.round(base - amp * (0.5 * Math.abs(Math.sin(t * k)) + 0.3 * Math.abs(Math.sin(t * (k + 2) + 1)) + 0.12 * Math.sin(t * k * 7)));
    };
    for (let x = 0; x < LW; x++) {
      const q = y(x), d = y(x + 2) - y(x - 2);
      g.fillStyle = col;
      g.fillRect(x, q, 1, H - q);
      if (lit && d > 0) {
        g.fillStyle = lit;
        const n = Math.min(12, 3 + d * 2);
        for (let i = 0; i < n; i++) if (i < n / 2 || (x + i) % 2) g.fillRect(x, q + i, 1, 1);
      }
    }
    if (pine) {
      for (let x = 8; x < LW - 8; x += 9 + ((x * 7) % 17)) {
        const q = y(x) + 2, h = 9 + ((x * 13) % 9);
        g.fillStyle = col;
        for (let i = 0; i < h; i++) {
          const w = Math.floor((i % 4) + i / 3.2);
          g.fillRect(x - w, q - h + i, w * 2 + 1, 1);
        }
      }
    }
    return c;
  };

  const size = () => {
    const r = hero.getBoundingClientRect();
    const px = innerWidth > 700 ? 4 : 3;
    S = px;
    W = Math.max(1, Math.ceil(r.width / px));
    H = Math.max(1, Math.ceil(r.height / px));
    sky.width = W + Math.round(40 / px);
    sky.height = H;
    run.width = W;
    run.height = H;
    gy = H - Math.round(46 / px);
    layers = [
      [range(H * 0.66, H * 0.36, 2, inkA(0.08), inkA(0.16)), 3],
      [range(H * 0.76, H * 0.2, 3, inkA(0.15), inkA(0.22)), 8],
      [range(H * 0.88, H * 0.13, 4, inkA(0.28), null, true), 17],
    ];
    stars = Array.from({ length: 46 }, (_, i) => [(i * 97) % sky.width, (i * 53) % Math.round(H * 0.5), i % 7]);
    clouds = [[20, 0.13, 34], [W * 0.55, 0.24, 46], [W * 0.9, 0.09, 28]];
  };

  const moon = () => {
    const x0 = Math.round(sky.width * (innerWidth > 700 ? 0.82 : 0.76));
    const r = Math.round(Math.min(W * 0.2, H * (innerWidth > 700 ? 0.24 : 0.18)));
    const y0 = Math.round(H * (innerWidth > 700 ? 0.34 : 0.36));
    for (let y = -r; y <= r; y++) {
      const w = Math.floor(Math.sqrt(r * r - y * y));
      a.fillStyle = C.acc;
      a.fillRect(x0 - w, y0 + y, w * 2, 1);
      const z = Math.floor(Math.sqrt(Math.max(0, r * r - (y + r * 0.12) ** 2)) - r * 0.2);
      a.fillStyle = C.gold;
      if (z > -w) a.fillRect(x0 + Math.max(-w, z - (y & 1)), y0 + y, w - Math.max(-w, z - (y & 1)), 1);
    }
    a.fillStyle = inkA(0.12);
    for (const [p, q, u] of [[-0.55, -0.35, 0.14], [-0.2, -0.68, 0.09], [-0.7, 0.15, 0.1], [0.35, -0.6, 0.07]]) {
      const R = Math.round(r * u);
      for (let y = -R; y <= R; y++) {
        const w = Math.floor(Math.sqrt(R * R - y * y));
        a.fillRect(x0 + Math.round(r * p) - w, y0 + Math.round(r * q) + y, w * 2, 1);
      }
    }
  };

  let t = 0, last = 0, px = 0, vy = 0, bugs: Bug[] = [], next = 1.2, state: 'demo' | 'play' | 'over' = 'demo', score = 0, over = 0, best = 0;
  const X = () => Math.round(W * (innerWidth > 700 ? 0.22 : 0.2));
  const say = (m: string) => {
    if (msg.textContent !== m) msg.textContent = m;
  };

  const paint = () => {
    // langit
    a.fillStyle = C.bg;
    a.fillRect(0, 0, sky.width, H);
    a.fillStyle = C.panel;
    a.fillRect(0, 0, sky.width, (H * 0.34) | 0);
    a.fillStyle = inkA(0.04);
    a.fillRect(0, (H * 0.52) | 0, sky.width, H);
    for (const [x, y, k] of stars) {
      if ((t * 1.3 + k) % 7 < 0.5) continue;
      a.fillStyle = k ? inkA(0.45) : C.gold;
      a.fillRect(x, y, 1, 1);
      if (k === 3) {
        a.fillRect(x - 1, y, 3, 1);
        a.fillRect(x, y - 1, 1, 3);
      }
    }
    moon();
    a.fillStyle = inkA(0.18);
    for (const [x, y, w] of clouds) {
      const p = Math.round(((x + t * 2.2) % (sky.width + w * 2)) - w);
      const q = Math.round(H * y);
      a.fillRect(p, q, w, 3);
      a.fillRect(p + 5, q - 3, w - 16, 3);
      a.fillRect(p + 9, q - 5, w - 28, 2);
      a.fillRect(p - 6, q + 3, w + 3, 2);
    }
    for (const [c, sp] of layers) {
      const o = Math.floor((t * sp) % LW);
      for (let x = -o; x < sky.width; x += LW) a.drawImage(c, x, 0);
    }

    // tanah
    b.clearRect(0, 0, W, H);
    const o = Math.floor(t * 44);
    b.fillStyle = C.ink;
    b.fillRect(0, gy, W, H - gy);
    b.fillStyle = C.acc;
    b.fillRect(0, gy, W, 2);
    for (let x = -(o % 12); x < W; x += 12) {
      b.fillStyle = C.mute;
      b.fillRect(x, gy + 2, 6, 1);
      b.fillRect(x + 2, gy + 3, 2, 1);
    }
    for (const g of bugs) spr(b, BUG, g.x, gy - 6 + ((Math.floor(t * 8) % 2 ? 0 : -1) * ((g.x % 2) | 0)));
    const y = gy - 11 - px;
    const f = px > 0 ? 2 : Math.floor(t * 9) % 2;
    if (state !== 'over' || Math.floor(t * 10) % 2) spr(b, [...SP, ...LG[f]], X(), y);
  };

  const step = (d: number) => {
    t += d;
    const sp = state === 'play' ? 52 + Math.min(40, score * 3) : 46;
    if (state === 'over') {
      over -= d;
      if (over <= 0) {
        state = 'demo';
        bugs = [];
        say('Tap layar untuk lompat');
        if (btn) btn.textContent = 'Main';
      }
      return;
    }
    next -= d;
    if (next <= 0) {
      bugs.push({ x: W + 4 });
      next = 1.5 + Math.random() * 1.3;
    }
    if (px > 0 || vy > 0) {
      px = Math.max(0, px + vy * d);
      vy -= 330 * d;
      if (px === 0) vy = 0;
    }
    for (const g of bugs) {
      g.x -= sp * d;
      const q = g.x - X();
      if (state === 'demo' && q > 0 && q < 19 && px === 0) vy = 108;
      if (!g.ok && q < -9) {
        g.ok = 1;
        if (state === 'play') {
          score++;
          say('Bug dilewati: ' + score);
        }
      }
      if (state === 'play' && q < 6 && q > -6 && px < 5) {
        state = 'over';
        over = 5;
        best = Math.max(best, score);
        say(`Kena bug! Skor ${score}, terbaik ${best}`);
        if (btn) btn.textContent = 'Ulang';
      }
    }
    bugs = bugs.filter((g) => g.x > -12);
  };

  const jump = () => {
    if (reduce) return;
    if (state !== 'play') {
      if (state === 'over' && over > 4.6) return;
      state = 'play';
      score = 0;
      bugs = [];
      next = 1;
      px = 0;
      vy = 0;
      say('Lompati bug-nya!');
      if (btn) btn.textContent = 'Lompat';
    }
    if (px === 0) vy = 108;
  };

  hero.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('a,button')) return;
    jump();
  });
  btn.addEventListener('click', () => jump());

  const loop = (n: number) => {
    const d = Math.min(0.05, (n - last) / 1000);
    if (d > 0.015) {
      last = n;
      if (!reduce && scrollY < hero.offsetHeight && !document.hidden) {
        step(d);
        paint();
      }
    }
    requestAnimationFrame(loop);
  };

  let ow = 0;
  addEventListener('resize', () => {
    if (innerWidth !== ow || Math.abs(hero.offsetHeight / S - H) > 30) {
      ow = innerWidth;
      size();
      paint();
    }
  });

  ow = innerWidth;
  size();
  say('Tap layar untuk lompat');
  paint();
  if (btn) btn.textContent = 'Main';
  requestAnimationFrame(loop);
}
