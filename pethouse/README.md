# Pet House, Chapecó

Site da Pet House: clínica veterinária, pet shop, banho e tosa, hotel e day care. Vite sem framework, GSAP e Lenis. Sem servidor, sem banco, sem cookies.

## Rodar

Precisa do Node 22 ou mais novo.

```
npm install
npm run dev       # abre o site para editar
npm run build     # gera a pasta dist/, que é o site pronto
npm run preview   # mostra o dist/
```

## Editar

- **Telefone, WhatsApp, e-mail, CNPJ, responsável técnico, domínio e regras da clínica:** `dados.json`. Um valor muda em todas as páginas.
- **WhatsApp:** escreva em `whatsapp` só os números, com 55 e DDD (`5549...`), e em `whatsapp_exibido` o número como aparece na tela. Com ele preenchido, os botões "Ligar" viram "WhatsApp" e o formulário abre a conversa pronta.
- **Domínio:** em `dominio`, sem `https://` e sem barra no fim.
- **Textos de cada parte da página:** `src/sections/*.html`.
- **Privacidade e termos:** `privacidade.html` e `termos.html`.
- **Cor da marca:** `src/styles/tokens.css`. Para comparar: `?tema=tomate`, `?tema=folha` ou `?tema=uva` no fim do endereço.
- **Imagens:** ponha os originais em `fonte/bruto/` com os nomes que o topo de `fonte/desenhos.mjs` lista e rode `npm run desenhos`.

Um serviço novo (vacina, exame, cirurgia, internação) só entra depois que a clínica confirmar que faz.

## Antes de publicar

1. `npm run build` e `grep -r "\[preencher\]" dist/`: a busca tem que voltar vazia.
2. A clínica, o responsável técnico e um advogado revisam privacidade e termos, que são rascunho.
3. Suba o conteúdo de `dist/`. Os cabeçalhos de segurança já vão em `_headers` (Cloudflare Pages, Netlify) e em `.htaccess` (hospedagem com Apache). Não há versão para Vercel.
4. Ligue o HTTPS na hospedagem.

## Atualizar dependências

```
npm outdated
npm audit
npm install -E gsap@VERSAO lenis@VERSAO
npm install -E -D vite@VERSAO sharp@VERSAO
npm run build
```

Confira o site depois, no computador e no celular. O Vite está em 8.4.6 porque as versões 8.3.0 a 8.3.6 têm falha crítica (GHSA-p4f5-76q4-ffq7).

## Restaurar o backup

Descompacte `pethouse-backup.zip`, entre na pasta e rode `npm install` e `npm run build`. A pasta `dist/` do zip já é o site pronto.
