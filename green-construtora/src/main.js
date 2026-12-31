// Green. O CSS não entra por aqui: vem em <link> no index.html (importado pelo JS, a página apareceria crua).
window.__greenVivo = true; // avisa a trava do index.html que o JS subiu
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { criarScroll, REDUZIDO } from './motion/smooth.js';
import { scrollbar } from './motion/scrollbar.js';
import { criarAbertura, baixar } from './motion/abertura.js';
import { pilula } from './motion/pilula.js';
import { arrasto } from './motion/arrasto.js';
import './motion/rolando.js';
import { PROJETOS } from './projetos.js';

gsap.registerPlugin(ScrollTrigger);
const html = document.documentElement;
const celular = matchMedia('(max-width: 760px)').matches;
const busca = new URLSearchParams(location.search);
// ?pronto (ou movimento reduzido): a página abre montada, sem a coreografia da abertura
const PRONTO = REDUZIDO || busca.has('pronto');
requestAnimationFrame(() => requestAnimationFrame(() => html.classList.add('assentou')));
if (PROJETOS.length < 2) html.classList.add('um-projeto');
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') html.classList.add('tem-mouse'); }, { once: true });

// cada linha de texto revelado sabe a própria ordem (atraso da barra)
document.querySelectorAll('.revela').forEach((b) => b.querySelectorAll('.linha').forEach((l, i) => l.style.setProperty('--i', i)));

const lenis = criarScroll();
lenis?.stop();
lenis?.on('scroll', ScrollTrigger.update);
scrollbar({ lenis });

// links internos: a rolagem leva até a seção
document.querySelectorAll('a[href^="#"]').forEach((a) => {
  a.addEventListener('click', (ev) => {
    const id = a.getAttribute('href');
    const alvo = id.length > 1 ? document.querySelector(id) : null;
    if (!alvo) { if (id === '#') ev.preventDefault(); return; }
    ev.preventDefault();
    if (lenis) lenis.scrollTo(alvo, { duration: 1.6 });
    else alvo.scrollIntoView({ behavior: REDUZIDO ? 'auto' : 'smooth' });
  });
});

// ---------- projeto atual e a cor dele ----------
let atual = Math.max(0, PROJETOS.findIndex((p) => p.slug === busca.get('projeto')));
const projeto = () => PROJETOS[atual];
let palco = null;
const corViva = { cor: projeto().cor, funda: projeto().corFunda };
function aplicarCor(cor, funda) {
  corViva.cor = cor; corViva.funda = funda;
  html.style.setProperty('--cor', cor);
  html.style.setProperty('--cor-funda', funda);
  palco?.cor(cor, funda);
}
aplicarCor(corViva.cor, corViva.funda);
// o nome do projeto à mostra (para leitor de tela), já certo quando a página abre num projeto pelo ?projeto=
function rotular(p) {
  const nome = document.querySelector('.hero__atual-nome'), tipo = document.querySelector('.hero__atual-tipo');
  if (nome) nome.textContent = p.nome;
  if (tipo) tipo.textContent = p.tipo;
}
rotular(projeto());
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const misturar = (a, b, t) => '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');

const abertura = criarAbertura();

function semPalco(erro) {
  if (erro) console.warn('Green: sem o 3D.', erro);
  abertura.sair();
  html.classList.remove('js');
  html.classList.add('sem-3d');
  lenis?.start();
}

function mostrarHero(imediato) {
  document.querySelector('.hero__titulo')?.classList.add('is-visto');
  const entram = gsap.utils.toArray('.topo, .hero .entra');
  if (imediato) gsap.set(entram, { opacity: 1 });
  else gsap.to(entram, { opacity: 1, duration: 1, stagger: 0.07, ease: 'power2.out' });
}

// as outras maquetes baixam depois da abertura, uma de cada vez; a troca espera a sua chegar
const chegada = new Map();
function buscarProjeto(p) {
  if (!chegada.has(p.slug)) {
    chegada.set(p.slug, baixar(celular ? p.modeloLeve : p.modelo).then((b) => palco.adicionar(p.slug, b, p.vista)));
  }
  return chegada.get(p.slug);
}

let pil = null;
function trocar(passo) {
  if (!palco || PROJETOS.length < 2) return;
  atual = (atual + passo + PROJETOS.length) % PROJETOS.length;
  const p = projeto();
  palco.trocarProjeto(p.slug, buscarProjeto(p));
  const de = { ...corViva }, t = { v: 0 };
  gsap.to(t, {
    v: 1, duration: 1.1, ease: 'power2.inOut', overwrite: true,
    onUpdate: () => aplicarCor(misturar(de.cor, p.cor, t.v), misturar(de.funda, p.corFunda, t.v)),
  });
  pil?.preencher(p);
  rotular(p);
}
document.querySelectorAll('.hero__seta[data-passo], .escritorio__proximo[data-passo]').forEach((b) => {
  b.addEventListener('click', () => trocar(+b.dataset.passo));
});

async function iniciar() {
  const fontes = Promise.all([
    document.fonts.load('600 100px "Host Grotesk Variable"'),
    document.fonts.load('400 17px "Host Grotesk Variable"'),
  ]).catch(() => {});
  const [buffer, { criarPalco }] = await Promise.all([
    baixar(celular ? projeto().modeloLeve : projeto().modelo, (p) => abertura.progresso(p * 0.96)),
    import('./gl/palco.js'),
  ]);
  const q = (s) => document.querySelector(s);
  palco = criarPalco({
    canvas: q('.palco__gl'), celular,
    ancoras: {
      abertura: q('.abertura__arco'), heroTitulo: q('.hero__titulo'), heroLado: q('.hero__lado'), arco: q('.palco__arco'), escritorioTela: q('.escritorio__tela'),
      servicos: q('.servicos'), servicosTela: q('.servicos__tela'),
      processo: q('.processo'), processoTela: q('.processo__tela'), fechoArco: q('.fecho__arco'),
    },
  });
  palco.cor(corViva.cor, corViva.funda);
  await palco.adicionar(projeto().slug, buffer, projeto().vista);
  chegada.set(projeto().slug, Promise.resolve());
  await Promise.all([fontes, palco.aquecerAbertura()]);
  await abertura.cheio();

  addEventListener('pointermove', (ev) => {
    palco.mouse.x = ev.clientX / innerWidth;
    palco.mouse.y = ev.clientY / innerHeight;
  }, { passive: true });
  let largura = innerWidth;
  addEventListener('resize', () => {
    palco.medir();
    if (Math.abs(innerWidth - largura) > 1) { largura = innerWidth; ScrollTrigger.refresh(); }
  });

  const { roteiro } = await import('./motion/roteiro.js');
  roteiro({ palco, lenis });
  const tela = q('.hero__tela');
  const noHero = () => (lenis ? lenis.scroll : scrollY) < innerHeight * 0.18 && !palco.estado.abreAtivo;
  pil = pilula({ alvo: tela, projetos: PROJETOS, ativa: noHero, aoTrocar: trocar });
  pil.preencher(projeto());
  arrasto({ alvo: tela, palco, ativa: noHero });

  gsap.ticker.add(() => palco.desenhar());
  // no desktop as outras maquetes já vêm depois da abertura; no celular, só quando a pessoa pede a troca (dados)
  const depois = async () => {
    await palco.aquecer();
    if (celular) return;
    for (const p of PROJETOS) await buscarProjeto(p).catch((e) => console.warn('Green: maquete não chegou.', p.slug, e));
  };
  const e = palco.estado;
  if (PRONTO) {
    e.abre = 1; e.abreAtivo = false; e.extra = 0;
    palco.desenhar();
    abertura.sair();
    mostrarHero(true);
    lenis?.start();
    depois();
    return;
  }
  // o palco desenha o mesmo arco da abertura no mesmo lugar e abre. Dentro dele a casa nasce como croqui (a linha sobe
  // desenhando) e, com o arco aberto, a obra sobe por cima do croqui: o processo do escritório em dois segundos.
  e.abre = 0; e.extra = 3;
  // o croqui já começa pela metade de baixo (escondida pela abertura): o arco pequeno mostra a linha desenhando desde já
  e.abDe = -1; e.abPara = 0; e.abLinha = 0.3;
  palco.desenhar();
  abertura.sair();
  gsap.timeline({ onComplete: () => { e.abreAtivo = false; lenis?.start(); depois(); } })
    .to(e, { abre: 1, duration: 1.4, ease: 'power3.inOut' }, 0)
    .to(e, { extra: 0, duration: 1, ease: 'power2.out' }, 0.3)
    .to(e, { abLinha: 1, duration: 1.1, ease: 'power1.inOut' }, 0.05)
    .add(() => { e.abDe = 0; e.abPara = 3; e.abLinha = 0; }, 1.35)
    .to(e, { abLinha: 1, duration: 1.05, ease: 'power2.inOut' }, 1.4)
    .add(() => { e.abDe = 3; e.abPara = 3; }, 2.5)
    .add(() => mostrarHero(false), 1.95);
}

iniciar().catch(semPalco);
