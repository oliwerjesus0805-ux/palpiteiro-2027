// Pet House Chapecó. O CSS não entra por aqui: vem em <link> no index.html (importado pelo JS, a página apareceria crua).
window.__siteVivo = true; // avisa a trava do index.html que o JS subiu
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { criarScroll } from './motion/smooth.js';
import { scrollbar } from './motion/scrollbar.js';
import './motion/rolando.js';
import { abertura } from './motion/abertura.js';
import { entradaHero } from './motion/hero.js';
import { fita } from './motion/fita.js';
import { botoes } from './motion/botoes.js';
import { barra } from './motion/barra.js';
import { titulosDuplos } from './motion/titulos.js';
import { acende } from './motion/acende.js';
import { vitrine } from './motion/vitrine.js';
import { pacientes } from './motion/pacientes.js';
import { fio } from './motion/fio.js';
import { nota } from './motion/nota.js';
import { pedido } from './motion/pedido.js';
import { copiar } from './motion/copiar.js';
import { faq } from './motion/faq.js';
import { rodape } from './motion/rodape.js';
import { agora } from './motion/agora.js';

gsap.registerPlugin(ScrollTrigger);
const lenis = criarScroll();
if (lenis) lenis.on('scroll', ScrollTrigger.update);
window.__site = { lenis };
scrollbar({ lenis });
botoes();
barra();
agora();
titulosDuplos();
fita();
const hero = entradaHero();
pedido();
copiar();

// as seções abaixo da dobra se montam depois da abertura (nada de trabalho pesado enquanto ela anima) e com as fontes
// no lugar (o fio passa pelo meio das palavras)
let montadas = false;
function montarSecoes() {
  if (montadas) return;
  montadas = true;
  document.fonts.ready.then(() => {
    acende();
    vitrine({ lenis });
    pacientes();
    fio();
    nota();
    faq();
    rodape();
    ScrollTrigger.refresh();
    lenis?.resize();
  });
}
abertura({
  lenis,
  aoRevelar: (imediato) => { hero.tocar(imediato); },
  aoFim: () => (window.requestIdleCallback ? requestIdleCallback(montarSecoes, { timeout: 600 }) : setTimeout(montarSecoes, 60)),
});
