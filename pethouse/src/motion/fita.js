// Fita do slogan: o texto corre sem parar pelo caminho (startOffset), só enquanto a fita está na tela; a faixa se
// desenha da ponta direita para a esquerda quando o topo dela passa de ~85% da altura da tela, e a máscara leva o
// texto junto. Depois de desenhada, a máscara sai (o Safari agradece).
import gsap from 'gsap';

export function fita() {
  const raiz = document.querySelector('.fita');
  if (!raiz) return;
  const faixa = raiz.querySelector('.fita__faixa');
  const mascara = raiz.querySelector('.fita__mascara');
  const grupo = raiz.querySelector('.fita__grupo');
  const tp = raiz.querySelector('textPath');
  const unidade = raiz.querySelector('.fita__unidade');
  const reduzido = document.documentElement.classList.contains('reduzido');

  const L = faixa.getTotalLength();
  const d = { s: L };
  const desenha = () => [faixa, mascara].forEach((p) => { p.style.strokeDasharray = `${L} ${L}`; p.style.strokeDashoffset = -d.s; });
  if (reduzido) { d.s = 0; desenha(); grupo.removeAttribute('mask'); return; }
  desenha();

  let corre = null;
  document.fonts.ready.then(() => {
    const w = unidade.getComputedTextLength();
    corre = gsap.fromTo(tp, { attr: { startOffset: 0 } }, { attr: { startOffset: -w }, duration: w / 68, ease: 'none', repeat: -1, paused: true });
    if (visivel) corre.play();
  });

  let visivel = false, desenhada = false;
  new IntersectionObserver(([e]) => {
    visivel = e.isIntersecting;
    if (visivel) corre?.play(); else corre?.pause();
  }).observe(raiz);
  new IntersectionObserver(([e], obs) => {
    if (!e.isIntersecting || desenhada) return;
    desenhada = true;
    obs.disconnect();
    gsap.to(d, { s: 0, duration: 1.25, ease: 'power2.out', onUpdate: desenha, onComplete: () => grupo.removeAttribute('mask') });
  }, { rootMargin: '0px 0px -15% 0px' }).observe(raiz);
}
