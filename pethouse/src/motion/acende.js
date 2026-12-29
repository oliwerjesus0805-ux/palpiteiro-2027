// Sobre: a seção fica presa enquanto o parágrafo acende letra por letra PRESO À ROLAGEM: cada letra tem uma janela no progresso do pin e passa de tinta apagada → tinta cheia com um
// pulo (escala e giro de poucos graus) → texto escuro. Rolando de volta, apaga. As pílulas saltam em marcos.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

function quebrar(frase) {
  const palavras = frase.textContent.trim().split(/\s+/);
  frase.textContent = '';
  const letras = [];
  palavras.forEach((p, i) => {
    const w = document.createElement('span');
    w.className = 'palavra';
    for (const c of p) {
      const l = document.createElement('span');
      l.className = 'letra';
      l.textContent = c;
      w.append(l);
      letras.push(l);
    }
    frase.append(w);
    if (i < palavras.length - 1) frase.append(' ');
  });
  return letras;
}

export function acende() {
  const secao = document.querySelector('.sobre');
  if (!secao) return;
  const frases = [...secao.querySelectorAll('[data-frase]')];
  const pilulas = [...secao.querySelectorAll('.sobre__pilula')];
  const reduzido = document.documentElement.classList.contains('reduzido');
  const letras = frases.map(quebrar).flat();
  frases.forEach((f, i) => { if (i < frases.length - 1) f.after(' '); });
  if (reduzido) { letras.forEach((l) => (l.style.color = 'var(--texto)')); return; }

  // cores resolvidas (o GSAP não interpola var(--x)); o tema vem da URL e não muda depois da carga
  const css = getComputedStyle(document.documentElement);
  const cor = (n) => css.getPropertyValue(n).trim();
  const apagada = cor('--tinta-apagada'), tinta = cor('--tinta'), texto = cor('--texto');

  // uma linha do tempo só, presa à rolagem: cada letra tem a sua janela (entra 1 unidade depois da anterior e leva
  // JANELA unidades: tinta cheia com o pulo, depois assenta escura). Parou de rolar, a onda para onde está.
  const JANELA = 16;
  const tl = gsap.timeline({ defaults: { ease: 'none' } });
  letras.forEach((l, i) => {
    tl.fromTo(l, { color: apagada, scale: 1, rotation: 0 },
      { color: tinta, scale: 1.1, rotation: gsap.utils.random(-4.5, 4.5), duration: JANELA * 0.4, ease: 'power1.out', immediateRender: false }, i)
      .to(l, { color: texto, scale: 1, rotation: 0, duration: JANELA * 0.6, ease: 'power1.inOut' }, i + JANELA * 0.4);
  });
  const fimTexto = tl.duration();
  // sobra no fim: o texto inteiro escuro ainda preso um pouco antes de a seção sair
  tl.to({}, { duration: fimTexto * 0.12 });

  // pílulas: saltam por marcos (um pulo com mola não se arrasta na rolagem), no ritmo do texto
  gsap.set(pilulas, { autoAlpha: 0, scale: 0.6, y: 22 });
  const pulos = pilulas.map((p) => gsap.to(p, { autoAlpha: 1, scale: 1, y: 0, duration: 0.6, ease: 'back.out(2.2)', paused: true }));
  const marcosPilula = [0.3, 0.6, 0.86];
  const estadoP = marcosPilula.map(() => false);

  const celular = innerWidth <= 760;
  ScrollTrigger.create({
    trigger: secao,
    start: 'top top',
    end: () => `+=${innerHeight * (celular ? 1.8 : 2.2)}`,
    pin: secao.querySelector('.sobre__palco'),
    pinSpacing: true,
    refreshPriority: 1,
    animation: tl,
    scrub: true,
    onUpdate(st) {
      const p = st.progress;
      marcosPilula.forEach((m, i) => {
        const dentro = p >= m;
        if (dentro === estadoP[i]) return;
        estadoP[i] = dentro;
        if (dentro) pulos[i].timeScale(1).play(); else pulos[i].timeScale(1.6).reverse();
      });
    },
  });
}
