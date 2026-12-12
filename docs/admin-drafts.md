# Rascunho privado de Experiências

No painel autenticado, escolha **Abrir rascunho**. Selecione uma experiência e altere o cargo em PT-BR ou EN. O editor completo de todos os campos é uma entrega posterior.

- **Alterações não salvas**: o conteúdo está apenas na aba. **Salvar rascunho** confirma a gravação no armazenamento, sem fazer commit, abrir PR ou publicar.
- **Rascunho salvo**: o conteúdo volta ao abrir o rascunho após uma recarga ou novo login.
- **Conflito entre abas**: outra sessão gravou depois que você abriu a seção. O texto da sua aba permanece na tela. Copie o que quiser reaproveitar antes de escolher **Carregar versão salva**.
- **Descartar rascunho**: exige confirmação e volta aos dados publicados. Não modifica o site público.
- Se o armazenamento falhar, a aba conserva o que você digitou e não confirma a gravação.

## Ativação

O site público sempre lê `content/experiences.json` versionado no Git. O rascunho só é lido e gravado por uma sessão autorizada do painel, sem URLs do serviço nos dados enviados ao navegador.

1. Use um [Vercel Blob privado](https://vercel.com/docs/vercel-blob/private-storage) exclusivo para rascunhos. Não use um store público, nem o token de outro projeto.
2. Defina o token de leitura e escrita do store em `ADMIN_DRAFT_BLOB_TOKEN` **somente em Production**. Não copie o valor para o código, previews ou CI. O deploy de produção fornece a origem versionada em `VERCEL_GIT_COMMIT_SHA`. Em teste local com store separado, defina também `ADMIN_DRAFT_BASE_SHA` com o SHA de 40 caracteres da base publicada usada no checkout.
3. Siga o [guia de autenticação](admin-auth.md) antes de abrir o painel em produção. Sem sessão ou configuração válida, o rascunho não é habilitado. Verifique gravação, leitura após recarga, conflito entre abas e descarte com uma edição sintética antes de usar conteúdo real.

## Contrato do servidor

A seção de Experiências possui um caminho fixo e privado, sem nomes ou URLs fornecidos pelo cliente. Cada versão guarda um identificador único de revisão e o SHA da base pública. A API valida o conteúdo e limita o tamanho do JSON. Traduções incompletas são permitidas apenas no rascunho; o validador da publicação continua exigindo texto não vazio.

A leitura usa `useCache: false`. A primeira escrita proíbe sobrescrita; as seguintes usam o ETag do objeto em condição `ifMatch`. Um conflito devolve HTTP 409 e nunca é convertido em confirmação. Descartar grava uma marca sem conteúdo com uma nova revisão, impedindo que uma aba desatualizada restaure o rascunho sem perceber.

O Playwright usa o SDK real com respostas de armazenamento simuladas em um processo local, sem acesso aos serviços reais. Os testes de unidade cobrem falhas, operações inválidas e corrida durante a gravação.

## Dependências

As resoluções de `cross-spawn` e `zod` mantêm versões corrigidas na cadeia transitiva do SDK. Ao atualizar o SDK, revise se as resoluções ainda são necessárias e confira `bun audit --production` antes de removê-las.
