# QA da abertura do portfólio (#128, parte 2)

Implementa a fita em cobre aprovada na prévia privada, sem monograma e sem camada de carregamento obrigatória. São reaproveitados somente os dois clipes decorativos recortados da fita aprovada. A citação, autoria e referência ficam em HTML e mudam entre cinco fontes verificadas em PT-BR e EN.

## Evidência da execução

- [Desktop, EN/claro, 1440×900](desktop.webp): fita clara, citação com autoria e botão de pular.
- [Mobile, PT-BR/escuro, 390×844](mobile.webp): citação acima da fita, opção de pular sob a navegação. O vídeo foi observado rodando nos dois modelos (midpoint em 1,37 s). Foi usada emulação mobile do Chromium, não um iPhone físico.

## Fluxos testados

| Precondição e passo | Resultado observado |
| --- | --- |
| Abrir a Home sem âncora em uma nova sessão, com animação permitida | Após o Hero estar renderizado, uma citação e a fita aparecem. Sem interação, a abertura encerra em cerca de 3,4 s. Recarregar a mesma aba não repete automaticamente. |
| Repetir em PT-BR no tema escuro | A fita escura é a única variante selecionada. O texto muda de citação. A navegação continua disponível. |
| Acionar Rever abertura pelo teclado e pressionar Escape | O foco vai para Pular abertura e volta ao botão de replay depois de fechar. O fechamento não exige completar a animação. Enquanto o foco estiver na abertura, houver interação por toque/clique ou o replay for solicitado, a citação continua disponível sem prazo. |
| Rolar durante a abertura ou acessar diretamente a âncora Experiências | A rolagem nativa não é capturada; a abertura fecha ao rolar e não é iniciada em links diretos. |
| Falhar a resposta do vídeo, desativar JavaScript ou pedir movimento reduzido | A Home segue utilizável. Sem JS ou com movimento reduzido, o botão de replay não é apresentado e não há pedido do vídeo. |
| Comparar o HTML da Home nos dois idiomas e as rotas de SEO contra a parte 1 | Os títulos, `lang`, canonical, alternates, metadados sociais, dados estruturados, robots.txt e sitemap.xml permaneceram iguais. |

## Desempenho

Em comparação com o commit `07f72a3199347823bfbc56ff9eb7095f12e38398` da parte 1:

- JS inicial: **242.940 → 244.078 B gzip** nas duas rotas, abaixo dos 250.000 B.
- Não foi instalada dependência. A citação, o painel e a fita só são carregados depois de checar elegibilidade, fora do caminho inicial da Home. Cada abertura baixa no máximo uma variante do vídeo, de 46.025 B (escuro) ou 64.023 B (claro); nenhuma variante aparece no HTML inicial.
- Lab local Chromium 158 antes do ajuste de foco, mediana de 5 visitas frias por combinação: LCP desktop EN 108 → 132 ms, desktop PT-BR 112 → 136 ms, mobile EN 104 → 104 ms e mobile PT-BR 88 → 84 ms. CLS máximo: 0 nas duas versões. Estes dados não representam medições de campo.
- Lint, formatação, tipagem, build e orçamento passaram no container de QA. Vitest: 519 testes passaram, com 91,43% de cobertura de linhas. Os testes automatizados específicos da abertura estão em [portfolio-opening.e2e.ts](../../../test/e2e/portfolio-opening.e2e.ts).

As fontes primárias de cada citação estão nos links do painel. Esta entrega não altera o admin, não usa Three.js e não publica nada sem revisão humana.
