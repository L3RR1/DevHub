---
name: DEVHub
description: O hub de ferramentas do time, montado como um álbum de figurinhas.
colors:
  roxo: "#6d3ff0"
  roxo-hover: "#7a4ff5"
  roxo-texto: "#bba3ff"
  roxo-tinta: "#2a1c50"
  trilho: "#24114f"
  trilho-hover: "#331a6e"
  trilho-ativo: "#6d3ff0"
  trilho-texto: "#efe9ff"
  trilho-texto-2: "#c3b4ef"
  verde: "#0e7a4b"
  verde-texto: "#62d6a0"
  verde-tinta: "#10291f"
  verde-sobre: "#e4f4ea"
  vermelho: "#c81f36"
  vermelho-texto: "#ff8e9c"
  vermelho-tinta: "#351219"
  vermelho-sobre: "#ffedf0"
  azul: "#2f55d4"
  azul-texto: "#a2b7ff"
  azul-tinta: "#161f45"
  azul-sobre: "#e6ebfa"
  amarelo: "#ffcf33"
  amarelo-texto: "#ffda66"
  amarelo-tinta: "#332a0c"
  ouro: "#f2b705"
  ouro-tinta: "#2a2210"
  ouro-filete: "#4d3f16"
  sobre-ouro: "#1a1405"
  fundo: "#110f18"
  papel: "#1a1724"
  papel-2: "#231f31"
  borda: "#2e2a3e"
  borda-forte: "#4a4262"
  borda-figurinha: "#3b3550"
  tinta: "#f2eff9"
  tinta-2: "#bcb5cf"
  tinta-3: "#948ca9"
  sobre-cor: "#ffffff"
typography:
  numeral-display:
    fontFamily: "Barlow Condensed, sans-serif"
    fontSize: "5.5rem"
    fontWeight: 700
    lineHeight: 0.95
    letterSpacing: "-0.02em"
  numeral-display-mobile:
    fontFamily: "Barlow Condensed, sans-serif"
    fontSize: "4.5rem"
    fontWeight: 700
    lineHeight: 0.95
    letterSpacing: "-0.02em"
  numeral-lg:
    fontFamily: "Barlow Condensed, sans-serif"
    fontSize: "2.75rem"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.01em"
  numeral-lider:
    fontFamily: "Barlow Condensed, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 700
    lineHeight: 1
  numeral:
    fontFamily: "Barlow Condensed, sans-serif"
    fontSize: "1.625rem"
    fontWeight: 700
    lineHeight: 1
  numeral-sm:
    fontFamily: "Barlow Condensed, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 700
    lineHeight: 1.1
  marca:
    fontFamily: "Barlow Condensed, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    letterSpacing: "0.01em"
  headline:
    fontFamily: "Barlow, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Barlow, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.15
  title-sm:
    fontFamily: "Barlow, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 600
    lineHeight: 1.15
  nome:
    fontFamily: "Barlow, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.25
  body:
    fontFamily: "Barlow, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "\"tnum\" 1"
  label:
    fontFamily: "Barlow, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1.5
  label-xs:
    fontFamily: "Barlow, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.1
  codigo:
    fontFamily: "ui-monospace, Cascadia Mono, Consolas, monospace"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0.04em"
rounded:
  pequeno: "4px"
  raio: "6px"
  pilula: "999px"
spacing:
  e-1: "4px"
  e-2: "8px"
  e-3: "12px"
  e-4: "16px"
  e-5: "24px"
  e-6: "32px"
  e-7: "48px"
components:
  button-primary:
    backgroundColor: "{colors.roxo}"
    textColor: "{colors.sobre-cor}"
    typography: "{typography.body}"
    rounded: "{rounded.raio}"
    padding: "0 16px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.roxo-hover}"
    textColor: "{colors.sobre-cor}"
  button-secondary:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.raio}"
    padding: "0 16px"
    height: "40px"
  button-secondary-hover:
    backgroundColor: "{colors.papel-2}"
    textColor: "{colors.tinta}"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.verde-texto}"
    typography: "{typography.label}"
    rounded: "{rounded.raio}"
    padding: "0 12px"
    height: "34px"
  button-outline-hover:
    backgroundColor: "{colors.papel-2}"
  link-secao:
    backgroundColor: "transparent"
    textColor: "{colors.roxo-texto}"
    typography: "{typography.body}"
  page-header-rankings:
    backgroundColor: "{colors.verde}"
    textColor: "{colors.sobre-cor}"
    typography: "{typography.title}"
    padding: "16px 24px"
  page-header-noticias:
    backgroundColor: "{colors.azul}"
    textColor: "{colors.sobre-cor}"
    typography: "{typography.title}"
    padding: "16px 24px"
  countdown-calendario:
    backgroundColor: "{colors.vermelho}"
    textColor: "{colors.sobre-cor}"
    typography: "{typography.numeral-display}"
    padding: "24px"
  panel:
    backgroundColor: "{colors.papel}"
    rounded: "{rounded.raio}"
  sticker:
    backgroundColor: "{colors.papel-2}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.raio}"
  sticker-band:
    backgroundColor: "{colors.verde}"
    textColor: "{colors.sobre-cor}"
    typography: "{typography.label-xs}"
    height: "30px"
  sticker-number:
    backgroundColor: "{colors.papel-2}"
    textColor: "{colors.verde-texto}"
    typography: "{typography.numeral}"
    width: "38px"
    height: "38px"
  sticker-leader:
    backgroundColor: "{colors.ouro-tinta}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.raio}"
  sticker-leader-number:
    backgroundColor: "{colors.ouro}"
    textColor: "{colors.sobre-ouro}"
    typography: "{typography.numeral-lider}"
    width: "52px"
    height: "56px"
  sticker-empty:
    backgroundColor: "transparent"
    textColor: "{colors.tinta-3}"
    rounded: "{rounded.raio}"
    padding: "12px"
  date-chip-feriado:
    backgroundColor: "{colors.vermelho-tinta}"
    textColor: "{colors.vermelho-texto}"
    rounded: "{rounded.pequeno}"
    width: "46px"
  date-chip-evento:
    backgroundColor: "{colors.azul-tinta}"
    textColor: "{colors.azul-texto}"
    rounded: "{rounded.pequeno}"
    width: "46px"
  date-chip-ferias-membro:
    backgroundColor: "{colors.amarelo-tinta}"
    textColor: "{colors.amarelo-texto}"
    rounded: "{rounded.pequeno}"
    width: "46px"
  date-chip-ferias-geral:
    backgroundColor: "{colors.verde-tinta}"
    textColor: "{colors.verde-texto}"
    rounded: "{rounded.pequeno}"
    width: "46px"
  badge-exemplo:
    backgroundColor: "{colors.amarelo-tinta}"
    textColor: "{colors.amarelo-texto}"
    typography: "{typography.label-xs}"
    rounded: "{rounded.pequeno}"
    padding: "2px 8px"
  chip-tema:
    backgroundColor: "{colors.azul-tinta}"
    textColor: "{colors.azul-texto}"
    rounded: "{rounded.pilula}"
    padding: "2px 12px"
  pill-acesso:
    backgroundColor: "transparent"
    textColor: "{colors.tinta-2}"
    typography: "{typography.label}"
    rounded: "{rounded.pilula}"
    padding: "1px 8px"
  rail:
    backgroundColor: "{colors.trilho}"
    textColor: "{colors.trilho-texto}"
    width: "240px"
    padding: "24px 12px"
  rail-item:
    backgroundColor: "transparent"
    textColor: "{colors.trilho-texto-2}"
    rounded: "{rounded.raio}"
    padding: "8px 12px"
    height: "40px"
  rail-item-hover:
    backgroundColor: "{colors.trilho-hover}"
    textColor: "{colors.trilho-texto}"
  rail-item-active:
    backgroundColor: "{colors.trilho-ativo}"
    textColor: "{colors.trilho-texto}"
  avatar:
    backgroundColor: "{colors.roxo}"
    textColor: "{colors.sobre-cor}"
    rounded: "{rounded.pilula}"
    size: "34px"
---

# Design System: DEVHub

## Overview

**Creative North Star: "O Álbum do Time"**

O DEVHub é um álbum de figurinhas de Copa do time, impresso no escuro. A capa é o trilho lateral roxo-profundo, e o roxo é o núcleo do produto: estrutura, marca e ação primária. Cada ferramenta é uma seção do álbum com a sua cor de página (rankings verde, calendário vermelho, notícias azul, ferramentas amarelo); cada lugar, data ou pessoa é uma figurinha numerada que vai sendo colada. O sistema recusa o painel genérico de cartões cinza com um único acento azul: o roxo segura a casa, e as cores de página identificam a seção, não decoram.

O álbum vive dentro de uma interface de uso diário, em modo Operate e somente em tema escuro. Os controles são padrão (botões, links, listas) e a densidade é de ferramenta de trabalho: painéis em papel violeta-escuro sobre um fundo quase preto arroxeado, figurinhas um degrau mais claras, cantos de 6px, sombras curtas com um brilho fino no topo. A personalidade fica concentrada em poucos lugares bem definidos: a capa roxa, o cabeçalho colorido de cada página, a anatomia da figurinha, os números condensados e um único momento de movimento, o "colar".

Conteúdo de exemplo nunca se passa por dado real: todo bloco com dados de exemplo leva o selo amarelo "Dados de exemplo" (ou "Marcações de exemplo"). Estados vazios são honestos e mostram o que falta, como a figurinha tracejada que ainda falta colar.

**Key Characteristics:**
- Somente tema escuro: um único conjunto de tokens, sem tema claro.
- Trilho lateral roxo fixo como capa do álbum, com a marca lilás e o ícone de cada seção na cor da sua página.
- Roxo como núcleo: capa, marca, avatar, item ativo, botão primário, links e seleção.
- Cada seção abre com um cabeçalho de página na sua cor, em bloco cheio com texto branco.
- Figurinha com faixa da cor da seção, número sentado no canto, corpo e rodapé.
- Ouro reservado à figurinha do líder; espaço tracejado "falta colar" só com o número.
- Números condensados e pesados (Barlow Condensed) para posições, pontos, contagens e datas.
- Um só movimento de assinatura: a figurinha "colando" ao entrar, desligado com movimento reduzido.

## Colors

Paleta de álbum no escuro: uma capa roxa que é o núcleo da marca, superfícies violeta-escuras em três degraus e quatro cores de página de apoio, cada uma presa a uma seção.

### Primary
- **Roxo Núcleo** (roxo): a ação primária do hub (botão "Avaliar almoço"), o avatar, a seleção de texto e o item ativo do trilho (trilho-ativo tem o mesmo valor). Texto sobre-cor (branco) sobre ele. Roxo Aceso (roxo-hover) é o hover do botão primário, um passo mais claro.
- **Lilás** (roxo-texto): o roxo legível sobre o escuro. Links de seção ("Ver todos os rankings", "Abrir calendário"), a figurinha da marca no trilho e o cursor de texto (caret-color). Roxo-tinta é o fundo roxo de baixa luz, reservado a superfícies tingidas de roxo.
- **Capa Roxa** (trilho): o trilho lateral inteiro e a cor do recorte da marca e de theme-color do navegador. Trilho-hover marca o hover e o filete acima do usuário; trilho-ativo marca a página atual; trilho-texto e trilho-texto-2 são o texto principal e secundário sobre a capa.

### Secondary
- **Verde Gramado** (verde): página de rankings. Cabeçalho de página e faixa das figurinhas, com texto sobre-cor e subtítulo em verde-sobre. Verde-texto é o verde legível no escuro: número da figurinha comum, botão de contorno, "Cadastrar lugar", ícone de Rankings no trilho e texto do chip de férias gerais sobre verde-tinta.
- **Vermelho Feriado** (vermelho): página do calendário, como o bloco cheio da contagem regressiva do próximo feriado, com texto secundário em vermelho-sobre. Vermelho-texto sobre vermelho-tinta é o chip de feriado; vermelho-texto também é o ícone de Calendário no trilho.
- **Azul Banca** (azul): página de notícias, no cabeçalho de página com subtítulo em azul-sobre. Azul-texto sobre azul-tinta são os chips de tema e o chip de evento; azul-texto também é o ícone de Notícias no trilho.

### Tertiary
- **Amarelo Figurinha** (amarelo): cor das ferramentas e cor de atenção do sistema: ícone de Ferramentas no trilho e anel de foco. Amarelo-texto sobre amarelo-tinta é o selo de dados de exemplo e o chip de férias de membro.
- **Ouro Brilhante** (ouro, ouro-tinta, ouro-filete, sobre-ouro): exclusivo da figurinha do líder: borda de 2px e chip do número em ouro com número em sobre-ouro, corpo em ouro-tinta, filetes dos critérios em ouro-filete.

### Neutral
- **Fundo Noite** (fundo): o chão de toda a aplicação.
- **Papel** (papel): painéis e botão secundário, um degrau acima do fundo.
- **Papel da Figurinha** (papel-2): figurinhas, chip do número da figurinha comum e hover dos botões secundário e de contorno; o degrau mais alto.
- **Bordas** (borda, borda-forte, borda-figurinha): borda contorna painéis e separa linhas da agenda; borda-figurinha contorna a figurinha em repouso; borda-forte contorna botões secundários e a pílula de acesso, desenha o tracejado das figurinhas vazias, a borda da figurinha em hover e a barra de rolagem.
- **Tinta** (tinta, tinta-2, tinta-3): texto principal; texto secundário e metadados; número da figurinha vazia e hover de bordas.
- **Sobre Cor** (sobre-cor): texto branco sobre qualquer bloco cheio (roxo, verde, vermelho, azul) e na seleção.

### Named Rules
**The Núcleo Roxo Rule.** O roxo é o núcleo do DEVHub: estrutura (trilho), marca, avatar, item ativo, ação primária, links e seleção. Verde, vermelho, azul e amarelo são cores de apoio e nunca tomam o lugar do roxo na ação primária ou na estrutura; o roxo, por sua vez, nunca vira cor de página de uma seção.

**The Somente Escuro Rule.** O DEVHub só tem tema escuro. Há um único conjunto de tokens em `:root`, com `color-scheme: dark` e theme-color igual a trilho; nada de tokens claros, de ramo `prefers-color-scheme: light` ou de alternador de tema. Profundidade se faz por degraus: fundo, papel, papel-2.

**The Cor de Página Rule.** Cada cor de seção pertence a uma ferramenta e só a ela: verde para rankings, vermelho para calendário, azul para notícias, amarelo para ferramentas. Uma ferramenta nova recebe a sua própria cor de página; não pega emprestada a de outra. Texto colorido sobre o escuro usa a variante -texto da seção, nunca a cor cheia.

**The Ouro Único Rule.** O ouro marca apenas a figurinha do líder. Nunca é usado como amarelo genérico, foco, selo ou destaque; o amarelo das ferramentas é outra cor (amarelo) e os dois não se trocam.

**The Selo de Exemplo Rule.** Todo bloco com dados que não são reais leva o selo em amarelo-tinta com amarelo-texto, no cabeçalho da seção.

## Typography

**Display Font:** Barlow Condensed 600/700 (com sans-serif), via next/font como `--font-numero`
**Body Font:** Barlow 400/500/600 (com system-ui, sans-serif), via next/font como `--font-texto`

**Character:** Barlow e Barlow Condensed são a mesma família em duas larguras: o texto é limpo e de uso diário, e os números ganham o peso compacto de um número de camisa ou de figurinha. Todo o corpo usa algarismos tabulares.

### Hierarchy
- **Numeral Display** (700, 5.5rem, 0.95): o número da contagem regressiva do feriado. A unidade ("dias") vai em 1.75rem ao lado.
- **Numeral Display Mobile** (700, 4.5rem, 0.95): a mesma contagem abaixo de 640px.
- **Numeral Grande** (700, 2.75rem, 1): pontos do líder.
- **Numeral Líder** (700, 2.25rem, 1): número da figurinha do líder.
- **Numeral** (700, 1.625rem, 1): número da figurinha no canto e da figurinha vazia.
- **Numeral Pequeno** (700, 1.375rem, 1.1): pontos das figurinhas comuns e o dia nos chips de data. O contador "5 de 6" usa o tamanho de Title (1.25rem).
- **Marca** (700, 1.5rem, 0.01em): a palavra DEVHub no trilho.
- **Headline** (600, 1.75rem, 1.15, -0.01em): saudação no topo da página.
- **Title** (600, 1.25rem, 1.15): título no cabeçalho de página colorido, nome do feriado e nome do líder.
- **Title Pequeno** (600, 1.0625rem): títulos de bloco dentro de um painel, como "Agenda do time".
- **Nome** (600, 1rem, 1.25): nome na figurinha comum e na figurinha vazia.
- **Body** (400, 0.9375rem, 1.5): texto corrido. Textos explicativos limitados a 60ch.
- **Label** (500–600, 0.8125rem): metadados, rodapés de figurinha, subtítulos, pílulas e chips.
- **Label Mínimo** (600, 0.75rem): texto da faixa da figurinha, selos e mês nos chips de data.

### Named Rules
**The Número Condensado Rule.** Posições, pontos, contagens e dias são sempre Barlow Condensed 700. A unidade ao lado do número ("pontos", "dias") volta para Barlow em tamanho de label, cor tinta-2.

**The Sem Sobrelinha Rule.** Títulos não ganham sobrelinha nem rótulo em caixa alta acima deles; o cabeçalho de página colorido já diz de que seção se trata.

## Layout

Estrutura em casca: trilho fixo de 240px à esquerda, com altura da janela, e área principal flexível com largura máxima de 1360px e respiro de 32px (48px no pé). O topo traz saudação, data e pílula de acesso à esquerda e as ações à direita, alinhadas pela base.

O conteúdo usa uma grade de 12 colunas com 24px de vão: ranking em 7 colunas, calendário em 5 colunas ocupando duas linhas, notícias em 7 colunas abaixo do ranking. Dentro do ranking, o álbum é uma grade de 3 colunas (1.15fr 1fr 1fr) com vão de 12px; o líder ocupa duas linhas.

O espaçamento segue a escala de base 4px (e-1 a e-7). O padrão é 24px dentro de painéis, 12px entre figurinhas e entre linhas da agenda, 16px de respiro vertical no cabeçalho de página.

Responsivo:
- Até 1180px: as três seções passam a ocupar as 12 colunas, empilhadas.
- Até 900px: o trilho roxo vira uma barra superior fixa (sticky), horizontal, com padding de 8px 12px, rolagem lateral e um degradê sticky para o roxo do trilho na borda direita (a barra nunca fica transparente); o grupo Administração e o usuário somem; o respiro da área principal cai para 24px/16px.
- Até 640px: o álbum passa a 2 colunas, o líder ocupa a linha inteira, os critérios do líder viram duas colunas, as ações do topo se dividem a largura e a contagem cai para Numeral Display Mobile.

## Elevation & Depth

Sistema quase plano, em degraus tonais. No escuro, a profundidade vem primeiro da luz da superfície: fundo, papel (painéis) e papel-2 (figurinhas), cada um um passo mais claro. A sombra é reservada a objetos que se pegam com a mão: figurinhas e o botão primário. Toda sombra leva um brilho interno de 1px no topo, que desenha a borda de cima contra o escuro. A figurinha sobe 2px, troca a borda por borda-forte e ganha a sombra elevada no hover e no foco, como se fosse descolada da página.

### Shadow Vocabulary
- **Sombra** (`box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04), 0 1px 2px rgba(0, 0, 0, 0.35), 0 6px 16px -6px rgba(0, 0, 0, 0.55)`): figurinhas em repouso e botão primário.
- **Sombra Elevada** (`box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06), 0 2px 4px rgba(0, 0, 0, 0.4), 0 16px 30px -10px rgba(0, 0, 0, 0.7)`): figurinha em hover ou foco, junto com `translateY(-2px)`.

### Named Rules
**The Figurinha Tem Volume Rule.** Só a figurinha e o botão primário têm sombra. Painéis, cabeçalhos de página, chips e botões secundários ficam planos.

## Shapes

Cantos suaves e consistentes: 6px (raio) para painéis, figurinhas, botões e itens do trilho; 4px (pequeno) para chips de data, selos, o chip do número e o anel de foco; pílula (999px) só para a pílula de acesso e os chips de tema; círculo para o avatar. Os painéis cortam o conteúdo (overflow hidden), então o cabeçalho de página colorido herda os cantos superiores do painel.

O chip do número da figurinha é um quadrado com apenas o canto inferior direito arredondado, encaixado no canto superior esquerdo da faixa e transbordando 8px para baixo (16px no líder): parece sentado sobre a figurinha. A figurinha vazia usa contorno tracejado de 2px em borda-forte, tanto no cartão quanto no chip do número. A marca é uma figurinha lilás (roxo-texto) levemente girada (-6°), com o recorte e o "D" na cor da capa, como uma figurinha colada torta sobre o trilho roxo.

## Components

### Buttons
Controles padrão, sólidos e diretos.
- **Shape:** cantos suaves (6px), altura mínima de 40px, padding horizontal de 16px, Barlow 600, ícone Lucide de 17px com 8px de vão.
- **Primary:** fundo roxo, texto sobre-cor, com a sombra base. Um por tela, para a ação principal (hoje, "Avaliar almoço").
- **Hover / Focus:** primário clareia para roxo-hover; transição de 160ms em ease-saida. Foco com o anel global amarelo de 3px.
- **Secondary:** fundo papel, contorno de 1px em borda-forte, texto tinta; no hover a borda vai para tinta-3 e o fundo para papel-2.
- **Contorno:** versão compacta (34px, padding 12px, label) com contorno e texto em verde-texto, para a ação dentro de uma figurinha vazia ("Ser o primeiro"); hover igual ao secundário.
- **Link de seção:** texto roxo-texto 600 sublinhado (1px, offset 3px, sublinhado a 35% da cor, cheio no hover), no pé do painel ("Ver todos os rankings", "Abrir calendário").

### Chips
- **Chip de data:** 46px de largura, 4px de canto, dia em Numeral Pequeno sobre o mês em Label Mínimo. A cor diz o tipo: feriado em vermelho-tinta, evento em azul-tinta, férias de membro em amarelo-tinta, férias gerais em verde-tinta, cada um com a variante -texto da sua seção.
- **Chip de tema:** pílula azul-tinta com texto azul-texto 600, para os temas de notícias.
- **Selo de exemplo:** retângulo de 4px em amarelo-tinta com texto amarelo-texto, 0.75rem/600, sem quebra de linha.
- **Pílula de acesso:** contorno de 1px em borda-forte, ícone de cadeado de 13px, texto tinta-2; diz se a página é privada ou pública.

### Cards / Containers
- **Corner Style:** 6px.
- **Background:** papel sobre fundo.
- **Shadow Strategy:** plano (ver Elevation & Depth).
- **Border:** 1px em borda.
- **Internal Padding:** 24px; o cabeçalho de página usa 16px 24px.

### Cabeçalho de Página
O sinal de seção do álbum. Bloco cheio na cor da seção no topo do painel, com título em Title sobre-cor, subtítulo em label na cor "sobre" da seção (verde-sobre, azul-sobre) e, à direita, contador e selo de exemplo. No calendário, o cabeçalho é o próprio bloco vermelho da contagem regressiva: rótulo "Próximo feriado", número em Numeral Display, nome do feriado em Title e data em label vermelho-sobre.

### Figurinha (signature)
A unidade do sistema. Cartão papel-2 com contorno de 1px em borda-figurinha e sombra base, em quatro partes:
1. **Faixa:** 30px de altura na cor da seção, com o tipo do item em Label Mínimo sobre-cor alinhado à direita.
2. **Número:** chip papel-2 de 38×38px sentado no canto superior esquerdo, número em Numeral verde-texto.
3. **Corpo:** nome em Nome, pontos em Numeral Pequeno com a unidade em label, 12px de padding.
4. **Rodapé:** contagem de avaliações em label tinta-2, empurrado para a base.

Variantes:
- **Líder (brilhante):** ocupa duas linhas da grade; borda de 2px em ouro, corpo em ouro-tinta, faixa de 40px, número de 52×56px em ouro com texto sobre-ouro em Numeral Líder, nome em Title, pontos em Numeral Grande e a lista de critérios com filetes em ouro-filete. No foco, o anel troca o amarelo por tinta, para não se perder contra o ouro.
- **Falta colar:** sem faixa, sem fundo, sem sombra. Contorno tracejado de 2px em borda-forte, chip do número também tracejado com número em tinta-3, nome, a frase "Falta colar" e o botão de contorno para avaliar.
- **Cadastrar:** célula plana com contorno de 1px em borda, ícone de mais e texto verde-texto centralizados, hover em verde-tinta.

**Movimento "colar":** ao entrar, cada figurinha parte de `translate(3px, 5px) rotate(-1.6deg)` e assenta em 560ms com ease-saida, em cascata de 60ms entre figurinhas. É o único movimento de assinatura do sistema e some sob `prefers-reduced-motion: reduce`.

### Agenda
Lista de linhas separadas por filete de 1px em borda: chip de data, título 600 com metadados em label tinta-2 ("Evento · sex", "Férias · até 8 de jan") e, à direita, "em N d" em label 500 tinta-2.

### Navigation
- **Trilho:** 240px, fundo trilho, sticky na altura da janela, padding 24px 12px. Marca lilás no topo, lista de seções, grupo "Administração" com rótulo em label trilho-texto-2, e o usuário no pé com avatar circular roxo de 34px (iniciais em Barlow Condensed, cor sobre-cor), separado por filete trilho-hover.
- **Itens:** 40px de altura, cantos de 6px, ícone Lucide de 18px com traço de 2px, texto trilho-texto-2 500. O ícone de cada seção usa a variante -texto da sua cor de página (verde-texto, vermelho-texto, azul-texto); Ferramentas usa amarelo; Início usa trilho-texto; os itens de administração herdam a cor do texto.
- **Hover:** fundo trilho-hover, texto trilho-texto. **Atual:** fundo trilho-ativo (roxo), texto trilho-texto 600, marcado com `aria-current="page"`.
- **Mobile (até 900px):** a capa roxa vira barra superior sticky, itens sem quebra, rolagem lateral; um degradê sticky na borda direita (de transparente para o roxo do trilho) indica que há mais itens, e a barra continua roxa sólida de ponta a ponta.

### Foco e seleção
Anel de foco global: contorno de 3px em amarelo com 2px de afastamento e cantos de 4px, em todo elemento focável; na figurinha do líder o anel passa a tinta. Seleção de texto em roxo com texto sobre-cor; cursor de texto em roxo-texto.

## Do's and Don'ts

### Do:
- **Do** tratar o roxo como núcleo: trilho, marca, avatar, item ativo, botão primário, links (roxo-texto) e seleção.
- **Do** escrever todo valor de cor como token de `:root`, em um único conjunto escuro.
- **Do** criar profundidade por degraus tonais: fundo, papel para painéis, papel-2 para figurinhas.
- **Do** abrir cada seção com o cabeçalho de página na sua cor (verde rankings, vermelho calendário, azul notícias, amarelo ferramentas) e texto sobre-cor.
- **Do** usar a variante -texto da seção para texto e ícones coloridos sobre o escuro, e a variante -tinta para fundos de chip.
- **Do** desenhar itens ordenados ou colecionáveis como figurinhas: faixa da cor da seção, número sentado no canto, corpo e rodapé.
- **Do** mostrar o item ainda sem dados como figurinha "falta colar": contorno tracejado de 2px em borda-forte, só o número e uma ação para preencher.
- **Do** usar Barlow Condensed 700 em todo número de posição, ponto, contagem e dia.
- **Do** marcar todo dado de exemplo com o selo amarelo-tinta "Dados de exemplo".
- **Do** colorir chips de data pelo tipo da marcação (feriado vermelho, evento azul, férias de membro amarelo, férias gerais verde).
- **Do** manter os controles padrão do modo Operate: botões de 40px, cantos de 6px, um único botão primário roxo por tela.
- **Do** desligar toda animação e transição sob `prefers-reduced-motion: reduce`.

### Don't:
- **Don't** criar tema claro, tokens claros ou ramo `prefers-color-scheme: light`.
- **Don't** pôr uma cor de apoio (verde, vermelho, azul, amarelo) na ação primária ou na estrutura, nem usar o roxo como cor de página de uma seção.
- **Don't** escrever hex solto em componente; toda cor sai de um token.
- **Don't** usar ouro fora da figurinha do líder, nem trocar ouro e amarelo entre si.
- **Don't** reaproveitar a cor de página de uma seção em outra ferramenta.
- **Don't** voltar ao painel genérico de cartões cinza com um único acento azul.
- **Don't** pôr sombra em painéis, cabeçalhos ou chips; o volume é só da figurinha e do botão primário.
- **Don't** criar novos momentos de movimento decorativo; o "colar" é o único.
- **Don't** apresentar nomes, notas ou marcações inventados como se fossem dados reais.
- **Don't** colocar sobrelinha ou rótulo em caixa alta acima dos títulos.
