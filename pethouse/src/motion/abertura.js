// Abertura: o traço escreve "pethouse" (um risco por vez, como caneta), o logo assenta com um pulo curto e uma faixa
// da tinta (uma pílula gigante) atravessa a tela na diagonal, de baixo à esquerda para cima à direita, em velocidade
// constante, e sai inteira. Quando a faixa cobre a tela toda, o fundo da abertura sai; o rabo da faixa descobre o hero
// já no lugar. Só transform na faixa: nada de traço gigante redesenhado a cada quadro.
// Qualquer gesto (roda, toque, tecla, clique) acelera o resto. ?pronto, âncora na URL ou movimento reduzido: sem abertura.
import gsap from 'gsap';

export function abertura({ lenis, aoRevelar, aoFim }) {
  const html = document.documentElement;
  const el = document.querySelector('.abertura');
  const pular = !el || html.classList.contains('reduzido') || html.classList.contains('pronto') || location.hash.length > 1;
  if (pular) { el?.classList.add('is-fim'); aoRevelar(true); aoFim?.(); return; }

  lenis?.stop();
  html.classList.add('is-abrindo');
  const tracos = [...el.querySelectorAll('.abertura__logo path')];
  const logo = el.querySelector('.abertura__logo');
  const fundo = el.querySelector('.abertura__fundo');
  const faixa = el.querySelector('.abertura__faixa');

  // geometria: a faixa anda no eixo da diagonal da tela. Grossura: cobre a tela na perpendicular. Comprimento: o miolo
  // reto passa da diagonal com folga, então existe um trecho do caminho em que a tela inteira fica coberta.
  const W = innerWidth, H = innerHeight, D = Math.hypot(W, H);
  const angulo = -Math.atan2(H, W) * (180 / Math.PI);
  const grossura = ((2 * W * H) / D) * 1.14;
  const miolo = D * 1.3;
  const comprimento = miolo + grossura;
  const curso = (D + comprimento) / 2 + 40;           // do lado de fora da tela até o outro lado de fora
  const folga = (miolo - D) / 2;                       // |x| ≤ folga: tela coberta
  Object.assign(faixa.style, { width: `${comprimento}px`, height: `${grossura}px`, marginLeft: `${-comprimento / 2}px`, marginTop: `${-grossura / 2}px` });
  const pos = { x: -curso };
  const anda = () => { faixa.style.transform = `rotate(${angulo}deg) translate3d(${pos.x}px,0,0)`; };
  anda();

  // 1. a caneta escreve a palavra inteira num movimento só, em velocidade constante (com a saída e a chegada
  //    suaves): cada risco enche na sua vez, e entre um risco e outro a caneta "levanta" sem parar o relógio.
  //    O tracejado é em px de verdade e escrito à mão a cada quadro: com pathLength="1", o GSAP arredondava o
  //    deslocamento para px inteiro e cada risco aparecia inteiro de uma vez (era o travado).
  const comprimentos = tracos.map((p) => p.getTotalLength());
  const total = comprimentos.reduce((s, c) => s + c, 0);
  tracos.forEach((p, i) => {
    p.removeAttribute('pathLength');
    p.style.strokeDasharray = `${comprimentos[i]} ${comprimentos[i] + 1}`;
    p.style.strokeDashoffset = comprimentos[i];
  });
  const caneta = { s: 0 };
  const escreve = () => {
    let antes = 0;
    tracos.forEach((p, i) => {
      const f = Math.min(1, Math.max(0, (caneta.s - antes) / comprimentos[i]));
      p.style.strokeDashoffset = comprimentos[i] * (1 - f);
      // sem o pontinho da ponta redonda antes de começar; depois, '' (herda do fundo: quando a faixa cobre a tela e o
      // fundo some, o logo some junto; um 'visible' aqui venceria o 'hidden' do pai e o logo ficava por cima do hero)
      p.style.visibility = f > 0 ? '' : 'hidden';
      antes += comprimentos[i];
    });
  };
  escreve();
  const tl = gsap.timeline({ paused: true });
  const tEscrita = 1.7;
  tl.to(caneta, { s: total, duration: tEscrita, ease: 'sine.inOut', onUpdate: escreve }, 0.12);
  const t = 0.12 + tEscrita;
  // 2. o logo assenta com um pulo curto
  tl.to(logo, { scale: 1.06, duration: 0.18, ease: 'power2.out' }, t + 0.05)
    .to(logo, { scale: 1, duration: 0.5, ease: 'elastic.out(1, 0.5)' }, t + 0.23);
  // 3. a faixa atravessa em velocidade constante
  const tFaixa = t + 0.55;
  const dur = 1.2;
  const vel = (2 * curso) / dur;
  const quando = (x) => tFaixa + (x + curso) / vel;   // em que instante a faixa está na posição x
  tl.set(faixa, { visibility: 'visible' }, tFaixa)
    .to(pos, { x: curso, duration: dur, ease: 'none', onUpdate: anda }, tFaixa)
    .add(() => { fundo.style.visibility = 'hidden'; logo.style.display = 'none'; }, quando(-folga * 0.8))
    .add(() => aoRevelar(false), quando(folga * 0.6))
    .add(() => {
      el.classList.add('is-fim');
      html.classList.remove('is-abrindo');
      lenis?.start();
      tira();
      aoFim?.();
    });

  // qualquer gesto acelera o resto
  const acelera = () => { tl.timeScale(3.5); tira(); };
  const eventos = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
  function tira() { eventos.forEach((e) => removeEventListener(e, acelera)); }
  eventos.forEach((e) => addEventListener(e, acelera, { passive: true }));

  // espera as fontes e a ilustração do hero (com teto de 2,5 s) antes de começar
  const poster = document.querySelector('.hero__poster');
  const pronto = Promise.all([document.fonts.ready, poster?.decode?.().catch(() => {}) ?? Promise.resolve()]);
  Promise.race([pronto, new Promise((r) => setTimeout(r, 2500))]).then(() => requestAnimationFrame(() => tl.play()));
}
