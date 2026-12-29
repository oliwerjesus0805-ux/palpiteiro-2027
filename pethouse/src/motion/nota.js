// A nota do Google: o número sobe de 0 à nota e as estrelas enchem junto, uma vez, quando o bloco entra na tela.
import gsap from 'gsap';

export function nota() {
  const el = document.querySelector('[data-nota]');
  if (!el || document.documentElement.classList.contains('reduzido')) return;
  const corte = document.querySelector('.google__corte');
  const texto = el.dataset.nota, fim = parseFloat(texto.replace(',', '.')), largura = parseFloat(corte.getAttribute('width'));
  const v = { n: 0 };
  const pinta = () => { el.textContent = v.n.toFixed(1).replace('.', ','); corte.setAttribute('width', (largura * v.n) / fim); };
  pinta();
  new IntersectionObserver(([e], obs) => {
    if (!e.isIntersecting) return;
    obs.disconnect();
    gsap.to(v, { n: fim, duration: 1.4, ease: 'power3.out', onUpdate: pinta, onComplete: () => { el.textContent = texto; } });
  }, { threshold: 0.35 }).observe(el);
}
