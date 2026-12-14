# Currículos

No painel, abra **Currículos**. Cada idioma tem seu próprio arquivo público e
seu próprio rascunho. A atualização de um deles não altera o outro.

1. No idioma desejado, selecione um PDF de até 3 MiB, sem senha e com no máximo
   30 páginas, e clique em **Salvar rascunho**.
2. Clique em **Baixar rascunho privado** para conferir o arquivo no seu
   dispositivo. O painel não renderiza o PDF e o visitante continua baixando o
   arquivo publicado. Você também pode descartar o rascunho desse idioma.
3. Se o arquivo deve ficar público, confirme a opção no mesmo idioma e crie o
   PR. A partir desse ponto, o PDF está no GitHub público, mesmo antes do merge:
   remova dados que não queira divulgar antes de confirmar.
4. Revise o PR e faça o merge somente após os checks. Para restaurar um PDF já
   publicado, reverta o commit de conteúdo ou abra um novo PR com a versão
   anterior do mesmo arquivo. O outro idioma e as URLs não precisam mudar.

Os nomes de download permanecem `ruanvalente-resume.pdf` (PT-BR) e
`ruanvalente-resume-en.pdf` (EN). O PR autorizado contém apenas o PDF do
idioma escolhido; a aplicação não grava bytes, nome original ou conteúdo
do arquivo no histórico editorial nem nos logs. A validação verifica formato e
estrutura, não é antivírus: selecione apenas PDFs de origem conhecida.

O QA automatizado gera PDFs fictícios e simula armazenamento e GitHub localmente.
Não é necessário usar credenciais, currículos pessoais ou publicar um arquivo.
