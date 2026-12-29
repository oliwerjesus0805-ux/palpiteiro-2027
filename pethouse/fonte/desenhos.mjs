// Prepara as imagens do site a partir dos originais em fonte/bruto/. Rode: npm run desenhos
//   vitrine-1..8.png  → public/img/fotos/vitrine-N.webp (720 × 720)
//   caso-1..6.png     → public/img/fotos/caso-N.webp (800 × 1000)
//   desenho-1..6.png  → public/img/desenhos/caso-N.webp (800 × 1000), o que o pincel revela sobre a foto
//   desenho-2.png     → public/img/soneca.webp (o gato dormindo das dúvidas)
//   hero.png          → public/img/hero/ (cachorro e gato separados, corpo e rabo em camadas, fundo transparente)
// Arquivo que não existir em fonte/bruto/ é pulado: a imagem que já está em public/ continua valendo.
import sharp from 'sharp';
import { mkdir, access } from 'node:fs/promises';
import { join } from 'node:path';

const BRUTO = join(import.meta.dirname, 'bruto');
const PUBLIC = join(import.meta.dirname, '..', 'public', 'img');
const existe = (p) => access(p).then(() => true, () => false);
const TINTA = [43, 63, 242], PRETO = [16, 16, 22], PAPEL = [255, 255, 255];

const LISTA = [
  ...[1, 2, 3, 4, 5, 6, 7, 8].map((i) => ({ de: `vitrine-${i}.png`, para: `fotos/vitrine-${i}.webp`, w: 720, h: 720, q: 76 })),
  ...[1, 2, 3, 4, 5, 6].map((i) => ({ de: `caso-${i}.png`, para: `fotos/caso-${i}.webp`, w: 800, h: 1000, q: 76 })),
  ...[1, 2, 3, 4, 5, 6].map((i) => ({ de: `desenho-${i}.png`, para: `desenhos/caso-${i}.webp`, w: 800, h: 1000, q: 74, papel: true })),
  { de: 'desenho-2.png', para: 'soneca.webp', w: 900, h: 618, q: 78, papel: true, corte: { left: 0, top: 420, width: 1024, height: 703 } },
];

for (const p of ['fotos', 'desenhos', 'hero']) await mkdir(join(PUBLIC, p), { recursive: true });
for (const f of LISTA) {
  const ent = join(BRUTO, f.de);
  if (!(await existe(ent))) continue;
  let s = sharp(ent);
  if (f.corte) s = s.extract(f.corte);
  if (f.papel) s = s.linear(1.075, 0); // os ~7% mais claros viram branco puro
  await s.resize(f.w, f.h, { fit: 'cover', position: 'centre' }).webp({ quality: f.q }).toFile(join(PUBLIC, f.para));
  console.log('ok', f.de, '→', `public/img/${f.para}`);
}

if (await existe(join(BRUTO, 'hero.png'))) await camadasDoHero();

// O desenho do hero vira camadas: o traço ganha transparência, o miolo de cada bicho é preenchido (papel no cachorro,
// tinta no gato) e o rabo se separa do corpo para abanar. Se trocar o hero.png, acerte os recortes abaixo.
async function camadasDoHero() {
  const { data, info } = await sharp(join(BRUTO, 'hero.png')).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  const traco = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) traco[i] = Math.min(1, Math.max(0, (238 - data[i * 3]) / 170)); // o vermelho some na tinta azul
  // de fora para dentro: o que a inundação não alcança é o miolo. O pé da imagem conta como fechado.
  const fora = new Uint8Array(W * H), fila = [];
  const entra = (x, y) => { const i = y * W + x; if (x >= 0 && y >= 0 && x < W && y < H && !fora[i] && traco[i] < 0.35) { fora[i] = 1; fila.push(i); } };
  for (let x = 0; x < W; x++) entra(x, 0);
  entra(1460, H - 1); // o vão entre as patas do gato, aberto no pé da imagem
  while (fila.length) { const i = fila.pop(), x = i % W, y = (i / W) | 0; entra(x + 1, y); entra(x - 1, y); entra(x, y + 1); entra(x, y - 1); }
  const dentro = (poli, x, y) => { let c = false; for (let a = 0, b = poli.length - 1; a < poli.length; b = a++) { const [xa, ya] = poli[a], [xb, yb] = poli[b]; if ((ya > y) !== (yb > y) && x < ((xb - xa) * (y - ya)) / (yb - ya) + xa) c = !c; } return c; };
  const BICHOS = {
    cao: { x: 15, w: 1130, meu: (x, y) => x < (y < 850 ? 1160 : 1070), rabo: [[0, 400], [300, 610], [312, 655], [285, 678], [240, 728], [150, 760], [0, 760]], miolo: PAPEL, linha: TINTA },
    gato: { x: 1085, w: 830, meu: (x, y) => x >= (y < 850 ? 1160 : 1070), rabo: [[1160, 400], [1320, 400], [1290, 752], [1240, 772], [1160, 760]], miolo: TINTA, linha: PRETO },
  };
  const Y = 440, h = H - Y;
  for (const [nome, b] of Object.entries(BICHOS)) {
    for (const parte of ['corpo', 'rabo']) {
      const px = Buffer.alloc(b.w * h * 4);
      for (let y = 0; y < h; y++) for (let x = 0; x < b.w; x++) {
        const X = x + b.x, YY = y + Y, i = YY * W + X, o = (y * b.w + x) * 4;
        const noRabo = dentro(b.rabo, X, YY);
        // o corpo avança uns pixels por baixo do rabo: sem isso a emenda aparece como um risquinho claro
        const emenda = noRabo && [[9, 0], [0, 9], [-9, 0], [0, -9]].some(([dx, dy]) => !dentro(b.rabo, X + dx, YY + dy));
        if (!b.meu(X, YY) || (parte === 'rabo' ? !noRabo : noRabo && !emenda)) continue;
        const t = traco[i], m = fora[i] ? 0 : 1, a = Math.max(t, m);
        for (let c = 0; c < 3; c++) px[o + c] = m ? b.miolo[c] * (1 - t) + b.linha[c] * t : b.linha[c];
        px[o + 3] = a * 255;
      }
      await sharp(px, { raw: { width: b.w, height: h, channels: 4 } }).resize({ width: Math.round(b.w * 0.8) }).webp({ quality: 82, alphaQuality: 90 }).toFile(join(PUBLIC, 'hero', `${nome}-${parte}.webp`));
      console.log('ok hero.png →', `public/img/hero/${nome}-${parte}.webp`);
    }
  }
}
