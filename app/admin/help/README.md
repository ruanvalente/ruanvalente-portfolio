# Manutenção da Ajuda editorial

Se os rótulos das telas mudarem, atualize o passo correspondente em
`guide-steps.ts` e confira os seis passos desde **Experiências** até
**Acompanhar PR**. O teste `admin-help.e2e.ts` verifica navegação,
autorização, largura e orçamento das imagens.

Para atualizar um print, use o build do painel em loopback com as fixtures
de sessão, Blob e GitHub da suíte Playwright. Não use produção, credenciais
reais ou dados pessoais. Monte exemplos de experiências fictícias e recorte
a área principal, sem o cabeçalho de conta ou dados identificáveis. Capture
desktop a 1440 × 900 e mobile a 390 × 844; recorte ou inclua a rolagem quando
necessário para mostrar o controle explicado no passo.

Comprima os prints como WebP. Em `screenshots.json`, salve dimensões
intrínsecas e o WebP em base64, indexado pelo ID do passo. Não copie para
`public/`: a Ajuda e as imagens só são servidas após verificar a sessão do
proprietário, e o guia não usa o otimizador público de imagens. As seis
imagens juntas têm teto de 220 kB de WebP. Em `guide-steps.ts`, mantenha
legenda, texto alternativo e instruções equivalentes em texto.
