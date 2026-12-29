// Galeria: cada card abre de um recorte pequeno com canto redondo enquanto a foto de dentro assenta de uma
// inclinação em 3D (por tempo, uma vez, quando o card entra). No hover (ou no toque), um pincel grosso da tinta
// atravessa o card em zigue-zague e, logo atrás dele, aparece o desenho do mesmo bicho; saindo, o desenho recolhe.
import gsap from 'gsap';

const PINCEL = 'M-110 40 C 80 -20, 300 120, 510 20 C 350 160, 100 170, -110 250 C 100 270, 330 210, 510 290 C 310 390, 90 370, -110 470 C 100 500, 330 480, 510 570';
let n = 0;

export function pacientes() {
  const cards = [...document.querySelectorAll('[data-caso]')];
  if (!cards.length) return;
  const reduzido = document.documentElement.classList.contains('reduzido');
  const toque = !matchMedia('(hover: hover)').matches;
  const NS = 'http://www.w3.org/2000/svg';

  cards.forEach((card, i) => {
    const moldura = card.querySelector('.caso__moldura');
    const img = card.querySelector('.caso__img');
    const desenho = card.querySelector('.caso__desenho');

    // a revelação
    if (!reduzido) {
      const lado = i % 3 === 0 ? -1 : i % 3 === 2 ? 1 : (i % 2 ? 1 : -1);
      gsap.set(moldura, { clipPath: 'inset(40% 40% 40% 40% round 32px)' });
      gsap.set(img, { scale: 1.38, rotationX: 22, rotationY: 14 * lado, rotation: 3.5 * lado, transformPerspective: 900 });
      const io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const atraso = (i % 3) * 0.08;
        gsap.to(moldura, { clipPath: 'inset(0% 0% 0% 0% round 14px)', duration: 1.2, ease: 'power3.out', delay: atraso });
        gsap.to(img, { scale: 1, rotationX: 0, rotationY: 0, rotation: 0, duration: 1.3, ease: 'power3.out', delay: atraso,
          onComplete: () => gsap.set(img, { clearProps: 'transform' }) });
      }, { rootMargin: '0px 0px -12% 0px' });
      io.observe(card);
    }

    // o pincel
    const id = `pincel-${n++}`;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'caso__pincel');
    svg.setAttribute('viewBox', '0 0 400 500');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = `<defs><mask id="${id}" maskUnits="userSpaceOnUse" x="-100" y="-100" width="600" height="700"><path class="traco-mascara" d="${PINCEL}" stroke-width="205"/></mask></defs>
      <image href="${desenho.currentSrc || desenho.getAttribute('src')}" x="0" y="0" width="400" height="500" preserveAspectRatio="xMidYMid slice" mask="url(#${id})"/>
      <path class="traco-tinta" d="${PINCEL}" stroke-width="215"/>`;
    img.append(svg);
    const mascara = svg.querySelector('.traco-mascara');
    const tinta = svg.querySelector('.traco-tinta');
    const L = mascara.getTotalLength();
    const cab = L * 0.16; // a cabeça do pincel (tinta) vai um pouco à frente da revelação
    const v = { s: 0 };
    const desenha = () => {
      mascara.style.strokeDasharray = `${Math.max(0.01, v.s)} ${L * 2}`;
      const a = Math.max(0, v.s - cab * 0.35), b = Math.min(L, v.s + cab * 0.65);
      tinta.style.strokeDasharray = `${Math.max(0, b - a)} ${L * 2}`;
      tinta.style.strokeDashoffset = -a;
      tinta.style.opacity = v.s > 0 && v.s < L ? 1 : 0;
    };
    desenha();
    let tw;
    const abrir = () => { tw?.kill(); tw = gsap.to(v, { s: L, duration: reduzido ? 0.01 : 0.95 * (1 - v.s / L) + 0.05, ease: 'power1.inOut', onUpdate: desenha }); card.classList.add('is-desenho'); moldura.setAttribute('aria-pressed', 'true'); };
    const fechar = () => { tw?.kill(); tw = gsap.to(v, { s: 0, duration: reduzido ? 0.01 : 0.55 * (v.s / L) + 0.05, ease: 'power2.in', onUpdate: desenha }); card.classList.remove('is-desenho'); moldura.setAttribute('aria-pressed', 'false'); };
    // toque, Enter e espaço chegam como clique; no mouse, quem abre é o movimento (detail > 0 é clique de mouse)
    moldura.addEventListener('click', (e) => {
      if (!toque && e.detail > 0) return;
      if (card.classList.contains('is-desenho')) fechar(); else abrir();
    });
    if (!toque) {
      // abre com o mouse se mexendo de verdade em cima do card (a página rolando por baixo do cursor parado não abre);
      // pointermove e não só pointerenter: depois de rolar, o cursor pode já estar dentro do card
      card.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse' || card.classList.contains('is-desenho')) return;
        if (!document.documentElement.classList.contains('is-scrolling')) abrir();
      });
      card.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && card.classList.contains('is-desenho')) fechar(); });
    }
  });
}
