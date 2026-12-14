# Acompanhar PRs e deploys no painel

Em **Publicações**, abra uma publicação registrada ou siga **Acompanhar PR no
painel** depois de criar o PR. O botão **Atualizar status** apenas consulta as
fontes. O painel não marca o PR como pronto, não envia comentário, não repete
o deploy e não faz merge.

- **PR e revisão:** o PR precisa ter sido criado pela App editorial neste
  repositório. Se estiver em rascunho, use **Ready for review** no GitHub.
  Veja [o fluxo do Codex](admin-codex-review.md) para o pedido manual e não
  repita um pedido pendente para o mesmo commit.
- **CI:** mostra o workflow `CI` do PR para o head atual e, após o merge,
  a execução `push` da `main` para o SHA integrado. Uma execução ausente,
  ignorada ou indisponível não é aprovação.
- **Vercel:** a integração GitHub da Vercel precisa reportar sucesso no ambiente
  `Production` para o SHA integrado. Para exibir **Publicado**, esse SHA
  também precisa ser o que o painel está servindo no domínio de produção
  (`VERCEL_GIT_COMMIT_SHA`). Preview, commit anterior e resultado
  inconclusivo não servem como confirmação. Sucesso anterior não prova que
  aquela versão continua no ar.
- **Histórico:** o Blob privado já usado no painel guarda um registro imutável
  por PR (autor, revisão, base, SHA enviado, número, data). O detalhe recupera
  o resultado e os links diretamente nas fontes. Não persiste tokens, comentários
  ou conteúdo do rascunho e não modifica o snapshot em caso de falha.
  Se o armazenamento estiver indisponível depois da criação do PR, o link
  de acompanhamento permanece disponível, com aviso de que o registro não
  entrou no histórico.

O PR e o Codex são consultados com as permissões de leitura já usadas pela App.
As [execuções de CI](https://docs.github.com/en/rest/actions/workflow-runs) e os
[deploys publicados pela integração da Vercel](https://vercel.com/docs/git/vercel-for-github)
são metadados públicos do único repositório configurado, sem
token da Vercel e sem permissões adicionais na App. Se a API pública atingir
seu limite ou ficar indisponível, aquela etapa fica sem confirmação; não há
polling automático. A lista usa páginas de até 20 registros.

**A CI na `main` não é uma barreira de promoção da Vercel por si só.** O painel
mostra os dois resultados em separado. O deploy pode acontecer enquanto a CI
pós-merge ainda roda. Não foi adicionada nem validada uma aprovação manual de
promoção na Vercel.

## Reverter só o conteúdo de Experiências, por um novo PR

1. No histórico, identifique uma versão de produção conhecida e copie o SHA
   integrado completo (não o SHA do PR ou de um Preview). Confirme que o
   `content/experiences.json` daquela versão é o conteúdo desejado. Se havia
   edições mais recentes que precisam ficar, selecione os campos em vez de
   restaurar o arquivo inteiro.
2. Crie uma branch nova a partir da `main` atual. Restaure só o arquivo de
   Experiências e confira o diff nas duas línguas:

   ```bash
   git fetch origin main
   git switch -c fix/restore-experiences origin/main
   git restore --source=<sha-de-producao-conferido> -- content/experiences.json
   git diff -- content/experiences.json
   bun run test
   ```

3. Envie a alteração em um novo PR. Passe pela CI, Codex e revisão humana
   normais. Faça merge apenas depois da aprovação. Confirme separadamente a
   CI na `main` e o deploy de produção do novo SHA. O PR manual de reversão
   está no GitHub, não no histórico de PRs gerados pelo painel.

Isso não apaga commits, não força `main`, não altera o rascunho privado e não
usa rollback direto na Vercel. Se houver um rascunho aberto, concilie-o com
a nova base antes de publicar.

Para a avaliação de publicação em um clique, veja
[ADR 0008](adr/0008-publicacao-editorial.md). O merge continua manual e a
publicação em produção não passa a depender da CI pós-merge com esta avaliação.
