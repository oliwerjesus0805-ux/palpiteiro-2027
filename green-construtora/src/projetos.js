// As maquetes do hero: cada uma é um modelo 3D (public/maquetes/<slug>.glb) com a sua cor. A cor pinta as ondas atrás da
// maquete, o arco da abertura e o bloco do fecho. Trocar de maquete = trocar o modelo e a cor. A primeira da lista abre a
// página (a cor dela também vai em tokens.css e no estilo crítico do index.html).
// As duas casas são ilustrativas: não são obras da Green e o site diz isso no rodapé. Quando houver obra com foto
// autorizada, cada uma vira uma maquete nova e entra aqui com o nome dela.
// vista: giro (graus) para pôr a frente da casa para a câmera, inclinação a mais, altura esticada (o modelo gerado
// pode sair mais achatado que a foto de origem) e escala (cada maquete ocupa o arco do seu jeito).
export const PROJETOS = [
  {
    slug: 'casa-patio',
    nome: 'Casa com pátio',
    tipo: 'maquete ilustrativa',
    cor: '#35b25f',
    corFunda: '#0f4a26',
    modelo: './maquetes/casa-patio-4k.glb', // textura de 4096 no computador
    modeloLeve: './maquetes/casa-patio.glb', // 2048 no celular
    vista: { giro: -90, inclina: 0, altura: 1.02, escala: 0.8 },
    miniatura: './maquetes/casa-patio.webp',
  },
  {
    slug: 'casa-serra',
    nome: 'Casa na serra',
    tipo: 'maquete ilustrativa',
    cor: '#35aaa4',
    corFunda: '#0e4644',
    modelo: './maquetes/casa-serra-4k.glb',
    modeloLeve: './maquetes/casa-serra.glb',
    vista: { giro: -90, inclina: 0, altura: 1.35 },
    miniatura: './maquetes/casa-serra.webp',
  },
];
