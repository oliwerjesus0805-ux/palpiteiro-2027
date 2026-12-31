// As maquetes brancas dos serviços, feitas em código, na ordem dos itens de servicos.html: a casa pronta (projeto
// arquitetônico), o esqueleto dela com as instalações (projetos complementares), a planta levantada sem teto
// (regularização) e o terreno em curvas de nível com a casa em cima (alvará e Habite-se). Volumes lisos de papel-cartão, com luz de dia e sombra de verdade.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const lambert = (c) => new THREE.MeshLambertMaterial({ color: c });

export function criarBrancas() {
  const mat = {
    branco: lambert('#f3efe7'),
    base: lambert('#e7e0d3'),
    vidro: lambert('#9eabb3'),
    piso: lambert('#dcc7a8'),
    arvore: lambert('#c7d2b8'),
    tronco: lambert('#d9d2c4'),
    agua: lambert('#9fc1d2'),
    tecido: lambert('#c98f72'),
    cama: lambert('#e9e4da'),
  };
  return [arquitetura(mat), estrutura(mat), planta(mat), terreno(mat)];
}

// caixa de cantos levemente arredondados (pega a luz como papel-cartão cortado), apoiada pela base em y
function caixa(g, mat, w, h, d, x, y, z, r = 0.003) {
  const raio = Math.min(r, w / 2.2, h / 2.2, d / 2.2);
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, raio), mat);
  m.position.set(x, y + h / 2, z);
  g.add(m);
  return m;
}
function cilindro(g, mat, r, h, x, y, z, lados = 20) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, lados), mat);
  m.position.set(x, y + h / 2, z);
  g.add(m);
  return m;
}
function arvore(g, mat, x, y, z, r, h) {
  cilindro(g, mat.tronco, r * 0.12, h, x, y, z, 8);
  const copa = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 3), mat.arvore);
  copa.position.set(x, y + h + r * 0.75, z);
  copa.scale.y = 0.92;
  g.add(copa);
}
function sombras(g) {
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

// casa de dois volumes: térreo comprido com faixa de vidro, caixa de cima em balanço sobre pilares finos
function arquitetura(mat) {
  const g = new THREE.Group();
  cilindro(g, mat.base, 0.5, 0.035, 0, 0, 0, 64);
  const y0 = 0.035;
  // platô do jardim e piscina
  caixa(g, mat.branco, 0.62, 0.012, 0.18, 0.02, y0, 0.24, 0.002);
  caixa(g, mat.agua, 0.22, 0.004, 0.07, 0.14, y0 + 0.012, 0.26, 0.001);
  // térreo: fundo, laterais, laje, vidro recuado
  caixa(g, mat.branco, 0.58, 0.15, 0.03, -0.05, y0, -0.12);
  caixa(g, mat.branco, 0.03, 0.15, 0.27, -0.325, y0, 0.0);
  caixa(g, mat.branco, 0.03, 0.15, 0.27, 0.225, y0, 0.0);
  caixa(g, mat.vidro, 0.52, 0.13, 0.006, -0.05, y0, 0.11, 0.001);
  caixa(g, mat.branco, 0.62, 0.018, 0.31, -0.05, y0 + 0.15, 0.0);
  // caixa de cima, em balanço para a direita
  const y1 = y0 + 0.168;
  caixa(g, mat.branco, 0.5, 0.13, 0.24, 0.11, y1, -0.03);
  caixa(g, mat.vidro, 0.36, 0.07, 0.006, 0.13, y1 + 0.035, 0.093, 0.001);
  caixa(g, mat.branco, 0.54, 0.014, 0.28, 0.11, y1 + 0.13, -0.03);
  // pilares sob o balanço
  cilindro(g, mat.branco, 0.007, y1 - y0, 0.33, y0, 0.07, 10);
  cilindro(g, mat.branco, 0.007, y1 - y0, 0.33, y0, -0.12, 10);
  // muro do terraço sobre o térreo, à esquerda
  caixa(g, mat.branco, 0.2, 0.035, 0.012, -0.24, y0 + 0.168, 0.14);
  // escada
  for (let i = 0; i < 5; i++) caixa(g, mat.branco, 0.08, 0.012 * (i + 1), 0.022, -0.43 + 0.0, y0, 0.07 - i * 0.022, 0.001);
  // árvores
  arvore(g, mat, -0.3, y0, -0.3, 0.07, 0.1);
  arvore(g, mat, 0.34, y0, -0.28, 0.055, 0.08);
  arvore(g, mat, -0.38, y0, 0.24, 0.045, 0.06);
  return sombras(g);
}

// o esqueleto de concreto de uma casa de dois pavimentos: sapatas, pilares, vigas, lajes e escada, com a água (azul) e a
// elétrica (terracota) subindo por dentro
function estrutura(mat) {
  const g = new THREE.Group();
  cilindro(g, mat.base, 0.5, 0.035, 0, 0, 0, 64);
  const y0 = 0.035, PE = 0.15, V = 0.02, P = 0.02;
  const xs = [-0.3, -0.1, 0.1, 0.3], zs = [-0.17, 0.02, 0.21];
  const larg = 0.6 + P, fund = 0.38 + P, cz = 0.02;
  // sapatas e pilares do térreo; o andar de cima ocupa os três vãos da direita
  for (const x of xs) for (const z of zs) {
    caixa(g, mat.branco, 0.055, 0.014, 0.055, x, y0, z, 0.002);
    caixa(g, mat.branco, P, PE, P, x, y0, z, 0.001);
    if (x > -0.2) caixa(g, mat.branco, P, PE, P, x, y0 + PE + V + 0.012, z, 0.001);
  }
  // vigas e laje: a primeira inteira, a de cima só com as vigas e metade da laje (a obra em andamento)
  const pavimento = (y, x0, x1, laje) => {
    const w = x1 - x0 + P, cx = (x0 + x1) / 2;
    for (const z of zs) caixa(g, mat.branco, w, V, P, cx, y, z, 0.001);
    for (const x of xs) if (x >= x0 - 0.01 && x <= x1 + 0.01) caixa(g, mat.branco, P, V, fund, x, y, cz, 0.001);
    if (laje) caixa(g, mat.base, laje.w, 0.012, fund, laje.x, y + V, cz, 0.001);
  };
  pavimento(y0 + PE, -0.3, 0.3, { w: larg, x: 0 });
  const y2 = y0 + 2 * PE + V + 0.012;
  pavimento(y2, -0.1, 0.3, { w: 0.2 + P, x: 0.2 });
  // vigotas do vão ainda sem laje
  for (let i = 1; i < 6; i++) caixa(g, mat.tronco, 0.19, 0.008, 0.008, 0, y2 + V - 0.008, -0.17 + i * 0.0633, 0.001);
  // escada
  for (let i = 0; i < 8; i++) caixa(g, mat.branco, 0.024, 0.0205 * (i + 1), 0.07, -0.29 + i * 0.022, y0, 0.115, 0.001);
  // instalações: prumadas e ramais
  cilindro(g, mat.agua, 0.007, y2 - y0 + 0.06, 0.2, y0, -0.12, 10);
  caixa(g, mat.agua, 0.17, 0.01, 0.01, 0.115, y0 + PE - 0.03, -0.12, 0.002);
  caixa(g, mat.agua, 0.01, 0.01, 0.2, 0.2, y0 + PE - 0.03, -0.025, 0.002);
  cilindro(g, mat.tecido, 0.006, y2 - y0, -0.03, y0, -0.12, 10);
  caixa(g, mat.tecido, 0.008, 0.008, 0.26, -0.03, y0 + PE - 0.012, 0.005, 0.002);
  arvore(g, mat, -0.36, y0, -0.24, 0.06, 0.09);
  arvore(g, mat, 0.41, y0, 0.12, 0.042, 0.06);
  return sombras(g);
}

// planta sem teto: estar, jantar e cozinha à esquerda, quarto à direita
function planta(mat) {
  const g = new THREE.Group();
  caixa(g, mat.base, 1.0, 0.03, 0.68, 0, 0, 0, 0.006);
  const y0 = 0.03;
  caixa(g, mat.piso, 0.94, 0.005, 0.62, 0, y0, 0, 0.001);
  const y = y0 + 0.005;
  const H = 0.12, E = 0.012;
  // paredes de fora: fundo e laterais altas, frente baixa (o corte da maquete)
  caixa(g, mat.branco, 0.94, H, E, 0, y, -0.304);
  caixa(g, mat.branco, E, H, 0.62, -0.464, y, 0);
  caixa(g, mat.branco, E, H, 0.62, 0.464, y, 0);
  caixa(g, mat.branco, 0.36, 0.035, E, -0.29, y, 0.304);
  caixa(g, mat.branco, 0.3, 0.035, E, 0.31, y, 0.304);
  // divisória do quarto, com porta
  caixa(g, mat.branco, E, H, 0.4, 0.13, y, -0.1);
  caixa(g, mat.branco, E, H, 0.08, 0.13, y, 0.264);
  // estar: tapete, sofá, poltrona, mesa de centro, rack
  caixa(g, mat.tecido, 0.26, 0.003, 0.17, -0.2, y, 0.12, 0.001);
  caixa(g, mat.branco, 0.22, 0.032, 0.075, -0.2, y, 0.235);
  caixa(g, mat.branco, 0.22, 0.05, 0.02, -0.2, y, 0.268);
  caixa(g, mat.branco, 0.02, 0.042, 0.075, -0.32, y, 0.235);
  caixa(g, mat.branco, 0.02, 0.042, 0.075, -0.08, y, 0.235);
  caixa(g, mat.branco, 0.1, 0.022, 0.06, -0.2, y, 0.12);
  caixa(g, mat.branco, 0.07, 0.03, 0.07, -0.385, y, 0.09);
  caixa(g, mat.branco, 0.07, 0.05, 0.018, -0.385, y, 0.055);
  caixa(g, mat.branco, 0.2, 0.03, 0.035, -0.2, y, -0.03);
  // jantar: mesa e quatro cadeiras
  caixa(g, mat.branco, 0.15, 0.006, 0.08, -0.17, y + 0.04, -0.17, 0.001);
  for (const [dx, dz] of [[-0.055, -0.028], [0.055, -0.028], [-0.055, 0.028], [0.055, 0.028]]) {
    cilindro(g, mat.branco, 0.003, 0.04, -0.17 + dx * 1.05, y, -0.17 + dz * 1.2, 6);
  }
  for (const dx of [-0.045, 0.045]) {
    caixa(g, mat.branco, 0.032, 0.024, 0.03, -0.17 + dx, y, -0.105);
    caixa(g, mat.branco, 0.032, 0.024, 0.03, -0.17 + dx, y, -0.235);
  }
  // cozinha: bancada no fundo e ilha
  caixa(g, mat.branco, 0.24, 0.05, 0.045, -0.33, y, -0.272);
  caixa(g, mat.branco, 0.045, 0.05, 0.14, -0.43, y, -0.19);
  // quarto: cama de casal, cabeceira, travesseiros, criados, armário
  caixa(g, mat.cama, 0.15, 0.03, 0.19, 0.3, y, -0.06);
  caixa(g, mat.branco, 0.17, 0.06, 0.014, 0.3, y, -0.162);
  caixa(g, mat.branco, 0.05, 0.012, 0.03, 0.265, y + 0.03, -0.13);
  caixa(g, mat.branco, 0.05, 0.012, 0.03, 0.335, y + 0.03, -0.13);
  caixa(g, mat.tecido, 0.15, 0.004, 0.06, 0.3, y + 0.03, 0.0, 0.001);
  caixa(g, mat.branco, 0.03, 0.028, 0.03, 0.19, y, -0.15);
  caixa(g, mat.branco, 0.03, 0.028, 0.03, 0.41, y, -0.15);
  caixa(g, mat.branco, 0.035, 0.1, 0.2, 0.43, y, 0.12);
  // vasos
  cilindro(g, mat.branco, 0.016, 0.025, -0.43, y, 0.27, 14);
  arvore(g, mat, -0.43, y + 0.025, 0.27, 0.03, 0.02);
  cilindro(g, mat.branco, 0.012, 0.02, 0.19, y, 0.27, 14);
  arvore(g, mat, 0.19, y + 0.02, 0.27, 0.022, 0.015);
  return sombras(g);
}

// maquete de terreno: curvas de nível empilhadas, a casa num platô, piscina e árvores
function terreno(mat) {
  const g = new THREE.Group();
  const camadas = 7, esp = 0.024;
  const centros = [];
  for (let k = 0; k < camadas; k++) {
    const t = k / (camadas - 1);
    const r = 0.5 * (1 - t * 0.78);
    const cx = -0.12 * t, cz = -0.1 * t;
    centros.push({ r, cx, cz, f: 0.8 + k * 1.7 });
    const forma = new THREE.Shape();
    const pts = 72;
    for (let i = 0; i <= pts; i++) {
      const a = (i / pts) * Math.PI * 2;
      const rr = raioBolha(r, a, k === 0 ? 0 : 0.8 + k * 1.7, k === 0 ? 0 : 1);
      const px = cx + Math.cos(a) * rr, pz = cz + Math.sin(a) * rr;
      if (i === 0) forma.moveTo(px, -pz); else forma.lineTo(px, -pz);
    }
    const geo = new THREE.ExtrudeGeometry(forma, { depth: esp, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1, curveSegments: 4 });
    geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, k === 0 ? mat.base : mat.branco);
    m.position.y = k * esp;
    g.add(m);
  }
  // a casa no platô de cima e a piscina no de baixo
  const topo = centros[camadas - 1];
  const yTopo = camadas * esp + 0.002;
  caixa(g, mat.branco, 0.13, 0.05, 0.075, topo.cx, yTopo, topo.cz);
  caixa(g, mat.branco, 0.16, 0.008, 0.095, topo.cx, yTopo + 0.05, topo.cz, 0.001);
  caixa(g, mat.vidro, 0.09, 0.03, 0.004, topo.cx, yTopo + 0.01, topo.cz + 0.039, 0.001);
  const c3 = centros[3];
  caixa(g, mat.agua, 0.12, 0.003, 0.045, c3.cx + 0.13, 4 * esp + 0.002, c3.cz + 0.2, 0.001);
  // árvores no anel exposto de cada camada (sorteio fixo)
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 26; i++) {
    const k = Math.min(camadas - 2, Math.floor(rnd() * (camadas - 1)));
    const a = rnd() * Math.PI * 2;
    const c = centros[k], n = centros[k + 1];
    const rIn = raioBolha(n.r, a, n.f, 1) + 0.035, rOut = raioBolha(c.r, a, k === 0 ? 0 : c.f, k === 0 ? 0 : 1) - 0.03;
    if (rOut <= rIn) continue;
    // ponto no anel entre a camada k e a de cima, a partir do centro da de cima
    const rr = rIn + rnd() * (rOut - rIn) * 0.8;
    const x = n.cx + Math.cos(a) * rr, z = n.cz + Math.sin(a) * rr;
    if (Math.hypot(x - c3.cx - 0.13, z - c3.cz - 0.2) < 0.08) continue;
    const r = 0.028 + rnd() * 0.026;
    arvore(g, mat, x, (k + 1) * esp, z, r, r * 1.3);
  }
  return sombras(g);
}
function raioBolha(r, a, f, amp) {
  return r * (1 + amp * (0.07 * Math.sin(3 * a + f) + 0.04 * Math.sin(5 * a + f * 2.1) + 0.025 * Math.sin(8 * a + f * 0.7)));
}
