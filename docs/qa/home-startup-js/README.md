# #136 — JavaScript inicial do menu móvel

Base: `34bf5fc`. Este recorte retira um custo que não participa do primeiro quadro: Motion constava nos chunks iniciais das duas Homes por meio do layout compartilhado, mas o único consumidor funcional era a abertura/saída do menu mobile. Os manifestos de referências do cliente da base listam `01s3to9u4zdwe.js` no Header e no provider (104.743 B sem compressão); o chunk e as referências de Motion não aparecem no candidato. O menu anima com CSS, respeita movimento reduzido e só monta seus controles móveis após a primeira abertura. Teclado, Escape e controles de tema/idioma permanecem. Abertura da página, vídeo, retrato, conteúdo HTML e animações de rolagem não mudaram.

O orçamento do repositório, com gzip e o mesmo servidor Next, mede **243.663 → 206.286 B** (−37.377 B, −15,3%; 14 → 13 scripts iniciais), tanto em `/` quanto em `/pt-br`. Os dois valores ficam abaixo do teto de 250.000 B.

## Medição local

Node 24.24.0, Next 16.5.1, Lighthouse 13.8.0 e Chromium headless 158.0.8127.0 em Linux. Dois builds de produção no mesmo executor, processos Next aquecidos pela mesma navegação HTTP, perfil novo do navegador para cada carga e uma execução de Lighthouse de cada vez, sem suítes ou builds nossos rodando juntos. Três pares por combinação, ordem base/candidato, candidato/base, base/candidato. Perfil móvel padrão (412 × 823, CPU 4×) e configuração desktop padrão do Lighthouse (1350 × 940, CPU 1×); throttling simulado. Toda a amostra, inclusive os outliers, está em [samples.csv](samples.csv); [main-thread.json](main-thread.json) preserva classes de custo e as três tarefas mais longas de cada navegação. Mediana (mínimo–máximo), arredondada no quadro.

| Perfil | Rota | Versão | TBT (ms) | LCP (ms) | CLS | Speed Index (ms) | Índice CPU |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| mobile | `/` | Base | 1492 (904–2859) | 2685 (2448–4110) | 0,000 (0,000–0,000) | 2203 (2096–3941) | 2652 (1510–2912) |
| mobile | `/` | Candidato | 1882 (581–2185) | 2445 (2287–2674) | 0,000 (0,000–0,000) | 1966 (1543–2779) | 2466 (2397–2654) |
| mobile | `/pt-br` | Base | 1259 (1072–2144) | 3900 (2405–4204) | 0,000 (0,000–0,000) | 2288 (2029–2388) | 2658 (1868–2759) |
| mobile | `/pt-br` | Candidato | 2651 (1118–6250) | 2730 (2235–3784) | 0,000 (0,000–0,000) | 2738 (1783–6208) | 2284 (1860–2458) |
| desktop | `/` | Base | 280 (56–306) | 635 (464–773) | 0,000 (0,000–0,000) | 1194 (933–1206) | 2126 (1796–2458) |
| desktop | `/` | Candidato | 161 (121–234) | 756 (552–806) | 0,000 (0,000–0,000) | 975 (726–1262) | 2307 (1931–2420) |
| desktop | `/pt-br` | Base | 98 (79–288) | 915 (660–1198) | 0,000 (0,000–0,000) | 669 (640–1192) | 2548 (1806–2674) |
| desktop | `/pt-br` | Candidato | 284 (280–385) | 635 (555–1186) | 0,000 (0,000–0,000) | 1079 (969–1085) | 2147 (1998–2551) |

## Interpretação

Houve menos JavaScript inicial, mas **a mediana de TBT piorou nos dois idiomas no mobile nesta rodada**. As medianas mudaram de 1.492 para 1.882 ms em EN e de 1.259 para 2.651 ms em PT-BR. O pior caso PT-BR do candidato inclui uma tarefa de 3.390 ms marcada como `Unattributable`, enquanto outras tarefas aparecem atribuídas ao HTML e a chunks que também existem na base. O índice de CPU variou dentro da janela; o trace e as medianas não provam que a troca do menu causou a piora nem que reduziu o bloqueio. O Lighthouse é de laboratório e não representa métricas de usuários reais.

**Gate:** manter #136 aberta e não mesclar com base no tamanho do bundle. Próximo passo: executar um controle A/A com o mesmo build e CPU mais estável, capturar traces completos das tarefas não atribuídas e separar hidratação, layout e paint antes de alterar outro trecho. O vídeo da abertura e o retrato continuam nas issues #137/#138.

## QA

- `bun run lint`, `bun run format:check`, `bun run typecheck` e `bun run build` passaram; 525 testes Vitest passaram.
- Novo teste de regressão garante que os controles mobile não são montados antes da primeira abertura e que Escape devolve o foco ao gatilho e torna o menu inerte.
- Testes de browser usam Chromium local, sem substituir teste em Safari/iPhone ou Chrome/Android físicos.

- Suíte Chromium do candidato: **66/69 passaram**. O caso de edição de textos no admin estourou o tempo na suíte e passou na repetição focada tanto na base quanto no candidato.
- Duas verificações da abertura ficaram vermelhas na suíte. Na repetição focada, o caso desktop falhou na base (cobertura do hero antes de liberar JS) e no candidato (painel não encontrado após a liberação). O caso mobile PT-BR passou na base e não encontrou o botão de pular no candidato, também na repetição. O teste mobile, portanto, **permanece como possível regressão**; não aumentar o prazo do teste para mascará-la. Próxima verificação: comparar `data-opening-boot`, a hidratação e o pedido do chunk da abertura contra o prazo da própria tela antes do merge.
