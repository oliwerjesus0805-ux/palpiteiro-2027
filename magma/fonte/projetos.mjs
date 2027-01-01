// Gera as imagens dos projetos do poço a partir de prints dos seus sites (ou de qualquer imagem do trabalho).
// Uso (da raiz do projeto): node fonte/projetos.mjs            (todos os projetos de fonte/prints/)
//                           node fonte/projetos.mjs aurora pico  (só esses)
//
// Entrada, uma pasta por projeto, com o mesmo id da lista de src/projetos.js:
//   fonte/prints/<id>/capa.png   a primeira tela do site, na largura do computador (1440 px ou mais). Vira a textura
//                                do card no poço e a imagem do topo do case. É cortada a partir do topo na proporção
//                                1,74 : 1 (a dos cards): o que fica abaixo disso não aparece.
//   fonte/prints/<id>/1.png      duas outras seções do site (ou outras imagens do projeto), mostradas inteiras no case,
//   fonte/prints/<id>/2.png      na proporção em que vierem. Sem elas, o case repete a capa.
// Vale .png, .jpg, .jpeg ou .webp.
//
// Saída em public/projetos/<id>/: capa.webp (1600 px), card.webp (1024), card-p.webp (512, o card do celular),
// 1.webp e 2.webp (1600). Rodar de novo sobrescreve.
import sharp from 'sharp';
import { mkdir, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const RAIZ = join(import.meta.dirname, '..');
const ENTRADA = join(RAIZ, 'fonte/prints');
const SAIDA = join(RAIZ, 'public/projetos');
const PROP = 1.74; // largura ÷ altura dos cards e da capa
const TIPOS = ['.png', '.jpg', '.jpeg', '.webp'];

const acha = (dir, nome) => TIPOS.map(t => join(dir, nome + t)).find(existsSync);

if (!existsSync(ENTRADA)) {
  console.error('Falta a pasta fonte/prints/ (uma pasta por projeto, com capa, 1 e 2). Veja o cabeçalho deste arquivo.');
  process.exit(1);
}
const pedidos = process.argv.slice(2);
const ids = pedidos.length
  ? pedidos
  : (await readdir(ENTRADA, { withFileTypes: true })).filter(d => d.isDirectory()).map(d => d.name).sort();

let erros = 0;
for (const id of ids) {
  const dir = join(ENTRADA, id);
  const capa = acha(dir, 'capa');
  if (!capa) {
    console.error(`${id}: falta fonte/prints/${id}/capa.png (ou .jpg/.webp)`);
    erros++;
    continue;
  }
  const destino = join(SAIDA, id);
  await mkdir(destino, { recursive: true });

  // a capa: do topo, na proporção dos cards (um print mais baixo que isso é cortado dos lados, pelo meio)
  const m = await sharp(capa).metadata();
  const h = Math.min(m.height, Math.round(m.width / PROP));
  const w = Math.min(m.width, Math.round(h * PROP));
  const base = sharp(capa).extract({ left: Math.round((m.width - w) / 2), top: 0, width: w, height: h });
  await base.clone().resize(1600).webp({ quality: 82 }).toFile(join(destino, 'capa.webp'));
  await base.clone().resize(1024).webp({ quality: 80 }).toFile(join(destino, 'card.webp'));
  await base.clone().resize(512).webp({ quality: 78 }).toFile(join(destino, 'card-p.webp'));

  // as duas seções, inteiras
  const faltam = [];
  for (const n of ['1', '2']) {
    const f = acha(dir, n);
    if (!f) faltam.push(n);
    await (f ? sharp(f) : base.clone()).resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 80 })
      .toFile(join(destino, `${n}.webp`));
  }
  console.log(`${id}: ok${faltam.length ? ` (sem ${faltam.join(' e ')}: o case repete a capa)` : ''}`);
}
if (erros) process.exit(1);
