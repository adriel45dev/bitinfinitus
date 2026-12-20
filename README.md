<p align="center">
  <img src="site/assets/og/bitinfinitus.png" alt="bitinfinitus: ferramentas open source que rodam no navegador" width="720">
</p>

# bitinfinitus

**bitinfinitus** é uma coleção de ferramentas **open source** que rodam direto no navegador.

A ideia é simples: ferramentas úteis e bonitas, que qualquer pessoa abre e usa na hora, sem instalar nada, sem criar conta e sem enviar seus arquivos para servidor nenhum. Todo o processamento acontece no seu computador, e o código de cada ferramenta está aqui, aberto para estudar, adaptar e melhorar.

🌐 **Acesse:** [bitinfinitus.vercel.app](https://bitinfinitus.vercel.app)

## Princípios

- **Roda no navegador.** Nada para instalar: abriu a página, já está funcionando.
- **Privado por padrão.** Seus vídeos, imagens e textos não saem da sua máquina.
- **Gratuito e sem cadastro.** Sem login, sem limite de uso, sem marca d'água.
- **Código aberto.** Tudo sob licença MIT, escrito para ser lido e reaproveitado.
- **Leve.** HTML, CSS e JavaScript puros, sem frameworks nem etapa de compilação.

## Ferramentas

### [ASCII Live](https://bitinfinitus.vercel.app/ascii-live/)

Transforma qualquer vídeo em arte ASCII colorida, ao vivo. Você envia o vídeo, ajusta o visual em tempo real e exporta o resultado em MP4, com o áudio original.

<p align="center">
  <a href="https://bitinfinitus.vercel.app/ascii-live/">
    <img src="docs/ascii-live.png" alt="ASCII Live no formato Vídeo + código, com uma trilha sonora em loop: fogos de artifício em arte ASCII em cima, o código do algoritmo sendo digitado embaixo e os controles de trilha sonora na barra lateral" width="900">
  </a>
</p>

- Renderização em **WebGL**, rápida o bastante para ajustar tudo enquanto o vídeo toca.
- Controle de colunas, conjunto de caracteres, cores, gama, contraste, brilho (*bloom*) e linhas de varredura.
- Presets prontos e botão para voltar ao padrão.
- **Trilha sonora externa:** adicione uma música ou narração e escolha entre **Loop** (o vídeo repete até a trilha acabar) ou **Cortar** (a trilha termina junto com o vídeo, com fade-out), com controle do ponto de início da trilha e volume separado para a trilha e para o som original. Há uma trilha de exemplo para experimentar: *Convergence*, de adriel.45.
- Dois formatos de exportação:
  - **Só ASCII:** o vídeo na proporção original.
  - **Vídeo + código 9:16:** 1080×1920 para Reels, TikTok e Shorts, com o vídeo em cima e o código do algoritmo sendo digitado embaixo, sincronizado com o vídeo.

Para vídeos longos ou máxima qualidade, há também uma versão de linha de comando em Python: [`ascii_video.py`](ascii_video.py).

### Próximas ferramentas

O bitinfinitus está só começando. Novas ferramentas vão entrar seguindo os mesmos princípios: úteis, rodando no navegador e com o código aberto. Sugestões são bem-vindas nas [issues](https://github.com/adriel45dev/bitinfinitus/issues).

## Estrutura do repositório

```
site/               o site publicado
├── index.html      página inicial do bitinfinitus
├── assets/         identidade visual, ícones e imagens de compartilhamento
└── ascii-live/     a ferramenta ASCII Live (HTML, CSS e JS)
api/                funções serverless do site
tools/              scripts de apoio (vídeo de exemplo, imagens Open Graph)
docs/               imagens deste README
ascii_video.py      versão de linha de comando do ASCII Live
```

Cada ferramenta vive na própria pasta dentro de `site/` e é independente das outras.

## Rodar localmente

```
cd site
python -m http.server 8000
```

Depois abra http://localhost:8000. Para ver também as versões em inglês e espanhol, gere-as antes com `node tools/build-i18n.mjs`.

## Idiomas

O site está em **português** (raiz), **inglês** (`/en/`) e **espanhol** (`/es/`).

- As páginas em português, em `site/`, são a fonte. As versões traduzidas são geradas no build da Vercel por [`tools/build-i18n.mjs`](tools/build-i18n.mjs) e não ficam no repositório.
- Todas as traduções estão num único dicionário, [`site/assets/i18n.js`](site/assets/i18n.js), indexado pelo próprio texto em português. Ele traduz o HTML no build e, no navegador, os textos criados pelo JavaScript (pela função `t()`).
- Cada página tem um seletor PT · EN · ES, links `hreflang` e entra no sitemap nos três idiomas. Quem chega com o navegador em outro idioma vê uma sugestão discreta, sem redirecionamento automático.

Ao mudar um texto em português, rode `node tools/build-i18n.mjs --check`: ele lista o que ficou sem tradução.

## Contribuir

Correções, melhorias, traduções e ideias de novas ferramentas são bem-vindas. Abra uma issue para conversar ou envie um pull request.

Ao adicionar uma ferramenta nova, crie a pasta dela em `site/`, inclua um card na página inicial, acrescente o endereço na lista `PAGES` de [`api/seo.js`](api/seo.js) (para que ela entre no sitemap) e em `PAGES` de [`tools/build-i18n.mjs`](tools/build-i18n.mjs) (para que seja traduzida).

## Licença

[MIT](LICENSE) © 2026 Adriel Alves. Você pode usar, copiar, modificar e redistribuir o código, inclusive para fins comerciais, desde que mantenha o aviso de copyright e a licença.
