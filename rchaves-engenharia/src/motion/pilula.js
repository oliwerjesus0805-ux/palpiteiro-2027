// O cursor no hero vira uma pílula com a miniatura e o nome do projeto. Perto das bordas ela vira as setas de
// "projeto anterior" e "próximo projeto"; o clique troca. Só com mouse, só no hero e nunca com a página rolando.
import gsap from 'gsap';
import { rolando } from './rolando.js';

export function pilula({ alvo, projetos, ativa, aoTrocar }) {
  const el = document.querySelector('.pilula');
  if (!el || !alvo || matchMedia('(hover: none)').matches) return { preencher() {} };
  const mini = el.querySelector('.pilula__mini');
  const nome = el.querySelector('.pilula__nome');
  let x = innerWidth / 2, y = innerHeight / 2, tx = x, ty = y, sobre = false, visto = false;
  let modo = 'projeto';

  const preencher = (p) => { mini.src = p.miniatura; mini.alt = ''; nome.textContent = p.nome; };

  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    tx = e.clientX; ty = e.clientY;
    if (!visto) { x = tx; y = ty; visto = true; }
    sobre = alvo.contains(e.target) && !e.target.closest('a, button');
    const borda = innerWidth * 0.13;
    modo = projetos.length < 2 ? 'projeto' : tx < borda ? 'ant' : tx > innerWidth - borda ? 'prox' : 'projeto';
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') sobre = false; });

  gsap.ticker.add(() => {
    x += (tx - x) * 0.22;
    y += (ty - y) * 0.22;
    el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    const on = sobre && ativa() && !rolando();
    el.classList.toggle('is-on', on);
    if (el.dataset.modo !== modo) el.dataset.modo = modo;
  });

  // clique (sem arrasto) troca: na borda esquerda volta, no resto avança
  let x0 = 0, y0 = 0;
  alvo.addEventListener('pointerdown', (e) => { x0 = e.clientX; y0 = e.clientY; });
  alvo.addEventListener('click', (e) => {
    if (e.target.closest('a, button') || Math.hypot(e.clientX - x0, e.clientY - y0) > 6) return;
    if (projetos.length > 1 && ativa()) aoTrocar(modo === 'ant' ? -1 : 1);
  });
  return { preencher };
}
