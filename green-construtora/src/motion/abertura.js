// Abertura em duas partes. No HTML, o arco da marca é desenhado a traço conforme a maquete baixa (progresso de
// verdade, com um mínimo de tempo para não piscar); fechado o traço, ele se enche da cor do projeto. Aí o palco WebGL
// desenha o mesmo arco no mesmo lugar e abre, com a casa nascendo dentro dele como croqui.
const MINIMO = 1.4; // s
const CHEIO = 300; // ms: o traço some e a cor enche (abertura.css)

export function criarAbertura() {
  const el = document.querySelector('.abertura');
  // o arco (lado, volta, lado) e depois a base, cada um no seu trecho do progresso
  const [arco, base] = el ? el.querySelectorAll('.abertura__traco') : [];
  const trecho = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
  const t0 = performance.now();
  let real = 0, mostrado = 0, raf = 0;
  // o lápis desacelera nas pontas, como mão desenhando
  const mao = (x) => x * x * (3 - 2 * x);
  const pintar = () => {
    const tempo = (performance.now() - t0) / 1000 / MINIMO;
    mostrado = Math.min(real, Math.min(1, tempo));
    const p = mao(mostrado);
    arco?.style.setProperty('stroke-dashoffset', String(1 - trecho(p, 0, 0.78)));
    base?.style.setProperty('stroke-dashoffset', String(1 - trecho(p, 0.8, 1)));
    if (mostrado < 1) raf = requestAnimationFrame(pintar);
  };
  raf = requestAnimationFrame(pintar);
  return {
    progresso(p) { real = Math.max(real, Math.min(1, p)); },
    // espera o traço fechar e a cor encher antes de passar a vez ao palco
    cheio: () => new Promise((ok) => {
      const ver = () => {
        if (mostrado < 1) { requestAnimationFrame(ver); return; }
        el?.classList.add('is-cheio');
        setTimeout(ok, CHEIO);
      };
      real = 1;
      ver();
    }),
    sair() { cancelAnimationFrame(raf); el?.classList.add('is-fora'); },
  };
}

// baixa um arquivo contando os bytes (o progresso da abertura)
export async function baixar(url, aoProgresso) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const total = Number(r.headers.get('content-length')) || 0;
  if (!r.body || !total) {
    const b = await r.arrayBuffer();
    aoProgresso?.(1);
    return b;
  }
  const leitor = r.body.getReader();
  const partes = [];
  let n = 0;
  for (;;) {
    const { done, value } = await leitor.read();
    if (done) break;
    partes.push(value);
    n += value.length;
    aoProgresso?.(n / total);
  }
  const buf = new Uint8Array(n);
  let o = 0;
  for (const p of partes) { buf.set(p, o); o += p.length; }
  return buf.buffer;
}
