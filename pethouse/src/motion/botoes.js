// Botões magnéticos ([data-magnetico]): com o mouse em cima, o botão vai ~30% na direção do cursor e o conteúdo mais
// ~12%; ao sair, volta com uma mola curta. Só no mouse (no toque não existe "em cima").
import gsap from 'gsap';

export function botoes() {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  document.querySelectorAll('[data-magnetico]').forEach((b) => {
    const dentro = b.querySelectorAll('.botao__texto, .botao__seta');
    const ir = { x: gsap.quickTo(b, 'x', { duration: 0.35, ease: 'power3.out' }), y: gsap.quickTo(b, 'y', { duration: 0.35, ease: 'power3.out' }) };
    b.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || document.documentElement.classList.contains('is-scrolling')) return;
      const r = b.getBoundingClientRect();
      const x0 = r.left - gsap.getProperty(b, 'x') + r.width / 2;
      const y0 = r.top - gsap.getProperty(b, 'y') + r.height / 2;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      ir.x(dx * 0.3); ir.y(dy * 0.3);
      gsap.to(dentro, { x: dx * 0.12, y: dy * 0.12, duration: 0.35, ease: 'power3.out', overwrite: 'auto' });
    });
    b.addEventListener('pointerleave', () => {
      gsap.to(b, { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1, 0.45)', overwrite: true });
      gsap.to(dentro, { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1, 0.45)', overwrite: true });
    });
  });
}
