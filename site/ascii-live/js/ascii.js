/* ==========================================================================
   ascii.js — motor de conversão vídeo -> ASCII (WebGL)

   Para cada frame:
     1. o vídeo é reduzido a COLS x ROWS pixels (cada pixel = média da célula);
     2. um shader decide, para cada pixel da saída, em qual célula ele está,
        calcula a luminância da célula, escolhe o caractere e lê o glifo
        num "atlas" (tira com todos os caracteres pré-desenhados);
     3. bloom e scanlines são aplicados por cima num canvas 2D.
   ========================================================================== */
(function () {
  "use strict";

  const FONT_STACK = 'Consolas, "Cascadia Mono", "SF Mono", Menlo, "DejaVu Sans Mono", monospace';

  const FS = `
precision highp float;
uniform sampler2D uCells, uAtlas;
uniform vec2 uGrid, uCell, uAtlasSize;
uniform float uH, uN, uBlack, uSpan, uGamma, uInv, uJit, uSat, uBri, uTint, uMonoOn, uSeed;
uniform vec3 uMono, uBg;

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + uSeed) * 43758.5453); }

void main() {
  vec2 px = vec2(gl_FragCoord.x, uH - gl_FragCoord.y);     // origem no topo
  vec2 cell = floor(px / uCell);                            // qual célula
  vec2 local = floor(px - cell * uCell);                    // pixel dentro da célula

  vec3 rgb = texture2D(uCells, (cell + 0.5) / uGrid).rgb;   // cor média da célula
  float lum = dot(rgb, vec3(0.2126, 0.7152, 0.0722));       // luminância perceptual
  lum = pow(clamp((lum - uBlack) / uSpan, 0.0, 1.0), uGamma);
  lum = mix(lum, 1.0 - lum, uInv);

  float k = clamp(lum + (hash(cell) * 2.0 - 1.0) * uJit, 0.0, 1.0);   // agitação
  float idx = floor(k * (uN - 1.0) + 0.5);                            // caractere
  float a = idx < 0.5 ? 0.0
          : texture2D(uAtlas, (vec2(idx * uCell.x, 0.0) + local + 0.5) / uAtlasSize).a;

  vec3 col = uMonoOn > 0.5 ? uMono * (0.35 + 0.65 * lum)
                           : (vec3(lum) + (rgb - vec3(lum)) * uSat) * uBri;
  col = clamp(col, 0.0, 1.0);
  gl_FragColor = vec4(uBg + col * uTint + col * a, 1.0);
}`;

  const UNIFORMS = ["uCells", "uAtlas", "uGrid", "uCell", "uAtlasSize", "uH", "uN", "uBlack", "uSpan", "uGamma",
    "uInv", "uJit", "uSat", "uBri", "uTint", "uMonoOn", "uSeed", "uMono", "uBg"];

  function hexRGB(h) {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }

  class AsciiRenderer {
    constructor() {
      this.canvas = document.createElement("canvas");      // resultado final (com bloom/scanlines)
      this.ctx = this.canvas.getContext("2d");
      this.atlas = document.createElement("canvas");
      this.sample = document.createElement("canvas");      // vídeo reduzido a cols x rows
      this.sctx = this.sample.getContext("2d");
      this.bloomCv = document.createElement("canvas");
      this.bctx = this.bloomCv.getContext("2d");
      this.glc = document.createElement("canvas");
      const opts = { premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false };
      this.gl = this.glc.getContext("webgl", opts) || this.glc.getContext("experimental-webgl", opts);
      this.filterOK = typeof this.ctx.filter === "string";
      this.L = { cols: 0, rows: 0, cw: 0, ch: 0, W: 0, H: 0, n: 0, chars: "" };
      this.frameNo = 0;
      this.onrestore = null;     // chamado quando o WebGL volta depois de cair (refazer o layout)
      try { this.ok = !!this.gl && this._initGL(); } catch (e) { console.error("WebGL:", e); this.ok = false; }

      // se a placa de vídeo reiniciar (driver, outra aba pesada…), o contexto cai: espera ele
      // voltar e recria shaders e texturas, em vez de deixar a página parada
      this.glc.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.ok = false; });
      this.glc.addEventListener("webglcontextrestored", () => {
        try { this.ok = this._initGL(); } catch (e) { console.error("WebGL:", e); this.ok = false; }
        if (this.ok && this.onrestore) this.onrestore();
      });
    }

    _initGL() {
      const gl = this.gl;
      const sh = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        return s;
      };
      const prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, "attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }"));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      gl.useProgram(prog);

      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); // cobre a tela
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

      const tex = (unit) => {
        const t = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, t);
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
                              [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
          gl.texParameteri(gl.TEXTURE_2D, k, v);
        return t;
      };
      this.cellsTex = tex(0);
      this.atlasTex = tex(1);
      this.U = {};
      for (const n of UNIFORMS) this.U[n] = gl.getUniformLocation(prog, n);
      gl.uniform1i(this.U.uCells, 0);
      gl.uniform1i(this.U.uAtlas, 1);
      return true;
    }

    /**
     * Prepara grade, atlas e tamanhos.
     * cols: colunas · width: largura desejada em px · aspect: altura/largura da área · charset: caracteres
     */
    layout({ cols, width, aspect, charset }) {
      cols = Math.max(1, Math.round(cols));

      // tamanho da fonte para a saída ter ~width px de largura
      const m = this.atlas.getContext("2d");
      m.font = `100px ${FONT_STACK}`;
      const ratio = m.measureText("M").width / 100;
      const size = Math.max(6, Math.floor(width / cols / ratio));
      m.font = `${size}px ${FONT_STACK}`;
      const met = m.measureText("M");
      const asc = met.fontBoundingBoxAscent ?? size * 0.8;
      const desc = met.fontBoundingBoxDescent ?? size * 0.25;
      const cw = Math.max(1, Math.round(met.width)), ch = Math.max(1, Math.round(asc + desc));

      // caracteres únicos, sempre com o espaço
      let uniq = [...new Set([...(charset || " ")])];
      if (!uniq.includes(" ")) uniq.unshift(" ");

      // mede a "tinta" de cada caractere e ordena do vazio ao cheio
      const atlas = this.atlas;
      atlas.width = cw * uniq.length;
      atlas.height = ch;
      const a = atlas.getContext("2d", { willReadFrequently: true });
      const paint = () => {
        a.clearRect(0, 0, atlas.width, ch);
        a.font = `${size}px ${FONT_STACK}`;
        a.textBaseline = "alphabetic";
        a.fillStyle = "#fff";
        uniq.forEach((c, i) => a.fillText(c, i * cw + (cw - a.measureText(c).width) / 2, Math.round(asc)));
      };
      paint();
      const px = a.getImageData(0, 0, atlas.width, ch).data;
      const ink = uniq.map((_, i) => {
        let s = 0;
        for (let y = 0; y < ch; y++) for (let x = i * cw; x < (i + 1) * cw; x++) s += px[(y * atlas.width + x) * 4 + 3];
        return s;
      });
      uniq = uniq.map((_, i) => i).sort((p, q) => ink[p] - ink[q]).map((i) => uniq[i]);
      paint();

      const rows = Math.max(1, Math.round(cols * aspect * (cw / ch)));
      Object.assign(this.L, { cols, rows, cw, ch, W: cols * cw, H: rows * ch, n: uniq.length, chars: uniq.join("") });
      const L = this.L;

      this.sample.width = cols;
      this.sample.height = rows;
      this.canvas.width = this.glc.width = L.W;
      this.canvas.height = this.glc.height = L.H;
      this.bloomCv.width = Math.max(1, L.W >> 2);
      this.bloomCv.height = Math.max(1, L.H >> 2);

      if (this.ok) {
        const gl = this.gl, U = this.U;
        gl.viewport(0, 0, L.W, L.H);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, this.atlasTex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
        gl.uniform2f(U.uGrid, cols, rows);
        gl.uniform2f(U.uCell, cw, ch);
        gl.uniform2f(U.uAtlasSize, atlas.width, atlas.height);
        gl.uniform1f(U.uH, L.H);
        gl.uniform1f(U.uN, L.n);
      }

      // padrão de scanlines: 1 linha escura a cada 3
      const sp = document.createElement("canvas");
      sp.width = 1; sp.height = 3;
      const spc = sp.getContext("2d");
      spc.fillStyle = "#000";
      spc.fillRect(0, 0, 1, 1);
      this.scanPattern = this.ctx.createPattern(sp, "repeat");
      return L;
    }

    /**
     * Desenha um frame em this.canvas.
     * source: <video> · crop: {sx, sy, sw, sh} área do vídeo usada · S: ajustes
     */
    render(source, crop, S) {
      if (!this.ok || !this.L.cols) return;
      const { cols, rows, W, H } = this.L;
      const gl = this.gl, U = this.U, ctx = this.ctx;

      // 1) vídeo -> cols x rows (cada pixel ≈ média de uma célula)
      this.sctx.imageSmoothingQuality = "high";
      this.sctx.drawImage(source, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, cols, rows);

      // 2) grade -> GPU -> um único desenho (ver shader FS)
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.cellsTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.sample);
      gl.uniform1f(U.uBlack, S.black);
      gl.uniform1f(U.uSpan, Math.max(S.white - S.black, 1e-6));
      gl.uniform1f(U.uGamma, S.gamma);
      gl.uniform1f(U.uInv, S.invert ? 1 : 0);
      gl.uniform1f(U.uJit, S.jitter);
      gl.uniform1f(U.uSat, S.saturation);
      gl.uniform1f(U.uBri, S.brightness);
      gl.uniform1f(U.uTint, S.bgTint);
      gl.uniform1f(U.uMonoOn, S.colorMode === "mono" ? 1 : 0);
      gl.uniform1f(U.uSeed, (this.frameNo++ % 997) * 1.618);   // novo sorteio de agitação a cada frame
      gl.uniform3fv(U.uMono, hexRGB(S.color));
      gl.uniform3fv(U.uBg, hexRGB(S.bg));
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // 3) copia para o canvas 2D
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.filter = "none";
      ctx.drawImage(this.glc, 0, 0);

      // 4) bloom: cópia reduzida, borrada, somada por cima ("lighter")
      if (S.bloom > 0 && this.filterOK) {
        const b = this.bloomCv, bctx = this.bctx;
        bctx.clearRect(0, 0, b.width, b.height);
        bctx.filter = `blur(${S.bloomRadius / 4}px)`;
        bctx.drawImage(this.glc, 0, 0, b.width, b.height);
        bctx.filter = "none";
        ctx.globalCompositeOperation = "lighter";
        ctx.imageSmoothingEnabled = true;
        for (let a = S.bloom; a > 0; a -= 1) {     // >1 = desenha mais de uma vez
          ctx.globalAlpha = Math.min(1, a);
          ctx.drawImage(b, 0, 0, W, H);
        }
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
      }

      // 5) scanlines
      if (S.scanlines > 0) {
        ctx.globalAlpha = S.scanlines;
        ctx.fillStyle = this.scanPattern;
        ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = 1;
      }
    }
  }

  window.AsciiRenderer = AsciiRenderer;
})();
