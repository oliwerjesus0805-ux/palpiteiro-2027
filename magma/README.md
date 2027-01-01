# Portfólio do Oliwer

Site de uma página com uma cena 3D: os projetos formam anéis em volta do título e, ao rolar, a câmera desce até um boneco de palito numa pedra sobre a lava. Vite, Three.js e Lenis. É independente do Palpiteiro 2027, que fica na raiz do repositório.

```bash
npm ci
npm run fonte    # baixa a fonte Zodiak (a licença não deixa ela ficar no repositório)
npm run dev
npm run build    # gera dist/, que sobe em qualquer hospedagem estática
```

- Projetos: lista em `src/projetos.js`; prints em `fonte/prints/<id>/` (`capa`, `1`, `2`), convertidos por `npm run projetos`.
- Textos e contato: `src/sections/`. Cor: `--brasa` em `src/styles/tokens.css`.
- Boneco de palito: `fonte/avatar/stick.mjs`, gerado por `npm run stick`.
- Os projetos atuais são propostas, e os textos dizem isso. Mostrar marca de empresa como cliente pede autorização dela.
