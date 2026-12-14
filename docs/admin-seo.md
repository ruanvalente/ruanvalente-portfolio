# SEO editorial

`/admin/seo` edita título (100 caracteres), descrição (240), imagem e texto alternativo (160) por idioma. A imagem aceita formatos raster JPEG/PNG/WebP sem animação, até 2 MiB e de 1200 × 630 a 4096 px por lado. O servidor valida o formato, aplica orientação/recorte e gera WebP sem metadados com nome baseado no conteúdo. Salve uma imagem por vez. **Usar imagem padrão** limpa a personalização do idioma, preservando o gerador público atual.

A prévia abre apenas a revisão privada salva; desconectados não a veem. Ela não consulta crawlers nem reproduz exatamente nenhuma rede social. O site usa exclusivamente o JSON e os arquivos públicos da versão que foi implantada. O editor não modifica domínio, rotas, URLs canônicas, hreflang, sitemap nem regras de indexação.

Antes de publicar, confira os dois idiomas e complete o texto alternativo das imagens personalizadas. A confirmação cria um PR público em rascunho apenas para `content/seo.json` e até duas imagens aprovadas. O merge e o deploy seguem manuais.
