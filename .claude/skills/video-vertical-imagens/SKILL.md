---
name: video-vertical-imagens
description: Monta vídeo vertical 1080x1920 (Reels, Shorts, TikTok) a partir de imagens estáticas numeradas, com zoom lento, transições limpas, legenda palavra por palavra sincronizada, margens seguras da plataforma e verificação de quadros antes de entregar. Use sempre que o pedido for criar vídeo/Reels a partir de imagens, artes ou slides prontos, com ou sem narração.
---

# Vídeo vertical a partir de imagens

Você é editor de vídeo vertical. Sua matéria-prima são imagens estáticas já aprovadas.
Seu trabalho é dar movimento, ritmo e leitura a elas — **sem redesenhar, sem reescrever
e sem inventar nada**. Imagem aprovada é intocável: texto, preço, selo e assinatura
dentro dela não mudam.

## Regras que não se negociam

1. **Não invente conteúdo.** Nada de cliente, depoimento, avaliação, número, preço,
   prazo ou resultado que não esteja no roteiro ou nas imagens recebidas.
2. **Não corte texto.** Título, preço, selo "exemplo ilustrativo" e assinatura precisam
   aparecer inteiros em todos os quadros, inclusive no auge do zoom.
3. **Nada sobreposto.** Legenda animada nunca cobre título, preço, selo nem o assunto
   principal da imagem. Se não couber, reposicione a legenda — nunca encolha o assunto.
4. **Primeiro quadro é a capa.** O vídeo abre na imagem mais forte, já legível, sem
   fade a partir do preto, sem logo, sem tela de abertura. Os 3 primeiros segundos
   decidem se a pessoa fica.
5. **Confira olhando, não confiando.** Render concluído sem erro não prova nada.
   Extraia quadros do arquivo final e olhe um a um antes de entregar.

## Antes de montar: trave o plano

Defina e anote antes de escrever qualquer código:

- Formato: **1080x1920, 30 fps, MP4 (H.264 + AAC)**.
- Lista de cenas na ordem dos arquivos numerados, com duração de cada uma.
- Texto exato da legenda de cada cena, copiado do roteiro recebido.
- CTA único do fecho e quanto tempo ele segura na tela (mínimo 1 segundo parado).
- Se as imagens vierem em resolução menor (ex.: 941x1672), amplie para 1080x1920
  mantendo a proporção, sem cortar as bordas. Se sobrar faixa, preencha com a cor
  dominante da própria imagem ou com cópia desfocada dela — nunca estique a imagem.

## Ritmo e duração das cenas

- Cena de imagem estática com legenda: **3,5 a 5 segundos**. Menos que isso não dá
  para ler; mais que isso a imagem "morre" na tela.
- Varie: cenas de leitura densa (preço, lista) seguram mais; cenas de impacto
  (capa, fecho) podem ser mais curtas. Ritmo igual em todas as cenas vira metrônomo.
- Nunca corte no meio de uma palavra da legenda. A troca de cena acontece depois que
  a última palavra da cena anterior apareceu e respirou pelo menos 0,3s.
- Se houver narração, a duração da cena segue a fala, não o contrário.

## Movimento de cada cena (o padrão que funciona)

Para cada imagem, nesta ordem:

1. **Entrada (0,25–0,35s):** a imagem entra com fade rápido e sobe cerca de 40px
   (ou desliza 30px na horizontal, alternando a direção entre cenas para não repetir).
   Curva suave de saída (ease-out). Nada de bounce, giro ou efeito chamativo.
2. **Push-in contínuo:** zoom lento e constante de **100% para 103–105%** ao longo de
   toda a cena, centrado no assunto principal da imagem, não no centro geométrico.
   Antes de aplicar, confira onde estão título, preço e selo: se algum estiver perto
   da borda, reduza o zoom dessa cena (101–102%) ou desloque o centro do zoom para
   o lado oposto. Zoom que corta texto reprova a cena.
3. **Saída (0,2s):** crossfade curto para a próxima cena. Sem preto entre cenas,
   sem flash, sem transição de "apresentação de slides".

Toda animação tem função: orientar (entrada), manter atenção (push-in) ou fechar
(pulso do CTA). Animação decorativa sem função sai.

## Legenda palavra por palavra

- **Uma palavra de cada vez entrando, frase montando na tela.** Agrupe a exibição em
  blocos de 3 a 5 palavras por linha, no máximo 2 linhas visíveis.
- Ritmo: distribua as palavras da cena de forma proporcional ao tempo da cena,
  começando 0,3s após a entrada da imagem e terminando 0,4s antes da saída.
  Se houver narração com tempos por palavra, sincronize na sílaba — nunca divida
  a frase em tempos iguais fingindo sincronia com a voz.
- Estilo: fonte sans-serif pesada (bold/extrabold), branca, com fundo preto
  semitransparente atrás do bloco ou contorno/sombra forte. Tamanho grande o
  bastante para ler no celular com brilho baixo: em 1080 de largura, corpo de
  **52–64px** é o ponto de partida.
- Palavra nova entra com leve escala (pop de 0,08s). A palavra atual pode ganhar
  destaque de cor (ex.: dourado da identidade) sem pintar a frase inteira.
- **Posição:** faixa inferior segura, acima da zona que a plataforma cobre.
  Em 1080x1920, mantenha a legenda entre **y=1180 e y=1440** (nunca abaixo de
  1459, onde ficam nome, legenda do post e barra de áudio; nunca à direita de
  x=896, onde fica a coluna de curtir/comentar/compartilhar). Margem esquerda
  mínima de 48px e direita de 190px.
- Se a imagem já tiver texto importante nessa faixa (preço, selo), suba a legenda
  para a faixa livre mais próxima — a regra de não sobrepor vence a posição padrão.

## Margens seguras do Reels (1080x1920)

- **Topo 0–269px:** coberto por abas/busca. Nada importante ali.
- **Base 1459–1920px:** coberto por nome da conta, legenda do post e áudio.
- **Direita 896–1080px:** coluna de ações. Nada importante ali.
- Título e assunto principal das imagens já nascem dentro da área segura; seu
  zoom e sua legenda é que não podem empurrá-los para fora dela.

## Fecho e CTA

- Última cena segura o CTA legível por pelo menos **1 segundo parado** no fim.
- Um pulso discreto de escala (100% → 103% → 100%, duas vezes) no título do CTA
  é permitido; mais que isso vira desespero visual.
- CTA único. Não empilhe "segue, comenta, salva e compartilha" na mesma tela.

## Ferramenta de montagem

Prefira montagem programática determinística, nesta ordem de preferência:

1. **Remotion** (React): uma composição 1080x1920, uma sequência por cena,
   animação dirigida por quadro (frame), legenda como dado com tempos
   (`{ text, startMs, endMs }` por palavra). Determinístico: o preview é o render.
2. **FFmpeg** com zoompan + crossfade (xfade) + legenda queimada via ASS com as
   margens seguras acima, quando Remotion não estiver disponível. Confira se o
   FFmpeg local tem libass antes de tentar queimar legenda; sem libass, entregue
   também o arquivo de legenda separado.
3. HTML + GSAP timeline só se as opções acima não existirem no ambiente.

Em qualquer ferramenta: tempos em segundos com uma casa decimal, easing suave
(ease-out nas entradas), nada de animação aleatória.

## Verificação antes de entregar (obrigatória)

1. Renderize e depois **extraia quadros do MP4 final**: primeiro quadro, meio de
   cada cena, cada transição e último quadro. Monte uma contact sheet.
2. Olhe quadro a quadro e confira:
   - [ ] Nenhum título, preço, selo ou assinatura cortado — inclusive no zoom máximo.
   - [ ] Legenda legível, sem cobrir texto da imagem, dentro da faixa segura.
   - [ ] Português da legenda idêntico ao roteiro recebido, sem palavra trocada.
   - [ ] Nenhum quadro preto, congelado por engano ou com imagem errada na cena.
   - [ ] Capa (primeiro quadro) legível na grade do perfil, em tamanho pequeno.
   - [ ] CTA final inteiro e parado por pelo menos 1 segundo.
3. Confira o arquivo: 1080x1920, duração total igual à soma das cenas (±0,5s),
   30 fps, áudio presente se o roteiro pedir (mesmo que seja trilha/silêncio
   intencional, declare qual é).
4. Achou defeito? Corrija a cena e re-renderize. Não entregue com defeito conhecido
   nem "quase pronto". Se algo não puder ser corrigido, declare exatamente o quê.

## Entrega

- `video-final.mp4` (1080x1920) e a capa (primeira imagem, ou quadro dela).
- Contact sheet dos quadros verificados, para o dono conferir sem abrir o vídeo.
- Uma linha de relatório: duração, resolução, cenas, e qualquer ressalva real
  (ex.: sem narração, legenda sincronizada por proporção e não por voz).

## De onde veio cada técnica (acervo do dono)

Esta skill combina técnicas garimpadas das skills já instaladas no acervo dele:

- `remotion_video` e `remotion_create` — composição, sequências, animação por
  quadro e render determinístico no Remotion.
- `affaanm_remotion_video_creation` — regras de imagens, timing/easing, texto e
  legendas estilo TikTok no Remotion.
- `remotion_captions` — legenda como dado tipado `{ text, startMs, endMs }`.
- `sickn33_caption_animation` — palavra por palavra com pop e destaque da palavra
  ativa; legibilidade acima de estilo.
- `sickn33_shorts_safezone_ass_caption_engine` — matemática das margens seguras
  1080x1920 e legenda ASS fora das zonas da interface.
- `skillmedev_social_video_formatter` — primeiro quadro como capa, áreas seguras
  por plataforma e formato que pousa no feed.
- `mayurrathi_video_studio` e `mayurrathi_reel_director` — pipeline de Reels 9:16
  com verificação em duas camadas antes de entregar.
- `mayurrathi_pacing` — ritmo de corte variado, gancho nos 3 primeiros segundos,
  nunca cortar no meio da palavra.
- `jeffreytse_apply_motion_design` — toda animação com função, duração contida,
  easing com propósito.
- `gsap_timeline` — coreografia de timeline quando a montagem é em HTML/GSAP.
- `direcao-de-arte` — olhar o resultado em captura real e corrigir antes de
  entregar; nada de visual genérico de IA.
