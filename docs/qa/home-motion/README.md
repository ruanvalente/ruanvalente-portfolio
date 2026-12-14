# QA da Home: rolagem reversível (#128, parte 1)

Escopo: Home pública em `/` e `/pt-br`. Esta entrega não implementa a abertura com traço e citações, que entra no segundo PR. A prévia editorial do admin continua estática. Abertura e rolagem foram aprovadas visualmente no protótipo; os resultados abaixo referem-se ao código desta primeira parte.

## Como verificar

| Cenário | Passo | Resultado observado no build local |
| --- | --- | --- |
| Projetos em destaque, Catálogo e Experiências | Rolar devagar até o primeiro item. Continuar até o segundo e o terceiro; na sequência, subir e voltar ao mesmo ponto. | Cada item revela de acordo com a posição, não por um timer. Ao subir, os últimos itens saem primeiro. Voltando à posição anterior, o mesmo progresso é reproduzido. |
| Âncora e foco | Abrir `/pt-br#showcase-ninho` e testar navegação por Tab e o disclosure de Experiências. | O projeto apontado pela âncora e o bloco focado ficam totalmente legíveis. Os controles funcionam sem depender do movimento. |
| Acessibilidade | Alternar para movimento reduzido durante uma entrada, abrir a Home sem JS e usar a timeline a 320 px com texto a 200%. | O efeito para imediatamente; todo o conteúdo é legível sem JS. Na timeline estreita as informações continuam disponíveis sem rolagem horizontal, com disclosure nativo. |
| SEO | Comparar respostas HTML com o mesmo ambiente da base nas duas línguas. | Metadados (incluindo canonical e alternates), ordem dos títulos, idioma da página, dados estruturados, robots.txt e sitemap.xml permaneceram iguais. |

Os cenários acima foram executados em Chromium headless no Linux, desktop 1440×900 e emulação mobile 390×844. Não são testes físicos de Safari no iPhone ou Chrome no Android.

## Capturas

- [Projetos em destaque, desktop EN/claro](projetos-desktop.webp): os dois primeiros cards visíveis, com o terceiro em entrada.
- [Experiências, mobile PT-BR/escuro](experiencias-mobile.webp): linha do tempo em coluna única durante a passagem dos cards.
- As gravações entregues na conversa mostram a descida e a volta nos dois tamanhos. Nenhuma captura vem de uma sessão autenticada do admin.

## Orçamento e regressão

Base local: `ee412246cc65ead8e5204a7c6d86257ffc0f36d6`. JS inicial nas duas rotas: **244.472 → 242.940 B** (−1.532 B; limite de 250.000 B). A Home não ganhou dependência nem Three.js. O CSS afeta só opacidade e deslocamento visual; as posições de leitura e o layout são preservados.

Reproduzir com `bun run build`, `bun run budget:check` e `bun run test:e2e`. Os cenários de rolagem reversível estão em [home-motion.e2e.ts](../../../test/e2e/home-motion.e2e.ts) e os de layout e teclado em [experience-timeline.e2e.ts](../../../test/e2e/experience-timeline.e2e.ts).

### Resultado local

- Build, lint, formatação, tipagem e Vitest: **508 testes** passaram. Playwright em Chromium 158: **59 cenários** passaram.
- LCP em laboratório, mediana de 5 visitas frias por combinação (base → mudança): desktop EN 128 → 108 ms; desktop PT-BR 140 → 112 ms; mobile EN 104 → 104 ms; mobile PT-BR 108 → 88 ms. CLS máximo: 0 em todas as combinações dos dois builds.
- As medições são de ambiente local, não dados de campo. A revisão no PR e a CI do GitHub são verificações separadas.
