// Gera o boneco de palito da sala: public/modelo/stick.glb (um arquivo só serve ao computador e ao celular).
// Uso (da raiz do projeto): node fonte/avatar/stick.mjs
// O desenho: cabeça de bolinha, corpo em "0", braços e pernas em palitos retos. Dois clipes se revezam no site:
// `parado` (respira) e `acena` (levanta um braço e dá tchau).
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

// o GLTFExporter pede o FileReader do navegador
globalThis.FileReader ??= class {
  readAsArrayBuffer(blob) { blob.arrayBuffer().then(b => { this.result = b; this.onloadend?.(); }); }
};

const R = 0.036; // raio do palito (m)
const material = new THREE.MeshStandardMaterial({
  name: 'palito', color: '#fff3e8', roughness: 0.55, metalness: 0, emissive: '#fff3e8', emissiveIntensity: 0.22,
});
const malha = geo => new THREE.Mesh(geo, material);
const grupo = (nome, x, y, pai) => {
  const g = new THREE.Group();
  g.name = nome;
  g.position.set(x, y, 0);
  pai.add(g);
  return g;
};
// um palito de (0, 0) até (x, y), com as pontas redondas
const palito = (x, y) => {
  const m = malha(new THREE.CapsuleGeometry(R, Math.hypot(x, y), 8, 16));
  m.position.set(x / 2, y / 2, 0);
  m.rotation.z = Math.atan2(y, x) - Math.PI / 2;
  return m;
};

const raiz = new THREE.Group();
raiz.name = 'stick';
const QUADRIL = 0.76;
const quadril = grupo('quadril', 0, QUADRIL, raiz);
quadril.add(palito(-0.27, -0.72), palito(0.27, -0.72));

const tronco = grupo('tronco', 0, QUADRIL, raiz);
class Oval extends THREE.Curve {
  getPoint(t, alvo = new THREE.Vector3()) {
    const a = t * Math.PI * 2;
    return alvo.set(Math.cos(a) * 0.17, 0.32 + Math.sin(a) * 0.32, 0);
  }
}
tronco.add(malha(new THREE.TubeGeometry(new Oval(), 64, R, 14, true)));
const cabeca = grupo('cabeca', 0, 0.64, tronco);
const bola = malha(new THREE.SphereGeometry(0.165, 32, 24));
bola.position.y = 0.19;
cabeca.add(bola);
const bracoE = grupo('bracoE', -0.145, 0.48, tronco);
bracoE.add(palito(-0.3, -0.46));
const bracoD = grupo('bracoD', 0.145, 0.48, tronco);
bracoD.add(palito(0.3, -0.46));

// uma trilha de giro em Z amostrada a 30 quadros por segundo
const FPS = 30;
const giro = (nome, dur, f) => {
  const t = [], v = [], q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i <= dur * FPS; i++) {
    t.push(i / FPS);
    q.setFromEuler(e.set(0, 0, f(i / FPS)));
    v.push(q.x, q.y, q.z, q.w);
  }
  return new THREE.QuaternionKeyframeTrack(`${nome}.quaternion`, t, v);
};
const respira = dur => {
  const t = [], v = [];
  for (let i = 0; i <= dur * FPS; i++) {
    const s = Math.sin((i / FPS / 3) * Math.PI * 2);
    t.push(i / FPS);
    v.push(1 + 0.012 * s, 1 + 0.014 * s, 1);
  }
  return new THREE.VectorKeyframeTrack('tronco.scale', t, v);
};
const onda = (t, periodo, graus) => THREE.MathUtils.degToRad(graus) * Math.sin((t / periodo) * Math.PI * 2);
const degrau = (t, a, b) => THREE.MathUtils.smootherstep(t, a, b);

const parado = new THREE.AnimationClip('parado', 6, [
  respira(6),
  giro('tronco', 6, t => onda(t, 6, 1.4)),
  giro('cabeca', 6, t => onda(t, 6, -4)),
  giro('bracoE', 6, t => onda(t, 3, -3)),
  giro('bracoD', 6, t => onda(t, 3, 3)),
]);
const acena = new THREE.AnimationClip('acena', 6, [
  respira(6),
  giro('tronco', 6, t => -0.05 * (degrau(t, 0.4, 1.3) - degrau(t, 3.5, 4.5))),
  giro('cabeca', 6, t => -0.14 * (degrau(t, 0.4, 1.3) - degrau(t, 3.5, 4.5))),
  giro('bracoE', 6, t => onda(t, 3, -3)),
  giro('bracoD', 6, t => {
    const alto = degrau(t, 0.4, 1.3) - degrau(t, 3.5, 4.5);
    return alto * (1.95 + 0.3 * Math.sin((t - 1.1) * Math.PI * 2 * 1.25));
  }),
]);

const saida = join(import.meta.dirname, '../../public/modelo');
await mkdir(saida, { recursive: true });
const glb = await new GLTFExporter().parseAsync(raiz, { binary: true, animations: [parado, acena] });
await writeFile(join(saida, 'stick.glb'), Buffer.from(glb));
console.log(`stick.glb: ${(glb.byteLength / 1024).toFixed(0)} kB`);
