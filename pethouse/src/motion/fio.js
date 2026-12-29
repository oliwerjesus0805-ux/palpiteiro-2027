// Serviços no fio. O caminho é montado aqui pelos centros dos ícones (medidos no layout): entra e sai de cada ícone
// na vertical (para não cortar as palavras) e dá uma volta entre um serviço e o seguinte, como uma guia solta.
// O fio da tinta se desenha preso à rolagem (é desenho, não texto); cada serviço abre POR TEMPO quando o fio chega
// nele: o ícone cresce entre as palavras com mola e o balão salta inclinado. Voltando, fecha.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

// O caminho: uma curva-base em S que passa por cada ícone descendo (Hermite: sai e chega na vertical, então nunca corta
// as palavras e nunca quebra de direção) e, no meio de um trecho sim, outro não, uma volta: um círculo que gira junto
// com o caminho (trocoide), com a entrada e a saída suavizadas. Sai como uma polilinha de passos de ~4 px (com a junção
// redonda, lisa a qualquer zoom) e o comprimento acumulado de cada ponto vem de graça.
const suaviza = (u) => u * u * (3 - 2 * u);
const VOLTAS = [0, 3]; // trechos com volta no desktop (clínica→consulta, day care→hotel)
function trecho(a, ta, b, tb, volta) {
  const comp = Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.4 + (volta ? volta.r * 7 : 0);
  const n = Math.max(12, Math.ceil(comp / 4));
  const pts = [];
  for (let k = 1; k <= n; k++) {
    const t = k / n, t2 = t * t, t3 = t2 * t;
    const h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
    let x = h00 * a[0] + h10 * ta[0] + h01 * b[0] + h11 * tb[0];
    let y = h00 * a[1] + h10 * ta[1] + h01 * b[1] + h11 * tb[1];
    if (volta && t > volta.de && t < volta.ate) {
      // direção do caminho aqui (derivada da Hermite) e a normal do lado da volta
      const d00 = 6 * t2 - 6 * t, d10 = 3 * t2 - 4 * t + 1, d01 = -6 * t2 + 6 * t, d11 = 3 * t2 - 2 * t;
      let dx = d00 * a[0] + d10 * ta[0] + d01 * b[0] + d11 * tb[0];
      let dy = d00 * a[1] + d10 * ta[1] + d01 * b[1] + d11 * tb[1];
      const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m;
      const nx = -dy * volta.lado, ny = dx * volta.lado;
      const fi = 2 * Math.PI * suaviza((t - volta.de) / (volta.ate - volta.de));
      x += volta.r * (Math.sin(fi) * dx + (1 - Math.cos(fi)) * nx);
      y += volta.r * (Math.sin(fi) * dy + (1 - Math.cos(fi)) * ny);
    }
    pts.push([x, y]);
  }
  return pts;
}

export function fio() {
  const corpo = document.querySelector('[data-fio]');
  if (!corpo) return;
  const svg = corpo.querySelector('.fio');
  const base = svg.querySelector('.fio__base');
  const tinta = svg.querySelector('.fio__tinta');
  const plaquinha = svg.querySelector('.fio__plaquinha');
  const itens = [...corpo.querySelectorAll('.servico')];
  const reduzido = document.documentElement.classList.contains('reduzido');

  // abre/fecha de cada serviço (por tempo)
  const aberturas = itens.map((it, i) => {
    const icone = it.querySelector('.servico__icone');
    const balao = it.querySelector('.servico__balao');
    // a inclinação e a escala ficam com o GSAP (um rotate/translate no CSS seria absorvido por ele e sumiria)
    gsap.set(icone, { scale: 0 });
    gsap.set(balao, { rotation: i % 2 ? 4 : -5, transformOrigin: '20% 0%', scale: 0 });
    const tl = gsap.timeline({ paused: true });
    tl.to(icone, { width: '1.16em', opacity: 1, scale: 1, duration: 0.7, ease: 'back.out(3)' }, 0)
      .to(balao, { opacity: 1, scale: 1, duration: 0.6, ease: 'back.out(2.6)' }, 0.12);
    return tl;
  });

  let ancoras = [], L = 1;
  function montar() {
    const caixa = corpo.getBoundingClientRect();
    const W = caixa.width, H = caixa.height;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const centros = itens.map((it) => {
      const r = it.querySelector('.servico__icone').getBoundingClientRect();
      const nome = it.querySelector('.servico__nome').getBoundingClientRect();
      // o ícone fechado tem largura zero: o centro é o ponto entre as palavras
      return [r.left + r.width / 2 - caixa.left, nome.top + nome.height / 2 - caixa.top];
    });
    const celular = innerWidth <= 760;
    const R = celular ? 34 : 62;             // raio das voltas
    // entrada: do alto, à direita, descendo em curva até o primeiro ícone
    const ini = [W * (celular ? 0.92 : 0.95), -60];
    const pts = [ini];
    const indice = [];
    const desce = (h) => [0, h];             // tangente vertical no ícone
    const [x1, y1] = centros[0];
    pts.push(...trecho(ini, [-(ini[0] - x1) * 0.9, (y1 - ini[1]) * 0.6], [x1, y1], desce((y1 - ini[1]) * 1.1), null));
    indice.push(pts.length - 1);
    centros.forEach(([x, y], i) => {
      const prox = centros[i + 1];
      if (!prox) return;
      const [xb, yb] = prox;
      const h = yb - y, w = xb - x;
      // no celular os ícones ficam no meio: o S balança para os lados, alternando
      const balanco = celular ? (i % 2 ? -1 : 1) * h * 0.9 : 0;
      const forca = Math.max(h * 1.25, Math.abs(w) * 0.7);
      // voltas só nos trechos que atravessam a tela (o meio deles fica longe das palavras e dos balões); no celular,
      // um trecho sim, outro não
      const comVolta = celular ? i % 2 === 0 : VOLTAS.includes(i);
      const volta = comVolta ? { de: 0.38, ate: 0.66, r: R, lado: (Math.abs(w) > 40 ? Math.sign(w) : (i % 2 ? -1 : 1)) * -1 } : null;
      pts.push(...trecho([x, y], [balanco, forca], [xb, yb], [-balanco, forca], volta));
      indice.push(pts.length - 1);
    });
    // saída: do último ícone até a plaquinha
    const ult = centros[centros.length - 1];
    const fim = [ult[0] + (celular ? 50 : 120), ult[1] + (celular ? 120 : 170)];
    pts.push(...trecho(ult, [0, 160], fim, [140, 40], null));
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    const acum = [0];
    let total = 0;
    for (let k = 1; k < pts.length; k++) {
      d += `L${pts[k][0].toFixed(1)} ${pts[k][1].toFixed(1)}`;
      total += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
      acum.push(total);
    }
    base.setAttribute('d', d);
    tinta.setAttribute('d', d);
    plaquinha.setAttribute('transform', `translate(${fim[0]} ${fim[1]})`);
    L = total + 2;
    // onde cada ícone cai no comprimento do fio (fração)
    ancoras = indice.map((k) => acum[k] / total);
    tinta.style.strokeDasharray = `${L} ${L}`;
  }
  montar();

  if (reduzido) { tinta.style.strokeDashoffset = 0; aberturas.forEach((t) => t.progress(1)); gsap.set(plaquinha, { opacity: 1 }); return; }

  const abertos = itens.map(() => false);
  let plaq = false;
  const desenho = { p: 0 };
  const aplicar = () => {
    tinta.style.strokeDashoffset = L * (1 - desenho.p);
    ancoras.forEach((a, i) => {
      const dentro = desenho.p >= a - 0.004;
      if (dentro === abertos[i]) return;
      abertos[i] = dentro;
      if (dentro) aberturas[i].timeScale(1).play(); else aberturas[i].timeScale(1.8).reverse();
    });
    const fim = desenho.p >= 0.995;
    if (fim !== plaq) { plaq = fim; gsap.to(plaquinha, { opacity: fim ? 1 : 0, scale: fim ? 1 : 0.6, transformOrigin: '0 0', duration: 0.5, ease: fim ? 'back.out(2.4)' : 'power2.in' }); }
  };
  aplicar();
  ScrollTrigger.create({
    trigger: corpo,
    start: 'top 72%',
    end: 'bottom 72%',
    onUpdate(st) { gsap.to(desenho, { p: st.progress, duration: 0.35, ease: 'power2.out', overwrite: true, onUpdate: aplicar }); },
    onRefresh() { montar(); aplicar(); },
  });
}
