// O que se troca sem mexer no resto do código. O texto, os projetos e as cores ficam nos lugares deles (o guia do
// projeto, em "Personalizar", diz onde); aqui fica o personagem 3D da sala.

export const AVATAR = {
  // o .glb em public/modelo/: a versão do computador e a do celular (texturas menores). As duas podem ser o mesmo
  // arquivo. null em `arquivo` tira o personagem da cena: a sala fica com a pedra vazia.
  arquivo: 'stick.glb',
  celular: 'stick.glb',
  // altura em metros, da sola ao topo da cabeça: qualquer modelo é escalado para ela, com os pés na pedra, centrado
  // no meio dela e de frente para a câmera da sala
  altura: 1.78,
  // giro extra em volta do eixo vertical (graus), para um modelo que não chega olhando para +Z
  giro: 0,
  // os clipes de respiração que se revezam (nomes das animações dentro do .glb); se nenhum deles existir, revezam
  // todos os clipes do arquivo; sem clipe nenhum, o modelo fica parado na pose em que veio
  clipes: ['parado', 'acena'],
};
