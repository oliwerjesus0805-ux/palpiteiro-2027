// Arrastar a maquete no hero gira a câmera em volta dela; ao soltar, ela desliza um pouco com o embalo do gesto e fica
// onde parou. No toque, o arrasto horizontal gira e o vertical continua rolando a página (touch-action: pan-y no hero).
const GIRO = 2.4; // radianos por largura de tela arrastada
const EMBALO_MAX = 4; // rad/s

export function arrasto({ alvo, palco, ativa }) {
  if (!alvo) return;
  const e = palco.estado;
  let x0 = 0, base = 0, id = null, girando = false;
  let amostras = []; // [tempo, ângulo] dos últimos movimentos: o embalo ao soltar
  alvo.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0 || ev.target.closest('a, button') || !ativa()) return;
    id = ev.pointerId; x0 = ev.clientX; girando = false;
  });
  addEventListener('pointermove', (ev) => {
    if (ev.pointerId !== id) return;
    const dx = ev.clientX - x0;
    if (!girando && Math.abs(dx) > 6) {
      girando = true;
      e.arrastando = true;
      // parte do giro em que a maquete está (se ainda deslizava, ela para na mão)
      e.arrastoVel = 0;
      base = e.arrasto - (dx / innerWidth) * GIRO;
      amostras = [];
      alvo.classList.add('is-arrastando');
      try { alvo.setPointerCapture(id); } catch { /* sem captura, segue igual */ }
    }
    if (!girando) return;
    e.arrastoAlvo = base + (dx / innerWidth) * GIRO;
    const agora = performance.now();
    amostras.push([agora, e.arrastoAlvo]);
    while (amostras.length > 2 && agora - amostras[0][0] > 100) amostras.shift();
  });
  const solta = (ev) => {
    if (ev.pointerId !== id) return;
    id = null;
    if (!girando) return;
    e.arrastando = false;
    // embalo: a velocidade dos últimos ~100 ms; se o dedo parou antes de soltar, a maquete fica parada ali
    const agora = performance.now();
    let vel = 0;
    if (amostras.length > 1) {
      const [ta, aa] = amostras[0], [tb, ab] = amostras[amostras.length - 1];
      if (tb - ta > 16 && agora - tb < 60) vel = ((ab - aa) / (tb - ta)) * 1000;
    }
    e.arrastoVel = Math.max(-EMBALO_MAX, Math.min(EMBALO_MAX, vel));
    amostras = [];
    alvo.classList.remove('is-arrastando');
  };
  addEventListener('pointerup', solta);
  addEventListener('pointercancel', solta);
}
