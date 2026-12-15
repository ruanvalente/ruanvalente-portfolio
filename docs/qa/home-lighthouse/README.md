# #135 — Auditoria Lighthouse da Home

**15/12/2026 · produção ·** [`da8c45d`](https://github.com/ruanvalente/ruanvalente-portfolio/commit/da8c45d897b4f6258152e8b9457829ba018cbbc4) (Vercel Ready, `main` após #137). Este relatório consolida medições existentes; não altera a aplicação.

## Produção: 12 visitas Lighthouse

Alias público `ruanvalente-portfolio.vercel.app`; EN em `/` e PT-BR em `/pt-br`. Lighthouse 13.8.0, Chrome headless 158.0.8127.0 em Linux, perfis desktop/mobile simulados. Três visitas por combinação, em série, com navegador novo e cache do navegador frio. A rodada de setup foi excluída. Não há garantia de CDN frio. Houve proxy no executor e interceptação TLS aceita pelo Chrome, sem validar a CA do proxy. A nota de Boas Práticas não é uma auditoria TLS. Compare apenas medições com condições equivalentes.

Mediana (mínimo–máximo); valores idênticos aparecem uma vez. CLS abaixo de 0,0005 arredonda a 0,000.

| Perfil e rota | n | Performance | Acessibilidade | Boas Práticas | SEO | LCP s | FCP s | TBT ms | CLS | Speed Index s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Desktop EN `/` | 3 | 89 (89–90) | 100 | 100 | 100 | 0,56 (0,46–0,56) | 0,41 (0,36–0,44) | 100 (28–100) | 0,000 | 9,82 (9,16–10,54) |
| Desktop PT-BR `/pt-br` | 3 | 89 (74–90) | 100 | 100 | 100 | 0,60 (0,54–0,65) | 0,43 (0,34–0,54) | 102 (22–374) | 0,000 | 9,45 (8,83–10,66) |
| Mobile EN `/` | 3 | 67 (65–74) | 100 | 100 | 100 | 2,82 (1,80–2,88) | 1,13 (1,13–1,15) | 736 (610–883) | 0,000 | 23,10 (21,62–26,25) |
| Mobile PT-BR `/pt-br` | 3 | 60 (58–61) | 100 | 100 | 100 | 2,91 (1,90–3,07) | 1,21 (1,10–1,28) | 1.433 (1.347–2.061) | 0,000 | 27,20 (22,08–33,04) |

| Perfil | Auditoria de servidor do Lighthouse (ms) | TTFB observado na captura (ms) |
| --- | ---: | ---: |
| Desktop EN | 272 (264–305) | 16.136 (14.527–17.331) |
| Desktop PT-BR | 281 (268–575) | 14.902 (14.367–16.811) |
| Mobile EN | 292 (273–294) | 15.346 (14.370–17.615) |
| Mobile PT-BR | 241 (238–292) | 17.866 (13.950–22.386) |

A auditoria de servidor e o TTFB observado não são a mesma métrica. O segundo inclui as condições de captura, incluindo o proxy; não atribuir toda a espera à origem/Vercel. A rodada anterior no [corpo da #135](https://github.com/ruanvalente/ruanvalente-portfolio/issues/135) é referência histórica, não um antes/depois controlado. O índice de CPU, a rede e a admissão da abertura variaram. Consulte [como o Lighthouse calcula a nota](https://developer.chrome.com/docs/lighthouse/performance/performance-scoring/).

### O que foi observado

- Todos os 12 resultados passaram nos checks automatizados de nome acessível, canonical e hreflang; nenhum falhou por subrecurso reportado. A nota 100 não prova conformidade WCAG, cobertura completa de SEO ou segurança, nem substitui teclado, controle por voz e leitores de tela em aparelhos.
- O MP4 foi requisitado em 11/12 visitas; isso não prova que houve quadro decodificado. O Lighthouse identificou o elemento LCP em 9/12: sete retratos e duas fitas; três sem identificação. Um alerta de prioridade do retrato, por si só, não justifica preload.
- As medianas mobile passaram de 2,5 s de LCP. No PT-BR, TBT de 1.347–2.061 ms. Layout, avaliação de script e outras tarefas aparecem nos relatórios; os aproximadamente 110 KiB de JS não usados nessa navegação são estimativa, não bytes necessariamente removíveis.
- **Smoke separado do Lighthouse:** quatro visitas Chromium em ambas as rotas/viewports 1440×900 e 390×844, com um documento, primeiro quadro decodificado, fim do vídeo e Home liberada 255–268 ms depois. Outras oito com movimento reduzido ou JavaScript desligado serviram título, canonical e alternates sem pedir MP4. Não houve validação em Safari/iPhone ou Chrome/Android físicos.

## Diagnóstico local #136 — não é produção

No controle localhost foram 12 visitas **somente mobile PT-BR**, em ordem alternada, sem proxy, com browser frio e servidores de aplicação/otimizador aquecidos. A e A′ usaram portas distintas do mesmo build de `da8c45d`; B aplicou as alterações do [candidato #140](https://github.com/ruanvalente/ruanvalente-portfolio/pull/140) (`77542b9`) sobre essa base. Lighthouse 13.8.0 (Lantern), Chrome 158.0.8127.0, Next 16.5.1, Node 24.24.0. Fontes WOFF2 locais foram iguais entre braços, mas não reproduzem prioridade de produção.

| Braço | n | TBT ms | LCP ms |
| --- | ---: | ---: | ---: |
| A — main | 4 | 1.185 (408–1.689) | 2.514 (2.011–4.085) |
| A′ — mesmo build | 4 | 649 (299–1.519) | 2.536 (2.449–3.940) |
| B — candidato | 4 | 757 (255–1.665) | 2.416 (2.268–3.772) |

B piorou em dois dos quatro pares de TBT; a mediana ficou acima de A′. O orçamento de JS inicial registrado caiu de 245.043 para 207.659 B em ambas as rotas, mas redução de bytes não demonstrou redução repetível de bloqueio. Não promover o candidato com base nesta série. CLS local ≤0,001. A resposta MP4 206 nas 12 visitas não comprova primeiro quadro.

**Diagnóstico de layout separado:** três traces Chromium frios em viewport 412×823 e CPU 4×, no build local da main. O bloco principal de layout durou 70,8–119,0 ms, com 888–1.149 eventos de inserção no layout, sem pilha JS dominante identificada. Um segundo bloco de 30,5–75,5 ms coincidiu com continuação do HTML e ativação de fontes. Invalidações podem repetir nós. Leituras de scroll entraram em pilhas menores; não há evidência suficiente para atribuir o custo ao Motion. Caudas de tarefas medidas entre FCP e primeiro quadro não equivalem ao TBT Lantern de FCP a TTI. Esses traces não medem preço real de CDN, INP ou Core Web Vitals de campo.

### #136 — controle de fontes

Quatro visitas frias e quatro quentes dos downloads de fontes. As fontes principais já tinham preload e chegavam antes da FCP. Um subconjunto JetBrains WOFF2 de 1.308 B coincidiu com aproximadamente 20 ms de layout nas visitas frias; isso não apareceu nas quentes. A coincidência orientou o teste, não prova que a fonte causou o layout.

| Braço local | TBT mediano (ms) | LCP mediano (s) |
| --- | ---: | ---: |
| A — base | 55,5 | 3,705 |
| A′ — controle da mesma base | 37,8 | 2,451 |
| B — fonte antecipada | 48,0 | 3,699 |

B antecipou a fonte, mas as diferenças de TBT e LCP em relação à base ficaram dentro da própria variação A/A′. **Não adotar o ajuste** com esta evidência. Esta série local é distinta tanto da série Lantern acima quanto do Lighthouse de produção.

### #138 — entrega do retrato em tablets

Next local e Chromium: sete pares e três repetições. Alterar apenas `sizes` reduziu o AVIF pedido de 384 para 256 px e de 7.944 para 4.389 B em tablets de 768/820 px, DPR 1. As configurações verificadas em DPR 2, mobile, desktop e 1023 px mantiveram a seleção. Houve pequena diferença de detalhe na imagem; não foi demonstrado ganho de LCP. A decisão depende da validação visual do recorte em tablet e não autoriza afirmar ganho em produção.

## Gates e acompanhamento

- Repetir com versões, máquina, perfil de rede e ordem registrados; base e candidato no mesmo executor, com controle A/A e amostras frias alternadas. Separar localhost, produção e aparelho, bem como primeiro quadro, saída da abertura e score do Lighthouse. Relatar 3–5 visitas por combinação, mediana/faixa e os quatro scores, LCP/FCP/TBT/CLS/Speed Index.
- Buscar Performance 100 ou a maior pontuação **repetível**, sem reduzir as outras categorias. LCP ≤2,5 s e CLS ≤0,1 são metas de laboratório nesta auditoria, não confirmação do [p75 de campo](https://web.dev/articles/vitals). Manter [teto de 250.000 B de JS inicial por rota](../../home-performance-baseline.md), que não é a soma de todo JS capturado pelo Lighthouse.
- Manter a entrada aprovada (traço/citação), Pular/Escape e retorno de foco; sem replay, flash ou novo documento; preservar HTML indexável, canonical/alternates, acesso sem JS e com movimento reduzido e revelação reversível das seções. Fazer QA física Safari/iPhone e Chrome/Android, incluindo leitores de tela, antes de afirmar cobertura nativa.
- [#136](https://github.com/ruanvalente/ruanvalente-portfolio/issues/136): não adotar os candidatos medidos: nenhum demonstrou melhora repetível além do controle. Manter aberto se houver nova hipótese específica para medir.
- [#137](https://github.com/ruanvalente/ruanvalente-portfolio/issues/137): ver [QA de fallback da abertura](../opening-stall-fallback/README.md) para os cenários controlados, que não fazem parte dos 12 resultados de produção.
- [#138](https://github.com/ruanvalente/ruanvalente-portfolio/issues/138): menos bytes no tablet DPR 1, ainda sem ganho comprovado de LCP. Validar detalhe visual antes de decidir; não inferir efeito em produção.
- [#139](https://github.com/ruanvalente/ruanvalente-portfolio/issues/139): manter verificação de rótulo visível no nome acessível, sem tomar score 100 por validação manual.
