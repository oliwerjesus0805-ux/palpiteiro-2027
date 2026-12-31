// As maquetes dos serviços, feitas em código, na ordem de servicos.html: o corte do terreno com a ligação de esgoto, a
// planta da reforma sem teto (paredes cortadas e móveis) e a mini escavadeira. Volumes lisos de papel-cartão, com luz de
// dia e sombra de verdade.
import * as THREE from 'three';
import { caixa, cilindro, arvore, sombras } from './pecas.js';
import { corteEsgoto, escavadeira } from './maquinas.js';

const lambert = (c) => new THREE.MeshLambertMaterial({ color: c });

// a paleta das maquetes; as imagens da página (ferramentas/imagens.html) usam a mesma
export const materiais = () => ({
  branco: lambert('#f3f3ec'),
  base: lambert('#e2e4d8'),
  vidro: lambert('#9eabb3'),
  piso: lambert('#dcc7a8'),
  arvore: lambert('#a9cf9a'),
  tronco: lambert('#d9d2c4'),
  tecido: lambert('#4fae6b'),
  cama: lambert('#e9e4da'),
  verde: lambert('#1f9d4d'),
  grama: lambert('#b4d6a2'),
  solo1: lambert('#dccbb0'),
  solo2: lambert('#c9b391'),
  solo3: lambert('#b39b78'),
  rua: lambert('#8d9492'),
  telhado: lambert('#e4e6dc'),
  metal: lambert('#c3c9c6'),
  escuro: lambert('#3b403f'),
  corpo: lambert('#35aaa4'),
});

export function criarBrancas() {
  const mat = materiais();
  return [corteEsgoto(mat), interiores(mat), escavadeira(mat)];
}

// planta da reforma, sem teto: estar, jantar e cozinha à esquerda, quarto à direita
function interiores(mat) {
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
