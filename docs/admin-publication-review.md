# Revisar publicação de experiências

1. Em **Experiências**, salve o rascunho e abra **Prévia**.
2. Abra **Revisar publicação**. A tela compara a revisão salva com a versão
   publicada. Mostra cargo e descrição por idioma, campos compartilhados,
   posições e experiências incluídas, ocultas ou removidas. A contagem
   considera cada experiência afetada uma vez.
3. Confira **No site** e **No rascunho**. Antes de confirmar, leia o aviso:
   ao confirmar, o conteúdo será enviado para o repositório público. O
   site só muda depois de revisão, merge manual e deploy.
4. **Voltar à edição** preserva a experiência selecionada e o conteúdo
   local. A confirmação fica bloqueada se não houver mudança publicável,
   se faltarem traduções, se houver texto não salvo ou se a base/revisão
   não puder ser confirmada.

5. Quando a publicação estiver configurada, **Criar PR para revisão** abre
   um PR em rascunho. Só o clique final envia a revisão. Use o link exibido
   após a confirmação do GitHub. Se não houver confirmação, tente novamente
   com a mesma revisão. A [configuração da GitHub App](admin-publisher.md)
   é separada do login.

## Contrato

A comparação usa a versão salva que estava na prévia. A UI não troca a
revisão ao detectar outra mais recente. Uma leitura autenticada e sem cache
valida a revisão e o SHA da base contra o rascunho atual e o build ativo.
O conteúdo do site carregado na aba também fica vinculado ao seu SHA.
Se a aba e o rascunho tiverem bases diferentes, a tela não exibe uma
comparação incorreta: pede que a aba seja recarregada.
O envio usa apenas a revisão, o SHA da base e a confirmação explícita.
O servidor lê o conteúdo novamente do armazenamento privado.

Se a base mudar, volte à edição sem descartar: preserve o rascunho antes
de conciliar o conteúdo com a nova versão publicada. A revisão não faz
rebase, não sobrescreve o armazenamento e não concede permissão para
criar PR. O servidor revalida sessão, conteúdo, revisão e ponta da `main` antes
de criar a branch e o PR. A mesma revisão reaproveita a branch e um PR
compatíveis, se já existirem.
