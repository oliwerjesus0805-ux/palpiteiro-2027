// Entrada do hero, disparada pela abertura quando a faixa começa a descobrir a tela: as duas linhas do título sobem
// pela máscara com mola, as pílulas saltam (e o texto delas sobe logo depois), os bichos entram andando da esquerda e os laços das
// bordas se desenham engrossando. O balanço e o rabo abanando são CSS (hero.css). Com imediato (sem abertura), tudo já aparece no lugar.
import gsap from 'gsap';

export function entradaHero() {
  const hero = document.querySelector('.hero');
  const html = document.documentElement;
  if (!hero || html.classList.contains('reduzido')) return { tocar() {} };
  const linhas = hero.querySelectorAll('.hero__linha');
  const pilulas = hero.querySelectorAll('.hero__pilula');
  const textos = hero.querySelectorAll('.pilula__texto');
  const lacos = [...hero.querySelectorAll('.hero__laco path')];
  const info = hero.querySelector('.hero__info');
  const bichos = [...hero.querySelectorAll('.bicho')].reverse(); // o gato vai na frente
  const barra = document.querySelector('.barra');

  const grossura = lacos.map((p) => parseFloat(getComputedStyle(p).strokeWidth) || 30);
  const comprimento = lacos.map((p) => p.getTotalLength());
  gsap.set(linhas, { yPercent: 118 });
  gsap.set(pilulas, { scale: 0.42, y: 20, autoAlpha: 0 });
  gsap.set(textos, { yPercent: 112 });
  lacos.forEach((p, i) => gsap.set(p, { strokeDasharray: `${comprimento[i]} ${comprimento[i]}`, strokeDashoffset: comprimento[i], strokeWidth: 0 }));
  gsap.set(info, { opacity: 0, y: 24 });
  const longe = (b) => -(b.getBoundingClientRect().right + 60);
  gsap.set(bichos, { x: (i, b) => longe(b) });
  gsap.set(hero.querySelectorAll('.bicho__chao'), { opacity: 0 });
  gsap.set(barra, { autoAlpha: 0, y: -16 });

  const tl = gsap.timeline({ paused: true, onComplete: () => gsap.set([info, bichos, barra, linhas], { clearProps: 'transform,opacity,visibility' }) });
  tl.to(linhas, { yPercent: 0, duration: 1.05, ease: 'back.out(1.25)', stagger: 0.11 }, 0)
    .to(info, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' }, 0.2)
    .to(barra, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out' }, 0.35);
  pilulas.forEach((p, i) => {
    const t0 = 0.28 + i * 0.17;
    tl.to(p, { scale: 1, y: 0, autoAlpha: 1, duration: 0.6, ease: 'back.out(2.3)' }, t0)
      .to(textos[i], { yPercent: 0, duration: 0.5, ease: 'back.out(1.5)' }, t0 + 0.14);
  });
  lacos.forEach((p, i) => {
    tl.to(p, { strokeDashoffset: 0, strokeWidth: grossura[i], duration: 1.0, ease: 'power2.out' }, 0.42 + i * 0.16);
  });

  // a caminhada: o deslocamento é contínuo e o passo é um pulinho curto que se repete
  bichos.forEach((b, i) => {
    const t0 = 0.1 + i * 0.22;
    tl.to(b, { x: 0, duration: 1.7, ease: 'power2.out' }, t0)
      .fromTo(b, { y: 0 }, { y: -9, duration: 0.17, ease: 'sine.out', repeat: 9, yoyo: true }, t0)
      .to(b.querySelector('.bicho__chao'), { opacity: 1, duration: 0.4 }, t0 + 1.3);
  });

  return { tocar(imediato) { if (imediato) tl.progress(1); else tl.play(); } };
}
