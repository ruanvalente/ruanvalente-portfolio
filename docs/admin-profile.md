# Editar perfil, Sobre e foto principal

1. No painel, abra **Perfil e foto**, escolha PT-BR ou EN e edite o texto.
   Preencha os dois idiomas, inclusive o texto alternativo da foto.
2. Selecione uma foto JPEG, PNG ou WebP estática, com até 2 MB e pelo menos
   460 × 460 px. **Salvar rascunho** mantém texto e foto no armazenamento
   privado; ainda não há alteração no site.
3. Abra **Prévia** e compare o recorte, o texto alternativo e os dois idiomas.
   A prévia fica vinculada à revisão salva. Se a base mudar, confirme a nova
   base no editor antes de salvar e conferir de novo.
4. Só marque **Conferi a foto e os dois idiomas desta revisão** quando estiver
   pronto para enviar. **Criar PR para revisão** abre um rascunho público com
   o JSON de perfil e, se houver uma nova foto, apenas o WebP reprocessado.
   O PR não faz merge nem deploy. No GitHub, siga o fluxo de revisão manual
   descrito em [Pedir revisão do Codex](admin-codex-review.md).

O arquivo original e seu nome nunca vão para o repositório ou para o
armazenamento de rascunho. O servidor confere assinatura, formato, dimensões
e tamanho, aplica orientação e recorte quadrado de 460 × 460, remove
metadados e gera o nome a partir do WebP reprocessado. A foto de saída fica
limitada a **27.279 bytes**, o tamanho da origem atual. A Home continua
servindo a foto publicada com o mesmo `next/image`, proporção e layout.

O perfil usa o mesmo [login e limite de acesso](admin-auth.md),
[Blob privado](admin-drafts.md) e [publicador](admin-publisher.md).
Antes de ativar em produção, cubra também `PUT /api/admin/drafts/profile`
e `POST /api/admin/publish/profile` no limite de requisições por IP.
Não é preciso ampliar permissões da GitHub App.

## Reverter uma edição de perfil

Crie um novo PR da `main` atual restaurando `content/profile.json` a partir
da versão conhecida. Confira se a imagem que ele referencia existe nessa
branch; restaure a imagem correspondente no mesmo PR se necessário. As
versões anteriores continuam no histórico do Git. Passe pelo review e pela
CI normais; não use rollback direto da Vercel para reverter só o perfil.
