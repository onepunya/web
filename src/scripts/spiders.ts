/* Robot laba-laba kecil yang "membangun ulang" sebuah elemen: elemen disembunyikan,
   lalu tiap ubin (tile) dimunculkan saat seorang laba-laba tiba dan mengelasnya. */
const INK = '#161616', ACC = '#fff200';
const EMPTY = "path('M0 0z')";

type Tile = { x: number; y: number; w: number; h: number; on: boolean };
type Job = { el: HTMLElement; tiles: Tile[]; cols: number; rows: number; pending: Tile[]; done: number; rect: DOMRect };
type Leg = { rest: number; fx: number; fy: number; sx: number; sy: number; tx: number; ty: number; t: number; step: boolean; grp: number };

const cv = document.getElementById('spiders') as HTMLCanvasElement | null;
const ctx = cv?.getContext('2d') ?? null;
let W = 0, H = 0;
const spiders: Spider[] = [];
const flashes: { job: Job; t: Tile; life: number }[] = [];
const sparks: { x: number; y: number; vx: number; vy: number; life: number }[] = [];
let raf = 0, last = 0;

function resize() {
  if (!cv || !ctx) return;
  const d = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  cv.width = W * d; cv.height = H * d;
  ctx.setTransform(d, 0, 0, d, 0, 0);
}
resize();
addEventListener('resize', resize);

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const angDiff = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

function applyClip(job: Job) {
  const { tiles, cols, rows } = job;
  const cw = tiles[0].w, ch = tiles[0].h;
  let d = '';
  for (let r = 0; r < rows; r++) {
    let c = 0;
    while (c < cols) {
      if (!tiles[r * cols + c].on) { c++; continue; }
      const s = c;
      while (c < cols && tiles[r * cols + c].on) c++;
      const w = (c - s) * cw + 1;
      d += `M${s * cw} ${r * ch}h${w}v${ch + 1}h${-w}z`;
    }
  }
  job.el.style.clipPath = `path('${d || 'M0 0z'}')`;
}

class Spider {
  x: number; y: number; a = rnd(0, 6.283); r = rnd(5.5, 8.5); speed = rnd(650, 950);
  tile: Tile | null = null; weld = 0; leaving = false; ex = 0; ey = 0; dead = false;
  legs: Leg[] = [];
  constructor(public job: Job, x: number, y: number) {
    this.x = x; this.y = y;
    const base = [0.5, 1.0, 1.65, 2.35];
    for (const side of [1, -1]) base.forEach((b, i) => {
      const L: Leg = { rest: side * b, fx: 0, fy: 0, sx: 0, sy: 0, tx: 0, ty: 0, t: 1, step: false, grp: (i + (side > 0 ? 0 : 1)) % 2 };
      this.legs.push(L);
    });
    this.legs.forEach((l) => { const p = this.restPos(l); l.fx = p.x; l.fy = p.y; });
  }
  get len() { return this.r * 3.4; }
  restPos(l: Leg) { const an = this.a + l.rest; return { x: this.x + Math.cos(an) * this.len, y: this.y + Math.sin(an) * this.len }; }
  pick() {
    const p = this.job.pending;
    if (!p.length) { this.leave(); return; }
    const jr = this.job.rect;
    let best = 0, bd = 1e9;
    for (let k = 0; k < Math.min(4, p.length); k++) {
      const i = (Math.random() * p.length) | 0, t = p[i];
      const d = Math.hypot(jr.left + t.x + t.w / 2 - this.x, jr.top + t.y + t.h / 2 - this.y);
      if (d < bd) { bd = d; best = i; }
    }
    this.tile = p.splice(best, 1)[0];
  }
  leave() {
    this.leaving = true; this.tile = null;
    const s = (Math.random() * 4) | 0;
    this.ex = s === 0 ? -80 : s === 1 ? W + 80 : rnd(0, W);
    this.ey = s === 2 ? -80 : s === 3 ? H + 80 : rnd(0, H);
  }
  update(dt: number) {
    const jr = this.job.rect;
    let tx = this.ex, ty = this.ey;
    if (!this.leaving) {
      if (!this.tile && this.weld <= 0) this.pick();
      if (this.tile) { tx = jr.left + this.tile.x + this.tile.w / 2; ty = jr.top + this.tile.y + this.tile.h / 2; }
    }
    if (this.weld > 0) {
      this.weld -= dt;
      if (this.weld <= 0) this.pick();
    } else {
      const dx = tx - this.x, dy = ty - this.y, dist = Math.hypot(dx, dy);
      this.a += Math.max(-16 * dt, Math.min(16 * dt, angDiff(this.a, Math.atan2(dy, dx))));
      const sp = this.leaving ? this.speed : Math.min(this.speed, dist * 14 + 120);
      this.x += Math.cos(this.a) * sp * dt; this.y += Math.sin(this.a) * sp * dt;
      if (!this.leaving && this.tile && dist < 5) {
        this.tile.on = true; this.job.done++;
        flashes.push({ job: this.job, t: this.tile, life: 0.35 });
        for (let i = 0; i < 6; i++) sparks.push({ x: this.x, y: this.y, vx: rnd(-120, 120), vy: rnd(-120, 120), life: rnd(0.15, 0.3) });
        applyClip(this.job);
        if (this.job.done >= this.job.tiles.length) this.job.el.style.clipPath = '';
        this.weld = 0.05; this.tile = null;
      }
      if (this.leaving && (this.x < -60 || this.x > W + 60 || this.y < -60 || this.y > H + 60)) this.dead = true;
    }
    this.stepLegs(dt);
  }
  stepLegs(dt: number) {
    const hx = Math.cos(this.a), hy = Math.sin(this.a);
    for (const l of this.legs) {
      if (l.step) {
        l.t += dt / 0.05;
        if (l.t >= 1) { l.t = 1; l.step = false; l.fx = l.tx; l.fy = l.ty; }
        else { l.fx = l.sx + (l.tx - l.sx) * l.t; l.fy = l.sy + (l.ty - l.sy) * l.t; }
        continue;
      }
      const p = this.restPos(l);
      if (Math.hypot(l.fx - p.x, l.fy - p.y) > this.len * 0.42 && !this.legs.some((o) => o.step && o.grp !== l.grp)) {
        l.step = true; l.t = 0; l.sx = l.fx; l.sy = l.fy;
        l.tx = p.x + hx * this.len * 0.35; l.ty = p.y + hy * this.len * 0.35;
      }
    }
  }
  draw(c: CanvasRenderingContext2D) {
    const hx = Math.cos(this.a), hy = Math.sin(this.a), r = this.r;
    c.strokeStyle = INK; c.lineWidth = 1.5; c.lineJoin = 'round';
    this.legs.forEach((l, i) => {
      const k = i % 4, hip = { x: this.x + hx * r * (0.55 - k * 0.3), y: this.y + hy * r * (0.55 - k * 0.3) };
      const dx = l.fx - hip.x, dy = l.fy - hip.y, d = Math.hypot(dx, dy) || 1;
      const mx = (hip.x + l.fx) / 2, my = (hip.y + l.fy) / 2, seg = this.len * 0.62;
      const h = Math.sqrt(Math.max(0, seg * seg - (d / 2) ** 2));
      let nx = -dy / d, ny = dx / d;
      if (nx * (mx - this.x) + ny * (my - this.y) < 0) { nx = -nx; ny = -ny; }
      c.beginPath(); c.moveTo(hip.x, hip.y); c.lineTo(mx + nx * h, my + ny * h); c.lineTo(l.fx, l.fy); c.stroke();
    });
    c.fillStyle = INK;
    c.beginPath(); c.arc(this.x - hx * r * 0.45, this.y - hy * r * 0.45, r * 0.85, 0, 6.283); c.fill();
    c.beginPath(); c.arc(this.x + hx * r * 0.7, this.y + hy * r * 0.7, r * 0.5, 0, 6.283); c.fill();
    c.fillStyle = ACC;
    c.beginPath(); c.arc(this.x + hx * r * 0.95, this.y + hy * r * 0.95, r * 0.22, 0, 6.283); c.fill();
    c.beginPath(); c.arc(this.x - hx * r * 0.5, this.y - hy * r * 0.5, r * 0.28, 0, 6.283); c.fill();
  }
}

function loop(now: number) {
  if (!ctx) return;
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  ctx.clearRect(0, 0, W, H);
  const jobs = new Set<Job>();
  spiders.forEach((s) => jobs.add(s.job));
  flashes.forEach((f) => jobs.add(f.job));
  jobs.forEach((j) => (j.rect = j.el.getBoundingClientRect()));

  for (let i = flashes.length - 1; i >= 0; i--) {
    const f = flashes[i];
    f.life -= dt;
    if (f.life <= 0) { flashes.splice(i, 1); continue; }
    ctx.globalAlpha = (f.life / 0.35) * 0.6; ctx.fillStyle = ACC;
    ctx.fillRect(f.job.rect.left + f.t.x, f.job.rect.top + f.t.y, f.t.w, f.t.h);
  }
  ctx.globalAlpha = 1;
  for (let i = spiders.length - 1; i >= 0; i--) {
    const s = spiders[i];
    s.update(dt);
    if (s.dead) { spiders.splice(i, 1); continue; }
    s.draw(ctx);
  }
  ctx.strokeStyle = '#ffd400'; ctx.lineWidth = 1.5;
  for (let i = sparks.length - 1; i >= 0; i--) {
    const p = sparks[i];
    p.life -= dt;
    if (p.life <= 0) { sparks.splice(i, 1); continue; }
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.vx * 0.04, p.y + p.vy * 0.04); ctx.stroke();
    p.x += p.vx * dt; p.y += p.vy * dt;
  }
  if (spiders.length || flashes.length || sparks.length) raf = requestAnimationFrame(loop);
  else { raf = 0; ctx.clearRect(0, 0, W, H); }
}

/* Sembunyikan el lalu bangun ulang ubin demi ubin oleh `spiders` laba-laba. */
export function rebuild(el: HTMLElement, opts: { spiders?: number; tiles?: number } = {}) {
  if (!cv || !ctx) { el.style.clipPath = ''; return; }
  const w = el.offsetWidth, h = el.offsetHeight;
  if (!w || !h) { el.style.clipPath = ''; return; }
  const cell = Math.max(12, Math.sqrt((w * h) / (opts.tiles ?? 30)));
  const cols = Math.ceil(w / cell), rows = Math.ceil(h / cell);
  const tiles: Tile[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) tiles.push({ x: c * cell, y: r * cell, w: cell, h: cell, on: false });
  const job: Job = { el, tiles, cols, rows, pending: [...tiles].sort(() => Math.random() - 0.5), done: 0, rect: el.getBoundingClientRect() };
  el.style.clipPath = EMPTY;

  setTimeout(() => {
    if (job.done >= tiles.length) return;
    tiles.forEach((t) => (t.on = true)); job.pending = []; job.done = tiles.length; el.style.clipPath = '';
  }, 3000);
  const n = Math.min(opts.spiders ?? 6, Math.max(0, 90 - spiders.length));
  const cx = job.rect.left + w / 2, cy = job.rect.top + h / 2;
  const sides = ['b', 'b', 'l', 'r', 't'];
  for (let i = 0; i < n; i++) {
    const s = sides[(Math.random() * sides.length) | 0];
    const x = s === 'l' ? -30 : s === 'r' ? W + 30 : Math.max(0, Math.min(W, cx + rnd(-320, 320)));
    const y = s === 't' ? -30 : s === 'b' ? H + 30 : Math.max(0, Math.min(H, cy + rnd(-260, 260)));
    spiders.push(new Spider(job, x, y));
  }
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
}
