const calm = () => document.documentElement.classList.contains('lite') || matchMedia('(prefers-reduced-motion:reduce)').matches;

// Partículas da entrada. Desliga sozinho se o aparelho não mantiver o ritmo.
export function particles(canvas) {
  if (calm()) return;
  const c = canvas.getContext('2d'); let w, h, last = 0, slow = 0, n = innerWidth < 700 ? 26 : 60;
  const size = () => { w = canvas.width = innerWidth; h = canvas.height = innerHeight; }; size(); addEventListener('resize', size);
  const p = Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), r: .6 + Math.random() * 1.8, v: .008 + Math.random() * .02, k: Math.random() * 6 }));
  (function loop(t) {
    if (!canvas.isConnected) return removeEventListener('resize', size);
    requestAnimationFrame(loop);
    if (document.hidden) { last = t; return; }
    const dt = Math.min((t - last) / 1000 || 0, .1); if (last && t - last > 34) slow++; else slow = Math.max(0, slow - .5); last = t;
    if (slow > 40) { document.documentElement.classList.add('lite'); canvas.remove(); return; }
    c.clearRect(0, 0, w, h); c.fillStyle = '#c9ffdc';
    for (const q of p) { q.y -= q.v * dt * 2; if (q.y < -.02) { q.y = 1.02; q.x = Math.random(); } c.globalAlpha = .25 + .25 * Math.sin(t / 700 + q.k); c.beginPath(); c.arc((q.x + Math.sin(t / 3000 + q.k) * .01) * w, q.y * h, q.r, 0, 7); c.fill(); }
  })(0);
}

export function confetti(colors = ['#2bff77', '#f5c64f', '#ffffff']) {
  if (calm()) return;
  document.getElementById('fx')?.remove();
  const cv = Object.assign(document.createElement('canvas'), { id: 'fx' }); document.body.append(cv);
  const w = cv.width = innerWidth, h = cv.height = innerHeight, c = cv.getContext('2d');
  const p = Array.from({ length: w < 700 ? 70 : 150 }, (_, i) => { const l = i % 2; return { x: l ? 0 : w, y: h * .75, vx: (l ? 1 : -1) * (200 + Math.random() * w * .7), vy: -h * (.6 + Math.random() * .8), r: Math.random() * 6, s: 5 + Math.random() * 7, w: 4 + Math.random() * 8, c: colors[i % colors.length] }; });
  let last = performance.now(); const end = last + 3200;
  (function f(t) {
    const dt = Math.min(Math.max((t - last) / 1000, 0), .05); last = t; c.clearRect(0, 0, w, h);
    for (const q of p) { q.vy += h * 1.3 * dt; q.vx *= 1 - 1.1 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.r += q.w * dt; c.save(); c.translate(q.x, q.y); c.rotate(q.r); c.scale(1, Math.cos(q.r * 1.7)); c.fillStyle = q.c; c.fillRect(-q.s / 2, -q.s / 3, q.s, q.s * .66); c.restore(); }
    t < end ? requestAnimationFrame(f) : cv.remove();
  })(last);
}
