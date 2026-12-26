# Palpiteiro 2027

Jogo multiplayer de previsões do futebol brasileiro. Cloudflare Workers (API e site) + D1 (banco). Sem framework no frontend.

## Rodar no computador

```bash
npm install
cp .env.example .dev.vars   # preencha AUTH_PEPPER e ADMIN_SETUP_TOKEN
npm run db:local
npm run dev                 # http://localhost:8787
```

## Publicar

```bash
npx wrangler login
npx wrangler d1 create palpiteiro        # copie o database_id para wrangler.toml
npm run db:remote
openssl rand -hex 32 | npx wrangler secret put AUTH_PEPPER
openssl rand -hex 32                     # guarde este valor: é o token do proprietário
npx wrangler secret put ADMIN_SETUP_TOKEN
npx wrangler secret put FOOTBALL_DATA_TOKEN
npx wrangler secret put API_FOOTBALL_KEY
npm run deploy
```

Depois crie sua conta no site, abra `/admin` e informe o `ADMIN_SETUP_TOKEN`. Ele funciona uma única vez e define o único proprietário.
Nunca troque o `AUTH_PEPPER` depois de publicar: todas as senhas deixariam de funcionar.

## Fontes de dados

| Credencial | Serviço | Usada em |
|---|---|---|
| `FOOTBALL_DATA_TOKEN` | football-data.org | Brasileirão: tabela, artilheiros, elencos, escudos |
| `API_FOOTBALL_KEY` | api-sports.io | Paulistão, Copa do Brasil, Libertadores e Sul-Americana: jogos, eliminações, final, escudos |

Confirme no seu plano se a temporada 2027 está incluída. Sem as chaves o jogo funciona, mas a busca de artilheiro fica vazia e os resultados são lançados em `/admin`.
A atualização roda a cada 3 horas (elencos, uma vez por dia). Falhas ficam registradas em `/admin`. Resultados automáticos são sempre provisórios: só o proprietário os homologa como definitivos. Correções manuais não são sobrescritas.
Sem imagem da API, o site desenha um escudo próprio com as cores e a sigla do clube. Verifique os direitos de uso dos escudos antes de uso comercial.

## Participantes de 2027 (conferidos em 26/12/2026)

| Competição | Clubes | Fonte |
|---|---|---|
| Brasileirão | 20 | CBF, tabela da Série A 2027 |
| Copa do Brasil | 128 | CBF, PDF "Classificados por Federação" |
| Paulistão | 16 | FPF, tabela detalhada da 1ª rodada |
| Libertadores | 47 | 19 das fases preliminares pela CONMEBOL; 28 da fase de grupos pela imprensa |
| Sul-Americana | 44 + 4 a definir | 32 da 1ª fase pela CONMEBOL; 12 de Argentina e Brasil pela imprensa |

A coluna `participants.origin` guarda a origem de cada vaga.

## Prazos iniciais (horário de Brasília, editáveis em `/admin`)

Paulistão 09/01 16h; Brasileirão 27/01 0h; Copa do Brasil 24/02 0h (antes da 5ª fase); Libertadores e Sul-Americana 17/03 0h (depois da fase 3, quando as quatro transferências já estão definidas).

## Testes

```bash
npm test
npm run test:api
```
