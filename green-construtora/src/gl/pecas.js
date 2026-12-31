// Peças comuns das maquetes feitas em código: caixa de papel-cartão, cilindro, árvore de pirulito e a sombra.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// caixa de cantos levemente arredondados (pega a luz como papel-cartão cortado), apoiada pela base em y
export function caixa(g, mat, w, h, d, x, y, z, r = 0.003) {
  const raio = Math.min(r, w / 2.2, h / 2.2, d / 2.2);
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, raio), mat);
  m.position.set(x, y + h / 2, z);
  g.add(m);
  return m;
}
export function cilindro(g, mat, r, h, x, y, z, lados = 20) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, lados), mat);
  m.position.set(x, y + h / 2, z);
  g.add(m);
  return m;
}
export function arvore(g, mat, x, y, z, r, h) {
  cilindro(g, mat.tronco, r * 0.12, h, x, y, z, 8);
  const copa = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 3), mat.arvore);
  copa.position.set(x, y + h + r * 0.75, z);
  copa.scale.y = 0.92;
  g.add(copa);
}
export function sombras(g) {
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
