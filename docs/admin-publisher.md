# Criar um PR de Experiências pelo painel

Para editar texto e foto de perfil, veja [Perfil e foto](admin-profile.md).

Na etapa **Revisar publicação**, confira as duas traduções e o aviso do repositório
público. **Criar PR para revisão** envia apenas a versão salva que você conferiu.
O painel mostra o link quando o GitHub confirma o PR em rascunho. O site não muda
até o merge manual e o deploy. Veja [como pedir revisão do Codex](admin-codex-review.md) e
[como acompanhar o PR e o deploy](admin-publications.md).
Abrir a prévia, revisar ou voltar à edição não
envia nada ao GitHub.

## Ativar, separadamente do login

O publicador fica desligado por padrão, inclusive em previews da Vercel. Primeiro
valide a [autenticação](admin-auth.md) e o [rascunho privado](admin-drafts.md).
Proteja a `main` com PR e CI obrigatórios e **sem bypass para a App**; não habilite
o publicador antes de conferir essa regra.

Use a [GitHub App editorial](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-an-installation-access-token-for-a-github-app)
instalada só em `ruanvalente/ruanvalente-portfolio`, com **Contents: Read and
write** e **Pull requests: Read and write**, sem permissões de Administration,
Workflows ou Secrets. A App não é o OAuth App de login. Os tokens são gerados no
servidor para esse único repositório e revogados ao terminar a tentativa.
Nunca envie a chave pelo chat ou faça commit dela.

Na Vercel, adicione somente no ambiente **Production**:

| Variável | Valor |
| --- | --- |
| `ADMIN_PUBLISH_APP_ID` | App ID numérico da GitHub App editorial. |
| `ADMIN_PUBLISH_INSTALLATION_ID` | ID da instalação no repositório. Não é o App ID. |
| `ADMIN_PUBLISH_PRIVATE_KEY` | Conteúdo do PEM, como variável sensível do servidor. |
| `ADMIN_PUBLISH_ENABLED` | `true` somente depois de validar configuração e proteção da branch. |

No [firewall da Vercel](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting),
proteja também `POST /api/admin/publish/experiences` com limitação por IP antes
de ativar. Depois, reimplante. Para desabilitar, retire a flag e reimplante. Em caso
de incidente, suspenda a instalação e rotacione a chave da App.

## Estados e recuperação

- A rota aceita apenas requisição da origem canônica com sessão do dono. O servidor
  recupera a revisão privada sem cache, confere ambas as traduções e exige mudança
  publicável na versão atual da `main`. Experiências ocultas e propriedades de
  rascunho não vão para o arquivo público.
- O único caminho gravável é `content/experiences.json`. O publicador cria
  `editorial/experiences-<chave>` a partir do SHA conferido e abre o PR como
  rascunho. A chave é derivada do SHA e da revisão salva. Não há merge,
  atualização forçada de branch, comentário automático do Codex nem deploy direto.
- Se a resposta se perder depois da gravação, tente novamente com a mesma revisão.
  A branch pode já existir no repositório público mesmo sem PR. Só é reaproveitada
  se o commit tiver como pai a base conferida e a árvore de conteúdo esperada.
  PR já vinculado à revisão não é reaberto nem duplicado.
- Se a base ou a revisão mudou, volte à edição. O rascunho não é sobrescrito.
  Se a `main` mudou, preserve o texto antes de conciliar com a base atual e
  conferir outra vez. Não mova nem reutilize a branch gerada manualmente.

## Validação

Os testes de navegador usam o build do app, armazenamento simulado e uma API
GitHub simulada e isolada. Validam criação em rascunho, erro após gravar a branch,
reenvio da mesma revisão e bloqueio de edição incompleta. Nenhum PR editorial
real é criado pela suíte. A configuração da produção e a primeira publicação
real devem ser validadas separadamente; use apenas conteúdo que pode ser público.
