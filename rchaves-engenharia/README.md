# RChaves Engenharia

Site do engenheiro civil Rafael Chaves Amorim (Joinville/SC). Vite sem framework, com Three.js no palco 3D. É independente do Palpiteiro, que fica na raiz do repositório.

```
npm ci
npm run dev       # desenvolvimento
npm run build     # gera dist/, que sobe em qualquer hospedagem estática
npm run preview
```

Com `?pronto` no endereço, a página abre sem a animação de entrada.

## Onde mudar

| o quê | onde |
|---|---|
| Textos, telefone, endereço, horário, CREA e avaliação | `src/sections/*.html` (os dados estruturados para o Google ficam no `<head>` do `index.html`) |
| Casas do topo | `src/projetos.js` e `public/maquetes/` |
| Maquetes brancas dos serviços | `src/gl/brancas.js`, na mesma ordem dos itens de `servicos.html` |
| Cores | `src/styles/tokens.css`; a cor da primeira casa também vai em `projetos.js` e no `<head>` |

## Antes de publicar

- Confirmar o registro no CREA-SC e a nota do Google (`duvidas.html`, `rodape.html`).
- As duas casas em 3D são ilustrativas. O aviso está em `hero.html` e `rodape.html`; só tire quando houver projeto real e autorizado no lugar.
- O arco é um símbolo provisório até chegar o arquivo do logo.
