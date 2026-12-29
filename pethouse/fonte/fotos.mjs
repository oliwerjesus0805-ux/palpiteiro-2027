// Fotos de banco (Unsplash, licença livre: https://unsplash.com/license). Não vão no pacote: este script baixa cada
// uma do CDN, recorta no formato da vaga e grava em WebP em public/img/fotos/. Rodar: npm run fotos
import sharp from 'sharp';
import { mkdir, writeFile, access } from 'node:fs/promises';
import { join } from 'node:path';

const PASTA = join(import.meta.dirname, '..', 'public', 'img', 'fotos');
const Q = 'w=1600&q=85&fm=jpg';
// foco: onde o recorte se apoia ('attention' acha o assunto; 'centre' no meio)
export const FOTOS = [
  // pacientes (4:5)
  { nome: 'caso-1', src: 'photo-1657110605851-ebd3a5fcf650', autor: 'Priyansh Patidar', pagina: 'https://unsplash.com/photos/a-dog-standing-on-a-road-qFfLfa1lk9c', w: 800, h: 1000, foco: 'attention' },
  { nome: 'caso-2', src: 'photo-1785694822755-f2b5bfee8fc3', autor: 'Dynamic Wang', pagina: 'https://unsplash.com/photos/grey-cat-with-bright-yellow-eyes-looking-attentively-4aAkXEmgINI', w: 800, h: 1000, foco: 'attention' },
  { nome: 'caso-3', src: 'photo-1558788353-f76d92427f16', autor: 'Victor G', pagina: 'https://unsplash.com/photos/golden-retriever-x5oPmHmY3kQ', w: 800, h: 1000, foco: 'attention' },
  { nome: 'caso-4', src: 'photo-1635703705694-0da1f3b2f724', autor: 'Khalid Elkady', pagina: 'https://unsplash.com/photos/a-small-brown-dog-sitting-on-top-of-a-white-floor-VA1JRsFJd70', w: 800, h: 1000, foco: 'attention' },
  { nome: 'caso-5', src: 'photo-1621016726453-9577d93b4508', autor: 'Diana Parkhouse', pagina: 'https://unsplash.com/photos/orange-tabby-cat-on-black-floor-r0XRumv-I2k', w: 800, h: 1000, foco: 'attention' },
  { nome: 'caso-6', src: 'photo-1521907554502-7440e4702fc3', autor: 'Alexandru Sofronie', pagina: 'https://unsplash.com/photos/short-coated-tan-dog-sitting-on-white-fur-textile-jVOkrxUSzAQ', w: 800, h: 1000, foco: 'attention' },
  // fita de fotos (1:1)
  { nome: 'vitrine-1', src: 'photo-1588950538967-ca7f8599c669', autor: 'DICSON', pagina: 'https://unsplash.com/photos/girl-in-gray-shirt-holding-white-short-coated-dog--R_7O2nk_6A', w: 720, h: 720, foco: 'attention' },
  { nome: 'vitrine-2', src: 'photo-1583795128727-6ec3642408f8', autor: 'Lloyd Henneman', pagina: 'https://unsplash.com/photos/brown-and-white-tabby-cat-mBRfYA0dYYE', w: 720, h: 720, foco: 'attention' },
  { nome: 'vitrine-3', src: 'photo-1601880348117-25c1127a95df', autor: 'Sdf Rahbar', pagina: 'https://unsplash.com/photos/brown-short-coated-dog-covered-with-orange-and-white-blanket-dw7paFI1jnM', w: 720, h: 720, foco: 'attention' },
  { nome: 'vitrine-4', src: 'photo-1772606270537-6eb199b55aed', autor: 'Alvan Nee', pagina: 'https://unsplash.com/photos/a-happy-corgi-dog-sits-in-front-of-yellow-flowers-yUSsVoQdjxQ', w: 720, h: 720, foco: 'attention' },
  { nome: 'vitrine-5', src: 'photo-1721907043535-318e2f352757', autor: 'Evacuate21stCentury', pagina: 'https://unsplash.com/photos/a-woman-holding-a-cat-in-her-arms-vh6henQFueg', w: 720, h: 720, foco: 'attention' },
  { nome: 'vitrine-6', src: 'photo-1655979990977-c018ebb8b013', autor: 'Ajeet Panesar', pagina: 'https://unsplash.com/photos/a-person-holding-a-dog-5JyNKflmkdA', w: 720, h: 720, foco: 'attention' },
  { nome: 'vitrine-7', src: 'photo-1721907043535-3624243c6d74', autor: 'Evacuate21stCentury', pagina: 'https://unsplash.com/photos/a-woman-holding-a-cat-in-her-arms-ncyYnXWX-xE', w: 720, h: 720, foco: 'attention' },
  { nome: 'vitrine-8', src: 'photo-1654895574745-82ef6b5970c4', autor: 'Anya Prygunova', pagina: 'https://unsplash.com/photos/a-dog-wearing-a-baseball-glove-E3K7xyAvQ8M', w: 720, h: 720, foco: 'attention' },
];

const existe = (p) => access(p).then(() => true, () => false);
if (import.meta.url === `file://${process.argv[1]}`) {
  await mkdir(PASTA, { recursive: true });
  const forcar = process.argv.includes('--de-novo');
  for (const f of FOTOS) {
    const saida = join(PASTA, `${f.nome}.webp`);
    if (!forcar && await existe(saida)) { console.log('já existe', f.nome); continue; }
    const r = await fetch(`https://images.unsplash.com/${f.src}?${Q}`);
    if (!r.ok) throw new Error(`${f.nome}: ${r.status}`);
    const buf = Buffer.from(await r.arrayBuffer());
    await sharp(buf).resize(f.w, f.h, { fit: 'cover', position: sharp.strategy[f.foco] ?? f.foco }).webp({ quality: 80 }).toFile(saida);
    console.log('ok', f.nome, `(foto: ${f.autor}, Unsplash)`);
  }
}
