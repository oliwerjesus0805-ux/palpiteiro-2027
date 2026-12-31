// O palco: um canvas fixo entre o fundo das seções e o texto delas, desenhado a cada quadro em três camadas.
// 1) O arco da marca, num shader de tela cheia. No hero são ondas de cor muito borradas que andam devagar (preto em
//    cima, a cor do projeto mais viva embaixo); com a rolagem elas se juntam no arco cheio, que fica preso no meio da
//    tela enquanto as seções sobem por trás. O miolo troca quando a borda reta da seção passa por ele: as ondas → céu
//    (serviços) → planta técnica (processo). O arco vai embora com o processo; no fecho volta branco, dentro do bloco
//    na cor do projeto.
// 2) Os objetos 3D (a maquete do projeto e as maquetes brancas dos serviços), num alvo com profundidade, compostos
//    com desfoque de miniatura: cada pixel borra conforme a distância até o plano de foco. Cada objeto anda preso à
//    sua seção (sobe junto quando ela vai embora, como na página).
// 3) No processo, a maquete passa por quatro desenhos (croqui, maquete branca, executivo e obra), trocados por uma
//    linha que sobe por ela.
import * as THREE from 'three';
import gsap from 'gsap';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { criarBrancas } from './brancas.js';

const N = 28;
// amostras do desfoque num disco, em espiral pelo ângulo de ouro (raio de 0 a 1)
const DISCO = Array.from({ length: N }, (_, i) => {
  const r = Math.sqrt((i + 0.5) / N);
  const a = i * 2.399963;
  return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r);
});

const VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// Distância até a borda do arco, em px (y para baixo). a = (centro x, centro y, largura, altura).
const SDF = /* glsl */ `
float sdCaixa(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
float sdArco(vec2 p, vec4 a) {
  float r = a.z * 0.5;
  vec2 q = p - vec2(a.x, a.y + a.w * 0.5);
  q.y = -q.y;
  float h = max(a.w - r, 0.0);
  float dRet = sdCaixa(q - vec2(0.0, h * 0.5), vec2(r, h * 0.5));
  float dCir = length(q - vec2(0.0, h)) - r;
  return min(dRet, dCir);
}`;

const RUIDO = /* glsl */ `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ruido(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * ruido(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return v;
}`;

const FRAG_ARCO = /* glsl */ `
uniform vec2 uTela;
uniform float uDpr;
uniform vec4 uArco;
uniform float uDesfoque;
uniform float uCheio;
uniform float uForte;
uniform vec3 uCor;
uniform vec3 uCorFunda;
uniform vec3 uFundo;
uniform vec4 uAbre;
uniform float uAbreAtivo;
uniform float uModoA;
uniform float uModoB;
uniform float uBorda;
uniform float uTempo;
uniform vec3 uPlanta;
uniform vec3 uTraco;
uniform vec4 uOnda;
uniform vec4 uOndaY;
uniform vec2 uPe;
uniform float uSolido;
varying vec2 vUv;
${SDF}
${RUIDO}
// a cor girada em volta do eixo do cinza: outro matiz com o mesmo brilho médio
vec3 matiz(vec3 c, float ang) {
  vec3 k = vec3(0.57735);
  float co = cos(ang);
  return c * co + cross(k, c) * sin(ang) + k * dot(k, c) * (1.0 - co);
}
// a cor mais saturada: afastada do cinza de mesma luminância
vec3 viva(vec3 c, float s) {
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  return clamp(vec3(l) + (c - l) * s, 0.0, 1.0);
}
// altura da crista de uma onda (0 no alto do quadro, 1 no pé) no ponto x, medido em alturas do quadro
float crista(float x, float base, float amp, float f, float vel, float fase) {
  float t = uTempo;
  float y = 0.58 * sin(x * f - t * vel + fase)
          + 0.27 * sin(x * f * 2.17 + t * vel * 1.41 + fase * 1.9)
          + 0.5 * (ruido(vec2(x * 1.3 - t * vel * 0.35, fase * 3.1)) - 0.5);
  return base + amp * y;
}
// O fundo do hero: preto em cima e, subindo do pé, duas ondas de cor muito borradas que andam devagar. A primeira
// traz a cor do projeto mais viva, com a crista acesa; a segunda, mais embaixo, outro tom (uPe: giro do matiz e brilho;
// no celular é a mesma cor bem funda, porque o texto do hero fica no pé). O quadro (uOnda) é a tela no hero e encolhe
// até o arco com a rolagem; uOndaY diz a altura de cada onda no quadro e quanto ela sobe e desce.
vec4 ondas(vec2 p) {
  vec2 q = (p - uOnda.xy) / uOnda.zw;
  float asp = uOnda.z / uOnda.w;
  float x = q.x * asp;
  float v = q.y;
  float t = uTempo;
  vec3 c1 = viva(matiz(uCor, 0.12 * sin(x * 0.7 + t * 0.08)), 1.85);
  vec3 c2 = viva(matiz(uCor, uPe.x), 1.9) * uPe.y;
  vec3 luz = mix(c1, vec3(1.0), 0.55);
  // as ondas inclinam devagar para um lado e para o outro
  float inc = 0.11 * sin(t * 0.07 + 1.3) * (x - asp * 0.5);
  float y1 = crista(x, uOndaY.x, uOndaY.z, 1.6, 0.18, 0.4) + inc;
  float k1 = smoothstep(y1 - 0.15, y1 + 0.2, v);
  vec4 o = vec4(c1, 1.0) * k1;
  float acesa = exp(-pow((v - y1 - 0.05) / 0.07, 2.0));
  o.rgb = mix(o.rgb, luz * o.a, acesa * 0.6);
  float y2 = crista(x, uOndaY.y, uOndaY.w, 2.2, -0.15, 3.7) - inc * 0.6;
  float k2 = smoothstep(y2 - 0.15, y2 + 0.17, v) * 0.85;
  o = vec4(c2, 1.0) * k2 + o * (1.0 - k2);
  // dobras largas, como pano: a luz varia um pouco ao longo das ondas
  o.rgb *= 0.86 + 0.28 * ruido(vec2(x * 0.9 + t * 0.03, v * 1.6 - t * 0.02));
  return o;
}
// 0: na cor do projeto. No hero, as ondas pela tela toda; com a rolagem elas se juntam no arco, que enche por baixo
// delas (do tom fundo no alto à cor no pé) e fica de borda nítida no palco.
vec4 projeto(vec2 p, float d, float alt) {
  float b = max(uDesfoque, 1.0);
  float dentroB = 1.0 - smoothstep(-b, b * 0.9, d);
  float aa = 0.75 / uDpr;
  float dentroC = 1.0 - smoothstep(-aa, aa, d);
  float mascara = mix(dentroB, dentroC, uCheio);
  // fora do arco (no palco, quase a tela toda) não há onda a calcular
  if (mascara <= 0.0 && uSolido <= 0.0) return vec4(0.0);
  float aC = mix(0.34, 1.0, smoothstep(0.02, 0.9, alt));
  vec4 cheio = vec4(mix(uCorFunda, uCor, smoothstep(0.1, 0.95, alt)) * aC, aC) * uCheio;
  vec4 o = ondas(p);
  vec4 c = (o + cheio * (1.0 - o.a)) * mascara;
  // na abertura o arco nasce cheio da cor do projeto (a mesma do arco do HTML) e as ondas aparecem enquanto ele abre
  c = mix(c, vec4(uCor, 1.0), uSolido);
  return c * uForte;
}
// 1: céu de fim de manhã com nuvens que andam devagar (serviços)
vec4 ceu(vec2 p, float dentro, float alt) {
  vec2 q = (p - uArco.xy) / uArco.z;
  vec3 c = mix(vec3(0.36, 0.56, 0.84), vec3(0.80, 0.87, 0.94), smoothstep(-0.1, 1.0, alt));
  vec2 v = q * vec2(1.5, 2.4) + vec2(uTempo * 0.006, 0.0);
  float n = fbm(v);
  float nuvem = smoothstep(0.5, 0.64, n + (alt - 0.6) * 0.42);
  float baixo = smoothstep(0.42, 0.78, fbm(v + vec2(0.02, 0.1)));
  vec3 cn = mix(vec3(1.0), vec3(0.78, 0.83, 0.92), baixo * 0.75);
  c = mix(c, cn, nuvem * 0.96);
  return vec4(c * dentro, dentro);
}
// 2: planta técnica, papel verde com quadriculado fino (processo)
vec4 planta(vec2 p, float dentro, float alt) {
  vec2 g = p - vec2(uArco.x, uArco.y + uArco.w * 0.5);
  float passo = uArco.z / 18.0;
  float px = 1.0 / uDpr;
  vec2 f = abs(fract(g / passo + 0.5) - 0.5) * passo;
  float fino = 1.0 - smoothstep(0.3 * px, 1.0 * px, min(f.x, f.y));
  vec2 F = abs(fract(g / (passo * 3.0) + 0.5) - 0.5) * passo * 3.0;
  float grosso = 1.0 - smoothstep(0.5 * px, 1.5 * px, min(F.x, F.y));
  vec3 c = mix(uPlanta * 0.86, uPlanta, smoothstep(0.0, 1.0, alt));
  c = mix(c, uTraco, fino * 0.09 + grosso * 0.15);
  return vec4(c * dentro, dentro);
}
// 3: branco (o arco do fecho)
vec4 branco(float dentro, float alt) {
  vec3 c = mix(vec3(0.975, 0.966, 0.946), vec3(0.94, 0.928, 0.903), smoothstep(0.5, 1.0, alt));
  return vec4(c * dentro, dentro);
}
vec4 miolo(float modo, vec2 p, float d, float alt) {
  if (modo < 0.5) return projeto(p, d, alt);
  float aa = 0.75 / uDpr;
  float dentro = 1.0 - smoothstep(-aa, aa, d);
  if (dentro <= 0.0) return vec4(0.0);
  if (modo < 1.5) return ceu(p, dentro, alt);
  if (modo < 2.5) return planta(p, dentro, alt);
  return branco(dentro, alt);
}
void main() {
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uTela;
  float d = sdArco(p, uArco);
  // altura relativa dentro do arco: 0 no topo, 1 na base
  float alt = clamp((p.y - (uArco.y - uArco.w * 0.5)) / uArco.w, 0.0, 1.0);
  // acima da borda da seção que está subindo, o miolo da seção de cima; abaixo, o da de baixo
  vec4 saida = miolo(p.y < uBorda ? uModoA : uModoB, p, d, alt);
  // abertura: fora do arco que abre, o escuro da página por cima de tudo
  if (uAbreAtivo > 0.5) {
    float aa = 0.75 / uDpr;
    float fora = smoothstep(-aa, aa, sdArco(p, uAbre));
    saida = mix(saida, vec4(uFundo, 1.0), fora);
  }
  // grão de 1,5/255 contra as faixas do degradê em 8 bits (o degradê largo e escuro fazia degraus no celular)
  saida.rgb += (hash(gl_FragCoord.xy) - 0.5) * (1.5 / 255.0) * saida.a;
  gl_FragColor = saida;
}`;

// Os quatro desenhos do processo, a partir da cor, das normais e da profundidade da maquete. Saída em cor linear
// pré-multiplicada, como o alvo da maquete, para o desfoque seguir igual.
const FRAG_DESENHO = /* glsl */ `
uniform sampler2D tCor;
uniform sampler2D tNorm;
uniform sampler2D tProf;
uniform vec2 uRes;
uniform float uPerto;
uniform float uLonge;
uniform float uDe;
uniform float uPara;
uniform float uLinhaY;
uniform float uLinhaAtiva;
uniform float uPx;
uniform vec3 uClaro;
uniform vec3 uEscuro;
uniform vec3 uGesso;
varying vec2 vUv;
${RUIDO}
float zLin(vec2 uv) {
  float d = texture2D(tProf, uv).x;
  if (d > 0.99999) return 60.0;
  float z = d * 2.0 - 1.0;
  return (2.0 * uPerto * uLonge) / (uLonge + uPerto - z * (uLonge - uPerto));
}
vec4 nor(vec2 uv) {
  vec4 t = texture2D(tNorm, uv);
  if (t.a < 0.02) return vec4(0.0);
  return vec4(normalize(t.rgb / t.a * 2.0 - 1.0), t.a);
}
float traco(vec2 uv, float w, float sens) {
  vec2 o = w / uRes;
  float z = zLin(uv);
  float zx = zLin(uv - vec2(o.x, 0.0)) + zLin(uv + vec2(o.x, 0.0)) - 2.0 * z;
  float zy = zLin(uv - vec2(0.0, o.y)) + zLin(uv + vec2(0.0, o.y)) - 2.0 * z;
  float ez = smoothstep(0.0016 * sens, 0.006 * sens, (abs(zx) + abs(zy)) / z);
  vec3 a = nor(uv - vec2(o.x, 0.0)).xyz, b = nor(uv + vec2(o.x, 0.0)).xyz;
  vec3 c = nor(uv - vec2(0.0, o.y)).xyz, e = nor(uv + vec2(0.0, o.y)).xyz;
  float en = smoothstep(0.5 * sens, 1.0 * sens, length(a - b) + length(c - e));
  return max(ez, en);
}
float luz(vec3 n) { return max(dot(n, normalize(vec3(-0.45, 0.72, 0.52))), 0.0); }
vec4 croqui(vec2 uv) {
  // traço de mão: a amostra entorta um pouco, como lápis
  vec2 j = (vec2(ruido(uv * uRes * 0.045), ruido(uv * uRes * 0.045 + 31.7)) - 0.5) * 2.6 * uPx / uRes;
  float l = traco(uv + j, 1.5 * uPx, 1.25);
  vec4 n = nor(uv);
  float sombra = n.a > 0.0 ? 1.0 - luz(n.xyz) : 0.0;
  vec2 fc = uv * uRes / uPx;
  float hach = step(0.66, fract((fc.x + fc.y) / 5.5)) * smoothstep(0.5, 0.85, sombra) * n.a;
  // só sobre a casa: traço no fundo (profundidade longe) viraria um halo no desfoque
  float a = clamp(max(l, hach * 0.5), 0.0, 1.0) * 0.95 * n.a;
  return vec4(uClaro * a, a);
}
vec4 maquete(vec2 uv) {
  vec4 n = nor(uv);
  float k = luz(n.xyz);
  vec3 c = uGesso * (0.56 + 0.5 * k);
  return vec4(c * n.a, n.a);
}
vec4 executivo(vec2 uv) {
  vec4 m = maquete(uv);
  float l = traco(uv, 1.0 * uPx, 0.8) * 0.9 * m.a;
  return vec4(mix(m.rgb, uEscuro * m.a, l), m.a);
}
vec4 desenho(float k, vec2 uv) {
  vec4 base = texture2D(tCor, uv);
  if (k > 2.5) return base;
  // −1: a casa ainda não desenhada (a abertura começa daqui)
  if (k < -0.5) return nor(uv).a < 0.02 ? base : vec4(0.0);
  vec4 d = k < 0.5 ? croqui(uv) : k < 1.5 ? maquete(uv) : executivo(uv);
  // fora da casa (outro objeto subindo junto, ou nada), a cor de sempre com o traço por cima
  if (nor(uv).a < 0.02) return d + base * (1.0 - d.a);
  return d;
}
void main() {
  bool acima = uLinhaAtiva > 0.5 && vUv.y > uLinhaY;
  vec4 c = desenho(acima ? uDe : uPara, vUv);
  if (uLinhaAtiva > 0.5) {
    // a linha que passa, só por cima da maquete
    float dy = abs(vUv.y - uLinhaY) * uRes.y;
    float cobre = max(nor(vUv).a, c.a);
    float fio = ((1.0 - smoothstep(0.0, 1.4 * uPx, dy)) + 0.3 * (1.0 - smoothstep(0.0, 16.0 * uPx, dy))) * cobre;
    c = vec4(c.rgb * (1.0 - fio) + uClaro * fio, max(c.a, fio));
  }
  gl_FragColor = c;
}`;

const FRAG_COMP = /* glsl */ `
uniform sampler2D tCor;
uniform sampler2D tProf;
uniform vec2 uRes;
uniform float uPerto;
uniform float uLonge;
uniform float uFoco;
uniform float uFaixa;
uniform float uForca;
uniform float uMaxR;
uniform float uExtra;
uniform vec4 uRet;
uniform vec2 uDisco[${N}];
uniform vec2 uTela;
uniform float uDpr;
uniform vec4 uAbre;
uniform float uAbreAtivo;
uniform float uOpac;
varying vec2 vUv;
${SDF}
float profundidade(vec2 uv) {
  float d = texture2D(tProf, uv).x;
  if (d > 0.99999) return 1e6;
  float z = d * 2.0 - 1.0;
  return (2.0 * uPerto * uLonge) / (uLonge + uPerto - z * (uLonge - uPerto));
}
float raio(float z) {
  if (z > 1e5) return uMaxR;
  return clamp(max(abs(z - uFoco) - uFaixa, 0.0) * uForca + uExtra, 0.0, uMaxR);
}
vec3 paraSRGB(vec3 c) {
  c = max(c, vec3(0.0));
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
}
void main() {
  if (vUv.x < uRet.x || vUv.y < uRet.y || vUv.x > uRet.z || vUv.y > uRet.w) { gl_FragColor = vec4(0.0); return; }
  float c0 = raio(profundidade(vUv));
  vec4 soma = texture2D(tCor, vUv);
  float peso = 1.0;
  if (c0 > 0.75) {
    for (int i = 0; i < ${N}; i++) {
      vec2 o = uDisco[i] * c0;
      vec2 uv = vUv + o / uRes;
      float ci = raio(profundidade(uv));
      // a amostra só entra se o desfoque dela alcança este pixel: o que está em foco não vaza para o borrão
      float w = clamp(ci - length(o) + 1.0, 0.0, 1.0);
      soma += texture2D(tCor, uv) * w;
      peso += w;
    }
  }
  vec4 c = soma / peso;
  if (uAbreAtivo > 0.5) {
    vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uTela;
    c *= 1.0 - smoothstep(-0.75 / uDpr, 0.75 / uDpr, sdArco(p, uAbre));
  }
  c *= uOpac;
  vec3 rgb = c.a > 0.0001 ? paraSRGB(c.rgb / c.a) * c.a : vec3(0.0);
  gl_FragColor = vec4(rgb, c.a);
}`;

const hex = (h) => new THREE.Color().setStyle(h, THREE.NoColorSpace); // sRGB cru, para o shader do arco
const lin = (h) => new THREE.Color(h); // linear, para o que passa pelo alvo sRGB

export function criarPalco({ canvas, celular, ancoras = {} }) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false; // cada passe limpa o seu alvo; na tela, o arco e a maquete se somam
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = true;
  const dprMax = celular ? 1.5 : 2;
  let dpr = Math.min(devicePixelRatio || 1, dprMax);
  // A: altura do canvas (100lvh no CSS: não muda quando a barra do navegador some e volta no celular). V: a tela
  // pequena (100svh), a medida em que o HTML do hero e da abertura foi composto; no desktop as duas são iguais.
  const sondaV = document.createElement('div');
  sondaV.style.cssText = 'position:fixed;left:0;top:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none';
  document.body.appendChild(sondaV);
  const alturaA = () => canvas.clientHeight || innerHeight;
  const alturaV = () => Math.min(alturaA(), sondaV.offsetHeight || innerHeight);
  let L = innerWidth, A = alturaA(), V = alturaV();

  // câmera: teleobjetiva leve, um pouco de cima, como foto de maquete. Cada maquete traz a própria vista (giro,
  // inclinação e altura) em projetos.js, porque o modelo gerado sai em pose e proporção diferentes da imagem.
  const cam = new THREE.PerspectiveCamera(19, L / A, 0.1, 40);
  const DIST = 6;
  const ELEV = THREE.MathUtils.degToRad(8);
  cam.position.set(0, Math.sin(ELEV) * DIST, Math.cos(ELEV) * DIST);
  cam.lookAt(0, 0, 0);
  cam.updateMatrixWorld();
  const direita = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
  const cima = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);

  const cena = new THREE.Scene();
  // a casa do projeto: suporte (lugar e escala na tela) → giro (mouse, arrasto) → maquete
  const casa = { suporte: new THREE.Group(), giro: new THREE.Group(), caixa: new THREE.Box3(), modelo: null };
  // as maquetes brancas dos serviços, com luz de dia e sombra
  const serv = { suporte: new THREE.Group(), giro: new THREE.Group(), caixa: new THREE.Box3(), modelos: [], atual: -1 };
  for (const o of [casa, serv]) { o.suporte.add(o.giro); cena.add(o.suporte); }

  const ceuLuz = new THREE.HemisphereLight('#f4f6fb', '#c9bfae', 1.55);
  const sol = new THREE.DirectionalLight('#fff1dc', 2.6);
  sol.castShadow = true;
  sol.shadow.mapSize.set(celular ? 1024 : 2048, celular ? 1024 : 2048);
  sol.shadow.bias = -0.0004;
  sol.shadow.radius = 3;
  cena.add(ceuLuz); // o céu fica na cena (a direção dele sai da posição); o sol anda com o objeto
  serv.suporte.add(sol, sol.target);
  sol.position.set(-0.55, 1.1, 0.75);

  // ---------- alvos ----------
  let alvo = null, alvoNorm = null, alvoDesenho = null;
  function criarAlvos() {
    alvo?.dispose(); alvoNorm?.dispose(); alvoDesenho?.dispose();
    const w = Math.round(L * dpr), h = Math.round(A * dpr);
    const prof = new THREE.DepthTexture(w, h);
    prof.type = THREE.UnsignedIntType;
    const amostras = celular ? 0 : 4;
    alvo = new THREE.WebGLRenderTarget(w, h, { samples: amostras, depthTexture: prof, colorSpace: THREE.SRGBColorSpace });
    alvoNorm = new THREE.WebGLRenderTarget(w, h, { samples: amostras });
    alvoDesenho = new THREE.WebGLRenderTarget(w, h, { colorSpace: THREE.SRGBColorSpace, depthBuffer: false });
    comp.uniforms.tProf.value = prof;
    comp.uniforms.uRes.value.set(w, h);
    desenho.uniforms.tCor.value = alvo.texture;
    desenho.uniforms.tNorm.value = alvoNorm.texture;
    desenho.uniforms.tProf.value = prof;
    desenho.uniforms.uRes.value.set(w, h);
  }

  const orto = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.PlaneGeometry(2, 2);
  const telaU = new THREE.Vector2(L, A);
  const somaPre = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  const arco = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG_ARCO, ...somaPre,
    uniforms: {
      uTela: { value: telaU }, uDpr: { value: dpr }, uArco: { value: new THREE.Vector4() }, uDesfoque: { value: 120 },
      uCheio: { value: 0 }, uForte: { value: 1 }, uCor: { value: hex('#e07a4f') }, uCorFunda: { value: hex('#5c2515') },
      uFundo: { value: hex('#0c0b0a') }, uAbre: { value: new THREE.Vector4() }, uAbreAtivo: { value: 1 },
      uModoA: { value: 0 }, uModoB: { value: 0 }, uBorda: { value: 1e5 }, uTempo: { value: 0 },
      uPlanta: { value: hex('#2d4a39') }, uTraco: { value: hex('#e9efe0') },
      uOnda: { value: new THREE.Vector4(0, 0, 1, 1) }, uSolido: { value: 0 },
      // no celular a onda funda quase não desce: o texto do hero, no pé, fica sempre sobre ela
      uOndaY: { value: celular ? new THREE.Vector4(0.42, 0.6, 0.17, 0.05) : new THREE.Vector4(0.5, 0.84, 0.17, 0.12) },
      uPe: { value: celular ? new THREE.Vector2(0, 0.3) : new THREE.Vector2(-0.35, 1) },
    },
  });
  const comp = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG_COMP, ...somaPre,
    uniforms: {
      tCor: { value: null }, tProf: { value: null }, uRes: { value: new THREE.Vector2() },
      uPerto: { value: cam.near }, uLonge: { value: cam.far }, uFoco: { value: DIST }, uFaixa: { value: 0.1 },
      uForca: { value: 10 }, uMaxR: { value: 22 }, uExtra: { value: 0 }, uRet: { value: new THREE.Vector4(0, 0, 1, 1) },
      uDisco: { value: DISCO }, uTela: { value: telaU }, uDpr: { value: dpr }, uAbre: arco.uniforms.uAbre,
      uAbreAtivo: arco.uniforms.uAbreAtivo, uOpac: { value: 1 },
    },
  });
  const desenho = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG_DESENHO, depthTest: false, depthWrite: false,
    uniforms: {
      tCor: { value: null }, tNorm: { value: null }, tProf: { value: null }, uRes: { value: new THREE.Vector2() },
      uPerto: { value: cam.near }, uLonge: { value: cam.far }, uDe: { value: 3 }, uPara: { value: 3 },
      uLinhaY: { value: 0 }, uLinhaAtiva: { value: 0 }, uPx: { value: dpr },
      uClaro: { value: lin('#eef2e6') }, uEscuro: { value: lin('#2b2f2a') }, uGesso: { value: lin('#f1ede4') },
    },
  });
  const cenaArco = new THREE.Scene();
  const cenaComp = new THREE.Scene();
  const cenaDesenho = new THREE.Scene();
  for (const [s, m] of [[cenaArco, arco], [cenaComp, comp], [cenaDesenho, desenho]]) {
    const mesh = new THREE.Mesh(quad, m);
    mesh.frustumCulled = false;
    s.add(mesh);
  }

  // ---------- estado (o roteiro de rolagem, a abertura e as trocas mexem aqui) ----------
  const estado = {
    m: 0, // 0 = hero (ondas), 1 = palco (arco cheio, maquete pousada)
    abre: 0, // 0 = arco da abertura pequeno, 1 = tela toda
    abreAtivo: true,
    extra: 0, // desfoque a mais (px), na abertura
    opac: 1,
    troca: 0, // 0..1: a troca de projeto desfoca e encolhe a casa
    trocaServ: 0, // idem, na troca de serviço
    yawMouse: 0, pitchMouse: 0,
    arrasto: 0, arrastoVel: 0, arrastoAlvo: 0, arrastando: false,
    de: 3, para: 3, linha: 1, // desenho do processo: de → para, com a linha subindo (0..1)
    abDe: 3, abPara: 3, abLinha: 1, // desenho da abertura (−1 nada, 0 croqui, 3 obra), separado do do processo
  };
  const mouse = { x: 0.5, y: 0.5 };

  // arcos e poses dependem do tamanho da tela. O arco preso sai do .palco__arco (fixo, medido pelo CSS), para o texto
  // das cenas e o desenho usarem a mesma conta.
  function arcoPalco() {
    const r = ret(ancoras.arco);
    if (r && r.width > 0) return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
    const h = A * 0.72;
    return { x: L / 2, y: A * 0.535, w: h / 1.18, h };
  }
  // no hero o arco é maior que a tela (as ondas ocupam tudo); com a rolagem ele encolhe até o arco preso
  function arcoBrilho() {
    return { x: L / 2, y: V * 0.9, w: L * 2.2, h: V * 3 };
  }
  // o arco da abertura no HTML, medido quando o palco nasce (ele ainda está na tela); sem ele, 72 px no meio
  const ab0 = (() => {
    const r = ancoras.abertura?.getBoundingClientRect();
    return r && r.width > 0 ? { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width } : null;
  })();
  function arcoAbertura(t) {
    // do arco da abertura (o do HTML, no meio da tela) até cobrir a tela inteira
    const w0 = ab0?.w || 72, x0 = ab0?.x ?? L / 2, y0 = ab0?.y ?? V / 2;
    const w1 = Math.hypot(L, A) * 2.6;
    const w = w0 * Math.pow(w1 / w0, t);
    return { x: x0, y: y0 + (w - w0) * 1.18 * 0.12 * t, w, h: w * 1.18 };
  }
  // pose = centro (x, y em -1..1, y para cima) e largura do objeto em frações da largura da tela. Fora do hero, o
  // objeto pousa no arco: a casa um pouco mais larga que ele (transborda dos lados), a maquete branca do tamanho dele.
  // A pose do hero vale na tela pequena (V); no canvas (A), o y desce o que sobra embaixo.
  const naTelaV = (p) => ({ ...p, y: 1 - (1 - p.y) * (V / A) });
  // No celular a casa cabe entre o título e o texto do hero, que fica no pé: na tela baixa (a barra do navegador à
  // mostra) ela encolhe e sobe, senão o texto cairia em cima dela. 0,47 e 0,278: a altura da casa e o quanto ela desce
  // do centro, em larguras dela.
  function poseHeroCelular() {
    const tit = ancoras.heroTitulo, lado = ancoras.heroLado;
    if (!tit || !lado) return { x: 0, y: -0.06, w: 1.55 };
    const topo = tit.offsetTop + tit.offsetHeight, pe = lado.offsetTop - 6;
    const larg = Math.max(L * 1.05, Math.min(L * 1.55, (pe - topo) / 0.47));
    const cy = Math.min(V * 0.53, pe - larg * 0.278);
    return { x: 0, y: 1 - (2 * cy) / V, w: larg / L };
  }
  const poseHero = () => naTelaV(celular ? poseHeroCelular() : { x: 0, y: -0.34, w: 1.07 });
  function poseNoArco(a, fw = celular ? 1.37 : 1.32, fy = 0.55) {
    const cy = a.y - a.h / 2 + a.h * fy;
    return { x: (a.x / L) * 2 - 1, y: 1 - (cy / A) * 2, w: (a.w * fw) / L };
  }
  const posePalco = (ap) => poseNoArco(ap);
  const poseServico = (ap) => poseNoArco(ap, celular ? 1.12 : 1.06, 0.6);

  // retângulo de um elemento em px do canvas. Fixo, o canvas é a tela; no modo documento (o fecho, mais abaixo) ele
  // começa em oy na tela, e tudo o que o palco desenha é medido a partir dali.
  let oy = 0;
  const ret = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return oy ? { left: r.left, right: r.right, width: r.width, height: r.height, top: r.top - oy, bottom: r.bottom - oy } : r;
  };
  const lerp = (a, b, t) => a + (b - a) * t;
  const suave = (t) => t * t * (3 - 2 * t);
  const lerpArco = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t) });
  const lerpPose = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t) });

  // ---------- as maquetes ----------
  const casas = new Map(); // slug → { pivo, caixa, normal }
  let slugAtual = null;

  // centraliza, aplica a vista (giro para a frente, inclinação, altura) e escala pelo maior lado
  function montar(raiz, vista = {}) {
    const caixa = new THREE.Box3().setFromObject(raiz);
    const tam = caixa.getSize(new THREE.Vector3());
    raiz.position.sub(caixa.getCenter(new THREE.Vector3()));
    const { giro: gy = 0, inclina = 0, altura = 1, escala = 1 } = vista;
    const orienta = new THREE.Group();
    orienta.rotation.set(THREE.MathUtils.degToRad(inclina), THREE.MathUtils.degToRad(gy), 0, 'XYZ');
    orienta.add(raiz);
    raiz.scale.y *= altura;
    raiz.position.y *= altura;
    const pivo = new THREE.Group();
    pivo.add(orienta);
    pivo.scale.setScalar(escala / Math.max(tam.x, tam.z));
    pivo.updateMatrixWorld(true);
    return { pivo, caixa: new THREE.Box3().setFromObject(pivo) };
  }

  async function adicionar(slug, buffer, vista) {
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    const gltf = await loader.parseAsync(buffer, './');
    const raiz = gltf.scene;
    const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const malhas = [];
    raiz.traverse((o) => {
      if (!o.isMesh) return;
      const velho = o.material;
      const mapa = velho.map, normal = velho.normalMap;
      if (mapa) { mapa.anisotropy = aniso; mapa.colorSpace = THREE.SRGBColorSpace; }
      // a textura já traz a luz da foto: material sem luz, a cor como está
      const base = new THREE.MeshBasicMaterial({ map: mapa });
      // o passe de normais (para os desenhos do processo) usa o relevo fino do mapa de normais
      const norm = new THREE.MeshNormalMaterial({ normalMap: normal || null });
      malhas.push({ o, base, norm });
      o.material = base;
      velho.metalnessMap?.dispose();
      velho.dispose();
    });
    const { pivo, caixa } = montar(raiz, vista);
    casas.set(slug, { pivo, caixa, malhas });
    // compila os shaders e sobe a textura desta casa antes de ela entrar (sem tranco na troca), numa cena à parte,
    // com uma cópia no passe de normais (a abertura já desenha a casa como croqui)
    const avulsa = new THREE.Scene();
    const copia = pivo.clone(true);
    let k = 0;
    copia.traverse((o) => { if (o.isMesh) o.material = malhas[k++].norm; });
    avulsa.add(pivo, copia);
    await renderer.compileAsync(avulsa, cam);
    malhas.forEach(({ base }) => base.map && renderer.initTexture(base.map));
    avulsa.remove(pivo, copia);
    if (!casa.modelo) { casa.giro.add(pivo); casa.modelo = pivo; casa.caixa.copy(caixa); slugAtual = slug; }
  }

  function usar(slug) {
    const c = casas.get(slug);
    if (!c || slug === slugAtual) return;
    if (casa.modelo) casa.giro.remove(casa.modelo);
    casa.modelo = c.pivo;
    casa.caixa.copy(c.caixa);
    casa.giro.add(c.pivo);
    slugAtual = slug;
  }

  // troca de projeto: desfoca e encolhe, troca a casa no auge do borrão, volta. A cor cruza junto (main.js).
  let trocaTl = null;
  function trocarProjeto(slug, pronto) {
    trocaTl?.kill();
    const tl = gsap.timeline();
    trocaTl = tl;
    tl.to(estado, { troca: 1, duration: 0.42, ease: 'power2.in' })
      .add(async () => {
        tl.pause();
        let chegou = true;
        try { await pronto; } catch { chegou = false; } // a maquete pode ainda estar chegando (ou não chegar)
        if (tl !== trocaTl) return;
        if (chegou) {
          usar(slug);
          // a casa nova entra na vista dela, não no giro que a pessoa deixou na anterior (o borrão esconde o pulo)
          if (!estado.arrastando) { estado.arrasto = 0; estado.arrastoAlvo = 0; estado.arrastoVel = 0; }
        }
        tl.resume();
      })
      .to(estado, { troca: 0, duration: 0.8, ease: 'power3.out' });
  }

  const vistasServ = [
    { giro: -20, inclina: 14 },
    { giro: -18, inclina: 30 },
    { giro: -26, inclina: 16 },
  ];
  const brancas = criarBrancas().map((g, i) => montar(g, vistasServ[i]));
  let servTl = null;
  function mostrarServico(i) {
    if (serv.atual === i) return;
    const entra = () => {
      for (const b of brancas) serv.giro.remove(b.pivo);
      serv.giro.add(brancas[i].pivo);
      serv.caixa.copy(brancas[i].caixa);
      serv.atual = i;
    };
    servTl?.kill();
    if (serv.atual < 0) { entra(); return; }
    servTl = gsap.timeline()
      .to(estado, { trocaServ: 1, duration: 0.34, ease: 'power2.in' })
      .add(entra)
      .to(estado, { trocaServ: 0, duration: 0.7, ease: 'power3.out' });
  }
  mostrarServico(0);

  // desenho do processo (0 croqui, 1 maquete branca, 2 executivo, 3 obra): a linha sobe pela maquete trocando
  let desenhoAlvo = 3;
  function desenhoProcesso(k, imediato) {
    if (k === desenhoAlvo && !imediato) return;
    desenhoAlvo = k;
    gsap.killTweensOf(estado, 'linha');
    if (imediato) { estado.de = k; estado.para = k; estado.linha = 1; return; }
    estado.de = estado.linha >= 0.5 ? estado.para : estado.de;
    estado.para = k;
    estado.linha = 0;
    gsap.to(estado, { linha: 1, duration: 1.2, ease: 'power2.inOut' });
  }

  // ---------- quadro ----------
  const tmp = new THREE.Vector3();
  const cantos = Array.from({ length: 8 }, () => new THREE.Vector3());
  let t0 = performance.now();
  // o relógio das ondas, das nuvens e do balanço conta do nascimento do palco: a página abre sempre no mesmo quadro
  const nasce = t0;
  const hVis = 2 * DIST * Math.tan(THREE.MathUtils.degToRad(19 / 2));
  const quadro = { casa: null, serv: null, processo: false, desenho: false, retCasa: null };

  // ---------- fecho no documento ----------
  // Com a rolagem nativa (toque), o que o JS prende à tela anda um quadro atrás do HTML: a casa do fecho boiava sobre
  // a página. Passado o processo, o palco desce para o documento, centrado no arco do fecho, e rola junto com ela
  // (quem move é o compositor); o desenho dentro dele não muda com a rolagem.
  const palcoEl = canvas.parentElement;
  let noDoc = false, topoDoc = 0;
  function topoNoDoc(fechoV) {
    const centro = scrollY + fechoV.top + fechoV.height / 2;
    // nunca passa do fim da página (aumentaria a rolagem)
    return Math.round(Math.max(0, Math.min(centro - A / 2, document.documentElement.scrollHeight - A)));
  }
  function modoDoc(v, fechoV) {
    noDoc = v;
    palcoEl.style.position = v ? 'absolute' : '';
    topoDoc = v ? topoNoDoc(fechoV) : 0;
    palcoEl.style.top = v ? `${topoDoc}px` : '';
  }

  // põe um objeto na tela: pose + deslocamento da seção (px, positivo para baixo); devolve a escala
  function posicionar(o, pose, dy, t, balanco) {
    const wVis = hVis * cam.aspect;
    const escala = pose.w * wVis;
    const y = pose.y - (2 * dy) / A;
    o.suporte.position.copy(direita).multiplyScalar((pose.x * wVis) / 2)
      .addScaledVector(cima, (y * hVis) / 2 + Math.sin(t * 0.55 + balanco) * 0.006 * escala);
    o.suporte.scale.setScalar(escala);
    return escala;
  }
  // retângulo do objeto na tela, em uv (só ali o desfoque trabalha)
  function retangulo(o) {
    const { min, max } = o.caixa;
    let i = 0;
    for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) cantos[i++].set(x, y, z);
    let x0 = 1, y0 = 1, x1 = 0, y1 = 0;
    for (const c of cantos) {
      tmp.copy(c).applyMatrix4(o.giro.matrixWorld).project(cam);
      const u = tmp.x * 0.5 + 0.5, v = tmp.y * 0.5 + 0.5;
      x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v);
    }
    return [x0, y0, x1, y1];
  }

  function atualizar(agora) {
    const dt = Math.min(0.05, (agora - t0) / 1000);
    t0 = agora;
    const t = (agora - nasce) / 1000;
    const m = suave(Math.min(1, Math.max(0, estado.m)));

    // depois do processo, o palco desce para o documento e rola com a página; daí em diante tudo (seções, arco preso,
    // fecho) é medido a partir do alto do canvas, senão o arco do processo voltava a aparecer no alto do palco
    const fechoV = ancoras.fechoArco?.getBoundingClientRect();
    const procV = ancoras.processo?.getBoundingClientRect();
    const docOk = !!(fechoV && procV && procV.bottom < 0);
    if (docOk !== noDoc) modoDoc(docOk, fechoV);
    if (noDoc) {
      const novo = topoNoDoc(fechoV); // a página mudou de altura acima do fecho (imagem, fonte): reancora
      if (Math.abs(novo - topoDoc) > 1) { topoDoc = novo; palcoEl.style.top = `${topoDoc}px`; }
    }
    oy = noDoc ? palcoEl.getBoundingClientRect().top : 0;

    // onde cada seção está (com o canvas fixo, quem anda é a página)
    const esc = ret(ancoras.escritorioTela);
    const sServ = ret(ancoras.servicos), sServTela = ret(ancoras.servicosTela);
    const sProc = ret(ancoras.processo), sProcTela = ret(ancoras.processoTela);
    const fecho = ret(ancoras.fechoArco);
    const yEsc = esc ? esc.top : 0;
    const yServ = sServTela ? sServTela.top : 1e5;
    const yProc = sProcTela ? sProcTela.top : 1e5;

    // ---------- arco ----------
    const ap = arcoPalco();
    let a = lerpArco(arcoBrilho(), ap, m);
    a.y += Math.min(0, yProc); // vai embora com o processo
    let modoA = 0, modoB = 0, borda = 1e5;
    const topoArco = a.y - a.h / 2, baseArco = a.y + a.h / 2;
    const bordas = [[sServ ? sServ.top : 1e5, 1], [sProc ? sProc.top : 1e5, 2]];
    for (const [y, modo] of bordas) {
      if (y <= topoArco) modoA = modo;
      if (y <= baseArco) { modoB = modo; if (y > topoArco) borda = y; }
    }
    let cheio = suave(Math.min(1, Math.max(0, (m - 0.25) / 0.6)));
    let desf = lerp(celular ? 90 : 150, 1, Math.min(1, m * 1.25));
    const af = fecho ? { x: fecho.left + fecho.width / 2, y: fecho.top + fecho.height / 2, w: fecho.width, h: fecho.height } : null;
    if (baseArco < 0 && af && fecho.bottom > 0 && fecho.top < A) {
      a = af;
      modoA = modoB = 3; borda = 1e5; cheio = 1; desf = 1;
    }
    const u = arco.uniforms;
    u.uArco.value.set(a.x, a.y, a.w, a.h);
    u.uDesfoque.value = desf;
    u.uCheio.value = cheio;
    u.uModoA.value = modoA; u.uModoB.value = modoB; u.uBorda.value = borda;
    u.uTempo.value = t;
    // o quadro das ondas: a tela (composta na tela pequena, V) no hero; a caixa do arco preso no palco
    u.uOnda.value.set(lerp(0, ap.x - ap.w / 2, m), lerp(0, ap.y - ap.h / 2, m) + Math.min(0, yProc), lerp(L, ap.w, m), lerp(V, ap.h, m));
    const ab = arcoAbertura(estado.abre);
    u.uAbre.value.set(ab.x, ab.y, ab.w, ab.h);
    u.uAbreAtivo.value = estado.abreAtivo ? 1 : 0;
    // na abertura o arco do palco começa cheio da cor, como o do HTML, e só mostra as ondas quando já cobre a tela
    // (antes disso o alto das ondas é preto e a cúpula do arco sumiria no fundo)
    u.uSolido.value = estado.abreAtivo ? 1 - suave(Math.min(1, Math.max(0, (estado.abre - 0.42) / 0.43))) : 0;

    // ---------- objetos ----------
    // mouse (com atraso)
    estado.yawMouse += ((mouse.x - 0.5) * 0.16 - estado.yawMouse) * Math.min(1, dt * 2.2);
    estado.pitchMouse += ((mouse.y - 0.5) * 0.06 - estado.pitchMouse) * Math.min(1, dt * 2.2);
    // arrasto: a maquete segue o dedo com um leve atraso; ao soltar, desliza um pouco com o embalo do gesto e fica onde
    // parou (não volta para a vista inicial)
    if (!estado.arrastando && estado.arrastoVel !== 0) {
      estado.arrastoAlvo += estado.arrastoVel * dt;
      estado.arrastoVel *= Math.exp(-5.5 * dt);
      if (Math.abs(estado.arrastoVel) < 0.003) estado.arrastoVel = 0;
    }
    estado.arrasto += (estado.arrastoAlvo - estado.arrasto) * Math.min(1, dt * 14);

    // a casa: no hero e no escritório (sobe com ele), no processo (entra e sai com ele) ou no fecho
    quadro.casa = null; quadro.processo = false;
    if (yEsc > -A) quadro.casa = { pose: lerpPose(poseHero(), posePalco(ap), m), dy: Math.min(0, yEsc) };
    else if (yProc < A && yProc > -A) { quadro.casa = { pose: posePalco(ap), dy: yProc }; quadro.processo = true; }
    else if (af && fecho.bottom > -40 && fecho.top < A + 40) quadro.casa = { pose: poseNoArco(af, celular ? 1.45 : 1.5), dy: 0 };
    quadro.serv = yServ < A && yServ > -A ? { pose: poseServico(ap), dy: yServ } : null;

    let escala = 1;
    casa.suporte.visible = !!(quadro.casa && casa.modelo);
    if (casa.suporte.visible) {
      escala = posicionar(casa, quadro.casa.pose, quadro.casa.dy, t, 0) * (1 - 0.06 * estado.troca);
      casa.suporte.scale.setScalar(escala);
      // no processo a maquete balança devagar, para o desenho mostrar os lados
      const balanco = quadro.processo ? Math.sin(t * 0.32) * 0.32 : 0;
      casa.giro.rotation.set(estado.pitchMouse + Math.sin(t * 0.41) * 0.008, estado.yawMouse + estado.arrasto + balanco, Math.sin(t * 0.33) * 0.005);
    }
    serv.suporte.visible = !!quadro.serv;
    let escalaServ = 0;
    if (serv.suporte.visible) {
      escalaServ = posicionar(serv, quadro.serv.pose, quadro.serv.dy, t, 1.3) * (1 - 0.06 * estado.trocaServ);
      serv.suporte.scale.setScalar(escalaServ);
      serv.giro.rotation.set(estado.pitchMouse * 0.8, estado.yawMouse * 1.2 + Math.sin(t * 0.26) * 0.3 + estado.trocaServ * 0.5, 0);
      // a sombra acompanha o tamanho do objeto
      const s = sol.shadow.camera, e = 0.75 * escalaServ;
      s.left = -e; s.right = e; s.top = e; s.bottom = -e; s.near = 0.01; s.far = 4 * escalaServ;
      s.updateProjectionMatrix();
      sol.shadow.normalBias = 0.004 * escalaServ;
    }
    const ref = casa.suporte.visible ? escala : escalaServ || 1;
    const poseRef = casa.suporte.visible ? quadro.casa.pose : quadro.serv?.pose || posePalco(ap);

    // foco no meio do objeto; o borrão cresce com a distância e acompanha o tamanho na tela
    comp.uniforms.uFoco.value = DIST - 0.05 * ref;
    comp.uniforms.uFaixa.value = (celular ? 0.1 : 0.08) * ref;
    const pxPorUnidade = (celular ? 20 : 32) * dpr * (L / 1440) * poseRef.w * (quadro.processo ? 0.6 : 1);
    comp.uniforms.uForca.value = pxPorUnidade / ref;
    comp.uniforms.uMaxR.value = (celular ? 12 : 20) * dpr;
    comp.uniforms.uExtra.value = (estado.extra + estado.troca * 16 + estado.trocaServ * 14) * dpr;
    comp.uniforms.uOpac.value = estado.opac;

    // retângulo dos objetos na tela
    cena.updateMatrixWorld(true);
    let r = null;
    for (const o of [casa, serv]) {
      if (!o.suporte.visible) continue;
      const q = retangulo(o);
      if (o === casa) quadro.retCasa = q;
      r = r ? [Math.min(r[0], q[0]), Math.min(r[1], q[1]), Math.max(r[2], q[2]), Math.max(r[3], q[3])] : q;
    }
    if (r) {
      const mx = (comp.uniforms.uMaxR.value + 4) / (L * dpr), my = (comp.uniforms.uMaxR.value + 4) / (A * dpr);
      comp.uniforms.uRet.value.set(r[0] - mx, r[1] - my, r[2] + mx, r[3] + my);
    }

    // desenhos: no processo, as etapas; na abertura, a casa nasce como croqui e a obra sobe por cima dele. A linha sobe
    // pela altura da maquete na tela.
    const naAbertura = estado.abreAtivo && !quadro.processo;
    const de = naAbertura ? estado.abDe : estado.de, para = naAbertura ? estado.abPara : estado.para;
    const linha = naAbertura ? estado.abLinha : estado.linha;
    quadro.desenho = (quadro.processo || naAbertura) && !(de === 3 && para === 3);
    const du = desenho.uniforms;
    du.uDe.value = de; du.uPara.value = para;
    du.uLinhaAtiva.value = linha < 1 ? 1 : 0;
    if (quadro.retCasa) du.uLinhaY.value = lerp(quadro.retCasa[1] - 0.01, quadro.retCasa[3] + 0.01, linha);
  }

  function desenhar(agora = performance.now()) {
    atualizar(agora);
    const algo = (casa.suporte.visible || serv.suporte.visible) && estado.opac > 0.001;
    renderer.setRenderTarget(alvo);
    renderer.clear();
    if (algo) renderer.render(cena, cam);
    // no processo e na abertura, fora da obra pronta, os desenhos saem das normais e da profundidade
    const comDesenho = algo && quadro.desenho;
    if (comDesenho) {
      const c = casas.get(slugAtual);
      const servVisivel = serv.suporte.visible;
      serv.suporte.visible = false;
      c?.malhas.forEach(({ o, norm }) => { o.material = norm; });
      renderer.setRenderTarget(alvoNorm);
      renderer.clear();
      renderer.render(cena, cam);
      c?.malhas.forEach(({ o, base }) => { o.material = base; });
      serv.suporte.visible = servVisivel;
      renderer.setRenderTarget(alvoDesenho);
      renderer.clear();
      renderer.render(cenaDesenho, orto);
    }
    comp.uniforms.tCor.value = comDesenho ? alvoDesenho.texture : alvo.texture;
    renderer.setRenderTarget(null);
    renderer.clear();
    renderer.render(cenaArco, orto);
    if (algo) renderer.render(cenaComp, orto);
  }

  function medir() {
    const l = innerWidth, a = alturaA(), v = alturaV(), d = Math.min(devicePixelRatio || 1, dprMax);
    // a barra do navegador sumiu ou voltou: o canvas (lvh) não mudou, então nada se refaz no meio da rolagem
    if (alvo && l === L && a === A && v === V && d === dpr) return;
    L = l; A = a; V = v; dpr = d;
    renderer.setPixelRatio(dpr);
    renderer.setSize(L, A, false);
    cam.aspect = L / A;
    cam.updateProjectionMatrix();
    telaU.set(L, A);
    arco.uniforms.uDpr.value = dpr;
    comp.uniforms.uDpr.value = dpr;
    desenho.uniforms.uPx.value = dpr;
    criarAlvos();
  }
  medir();

  function cor(hexCor, hexFunda) {
    arco.uniforms.uCor.value.copy(hex(hexCor));
    arco.uniforms.uCorFunda.value.copy(hex(hexFunda));
  }

  // compila tudo o que aparece mais tarde (maquetes brancas, sombra, desenhos) sem tranco no meio da rolagem
  async function aquecer() {
    const antes = serv.suporte.visible;
    serv.suporte.visible = true;
    for (const b of brancas) serv.giro.add(b.pivo);
    await renderer.compileAsync(cena, cam);
    for (const b of brancas) serv.giro.remove(b.pivo);
    serv.giro.add(brancas[Math.max(0, serv.atual)].pivo);
    serv.suporte.visible = antes;
    // o passe de normais de cada casa, numa cópia (a casa de verdade segue na tela enquanto compila)
    const avulsa = new THREE.Scene();
    for (const c of casas.values()) {
      const copia = c.pivo.clone(true);
      let k = 0;
      copia.traverse((o) => { if (o.isMesh) o.material = c.malhas[k++].norm; });
      avulsa.add(copia);
    }
    await renderer.compileAsync(avulsa, cam);
    await renderer.compileAsync(cenaArco, orto);
    await renderer.compileAsync(cenaComp, orto);
    await renderer.compileAsync(cenaDesenho, orto);
  }

  // os passes que a abertura usa (arco, desenho, composição), compilados enquanto o arco do HTML ainda se desenha
  async function aquecerAbertura() {
    await renderer.compileAsync(cenaArco, orto);
    await renderer.compileAsync(cenaDesenho, orto);
    await renderer.compileAsync(cenaComp, orto);
  }

  return {
    estado, mouse, adicionar, usar, trocarProjeto, mostrarServico, desenhoProcesso, desenhar, medir, cor, aquecer, aquecerAbertura,
    get pronto() { return !!casa.modelo; },
    tem: (slug) => casas.has(slug),
  };
}
