# Prévia privada de experiências

1. Em **Experiências**, abra o rascunho. Salve as mudanças que quiser conferir
   e selecione **Prévia** no editor (ou na lista no celular).
2. Confira a revisão exibida. **PT-BR / EN** e **Claro / Escuro** mudam só a
   prévia. Em telas amplas, **Desktop / Mobile** alterna a largura da área
   renderizada. A prévia fica ao lado da edição no desktop e abre em uma
   tela dedicada no celular.
3. Use **Voltar à edição** para manter a seleção, o foco e os campos locais.
   A prévia usa a última versão carregada/salva pelo editor; texto não salvo
   não aparece e a interface indica isso. **Revisar publicação** ainda fica
   inativo até a etapa de revisão (#89).

O documento da prévia usa os mesmos componentes da seção pública, incluindo
`ExperiencesSection` e `ExperienceCard`. Itens ocultos não são renderizados,
e campos vazios são sinalizados no idioma em exibição, sem substituição pelo
texto publicado. Se nada mudou, a prévia indica que o conteúdo corresponde
ao publicado. A largura desktop é simulada em 1024 px; a miniatura ajusta a
escala ao painel em vez de forçar rolagem horizontal.

O servidor só consulta o rascunho depois de confirmar a sessão do
proprietário. A URL identifica a revisão e a base, mas não leva conteúdo
nem concede acesso. Se outra aba salvar uma revisão mais recente, um novo
carregamento da URL antiga informa que a revisão não está mais disponível.
Volte à edição, preserve algum texto não salvo e carregue a versão salva
para voltar a conferir. Não há histórico de revisões nesta etapa.

O documento privado não é indexável, não usa cache compartilhado e só pode
ser incorporado no mesmo domínio. A moldura não executa scripts ou envia
formulários; o conteúdo e a abertura dos detalhes são renderizados sem
hidratação. O site público continua lendo somente o conteúdo versionado do
build; esta etapa não habilita OAuth, Blob, PRs de publicação ou deploy.
