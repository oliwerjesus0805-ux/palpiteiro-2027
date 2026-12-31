// As maquetes da página: cada uma é um modelo 3D (public/maquetes/<slug>.glb) com a sua cor. A cor pinta as ondas atrás
// da maquete, o arco da abertura e o bloco do fecho. O primeiro da lista abre a página (a cor dele também vai em
// tokens.css e no estilo crítico do index.html).
// As duas casas são ilustrativas: NÃO são obras do Rafael e a página diz isso. Quando houver projeto autorizado, troque
// o modelo, a miniatura, o nome e o tipo aqui, e tire o aviso de hero.html e rodape.html.
// vista: giro (graus) para pôr a frente da casa para a câmera, inclinação a mais, altura esticada e escala.
export const PROJETOS = [
  {
    slug: 'araucaria',
    nome: 'Casa com araucárias',
    tipo: 'maquete ilustrativa',
    cor: '#d9a441',
    corFunda: '#3f2a0c',
    modelo: './maquetes/araucaria-4k.glb', // textura de 4096 no desktop
    modeloLeve: './maquetes/araucaria.glb', // 2048 no celular
    vista: { giro: -90, inclina: 0, altura: 1.35 },
    miniatura: './maquetes/araucaria.webp',
  },
  {
    slug: 'flamboyant',
    nome: 'Casa com pátio',
    tipo: 'maquete ilustrativa',
    cor: '#6f95d6',
    corFunda: '#1a2f5c',
    modelo: './maquetes/flamboyant-4k.glb',
    modeloLeve: './maquetes/flamboyant.glb',
    vista: { giro: -90, inclina: 0, altura: 1.02, escala: 0.8 },
    miniatura: './maquetes/flamboyant.webp',
  },
];
