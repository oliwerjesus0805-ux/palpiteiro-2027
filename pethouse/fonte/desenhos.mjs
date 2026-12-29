// Desenhos novos dos pacientes (o que o pincel revela em cima da foto). Salve cada desenho gerado em PNG em
// fonte/bruto/desenho-1.png … desenho-6.png (o número é o do card, na ordem da grade) e rode: npm run desenhos
// O script clareia o papel (os ~7% mais claros viram branco puro, para o desenho não ficar com fundo cinza), recorta
// em 4:5 pelo meio e grava 800 × 1000 em WebP em public/img/desenhos/caso-N.webp, o nome que o HTML já usa.
// Também serve para a ilustração do hero (hero.png → public/img/hero-base.webp, 1280 × 720) e para o cachorro do FAQ
// (dormindo.png → public/img/dormindo.webp, 900 × 618), se existirem em fonte/bruto/.
import sharp from 'sharp';
import { mkdir, access } from 'node:fs/promises';
import { join } from 'node:path';

const BRUTO = join(import.meta.dirname, 'bruto');
const PUBLIC = join(import.meta.dirname, '..', 'public', 'img');
const existe = (p) => access(p).then(() => true, () => false);
const LISTA = [
  ...[1, 2, 3, 4, 5, 6].map((i) => ({ de: `desenho-${i}.png`, para: `desenhos/caso-${i}.webp`, w: 800, h: 1000, q: 74 })),
  { de: 'hero.png', para: 'hero-base.webp', w: 1280, h: 720, q: 82 },
  { de: 'dormindo.png', para: 'dormindo.webp', w: 900, h: 618, q: 80 },
];

await mkdir(join(PUBLIC, 'desenhos'), { recursive: true });
let feitos = 0;
for (const f of LISTA) {
  const ent = join(BRUTO, f.de);
  if (!(await existe(ent))) continue;
  await sharp(ent).linear(1.075, 0).resize(f.w, f.h, { fit: 'cover', position: 'centre' }).webp({ quality: f.q }).toFile(join(PUBLIC, f.para));
  console.log('ok', f.de, '→', `public/img/${f.para}`);
  feitos++;
}
if (!feitos) console.log('nada em fonte/bruto/ (nomes esperados: desenho-1.png … desenho-6.png, hero.png, dormindo.png)');
