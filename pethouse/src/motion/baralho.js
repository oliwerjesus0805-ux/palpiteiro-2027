// Depoimentos em baralho. Cada cartão tem um giro fixo; o da frente fica reto. "Próximo": o da frente sobe para fora
// do bloco girando um pouco mais e desce de volta por baixo da pilha. "Anterior": o de baixo da pilha sai por baixo e
// volta por cima. Clique na metade de cima/baixo, setas do teclado, arrasto no toque; sozinho a cada ~5 s enquanto o
// bloco está na tela e ninguém mexe.
import gsap from 'gsap';

export function baralho() {
  const el = document.querySelector('[data-baralho]');
  if (!el) return;
  const cartoes = [...el.querySelectorAll('.cartao')];
  const marcas = el.querySelector('.baralho__marcas');
  const cursor = el.querySelector('.baralho__cursor');
  const aviso = el.querySelector('[data-baralho-aviso]');
  const n = cartoes.length;
  const giros = [-6.8, 6.1, -4.9, 7.4, -7.6, 5.6];
  let atual = 0, ocupado = false;

  marcas.innerHTML = cartoes.map(() => '<span class="baralho__marca"></span>').join('');
  const tracos = [...marcas.children];
  const pinta = (anima = true) => tracos.forEach((t, i) => gsap.to(t, { width: i === atual ? 32 : 14, opacity: i === atual ? 1 : 0.35, duration: anima ? 0.35 : 0, ease: 'power2.out' }));
  const ordem = () => cartoes.forEach((c, i) => {
    const pos = (i - atual + n) % n;
    c.style.zIndex = n - pos;
    c.setAttribute('aria-hidden', pos === 0 ? 'false' : 'true');
  });
  cartoes.forEach((c, i) => gsap.set(c, { rotation: i === atual ? 0 : giros[i % giros.length], yPercent: 0 }));
  ordem(); pinta(false);

  const avisa = () => { aviso.textContent = `Depoimento ${atual + 1} de ${n}`; };
  function proximo() {
    if (ocupado) return; ocupado = true;
    const sai = cartoes[atual], i0 = atual;
    atual = (atual + 1) % n;
    gsap.to(cartoes[atual], { rotation: 0, duration: 0.4, ease: 'power2.out' });
    gsap.to(sai, { yPercent: -135, rotation: giros[i0 % giros.length] + (i0 % 2 ? -8 : 8), duration: 0.4, ease: 'power2.inOut', onComplete: () => {
      ordem(); sai.style.zIndex = 0;
      gsap.to(sai, { yPercent: 0, rotation: giros[i0 % giros.length], duration: 0.42, ease: 'power2.out', onComplete: () => { ocupado = false; } });
    } });
    pinta(); avisa();
  }
  function anterior() {
    if (ocupado) return; ocupado = true;
    const vem = (atual - 1 + n) % n, sai = cartoes[atual], i0 = atual;
    gsap.to(sai, { rotation: giros[i0 % giros.length], duration: 0.4, ease: 'power2.out' });
    gsap.to(cartoes[vem], { yPercent: 125, rotation: giros[vem % giros.length] + (vem % 2 ? 7 : -7), duration: 0.4, ease: 'power2.inOut', onComplete: () => {
      atual = vem; ordem(); cartoes[vem].style.zIndex = n + 5;
      gsap.to(cartoes[vem], { yPercent: 0, rotation: 0, duration: 0.42, ease: 'power2.out', onComplete: () => { ordem(); ocupado = false; } });
    } });
    pinta(); avisa();
  }

  // sozinho, enquanto ninguém mexe
  let visivel = false, parado = 0;
  const RITMO = 5.2;
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting && e.intersectionRatio > 0.4; }, { threshold: [0, 0.4, 0.8] }).observe(el);
  gsap.ticker.add((t, dt) => {
    if (!visivel || document.hidden) return;
    parado += dt / 1000;
    if (parado > RITMO) { parado = 0; proximo(); }
  });
  const mexeu = () => { parado = -3; };

  el.addEventListener('click', (e) => {
    if (e.target.closest('a, button') || arrastou) { arrastou = false; return; }
    const r = el.getBoundingClientRect();
    (e.clientY - r.top < r.height / 2 ? proximo : anterior)();
    mexeu();
  });
  el.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); proximo(); mexeu(); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); anterior(); mexeu(); }
  });
  // no toque, a rolagem vertical é da página (touch-action: pan-y); o baralho troca com o arrasto para o lado
  let x0 = null, y0 = null, arrastou = false;
  el.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; arrastou = false; mexeu(); }, { passive: true });
  el.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = y0 = null;
    if (Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(dy) * 1.2) { arrastou = true; (dx < 0 ? proximo : anterior)(); }
  }, { passive: true });

  // a seta-cursor: segue o mouse, aponta para cima na metade de cima e para baixo na de baixo
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const cx = gsap.quickTo(cursor, 'x', { duration: 0.16, ease: 'power2.out' });
    const cy = gsap.quickTo(cursor, 'y', { duration: 0.16, ease: 'power2.out' });
    let dir = 0;
    el.addEventListener('pointerenter', (e) => {
      const r = el.getBoundingClientRect();
      gsap.set(cursor, { x: e.clientX - r.left, y: e.clientY - r.top });
      gsap.to(cursor, { opacity: 1, scale: 1, duration: 0.3, ease: 'back.out(2)' });
    });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      cx(e.clientX - r.left); cy(e.clientY - r.top);
      const alvo = e.clientY - r.top < r.height / 2 ? 0 : 180;
      if (alvo !== dir) { dir = alvo; gsap.to(cursor.firstElementChild, { rotation: alvo, duration: 0.25, ease: 'power2.out' }); }
      mexeu();
    });
    el.addEventListener('pointerleave', () => gsap.to(cursor, { opacity: 0, scale: 0, duration: 0.2, ease: 'power2.in' }));
    el.addEventListener('pointerdown', () => gsap.fromTo(cursor, { scale: 0.86 }, { scale: 1, duration: 0.4, ease: 'back.out(3)' }));
  }
}
