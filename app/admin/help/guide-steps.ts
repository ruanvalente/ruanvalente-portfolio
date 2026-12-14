export const guideSteps = [
  {
    id: "experiencias-desktop",
    title: "Experiências no desktop",
    caption: "Desktop · Experiências e edição lado a lado · dados fictícios",
    alt: "Lista de experiências à esquerda e formulário da experiência selecionada à direita.",
    instructions: [
      "Abra Experiências e escolha Abrir rascunho.",
      "Selecione uma experiência na lista ou clique em Nova experiência.",
    ],
    next: "Edite a experiência. No celular, a lista abre em uma tela separada.",
  },
  {
    id: "lista-mobile",
    title: "Lista no celular",
    caption: "Mobile · lista de Experiências · dados fictícios",
    alt: "Lista no celular com os controles Nova experiência e Ordenar acima dos itens.",
    instructions: [
      "Toque em Nova experiência ou no botão de editar de um item.",
      "Para reorganizar os itens, toque em Ordenar e use os botões de mover.",
    ],
    next: "Abra a experiência que você quer editar.",
  },
  {
    id: "editor-mobile",
    title: "Editor no celular",
    caption:
      "Mobile · editor com os dois idiomas disponíveis · dados fictícios",
    alt: "Formulário com campos de empresa e datas, opção de idioma e botão Salvar rascunho no final.",
    instructions: [
      "Preencha empresa, período e tecnologias. Deixe o mês final vazio se a experiência for atual.",
      "Preencha Cargo e Descrição em PT-BR e EN. Você pode salvar com uma tradução pendente, mas precisa completá-la antes de criar o PR.",
      "Toque em Salvar rascunho e espere Rascunho salvo. Esse passo é privado e não muda o site.",
    ],
    next: "Toque em Prévia para conferir a revisão salva.",
  },
  {
    id: "previa-mobile",
    title: "Prévia no celular",
    caption: "Mobile · revisão salva na prévia privada · dados fictícios",
    alt: "Prévia privada com indicador de revisão salva, seletores de idioma e tema e a experiência no layout do site.",
    instructions: [
      "Confira se aparece Revisão salva. Se aparecer Alterações não salvas, volte à edição, salve e abra a prévia novamente.",
      "Alterne PT-BR e EN. Use Claro e Escuro para conferir o resultado nos dois temas.",
    ],
    next: "Toque em Revisar publicação.",
  },
  {
    id: "revisao",
    title: "Revisão das mudanças",
    caption:
      "Desktop · comparação do publicado com o rascunho · dados fictícios",
    alt: "Comparação lado a lado com os valores No site e No rascunho e o botão Criar PR para revisão.",
    instructions: [
      "Compare No site e No rascunho e confira se a revisão salva é a que você abriu na prévia.",
      "Se houver tradução pendente ou alterações não salvas, volte à edição, ajuste e salve novamente.",
      "Clique em Criar PR para revisão apenas quando o conteúdo puder ficar público no GitHub. O site não muda nessa etapa.",
    ],
    next: "Abra o PR criado no GitHub e marque Ready for review com a conta conectada ao Codex.",
  },
  {
    id: "acompanhamento",
    title: "Acompanhamento do PR",
    caption: "Mobile · detalhes de uma publicação simulada · dados fictícios",
    alt: "Detalhes da publicação com etapas separadas para PR, CI, Codex, merge e deploy.",
    instructions: [
      "Em Publicações, abra o item correspondente e use Atualizar status. Se o Codex não iniciar após Ready for review, comente @codex review uma vez no GitHub.",
      "Com CI verde e Codex sem pendências no commit atual, revise e faça o merge manual no GitHub.",
      "Volte ao painel e confira o deploy. PR criado ou merge concluído não significa que a nova versão já está no ar.",
    ],
    next: "Confira o site público só depois de o deploy em produção ser confirmado.",
  },
] as const;

export type GuideStepId = (typeof guideSteps)[number]["id"];
