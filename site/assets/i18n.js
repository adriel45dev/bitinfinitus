/* ==========================================================================
   i18n.js — traduções do bitinfinitus (português → inglês e espanhol)

   O dicionário é indexado pelo próprio texto em português (com os espaços
   normalizados). Ele é usado em dois momentos:
     - no build (tools/build-i18n.mjs), para gerar /en/ e /es/ a partir das
       páginas em português;
     - no navegador, pela função t(), para os textos criados pelo JavaScript.
   Variáveis entram como {nome}: t("Doar {v} com Pix", { v: "R$ 2,00" }).

   Para adicionar um texto novo: escreva a página em português, rode
   "node tools/build-i18n.mjs --check" e acrescente aqui o que ele listar.
   ========================================================================== */
window.I18N_STRINGS = {
  en: {
    // ---- home
    "bitinfinitus — ferramentas open source no navegador": "bitinfinitus — open source tools in your browser",
    "bitinfinitus é uma coleção de ferramentas open source, gratuitas e sem cadastro, que rodam direto no seu navegador. Comece pelo ASCII Live: vídeo em arte ASCII.":
      "bitinfinitus is a collection of free, open source tools that run right in your browser, no sign-up needed. Start with ASCII Live: video to ASCII art.",
    "Ferramentas gratuitas, de código aberto e que não enviam seus arquivos para servidor nenhum.":
      "Free, open source tools that never upload your files to any server.",
    "bitinfinitus: ferramentas abertas que rodam no seu navegador": "bitinfinitus: open tools that run in your browser",
    "bitinfinitus, início": "bitinfinitus, home",
    "Ferramentas": "Tools",
    "Apoiar": "Support",
    "Idioma": "Language",
    "&gt;_ open source · grátis · sem cadastro": "&gt;_ open source · free · no sign-up",
    "Ferramentas abertas que rodam no seu navegador.": "Open tools that run in your browser.",
    "O bitinfinitus reúne ferramentas gratuitas e de código aberto. Tudo é processado no seu computador: nenhum arquivo é enviado para servidor nenhum.":
      "bitinfinitus brings together free, open source tools. Everything is processed on your computer: no file is ever uploaded to a server.",
    "Experimentar o ASCII Live": "Try ASCII Live",
    "Ver o código": "View the code",
    "1 disponível · mais a caminho": "1 available · more on the way",
    "Abrir o ASCII Live": "Open ASCII Live",
    "Ativar o som da prévia": "Turn on the preview sound",
    "Desativar o som da prévia": "Turn off the preview sound",
    "ouvir": "listen",
    "Transforme qualquer vídeo em arte ASCII colorida, ajuste ao vivo, adicione uma trilha sonora e exporte em MP4, inclusive no formato vertical com código sendo digitado, pronto para Reels, TikTok e Shorts.":
      "Turn any video into colorful ASCII art, tweak it live, add a soundtrack and export to MP4, including a vertical format with code being typed, ready for Reels, TikTok and Shorts.",
    "vídeo": "video",
    "trilha sonora": "soundtrack",
    "Abrir": "Open",
    "Código": "Code",
    "Próxima ferramenta em breve": "Next tool coming soon",
    "Próxima ferramenta": "Next tool",
    "Em desenvolvimento. Tem uma ideia? Sugira no GitHub.": "In the works. Have an idea? Suggest it on GitHub.",
    "Apoie o projeto": "Support the project",
    "O bitinfinitus é feito no tempo livre e mantido sem anúncios e sem rastreadores. Se alguma ferramenta te ajudou, considere pagar um café:":
      "bitinfinitus is built in spare time and kept free of ads and trackers. If a tool helped you, consider buying a coffee:",
    "mantém as ferramentas gratuitas e no ar;": "keeps the tools free and online;",
    "financia as próximas ferramentas;": "funds the next tools;",
    "todo o código continua aberto para todos.": "all the code stays open for everyone.",
    "bitinfinitus · ferramentas open source ·": "bitinfinitus · open source tools ·",
    "licença MIT": "MIT license",

    // ---- página de agradecimento
    "Obrigado! · bitinfinitus": "Thank you! · bitinfinitus",
    "Valeu pelo café!": "Thanks for the coffee!",
    "Se o Pix foi concluído, sua doação já chegou. Ela ajuda a manter as ferramentas do": "If the Pix payment went through, your donation has arrived. It helps keep the",
    "gratuitas, abertas e no ar.": "tools free, open and online.",
    "Se você desistiu no meio do caminho, tudo bem: nada foi cobrado.": "If you gave up halfway, no problem: nothing was charged.",
    "Voltar ao início": "Back to home",

    // ---- doação
    "Um café para o programador": "Buy the developer a coffee",
    "Gostou? Ajude a manter as ferramentas no ar.": "Enjoying it? Help keep the tools online.",
    "As ferramentas são gratuitas e de código aberto. Se alguma te ajudou, um café mantém o projeto vivo.":
      "The tools are free and open source. If one helped you, a coffee keeps the project alive.",
    "Valor da doação": "Donation amount",
    "Outro": "Other",
    "Outro valor": "Other amount",
    "Outro valor em reais": "Other amount in Brazilian reais",
    "Pagamento via Pix, processado pela LivePix.": "Paid via Pix (Brazil's instant payment), processed by LivePix.",
    "Doar {v} com Pix": "Donate {v} via Pix",
    "Doar com Pix": "Donate via Pix",
    "Escolha um valor entre {min} e {max}.": "Choose an amount between {min} and {max}.",
    "Gerando o Pix…": "Creating the Pix payment…",
    "Abrindo o checkout…": "Opening checkout…",
    "Não foi possível iniciar a doação agora. Tente de novo em instantes.": "Couldn't start the donation right now. Please try again in a moment.",

    // ---- ASCII Live: página
    "ASCII Live — vídeo em arte ASCII · bitinfinitus": "ASCII Live — video to ASCII art · bitinfinitus",
    "ASCII Live — vídeo em arte ASCII": "ASCII Live — video to ASCII art",
    "Converta qualquer vídeo em arte ASCII colorida, direto no navegador. Ajuste ao vivo e exporte em MP4, inclusive no formato vertical com código para redes sociais.":
      "Convert any video into colorful ASCII art, right in your browser. Tweak it live and export to MP4, including a vertical format with code for social media.",
    "Envie um vídeo, ajuste ao vivo, adicione uma trilha sonora e exporte em MP4. Tudo roda no seu navegador: nenhum arquivo sai do seu computador.":
      "Upload a video, tweak it live, add a soundtrack and export to MP4. Everything runs in your browser: no file ever leaves your computer.",
    "ASCII Live: vídeo de fogos de artifício convertido em arte ASCII, com código sendo digitado e uma trilha sonora tocando":
      "ASCII Live: fireworks video converted to ASCII art, with code being typed and a soundtrack playing",
    "Vídeo em arte ASCII, direto no navegador.": "Video to ASCII art, right in your browser.",
    "Escolher vídeo…": "Choose video…",
    "▶ Usar vídeo de exemplo": "▶ Use sample video",
    "Formato": "Format",
    "Formato de saída": "Output format",
    "Só ASCII": "ASCII only",
    "Vídeo + código": "Video + code",
    "Nome do arquivo": "File name",
    "Código exibido": "Displayed code",
    "A cor das palavras segue a extensão do arquivo (.py, .js, .glsl…). O código é digitado ao longo do vídeo.":
      "Syntax colors follow the file extension (.py, .js, .glsl…). The code is typed out over the course of the video.",
    "Números de linha": "Line numbers",
    "↺ Restaurar padrão": "↺ Restore defaults",
    "Grade e caracteres": "Grid and characters",
    "Caracteres": "Characters",
    "Caracteres personalizados": "Custom characters",
    "Pode digitar os seus. A ordem não importa: eles são ordenados pela \"tinta\".": "You can type your own. Order doesn't matter: they are sorted by \"ink\".",
    "Cor": "Color",
    "Modo": "Mode",
    "Cores do vídeo": "Video colors",
    "Monocromático": "Monochrome",
    "Cor mono": "Mono color",
    "Fundo": "Background",
    "Luminosidade": "Brightness",
    "Inverter (para fundos claros)": "Invert (for light backgrounds)",
    "Efeitos": "Effects",
    "Trilha sonora": "Soundtrack",
    "♪ Adicionar áudio…": "♪ Add audio…",
    "♪ Trocar áudio…": "♪ Change audio…",
    "▶ Usar trilha de exemplo": "▶ Use sample track",
    "Remover áudio": "Remove audio",
    "Duração do vídeo final": "Final video length",
    "dura a trilha": "track length",
    "Cortar": "Cut",
    "dura o vídeo": "video length",
    "Início da trilha": "Track start",
    "Música ou narração (MP3, WAV, M4A…) para tocar junto com o vídeo. Também dá para arrastar o arquivo para a página. A trilha de exemplo é":
      "Music or narration (MP3, WAV, M4A…) to play along with the video. You can also drag the file onto the page. The sample track is",
    ", de adriel.45 (0:56), que cresce até o auge perto de 0:40.": ", by adriel.45 (0:56), which builds up to its peak around 0:40.",
    "Exportar": "Export",
    "Gravar vídeo completo": "Record full video",
    "Cancelar gravação": "Cancel recording",
    "Salvar frame (PNG)": "Save frame (PNG)",
    "A gravação acontece em tempo real: um vídeo de 20 s leva 20 s. Mantenha esta aba visível enquanto grava.":
      "Recording happens in real time: a 20 s video takes 20 s. Keep this tab visible while recording.",
    "Como funciona": "How it works",
    "Cada frame do vídeo é reduzido a uma grade (cada célula = média das cores daquela área). A luminosidade da célula escolhe o caractere (vazio → cheio) e a cor da célula pinta o caractere. Tudo é calculado na sua placa de vídeo (WebGL).":
      "Each video frame is reduced to a grid (each cell = the average color of that area). The cell's brightness picks the character (empty → full) and the cell's color paints it. Everything is computed on your graphics card (WebGL).",
    "Nenhum arquivo sai do seu computador.": "No file ever leaves your computer.",
    "Prévia do vídeo ASCII": "ASCII video preview",
    "Arraste um vídeo para cá": "Drag a video here",
    "ou toque para escolher um arquivo": "or tap to choose a file",
    "▶ Experimentar com um vídeo de exemplo": "▶ Try it with a sample video",
    "gravando": "recording",
    "Reproduzir ou pausar": "Play or pause",
    "Posição do vídeo": "Video position",
    "mudo": "mute",

    // ---- ASCII Live: textos do JavaScript
    "Letras (referência)": "Letters (reference)",
    "Clássico": "Classic",
    "Denso (70)": "Dense (70)",
    "Símbolos": "Symbols",
    "Binário": "Binary",
    "Blocos": "Blocks",
    "Personalizado": "Custom",
    "Colunas": "Columns",
    "Largura de saída (px)": "Output width (px)",
    "Saturação": "Saturation",
    "Brilho": "Brightness",
    "Fundo tingido": "Background tint",
    "Gamma": "Gamma",
    "Ponto de preto": "Black point",
    "Ponto de branco": "White point",
    "Agitação dos caracteres": "Character jitter",
    "Bloom (brilho)": "Bloom (glow)",
    "Raio do bloom": "Bloom radius",
    "Scanlines": "Scanlines",
    "Altura do vídeo": "Video height",
    "Tamanho da fonte": "Font size",
    "Começa a digitar em": "Start typing at",
    "Termina de digitar em": "Finish typing at",
    "Volume da trilha": "Track volume",
    "Som original do vídeo": "Original video sound",
    "Referência": "Reference",
    "Matrix": "Matrix",
    "Terminal": "Terminal",
    "Neon": "Neon",
    "Detalhado": "Detailed",
    "Retrô": "Retro",
    "lendo…": "loading…",
    "O vídeo repete até a trilha acabar: o resultado terá {d}.": "The video repeats until the track ends: the result will be {d} long.",
    "O vídeo repete até a trilha acabar.": "The video repeats until the track ends.",
    "A trilha termina junto com o vídeo, com fade-out no final ({d}).": "The track ends with the video, fading out at the end ({d}).",
    "A trilha termina junto com o vídeo, com fade-out no final.": "The track ends with the video, fading out at the end.",
    "Como ela é mais curta, repete até o fim.": "Since it's shorter, it repeats until the end.",
    "Não consegui usar o WebGL (aceleração gráfica), que esta página precisa. No Chrome: abra Configurações → Sistema, ative \"Usar aceleração gráfica quando disponível\" e reinicie o navegador. Se já estiver ativado, feche todas as janelas do navegador e abra de novo.":
      "Couldn't use WebGL (graphics acceleration), which this page needs. In Chrome: open Settings → System, turn on \"Use graphics acceleration when available\" and restart the browser. If it's already on, close every browser window and open it again.",
    "Vertical 1080×1920, para Reels, TikTok e Shorts: o vídeo em cima e o código sendo digitado embaixo.":
      "Vertical 1080×1920, for Reels, TikTok and Shorts: the video on top and the code being typed below.",
    "Mantém a proporção do vídeo original.": "Keeps the original video's aspect ratio.",
    "grade {c}×{r} · saída {w}×{h}": "grid {c}×{r} · output {w}×{h}",
    "Escolha um arquivo de áudio (MP3, WAV, M4A, OGG…).": "Choose an audio file (MP3, WAV, M4A, OGG…).",
    "Não consegui abrir este áudio. Tente um MP3, M4A ou WAV.": "Couldn't open this audio. Try an MP3, M4A or WAV.",
    "A trilha de exemplo só carrega com o site rodando num servidor (online, ou com \"python -m http.server\" na pasta site). Você ainda pode escolher um áudio seu.":
      "The sample track only loads when the site runs on a server (online, or with \"python -m http.server\" in the site folder). You can still choose your own audio.",
    "Não consegui baixar a trilha de exemplo. Verifique a conexão e tente de novo.": "Couldn't download the sample track. Check your connection and try again.",
    "Escolha um arquivo de vídeo.": "Choose a video file.",
    "O vídeo de exemplo só carrega com o site rodando num servidor (online, ou com \"python -m http.server\" na pasta site). Você ainda pode escolher um vídeo seu.":
      "The sample video only loads when the site runs on a server (online, or with \"python -m http.server\" in the site folder). You can still choose your own video.",
    "Não consegui baixar o vídeo de exemplo. Verifique a conexão e tente de novo.": "Couldn't download the sample video. Check your connection and try again.",
    "Não consegui abrir este vídeo. Tente um MP4 (H.264) ou WebM.": "Couldn't open this video. Try an MP4 (H.264) or WebM.",
    "Este navegador não suporta gravação de vídeo. Use Chrome ou Edge.": "This browser doesn't support video recording. Use Chrome or Edge.",
  },

  es: {
    // ---- home
    "bitinfinitus — ferramentas open source no navegador": "bitinfinitus — herramientas open source en tu navegador",
    "bitinfinitus é uma coleção de ferramentas open source, gratuitas e sem cadastro, que rodam direto no seu navegador. Comece pelo ASCII Live: vídeo em arte ASCII.":
      "bitinfinitus es una colección de herramientas open source, gratuitas y sin registro, que funcionan directamente en tu navegador. Empieza por ASCII Live: video en arte ASCII.",
    "Ferramentas gratuitas, de código aberto e que não enviam seus arquivos para servidor nenhum.":
      "Herramientas gratuitas, de código abierto y que no envían tus archivos a ningún servidor.",
    "bitinfinitus: ferramentas abertas que rodam no seu navegador": "bitinfinitus: herramientas abiertas que funcionan en tu navegador",
    "bitinfinitus, início": "bitinfinitus, inicio",
    "Ferramentas": "Herramientas",
    "Apoiar": "Apoyar",
    "Idioma": "Idioma",
    "&gt;_ open source · grátis · sem cadastro": "&gt;_ open source · gratis · sin registro",
    "Ferramentas abertas que rodam no seu navegador.": "Herramientas abiertas que funcionan en tu navegador.",
    "O bitinfinitus reúne ferramentas gratuitas e de código aberto. Tudo é processado no seu computador: nenhum arquivo é enviado para servidor nenhum.":
      "bitinfinitus reúne herramientas gratuitas y de código abierto. Todo se procesa en tu computadora: ningún archivo se envía a ningún servidor.",
    "Experimentar o ASCII Live": "Probar ASCII Live",
    "Ver o código": "Ver el código",
    "1 disponível · mais a caminho": "1 disponible · más en camino",
    "Abrir o ASCII Live": "Abrir ASCII Live",
    "Ativar o som da prévia": "Activar el sonido de la vista previa",
    "Desativar o som da prévia": "Desactivar el sonido de la vista previa",
    "ouvir": "escuchar",
    "Transforme qualquer vídeo em arte ASCII colorida, ajuste ao vivo, adicione uma trilha sonora e exporte em MP4, inclusive no formato vertical com código sendo digitado, pronto para Reels, TikTok e Shorts.":
      "Convierte cualquier video en arte ASCII a color, ajústalo en vivo, añade una banda sonora y exporta en MP4, incluso en formato vertical con código escribiéndose, listo para Reels, TikTok y Shorts.",
    "vídeo": "video",
    "trilha sonora": "banda sonora",
    "Abrir": "Abrir",
    "Código": "Código",
    "Próxima ferramenta em breve": "Próxima herramienta muy pronto",
    "Próxima ferramenta": "Próxima herramienta",
    "Em desenvolvimento. Tem uma ideia? Sugira no GitHub.": "En desarrollo. ¿Tienes una idea? Sugiérela en GitHub.",
    "Apoie o projeto": "Apoya el proyecto",
    "O bitinfinitus é feito no tempo livre e mantido sem anúncios e sem rastreadores. Se alguma ferramenta te ajudou, considere pagar um café:":
      "bitinfinitus se hace en el tiempo libre y se mantiene sin anuncios ni rastreadores. Si alguna herramienta te ayudó, considera invitar un café:",
    "mantém as ferramentas gratuitas e no ar;": "mantiene las herramientas gratuitas y en línea;",
    "financia as próximas ferramentas;": "financia las próximas herramientas;",
    "todo o código continua aberto para todos.": "todo el código sigue abierto para todos.",
    "bitinfinitus · ferramentas open source ·": "bitinfinitus · herramientas open source ·",
    "licença MIT": "licencia MIT",

    // ---- página de agradecimento
    "Obrigado! · bitinfinitus": "¡Gracias! · bitinfinitus",
    "Valeu pelo café!": "¡Gracias por el café!",
    "Se o Pix foi concluído, sua doação já chegou. Ela ajuda a manter as ferramentas do": "Si el Pix se completó, tu donación ya llegó. Ayuda a mantener las herramientas de",
    "gratuitas, abertas e no ar.": "gratuitas, abiertas y en línea.",
    "Se você desistiu no meio do caminho, tudo bem: nada foi cobrado.": "Si te arrepentiste a mitad de camino, no pasa nada: no se cobró nada.",
    "Voltar ao início": "Volver al inicio",

    // ---- doação
    "Um café para o programador": "Un café para el programador",
    "Gostou? Ajude a manter as ferramentas no ar.": "¿Te gustó? Ayuda a mantener las herramientas en línea.",
    "As ferramentas são gratuitas e de código aberto. Se alguma te ajudou, um café mantém o projeto vivo.":
      "Las herramientas son gratuitas y de código abierto. Si alguna te ayudó, un café mantiene vivo el proyecto.",
    "Valor da doação": "Monto de la donación",
    "Outro": "Otro",
    "Outro valor": "Otro monto",
    "Outro valor em reais": "Otro monto en reales brasileños",
    "Pagamento via Pix, processado pela LivePix.": "Pago con Pix (pago instantáneo de Brasil), procesado por LivePix.",
    "Doar {v} com Pix": "Donar {v} con Pix",
    "Doar com Pix": "Donar con Pix",
    "Escolha um valor entre {min} e {max}.": "Elige un monto entre {min} y {max}.",
    "Gerando o Pix…": "Generando el Pix…",
    "Abrindo o checkout…": "Abriendo el pago…",
    "Não foi possível iniciar a doação agora. Tente de novo em instantes.": "No se pudo iniciar la donación ahora. Inténtalo de nuevo en unos instantes.",

    // ---- ASCII Live: página
    "ASCII Live — vídeo em arte ASCII · bitinfinitus": "ASCII Live — video en arte ASCII · bitinfinitus",
    "ASCII Live — vídeo em arte ASCII": "ASCII Live — video en arte ASCII",
    "Converta qualquer vídeo em arte ASCII colorida, direto no navegador. Ajuste ao vivo e exporte em MP4, inclusive no formato vertical com código para redes sociais.":
      "Convierte cualquier video en arte ASCII a color, directamente en tu navegador. Ajústalo en vivo y exporta en MP4, incluso en formato vertical con código para redes sociales.",
    "Envie um vídeo, ajuste ao vivo, adicione uma trilha sonora e exporte em MP4. Tudo roda no seu navegador: nenhum arquivo sai do seu computador.":
      "Sube un video, ajústalo en vivo, añade una banda sonora y exporta en MP4. Todo funciona en tu navegador: ningún archivo sale de tu computadora.",
    "ASCII Live: vídeo de fogos de artifício convertido em arte ASCII, com código sendo digitado e uma trilha sonora tocando":
      "ASCII Live: video de fuegos artificiales convertido en arte ASCII, con código escribiéndose y una banda sonora sonando",
    "Vídeo em arte ASCII, direto no navegador.": "Video en arte ASCII, directamente en tu navegador.",
    "Escolher vídeo…": "Elegir video…",
    "▶ Usar vídeo de exemplo": "▶ Usar video de ejemplo",
    "Formato": "Formato",
    "Formato de saída": "Formato de salida",
    "Só ASCII": "Solo ASCII",
    "Vídeo + código": "Video + código",
    "Nome do arquivo": "Nombre del archivo",
    "Código exibido": "Código mostrado",
    "A cor das palavras segue a extensão do arquivo (.py, .js, .glsl…). O código é digitado ao longo do vídeo.":
      "El color de las palabras sigue la extensión del archivo (.py, .js, .glsl…). El código se escribe a lo largo del video.",
    "Números de linha": "Números de línea",
    "↺ Restaurar padrão": "↺ Restaurar valores",
    "Grade e caracteres": "Cuadrícula y caracteres",
    "Caracteres": "Caracteres",
    "Caracteres personalizados": "Caracteres personalizados",
    "Pode digitar os seus. A ordem não importa: eles são ordenados pela \"tinta\".": "Puedes escribir los tuyos. El orden no importa: se ordenan por la \"tinta\".",
    "Cor": "Color",
    "Modo": "Modo",
    "Cores do vídeo": "Colores del video",
    "Monocromático": "Monocromático",
    "Cor mono": "Color mono",
    "Fundo": "Fondo",
    "Luminosidade": "Luminosidad",
    "Inverter (para fundos claros)": "Invertir (para fondos claros)",
    "Efeitos": "Efectos",
    "Trilha sonora": "Banda sonora",
    "♪ Adicionar áudio…": "♪ Añadir audio…",
    "♪ Trocar áudio…": "♪ Cambiar audio…",
    "▶ Usar trilha de exemplo": "▶ Usar pista de ejemplo",
    "Remover áudio": "Quitar audio",
    "Duração do vídeo final": "Duración del video final",
    "dura a trilha": "dura la pista",
    "Cortar": "Cortar",
    "dura o vídeo": "dura el video",
    "Início da trilha": "Inicio de la pista",
    "Música ou narração (MP3, WAV, M4A…) para tocar junto com o vídeo. Também dá para arrastar o arquivo para a página. A trilha de exemplo é":
      "Música o narración (MP3, WAV, M4A…) para sonar junto con el video. También puedes arrastrar el archivo a la página. La pista de ejemplo es",
    ", de adriel.45 (0:56), que cresce até o auge perto de 0:40.": ", de adriel.45 (0:56), que crece hasta su punto máximo cerca de 0:40.",
    "Exportar": "Exportar",
    "Gravar vídeo completo": "Grabar video completo",
    "Cancelar gravação": "Cancelar grabación",
    "Salvar frame (PNG)": "Guardar fotograma (PNG)",
    "A gravação acontece em tempo real: um vídeo de 20 s leva 20 s. Mantenha esta aba visível enquanto grava.":
      "La grabación es en tiempo real: un video de 20 s tarda 20 s. Mantén esta pestaña visible mientras grabas.",
    "Como funciona": "Cómo funciona",
    "Cada frame do vídeo é reduzido a uma grade (cada célula = média das cores daquela área). A luminosidade da célula escolhe o caractere (vazio → cheio) e a cor da célula pinta o caractere. Tudo é calculado na sua placa de vídeo (WebGL).":
      "Cada fotograma del video se reduce a una cuadrícula (cada celda = promedio de los colores de esa zona). La luminosidad de la celda elige el carácter (vacío → lleno) y el color de la celda lo pinta. Todo se calcula en tu tarjeta gráfica (WebGL).",
    "Nenhum arquivo sai do seu computador.": "Ningún archivo sale de tu computadora.",
    "Prévia do vídeo ASCII": "Vista previa del video ASCII",
    "Arraste um vídeo para cá": "Arrastra un video aquí",
    "ou toque para escolher um arquivo": "o toca para elegir un archivo",
    "▶ Experimentar com um vídeo de exemplo": "▶ Probar con un video de ejemplo",
    "gravando": "grabando",
    "Reproduzir ou pausar": "Reproducir o pausar",
    "Posição do vídeo": "Posición del video",
    "mudo": "silencio",

    // ---- ASCII Live: textos do JavaScript
    "Letras (referência)": "Letras (referencia)",
    "Clássico": "Clásico",
    "Denso (70)": "Denso (70)",
    "Símbolos": "Símbolos",
    "Binário": "Binario",
    "Blocos": "Bloques",
    "Personalizado": "Personalizado",
    "Colunas": "Columnas",
    "Largura de saída (px)": "Ancho de salida (px)",
    "Saturação": "Saturación",
    "Brilho": "Brillo",
    "Fundo tingido": "Fondo teñido",
    "Gamma": "Gamma",
    "Ponto de preto": "Punto negro",
    "Ponto de branco": "Punto blanco",
    "Agitação dos caracteres": "Agitación de caracteres",
    "Bloom (brilho)": "Bloom (resplandor)",
    "Raio do bloom": "Radio del bloom",
    "Scanlines": "Scanlines",
    "Altura do vídeo": "Altura del video",
    "Tamanho da fonte": "Tamaño de fuente",
    "Começa a digitar em": "Empieza a escribir en",
    "Termina de digitar em": "Termina de escribir en",
    "Volume da trilha": "Volumen de la pista",
    "Som original do vídeo": "Sonido original del video",
    "Referência": "Referencia",
    "Matrix": "Matrix",
    "Terminal": "Terminal",
    "Neon": "Neón",
    "Detalhado": "Detallado",
    "Retrô": "Retro",
    "lendo…": "cargando…",
    "O vídeo repete até a trilha acabar: o resultado terá {d}.": "El video se repite hasta que termine la pista: el resultado durará {d}.",
    "O vídeo repete até a trilha acabar.": "El video se repite hasta que termine la pista.",
    "A trilha termina junto com o vídeo, com fade-out no final ({d}).": "La pista termina junto con el video, con fundido al final ({d}).",
    "A trilha termina junto com o vídeo, com fade-out no final.": "La pista termina junto con el video, con fundido al final.",
    "Como ela é mais curta, repete até o fim.": "Como es más corta, se repite hasta el final.",
    "Não consegui usar o WebGL (aceleração gráfica), que esta página precisa. No Chrome: abra Configurações → Sistema, ative \"Usar aceleração gráfica quando disponível\" e reinicie o navegador. Se já estiver ativado, feche todas as janelas do navegador e abra de novo.":
      "No pude usar WebGL (aceleración gráfica), que esta página necesita. En Chrome: abre Configuración → Sistema, activa \"Usar aceleración de gráficos cuando esté disponible\" y reinicia el navegador. Si ya está activado, cierra todas las ventanas del navegador y ábrelo de nuevo.",
    "Vertical 1080×1920, para Reels, TikTok e Shorts: o vídeo em cima e o código sendo digitado embaixo.":
      "Vertical 1080×1920, para Reels, TikTok y Shorts: el video arriba y el código escribiéndose abajo.",
    "Mantém a proporção do vídeo original.": "Mantiene la proporción del video original.",
    "grade {c}×{r} · saída {w}×{h}": "cuadrícula {c}×{r} · salida {w}×{h}",
    "Escolha um arquivo de áudio (MP3, WAV, M4A, OGG…).": "Elige un archivo de audio (MP3, WAV, M4A, OGG…).",
    "Não consegui abrir este áudio. Tente um MP3, M4A ou WAV.": "No pude abrir este audio. Prueba con un MP3, M4A o WAV.",
    "A trilha de exemplo só carrega com o site rodando num servidor (online, ou com \"python -m http.server\" na pasta site). Você ainda pode escolher um áudio seu.":
      "La pista de ejemplo solo carga con el sitio en un servidor (en línea, o con \"python -m http.server\" en la carpeta site). Aún puedes elegir tu propio audio.",
    "Não consegui baixar a trilha de exemplo. Verifique a conexão e tente de novo.": "No pude descargar la pista de ejemplo. Revisa tu conexión e inténtalo de nuevo.",
    "Escolha um arquivo de vídeo.": "Elige un archivo de video.",
    "O vídeo de exemplo só carrega com o site rodando num servidor (online, ou com \"python -m http.server\" na pasta site). Você ainda pode escolher um vídeo seu.":
      "El video de ejemplo solo carga con el sitio en un servidor (en línea, o con \"python -m http.server\" en la carpeta site). Aún puedes elegir tu propio video.",
    "Não consegui baixar o vídeo de exemplo. Verifique a conexão e tente de novo.": "No pude descargar el video de ejemplo. Revisa tu conexión e inténtalo de nuevo.",
    "Não consegui abrir este vídeo. Tente um MP4 (H.264) ou WebM.": "No pude abrir este video. Prueba con un MP4 (H.264) o WebM.",
    "Este navegador não suporta gravação de vídeo. Use Chrome ou Edge.": "Este navegador no admite grabación de video. Usa Chrome o Edge.",
  },
};

(function () {
  "use strict";
  const STRINGS = window.I18N_STRINGS;
  const lang = (document.documentElement.lang || "pt").slice(0, 2).toLowerCase();

  function t(s, vars) {
    let out = (STRINGS[lang] && STRINGS[lang][s]) || s;
    if (vars) out = out.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
    return out;
  }
  window.I18N = { lang, t };
  window.t = t;

  // ---- sugestão de idioma: só um aviso discreto (nunca redireciona sozinho, para
  // não confundir os buscadores). Some de vez quando a pessoa escolhe um idioma.
  const KEY = "bitinfinitus.lang";
  const OFFER = {
    pt: { text: "Esta página também está em português.", go: "Ver em português", close: "Fechar" },
    en: { text: "This page is also available in English.", go: "View in English", close: "Close" },
    es: { text: "Esta página también está en español.", go: "Ver en español", close: "Cerrar" },
  };
  const store = {
    get() { try { return localStorage.getItem(KEY); } catch { return null; } },
    set(v) { try { localStorage.setItem(KEY, v); } catch { /* modo privado: ignora */ } },
  };

  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest(".lang-switch a[hreflang]");
    if (a) store.set(a.getAttribute("hreflang").slice(0, 2));
  });

  document.addEventListener("DOMContentLoaded", () => {
    if (store.get()) return;
    const wanted = (navigator.languages && navigator.languages[0] || navigator.language || "").slice(0, 2).toLowerCase();
    if (!OFFER[wanted] || wanted === lang) return;
    const link = document.querySelector(`.lang-switch a[hreflang^="${wanted}"]`);
    if (!link) return;
    const o = OFFER[wanted];
    const box = document.createElement("div");
    box.setAttribute("role", "status");
    box.lang = wanted;
    box.style.cssText = "position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:50;display:flex;" +
      "align-items:center;gap:12px;max-width:calc(100% - 24px);padding:10px 10px 10px 16px;border-radius:12px;" +
      "background:#12151a;border:1px solid #2b323c;box-shadow:0 12px 40px rgba(0,0,0,.5);color:#d8dde4;" +
      "font:13px/1.35 system-ui,-apple-system,'Segoe UI',sans-serif";
    box.innerHTML = `<span></span><a style="flex:none;padding:7px 12px;border-radius:8px;background:#4ade80;color:#062312;` +
      `font-weight:600;text-decoration:none"></a><button type="button" style="flex:none;background:none;border:0;` +
      `color:#7d8794;font-size:18px;line-height:1;cursor:pointer;padding:4px 6px">×</button>`;
    box.querySelector("span").textContent = o.text;
    const go = box.querySelector("a");
    go.textContent = o.go;
    go.href = link.href;
    go.onclick = () => store.set(wanted);
    const x = box.querySelector("button");
    x.setAttribute("aria-label", o.close);
    x.onclick = () => { store.set(lang); box.remove(); };
    document.body.appendChild(box);
  });
})();
