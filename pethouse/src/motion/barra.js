// A barra fica clara quando passa por cima de um bloco na cor da tinta ([data-tinta]): observa só a faixa do topo.
export function barra() {
  const el = document.querySelector('.barra');
  const blocos = document.querySelectorAll('[data-tinta]');
  if (!el || !blocos.length) return;
  const em = new Set();
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => (e.isIntersecting ? em.add(e.target) : em.delete(e.target)));
    el.classList.toggle('is-sobre-tinta', em.size > 0);
  }, { rootMargin: '0px 0px -94% 0px' });
  blocos.forEach((b) => io.observe(b));
}
