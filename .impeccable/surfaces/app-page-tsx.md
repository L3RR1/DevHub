---
version: 1
slug: "app-page-tsx"
primary_target: "app/page.tsx"
related_targets: []
---

## Scope

Home do DEVHub (`app/page.tsx`), modo Operate. Primeira superfície do produto; define o mundo visual de todo o hub.

## Audience and task

Time de até ~15 pessoas, em pt-BR. Abrem a home várias vezes por dia para: ver o ranking do almoço e avaliar o lugar de hoje, ver quanto falta para o próximo feriado de SP capital e quem está de férias, passar os olhos nas notícias e pular para outra ferramenta. Estados importantes: lugar ainda sem avaliação, fontes de notícia ainda não configuradas, página pública versus privada.

## Constraints

Sem dados reais ainda: restaurantes e marcações são de exemplo e precisam estar rotulados como tal. Os feriados são calculados de verdade (nacionais, SP estadual e SP capital). Notícias não têm fonte: mostrar o estado vazio honesto.

## Adaptações aplicadas no build (valores que passam a valer)

- Vermelho do calendário #C81F36 (contrato: #D7263D): texto secundário #FFEDF0 a 13px dá 5,0:1 em #C81F36 e só 4,3:1 em #D7263D.
- Texto em Barlow (contrato: fonte de sistema): faz par com a Barlow Condensed dos números e evita a fonte de sistema como voz do produto.
- Fundo #EFF2EE, neutro levemente esverdeado (contrato: cinza frio): afinado com o trilho verde.
- Ouro #F2B705 / #FFF3CC só para a figurinha do líder (a "brilhante" do álbum), separado do amarelo #FFCF33 das ferramentas, da seleção e do foco.
- Cada seção tem cabeçalho de página na sua cor: ranking verde, notícias azul, calendário vermelho (bloco da contagem).
- Contador do álbum ("5 de 6 figurinhas coladas") no cabeçalho do ranking.

## Retema: somente dark, núcleo roxo (compromisso do usuário em PRODUCT.md)

Substitui os valores claros acima e no OWN-WORLD: fundo #110F18, painéis #1A1724, figurinhas #231F31; trilho roxo #24114F com item ativo e ação primária roxo #6D3FF0; marca lilás #BBA3FF; seções mantêm verde, vermelho e azul (#2F55D4) saturados nos cabeçalhos, com variantes -texto claras para texto sobre o escuro. Valores canônicos em DESIGN.md.

## Direction contract

THESIS: o hub é um álbum de figurinhas do time; cada ferramenta é uma seção colorida do álbum e cada lugar, data ou pessoa é uma figurinha numerada. Recusa o painel padrão de cartões cinza com um acento azul.

OWN-WORLD: trilho lateral verde-álbum escuro (#0B3D2E); fundo de conteúdo cinza frio quase branco; cada seção tem uma cor de página de álbum (rankings verde #0E7A4B, calendário vermelho #D7263D, notícias azul #1B3A8C, ferramentas amarelo #FFCF33). Números condensados e pesados (Barlow Condensed) para posições, pontos e contagens; texto em fonte de sistema. Cartões brancos com cantos de 6px.

STORY: o visitante entende de relance quem lidera o ranking do almoço, quantos dias faltam para o próximo feriado e o que está marcado no calendário; avalia o almoço de hoje ou abre outra ferramenta em um clique.

FIRST VIEWPORT: à esquerda, trilho de navegação de 240px com as seções e suas cores. No topo, saudação, data de hoje e botão primário "Avaliar almoço". Abaixo, uma grade de 12 colunas: à esquerda (7 col), o ranking do almoço como fileira de figurinhas numeradas, com o líder destacado e uma figurinha vazia para o lugar ainda sem nota; à direita (5 col), a contagem regressiva do próximo feriado em número condensado grande, seguida dos próximos feriados e marcações. Faixa inferior: notícias, em estado vazio com os cinco temas.

FORM: álbum de figurinhas de Copa, candidato 7 da lista ordenada, seed:25ba079a80f1ac79.

SIGNATURE: item de ranking como figurinha: número no canto em tipo condensado, faixa da cor da seção e estado "falta colar" (contorno tracejado, só o número) para quem ainda não foi avaliado.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
