# Régua de desempenho da Home

Baseline da [#117](https://github.com/ruanvalente/ruanvalente-portfolio/issues/117):
`bbc82dad658d197cf5d82d36d9b75359397fabe4` (`main` antes do redesign).
A régua não modifica layout, admin ou dependências de runtime.

## Repetir

```bash
bun install --frozen-lockfile
bun run build
bun run budget:check
bun x --no-install playwright install chromium
bun run start --hostname 127.0.0.1 --port 9037
```

Em outro terminal:

```bash
node test/performance/measure-home-lab.mjs http://127.0.0.1:9037 > home-lab.json
```

O script usa o Chromium do Playwright; para repetir com outra instalação,
defina `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`. O JSON traz navegador,
rota, réplica, URL, compressão, bytes e início de cada requisição JS.
Compare os SHAs base/candidato no mesmo computador com esse protocolo.

## O que é medido

- **JS inicial:** URLs únicas de `script src` (exceto `nomodule`),
  `modulepreload` e `preload as=script` presentes no HTML. O gate da CI
  pede gzip e soma os corpos como chegaram; se um script vier sem
  compressão, conta inteiro. O teto de **250.000 B** vale por rota.
- **JS adicional:** respostas JS concluídas com HTTP 200, não
  declaradas no HTML, até dois segundos após `load`, separadas pelo
  início da requisição antes ou depois da mutação de `data-theme` pelo
  efeito React existente. Isso verifica um efeito, **não** o fim da
  hidratação. Scripts declarados no HTML continuam no grupo inicial,
  mesmo se requisitados tarde. `encodedBodySize` exclui cabeçalhos;
  registre `Content-Encoding`. Inline, CSS, imagens, fontes e payloads
  RSC não são requisições JS nesse orçamento.
- **LCP/CLS de laboratório:** último candidato LCP e maior sessão CLS
  observada sem interação. Chromium headless, novo contexto por visita,
  cache HTTP desligado e sem service worker. Servidor local persistente,
  desktop 1440×900/DPR 1 e mobile emulado 390×844/DPR 2 com toque, tema
  claro, movimento normal, sem limitação artificial de rede/CPU. Cinco
  visitas por rota/perfil, alternadas. Não mede partida fria do servidor,
  CDN, cliques/rolagem, sessão completa nem INP. Sem dado de campo;
  [não extrapolar laboratório para p75 real](https://web.dev/articles/lab-and-field-data-differences).

## Rodada original do baseline

Resultados observados no build da base, antes de reconstruir o patch.
Linux x86_64, Node 24.24.0, Bun 1.3.6, Next.js 16.5.1, Chromium
158.0.8127.0 e Playwright 1.66.0.

| Rota | Perfil | JS inicial | JS adicional antes/depois do efeito | LCP mediano (mín.–máx.) | CLS mediano |
| --- | --- | ---: | ---: | ---: | ---: |
| `/` | Desktop | 244.185 B | 0 B / 0 B | 140 ms (108–588) | 0 |
| `/` | Mobile emulado | 244.185 B | 0 B / 0 B | 200 ms (124–380) | 0 |
| `/pt-br` | Desktop | 244.185 B | 0 B / 0 B | 128 ms (100–312) | 0 |
| `/pt-br` | Mobile emulado | 244.185 B | 0 B / 0 B | 156 ms (116–272) | 0 |

**244.185 B transferidos** por rota, com gzip solicitado no gate HTTP:
13 scripts gzip (243.230 B) e um sem compressão (955 B).
**5.815 B de margem**. A contagem foi idêntica nas 20 visitas Chromium.
O JSON bruto dessa rodada se perdeu com o ambiente; os valores acima
são o registro da medição original, não uma nova medição.
