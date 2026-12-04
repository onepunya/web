export function initParticles(reduce: boolean) {
  const cv = document.getElementById('bg') as HTMLCanvasElement | null;
  const ctx = cv?.getContext('2d');
  if (!cv || !ctx) return;

  const pal = ['#161616', '#161616', '#c9bf00', '#161616', '#fff200'];
  let W = 0, H = 0, mx = -999, my = -999;
  let pts: { x: number; y: number; vx: number; vy: number; r: number; c: string }[] = [];

  const size = () => {
    W = cv.width = innerWidth;
    H = cv.height = innerHeight;
    const n = Math.min(100, Math.floor((W * H) / 14000));
    pts = Array.from({ length: n }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.45,
      vy: (Math.random() - 0.5) * 0.45,
      r: Math.random() * 2.2 + 0.8,
      c: pal[(Math.random() * pal.length) | 0],
    }));
  };
  size();
  addEventListener('resize', size);
  addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; });

  const frame = () => {
    ctx.clearRect(0, 0, W, H);

    for (const p of pts) {
      const dx = p.x - mx, dy = p.y - my, d = Math.hypot(dx, dy);
      if (d < 140) {
        p.vx += (dx / d) * 0.07;
        p.vy += (dy / d) * 0.07;
      }
      p.vx *= 0.985;
      p.vy *= 0.985;
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > W) p.vx *= -1;
      if (p.y < 0 || p.y > H) p.vy *= -1;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, 6.283);
      ctx.fillStyle = p.c;
      ctx.globalAlpha = 0.75;
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i], b = pts[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 120) {
          const t = 1 - d / 120;
          const isAcc = a.c === '#fff200' || b.c === '#fff200' || a.c === '#c9bf00' || b.c === '#c9bf00';
          ctx.strokeStyle = isAcc
            ? `rgba(255,242,0,${0.22 * t})`
            : `rgba(22,22,22,${0.14 * t})`;
          ctx.lineWidth = isAcc ? 1.1 : 0.9;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    if (!reduce) requestAnimationFrame(frame);
  };
  frame();
}
