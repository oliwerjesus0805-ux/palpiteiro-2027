// Fita de fotos: anda sozinha para a esquerda (~58 px/s) e ganha velocidade com a rolagem, como quem empurra a fita.
// O trilho é duplicado para a volta não ter emenda; parado fora da tela.
import gsap from 'gsap';

export function vitrine({ lenis }) {
  const trilho = document.querySelector('[data-vitrine]');
  if (!trilho) return;
  const reduzido = document.documentElement.classList.contains('reduzido');
  [...trilho.children].forEach((f) => { const c = f.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.querySelector('img').alt = ''; trilho.append(c); });
  if (reduzido) return;
  let x = 0, largura = trilho.scrollWidth / 2, visivel = false, extra = 0;
  new ResizeObserver(() => { largura = trilho.scrollWidth / 2; }).observe(trilho);
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; }).observe(trilho);
  gsap.ticker.add((t, dt) => {
    if (!visivel) return;
    const v = Math.abs(lenis?.velocity || 0);
    extra += (Math.min(v * 9, 900) - extra) * 0.08;
    x -= ((58 + extra) * dt) / 1000;
    if (x <= -largura) x += largura;
    trilho.style.transform = `translate3d(${x}px,0,0)`;
  });
}
