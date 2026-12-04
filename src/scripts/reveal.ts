/* Digital reconstruct — elemen dipecah jadi ubin, lalu terbang masuk
   dari arah acak + kilatan energi kuning. Lebih bersih & wah. */

const ACC = '#fff200';

type Tile = { x: number; y: number; w: number; h: number; on: boolean };
type Piece = {
  t: Tile;
  sx: number; sy: number;
  tx: number; ty: number;
  life: number;
  delay: number;
  done: boolean;
};
type Job = {
  el: HTMLElement;
  tiles: Tile[];
  cols: number;
  rows: number;
  done: number;
  rect: DOMRect;
  pieces: Piece[];
};

const cv = document.getElementById('fx') as HTMLCanvasElement | null;
const ctx = cv?.getContext('2d') ?? null;
let W = 0, H = 0;
const jobs: Job[] = [];
const sparks: { x: number; y: number; vx: number; vy: number; life: number; r: number }[] = [];
let raf = 0, last = 0;

function resize() {
  if (!cv || !ctx) return;
  const d = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth;
  H = innerHeight;
  cv.width = W * d;
  cv.height = H * d;
  ctx.setTransform(d, 0, 0, d, 0, 0);
}
resize();
addEventListener('resize', resize);

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

function applyClip(job: Job) {
  const { tiles, cols, rows } = job;
  const cw = tiles[0].w;
  const ch = tiles[0].h;
  let d = '';
  for (let r = 0; r < rows; r++) {
    let c = 0;
    while (c < cols) {
      if (!tiles[r * cols + c].on) { c++; continue; }
      const s = c;
      while (c < cols && tiles[r * cols + c].on) c++;
      const ww = (c - s) * cw + 1;
      d += `M${s * cw} ${r * ch}h${ww}v${ch + 1}h${-ww}z`;
    }
  }
  job.el.style.clipPath = d ? `path('${d}')` : "path('M0 0z')";
}

function spawnSparks(x: number, y: number, n = 5) {
  for (let i = 0; i < n; i++) {
    sparks.push({
      x, y,
      vx: rnd(-200, 200),
      vy: rnd(-200, 160),
      life: rnd(0.2, 0.42),
      r: rnd(1.4, 3),
    });
  }
}

function loop(now: number) {
  if (!ctx) return;
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  ctx.clearRect(0, 0, W, H);

  for (let ji = jobs.length - 1; ji >= 0; ji--) {
    const job = jobs[ji];
    job.rect = job.el.getBoundingClientRect();
    const jr = job.rect;

    for (const p of job.pieces) {
      if (p.done) continue;
      if (p.delay > 0) {
        p.delay -= dt;
        continue;
      }

      p.life = Math.min(1, p.life + dt * 2.9);
      const e = 1 - Math.pow(1 - p.life, 2.8); // ease-out

      const cx = p.sx + (p.tx - p.sx) * e;
      const cy = p.sy + (p.ty - p.sy) * e;
      const scale = 0.55 + e * 0.45;

      // glowing core while flying
      ctx.globalAlpha = 0.25 + e * 0.55;
      ctx.fillStyle = ACC;
      ctx.fillRect(cx, cy, p.t.w * scale, p.t.h * scale);

      // soft glow
      if (e < 0.95) {
        ctx.globalAlpha = (1 - e) * 0.55;
        ctx.fillStyle = '#fff8a0';
        ctx.beginPath();
        ctx.arc(cx + (p.t.w * scale) / 2, cy + (p.t.h * scale) / 2, 6 + (1 - e) * 16, 0, Math.PI * 2);
        ctx.fill();
      }

      if (p.life >= 1) {
        p.done = true;
        p.t.on = true;
        job.done++;
        applyClip(job);
        spawnSparks(jr.left + p.t.x + p.t.w / 2, jr.top + p.t.y + p.t.h / 2, 4);
        if (job.done >= job.tiles.length) {
          job.el.style.clipPath = '';
        }
      }
    }

    if (job.done >= job.tiles.length && job.pieces.every((p) => p.done)) {
      jobs.splice(ji, 1);
    }
  }

  // sparks
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i];
    s.life -= dt;
    if (s.life <= 0) {
      sparks.splice(i, 1);
      continue;
    }
    const a = Math.max(0, s.life / 0.4);
    ctx.globalAlpha = a;
    ctx.fillStyle = ACC;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r * a, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(255,242,0,${a * 0.75})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x - s.vx * 0.035, s.y - s.vy * 0.035);
    ctx.stroke();

    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += 50 * dt;
  }

  ctx.globalAlpha = 1;

  if (jobs.length || sparks.length) {
    raf = requestAnimationFrame(loop);
  } else {
    raf = 0;
    ctx.clearRect(0, 0, W, H);
  }
}

/** Sembunyikan elemen lalu rekonstruksi dengan ubin yang terbang masuk. */
export function rebuild(el: HTMLElement, opts: { tiles?: number } = {}) {
  if (!cv || !ctx) {
    el.style.clipPath = '';
    return;
  }

  const w = el.offsetWidth;
  const h = el.offsetHeight;
  if (!w || !h) {
    el.style.clipPath = '';
    return;
  }

  const cell = Math.max(13, Math.sqrt((w * h) / (opts.tiles ?? 40)));
  const cols = Math.ceil(w / cell);
  const rows = Math.ceil(h / cell);
  const tiles: Tile[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      tiles.push({ x: c * cell, y: r * cell, w: cell, h: cell, on: false });
    }
  }

  const rect = el.getBoundingClientRect();
  const job: Job = {
    el,
    tiles,
    cols,
    rows,
    done: 0,
    rect,
    pieces: [],
  };

  el.style.clipPath = "path('M0 0z')";

  // safety timeout
  setTimeout(() => {
    if (job.done < tiles.length) {
      tiles.forEach((t) => (t.on = true));
      job.done = tiles.length;
      el.style.clipPath = '';
    }
  }, 2600);

  tiles.forEach((t, i) => {
    const tx = rect.left + t.x;
    const ty = rect.top + t.y;

    // fly in from random direction
    const angle = Math.random() * Math.PI * 2;
    const dist = 90 + Math.random() * 240;
    const sx = tx + Math.cos(angle) * dist;
    const sy = ty + Math.sin(angle) * dist;

    job.pieces.push({
      t,
      sx, sy,
      tx, ty,
      life: 0,
      delay: (i / tiles.length) * 0.5 + Math.random() * 0.1,
      done: false,
    });
  });

  // organic order
  job.pieces.sort(() => Math.random() - 0.5);

  jobs.push(job);

  if (!raf) {
    last = performance.now();
    raf = requestAnimationFrame(loop);
  }
}
