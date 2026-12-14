# ADR 0008 — Publicação editorial: manter o merge manual

- Status: recomendação para [#86](https://github.com/ruanvalente/ruanvalente-portfolio/issues/86). Nenhuma automação ativada.
- Base avaliada: `03927b3` (`main`), 14/12/2026.

## Decisão

Manter o merge manual no GitHub. O botão atual **Criar PR para revisão** cria
um rascunho; não é um botão de deploy. O dono decide quando tirar o PR de
rascunho, revisa o conteúdo e faz o merge sem ignorar as regras da `main`. A
[revisão do Codex](../admin-codex-review.md) e
[o acompanhamento no painel](../admin-publications.md) continuam separados.
Um clique retiraria apenas o último passo manual; não deveria abrir mão de
nenhuma revisão nem publicar antecipadamente.

### O que o código faz hoje

O [publicador](../../lib/admin/publish/content-pr.ts) compara a revisão privada
com a base vigente, grava apenas a seção prevista e abre o PR em rascunho
para `main`. A [consulta de status](../../lib/admin/publish/status/publication-status.ts)
relê o head e descarta sinais obsoletos. O
[workflow CI](../../.github/workflows/ci.yml) roda lint, tipos, testes, build,
orçamento de JS e Chromium em `pull_request` e `push` da `main`.
A página **Publicações** acompanha o SHA do PR, o SHA efetivamente integrado
e o SHA servido em produção. Exibir **Publicado** indica o que já está no ar:
não significa que a CI pós-merge passou. O painel não controla a promoção.

| Alternativa | O que garante | Limite |
| --- | --- | --- |
| Merge manual (recomendado) | Dono confere diff, revisão e checks e decide no GitHub. | A CI da `main` e o deploy continuam independentes. |
| Auto-merge nativo do GitHub | Espera apenas os checks e as aprovações configurados como obrigatórios no repositório. | Não interpreta o comentário do Codex, não garante diff editorial nem aguarda a CI pós-merge. Não usar sem gates obrigatórios confiáveis. |
| Ação restrita ao PR editorial, se aprovada | Dono autoriza exatamente o PR/base/head verificados; merge condicional ao head e às regras da branch. | Adiciona credencial e responsabilidade operacional. Não dá bypass, não aprova a própria mudança e não substitui o gate de produção. |

O [auto-merge](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/automatically-merging-a-pull-request)
depende das regras vigentes; em branch com fila de merge, vale o fluxo da fila.
O [merge condicional da API](https://docs.github.com/en/rest/pulls/pulls#merge-a-pull-request)
aceita o `sha` do head e rejeita divergência com conflito; isso sozinho
não verifica a base ou a política editorial. Para um futuro opt-in, prefiro
uma ação condicional e sem retentativa automática, em vez de deixar um PR
armado para mesclar quando estados de aprovação ou conteúdo mudarem.

## Gates obrigatórios antes de autorizar qualquer automação

1. **Escopo fechado.** Somente um PR aberto, não rascunho, criado pela App
   editorial no próprio repositório, para `main`, vinculado no histórico
   privado à revisão conferida e ao head atual. Validar o diff inteiro entre
   a base e o head, além dos conteúdos/blobs: JSON da seção
   (`copy`, `experiences`, `profile`, `projects`, `seo` ou `technologies`);
   o Perfil admite até um `public/portfolio-profile-<hash>.webp`, e SEO
   até dois `public/portfolio-og-<hash>.webp`. Só os arquivos exatos e dados
   aprovados; não basta um prefixo. Rejeitar diff incompleto, arquivos
   extras, deleções/renomes, modos inesperados e mídia sem referência
   válida. Currículos e outras seções não entram por extensão automática.
2. **Revisão e CI para o head exato.** Exigir Codex concluído, sem pendências,
   com autoria verificada e SHA completo, além de revisão humana conforme
   a proteção real e autorização explícita do dono. Exigir checks
   obrigatórios concluídos com sucesso de fonte confiável; ausentes,
   ignorados, obsoletos ou inconclusivos bloqueiam. Validação de diff e
   decisão do Codex precisam de proteção efetiva no GitHub, não só aviso
   na UI. O [ruleset](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)
   deve exigir branch atualizada, invalidar aprovações obsoletas, vincular
   checks à fonte esperada e excluir bypass da App. Verificar compatibilidade
   das regras com o autor do PR e a revisão humana antes de qualquer piloto.
3. **Última leitura e corrida.** Relê base/head e condições antes de agir;
   o merge deve ser guardado pelo GitHub e pelo head esperado. Mudança de
   base/head, conflito, erro ou estado desconhecido invalida a autorização:
   nenhuma nova tentativa sem revisar novamente. Em perda de resposta,
   consultar o estado antes de decidir o próximo passo.
4. **Pós-merge não é promoção.** Identificar o SHA integrado, exigir CI do
   `push` de `main` verde para esse SHA e um deploy pronto vinculado ao
   mesmo SHA, ainda sem tráfego. Promover somente o artefato preparado para
   Production se a release ainda for a escolhida; confirmar no domínio
   público o SHA que está servindo. Falha, espera, Preview, SHA diferente
   ou resultado inconclusivo mantêm a versão anterior no ar. Isso requer
   um gate de tráfego real: a Vercel documenta
   [deploy staged sem autoatribuição de domínios customizados](https://vercel.com/docs/deployments/promoting-a-deployment).
   É preciso comprovar separadamente, em projeto isolado equivalente, que
   essa opção cobre **todos** os domínios públicos usados pelo portfólio,
   inclusive o endereço `.vercel.app`; não presumir que cubra. Se não for
   possível reter o tráfego, não habilitar a automação.
5. **Saída e recuperação.** Desativado por padrão, separado do publicador
   atual. O painel informa o bloqueio, mantém os links para PR, execução e
   deploy e volta ao fluxo manual; desligar precisa também neutralizar
   ações ainda pendentes. Rastrear decisão, autor, revisão, base, head,
   SHA integrado, verificação CI, deploy e promoção, sem guardar tokens.
   Antes de promover, falha não requer rollback: o público continua na
   versão anterior. Se a versão ruim já estiver servindo, o dono pode
   autorizar [Instant Rollback](https://vercel.com/docs/instant-rollback)
   para um deploy conhecido e confirmar o SHA servido. Isso não reverte
   a `main`: corrigir o conteúdo por novo PR, sem sobrescrever trabalhos
   posteriores, e verificar as etapas do novo SHA.

## Validação e pendências

Verificados nesta avaliação: caminhos/listas autorizados, criação em
rascunho, regras de leitura dos sinais e workflow versionado. A
[matriz de decisão em modo seco](../qa-publicacao-editorial.md) prova os
bloqueios da proposta sem API ou escrita em produção. Não confirma
rulesets efetivos, permissões/bypass da instalação real, opção de auto-merge
ou fila, plano/configuração da Vercel, nem retenção do domínio. Nenhum merge,
deploy, troca de configuração ou promoção foi executado. Esses pontos
exigem validação isolada e, antes de qualquer alteração real, **nova aprovação
de Ruan**. A App editorial não deve receber bypass da `main`.
