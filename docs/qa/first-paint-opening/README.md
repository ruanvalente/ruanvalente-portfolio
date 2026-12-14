# QA da abertura antes da Home (#132 e #133)

Base: produção em `73d5a56ae6a407a82aebdb351b3a53f04046053b`. A Home continua renderizada pelo servidor e não muda de URL quando a abertura sai. O componente separado cobre a viewport antes da hidratação; a fita e a citação são carregadas apenas nessa abertura. O replay foi removido.

## Evidências

| Perfil | Abertura isolada | Home depois da entrada |
| --- | --- | --- |
| Desktop EN/claro 1440×900 | [captura](desktop-intro.webp) | [captura](desktop-home.webp) |
| Mobile PT-BR/escuro 390×844 | [captura](mobile-intro.webp) | [captura](mobile-home.webp) |

No Chromium Linux, em dois carregamentos gravados, a ordem observada foi **cobertura inicial → fita/citação → revelação da Home**. Houve um único pedido do documento em cada gravação, sem recarregar na transição. Mobile é emulado; ainda não equivale a uma validação física no iPhone.

## Como verificar

- Abrir e atualizar `/` e `/pt-br`: a abertura aparece antes do nome e do retrato. Depois do final da fita há 250 ms de respiro e um fade curto. O seletor de replay não existe mais. **Pular abertura** ou Escape libera a mesma página imediatamente.
- Simular demora de hidratação: a guarda expira em menos de um segundo e mostra a Home estática; a fita atrasada não abre depois. Se a mídia falhar, a Home é liberada. Se o clipe não terminar, há um limite de 4,2 s desde a montagem do painel, desde que o visitante não esteja interagindo.
- Focar a fonte da citação: a abertura continua disponível enquanto estiver em uso. Sem JS, com movimento reduzido ou ao entrar por uma âncora, o conteúdo carrega direto, sem cobertura.
- Conferir separadamente o foco no card em movimento, a rolagem reversível e a prévia do admin, que não sofreu alteração de produto.

## Checks

Metadados, idioma, ordem dos headings, canonical, alternativas e JSON-LD também foram comparados no HTML. O orçamento local de JS inicial nas duas rotas foi de **243.663 B gzip**, contra **244.078 B** da versão anterior, abaixo do teto de 250.000 B. O bootstrap inline tem 841 B no HTML; essa medida corresponde aos arquivos JavaScript iniciais. Nenhuma dependência de animação foi adicionada.

A abertura é deliberada nas visitas que a permitem; a fase de auditoria Lighthouse em produção fica separada para medir a experiência real após o deploy.
