# Site da Green Construtora e Engenharia

Vite sem framework, com Three.js no palco 3D. Projeto separado do Palpiteiro: tem `package.json` próprio.

```bash
npm install
npm run dev      # desenvolvimento
npm run build    # gera dist/, que sobe em qualquer hospedagem estática
```

`?pronto` no endereço pula a abertura.

| O quê | Onde |
|---|---|
| Textos, contatos e links | `src/sections/*.html` e o `<head>` do `index.html` |
| Cores | `src/styles/tokens.css`, `src/projetos.js` e o `<head>` do `index.html` |
| Casas 3D do hero | `src/projetos.js` e `public/maquetes/` (`-4k.glb` no computador, `.glb` no celular) |
| Maquetes dos serviços e das máquinas | `src/gl/brancas.js` e `src/gl/maquinas.js` |
| Imagens da seção "Quem é a Green" | `public/img/`, desenhadas por `ferramentas/imagens.html` |

As casas 3D são ilustrativas e não retratam obras da empresa.
