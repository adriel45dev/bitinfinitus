# bitinfinitus

Um repositório de ferramentas **open source** que rodam direto no navegador: gratuitas, sem cadastro e sem enviar seus arquivos para servidor nenhum.

## Ferramentas

| Ferramenta | O que faz |
|---|---|
| [**ASCII Live**](site/ascii-live/) | Transforma vídeos em arte ASCII colorida, com ajuste ao vivo e exportação em MP4. Tem dois formatos: **Só ASCII** (proporção original) e **Vídeo + código 9:16** (1080×1920 para Reels/TikTok/Shorts, com o código sendo digitado embaixo). |

Ferramentas de apoio:

| Arquivo | O que é |
|---|---|
| [`ascii_video.py`](ascii_video.py) | Versão de linha de comando do ASCII Live (Python + ffmpeg), para vídeos longos ou máxima qualidade. |
| [`tools/make_sample.py`](tools/make_sample.py) | Gera o vídeo de exemplo do ASCII Live: fogos de artifício sobre uma cidade, 100% procedural, sem imagens de terceiros. |

## Estrutura

```
site/                       publicado como raiz do site
├── index.html              home do bitinfinitus (lista de ferramentas + apoio)
├── obrigado.html           página de retorno depois da doação
├── assets/                 identidade visual, card de doação e prévias
│   ├── site.css  donate.css  donate.js  favicon.svg
│   └── ascii-live-preview.mp4 / .jpg
└── ascii-live/             a ferramenta ASCII Live
    ├── index.html
    ├── css/style.css
    ├── js/ascii.js  editor.js  app.js
    └── media/exemplo.mp4
api/
├── donate.js               função serverless: cria o Pix na LivePix
└── seo.js                  gera /sitemap.xml e /robots.txt (rewrites no vercel.json)
```

## SEO

`/sitemap.xml` e `/robots.txt` são gerados pela função [`api/seo.js`](api/seo.js) com o domínio da própria requisição, então funcionam em qualquer endereço (`*.vercel.app` ou domínio próprio). Para fixar o domínio canônico, defina `SITE_URL` na Vercel. **Ao criar uma nova ferramenta, acrescente a página na lista `PAGES` desse arquivo.**

### Imagens de compartilhamento (Open Graph)

Cada página tem uma imagem 1200×630 em `site/assets/og/` (`bitinfinitus.png` para a home, `ascii-live.png` para o ASCII Live). As redes sociais exigem endereços absolutos, então o HTML usa o marcador `{{SITE_URL}}`, trocado pelo domínio real no build da Vercel por [`tools/inject-site-url.mjs`](tools/inject-site-url.mjs) (usa `SITE_URL` ou, na falta dele, o domínio de produção da Vercel).

Para alterar as imagens, edite os modelos em [`tools/og/`](tools/og/) e rode `node tools/og/render.mjs` (precisa de Chrome ou Edge).

## Doações (“Um café para o programador”)

O card de doação (R$ 2, 5, 10 ou outro valor, de R$ 1 a R$ 1.000) chama `POST /api/donate`. Essa função roda **no servidor da Vercel**, obtém um token OAuth2 da [LivePix](https://docs.livepix.gg/api) (`client_credentials`, escopo `payments:write`), cria o pagamento e devolve o link do checkout Pix. Depois de pagar, a LivePix leva o visitante para `/obrigado.html`.

**As credenciais nunca ficam no código.** Configure em *Vercel → Project → Settings → Environment Variables*:

| Variável | Valor |
|---|---|
| `LIVEPIX_CLIENT_ID` | ID do cliente do seu app LivePix |
| `LIVEPIX_CLIENT_SECRET` | segredo do cliente |
| `SITE_URL` *(opcional)* | endereço público, ex.: `https://bitinfinitus.vercel.app` (por padrão usa o domínio da requisição) |

Depois de salvar as variáveis, faça um novo deploy (*Deployments → Redeploy*).

## Rodar localmente

```
cd site
python -m http.server 8000
# abra http://localhost:8000
```

O servidor do Python não executa a função `/api/donate`; para testar doações localmente use `vercel dev` (com as variáveis em um `.env.local`, que o `.gitignore` já ignora).

## Publicar (Vercel)

Importe o repositório em https://vercel.com/new e clique em *Deploy*. O [`vercel.json`](vercel.json) publica a pasta `site/` sem etapa de build, e a pasta `api/` vira a função serverless. Cada `git push` na `main` publica de novo.

## Licença

[MIT](LICENSE) © 2026 Adriel Alves. Você pode usar, copiar, modificar e redistribuir o código, inclusive para fins comerciais, desde que mantenha o aviso de copyright e a licença.
