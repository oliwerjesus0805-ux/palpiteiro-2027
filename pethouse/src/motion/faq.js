// Dúvidas em conversa: uma aberta por vez (a primeira já começa aberta). Abrir: o balão da pergunta encolhe para a
// metade com contorno e a resposta cresce do canto de baixo à direita, com o avatar saltando. Teclado e toque iguais.
import gsap from 'gsap';

export function faq() {
  const lista = document.querySelector('[data-faq]');
  if (!lista) return;
  const itens = [...lista.querySelectorAll('.pergunta')];
  const reduzido = document.documentElement.classList.contains('reduzido');
  const meia = () => (innerWidth >= 992 ? '50%' : '78%');
  let aberto = null;

  function fechar(it, anima = true) {
    const b = it.querySelector('.pergunta__botao');
    const r = it.querySelector('.pergunta__resposta');
    b.setAttribute('aria-expanded', 'false');
    gsap.killTweensOf([b, r]);
    const fim = () => { it.classList.remove('is-aberta'); gsap.set(r, { clearProps: 'all' }); };
    if (!anima || reduzido) { gsap.set(b, { width: '100%' }); fim(); return; }
    gsap.to(b, { width: '100%', duration: 0.45, ease: 'power3.inOut' });
    gsap.to(r, { scale: 0.3, opacity: 0, height: 0, duration: 0.3, ease: 'power2.in', onComplete: fim });
  }
  function abrir(it, anima = true) {
    const b = it.querySelector('.pergunta__botao');
    const r = it.querySelector('.pergunta__resposta');
    const av = r.querySelector('.avatar-marca');
    const txt = r.querySelector('p');
    b.setAttribute('aria-expanded', 'true');
    it.classList.add('is-aberta');
    if (!anima || reduzido) { gsap.set(b, { width: meia() }); return; }
    gsap.to(b, { width: meia(), duration: 0.5, ease: 'power3.inOut' });
    gsap.fromTo(r, { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.55, ease: 'back.out(1.8)', delay: 0.12 });
    gsap.fromTo(av, { scale: 0 }, { scale: 1, duration: 0.5, ease: 'back.out(3)', delay: 0.3 });
    gsap.fromTo(txt, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power3.out', delay: 0.2 });
  }
  itens.forEach((it) => {
    it.querySelector('.pergunta__botao').addEventListener('click', () => {
      if (aberto === it) { fechar(it); aberto = null; return; }
      if (aberto) fechar(aberto);
      abrir(it); aberto = it;
    });
  });
  aberto = itens[0];
  abrir(itens[0], false);
  addEventListener('resize', () => { if (aberto) gsap.set(aberto.querySelector('.pergunta__botao'), { width: meia() }); });
}
