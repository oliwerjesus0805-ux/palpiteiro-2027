// Títulos duplos: a cópia da tinta, atrás do preto, escorrega até ~3,6 px na direção do mouse (mais longe do centro do
// título, mais deslocada; nunca menos de ~1 px). Fora da seção, volta ao deslocamento de descanso.
import gsap from 'gsap';

export function titulosDuplos() {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const MAX = 3.6;
  document.querySelectorAll('[data-titulo-duplo]').forEach((t) => {
    const tinta = t.querySelector('.titulo-duplo__tinta');
    const zona = t.closest('section, footer') || t;
    const x = gsap.quickTo(tinta, 'x', { duration: 0.24, ease: 'power1.out' });
    const y = gsap.quickTo(tinta, 'y', { duration: 0.24, ease: 'power1.out' });
    zona.addEventListener('pointermove', (e) => {
      const r = t.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const raio = Math.max(r.width, r.height) / 2 || 100;
      const forca = Math.min(1, Math.max(0.28, Math.hypot(dx, dy) / raio)) * MAX;
      const a = Math.atan2(dy, dx);
      x(Math.cos(a) * forca); y(Math.sin(a) * forca);
    });
    zona.addEventListener('pointerleave', () => { x(2); y(2); });
  });
}
