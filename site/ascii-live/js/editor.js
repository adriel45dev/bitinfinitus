/* ==========================================================================
   editor.js — janela de editor de código desenhada no canvas

   Reproduz o formato "vídeo + código": uma janela estilo macOS, com
   destaque de sintaxe, números de linha, guias de indentação e o código
   sendo digitado em sincronia com o vídeo (rolagem suave, cursor piscando).

   Medidas de referência: cartão com 984 px de largura (saída 1080x1920).
   Tudo é escalado proporcionalmente se o cartão tiver outro tamanho.
   ========================================================================== */
(function () {
  "use strict";

  const CODE_FONT = '"IBM Plex Mono", "JetBrains Mono", "SF Mono", Consolas, Menlo, monospace';
  const UI_FONT = CODE_FONT;

  const THEME = {
    bg: "#15171c", bar: "#1a1d23", border: "rgba(255,255,255,0.08)", text: "#d6d9e0",
    lineNo: "#4c525e", lineNoActive: "#8a909c", guide: "rgba(255,255,255,0.07)",
    keyword: "#f27fb5", func: "#8fb0f7", number: "#f5a97f", string: "#a6da95",
    comment: "#6c7383", param: "#8bd5ca", cursor: "#f5a97f", icon: "#8f96a3",
    red: "#ff5f57", yellow: "#febc2e", green: "#28c840",
  };

  const KEYWORDS = {
    py: "False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield self",
    js: "async await break case catch class const continue debugger default delete do else export extends false finally for from function if import in instanceof let new null of return static super switch this throw true try typeof undefined var void while with yield",
    c: "attribute bool break case const continue default discard do else false float for if in inout int ivec2 ivec3 ivec4 lowp mat2 mat3 mat4 mediump highp out precision return sampler2D struct switch true uniform varying vec2 vec3 vec4 void while #define #include #version",
  };
  const LANG_BY_EXT = { py: "py", js: "js", mjs: "js", ts: "js", jsx: "js", tsx: "js", glsl: "c", frag: "c",
    vert: "c", c: "c", h: "c", cpp: "c", cs: "c", java: "c", go: "c", rs: "c", swift: "c", kt: "c" };
  const KW_SETS = Object.fromEntries(Object.entries(KEYWORDS).map(([k, v]) => [k, new Set(v.split(" "))]));

  function langOf(filename) {
    const ext = (filename.split(".").pop() || "").toLowerCase();
    return LANG_BY_EXT[ext] || "py";
  }

  /* ---------- destaque de sintaxe (uma linha por vez, simples e rápido) ---------- */
  function tokenize(line, lang) {
    const comment = lang === "py" ? "#.*$" : "\\/\\/.*$";
    const re = new RegExp(
      `(${comment})` +                                                  // 1 comentário
      `|("(?:\\\\.|[^"\\\\])*"?|'(?:\\\\.|[^'\\\\])*'?|\`[^\`]*\`?)` +  // 2 string (pode estar incompleta)
      `|(\\b\\d+(?:\\.\\d*)?(?:e[+-]?\\d+)?\\b|\\.\\d+\\b)` +            // 3 número
      `|(#?[A-Za-z_]\\w*)` +                                            // 4 identificador
      `|(\\s+)` +                                                       // 5 espaço
      `|(.)`, "g");                                                     // 6 resto
    const kw = KW_SETS[lang];
    const out = [];
    let m, prevWord = "";
    while ((m = re.exec(line))) {
      const [t, cm, str, num, id] = m;
      let color = THEME.text;
      if (cm) color = THEME.comment;
      else if (str) color = THEME.string;
      else if (num) color = THEME.number;
      else if (id) {
        const rest = line.slice(re.lastIndex);
        if (kw.has(id)) color = THEME.keyword;
        else if (/^\s*\(/.test(rest)) color = THEME.func;               // chamada de função
        else if (prevWord === "def" || prevWord === "function" || prevWord === "class") color = THEME.func;
        else if (prevWord === "as") color = THEME.param;                 // apelido: import numpy as np
        prevWord = id;
      }
      out.push([t, color]);
    }
    return out;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  class CodePanel {
    constructor() {
      this.code = "";
      this.filename = "";
      this.lang = "py";
      this.typed = 0;
      this.scroll = 0;
      this.lastNow = 0;
      this.lastTyped = -1;
      this.lastChange = 0;
    }

    setCode(code, filename) {
      this.code = (code || "").replace(/\r\n?/g, "\n").replace(/\t/g, "    ");
      this.filename = filename || "codigo.py";
      this.lang = langOf(this.filename);

      // "custo" de cada caractere para a digitação parecer humana:
      // indentação aparece na hora (como num editor), quebras de linha pausam um pouco.
      const c = this.code;
      this.cum = new Float32Array(c.length + 1);
      let total = 0, lineStart = true;
      for (let i = 0; i < c.length; i++) {
        const ch = c[i];
        let cost = 1;
        if (ch === "\n") { cost = 4; lineStart = true; }
        else if (ch === " " && lineStart) cost = 0;
        else lineStart = false;
        total += cost;
        this.cum[i + 1] = total;
      }
      this.total = total || 1;
    }

    /** progress: 0..1 de quanto do código já foi digitado */
    setProgress(progress, now) {
      const p = Math.min(1, Math.max(0, progress)) * this.total;
      let lo = 0, hi = this.code.length;                 // maior i com cum[i] <= p
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (this.cum[mid] <= p) lo = mid; else hi = mid - 1;
      }
      if (lo !== this.typed) this.lastChange = now;
      this.typed = lo;
    }

    /** r: {x, y, w, h} · o: {fontSize, lineNumbers} · now: ms */
    draw(ctx, r, o, now) {
      const T = THEME, s = r.w / 984;
      const dt = this.lastNow ? Math.min(0.1, (now - this.lastNow) / 1000) : 1;
      this.lastNow = now;

      ctx.save();

      // ---- cartão
      const rad = 24 * s;
      roundRect(ctx, r.x, r.y, r.w, r.h, rad);
      ctx.fillStyle = T.bg;
      ctx.fill();
      ctx.save();
      ctx.clip();

      // ---- barra de título
      const barH = 78 * s;
      ctx.fillStyle = T.bar;
      ctx.fillRect(r.x, r.y, r.w, barH);
      ctx.fillStyle = T.border;
      ctx.fillRect(r.x, r.y + barH - 1.5 * s, r.w, 1.5 * s);

      [T.red, T.yellow, T.green].forEach((c, i) => {
        ctx.beginPath();
        ctx.arc(r.x + (44 + i * 38) * s, r.y + barH / 2, 10.5 * s, 0, Math.PI * 2);
        ctx.fillStyle = c;
        ctx.fill();
      });

      // nome do arquivo com ícone, centralizado
      ctx.font = `400 ${25 * s}px ${UI_FONT}`;
      ctx.textBaseline = "middle";
      const nameW = ctx.measureText(this.filename).width;
      const iconW = 20 * s, gap = 12 * s;
      let x0 = r.x + (r.w - (iconW + gap + nameW)) / 2;
      const iy = r.y + barH / 2;
      ctx.fillStyle = "#8ea2c8";                                    // ícone de documento
      ctx.beginPath();
      ctx.moveTo(x0, iy - 13 * s); ctx.lineTo(x0 + 13 * s, iy - 13 * s); ctx.lineTo(x0 + iconW, iy - 6 * s);
      ctx.lineTo(x0 + iconW, iy + 13 * s); ctx.lineTo(x0, iy + 13 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = T.bar;
      for (let k = 0; k < 3; k++) ctx.fillRect(x0 + 4 * s, iy - 2 * s + k * 5 * s, 12 * s, 1.6 * s);
      ctx.fillStyle = T.text;
      ctx.fillText(this.filename, x0 + iconW + gap, iy + 1 * s);

      // ícones à direita: dividir painel e "..."
      ctx.strokeStyle = T.icon;
      ctx.lineWidth = 2 * s;
      const sx = r.x + r.w - 104 * s;
      roundRect(ctx, sx, iy - 10 * s, 28 * s, 20 * s, 4 * s);
      ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sx + 14 * s, iy - 10 * s); ctx.lineTo(sx + 14 * s, iy + 10 * s); ctx.stroke();
      ctx.fillStyle = T.icon;
      for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(r.x + r.w - 52 * s + k * 9 * s, iy, 2.2 * s, 0, Math.PI * 2); ctx.fill(); }

      // ---- área de código
      const fs = o.fontSize * s, lh = Math.round(fs * 1.45);
      const top = r.y + barH, padTop = 20 * s, codeH = r.h - barH;
      ctx.font = `${fs}px ${CODE_FONT}`;
      const charW = ctx.measureText("M").width;
      const gutter = o.lineNumbers ? 26 * s + charW * 2.6 + 26 * s : 34 * s;
      const codeX = r.x + gutter;

      const text = this.code.slice(0, this.typed);
      const lines = text.split("\n");
      const curLine = lines.length - 1, curCol = lines[curLine].length;

      // rolagem suave: mantém o cursor por volta de 75% da altura visível
      const visible = Math.max(1, Math.floor((codeH - padTop - 12 * s) / lh));
      const target = Math.max(0, curLine - Math.floor(visible * 0.75));
      if (Math.abs(target - this.scroll) > visible) this.scroll = target;           // salto (seek)
      else this.scroll += (target - this.scroll) * (1 - Math.exp(-dt * 12));

      ctx.beginPath();
      ctx.rect(r.x, top, r.w, codeH);
      ctx.clip();

      const first = Math.max(0, Math.floor(this.scroll));
      const offY = (this.scroll - first) * lh;
      for (let i = first; i < lines.length && i <= first + visible + 1; i++) {
        const y = top + padTop + (i - first) * lh - offY;
        const mid = y + lh / 2;
        const line = lines[i];

        if (o.lineNumbers) {
          ctx.textAlign = "right";
          ctx.fillStyle = i === curLine ? T.lineNoActive : T.lineNo;
          ctx.font = `${fs * 0.8}px ${CODE_FONT}`;
          ctx.fillText(String(i + 1), codeX - 34 * s, mid);
          ctx.textAlign = "left";
          ctx.font = `${fs}px ${CODE_FONT}`;
        }

        // guias de indentação (linhas verticais finas)
        const lead = line.match(/^ */)[0].length;
        ctx.fillStyle = T.guide;
        for (let k = 1; k < Math.floor(lead / 4) + (lead % 4 ? 1 : 0); k++)
          ctx.fillRect(Math.round(codeX + k * 4 * charW), y, Math.max(1, 1.5 * s), lh);

        let x = codeX;
        for (const [t, color] of tokenize(line, this.lang)) {
          if (t.trim()) { ctx.fillStyle = color; ctx.fillText(t, x, mid); }
          x += t.length * charW;
        }
      }

      // cursor: fixo enquanto digita, pisca quando para
      const typing = now - this.lastChange < 400;
      if (typing || Math.floor(now / 530) % 2 === 0) {
        const cy = top + padTop + (curLine - this.scroll) * lh;
        ctx.fillStyle = T.cursor;
        ctx.fillRect(codeX + curCol * charW + 1 * s, cy + lh * 0.12, 3 * s, lh * 0.76);
      }

      ctx.restore();   // sai do clip do cartão

      // borda sutil do cartão
      roundRect(ctx, r.x + 0.75 * s, r.y + 0.75 * s, r.w - 1.5 * s, r.h - 1.5 * s, rad);
      ctx.strokeStyle = T.border;
      ctx.lineWidth = 1.5 * s;
      ctx.stroke();
      ctx.restore();
    }
  }

  CodePanel.FONT = CODE_FONT;
  window.CodePanel = CodePanel;
})();
