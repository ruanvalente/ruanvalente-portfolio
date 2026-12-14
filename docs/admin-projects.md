# Projetos e destaques no painel

Em **Projetos**, escolha um item existente ou use **Novo projeto**. Preencha título e descrição em PT-BR e EN, escolha uma categoria, selecione tecnologias ativas e adicione links HTTPS. Links de repositório devem apontar ao projeto no GitHub. As âncoras e os identificadores existentes não são editáveis.

Escolha um modelo existente para **Fixar como destaque**. Use **Subir** e **Descer** para ordenar a lista ativa no editor: catálogo e destaques têm ordens distintas. **Desafixar destaque** devolve o item ao catálogo. **Ocultar no portfólio** retira o item das duas áreas sem apagar o identificador ou quebrar referências internas. Os modelos atuais usam ilustrações existentes e não recebem fotos, HTML, embeds ou scripts.

1. **Salvar rascunho** grava somente no armazenamento privado. O site não muda.
2. **Prévia dos projetos** abre a revisão salva em uma rota privada. Troque PT-BR/EN e teste filtros, links, ordem e visibilidade sem alterar a Home pública.
3. **Criar PR para revisão** só aparece quando a publicação está habilitada, o conteúdo mudou e os projetos visíveis estão completos nos dois idiomas. O PR público contém apenas `content/projects.json`; não muda o site até passar por revisão, merge manual e deploy.

Se outra aba salvar antes de você, copie o que quiser reaproveitar antes de recarregar. Se mudar a versão publicada, confira a nova base antes de salvar novamente. Projetos que chegaram nessa versão entram com os dados publicados, sem substituir as edições do seu rascunho. O seletor não aceita novas referências a tecnologias arquivadas; usos publicados são preservados.

A Home em `/` e `/pt-br` continua lendo os dados versionados no build. A prévia exige sessão do proprietário, tem cache privado desabilitado e não é indexada.
