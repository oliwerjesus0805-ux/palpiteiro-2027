// Os projetos do poço, na ordem da volta no cilindro (de cima para baixo). O poço tem 30 cards (3 fileiras de 10):
// com menos projetos, eles se repetem na ordem até fechar o cilindro; com mais, os que passam de 30 ficam só na
// lista "Todos os projetos" e nos "Próximos projetos" do fim do case.
// Cada um tem o id (o nome da pasta das imagens), o nome, o tipo (o nicho ou o que é o projeto), o ano, o papel (o que
// foi feito) e o texto do case em dois parágrafos.
// Imagens em public/projetos/<id>/: capa.webp (1600), card.webp (1024), card-p.webp (512, celular), 1.webp e 2.webp.
// O fonte/projetos.mjs gera as cinco a partir de três prints por projeto (ver o guia).

export const PROJETOS = [
  // os três são propostas: o texto de cada um diz isso, e só muda se a empresa contratar ou aprovar
  {
    id: 'lava-rapido-urai', nome: 'Lava-Rápido Uraí', tipo: 'Lava-rápido · proposta', ano: 2026, papel: 'Criação do site',
    texto: [
      'Proposta de site para um lava-rápido de Londrina, ainda não contratada pela empresa. A página leva da primeira tela ao agendamento pelo WhatsApp.',
      'Um carro 3D visto de cima vira desenho técnico, e cada serviço acende a parte do carro que ele cuida. Modelo 3D: “Aston Martin db11”, de Black Snow, licença CC-BY 4.0.',
    ],
  },
  {
    id: 'vma-lava-rapido', nome: 'VMA Lava Rápido', tipo: 'Estética automotiva · proposta', ano: 2026, papel: 'Criação do site',
    texto: [
      'Proposta de site para um lava-rápido e estética automotiva no Centro de Londrina, ainda não contratada pela empresa.',
      'Preto e amarelo do começo ao fim, com os serviços apontados no próprio carro em 3D e as dúvidas respondidas antes do contato. Modelo 3D: “Aston Martin db11”, de Black Snow, licença CC-BY 4.0.',
    ],
  },
  {
    id: 'green-construtora', nome: 'Green Construtora', tipo: 'Construtora · proposta', ano: 2026, papel: 'Criação do site',
    texto: [
      'Proposta de site para uma construtora de Joinville que faz ligação de esgoto, reformas e aluguel de máquinas, ainda não contratada pela empresa.',
      'Uma maquete 3D de casa abre a página, e o passo a passo mostra o caminho da notificação até a ligação na rede.',
    ],
  },
];

export const COLUNAS = 10;
export const FILEIRAS = 3;
