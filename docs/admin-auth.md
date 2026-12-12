# Autenticação do painel do portfólio

A rota `/admin` serve exclusivamente à conta GitHub de ID numérico `6674232` (Ruan Valente). Mudanças no nome de usuário não alteram a permissão. Não há cadastro, acesso por e-mail ou permissão para publicar por meio da credencial de login. A GitHub App editorial e sua chave privada são independentes.

## Ativação

O painel e o callback retornam 404 por padrão. Previews da Vercel não habilitam o painel, mesmo com configuração acidental. Para testar OAuth de verdade antes de ativar produção, use um OAuth App separado com callback local em `http://127.0.0.1:3000/api/admin/auth/callback/github`. Configure e acesse sempre o mesmo host e porta. As credenciais locais devem ficar em `.env.local`, fora do Git.

1. Crie um [GitHub OAuth App](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app) exclusivo para login. Deixe o Device Flow desabilitado. Na produção, fixe o callback exatamente em `https://<host-canônico>/api/admin/auth/callback/github`. Não use o Client ID ou a chave privada da App publicadora.
2. Antes de habilitar, configure a [limitação de tráfego da Vercel](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting): caminho começando com `/api/admin/auth/`, por IP, resposta `429`, 12 requisições por 60 segundos como ponto de partida. A regra cobre login, callback e logout. Não habilite o painel se a regra não estiver ativa. Não há contador em memória no aplicativo.
3. No projeto da Vercel, configure estas variáveis **somente em Production**. Não copie credenciais para Preview, GitHub Actions ou código.

| Variável | Valor |
| --- | --- |
| `AUTH_URL` | Origem canônica HTTPS sem barra final nem caminho. Para QA local, a origem loopback cadastrada. |
| `AUTH_SECRET` | Segredo de sessão gerado separadamente, por exemplo com `openssl rand -base64 32`. |
| `AUTH_GITHUB_ID` | Client ID do OAuth App de login. |
| `AUTH_GITHUB_SECRET` | Client secret do OAuth App de login. |
| `ADMIN_AUTH_ENABLED` | `true` somente quando as credenciais e o limite estiverem prontos. |

4. Depois de implantar a configuração, valide o login do dono e o logout, confirme que uma conta não autorizada não recebe sessão, que a origem alternativa não é aceita, e verifique a regra `429` no firewall. Não compartilhe chaves, tokens nem identificadores de sessão como evidência.

## Segurança e recuperação

- Auth.js gerencia OAuth com `state` e PKCE e emite um cookie de sessão HttpOnly e SameSite=Lax, com Secure em HTTPS. A sessão expira no máximo uma hora após o login, sem renovação deslizante. Não guardamos o token GitHub no cookie, na resposta ou em armazenamento. O OAuth não pede scopes adicionais.
- Recomenda-se ativar MFA e passkey na conta GitHub e guardar os códigos de recuperação fora do portfólio. O OAuth do painel não prova que a sessão usou MFA.
- Sair apaga o cookie atual. Para invalidar imediatamente todas as sessões, desative o painel ou troque `AUTH_SECRET` e reimplante. Em incidente com GitHub, revogue a autorização na conta e rotacione o segredo do OAuth App se necessário.
- Em novas páginas, leituras e mutações, use `adminAuthForHost` e `hasAdminSession` no próprio ponto servidor de acesso. Para mutações, verifique também o cabeçalho `Origin` contra a origem canônica antes de processar dados. Não confie apenas no layout ou no botão oculto.
- `bun run test:e2e` usa dois servidores loopback: painel desligado e configuração com valores sintéticos. Exercita o redirecionamento OAuth sem ir ao GitHub e a sessão com cookies de teste. O teste não substitui a validação real em conta e ambiente controlados.
