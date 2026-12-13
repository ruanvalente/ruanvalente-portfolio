# Componentes editoriais do painel

A experiência atual já reutiliza `EditorialField` nos campos do rascunho. A troca de idioma, os badges e os rodapés do protótipo são apresentados nos exemplos de QA. A ligação deles às telas vem com o editor e a prévia; ainda não há rota de exemplo, chamada ao GitHub nem publicação.

| Componente             | Como usar                                                                                                                                                                                                 |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `EditorialField`       | Recebe `label`, e opcionalmente `hint` e `error`. Espalhe as propriedades retornadas em um único `input`, `select` ou `textarea`. O campo recebe um ID, as descrições e o estado inválido quando há erro. |
| `EditorialLanguage`    | Passe o idioma selecionado, a completude de cada tradução e a função de troca. Os rádios nativos têm seleção única e aceitam setas. “Pendente” indica tradução incompleta, não bloqueia a troca.          |
| `EditorialStatusBadge` | Passe `draft`, `published` ou `private`. Cada status tem texto; só mostre “Publicado” se a tela confirmar esse estado.                                                                                    |
| `EditorialActions`     | Passe `advance="preview"` para a edição ou `advance="review"` para seguir à revisão. Omitir `onSave` deixa só a ação de avançar. O rodapé entra no fluxo do conteúdo e não cobre os campos.               |

Exemplo de campo:

```tsx
<EditorialField
  label="Cargo"
  hint="Use o cargo no idioma selecionado."
  error={erroDoCargo}
>
  {(control) => (
    <input
      {...control}
      value={cargo}
      onChange={(event) => setCargo(event.target.value)}
    />
  )}
</EditorialField>
```

- **Normal:** as ações habilitadas executam apenas as funções fornecidas pela tela. `notice` é a mensagem de estado.
- **Salvando:** `pending` informa que o rascunho está sendo salvo e impede novos acionamentos sem remover o foco.
- **Erro:** `error` anuncia a falha. A tela decide quais ações continuam disponíveis por meio de `saveDisabled` e `advanceDisabled`.

Os exemplos usam `Card`, `Button`, `Badge` e os tokens já disponíveis. Para ver os estados com conteúdo fictício e o CSS de produção, rode `bun run build` e `bun run test:e2e admin-editorial.e2e.ts`. As capturas saem em `test-results/` e são de viewports simuladas. O Playwright checa geometria, semântica e teclado; as funções de ação, a atualização de idioma e os estados dinâmicos são verificados pelos testes de componente.
