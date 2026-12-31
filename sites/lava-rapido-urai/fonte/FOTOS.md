# Fotos do site

Todas são fotos de banco, ilustrativas: nenhuma mostra o Lava-Rápido Uraí nem carro lavado lá. O site avisa isso ao lado delas.
`npm run fotos` baixa cada uma do Unsplash e grava o recorte em `public/img/`.

- `detalhes/06` e `parede/01` a `parede/06`: licença Unsplash já conferida na página de cada foto (endereços em `fotos.mjs`).
- `detalhes/01` a `detalhes/05` e `onde/01`: servidas pelo CDN aberto do Unsplash, mas a página de cada uma ainda não foi conferida.
  Confira a licença, ou troque por fotos do cliente, antes da publicação definitiva.

Foto própria: salve em `fonte/fotos/<vaga>.jpg` e rode `npm run fotos -- <vaga>`.
