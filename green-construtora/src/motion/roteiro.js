// O roteiro da rolagem. Hero → palco preso (o fundo do hero vira o arco, a maquete assenta); depois as cenas sobem
// por trás do arco (serviços, presa; processo, que passa sem prender). Os textos de cada cena entram por marco (por
// tempo) e ficam: quando ela vai embora, vão junto rolando com a página. Só voltam ao começo (para entrar de novo)
// depois que a cena some por baixo da tela, na volta para cima. Serviços e etapas do processo trocam pelas setas.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const html = document.documentElement;

// carrossel de cena: um item à mostra, setas e teclado trocam; o texto novo entra com a barra
function carrossel(el, { aoMudar, aoPedir } = {}) {
  if (!el) return null;
  const itens = [...el.querySelectorAll('.carrossel__item')];
  let i = 0, aceso = false;
  const blocos = (it) => it.querySelectorAll('.revela');
  function acender(v) {
    aceso = v;
    blocos(itens[i]).forEach((b) => b.classList.toggle('is-visto', v));
  }
  function mostrar(k) {
    k = (k + itens.length) % itens.length;
    if (k === i) return;
    const velho = itens[i], novo = itens[k];
    velho.classList.remove('is-ativo');
    blocos(velho).forEach((b) => b.classList.remove('is-visto'));
    novo.classList.add('is-ativo');
    i = k;
    if (aceso) requestAnimationFrame(() => requestAnimationFrame(() => blocos(novo).forEach((b) => b.classList.add('is-visto'))));
    aoMudar?.(k);
  }
  const pedir = (passo) => (aoPedir ? aoPedir(i + passo) : mostrar(i + passo));
  el.querySelectorAll('.seta').forEach((b) => b.addEventListener('click', () => pedir(+b.dataset.passo)));
  el.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowLeft') { ev.preventDefault(); pedir(-1); }
    if (ev.key === 'ArrowRight') { ev.preventDefault(); pedir(1); }
  });
  return { mostrar, acender, get i() { return i; }, get n() { return itens.length; } };
}

export function roteiro({ palco, lenis }) {
  const e = palco.estado;

  gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
    .fromTo(['.hero__titulo', '.hero__lado'], { opacity: 1, y: 0 }, { opacity: 0, y: -34, duration: 0.24, ease: 'power1.in', immediateRender: false }, 0.1)
    .fromTo(e, { m: 0 }, { m: 1, duration: 0.64, ease: 'none', immediateRender: false }, 0.18);

  // texto de cena presa: entra quando ela prende e fica até ela sumir por baixo da tela (na volta para cima); nunca
  // some com a cena à mostra
  const entraEFica = (trigger, start, end, acende) => {
    ScrollTrigger.create({ trigger, start, end, onEnter: () => acende(true), onEnterBack: () => acende(true) });
    ScrollTrigger.create({ trigger, start: 'top bottom', onLeaveBack: () => acende(false) });
  };

  // escritório: os quatro blocos entram juntos quando a cena prende
  const tela = document.querySelector('.escritorio__tela');
  const blocos = tela ? [tela, ...tela.querySelectorAll('.revela, .escritorio__proximo')] : [];
  if (tela) entraEFica('.escritorio', 'top top', 'bottom bottom', (v) => blocos.forEach((b) => b.classList.toggle('is-visto', v)));

  // cenas: título, setas, barra e o item à mostra entram quando a cena prende (ou, na que não prende, quando ela
  // chega à metade da tela)
  function cena(sel, car, inicio = 'top 12%', fim = 'bottom 88%') {
    const s = document.querySelector(sel);
    if (!s) return;
    const t = s.querySelector('.cena__tela');
    const titulo = s.querySelector('.cena__titulo');
    entraEFica(s, inicio, fim, (v) => { t.classList.toggle('is-visto', v); titulo?.classList.toggle('is-visto', v); car?.acender(v); });
  }

  // serviços: as setas trocam o serviço e a maquete branca no arco
  const servicos = carrossel(document.querySelector('[data-carrossel="servicos"]'), { aoMudar: (k) => palco.mostrarServico(k) });
  cena('.servicos', servicos);
  // a luz da janela anda devagar pela parede enquanto a seção passa
  gsap.fromTo('.servicos__luz', { xPercent: -8 }, {
    xPercent: 10, ease: 'none',
    scrollTrigger: { trigger: '.servicos', start: 'top bottom', end: 'bottom top', scrub: true },
  });

  // processo: passa sem prender a rolagem; as setas trocam a etapa e o desenho da maquete
  const processo = carrossel(document.querySelector('[data-carrossel="processo"]'), { aoMudar: (k) => palco.desenhoProcesso(k) });
  palco.desenhoProcesso(0, true);
  cena('.processo', processo, 'top 55%', 'bottom 45%');

  // a Green e o fecho: entram por marco
  document.querySelectorAll('.nota').forEach((n) => {
    ScrollTrigger.create({ trigger: n, start: 'top 88%', once: true, onEnter: () => n.classList.add('is-visto') });
  });
  const fecho = document.querySelector('.fecho__texto');
  if (fecho) ScrollTrigger.create({ trigger: '.fecho', start: 'top 62%', once: true, onEnter: () => fecho.classList.add('is-visto') });

  // o topo escurece sobre as seções claras e sai quando o rodapé chega nele (cobriria os links do rodapé)
  const secoes = [...document.querySelectorAll('main > section, .rodape')];
  let tom = '';
  const medirTom = () => {
    let novo = 'escuro';
    for (const s of secoes) {
      const r = s.getBoundingClientRect();
      if (r.top <= 39 && r.bottom > 39) {
        novo = s.classList.contains('rodape') ? 'some' : s.dataset.tom === 'claro' ? 'claro' : 'escuro';
        break;
      }
    }
    if (novo !== tom) { tom = novo; html.dataset.topo = novo; }
  };
  medirTom();
  if (lenis) lenis.on('scroll', medirTom); else addEventListener('scroll', medirTom, { passive: true });
  addEventListener('resize', medirTom);
}
