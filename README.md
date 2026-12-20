# ASCII Live

Transforma vídeos em arte ASCII colorida.

| Parte | O que é |
|---|---|
| [`site/`](site/) | Site estático: envie um vídeo, ajuste ao vivo e exporte em MP4. Tudo roda no navegador (WebGL), nenhum arquivo é enviado para servidor. |
| [`ascii_video.py`](ascii_video.py) | Versão de linha de comando (Python + ffmpeg) para vídeos longos ou máxima qualidade. |
| [`tools/make_sample.py`](tools/make_sample.py) | Gera o vídeo de exemplo do site (`site/media/exemplo.mp4`): fogos de artifício sobre uma cidade, 100% procedural, sem imagens de terceiros. |

## Formatos de exportação (site)

- **Só ASCII**: mantém a proporção do vídeo original.
- **Vídeo + código (9:16)**: saída vertical 1080×1920 para Reels/TikTok/Shorts. O vídeo ASCII fica em cima e uma janela de editor embaixo, com o código sendo digitado em sincronia com o vídeo. O código, o nome do arquivo, o tamanho da fonte e o ritmo da digitação são editáveis.

## Rodar localmente

Basta abrir `site/index.html` no Chrome ou Edge (duplo clique). Para testar como ficará online:

```
cd site
python -m http.server 8000
# abra http://localhost:8000
```

## Publicar

O site é 100% estático (HTML, CSS e JS, sem build). Qualquer hospedagem estática serve; publique **o conteúdo da pasta `site/`**:

- **Vercel** (configurado): importe o repositório em https://vercel.com/new e clique em *Deploy*. O [`vercel.json`](vercel.json) já diz para publicar a pasta `site/` sem build. Cada `git push` na `main` publica de novo.
- **Netlify Drop**: arraste a pasta `site/` em https://app.netlify.com/drop.
- **Cloudflare Pages / Vercel**: novo projeto, diretório de saída `site`, sem comando de build.
- **GitHub Pages**: suba o repositório e, em *Settings → Pages*, publique a pasta `site/` (ou copie o conteúdo para `docs/`).

A gravação usa `MediaRecorder` e `canvas.captureStream`, que precisam de HTTPS quando o site está online (todas as hospedagens acima já usam HTTPS).

## Estrutura do site

```
site/
├── index.html      interface
├── favicon.svg
├── css/style.css   visual (responsivo, funciona no celular)
└── js/
    ├── ascii.js    motor vídeo → ASCII (shader WebGL, bloom, scanlines)
    ├── editor.js   janela de código: destaque de sintaxe, digitação, rolagem
    └── app.js      estado, controles, formatos e exportação
```
