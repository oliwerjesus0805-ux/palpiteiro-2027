// Entrada do hero, disparada pela abertura quando a faixa começa a descobrir a tela: as duas linhas do título sobem
// pela máscara com mola, as pílulas saltam (e o texto delas sobe logo depois), a ilustração sobe e os laços das bordas
// se desenham engrossando. Com imediato (sem abertura), tudo já aparece no lugar.
import gsap from 'gsap';

export function entradaHero() {
  const hero = document.querySelector('.hero');
  const html = document.documentElement;
  if (!hero || html.classList.contains('reduzido')) return { tocar() {} };
  const linhas = hero.querySelectorAll('.hero__linha');
  const pilulas = hero.querySelectorAll('.hero__pilula');
  const textos = hero.querySelectorAll('.pilula__texto');
  const lacos = [...hero.querySelectorAll('.hero__laco path')];
  const cena = hero.querySelector('.hero__cena');
  const barra = document.querySelector('.barra');

  const grossura = lacos.map((p) => parseFloat(getComputedStyle(p).strokeWidth) || 30);
  const comprimento = lacos.map((p) => p.getTotalLength());
  gsap.set(linhas, { yPercent: 118 });
  gsap.set(pilulas, { scale: 0.42, y: 20, autoAlpha: 0 });
  gsap.set(textos, { yPercent: 112 });
  lacos.forEach((p, i) => gsap.set(p, { strokeDasharray: `${comprimento[i]} ${comprimento[i]}`, strokeDashoffset: comprimento[i], strokeWidth: 0 }));
  gsap.set(cena, { autoAlpha: 0, y: 40 });
  gsap.set(barra, { autoAlpha: 0, y: -16 });

  const tl = gsap.timeline({ paused: true, onComplete: () => gsap.set([cena, barra, linhas], { clearProps: 'transform,opacity,visibility' }) });
  tl.to(linhas, { yPercent: 0, duration: 1.05, ease: 'back.out(1.25)', stagger: 0.11 }, 0)
    .to(cena, { autoAlpha: 1, y: 0, duration: 1.0, ease: 'power3.out' }, 0.12)
    .to(barra, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out' }, 0.35);
  pilulas.forEach((p, i) => {
    const t0 = 0.28 + i * 0.17;
    tl.to(p, { scale: 1, y: 0, autoAlpha: 1, duration: 0.6, ease: 'back.out(2.3)' }, t0)
      .to(textos[i], { yPercent: 0, duration: 0.5, ease: 'back.out(1.5)' }, t0 + 0.14);
  });
  lacos.forEach((p, i) => {
    tl.to(p, { strokeDashoffset: 0, strokeWidth: grossura[i], duration: 1.0, ease: 'power2.out' }, 0.42 + i * 0.16);
  });

  return { tocar(imediato) { if (imediato) tl.progress(1); else tl.play(); } };
}
