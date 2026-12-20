/* ==========================================================================
   app.js — interface, estado, composição dos formatos e exportação
   ========================================================================== */
(function () {
  "use strict";

  // endereço deste script: as mídias (media/) são achadas a partir dele, em qualquer idioma
  const SCRIPT_URL = document.currentScript ? document.currentScript.src : location.href;

  // tradução (site/assets/i18n.js); sem o dicionário, fica em português
  const t = window.t || ((s, v) => s.replace(/\{(\w+)\}/g, (m, k) => (v && k in v ? v[k] : m)));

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
  const CHARSET_NAMES = { letters: t("Letras (referência)"), classic: t("Clássico"), dense: t("Denso (70)"),
    symbols: t("Símbolos"), binary: t("Binário"), blocks: t("Blocos") };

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
    ["trackVolume", "g-audio", "Volume da trilha",        0, 1, 0.01, "pct"],
    ["origVolume",  "g-audio", "Som original do vídeo",   0, 1, 0.01, "pct"],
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
    // trilha externa: "loop" = o vídeo repete até a trilha acabar; "cut" = a trilha acaba com o vídeo
    audioFit: "cut", trackVolume: 1, origVolume: 0,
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

  // trilha sonora externa (opcional). Em vez de um elemento <audio>, o arquivo é
  // decodificado inteiro e tocado por um AudioBufferSourceNode: assim a repetição
  // (do início escolhido até o fim) é feita pelo próprio WebAudio, sem emenda.
  // A classe imita o que usamos de um elemento de mídia (currentTime, play, pause,
  // ended, eventos "playing"/"ended"/"seeked") para o resto do código tratar os dois igual.
  class BufferTrack extends EventTarget {
    constructor() {
      super();
      this.ac = null; this.out = null;          // AudioContext e nó de saída (ligados em ensureAudio)
      this.buffer = null; this.node = null;
      this.loop = false; this.loopStart = 0;
      this.pos = 0; this.t0 = 0;                // posição no buffer quando começou a tocar, e o relógio do ac nesse instante
      this.playing = false; this.ended = false; this.seeking = false;
    }
    get readyState() { return this.buffer ? 4 : 0; }
    get duration() { return this.buffer ? this.buffer.duration : NaN; }
    get paused() { return !this.playing; }
    get currentTime() {
      if (!this.playing) return this.pos;
      const d = this.buffer.duration;
      let p = this.pos + (this.ac.currentTime - this.t0);
      if (this.loop && p >= d) p = this.loopStart + ((p - this.loopStart) % (d - this.loopStart));
      return Math.min(p, d);
    }
    set currentTime(t) {
      if (!this.buffer) return;
      t = Math.max(0, Math.min(t, this.buffer.duration));
      this.ended = false;
      if (this.playing) { this.stopNode(); this.pos = t; this.startNode(); }
      else this.pos = t;
      this.dispatchEvent(new Event("seeked"));
    }
    setLoop(loop, start) {
      if (this.playing) { this.pos = this.currentTime; this.t0 = this.ac.currentTime; }   // reancora o relógio
      this.loop = loop;
      this.loopStart = start;
      if (this.node) { this.node.loop = loop; this.node.loopStart = start; }
    }
    play() {
      if (!this.buffer || !this.ac) return Promise.reject(new Error("sem trilha"));
      if (this.playing) return Promise.resolve();
      if (this.ended || this.pos >= this.buffer.duration - 0.01) this.pos = this.loopStart;
      this.ended = false;
      this.startNode();
      this.dispatchEvent(new Event("playing"));
      return Promise.resolve();
    }
    pause() {
      if (!this.playing) return;
      this.pos = this.currentTime;
      this.stopNode();
    }
    load(buffer) { this.pause(); this.buffer = buffer; this.pos = 0; this.ended = false; }
    startNode() {
      const n = this.ac.createBufferSource();
      n.buffer = this.buffer;
      n.loop = this.loop;
      n.loopStart = this.loopStart;
      n.loopEnd = this.buffer.duration;
      n.connect(this.out);
      n.onended = () => {
        if (this.node !== n) return;            // parado de propósito (pause/seek)
        this.node = null;
        this.playing = false;
        this.pos = this.buffer.duration;
        this.ended = true;
        this.dispatchEvent(new Event("ended"));
      };
      this.t0 = this.ac.currentTime;
      n.start(0, this.pos);
      this.node = n;
      this.playing = true;
    }
    stopNode() {
      const n = this.node;
      this.node = null;
      this.playing = false;
      if (n) { try { n.stop(); } catch { /* já parado */ } n.disconnect(); }
    }
  }

  const track = new BufferTrack();
  let trackName = null;     // nome do arquivo da trilha escolhida (null = sem trilha)
  let trackStart = 0;       // segundo da trilha em que a composição começa (vale só para a trilha atual)
  let exporting = false;    // true do clique em "Gravar" até o arquivo ser salvo

  const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
  const fmtTenth = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, "0")}`;
  const hasTrack = () => !!trackName && !!track.buffer && track.duration > 0;
  const fitLoop = () => hasTrack() && S.audioFit === "loop";
  // início efetivo da trilha e o trecho que é usado dali até o fim
  const trackOffset = () => (hasTrack() ? Math.max(0, Math.min(trackStart, track.duration - 0.5)) : 0);
  const trackSpan = () => (hasTrack() ? track.duration - trackOffset() : 0);
  // quem manda no tempo: a trilha no modo loop, o vídeo nos outros casos
  const master = () => (fitLoop() ? track : video);
  // tempo da composição (0 = começo do arquivo exportado)
  function timeline() {
    if (fitLoop()) return { t: Math.max(0, track.currentTime - trackOffset()), d: trackSpan() };
    return { t: video.currentTime || 0, d: isFinite(video.duration) ? video.duration : 0 };
  }
  function seekTimeline(t) {
    if (fitLoop()) track.currentTime = trackOffset() + t;
    else video.currentTime = t;
  }

  // sem WebGL: quase sempre é a aceleração de hardware desligada ou a placa de vídeo
  // bloqueada pelo navegador depois de um travamento; a mensagem diz como resolver
  if (!R.ok) alert(t("Não consegui usar o WebGL (aceleração gráfica), que esta página precisa. No Chrome: abra Configurações → Sistema, ative \"Usar aceleração gráfica quando disponível\" e reinicie o navegador. Se já estiver ativado, feche todas as janelas do navegador e abra de novo."));
  R.onrestore = () => { layoutDirty = true; };

  function save() {
    try { localStorage.setItem(STORAGE, JSON.stringify(S)); } catch { /* cota cheia: ignora */ }
  }
  const colsKey = () => (S.layout === "social" ? "socialCols" : "cols");

  function set(key, value, silent) {
    if (S[key] === value) return;
    S[key] = value;
    if (LAYOUT_KEYS.has(key)) layoutDirty = true;
    if (key === "code" || key === "codeFile") panel.setCode(S.code, S.codeFile);
    if (key === "trackVolume" || key === "origVolume") applyVolumes();
    if (key === "audioFit") onFitChange();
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
    row.innerHTML = `<label for="${id}">${t(label)}<output id="${id}-v"></output></label>
      <input type="range" id="${id}" min="${min}" max="${max}" step="${step}">`;
    $(group).appendChild(row);
    $(id).addEventListener("input", (e) => set(id === "cols" ? colsKey() : id, parseFloat(e.target.value)));
  }

  for (const [k, name] of Object.entries(CHARSET_NAMES)) $("charsetPreset").add(new Option(name, k));
  $("charsetPreset").add(new Option(t("Personalizado"), "custom"));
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
  document.querySelectorAll("[data-fit]").forEach((b) => {
    b.onclick = () => { if (!exporting) set("audioFit", b.dataset.fit); };
  });

  for (const name of Object.keys(PRESETS)) {
    const b = document.createElement("button");
    b.textContent = t(name);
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
      ? t("Vertical 1080×1920, para Reels, TikTok e Shorts: o vídeo em cima e o código sendo digitado embaixo.")
      : t("Mantém a proporção do vídeo original.");
    $("charsetPreset").value = S.charsetPreset;
    if (document.activeElement !== $("charset")) $("charset").value = S.charset;
    if (document.activeElement !== $("code")) $("code").value = S.code;
    if (document.activeElement !== $("codeFile")) $("codeFile").value = S.codeFile;
    $("colorMode").value = S.colorMode;
    $("color").value = S.color;
    $("bg").value = S.bg;
    $("invert").checked = S.invert;
    $("lineNumbers").checked = S.lineNumbers;
    syncTrackUI();
  }

  function syncTrackUI() {
    const on = !!trackName;
    $("trackInfo").hidden = !on;
    $("trackOpts").hidden = !on;
    $("audioHint").hidden = on;
    $("pickAudio").textContent = on ? t("♪ Trocar áudio…") : t("♪ Adicionar áudio…");
    $("sampleAudio").hidden = on;
    document.querySelectorAll("[data-fit]").forEach((b) => b.setAttribute("aria-checked", b.dataset.fit === S.audioFit));
    if (!on) return;
    $("trackDur").textContent = hasTrack() ? fmt(track.duration) : t("lendo…");
    $("trackStart-v").textContent = fmtTenth(trackOffset());
    if (document.activeElement !== $("trackStart")) $("trackStart").value = trackStart;
    const vd = isFinite(video.duration) ? video.duration : 0;
    const td = trackSpan();      // trecho usado: do início escolhido até o fim da trilha
    let h;
    if (S.audioFit === "loop") {
      h = td ? t("O vídeo repete até a trilha acabar: o resultado terá {d}.", { d: fmt(td) })
             : t("O vídeo repete até a trilha acabar.");
    } else {
      h = vd ? t("A trilha termina junto com o vídeo, com fade-out no final ({d}).", { d: fmt(vd) })
             : t("A trilha termina junto com o vídeo, com fade-out no final.");
      if (td && vd && td < vd) h += " " + t("Como ela é mais curta, repete até o fim.");
    }
    $("fitHint").textContent = h;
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
    $("info").textContent = t("grade {c}×{r} · saída {w}×{h}", { c: R.L.cols, r: R.L.rows, w: geo.W, h: geo.H });
  }

  // no modo loop o código é digitado ao longo da trilha inteira, não a cada volta do vídeo
  function typingProgress() {
    const { t: now, d } = timeline();
    if (!d) return 0;
    const t = now / d;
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
    syncMedia();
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

  //   vídeo  → videoVol ─┐
  //   trilha → trackVol → fade ─┴→ mix ─┬→ gain ("mudo") → alto-falantes
  //                                     └→ dest (gravação, sempre com som)
  function ensureAudio() {
    if (audio) return audio;
    const ac = new AudioContext();
    const mix = ac.createGain();
    const gain = ac.createGain();
    const dest = ac.createMediaStreamDestination();
    mix.connect(gain).connect(ac.destination);
    mix.connect(dest);
    const videoVol = ac.createGain();
    ac.createMediaElementSource(video).connect(videoVol).connect(mix);
    const trackVol = ac.createGain(), fade = ac.createGain();
    trackVol.connect(fade).connect(mix);
    track.ac = ac;
    track.out = trackVol;
    video.muted = false;                          // o "mudo" agora é o ganho
    audio = { ac, gain, dest, videoVol, trackVol, fade };
    applyMute();
    applyVolumes();
    return audio;
  }
  function applyMute() {
    if (audio) audio.gain.gain.value = $("mute").checked ? 0 : 1;
    else video.muted = $("mute").checked;
  }
  // com trilha, o som original do vídeo segue o slider (padrão: 0%); sem trilha, toca normal
  function applyVolumes() {
    if (!audio) return;
    audio.videoVol.gain.value = trackName ? S.origVolume : 1;
    audio.trackVol.gain.value = S.trackVolume;
  }

  // loop: o "mestre" segue o checkbox "loop" (desligado durante a gravação); o outro sempre
  // repete. A trilha repete do início escolhido até o fim, sem emenda (loop do AudioBuffer).
  function applyLoops() {
    const want = !exporting && $("loop").checked;
    video.loop = fitLoop() ? true : want;
    track.setLoop(fitLoop() ? want : true, trackOffset());
  }

  // coloca o elemento "escravo" no tempo certo; cycle = tamanho da volta dele
  function follow(s, pos, want, cycle, masterPlaying) {
    let drift = Math.abs(pos - want);
    drift = Math.min(drift, cycle - drift);          // distância "circular" (perto da volta do loop)
    if (!masterPlaying) {
      if (!s.paused) s.pause();
      if ((drift > 0.05 || s.ended) && !s.seeking) s.currentTime = s === track ? trackOffset() + want : want;
      return;
    }
    if ((drift > 0.25 || s.ended) && !s.seeking) s.currentTime = s === track ? trackOffset() + want : want;
    if (s.paused && !s.seeking) s.play().catch(() => {});
  }

  // mantém a trilha e o vídeo no mesmo tempo (o "escravo" segue o mestre)
  function syncMedia() {
    if (audio) {
      let f = 1;
      if (hasTrack()) {
        const { t, d } = timeline();
        if (trackOffset() > 0) f = Math.min(1, t / 0.4);            // fade-in curto ao começar no meio da música
        if (!fitLoop() && d) {                                     // fade-out quando a trilha é cortada com o vídeo
          const len = Math.min(1, d / 4);
          f = Math.min(f, Math.max(0, (d - t) / len));
        }
      }
      audio.fade.gain.value = Math.max(0, f);
    }
    if (!hasTrack() || !video.src || !video.duration) return;
    const off = trackOffset();
    if (fitLoop()) {          // mestre: trilha (do início escolhido ao fim); o vídeo repete
      if (track.currentTime < off - 0.05 && !track.seeking && !track.ended) track.currentTime = off;
      const t = Math.max(0, track.currentTime - off);
      follow(video, video.currentTime, t % video.duration, video.duration, !track.paused && !track.ended);
    } else {                  // mestre: vídeo; a trilha toca do início escolhido e repete se acabar
      const span = trackSpan();
      follow(track, track.currentTime - off, video.currentTime % span, span, !video.paused && !video.ended);
    }
  }

  function playMaster() {
    if (audio) audio.ac.resume().catch(() => {});
    return master().play();
  }

  // ---- trilha sonora externa
  const AUDIO_EXT = /\.(mp3|wav|m4a|aac|ogg|oga|opus|flac|weba)$/i;
  const isAudio = (f) => f && (f.type.startsWith("audio/") || AUDIO_EXT.test(f.name));

  let trackLoadId = 0;      // impede que uma decodificação antiga sobrescreva uma trilha mais nova
  async function loadTrack(file) {
    if (exporting || !file) return;
    if (!isAudio(file)) { alert(t("Escolha um arquivo de áudio (MP3, WAV, M4A, OGG…).")); return; }
    const { ac } = ensureAudio();
    ac.resume().catch(() => {});
    const id = ++trackLoadId;
    track.load(null);
    trackName = file.name;
    trackStart = 0;
    $("trackName").textContent = file.name;
    $("trackName").title = file.name;
    $("trackDur").textContent = t("lendo…");
    $("mute").checked = false;                    // quem escolhe uma música quer ouvir
    applyMute();
    applyVolumes();
    syncTrackUI();
    let buffer;
    try {
      buffer = await ac.decodeAudioData(await file.arrayBuffer());
    } catch {
      if (id !== trackLoadId) return;
      alert(t("Não consegui abrir este áudio. Tente um MP3, M4A ou WAV."));
      removeTrack();
      return;
    }
    if (id !== trackLoadId || exporting) return;
    track.load(buffer);
    const max = Math.max(0, Math.floor((buffer.duration - 1) * 10) / 10);
    $("trackStart").max = max;
    $("trackStart").value = 0;
    $("trackStart").disabled = max <= 0;
    applyLoops();
    syncTrackUI();
    if (!video.src) return;
    track.currentTime = 0;                        // recomeça os dois juntos
    video.currentTime = 0;
    playMaster().catch(() => {});
  }

  function removeTrack() {
    if (exporting) return;
    const wasPlaying = !master().paused;
    trackLoadId++;
    track.load(null);
    trackName = null;
    applyLoops();
    applyVolumes();
    syncTrackUI();
    if (wasPlaying && video.paused && video.src) video.play().catch(() => {});
  }

  function onFitChange() {
    if (!hasTrack()) return;
    const wasPlaying = !video.paused || !track.paused;
    applyLoops();
    if (wasPlaying) playMaster().catch(() => {});
  }

  // início da trilha: ao arrastar, a composição volta ao começo para ouvir o trecho escolhido
  $("trackStart").addEventListener("input", (e) => {
    if (exporting || !hasTrack()) { e.target.value = trackStart; return; }
    trackStart = parseFloat(e.target.value);
    $("trackStart-v").textContent = fmtTenth(trackStart);
    applyLoops();                                 // o loop da trilha volta para o novo início
    track.currentTime = trackOffset();
    if (!fitLoop()) video.currentTime = 0;
    syncTrackUI();
  });

  // trilha de exemplo: "Convergence", de adriel.45 (autor do bitinfinitus)
  const SAMPLE_TRACK_URL = new URL("../media/convergence.mp3", SCRIPT_URL).href;
  $("sampleAudio").onclick = async () => {
    if (exporting) return;
    ensureAudio().ac.resume().catch(() => {});    // dentro do clique: libera o áudio
    $("sampleAudio").disabled = true;
    try {
      const res = await fetch(SAMPLE_TRACK_URL);
      if (!res.ok) throw new Error(res.status);
      const blob = await res.blob();
      await loadTrack(new File([blob], "Convergence – adriel.45.mp3", { type: "audio/mpeg" }));
    } catch {
      alert(location.protocol === "file:"
        ? t("A trilha de exemplo só carrega com o site rodando num servidor (online, ou com \"python -m http.server\" na pasta site). Você ainda pode escolher um áudio seu.")
        : t("Não consegui baixar a trilha de exemplo. Verifique a conexão e tente de novo."));
    } finally {
      $("sampleAudio").disabled = false;
    }
  };

  $("pickAudio").onclick = () => { if (!exporting) $("audioFile").click(); };
  $("audioFile").onchange = (e) => { loadTrack(e.target.files[0]); e.target.value = ""; };
  $("trackRemove").onclick = removeTrack;

  function loadFile(file) {
    if (!file || !file.type.startsWith("video/")) { alert(t("Escolha um arquivo de vídeo.")); return; }
    loadBlob(file, file.name);
  }

  // vídeo de exemplo (gerado por tools/make_sample.py). É baixado como blob para
  // ficar com a mesma origem da página: assim o WebGL e a gravação funcionam.
  const SAMPLE_URL = new URL("../media/exemplo.mp4", SCRIPT_URL).href;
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
        ? t("O vídeo de exemplo só carrega com o site rodando num servidor (online, ou com \"python -m http.server\" na pasta site). Você ainda pode escolher um vídeo seu.")
        : t("Não consegui baixar o vídeo de exemplo. Verifique a conexão e tente de novo."));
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
      applyLoops();
      syncTrackUI();
      if (hasTrack()) track.currentTime = trackOffset();
      playMaster().catch(() => {});
    };
    video.onerror = () => alert(t("Não consegui abrir este vídeo. Tente um MP4 (H.264) ou WebM."));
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
  addEventListener("drop", (e) => {        // vídeo vira a fonte; áudio vira a trilha
    e.preventDefault();
    dragOff();
    const f = e.dataTransfer.files[0];
    if (isAudio(f)) loadTrack(f); else loadFile(f);
  });

  $("play").onclick = () => {
    ensureAudio().ac.resume().catch(() => {});      // primeiro clique liga o áudio (se o vídeo abriu sozinho)
    const m = master();
    if (!m.paused) return m.pause();
    m.play().catch(() => {                         // sem permissão de som: toca mudo
      if (m !== video) return;
      $("mute").checked = true;
      applyMute();
      video.muted = true;
      video.play().catch(() => {});
    });
  };
  $("loop").onchange = () => applyLoops();
  $("mute").onchange = () => {
    if (video.src) ensureAudio().ac.resume().catch(() => {});
    applyMute();
  };
  $("seek").oninput = (e) => {
    const { d } = timeline();
    if (d) seekTimeline((e.target.value / 1000) * d);
  };
  addEventListener("keydown", (e) => {
    if (e.code === "Space" && !["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement.tagName) && !$("play").disabled) {
      e.preventDefault();
      $("play").click();
    }
  });

  let playIcon = "";
  function updateTime() {
    const icon = master().paused ? "▶" : "❚❚";
    if (icon !== playIcon) $("play").textContent = playIcon = icon;
    const { t, d } = timeline();
    if (!d) return;
    if (document.activeElement !== $("seek")) $("seek").value = (t / d) * 1000;
    $("time").textContent = `${fmt(t)} / ${fmt(d)}`;
    if (recorder) $("recPct").textContent = Math.min(100, Math.round((t / d) * 100)) + "%";
  }

  /* ======================================================================
     EXPORTAÇÃO: grava o canvas (no formato escolhido) + áudio (original e/ou trilha)
     Duração: a do vídeo; com trilha em "loop", a da trilha (o vídeo repete).
     ====================================================================== */
  const seekTo = (el, t) => new Promise((r) => { el.addEventListener("seeked", r, { once: true }); el.currentTime = t; });
  let endedEl = null;       // elemento cujo "ended" encerra a gravação
  let recorder = null, chunks = [];
  const MIME = ["video/mp4;codecs=avc1.640028,mp4a.40.2", "video/mp4;codecs=avc1,mp4a.40.2", "video/mp4",
                "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"]
               .find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
  if (!MIME) $("exportHint").textContent = t("Este navegador não suporta gravação de vídeo. Use Chrome ou Edge.");

  $("export").onclick = async () => {
    if (!MIME || recorder || exporting) return;
    exporting = true;
    const { ac, dest } = ensureAudio();
    await ac.resume();
    const withTrack = hasTrack();
    video.pause();
    track.pause();
    applyLoops();
    await Promise.all(withTrack ? [seekTo(video, 0), seekTo(track, trackOffset())] : [seekTo(video, 0)]);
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
      exporting = false;
      if (endedEl) endedEl.removeEventListener("ended", stopRecording);
      endedEl = null;
      document.body.classList.remove("recording");
      $("export").hidden = false;
      $("cancel").hidden = true;
      applyLoops();
      if (ok && chunks.length) {
        const isMp4 = MIME.startsWith("video/mp4");
        const blob = new Blob(chunks, { type: MIME.split(";")[0] });
        const name = `${fileName}-${suffix}.${isMp4 ? "mp4" : "webm"}`;
        // o MP4 do MediaRecorder sai fragmentado: Instagram e outros apps recusam.
        // Reorganiza num MP4 comum (sem recodificar) antes de baixar.
        if (isMp4 && window.fixMp4) window.fixMp4(blob).then((b) => download(b, name));
        else download(blob, name);
      }
    };
    endedEl = master();
    endedEl.addEventListener("ended", stopRecording, { once: true });
    document.body.classList.add("recording");
    $("export").hidden = true;
    $("cancel").hidden = false;
    // só começa a gravar quando o vídeo (e a trilha) realmente estiverem tocando
    const els = withTrack ? [video, track] : [video];
    const playing = els.map((el) => new Promise((r) => el.addEventListener("playing", r, { once: true })));
    els.forEach((el) => el.play().catch(() => {}));
    await Promise.all(playing);
    if (recorder && recorder.state === "inactive") recorder.start(250);
  };

  // se o vídeo ou a trilha travarem carregando, a gravação pausa junto (sem frames congelados)
  for (const el of [video, track]) {
    el.addEventListener("waiting", () => { if (recorder && recorder.state === "recording") recorder.pause(); });
    el.addEventListener("playing", () => { if (recorder && recorder.state === "paused") recorder.resume(); });
  }

  function stopRecording() { if (recorder && recorder.state !== "inactive") { recorder._ok = true; recorder.stop(); } }
  function cancelRecording() {
    if (endedEl) endedEl.removeEventListener("ended", stopRecording);
    if (recorder && recorder.state !== "inactive") { recorder._ok = false; recorder.stop(); }
    else if (recorder) recorder.onstop();      // cancelado antes de começar a gravar
    else exporting = false;
    video.pause();
    track.pause();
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
