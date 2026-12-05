# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React + Next.js (escolha do usuário). Auto-hospedado numa VM própria no servidor Proxmox do usuário; não usa Vercel nem nuvem gerenciada.

## Users

Um time pequeno (até ~15 pessoas) e o próprio dono do produto, que é o administrador. Usam o DEVHub no dia a dia de trabalho para ferramentas de desenvolvimento e também para a vida social do time: avaliar onde almoçaram, ver quanto falta para o próximo feriado, saber quem está de férias e acompanhar notícias.

Algumas páginas também podem ser abertas por visitantes sem login, se o administrador liberar.

## Product Purpose

Um hub interno que junta, num só lugar, várias ferramentas do time: de desenvolvimento, de lazer e diversão, e de notícias. O sucesso é o time abrir o DEVHub por hábito: para registrar e consultar avaliações, planejar folgas e eventos e se informar. Novas ferramentas entram com o tempo sem que o hub perca a coerência.

## Positioning

É feito para este time e configurado por ele. Os rankings, os critérios de pontuação, o calendário e as permissões são definidos dentro da própria plataforma, não vêm fixos de um produto genérico. O calendário parte dos feriados de São Paulo capital.

## Operating Context

- Uso diário no trabalho, em pt-BR, por colegas que se conhecem.
- Rituais do time: almoço em grupo seguido de avaliação do lugar; planejamento de férias e eventos; contagem regressiva para feriados.
- Acesso pela rede onde a VM no Proxmox estiver exposta (detalhes de rede ainda em aberto).

## Capabilities and Constraints

**Conta e acesso**
- Cadastro de usuários com autenticação MFA.
- Perfis de acesso: o administrador define, para cada página, o que cada perfil pode fazer (ver, criar, editar, configurar).
- Páginas podem ser liberadas para acesso público, sem login, a critério do administrador.

**Rankings**
- Vários rankings, não só um. O primeiro caso é avaliar os lugares onde o time almoça; outros temas virão.
- Os critérios e pesos de pontuação são configurados na plataforma, por ranking.

**Calendário e feriados**
- Lista todos os feriados de São Paulo capital (nacionais, estaduais e municipais) com contagem de dias até cada um.
- Permite adicionar marcações próprias: férias gerais, férias de cada membro, eventos especiais e outros tipos.

**Notícias**
- Uma página com as principais notícias de desenvolvimento, IA, negócios, futebol e jogos.
- Ainda em aberto: fontes, frequência de atualização e se o usuário pode filtrar ou personalizar os temas.

**Extensibilidade**
- O hub deve aceitar novas ferramentas (desenvolvimento, lazer, diversão) sem redesenho da navegação.

**Decisões em aberto**
- Provedor de autenticação e método de MFA (TOTP, e-mail etc.).
- Banco de dados e persistência.
- Exposição de rede da VM e domínio.
- Lista das ferramentas de desenvolvimento além das páginas acima.

## Brand Commitments

Nome: **DEVHub**. Interface somente em pt-BR. Ainda não há logo, voz definida nem outros ativos de marca.

Compromissos visuais definidos pelo usuário (vinculantes):
- **Somente dark mode.** É uma das maiores premissas do produto; não haverá tema claro.
- **O núcleo do DEVHub é roxo.** A identidade principal (estrutura, marca, ação primária) é em tons de roxo. Azul, amarelo, verde e vermelho também fazem parte da paleta, como cores de apoio.

## Evidence on Hand

Nenhum ativo ainda: o repositório está vazio. Não há avaliações, rankings, membros, fotos de restaurantes nem fontes de notícias reais. Trabalho futuro não deve inventar nomes de membros, restaurantes ou notas como se fossem dados reais; conteúdo de exemplo deve ser marcado como exemplo.

## Product Principles

1. **O time configura, a plataforma obedece.** Rankings, critérios, marcações e permissões são dados editáveis, não código fixo.
2. **Um hub, muitas ferramentas.** Cada ferramenta nova encaixa na mesma estrutura de navegação, permissões e linguagem.
3. **Rápido de consultar, rápido de registrar.** Avaliar um almoço ou marcar férias deve levar segundos.
4. **Privado por padrão, público por escolha.** Toda página exige login, a menos que o administrador a libere.
5. **Trabalho e lazer convivem.** Ferramentas sérias e páginas de diversão dividem o espaço sem que uma descaracterize a outra.

## Accessibility & Inclusion

Nenhum requisito específico do time foi informado; aplica-se WCAG 2.2 AA como piso.
