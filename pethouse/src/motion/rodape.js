// Rodapé: o título sobe por linhas com mola quando o rodapé entra; o nome gigante nasce achatado no pé e estica até o
// tamanho com uma mola elástica (por tempo, uma vez).
import gsap from 'gsap';

export function rodape() {
  const el = document.querySelector('.rodape');
  if (!el || document.documentElement.classList.contains('reduzido')) return;
  const linhas = el.querySelectorAll('.rodape__linha');
  const marca = el.querySelector('.rodape__marca');
  gsap.set(linhas, { yPercent: 118 });
  gsap.set(marca, { scaleY: 0.12 });
  const titulo = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    titulo.disconnect();
    gsap.to(linhas, { yPercent: 0, duration: 0.9, stagger: 0.1, ease: 'back.out(1.5)' });
  }, { rootMargin: '0px 0px -18% 0px' });
  titulo.observe(el);
  const nome = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    nome.disconnect();
    gsap.to(marca, { scaleY: 1, duration: 1.6, ease: 'elastic.out(1, 0.38)' });
  }, { rootMargin: '0px 0px -8% 0px' });
  nome.observe(marca);
}
