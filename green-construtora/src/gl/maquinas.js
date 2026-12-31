// As maquetes próprias da Green, feitas em código: o corte do terreno com a ligação de esgoto (casa → caixa de inspeção
// → rede da rua), a mini escavadeira abrindo a vala e a mini pá carregadeira. São ilustrativas: volumes simples, sem
// marca de fabricante. As duas primeiras aparecem nos serviços; as três viram as imagens da seção "Quem é a Green"
// (ferramentas/imagens.html).
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { caixa, cilindro, arvore, sombras } from './pecas.js';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);

// tubo reto entre dois pontos
function tubo(g, mat, a, b, r, lados = 18) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), lados), mat);
  m.position.copy(a).lerp(b, 0.5);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
  g.add(m);
  return m;
}
function bola(g, mat, p, r) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mat);
  m.position.copy(p);
  g.add(m);
  return m;
}
// perfil desenhado de lado (x, y) com espessura em z, centrado em z
function perfil(g, mat, pontos, esp, z, bisel = 0.003) {
  const forma = pontos instanceof THREE.Shape ? pontos : new THREE.Shape(pontos.map(([x, y]) => new THREE.Vector2(x, y)));
  const geo = new THREE.ExtrudeGeometry(forma, { depth: esp - bisel * 2, bevelEnabled: true, bevelThickness: bisel, bevelSize: bisel, bevelSegments: 2, curveSegments: 16 });
  geo.translate(0, 0, -(esp - bisel * 2) / 2);
  const m = new THREE.Mesh(geo, mat);
  m.position.z = z;
  g.add(m);
  return m;
}
// braço de seção reta entre dois pontos vistos de lado, mais largo na raiz que na ponta
function braco(g, mat, [x0, y0], [x1, y1], l0, l1, esp, z = 0) {
  const c = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / c, ny = (x1 - x0) / c;
  return perfil(g, mat, [
    [x0 + (nx * l0) / 2, y0 + (ny * l0) / 2], [x0 - (nx * l0) / 2, y0 - (ny * l0) / 2],
    [x1 - (nx * l1) / 2, y1 - (ny * l1) / 2], [x1 + (nx * l1) / 2, y1 + (ny * l1) / 2],
  ], esp, z);
}
// esteira: uma pista (retângulo com duas meias-voltas) com as rodas aparentes nas duas faces
function esteira(g, mat, cx, y, comp, alt, larg, z) {
  const r = alt / 2, a = comp / 2 - r;
  const s = new THREE.Shape();
  s.moveTo(-a, -r);
  s.lineTo(a, -r);
  s.absarc(a, 0, r, -Math.PI / 2, Math.PI / 2, false);
  s.lineTo(-a, r);
  s.absarc(-a, 0, r, Math.PI / 2, Math.PI * 1.5, false);
  const m = perfil(g, mat.escuro, s, larg, z, 0.002);
  m.position.x = cx;
  m.position.y = y + r;
  // garras da borracha, em cima e embaixo
  const n = Math.round(comp / 0.022);
  for (let i = 0; i <= n; i++) {
    const x = cx - a + (2 * a * i) / n;
    for (const yy of [y - 0.003, y + alt - 0.002]) caixa(g, mat.escuro, 0.009, 0.005, larg * 0.96, x, yy, z, 0.001);
  }
  const roda = (x, yy, rr) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, larg + 0.006, 20), mat.metal);
    c.rotation.x = Math.PI / 2;
    c.position.set(cx + x, yy, z);
    g.add(c);
  };
  roda(-a, y + r, r * 0.62);
  roda(a, y + r, r * 0.62);
  for (const k of [-0.5, 0, 0.5]) roda(a * k, y + r * 0.62, r * 0.34);
}
// monte de terra: uma esfera irregular de base achatada (vértices soldados, para a luz correr lisa)
function monte(g, mat, x, y, z, r, h, semente) {
  const bruta = new THREE.IcosahedronGeometry(1, 8);
  bruta.deleteAttribute('uv');
  bruta.deleteAttribute('normal');
  const geo = mergeVertices(bruta);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i), b = p.getY(i), c = p.getZ(i);
    const k = 1 + 0.09 * Math.sin(a * 5 + semente) + 0.07 * Math.sin(c * 6 + semente * 2) + 0.05 * Math.sin(b * 9 + a * 4);
    p.setXYZ(i, a * k, Math.max(0, b) * k, c * k);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.scale.set(r, h, r * 0.85);
  g.add(m);
}

// ---------- a ligação de esgoto, com o terreno cortado de frente ----------
export function corteEsgoto(mat) {
  const g = new THREE.Group();
  const L = 1.0, P = 0.46, frente = P / 2;
  // o terreno em camadas; a face da frente é o corte
  let y = 0;
  for (const [m, h] of [[mat.solo3, 0.07], [mat.solo2, 0.08], [mat.solo1, 0.07]]) { caixa(g, m, L, h, P, 0, y, 0, 0.002); y += h; }
  const chao = y;
  caixa(g, mat.grama, 0.66, 0.012, P, -0.17, chao, 0, 0.002);
  // calçada, meio-fio e rua
  caixa(g, mat.branco, 0.09, 0.014, P, 0.205, chao, 0, 0.002);
  caixa(g, mat.rua, 0.25, 0.006, P, 0.375, chao, 0, 0.002);
  for (const z of [-0.15, 0, 0.15]) caixa(g, mat.branco, 0.012, 0.002, 0.07, 0.385, chao + 0.006, z, 0.0005);

  // a casa: corpo, telhado de duas águas, porta, janelas e a varanda
  const y1 = chao + 0.012, cx = -0.25, cz = -0.04;
  caixa(g, mat.branco, 0.36, 0.15, 0.24, cx, y1, cz);
  const telha = new THREE.Shape();
  telha.moveTo(-0.15, 0); telha.lineTo(0.15, 0); telha.lineTo(0, 0.095); telha.closePath();
  const geo = new THREE.ExtrudeGeometry(telha, { depth: 0.4, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1 });
  geo.translate(0, 0, -0.2);
  geo.rotateY(Math.PI / 2);
  const telhado = new THREE.Mesh(geo, mat.telhado);
  telhado.position.set(cx, y1 + 0.15, cz);
  g.add(telhado);
  const fz = cz + 0.12;
  caixa(g, mat.verde, 0.05, 0.105, 0.006, cx + 0.03, y1, fz, 0.001);
  for (const x of [-0.11, 0.115]) {
    caixa(g, mat.vidro, 0.075, 0.055, 0.006, cx + x, y1 + 0.055, fz, 0.001);
    caixa(g, mat.branco, 0.09, 0.006, 0.014, cx + x, y1 + 0.048, fz, 0.001);
  }
  caixa(g, mat.branco, 0.1, 0.006, 0.06, cx + 0.03, y1, fz + 0.03, 0.001);

  // a tubulação, meio para fora do corte: duas descidas da casa, o ramal com caimento, a caixa e a rede da rua
  const z = frente, r = 0.015;
  const cai = (x) => 0.135 - (x + 0.36) * 0.075; // o caimento até a rede
  for (const x of [-0.36, -0.14]) {
    tubo(g, mat.verde, V(x, chao + 0.012, z), V(x, cai(x), z), r);
    bola(g, mat.verde, V(x, cai(x), z), r * 1.35);
    cilindro(g, mat.verde, r * 1.3, 0.014, x, chao + 0.006, z);
  }
  tubo(g, mat.verde, V(-0.36, cai(-0.36), z), V(0.06, cai(0.06), z), r);
  tubo(g, mat.verde, V(0.06, cai(0.06), z), V(0.375, cai(0.375), z), r);
  // caixa de inspeção na divisa, com a tampa no nível do chão
  caixa(g, mat.branco, 0.085, chao - 0.075, 0.05, 0.06, 0.08, z, 0.003);
  caixa(g, mat.vidro, 0.055, chao - 0.115, 0.052, 0.06, 0.1, z, 0.002);
  caixa(g, mat.verde, 0.1, 0.012, 0.062, 0.06, chao + 0.008, z, 0.002);
  // a rede pública, passando por baixo da rua
  const rede = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.043, 0.03, 32), mat.metal);
  rede.rotation.x = Math.PI / 2;
  rede.position.set(0.375, cai(0.375), z);
  g.add(rede);
  const boca = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.029, 0.034, 32), mat.escuro);
  boca.rotation.x = Math.PI / 2;
  boca.position.copy(rede.position);
  g.add(boca);
  // árvores do quintal
  arvore(g, mat, -0.45, y1, -0.13, 0.042, 0.07);
  arvore(g, mat, 0.06, y1, -0.13, 0.05, 0.08);
  arvore(g, mat, 0.01, y1, -0.02, 0.026, 0.03);
  return sombras(g);
}

// ---------- mini escavadeira abrindo a vala ----------
export function escavadeira(mat) {
  const g = new THREE.Group();
  cilindro(g, mat.solo3, 0.5, 0.035, 0, 0, 0, 72);
  // a camada de cima tem a vala aberta de verdade
  const chao = new THREE.Shape();
  chao.absarc(0, 0, 0.49, 0, Math.PI * 2, false);
  const vala = new THREE.Path();
  vala.moveTo(0.16, -0.07); vala.lineTo(0.42, -0.07); vala.lineTo(0.42, 0.07); vala.lineTo(0.16, 0.07); vala.closePath();
  chao.holes.push(vala);
  const geo = new THREE.ExtrudeGeometry(chao, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1, curveSegments: 72 });
  geo.rotateX(-Math.PI / 2);
  const camada = new THREE.Mesh(geo, mat.solo1);
  camada.position.y = 0.035;
  g.add(camada);
  const y = 0.097;
  tubo(g, mat.verde, V(0.17, 0.052, 0.035), V(0.41, 0.052, 0.035), 0.013);
  monte(g, mat.solo2, 0.2, y - 0.004, -0.27, 0.14, 0.1, 1.3);
  monte(g, mat.solo2, 0.33, y - 0.004, -0.2, 0.08, 0.055, 4.1);
  // os tubos que vão para a vala
  for (const [z, yy] of [[0.3, 0.014], [0.327, 0.014], [0.3135, 0.037]]) tubo(g, mat.verde, V(-0.06, y + yy, z), V(0.24, y + yy, z), 0.013);

  // a máquina, de lado: a frente é o +x
  for (const z of [-0.09, 0.09]) esteira(g, mat, -0.15, y + 0.003, 0.33, 0.08, 0.055, z);
  caixa(g, mat.escuro, 0.16, 0.035, 0.13, -0.15, y + 0.03, 0);
  // lâmina
  for (const z of [-0.04, 0.04]) braco(g, mat.escuro, [-0.08, y + 0.045], [0.05, y + 0.03], 0.018, 0.014, 0.012, z);
  perfil(g, mat.corpo, [[0.045, y + 0.004], [0.062, y + 0.004], [0.056, y + 0.03], [0.064, y + 0.066], [0.05, y + 0.066], [0.043, y + 0.03]], 0.24, 0, 0.002);
  cilindro(g, mat.metal, 0.055, 0.02, -0.15, y + 0.075, 0, 32);
  // plataforma, motor, banco, console e capota
  caixa(g, mat.corpo, 0.29, 0.026, 0.17, -0.155, y + 0.094, 0, 0.008);
  caixa(g, mat.corpo, 0.12, 0.09, 0.168, -0.238, y + 0.116, 0, 0.022);
  for (let i = 0; i < 4; i++) caixa(g, mat.escuro, 0.05, 0.005, 0.17, -0.24, y + 0.14 + i * 0.012, 0, 0.001);
  caixa(g, mat.escuro, 0.06, 0.02, 0.075, -0.145, y + 0.15, 0, 0.007);
  caixa(g, mat.corpo, 0.05, 0.034, 0.07, -0.145, y + 0.118, 0, 0.005);
  caixa(g, mat.escuro, 0.018, 0.075, 0.07, -0.178, y + 0.165, 0, 0.007);
  caixa(g, mat.corpo, 0.03, 0.055, 0.06, -0.055, y + 0.118, 0, 0.006);
  for (const z of [-0.02, 0.02]) {
    tubo(g, mat.escuro, V(-0.055, y + 0.17, z), V(-0.066, y + 0.212, z * 1.3), 0.0028, 8);
    bola(g, mat.escuro, V(-0.066, y + 0.214, z * 1.3), 0.0065);
  }
  for (const z of [-0.07, 0.07]) {
    tubo(g, mat.escuro, V(-0.215, y + 0.2, z), V(-0.2, y + 0.36, z), 0.006, 10);
    tubo(g, mat.escuro, V(-0.2, y + 0.36, z), V(-0.06, y + 0.365, z), 0.005, 10);
  }
  caixa(g, mat.corpo, 0.22, 0.012, 0.18, -0.135, y + 0.365, 0, 0.005);
  // lança em dois lances, braço, caçamba e os cilindros
  const p0 = [0.0, y + 0.125], p1 = [0.095, y + 0.315], p2 = [0.255, y + 0.345], p3 = [0.325, y + 0.115];
  caixa(g, mat.corpo, 0.05, 0.06, 0.05, -0.008, y + 0.09, 0, 0.006);
  braco(g, mat.corpo, p0, p1, 0.04, 0.05, 0.036);
  braco(g, mat.corpo, p1, p2, 0.05, 0.034, 0.036);
  braco(g, mat.corpo, [p2[0] - 0.014, p2[1] + 0.045], p3, 0.042, 0.026, 0.03);
  const pino = ([x, yy], r = 0.011, l = 0.05) => { const c = tubo(g, mat.metal, V(x, yy, -l / 2), V(x, yy, l / 2), r, 16); return c; };
  [p0, p1, p2, p3].forEach((p) => pino(p));
  const cilindroHidraulico = (a, b) => {
    const A = V(...a), B = V(...b), M = A.clone().lerp(B, 0.58);
    tubo(g, mat.escuro, A, M, 0.011, 14);
    tubo(g, mat.metal, M, B, 0.0058, 12);
  };
  cilindroHidraulico([0.03, y + 0.105], [0.118, y + 0.285]);
  cilindroHidraulico([0.09, y + 0.352], [0.236, y + 0.392]);
  cilindroHidraulico([0.268, y + 0.375], [0.345, y + 0.165]);
  const [bx, by] = p3;
  perfil(g, mat.escuro, [
    [bx - 0.018, by + 0.014], [bx + 0.03, by + 0.012], [bx + 0.052, by - 0.03], [bx + 0.043, by - 0.082],
    [bx - 0.002, by - 0.112], [bx - 0.052, by - 0.1], [bx - 0.04, by - 0.088], [bx - 0.02, by - 0.045],
  ], 0.095, 0, 0.003);
  for (const z of [-0.036, -0.012, 0.012, 0.036]) braco(g, mat.metal, [bx - 0.044, by - 0.098], [bx - 0.07, by - 0.09], 0.01, 0.004, 0.01, z);
  return sombras(g);
}

// ---------- mini pá carregadeira ----------
export function carregadeira(mat) {
  const g = new THREE.Group();
  cilindro(g, mat.solo3, 0.5, 0.035, 0, 0, 0, 72);
  cilindro(g, mat.solo1, 0.492, 0.045, 0, 0.035, 0, 72);
  const y = 0.08;
  for (const z of [-0.115, 0.115]) esteira(g, mat, -0.08, y + 0.003, 0.34, 0.1, 0.06, z);
  caixa(g, mat.corpo, 0.3, 0.075, 0.17, -0.085, y + 0.05, 0, 0.01);
  caixa(g, mat.corpo, 0.17, 0.13, 0.16, -0.12, y + 0.12, 0, 0.022);
  caixa(g, mat.verde, 0.1, 0.02, 0.163, -0.12, y + 0.165, 0, 0.004);
  for (let i = 0; i < 4; i++) caixa(g, mat.escuro, 0.008, 0.07, 0.12 - i * 0.002, -0.2 - i * 0.004, y + 0.135, 0, 0.002);
  // painel de comando e plataforma do operador, atrás
  caixa(g, mat.corpo, 0.05, 0.05, 0.14, -0.185, y + 0.24, 0, 0.01);
  for (const z of [-0.04, 0.04]) { tubo(g, mat.escuro, V(-0.2, y + 0.285, z), V(-0.215, y + 0.325, z), 0.004, 8); bola(g, mat.escuro, V(-0.215, y + 0.328, z), 0.009); }
  caixa(g, mat.escuro, 0.1, 0.012, 0.17, -0.29, y + 0.05, 0, 0.004);
  // braços dos dois lados, travessa e cilindros
  for (const z of [-0.105, 0.105]) {
    braco(g, mat.corpo, [-0.21, y + 0.2], [0.05, y + 0.225], 0.034, 0.036, 0.022, z);
    braco(g, mat.corpo, [0.045, y + 0.232], [0.185, y + 0.085], 0.036, 0.028, 0.022, z);
    const a = V(-0.14, y + 0.12, z * 1.16), b = V(0.03, y + 0.205, z * 1.16), m = a.clone().lerp(b, 0.55);
    tubo(g, mat.escuro, a, m, 0.011, 14);
    tubo(g, mat.metal, m, b, 0.006, 12);
    for (const [x, yy] of [[-0.21, 0.2], [0.047, 0.228], [0.185, 0.085]]) tubo(g, mat.metal, V(x, y + yy, z - 0.018), V(x, y + yy, z + 0.018), 0.01, 14);
  }
  tubo(g, mat.corpo, V(0.13, y + 0.142, -0.1), V(0.13, y + 0.142, 0.1), 0.011, 14);
  // a caçamba larga, aberta para a frente, com terra dentro
  const casca = [[0.185, y + 0.13], [0.2, y + 0.135], [0.21, y + 0.045], [0.235, y + 0.018], [0.36, y + 0.014], [0.36, y + 0.004], [0.225, y + 0.004], [0.192, y + 0.035]];
  perfil(g, mat.metal, casca, 0.3, 0, 0.002);
  for (const z of [-0.148, 0.148]) perfil(g, mat.metal, [[0.19, y + 0.13], [0.215, y + 0.13], [0.35, y + 0.012], [0.225, y + 0.004], [0.192, y + 0.035]], 0.008, z, 0.001);
  for (const [x, z, r, h, s] of [[0.268, -0.07, 0.07, 0.085, 1.1], [0.27, 0.06, 0.075, 0.075, 3.4], [0.262, 0, 0.07, 0.095, 5.2]]) monte(g, mat.solo2, x, y + 0.014, z, r, h, s);
  monte(g, mat.solo2, 0.26, y - 0.003, -0.31, 0.12, 0.08, 2.2);
  return sombras(g);
}
