# Revisar publicação de experiências

1. Em **Experiências**, salve o rascunho e abra **Prévia**.
2. Abra **Revisar publicação**. A tela compara a revisão salva com a versão
   publicada. Mostra cargo e descrição por idioma, campos compartilhados,
   posições e experiências incluídas, ocultas ou removidas. A contagem
   considera cada experiência afetada uma vez.
3. Confira **No site** e **No rascunho**. Antes de confirmar, leia o aviso:
   o conteúdo ficará público assim que o PR for aberto; o site só muda
   depois de revisão, merge manual e deploy.
4. **Voltar à edição** preserva a experiência selecionada e o conteúdo
   local. A confirmação fica bloqueada se não houver mudança publicável,
   se faltarem traduções, se houver texto não salvo ou se a base/revisão
   não puder ser confirmada.

O painel ainda não abre PRs. O botão **Criar PR para revisão** fica
indisponível enquanto o serviço da #77 não estiver conectado. Os testes
exercitam um serviço simulado, sem chamada ao GitHub.

## Contrato

A comparação usa a versão salva que estava na prévia. A UI não troca a
revisão ao detectar outra mais recente. Uma leitura autenticada e sem cache
valida a revisão e o SHA da base contra o rascunho atual e o build ativo.
O conteúdo do site carregado na aba também fica vinculado ao seu SHA.
Se a aba e o rascunho tiverem bases diferentes, a tela não exibe uma
comparação incorreta: pede que a aba seja recarregada.
Uma nova validação ocorre antes de repassar somente `revision` e `baseSha`
à ação de publicação.

Se a base mudar, volte à edição sem descartar: preserve o rascunho antes
de conciliar o conteúdo com a nova versão publicada. A revisão não faz
rebase, não sobrescreve o armazenamento e não concede permissão para
criar PR. A #77 deve revalidar a sessão, a revisão, o conteúdo e a base no
servidor (incluindo a ponta da main no GitHub), além de tratar reenvios
sem criar PRs duplicados.
