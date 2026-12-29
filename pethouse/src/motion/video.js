// Vídeo do hero. O pôster (1º quadro exato) pinta primeiro. Com WebGL, cada quadro do vídeo passa pelo shader
// (gl/traco.js) num canvas do tamanho exato do desenho; sem WebGL, o próprio vídeo entra por cima do pôster, em
// multiplicar. Fora da tela, pausa. Com movimento reduzido, fica o desenho parado.
import { criarTraco } from '../gl/traco.js';

export function videoHero() {
  const hero = document.querySelector('.hero');
  const v = hero?.querySelector('.hero__video');
  const poster = hero?.querySelector('.hero__poster');
  const canvas = hero?.querySelector('.hero__canvas');
  if (!v || document.documentElement.classList.contains('reduzido')) return null;

  let traco = null;
  try { traco = canvas && criarTraco({ video: v, canvas }); } catch (e) { console.warn('sem o shader do hero.', e); }

  // o canvas cobre exatamente a área do desenho dentro do pôster (contain, preso ao pé)
  function medir() {
    if (!traco) return;
    const cena = canvas.parentElement.getBoundingClientRect();
    const r = poster.getBoundingClientRect();
    // tela em pé: o desenho cobre a caixa (os dois personagens no meio, bicho cortado nas bordas); deitada: cabe inteiro
    const emPe = r.height > r.width * 0.8;
    const k = emPe ? Math.min(r.height / 720, (r.width * 2.1) / 1280) : Math.min(r.width / 1280, r.height / 720);
    const w = 1280 * k, h = 720 * k;
    const x = r.left - cena.left + (r.width - w) / 2, y = r.top - cena.top + (r.height - h);
    Object.assign(canvas.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
    const dpr = Math.min(devicePixelRatio || 1, 1.6);
    canvas.width = Math.round(Math.min(w * dpr, emPe ? 1600 : 1920));
    canvas.height = Math.round(canvas.width * 720 / 1280);
    traco.desenhar();
  }
  if (traco) { new ResizeObserver(medir).observe(poster); medir(); }

  let tocando = false;
  function quadro() {
    if (!tocando) return;
    if (traco.desenhar() && !hero.classList.contains('is-gl')) hero.classList.add('is-gl');
    if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(quadro); else requestAnimationFrame(quadro);
  }
  v.addEventListener('playing', () => {
    if (traco) { if (!tocando) { tocando = true; quadro(); } } else hero.classList.add('is-video');
  });
  v.addEventListener('pause', () => { tocando = false; });
  // o vídeo só começa quando a abertura descobre o hero (o pôster é o 1º quadro, então não há salto)
  let liberado = false, naTela = true;
  const tocar = () => { if (liberado && naTela) v.play().catch(() => {}); };
  new IntersectionObserver(([e]) => { naTela = e.isIntersecting; if (naTela) tocar(); else v.pause(); }).observe(hero);
  return {
    tocar() {
      if (liberado) return;
      liberado = true;
      v.src = v.dataset.src;
      tocar();
    },
  };
}
