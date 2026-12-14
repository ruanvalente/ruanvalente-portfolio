# Catálogo de tecnologias

Em **Admin → Tecnologias**, use **Catálogo** para cadastrar, nomear, ordenar ou arquivar tecnologias. O ID é gerado na criação e não muda quando o nome muda. Só os nove ícones já usados pelo site podem ser selecionados; não há upload de SVG. Quando uma competência já tinha rótulos diferentes por idioma, os dois continuam disponíveis.

Em **Categorias**, crie ou reordene grupos, escreva o nome e a descrição em PT-BR e EN e organize os itens. Em **Faixa de destaques**, organize a faixa estática e os selos da stack. Mudar a ordem do catálogo não muda automaticamente a ordem dessas listas. Arquivar esconde nas novas escolhas, mas mantém os usos existentes até que sejam retirados explicitamente da respectiva lista. Experiências anteriores que gravaram nomes continuam resolvendo pelos aliases; novas escolhas gravam IDs.

1. Salve o rascunho privado; isso não muda a Home. O painel usa a mesma sessão e o mesmo Blob privado já configurados para os outros rascunhos.
2. Abra **Prévia do catálogo** e compare a faixa e as competências em PT-BR e EN. Experiências e projetos usam o catálogo publicado até o merge.
3. Marque a confirmação e crie o PR em rascunho. O único arquivo editorial permitido é `content/technologies.json`. O PR é público depois de criado; nunca inclua conteúdo privado.
4. No GitHub, marque como pronto para revisão e peça `@codex review` manualmente apenas se a revisão não tiver iniciado. Revise e faça o merge manualmente com CI verde. O painel não mescla nem faz deploy por conta própria.

Se outra aba salvar, seu conteúdo continua na aba original; não há sobrescrita silenciosa. Se a base mudar, compare a versão atual antes de confirmar a rebase. Referências publicadas e IDs reservados não podem desaparecer. Para desfazer uma publicação, reverta o PR de conteúdo após conferir se outras seções já usam IDs adicionados por ele.
