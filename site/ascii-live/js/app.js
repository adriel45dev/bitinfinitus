/* ==========================================================================
   app.js — interface, estado, composição dos formatos e exportação
   ========================================================================== */
(function () {
  "use strict";

  /* ======================================================================
     CONFIGURAÇÃO
     ====================================================================== */
  const CHARSETS = {
    letters: " .,:;-~+*vxcsoeaVXYW&%8@0",
    classic: " .:-=+*#%@",
    dense:   " .'`^\",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$",
    symbols: " .·:+*x%#@",
    binary:  " 01",
    blocks:  " ░▒▓█",
  };
  const CHARSET_NAMES = { letters: "Letras (referência)", classic: "Clássico", dense: "Denso (70)",
    symbols: "Símbolos", binary: "Binário", blocks: "Blocos" };

  // código padrão exibido no formato social: o próprio algoritmo deste site
  const DEFAULT_CODE = `import numpy as np
from PIL import Image

CHARS = " .:-~+*vxsoaVXW&%8@"
COLS, GAMMA = 240, 0.8

def to_ascii(frame, font):
    rows = round(COLS * frame.aspect / 2)
    cells = frame.resize((COLS, rows))
    rgb = np.asarray(cells) / 255
    lum = rgb @ [0.2126, 0.7152, 0.0722]
    lum = lum.clip(0, 1) ** GAMMA
    idx = (lum * (len(CHARS) - 1)).round()

    out = font.canvas(COLS, rows)
    for y, x in np.ndindex(rows, COLS):
        if idx[y, x] == 0:
            continue
        char = CHARS[int(idx[y, x])]
        color = rgb[y, x] * 1.35
        out.draw(char, x, y, color)
    return bloom(out, radius=6, gain=0.6)

for t, frame in video.frames():
    show(to_ascii(frame, font))
`;

  // sliders: id, grupo, rótulo, min, max, passo, formato
  const SLIDERS = [
    ["cols",        "g-grid",  "Colunas",                 30, 240, 1],
    ["width",       "g-grid",  "Largura de saída (px)",   480, 1920, 40],
    ["saturation",  "g-color", "Saturação",               0, 2.5, 0.05],
    ["brightness",  "g-color", "Brilho",                  0.3, 3, 0.05],
    ["bgTint",      "g-color", "Fundo tingido",           0, 0.4, 0.01],
    ["gamma",       "g-light", "Gamma",                   0.3, 2.5, 0.05],
    ["black",       "g-light", "Ponto de preto",          0, 0.5, 0.01],
    ["white",       "g-light", "Ponto de branco",         0.5, 1, 0.01],
    ["jitter",      "g-fx",    "Agitação dos caracteres", 0, 0.25, 0.005],
    ["bloom",       "g-fx",    "Bloom (brilho)",          0, 2, 0.05],
    ["bloomRadius", "g-fx",    "Raio do bloom",           1, 20, 0.5],
    ["scanlines",   "g-fx",    "Scanlines",               0, 0.6, 0.01],
    ["socialSplit", "g-code",  "Altura do vídeo",         0.35, 0.75, 0.01, "pct"],
    ["codeSize",    "g-code",  "Tamanho da fonte",        18, 44, 1],
    ["typeStart",   "g-code",  "Começa a digitar em",     0, 0.5, 0.01, "pct"],
    ["typeEnd",     "g-code",  "Termina de digitar em",   0.3, 1, 0.01, "pct"],
  ];

  // aparência do ASCII (é o que os presets mudam)
  const LOOK_DEFAULTS = {
    cols: 240, width: 1920, charsetPreset: "letters", charset: CHARSETS.letters,
    colorMode: "source", color: "#33ff88", bg: "#05070a",
    saturation: 1.25, brightness: 1.35, bgTint: 0,
    gamma: 0.8, black: 0.03, white: 0.95, invert: false,
    jitter: 0, bloom: 0.6, bloomRadius: 6, scanlines: 0.12,
  };
  // formato e código (os presets não mexem aqui)
  const FORMAT_DEFAULTS = {
    layout: "social", socialCols: 135, socialSplit: 0.57,
    codeFile: "ascii.py", code: DEFAULT_CODE, codeSize: 28,
    typeStart: 0, typeEnd: 0.95, lineNumbers: true,
  };
  const DEFAULTS = Object.assign({}, LOOK_DEFAULTS, FORMAT_DEFAULTS);

  const PRESETS = {
    "Referência": {},
    "Matrix":     { colorMode: "mono", color: "#33ff88", charsetPreset: "binary", bloom: 0.9, jitter: 0.08, cols: 140 },
    "Terminal":   { charsetPreset: "classic", bloom: 0, scanlines: 0, jitter: 0, saturation: 1, brightness: 1.2 },
    "Neon":       { saturation: 2, brightness: 1.8, bloom: 1.4, bloomRadius: 9, bgTint: 0.06 },
    "Detalhado":  { charsetPreset: "dense", bloom: 0.4, jitter: 0.02 },
    "Retrô":      { colorMode: "mono", color: "#ffb347", charsetPreset: "blocks", cols: 90, scanlines: 0.35, bloom: 0.8 },
  };

  // formato social: saída vertical 1080x1920 (Reels / TikTok / Shorts)
  const SOCIAL = { W: 1080, H: 1920, margin: 48, gap: 28, bottom: 72 };

  /* ======================================================================
     ESTADO
     ====================================================================== */
  const STORAGE = "asciiLive";
  const $ = (id) => document.getElementById(id);
  let stored = {};
  try { stored = JSON.parse(localStorage.getItem(STORAGE) || "{}"); } catch { /* ignora */ }
  const S = Object.assign({}, DEFAULTS, stored);

  const video = $("video"), out = $("out");
  const ctx = out.getContext("2d");
  const R = new window.AsciiRenderer();
  const panel = new window.CodePanel();
  panel.setCode(S.code, S.codeFile);

  const LAYOUT_KEYS = new Set(["cols", "socialCols", "width", "charset", "layout", "socialSplit"]);
  let layoutDirty = true;
  let geo = null;           // geometria atual: crop do vídeo, áreas da composição
  let fileName = "video";

  if (!R.ok) alert("Seu navegador não suporta WebGL, que é necessário para esta página.");

  function save() {
    try { localStorage.setItem(STORAGE, JSON.stringify(S)); } catch { /* cota cheia: ignora */ }
  }
  const colsKey = () => (S.layout === "social" ? "socialCols" : "cols");

  function set(key, value, silent) {
    if (S[key] === value) return;
    S[key] = value;
    if (LAYOUT_KEYS.has(key)) layoutDirty = true;
    if (key === "code" || key === "codeFile") panel.setCode(S.code, S.codeFile);
    save();
    if (!silent) syncUI();
  }

  /* ======================================================================
     INTERFACE
     ====================================================================== */
  const fmtValue = (v, f) => (f === "pct" ? Math.round(v * 100) + "%" : Number.isInteger(v) ? v : v.toFixed(2));

  for (const [id, group, label, min, max, step] of SLIDERS) {
    const row = document.createElement("div");
    row.className = "row";
    row.id = `row-${id}`;
    row.innerHTML = `<label for="${id}">${label}<output id="${id}-v"></output></label>
      <input type="range" id="${id}" min="${min}" max="${max}" step="${step}">`;
    $(group).appendChild(row);
    $(id).addEventListener("input", (e) => set(id === "cols" ? colsKey() : id, parseFloat(e.target.value)));
  }

  for (const [k, name] of Object.entries(CHARSET_NAMES)) $("charsetPreset").add(new Option(name, k));
  $("charsetPreset").add(new Option("Personalizado", "custom"));
  $("charsetPreset").addEventListener("change", (e) => {
    const v = e.target.value;
    set("charsetPreset", v);
    if (v !== "custom") set("charset", CHARSETS[v]);
  });
  $("charset").addEventListener("input", (e) => { set("charsetPreset", "custom"); set("charset", e.target.value); });
  $("colorMode").addEventListener("change", (e) => set("colorMode", e.target.value));
  $("color").addEventListener("input", (e) => set("color", e.target.value));
  $("bg").addEventListener("input", (e) => set("bg", e.target.value));
  $("invert").addEventListener("change", (e) => set("invert", e.target.checked));
  $("codeFile").addEventListener("input", (e) => set("codeFile", e.target.value));
  $("code").addEventListener("input", (e) => set("code", e.target.value));
  $("lineNumbers").addEventListener("change", (e) => set("lineNumbers", e.target.checked));
  $("code").addEventListener("keydown", (e) => {           // Tab insere espaços em vez de sair do campo
    if (e.key !== "Tab") return;
    e.preventDefault();
    document.execCommand("insertText", false, "    ");
  });

  document.querySelectorAll("[data-layout]").forEach((b) => {
    b.onclick = () => { if (!recorder) set("layout", b.dataset.layout); };
  });

  for (const name of Object.keys(PRESETS)) {
    const b = document.createElement("button");
    b.textContent = name;
    b.onclick = () => applyPreset(name);
    $("presets").appendChild(b);
  }

  // presets mudam só a aparência; o código e o formato escolhidos ficam
  function applyPreset(name) {
    const p = Object.assign({}, LOOK_DEFAULTS, PRESETS[name]);
    if (p.charsetPreset !== "custom") p.charset = CHARSETS[p.charsetPreset];
    if (S.layout === "social") {      // mesmo tamanho de caractere: 240 col. em 1920 px = 135 col. em 1080 px
      p.socialCols = Math.round(p.cols * SOCIAL.W / LOOK_DEFAULTS.width);
      delete p.cols;
    }
    for (const k of Object.keys(p)) set(k, p[k], true);
    syncUI();
  }

  // restaurar padrão: volta tudo, inclusive o código e o formato
  $("reset").onclick = () => {
    if (recorder) return;
    try { localStorage.removeItem(STORAGE); } catch { /* ignora */ }
    for (const k of Object.keys(DEFAULTS)) set(k, DEFAULTS[k], true);
    syncUI();
  };

  function syncUI() {
    for (const [id, , , , , , f] of SLIDERS) {
      const v = id === "cols" ? S[colsKey()] : S[id];
      $(id).value = v;
      $(id + "-v").textContent = fmtValue(v, f);
    }
    const social = S.layout === "social";
    document.body.classList.toggle("social", social);
    document.querySelectorAll("[data-layout]").forEach((b) => b.setAttribute("aria-checked", b.dataset.layout === S.layout));
    $("row-width").hidden = social;
    $("layoutHint").textContent = social
      ? "Vertical 1080×1920, para Reels, TikTok e Shorts: o vídeo em cima e o código sendo digitado embaixo."
      : "Mantém a proporção do vídeo original.";
    $("charsetPreset").value = S.charsetPreset;
    if (document.activeElement !== $("charset")) $("charset").value = S.charset;
    if (document.activeElement !== $("code")) $("code").value = S.code;
    if (document.activeElement !== $("codeFile")) $("codeFile").value = S.codeFile;
    $("colorMode").value = S.colorMode;
    $("color").value = S.color;
    $("bg").value = S.bg;
    $("invert").checked = S.invert;
    $("lineNumbers").checked = S.lineNumbers;
  }
  syncUI();

  /* ======================================================================
     LAYOUT E COMPOSIÇÃO
     ====================================================================== */
  // recorte "cover": pega o meio do vídeo na proporção pedida
  function coverCrop(vw, vh, aspect) {
    if (vh / vw > aspect) { const sh = vw * aspect; return { sx: 0, sy: (vh - sh) / 2, sw: vw, sh }; }
    const sw = vh / aspect;
    return { sx: (vw - sw) / 2, sy: 0, sw, sh: vh };
  }

  function buildLayout() {
    layoutDirty = false;
    if (!video.videoWidth) return;
    const vw = video.videoWidth, vh = video.videoHeight;

    if (S.layout === "social") {
      const videoH = Math.round(SOCIAL.H * S.socialSplit);
      const cardY = videoH + SOCIAL.gap;
      geo = {
        social: true, W: SOCIAL.W, H: SOCIAL.H,
        vid: { x: 0, y: 0, w: SOCIAL.W, h: videoH },
        card: { x: SOCIAL.margin, y: cardY, w: SOCIAL.W - 2 * SOCIAL.margin, h: SOCIAL.H - cardY - SOCIAL.bottom },
        crop: coverCrop(vw, vh, videoH / SOCIAL.W),
      };
      R.layout({ cols: S.socialCols, width: SOCIAL.W, aspect: videoH / SOCIAL.W, charset: S.charset });
    } else {
      R.layout({ cols: S.cols, width: S.width, aspect: vh / vw, charset: S.charset });
      geo = { social: false, W: R.L.W, H: R.L.H, crop: { sx: 0, sy: 0, sw: vw, sh: vh } };
    }
    out.width = geo.W;
    out.height = geo.H;
    $("info").textContent = `grade ${R.L.cols}×${R.L.rows} · saída ${geo.W}×${geo.H}`;
  }

  function typingProgress() {
    if (!video.duration) return 0;
    const t = video.currentTime / video.duration;
    return (t - S.typeStart) / Math.max(0.01, S.typeEnd - S.typeStart);
  }

  function renderFrame(now) {
    if (layoutDirty) buildLayout();
    if (!geo || !R.ok || video.readyState < 2) return;
    R.render(video, geo.crop, S);

    if (!geo.social) {
      ctx.drawImage(R.canvas, 0, 0);
      return;
    }

    // ---- formato social: fundo, vídeo em cima, editor embaixo
    const { vid, card } = geo;
    ctx.fillStyle = S.bg;
    ctx.fillRect(0, 0, geo.W, geo.H);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(R.canvas, vid.x, vid.y, vid.w, vid.h);

    // degradê na base do vídeo para ele "se fundir" com o fundo
    const fade = 90;
    const g = ctx.createLinearGradient(0, vid.y + vid.h - fade, 0, vid.y + vid.h);
    g.addColorStop(0, S.bg + "00");
    g.addColorStop(1, S.bg);
    ctx.fillStyle = g;
    ctx.fillRect(vid.x, vid.y + vid.h - fade, vid.w, fade);

    panel.setProgress(typingProgress(), now);
    panel.draw(ctx, card, { fontSize: S.codeSize, lineNumbers: S.lineNumbers }, now);
  }

  function loop(now) {
    renderFrame(now);
    updateTime();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  if (document.fonts) document.fonts.load(`28px ${window.CodePanel.FONT}`).catch(() => {});

  /* ======================================================================
     UPLOAD E REPRODUÇÃO
     ====================================================================== */
  let audio = null;   // grafo de áudio (criado no primeiro gesto do usuário)

  function ensureAudio() {
    if (audio) return audio;
    const ac = new AudioContext();
    const src = ac.createMediaElementSource(video);
    const gain = ac.createGain();
    const dest = ac.createMediaStreamDestination();
    src.connect(gain).connect(ac.destination);   // alto-falantes (controlado pelo "mudo")
    src.connect(dest);                            // gravação (sempre com som)
    video.muted = false;                          // o "mudo" agora é o ganho
    audio = { ac, gain, dest };
    applyMute();
    return audio;
  }
  function applyMute() {
    if (audio) audio.gain.gain.value = $("mute").checked ? 0 : 1;
    else video.muted = $("mute").checked;
  }

  function loadFile(file) {
    if (!file || !file.type.startsWith("video/")) { alert("Escolha um arquivo de vídeo."); return; }
    loadBlob(file, file.name);
  }

  // vídeo de exemplo (gerado por tools/make_sample.py). É baixado como blob para
  // ficar com a mesma origem da página: assim o WebGL e a gravação funcionam.
  const SAMPLE_URL = "media/exemplo.mp4";
  let loadId = 0;     // impede que um carregamento antigo sobrescreva um mais novo

  // auto = true: carregado sozinho ao abrir o site (sem avisos em caso de erro)
  async function loadSample(auto = false) {
    const id = ++loadId;
    const btns = [$("sample"), $("sample2")];
    btns.forEach((b) => (b.disabled = true));
    try {
      const res = await fetch(SAMPLE_URL);
      if (!res.ok) throw new Error(res.status);
      const blob = await res.blob();
      if (id === loadId) loadBlob(blob, "exemplo.mp4", auto);   // o usuário não escolheu outro nesse meio-tempo
    } catch {
      if (auto) return;   // ex.: aberto via file:// — fica a tela de upload normal
      alert(location.protocol === "file:"
        ? "O vídeo de exemplo só carrega com o site rodando num servidor (online, ou com \"python -m http.server\" na pasta site). Você ainda pode escolher um vídeo seu."
        : "Não consegui baixar o vídeo de exemplo. Verifique a conexão e tente de novo.");
    } finally {
      btns.forEach((b) => (b.disabled = false));
    }
  }

  // auto = true: sem gesto do usuário, então o vídeo toca mudo e o áudio só é
  // ligado no primeiro clique (play, "mudo" ou gravar) — regra de autoplay dos navegadores.
  function loadBlob(blob, name, auto = false) {
    if (!auto) loadId++;
    if (recorder) cancelRecording();
    if (video.src) URL.revokeObjectURL(video.src);
    fileName = name.replace(/\.[^.]+$/, "") || "video";
    video.src = URL.createObjectURL(blob);
    if (!auto) ensureAudio();
    video.onloadedmetadata = () => {
      layoutDirty = true;
      document.body.classList.add("has-video");
      for (const id of ["play", "seek", "export", "snap"]) $(id).disabled = !MIME && id === "export";
      video.play().then(() => audio && audio.ac.resume()).catch(() => {});
    };
    video.onerror = () => alert("Não consegui abrir este vídeo. Tente um MP4 (H.264) ou WebM.");
  }

  $("pick").onclick = () => $("file").click();
  $("drop").onclick = () => $("file").click();
  $("sample").onclick = () => loadSample();
  $("sample2").onclick = (e) => { e.stopPropagation(); loadSample(); };   // não abre o seletor de arquivo
  $("file").onchange = (e) => loadFile(e.target.files[0]);

  let dragDepth = 0;
  const dragOff = () => { dragDepth = 0; document.body.classList.remove("dragging"); $("drop").classList.remove("over"); };
  addEventListener("dragenter", (e) => { e.preventDefault(); dragDepth++; document.body.classList.add("dragging"); $("drop").classList.add("over"); });
  addEventListener("dragleave", () => { if (--dragDepth <= 0) dragOff(); });
  addEventListener("dragover", (e) => e.preventDefault());
  addEventListener("drop", (e) => { e.preventDefault(); dragOff(); loadFile(e.dataTransfer.files[0]); });

  $("play").onclick = () => {
    ensureAudio().ac.resume().catch(() => {});      // primeiro clique liga o áudio (se o vídeo abriu sozinho)
    if (!video.paused) return video.pause();
    video.play().catch(() => {                     // sem permissão de som: toca mudo
      $("mute").checked = true;
      applyMute();
      video.muted = true;
      video.play().catch(() => {});
    });
  };
  video.onplay = () => ($("play").textContent = "❚❚");
  video.onpause = () => ($("play").textContent = "▶");
  $("loop").onchange = (e) => { if (!recorder) video.loop = e.target.checked; };
  $("mute").onchange = () => {
    if (video.src) ensureAudio().ac.resume().catch(() => {});
    applyMute();
  };
  $("seek").oninput = (e) => { if (video.duration) video.currentTime = (e.target.value / 1000) * video.duration; };
  addEventListener("keydown", (e) => {
    if (e.code === "Space" && !["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement.tagName) && !$("play").disabled) {
      e.preventDefault();
      $("play").click();
    }
  });

  const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
  function updateTime() {
    if (!video.duration) return;
    if (document.activeElement !== $("seek")) $("seek").value = (video.currentTime / video.duration) * 1000;
    $("time").textContent = `${fmt(video.currentTime)} / ${fmt(video.duration)}`;
    if (recorder) $("recPct").textContent = Math.round((video.currentTime / video.duration) * 100) + "%";
  }

  /* ======================================================================
     EXPORTAÇÃO: grava o canvas (no formato escolhido) + áudio original
     ====================================================================== */
  let recorder = null, chunks = [];
  const MIME = ["video/mp4;codecs=avc1.640028,mp4a.40.2", "video/mp4;codecs=avc1,mp4a.40.2", "video/mp4",
                "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"]
               .find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
  if (!MIME) $("exportHint").textContent = "Este navegador não suporta gravação de vídeo. Use Chrome ou Edge.";

  $("export").onclick = async () => {
    if (!MIME || recorder) return;
    const { ac, dest } = ensureAudio();
    await ac.resume();
    video.pause();
    video.loop = false;
    video.currentTime = 0;
    await new Promise((r) => video.addEventListener("seeked", r, { once: true }));
    renderFrame(performance.now());

    const stream = out.captureStream(60);
    dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
    chunks = [];
    const suffix = S.layout === "social" ? "social" : "ascii";
    recorder = new MediaRecorder(stream, { mimeType: MIME, videoBitsPerSecond: 16e6, audioBitsPerSecond: 192e3 });
    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    recorder.onstop = () => {
      const ok = recorder._ok;
      recorder = null;
      document.body.classList.remove("recording");
      $("export").hidden = false;
      $("cancel").hidden = true;
      video.loop = $("loop").checked;
      if (ok && chunks.length) {
        const ext = MIME.startsWith("video/mp4") ? "mp4" : "webm";
        download(new Blob(chunks, { type: MIME.split(";")[0] }), `${fileName}-${suffix}.${ext}`);
      }
    };
    video.addEventListener("ended", stopRecording, { once: true });
    document.body.classList.add("recording");
    $("export").hidden = true;
    $("cancel").hidden = false;
    // só começa a gravar quando o vídeo realmente estiver tocando
    const playing = new Promise((r) => video.addEventListener("playing", r, { once: true }));
    video.play();
    await playing;
    if (recorder && recorder.state === "inactive") recorder.start(250);
  };

  // se o vídeo travar carregando, a gravação pausa junto (sem frames congelados)
  video.addEventListener("waiting", () => { if (recorder && recorder.state === "recording") recorder.pause(); });
  video.addEventListener("playing", () => { if (recorder && recorder.state === "paused") recorder.resume(); });

  function stopRecording() { if (recorder && recorder.state !== "inactive") { recorder._ok = true; recorder.stop(); } }
  function cancelRecording() {
    video.removeEventListener("ended", stopRecording);
    if (recorder && recorder.state !== "inactive") { recorder._ok = false; recorder.stop(); }
    else if (recorder) recorder.onstop();      // cancelado antes de começar a gravar
    video.pause();
  }
  $("cancel").onclick = cancelRecording;

  $("snap").onclick = () => out.toBlob((b) => download(b, `${fileName}-frame.png`), "image/png");

  function download(blob, name) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }

  // abre o site já com o vídeo de exemplo tocando (mudo)
  loadSample(true);

  // exposto para depuração/testes no console
  window.asciiLive = { S, R, panel, video, loadFile, loadSample, renderFrame, set };
})();
