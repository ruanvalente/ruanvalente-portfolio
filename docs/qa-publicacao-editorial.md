# QA seco da decisão de publicação editorial

Prova local do [ADR 0008](adr/0008-publicacao-editorial.md). Os estados e
os SHAs abaixo são fictícios. O resultado `elegível` é apenas uma decisão do
modelo, nunca um merge ou uma promoção. O ensaio não valida serviços, permissões
ou a proteção da branch real e não adiciona rotas, flags ou credenciais.

## Passos

1. Na raiz do repositório, extraia o exemplo e execute com Node.js:

   ```bash
   awk '/^```javascript$/{inside=1; next} inside && /^```$/{exit} inside' docs/qa-publicacao-editorial.md | node --input-type=module
   ```

2. Espere **17/17 cenários secos passaram**. Em qualquer bloqueio de promoção,
   o modelo deve retornar `sha-anterior`, não um falso estado de publicado.
3. O fluxo real continua em **Publicações → detalhe → Atualizar status**,
   que apenas consulta. Não abra novo PR, não ligue auto-merge e não altere
   domínio ou deploy para repetir esta prova. Não há mudança visual a capturar.

```javascript
import assert from "node:assert/strict";

const current = {
  optIn: true,
  ownerConsent: true,
  editorialReady: true,
  branchRules: true,
  paths: ["content/seo.json"],
  verifiedPaths: ["content/seo.json"],
  cleanCodexHead: "head-conferido",
  ciHead: "head-conferido",
  ci: "success",
  human: "approved",
  approvedHead: "head-conferido",
  approvedBase: "base-conferida",
  head: "head-conferido",
  base: "base-conferida",
};

function mergeGate(input) {
  if (!input.optIn || !input.ownerConsent) return "manual";
  if (!input.editorialReady || !input.branchRules) return "escopo";
  if (input.head !== input.approvedHead || input.base !== input.approvedBase)
    return "nova-revisao";
  if (
    !input.paths?.length ||
    input.paths.length !== input.verifiedPaths.length ||
    new Set(input.paths).size !== input.paths.length ||
    input.paths.some((path) => !input.verifiedPaths.includes(path))
  )
    return "diff";
  if (input.cleanCodexHead !== input.head) return "codex";
  if (input.ci !== "success" || input.ciHead !== input.head) return "ci-pr";
  if (input.human !== "approved") return "revisao-humana";
  return "elegível";
}

const release = {
  integrated: "sha-integrado",
  live: "sha-anterior",
  intended: "sha-integrado",
  ci: "success",
  ciSha: "sha-integrado",
  deploy: "ready",
  target: "staged-production",
  deploySha: "sha-integrado",
  trafficHeld: true,
};

function promotionGate(input) {
  const eligible =
    input.trafficHeld &&
    input.intended === input.integrated &&
    input.ci === "success" &&
    input.ciSha === input.integrated &&
    input.deploy === "ready" &&
    input.target === "staged-production" &&
    input.deploySha === input.integrated;
  return [eligible ? "elegível" : "bloqueado", input.live];
}

const mergeCases = [
  ["tudo passa", {}, "elegível"],
  ["modo padrão", { optIn: false }, "manual"],
  ["autorização ausente", { ownerConsent: false }, "manual"],
  ["outro PR ou rascunho", { editorialReady: false }, "escopo"],
  ["proteções inconclusivas", { branchRules: undefined }, "escopo"],
  ["arquivo fora do escopo", { paths: ["app/layout.tsx"] }, "diff"],
  ["revisão ausente", { cleanCodexHead: undefined }, "codex"],
  ["revisão antiga", { cleanCodexHead: "head-antigo" }, "codex"],
  ["check falhou", { ci: "failure" }, "ci-pr"],
  ["revisão humana pendente", { human: "pending" }, "revisao-humana"],
  ["head mudou", { head: "head-novo" }, "nova-revisao"],
  ["base mudou", { base: "base-nova" }, "nova-revisao"],
];
const promotionCases = [
  ["produção preparada com CI certa", {}, "elegível"],
  ["CI da main falhou", { ci: "failure" }, "bloqueado"],
  ["deploy de outro SHA", { deploySha: "sha-divergente" }, "bloqueado"],
  ["só há Preview", { target: "preview" }, "bloqueado"],
  ["sem retenção de tráfego confirmada", { trafficHeld: false }, "bloqueado"],
];

for (const [name, fixture, expected] of mergeCases)
  assert.equal(mergeGate({ ...current, ...fixture }), expected, name);
for (const [name, fixture, expected] of promotionCases)
  assert.deepEqual(promotionGate({ ...release, ...fixture }), [expected, release.live], name);
const count = mergeCases.length + promotionCases.length;
console.log(`${count}/${count} cenários secos passaram`);
```

**Resultado observado:** 17/17 casos passaram em Node.js 24 local. Mesmo
no caso elegível para promoção, o ensaio continua reportando a versão
anterior como servida, porque não executa a promoção. Sem evidência de
isolamento de tráfego real, este ensaio não satisfaz o gate operacional.

## Conferência do painel atual

Com o build local da `main` avaliada, Chromium e serviços em loopback
simulados, passaram os três cenários existentes de Publicações: ver CI e
Codex separadamente e aguardar merge manual; distinguir CI/deploy falhos
e SHA errado do SHA servido; negar histórico e detalhe a quem não tem
sessão do dono. Também passaram os 56 testes focados da tela e dos sinais.
Não houve alteração de interface, acesso ao Vercel de produção ou tentativa
real de merge/promoção. A prova do gate futuro continua sendo a matriz seca,
não os testes da tela atual.
