// Monta a imagem no aparelho. Só recebe competições já encerradas ou pontos, nunca palpites ainda secretos.
export async function shareImage({ nick, points, pos, lines, shield }) {
  await Promise.all([document.fonts.load('italic 900 80px Display'), document.fonts.load('600 30px Sans')]);
  const W = 1080, H = 1350, cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), c = cv.getContext('2d');
  c.fillStyle = '#050706'; c.fillRect(0, 0, W, H);
  c.save(); c.transform(1, 0, -.18, 1, 120, 0); for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#07150d' : '#0a2013'; c.fillRect(i * 150 - 100, 0, 150, 640); } c.restore();
  const T = (s, x, y, f, col, a = 'left', max) => { c.font = f; c.fillStyle = col; c.textAlign = a; c.fillText(s, x, y, max); };
  T('PALPITEIRO', 70, 130, 'italic 900 96px Display', '#fff'); T('2027', 70 + c.measureText('PALPITEIRO ').width, 130, 'italic 900 96px Display', '#2bff77');
  T(String(points), 64, 500, 'italic 900 400px Display', '#2bff77'); const w = c.measureText(String(points)).width;
  T('de 155 pontos', 90 + w, 500, 'italic 800 64px Display', '#93a69b');
  T(nick, 70, 600, 'italic 900 84px Display', '#fff', 'left', 680); if (pos) T(pos + 'º no ranking', W - 70, 600, 'italic 900 64px Display', '#f5c64f', 'right');
  let y = 700;
  for (const l of lines) {
    c.fillStyle = '#0f1712'; c.fillRect(70, y, W - 140, 104); c.fillStyle = l.hit ? '#f5c64f' : '#22422f'; c.fillRect(70, y, 8, 104);
    T(l.name, 104, y + 44, 'italic 900 40px Display', '#fff'); T(l.text, 104, y + 82, '600 28px Sans', '#a9bbb0', 'left', 640);
    let x = W - 190; for (const id of [...l.clubs].reverse()) { const im = await svg(shield(id)); if (im) c.drawImage(im, x, y + 16, 72, 72); x -= 82; }
    T(l.points ?? '', W - 88, y + 70, 'italic 900 56px Display', '#2bff77', 'right'); y += 116;
  }
  return new Promise(r => cv.toBlob(r, 'image/png'));
}
const svg = s => new Promise(r => { if (!s) return r(null); const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = 'data:image/svg+xml,' + encodeURIComponent(s); });
