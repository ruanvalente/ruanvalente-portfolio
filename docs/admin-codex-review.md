# Revisar um PR editorial com o Codex

1. Em **Revisar publicação**, confira a alteração e clique em **Criar PR para
   revisão**. O PR de conteúdo nasce em rascunho e o painel mostra o link e o
   commit do GitHub. Não é um deploy.
2. No GitHub, com a conta conectada ao Codex, abra o link e clique em **Ready for
   review**. O painel não marca o PR como pronto, não envia comentários e não
   altera as configurações do Codex.
3. Volte ao painel e selecione **Atualizar status da revisão**. Se a revisão
   automática não começar, confira a conversa do PR. Se não houver revisão
   ativa nem válida para o commit exibido, copie o comentário sugerido
   (`@codex review` e a linha do commit) e publique com a conta conectada.
4. Depois do pedido, volte e consulte o status. A evidência abre o comentário
   original no GitHub. Se o Codex estiver na fila, em andamento ou já tiver
   concluído para aquele commit, não repita o pedido.

O relatório se refere ao commit consultado. Atualize o status depois de qualquer
mudança no PR. Se houver erro de conexão, de limite de uso ou dados incompletos,
confira a conversa no GitHub: o painel não trata isso como aprovação. A CI, a
revisão humana, o merge e o deploy são etapas separadas.

## Verificação

- A consulta é manual, sem cache e com sessão do dono. Usa um token de leitura
  de Pull requests, limitado ao repositório, e aceita apenas PRs de Experiências
  criados pela App editorial. Não reaproveita o token usado para abrir PR.
- O comentário manual é evidência de pedido, não de execução. Ele precisa
  trazer o SHA exibido para que o painel possa vinculá-lo ao commit consultado.
  Um pedido sem SHA ainda pode ser atendido pelo Codex no GitHub; nesse caso,
  o painel espera a confirmação do bot para o commit.
- Só o resumo estruturado da conta verificada do bot e com o SHA completo do
  PR comprova andamento ou conclusão. Uma reação, texto solto ou resultado de
  outro commit não comprovam conclusão. A rota lê o head de novo depois de
  consultar os comentários e não aplica resultados se ele mudou. Se o formato
  do bot mudar ou a leitura não for conclusiva, consulte o GitHub diretamente.
- A prova real, isolada e sem merge, está no
  [PR de teste #92](https://github.com/ruanvalente/ruanvalente-portfolio/pull/92#issuecomment-7656630210).
  Os testes da #78 usam sessão, Blob e GitHub simulados em Chromium. Não
  abrem outro PR editorial real e não ativam a publicação em produção.

Referência: [Revisão de PRs no GitHub com o Codex](https://learn.chatgpt.com/docs/third-party/github).
