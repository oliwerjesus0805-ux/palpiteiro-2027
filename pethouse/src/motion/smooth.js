// Lenis no relógio do GSAP, com o freio da roda: a página sempre rola presa ao gesto e nunca para sozinha, mas o alvo
// nunca fica mais que FOLGA telas à frente de onde ela está (com o lerp, um teto de ~2 telas por segundo). Sem Lenis
// com movimento reduzido. No toque, a rolagem é a nativa do aparelho (sem syncTouch): nada briga com o dedo.
import gsap from 'gsap';
import Lenis from 'lenis';

export const REDUZIDO = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FOLGA = 0.46;

export function criarScroll() {
  if (REDUZIDO) return null;
  const lenis = new Lenis({ lerp: 0.072, wheelMultiplier: 1, smoothWheel: true, syncTouch: false });
  lenis.options.virtualScroll = (data) => {
    if (data.event.type.includes('touch')) return true;
    const { deltaY, event } = data;
    if (event.ctrlKey || !deltaY) return true;
    const alvo = lenis.targetScroll;
    const dir = Math.sign(deltaY);
    const lim = lenis.animatedScroll + dir * FOLGA * innerHeight;
    const novo = dir > 0 ? Math.max(alvo, Math.min(alvo + deltaY, lim)) : Math.min(alvo, Math.max(alvo + deltaY, lim));
    data.deltaY = novo - alvo;
    if (Math.abs(data.deltaY) < 0.5) { if (event.cancelable) event.preventDefault(); return false; }
    return true;
  };
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}
