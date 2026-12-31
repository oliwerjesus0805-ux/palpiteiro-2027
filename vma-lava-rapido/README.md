# VMA Lava Rápido: prévia de site

Landing page em Vite, Three.js, GSAP e Lenis. Prévia: https://vma-lava-rapido-previa.pages.dev (com `noindex`).

```bash
npm ci
npm run dev     # http://localhost:5232
npm run build   # gera dist/
```

- Textos, serviços, links e dúvidas: `index.html`.
- Cores: `src/styles/tokens.css`; tons do carro e do desenho: `src/gl/palco.js`.
- Fotos: `public/img/`, geradas por `npm run fotos` (como trocar está no começo de `fonte/fotos.mjs`). Todas são ilustrativas.
- O crédito do modelo 3D no rodapé é obrigatório (CC-BY 4.0).

## Antes do lançamento

- Confirmar com a empresa: preços, horário, nota do Google, formas de pagamento e logo. Nada disso aparece no site ainda.
- Trocar as fotos ilustrativas por fotos autorizadas.
- Tirar o `noindex` de `index.html` e de `public/_headers`, e a linha "Prévia de site para aprovação" do rodapé.
